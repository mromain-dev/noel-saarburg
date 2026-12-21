import { emballer, vue32 } from '../gfx/tampon';
import { H, W } from '../config';
import type { EcranAnime } from '../gfx/cycle';
import { bayer, rgb } from '../gfx/palette';
import { couleurDuCiel, ETOILES } from '../marche/decor';
import { bruit } from '../ouverture/givre';
import { DECALAGE_DE_LA_FENETRE, couleurDeLaVitreDuDehors } from '../ouverture/vitreDehors';

/**
 * La caméra monte (storyboard, plan 3) : le porteur a levé les yeux ; la caméra monte le long d'une haute façade
 * à colombages, jusqu'à une grande fenêtre givrée, éclairée de l'intérieur, où l'on ne voit personne.
 * Puis la fenêtre emplit l'écran, en tramage : on va passer de l'autre côté de la vitre.
 * Temps en secondes depuis le début du plan.
 */

export const DUREE_MONTEE = 8;

export const TEMPS_MONTEE = {
  /** La caméra arrive en haut, la grande fenêtre au milieu de l'écran. */
  finDuDefilement: 5,
  /** La fenêtre vue du dehors emplit l'écran, pixel par pixel. */
  fondu: 5.6,
  finDuFondu: 6.8,
} as const;

/** La façade : sa hauteur, et le haut de l'écran (en pixels de la façade) au départ et à l'arrivée. */
export const FACADE = { hauteur: 553, depart: 553 - H, arrivee: 0 } as const;

const adoucir = (v: number) => {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
};

/** Le haut de l'écran, en pixels de la façade : la caméra démarre et s'arrête en douceur. */
export function hauteurDeCamera(t: number): number {
  return Math.round(FACADE.depart + (FACADE.arrivee - FACADE.depart) * adoucir(t / TEMPS_MONTEE.finDuDefilement));
}

/** Part de l'écran (0 à 1) déjà passée à la fenêtre vue du dehors. */
export function fonduVersLaVitre(t: number): number {
  return Math.min(1, Math.max(0, (t - TEMPS_MONTEE.fondu) / (TEMPS_MONTEE.finDuFondu - TEMPS_MONTEE.fondu)));
}

/** Les gros flocons qui filent : quand la caméra monte, ils semblent tomber plus vite. */
const FLOCONS = Array.from({ length: 40 }, (_, i) => ({ x: Math.floor(bruit(i, 51) * W), y: bruit(i, 52) * H, vitesse: 30 + bruit(i, 53) * 30, gros: i % 4 === 0 }));

export class RenduDeLaMontee {
  private readonly neige = rgb('#eeeeff');
  private readonly etoile = rgb('#ccccff');
  private readonly vitre: [number, number, number][];

  constructor(readonly facade: EcranAnime) {
    // La fenêtre vue du dehors ne bouge pas : calculée une fois.
    this.vitre = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) this.vitre.push(rgb(couleurDeLaVitreDuDehors(x - DECALAGE_DE_LA_FENETRE, y)));
  }

  dessiner(t: number, sortie: Uint8ClampedArray | Uint8Array): void {
    const poser = (x: number, y: number, c: readonly number[]) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const o = (y * W + x) * 4;
      sortie[o] = c[0];
      sortie[o + 1] = c[1];
      sortie[o + 2] = c[2];
      sortie[o + 3] = 255;
    };
    // Le ciel de la nuit, par le copper, et quelques étoiles.
    const s32 = vue32(sortie);
    for (let y = 0; y < H; y++) {
      const c = couleurDuCiel(y, 1);
      if (s32) s32.fill(emballer(c, sortie), y * W, (y + 1) * W);
      else for (let x = 0; x < W; x++) poser(x, y, c);
    }
    for (const e of ETOILES) poser(e.x, e.y, this.etoile);
    // La façade, qui descend quand la caméra monte (centrée si plus étroite que l'écran).
    const haut = hauteurDeCamera(t);
    const ox = Math.round((W - this.facade.image.largeur) / 2);
    this.facade.poser(t, sortie, W, H, ox, -haut);
    // Les flocons : leur chute s'ajoute à la montée de la caméra.
    const montee = FACADE.depart - haut;
    for (const f of FLOCONS) {
      const y = Math.floor((((f.y + t * f.vitesse + montee) % H) + H) % H);
      poser(f.x, y, this.neige);
      if (f.gros) {
        poser(f.x + 1, y, this.neige);
        poser(f.x, y + 1, this.neige);
        poser(f.x + 1, y + 1, this.neige);
      }
    }
    // Puis la fenêtre vue du dehors emplit l'écran, en tramage.
    const part = fonduVersLaVitre(t);
    if (part <= 0) return;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < part) poser(x, y, this.vitre[y * W + x]);
  }
}
