import { H, W } from '../config';
import { type Rgb, melanger } from '../gfx/copper';
import { bayer, rgb } from '../gfx/palette';
import { bruit } from '../ouverture/givre';
import { couleurDuCiel } from './decor';
import { QUAI, SOL } from './rue';

/**
 * Le bas de la rue, dessiné par le jeu : le trottoir enneigé, le bord et le mur du quai, le garde-corps,
 * et la rivière, qui reflète le ciel copper et les fenêtres allumées en tremblant.
 */

type Poser = (x: number, y: number, c: readonly number[]) => void;

/** Les neiges du trottoir, du bord et du garde-corps : le soir les teinte comme celles des images (voir teintesDuSoir). */
export const NEIGES_DU_QUAI = ['#eef0ff', '#d4d9f4', '#b4bbe4', '#9098cc', '#f6f8ff', '#e2e6fb'] as const;
const PIERRE = ['#2a2440', '#3a3358', '#4c4670', '#5e5a86'].map(rgb);
const JOINT = rgb('#1a1428');
const FER = rgb('#1c1630');
const PROFOND = rgb('#05081e');
const REFLET_CLAIR = rgb('#8899ee');

/** Le trottoir et le mur du quai, de la colonne d'écran `de` jusqu'au bord droit. `x0` : le bord gauche de l'écran, en pixels de la rue. */
export function dessinerTrottoirEtQuai(poser: Poser, de: number, x0: number, neige: readonly Rgb[]): void {
  for (let x = Math.max(0, de); x < W; x++) {
    const xr = x + x0;
    // Le trottoir : l'ombre des maisons en haut, puis la neige tassée, quelques traces de pas.
    for (let y = QUAI.trottoir; y < QUAI.bord; y++) {
      const u = y - QUAI.trottoir;
      let k = u < 2 ? 3 - (bayer(x, y) < 0.5 ? 1 : 0) : u < 4 ? 1 + (bayer(x, y) < 0.35 ? 1 : 0) : 0;
      if (k === 0 && bruit(xr >> 1, y) > 0.86) k = 2;
      poser(x, y, neige[k]);
    }
    // Le bord du quai, la neige qui déborde un peu.
    for (let y = QUAI.bord; y < QUAI.mur; y++) poser(x, y, y === QUAI.bord || bruit(xr, 3) > 0.5 ? neige[4] : neige[1]);
    // Le mur : des rangs de pierres décalés.
    for (let y = QUAI.mur; y < QUAI.eau; y++) {
      const rang = Math.floor((y - QUAI.mur) / 6);
      const joint = (y - QUAI.mur) % 6 === 5 || (xr + (rang % 2 ? 7 : 0)) % 14 === 0;
      const k = Math.floor(bruit(Math.floor((xr + (rang % 2 ? 7 : 0)) / 14), rang) * 3.5);
      poser(x, y, joint ? JOINT : PIERRE[Math.min(3, k)]);
    }
  }
}

/** Le garde-corps en fer forgé, au bord du quai : il passe devant les jambes du porteur. */
export function dessinerGardeCorps(poser: Poser, de: number, x0: number, neige: readonly Rgb[]): void {
  const haut = SOL - 7;
  for (let x = Math.max(0, de); x < W; x++) {
    const xr = x + x0;
    poser(x, haut - 1, neige[5]);
    poser(x, haut, FER);
    poser(x, SOL + 1, FER);
    if (((xr % 9) + 9) % 9 === 0) for (let y = haut; y < QUAI.bord; y++) poser(x, y, FER);
  }
}

/** Une lumière qui se reflète dans l'eau : une fenêtre, une lanterne, une vitrine. */
const estLumiere = (r: number, g: number, b: number) => r > 180 && g > 110 && b < 150;

/**
 * La rivière, sur toute la largeur où `libre(x, y)` le permet (pas sous les pierres du pont) :
 * chaque ligne reflète le ciel copper, plus sombre ; les lumières des maisons s'y reflètent en tremblant,
 * et de petites rides claires glissent avec le courant.
 */
export function dessinerEau(sortie: Uint8ClampedArray | Uint8Array, t: number, nuit: number, x0: number, libre: (x: number, y: number) => boolean): void {
  const ecrire = (x: number, y: number, c: readonly number[]) => {
    const o = (y * W + x) * 4;
    sortie[o] = c[0];
    sortie[o + 1] = c[1];
    sortie[o + 2] = c[2];
    sortie[o + 3] = 255;
  };
  for (let y = QUAI.eau; y < H; y++) {
    const d = y - QUAI.eau;
    // Le ciel vu dans l'eau : la ligne du ciel symétrique, assombrie, une teinte par ligne (copper).
    const fond: Rgb = melanger(couleurDuCiel(150 - d * 3, nuit), PROFOND, 0.5 + d * 0.006);
    const ride: Rgb = melanger(fond, REFLET_CLAIR, 0.35);
    // Les reflets viennent du bas des façades, écrasés et décalés par les vagues.
    const ys = QUAI.trottoir - 2 - d * 2;
    const vague = Math.round(Math.sin(y * 0.9 + t * 3.2) * (0.8 + d * 0.08));
    for (let x = 0; x < W; x++) {
      if (!libre(x, y)) continue;
      const xs = Math.min(W - 1, Math.max(0, x + vague));
      const o = (ys * W + xs) * 4;
      if (ys >= 0 && estLumiere(sortie[o], sortie[o + 1], sortie[o + 2]) && bayer(x, y) < 0.72 - d * 0.012) {
        ecrire(x, y, [sortie[o], sortie[o + 1], sortie[o + 2]]);
        continue;
      }
      const courant = bruit(Math.floor((x + x0 * 1 + t * 14) / 6), y) > 0.9 - d * 0.002;
      ecrire(x, y, courant ? ride : fond);
    }
  }
}
