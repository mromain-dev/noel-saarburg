import { generateur } from '../core/hasard.ts';
import { H, PAS, W } from '../config.ts';
import type { Rgb } from './copper.ts';
import { type Couche, type Effet, type Sol, hachage, poserTrame, vent } from './effets.ts';
import type { Poser } from './lutin.ts';
import { rgb } from './palette.ts';

/**
 * La neige en profondeur : trois plans de flocons sur un vent qui respire.
 * Au fond, beaucoup de points lents et pâles ; au milieu, des flocons de deux pixels ; devant, quelques gros flocons rapides,
 * qui passent devant les personnages. Un flocon qui touche le sol y reste un instant, puis fond (en trame).
 * C'est l'effet modèle de docs/effets.md : un nouvel effet (pluie, braises, brume) se bâtit sur le même patron.
 * Idées et réglages de départ repris de la bibliothèque d'effets de Sprite Fusion (Hugo Duprez, licence MIT).
 */

export interface OptionsDeNeige {
  /** Le rectangle où il neige ; sans lui, tout l'écran. */
  zone?: { x: number; y: number; l: number; h: number };
  /** Le sol : une hauteur, ou une fonction de la colonne ; sans lui, le bas de la zone. */
  sol?: number | Sol;
  /** 1 : une chute tranquille ; 2 : une grosse chute ; 0,5 : quelques flocons. */
  densite?: number;
  /** Le vent, en pixels par seconde (vers la droite s'il est positif). */
  vent?: number;
  /** La force du souffle qui s'ajoute au vent, en pixels par seconde. */
  souffle?: number;
  /** Quatre teintes de l'écran, de la plus sombre à la plus claire. */
  rampe?: readonly [string, string, string, string];
  /** Faux : les flocons disparaissent au sol sans s'y poser. */
  tient?: boolean;
  graine?: number;
}

/** La rampe par défaut : la nuit bleue, jusqu'au blanc de la neige du jeu. */
export const RAMPE_DE_NEIGE = ['#6c7cb8', '#9fb1e6', '#dfe8ff', '#eeeeff'] as const;

/** Flocons par plan pour un écran entier, à la densité 1. */
const NOMBRE = [200, 110, 24] as const;
/** Vitesse de chute par plan, en pixels par seconde. */
const CHUTE = [13, 26, 43] as const;
/** Ampleur du balancement par plan, en pixels par seconde. */
const BALANCEMENT = [4, 8, 15] as const;
/** Un flocon posé fond pendant ses dernières secondes. */
const FONTE = 0.8;

/** Les gros flocons du premier plan : deux poses d'un cristal qui tourne, et un petit. a, b, c, d : la rampe, du sombre au clair. */
const CRISTAUX = [
  ['..b..', '.bcb.', 'bcdcb', '.bcb.', '..b..'],
  ['b...b', '.bcb.', '.cdc.', '.bcb.', 'b...b'],
  ['.c.', 'cdc', '.c.'],
] as const;

interface Flocon {
  x: number;
  y: number;
  vy: number;
  balancement: number;
  frequence: number;
  phase: number;
  plan: 0 | 1 | 2;
  /** Secondes qu'il lui reste à tenir au sol ; négatif tant qu'il tombe. */
  pose: number;
  sorte: number;
}

export interface Neige extends Effet {
  /** Le nombre de flocons, en l'air ou posés. */
  readonly nombre: number;
  /** La position à l'écran et le plan de chaque flocon (pour les tests). */
  flocons(): { x: number; y: number; plan: number; pose: boolean }[];
}

