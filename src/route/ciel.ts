/**
 * L'horloge du ciel de la route : une seule pour toute la course (docs/route.md, « Le jour et la nuit »).
 * `heure` va de 0 à 1,5 : le jour (0), le soir (0,25), la nuit (0,5), l'aube (0,75), le jour (1), le soir (1,25), la nuit (1,5).
 * Entre deux repères, tout se mêle, par paliers (comme les fondus de palette de l'Amiga) :
 * le ciel copper, l'ambiance (la lumière qui baigne tout), le soleil ou la lune.
 */

import { W } from '../config';
import { generateur } from '../core/hasard';
import type { Rgb } from '../gfx/copper';
import { rgb } from '../gfx/palette';
import { HORIZON } from './projection';

export type Moment = 'jour' | 'soir' | 'nuit' | 'aube';

/** Les repères de l'horloge, un tous les quarts. */
const MOMENTS: readonly Moment[] = ['jour', 'soir', 'nuit', 'aube'];

/** Les paliers de l'horloge par quart : deux heures voisines ne diffèrent que d'un palier. */
export const PALIERS_DE_L_HEURE = 16;

/** Les ciels copper, du haut vers l'horizon. */
export const CIELS: Readonly<Record<Moment, readonly string[]>> = {
  jour: ['#3a6ec8', '#6a9ae0', '#a8c8f0', '#dce8f8'],
  soir: ['#2a2a78', '#7a3a8a', '#ee6a6a', '#ffb060'],
  nuit: ['#000008', '#020416', '#060c28', '#101842'],
  aube: ['#2a2a6a', '#6a4a9a', '#e88aa8', '#ffd28a'],
};

/**
 * L'ambiance de chaque moment : ce que la lumière du ciel fait à chaque couleur (rouge, vert, bleu).
 * Plus de 1 : la lumière pliée (`plier`) rend la couleur du dessin, sans la dépasser.
 */
export const AMBIANCES: Readonly<Record<Moment, Rgb>> = {
  jour: [1.45, 1.45, 1.45],
  soir: [1.05, 0.78, 0.72],
  nuit: [0.2, 0.24, 0.42],
  aube: [0.78, 0.62, 0.86],
};

/** Le soleil (ou la lune) de chaque moment : d'où il éclaire (x vers la droite, y vers le haut, z devant), sa couleur, sa force. */
export const ASTRES: Readonly<Record<Moment, { vers: readonly [number, number, number]; couleur: Rgb; force: number }>> = {
  jour: { vers: [0.55, 0.6, -0.58], couleur: [1, 0.97, 0.9], force: 0.9 },
  soir: { vers: [-0.85, 0.2, 0.48], couleur: [1.1, 0.62, 0.32], force: 0.95 },
  nuit: { vers: [-0.5, 0.55, 0.67], couleur: [0.3, 0.36, 0.6], force: 0.35 },
  aube: { vers: [0.8, 0.18, 0.57], couleur: [1.0, 0.7, 0.6], force: 0.6 },
};

/** L'heure ramenée à son palier. */
export function auPalier(heure: number): number {
  return Math.round(heure * 4 * PALIERS_DE_L_HEURE) / (4 * PALIERS_DE_L_HEURE);
}

/** Les deux repères qui encadrent une heure, et la part du second. */
export interface Reperes {
  a: Moment;
  b: Moment;
  f: number;
}

/** Les deux repères qui encadrent l'heure, et la part du second. */
export function reperes(heure: number): Reperes {
  return reperesDans(heure, { a: 'jour', b: 'soir', f: 0 });
}

/** Comme `reperes`, écrit dans `r` : l'image, qui le demande à chaque fois, ne jette rien. */
export function reperesDans(heure: number, r: Reperes): Reperes {
  const h = Math.max(0, auPalier(heure)) * 4;
  const i = Math.floor(h);
  r.a = MOMENTS[i % 4];
  r.b = MOMENTS[(i + 1) % 4];
  r.f = h - i;
  return r;
}

const mele3 = (a: Rgb, b: Rgb, f: number): Rgb => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];

const CIELS_RGB: Record<Moment, Rgb[]> = { jour: CIELS.jour.map(rgb), soir: CIELS.soir.map(rgb), nuit: CIELS.nuit.map(rgb), aube: CIELS.aube.map(rgb) };

/** La teinte du ciel sur la ligne y, à cette heure : une teinte par ligne, mêlée entre les deux ciels voisins. */
export function couleurDuCiel(heure: number, y: number): Rgb {
  const s: [number, number, number] = [0, 0, 0];
  couleurDuCielDans(reperes(heure), y, s);
  return s;
}

