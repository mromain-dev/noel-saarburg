/**
 * L'état des étangs gelés : l'étang, l'enfant qui glisse, les traits de ses patins, la neige qui vole.
 * Sans Phaser. Le hasard passe par la graine (`melange`, `pasDuHasard`) : la même graine et les mêmes commandes
 * donnent le même trajet, la même neige, les mêmes traits.
 *
 * Étape 1 (docs/etangs.md) : un seul étang, nu. Les cinq étangs, les étoiles et la glace mince viendront ensuite.
 */

import { H, W } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import { type CommandeDeGlisse, type EvenementDeGlisse, type FormeDeLEtang, type Patineur, type ReglagesDeLaGlisse, glisser, reglagesDuJeu } from './glisse';

/** La graine du jeu pour les étangs. */
export const GRAINE_DES_ETANGS = 1986;

/** Les flocons de la congère : autant au plus à la fois. */
export const FLOCONS = 48;

/** La neige qui vole quand l'enfant tombe dans la congère : un tableau par grandeur, fait une fois (aucune mémoire jetée). */
export interface NeigeQuiVole {
  x: Float32Array;
  y: Float32Array;
  /** La hauteur au-dessus de la glace. */
  z: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  /** Les pas qui restent à vivre (0 : le flocon est libre). */
  vie: Uint8Array;
}

export interface EtatDesEtangs {
  graine: number;
  /** Le hasard, gardé dans un nombre. */
  hasard: number;
  /** Les pas joués depuis le début. */
  pas: number;
  forme: FormeDeLEtang;
  enfant: Patineur;
  reglages: ReglagesDeLaGlisse;
  /**
   * Les traits des patins, sur tout l'écran : combien de fois chaque pixel a été rayé (au plus 255).
   * Tout le trajet reste dessiné ; c'est le dessin que le joueur fait sans le savoir.
   */
  traits: Uint8Array;
  /** Le nombre de pixels rayés depuis la dernière lecture (l'image ne se refait qu'à cet endroit). */
  traitsNeufs: number;
  /** Les pixels rayés depuis la dernière lecture, leurs indices (au plus `TRAITS_NEUFS`). */
  neufs: Uint32Array;
  /** Trop de pixels rayés depuis la dernière lecture : l'image doit relire tous les traits. */
  toutRelire: boolean;
  /** La neige qui vole. */
  flocons: NeigeQuiVole;
  /** Ce qui est arrivé au dernier pas. */
  evenements: EvenementDeGlisse[];
}

/** Au plus autant de pixels rayés entre deux images. */
export const TRAITS_NEUFS = 4096;

/** Un nombre de 0 à 1, tiré de l'état. */
function tirer(e: EtatDesEtangs): number {
  e.hasard = pasDuHasard(e.hasard);
  return e.hasard / 4294967296;
}

/** Le petit étang (le premier, nu) : un ovale bosselé, tiré de la graine. Le haut de l'écran reste libre (les étoiles ramassées). */
export function formeDuPetitEtang(graine: number): FormeDeLEtang {
  let h = melange(graine, 1);
  const t = () => (h = pasDuHasard(h)) / 4294967296;
  return {
    cx: Math.round(W / 2),
    cy: 140,
    a: 138,
    b: 98,
    bosses: [
      { k: 2, ampleur: 0.03 + t() * 0.03, phase: t() * Math.PI * 2 },
      { k: 3, ampleur: 0.02 + t() * 0.03, phase: t() * Math.PI * 2 },
      { k: 5, ampleur: 0.01 + t() * 0.015, phase: t() * Math.PI * 2 },
    ],
  };
}

/** Le départ : l'enfant au bas de l'étang, immobile, qui regarde vers le haut. */
export function etatDeDepart(graine = GRAINE_DES_ETANGS, reglages: ReglagesDeLaGlisse = reglagesDuJeu()): EtatDesEtangs {
  const forme = formeDuPetitEtang(graine);
  return {
    graine,
    hasard: melange(graine, 2),
    pas: 0,
    forme,
    enfant: { x: forme.cx, y: forme.cy + forme.b * 0.55, vx: 0, vy: 0, cap: -Math.PI / 2, pirouette: 0, dansLaNeige: false, penche: 0 },
    reglages,
    traits: new Uint8Array(W * H),
    traitsNeufs: 0,
    neufs: new Uint32Array(TRAITS_NEUFS),
    toutRelire: false,
    flocons: {
      x: new Float32Array(FLOCONS),
      y: new Float32Array(FLOCONS),
      z: new Float32Array(FLOCONS),
      vx: new Float32Array(FLOCONS),
      vy: new Float32Array(FLOCONS),
      vz: new Float32Array(FLOCONS),
      vie: new Uint8Array(FLOCONS),
    },
    evenements: [],
  };
}