export function neige(o: OptionsDeNeige = {}): Neige {
  const zone = o.zone ?? { x: 0, y: 0, l: W, h: H };
  const x0 = zone.x;
  const x1 = zone.x + zone.l;
  const sol: Sol = o.sol === undefined ? () => zone.y + zone.h : typeof o.sol === 'number' ? () => o.sol as number : o.sol;
  const hasard = generateur(o.graine ?? 1225);
  const entre = (a: number, b: number) => a + (b - a) * hasard();
  const teintes: readonly Rgb[] = (o.rampe ?? RAMPE_DE_NEIGE).map(rgb);
  const tient = o.tient ?? true;
  const part = (zone.l * zone.h) / (W * H);
  const liste: Flocon[] = [];
  let t = 0;
  let arrete = false;

  const lancer = (f: Flocon, partout: boolean) => {
    f.x = entre(x0 - 30, x1);
    f.y = partout ? entre(zone.y, sol(f.x)) : zone.y - entre(0, 20);
    f.vy = CHUTE[f.plan] * entre(0.75, 1.25);
    f.balancement = BALANCEMENT[f.plan] * entre(0.6, 1.2);
    f.frequence = entre(0.8, 1.8);
    f.phase = entre(0, Math.PI * 2);
    f.pose = -1;
    f.sorte = Math.floor(entre(0, 3));
  };
  for (const plan of [0, 1, 2] as const)
    for (let i = 0; i < Math.round(NOMBRE[plan] * (o.densite ?? 1) * part); i++) {
      const f: Flocon = { x: 0, y: 0, vy: 0, balancement: 0, frequence: 0, phase: 0, plan, pose: -1, sorte: 0 };
      lancer(f, true);
      liste.push(f);
    }
  const relancer = (i: number) => {
    if (arrete) liste.splice(i, 1);
    else lancer(liste[i], false);
  };

  const dessinerPlan = (poser: Poser, plan: number) => {
    const [a, b, c, d] = teintes;
    for (const f of liste) {
      if (f.plan !== plan) continue;
      const x = Math.round(f.x);
      if (f.pose >= 0) {
        // Posé : un point clair sur le sol, qui fond en trame.
        const presence = Math.min(1, f.pose / FONTE);
        const y = Math.round(sol(f.x)) - 1;
        poserTrame(poser, x, y, d, presence);
        if (plan === 2) poserTrame(poser, x + 1, y, c, presence);
        continue;
      }
      const y = Math.round(f.y);
      if (plan === 0) poser(x, y, hachage(f.phase * 100, 1) < 0.5 ? a : b);
      else if (plan === 1) {
        poser(x, y, d);
        poser(x, y + 1, b);
      } else {
        const pose = f.sorte === 2 ? 2 : (Math.floor(t * 3 + f.phase) & 1);
        const lignes = CRISTAUX[pose];
        const demi = (lignes.length - 1) / 2;
        lignes.forEach((ligne, ly) =>
          [...ligne].forEach((ch, lx) => {
            if (ch !== '.') poser(x + lx - demi, y + ly - demi, ch === 'b' ? b : ch === 'c' ? c : d);
          }),
        );
      }
    }
  };

  return {
    pas() {
      t += PAS;
      const v = vent(t, o.vent ?? 7, o.souffle ?? 8);
      for (let i = liste.length - 1; i >= 0; i--) {
        const f = liste[i];
        if (f.pose >= 0) {
          if ((f.pose -= PAS) < 0) relancer(i);
          continue;
        }
        f.y += f.vy * PAS;
        f.x += (v * (0.5 + f.plan * 0.4) + Math.cos(t * f.frequence + f.phase) * f.balancement) * PAS;
        // La zone se referme sur elle-même : un flocon sorti d'un côté rentre de l'autre.
        if (f.x > x1 + 20) f.x -= zone.l + 50;
        else if (f.x < x0 - 30) f.x += zone.l + 50;
        const s = sol(f.x);
        if (f.y >= s - 1) {
          if (f.plan === 0 || !tient) relancer(i);
          else {
            f.y = s - 1;
            f.pose = entre(1, 2.6);
          }
          continue;
        }
        // Au fond, bien des flocons se perdent avant le sol : le lointain reste flou.
        if (f.plan === 0 && f.y > s - 15 && hachage(f.phase * 1000) < 0.4) relancer(i);
      }
    },
    dessiner(poser: Poser, couche: Couche) {
      if (couche === 'derriere') {
        dessinerPlan(poser, 0);
        dessinerPlan(poser, 1);
      } else dessinerPlan(poser, 2);
    },
    arreter() {
      arrete = true;
    },
    get fini() {
      return arrete && liste.length === 0;
    },
    get nombre() {
      return liste.length;
    },
    flocons() {
      return liste.map((f) => ({ x: Math.round(f.x), y: Math.round(f.pose >= 0 ? sol(f.x) - 1 : f.y), plan: f.plan, pose: f.pose >= 0 }));
    },
  };
}