/**
 * Comme `couleurDuCiel`, pour des repères déjà calculés, écrite dans `sortie` : l'image en demande une par ligne,
 * à chaque fois, sans rien jeter. Les mêmes calculs, dans le même ordre (le mélange de `melanger`, src/gfx/copper.ts).
 */
export function couleurDuCielDans(r: Reperes, y: number, sortie: number[] | Float64Array): void {
  const ca = CIELS_RGB[r.a];
  const cb = CIELS_RGB[r.b];
  const v = Math.min(HORIZON, Math.max(0, y)) / HORIZON;
  const ua = v * (ca.length - 1);
  const ia = Math.min(ca.length - 2, Math.floor(ua));
  const fa = ua - ia;
  const ub = v * (cb.length - 1);
  const ib = Math.min(cb.length - 2, Math.floor(ub));
  const fb = ub - ib;
  for (let k = 0; k < 3; k++) {
    const la = ca[ia][k] + (ca[ia + 1][k] - ca[ia][k]) * fa;
    const lb = cb[ib][k] + (cb[ib + 1][k] - cb[ib][k]) * fb;
    // `amiga`, écrit ici : un nombre à virgule passé à une fonction serait emballé, donc jeté.
    sortie[k] = Math.min(255, Math.max(0, Math.round(la + (lb - la) * r.f)));
  }
}

/** L'ambiance à cette heure. */
export function ambiance(heure: number): Rgb {
  const { a, b, f } = reperes(heure);
  return mele3(AMBIANCES[a], AMBIANCES[b], f);
}

/** Comme `ambiance`, pour des repères déjà calculés, écrite dans `sortie` (rien de jeté). */
export function ambianceDans(r: Reperes, sortie: number[] | Float64Array): void {
  const A = AMBIANCES[r.a];
  const B = AMBIANCES[r.b];
  for (let k = 0; k < 3; k++) sortie[k] = A[k] + (B[k] - A[k]) * r.f;
}

/** Le soleil, ou la lune, à cette heure : direction (unitaire), couleur, force. */
export function soleil(heure: number): { vers: [number, number, number]; couleur: Rgb; force: number } {
  const { a, b, f } = reperes(heure);
  const A = ASTRES[a];
  const B = ASTRES[b];
  const v = [0, 1, 2].map((k) => A.vers[k] + (B.vers[k] - A.vers[k]) * f);
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return { vers: [v[0] / n, v[1] / n, v[2] / n], couleur: mele3(A.couleur, B.couleur, f), force: A.force + (B.force - A.force) * f };
}

/** Combien on est dans la nuit, de 0 (plein jour) à 1 (pleine nuit) : les étoiles, les fenêtres, les phares. */
export function nuit(heure: number): number {
  const { a, b, f } = reperes(heure);
  const n: Record<Moment, number> = { jour: 0, soir: 0.45, nuit: 1, aube: 0.4 };
  return n[a] + (n[b] - n[a]) * f;
}

/**
 * La lumière pliée : jusqu'à 0,8 elle multiplie la couleur telle quelle ; au-dessus, elle monte de moins en moins vite
 * et rend la couleur du dessin à 1,4, sans jamais la dépasser.
 */
export function plier(l: number): number {
  if (l <= 0.8) return Math.max(0, l);
  const u = Math.min(1, (l - 0.8) / 0.6);
  return 0.8 + 0.2 * (1 - (1 - u) * (1 - u));
}

/**
 * La table de l'heure : pour chaque teinte de la palette (dessinée de jour), sa teinte à cette heure, sous l'ambiance seule.
 * `brille` : les indices qui brillent seuls (gardent leur couleur).
 */
export function tableDeLHeure(palette: readonly Rgb[], heure: number, brille: ReadonlySet<number> = new Set()): Rgb[] {
  const amb = ambiance(heure);
  return palette.map((c, i) => (brille.has(i) ? c : [Math.round(c[0] * plier(amb[0])), Math.round(c[1] * plier(amb[1])), Math.round(c[2] * plier(amb[2]))]));
}

/** Les étoiles : leur place dans le ciel, toujours la même (tirée d'une graine fixe). */
export const ETOILES = (() => {
  const h = generateur(1986);
  const nombre = Math.round((70 * W) / 320);
  return Array.from({ length: nombre }, () => ({ x: Math.floor(h() * W), y: Math.floor(h() * (HORIZON - 12)), seuil: 0.3 + 0.6 * h(), clarte: 0.6 + 0.4 * h() }));
})();