/** Raye un pixel de la glace. */
function rayer(e: EtatDesEtangs, x: number, y: number): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = yi * W + xi;
  if (e.traits[i] < 255) e.traits[i]++;
  if (e.traitsNeufs < TRAITS_NEUFS) e.neufs[e.traitsNeufs++] = i;
  else e.toutRelire = true;
}

/** Un trait droit d'un point à l'autre, pixel par pixel. */
function trait(e: EtatDesEtangs, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  // Le premier point a déjà été rayé au pas d'avant.
  for (let k = 1; k <= n; k++) rayer(e, x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
}

/** L'écart entre les deux patins, en pixels, de part et d'autre de la marche. */
const ECART = 1.5;

/** Les flocons : lancés par le « pouf », ils montent, retombent et fondent dans la neige. */
function lancerLesFlocons(e: EtatDesEtangs, force: number, nx: number, ny: number): void {
  const f = e.flocons;
  const combien = Math.round(10 + force * 26);
  let lances = 0;
  for (let i = 0; i < FLOCONS && lances < combien; i++) {
    if (f.vie[i] > 0) continue;
    const a = Math.atan2(ny, nx) + (tirer(e) - 0.5) * 2.6;
    const v = 15 + tirer(e) * 45 * (0.4 + force);
    f.x[i] = e.enfant.x + (tirer(e) - 0.5) * 6;
    f.y[i] = e.enfant.y + (tirer(e) - 0.5) * 4;
    f.z[i] = 1 + tirer(e) * 3;
    f.vx[i] = Math.cos(a) * v;
    f.vy[i] = Math.sin(a) * v * 0.7;
    f.vz[i] = 30 + tirer(e) * 50 * (0.5 + force);
    f.vie[i] = 25 + Math.floor(tirer(e) * 30);
    lances++;
  }
}

function avancerLesFlocons(e: EtatDesEtangs): void {
  const f = e.flocons;
  const dt = 1 / 50;
  for (let i = 0; i < FLOCONS; i++) {
    if (f.vie[i] === 0) continue;
    f.vz[i] -= 160 * dt;
    f.x[i] += f.vx[i] * dt;
    f.y[i] += f.vy[i] * dt;
    f.z[i] += f.vz[i] * dt;
    f.vx[i] *= 0.96;
    f.vy[i] *= 0.96;
    if (f.z[i] <= 0) {
      f.z[i] = 0;
      f.vx[i] = 0;
      f.vy[i] = 0;
      f.vz[i] = 0;
    }
    f.vie[i]--;
  }
}

const normale = { x: 0, y: 0 };

/** Avance d'un pas : la glisse, les traits des patins, la neige qui vole. Rend ce qui est arrivé. */
export function avancer(e: EtatDesEtangs, c: CommandeDeGlisse): readonly EvenementDeGlisse[] {
  const p = e.enfant;
  const x0 = p.x;
  const y0 = p.y;
  const cap0 = Math.atan2(p.vy, p.vx);
  const pouf = glisser(p, c, e.forme, e.reglages, e.evenements);
  // Les deux patins rayent la glace, de part et d'autre de la marche ; pas dans la neige, ni à l'arrêt.
  if (!p.dansLaNeige && Math.hypot(p.x - x0, p.y - y0) > 0.05) {
    const cap1 = Math.atan2(p.vy, p.vx);
    for (let cote = -1; cote <= 1; cote += 2) {
      const ox0 = -Math.sin(cap0) * ECART * cote;
      const oy0 = Math.cos(cap0) * ECART * cote;
      const ox1 = -Math.sin(cap1) * ECART * cote;
      const oy1 = Math.cos(cap1) * ECART * cote;
      trait(e, x0 + ox0, y0 + oy0, p.x + ox1, p.y + oy1);
    }
  }
  if (pouf > 0) {
    // La neige vole vers le dehors et vers le haut, du côté de la congère.
    const u = e.forme;
    const dx = p.x - u.cx;
    const dy = p.y - u.cy;
    const l = Math.hypot(dx, dy) || 1;
    normale.x = dx / l;
    normale.y = dy / l;
    lancerLesFlocons(e, pouf, normale.x, normale.y);
  }
  avancerLesFlocons(e);
  e.pas++;
  return e.evenements;
}

/**
 * Lit les pixels rayés depuis la dernière fois, et remet le compte à zéro.
 * S'il y en a eu trop, rend faux : il faut tout relire dans `traits`.
 */
export function lireLesTraitsNeufs(e: EtatDesEtangs, chaque: (i: number, fois: number) => void): boolean {
  const complet = !e.toutRelire;
  if (complet) for (let k = 0; k < e.traitsNeufs; k++) chaque(e.neufs[k], e.traits[e.neufs[k]]);
  e.traitsNeufs = 0;
  e.toutRelire = false;
  return complet;
}

/** La vitesse de l'enfant, en pixels par seconde. */
export function vitesse(e: EtatDesEtangs): number {
  return Math.hypot(e.enfant.vx, e.enfant.vy);
}
