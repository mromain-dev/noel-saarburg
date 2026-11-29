import type { Rgb } from '../gfx/copper';
import { rgb } from '../gfx/palette';
import { bruit } from '../ouverture/givre';
import { tempsDeLaLigne, IMPACTS } from './minutage';

/**
 * Le champ d'étoiles en 3D : chaque étoile a une direction et une profondeur ; on avance vers elles.
 * Au départ, on file à toute vitesse (traînées) ; on ralentit quand les lettres arrivent.
 * À chaque impact sur la barrière, les étoiles proches reculent un instant.
 * Tout est une fonction du temps : la distance parcourue est calculée, pas accumulée (les tests redessinent n'importe quel instant).
 */

export const NOMBRE_D_ETOILES = 240;
/** La focale : à la profondeur 1, une direction de 1 tombe à ce nombre de pixels du centre. */
const FOCALE = 70;
const PROFONDEUR_MIN = 0.06;

export const TEINTES_ETOILES = ['#1a2250', '#33447a', '#6677bb', '#aabbee', '#eeeeff', '#ffffff', '#ffdd88', '#88eedd'].map(rgb);

/** Vitesses : le vol rapide du départ (profondeur par seconde), qui retombe à la croisière. */
const ELAN = 2.6;
const FREIN = 0.9;
const CROISIERE = 0.18;
/** Le recul des étoiles après un impact : son ampleur, et la durée de l'aller-retour. */
const RECUL = 0.05;
const DUREE_DU_RECUL = 0.18;

/** La distance parcourue dans la profondeur au temps t (t < 0 : on attend, en croisière lente). */
export function distance(t: number): number {
  if (t < 0) return CROISIERE * 0.5 * t;
  let d = CROISIERE * t + ELAN * FREIN * (1 - Math.exp(-t / FREIN));
  for (const l of IMPACTS) {
    const u = (t - tempsDeLaLigne(l)) / DUREE_DU_RECUL;
    if (u > 0) d -= RECUL * u * Math.exp(1 - u);
  }
  return d;
}

/** La vitesse au temps t (pour la longueur des traînées). */
export const vitesse = (t: number) => (distance(t + 0.01) - distance(t - 0.01)) / 0.02;

/** Où se trouve l'étoile i au temps t : position à l'écran, profondeur (1 : au loin, près de 0 : sur nous). */
export function etoile(i: number, t: number, cx: number, cy: number): { x: number; y: number; z: number } | null {
  const tour = (bruit(i, 91) + distance(t)) / (1 - PROFONDEUR_MIN);
  const cycle = Math.floor(tour);
  const z = 1 - (tour - cycle) * (1 - PROFONDEUR_MIN);
  // Chaque fois qu'elle nous dépasse, l'étoile repart du fond dans une autre direction.
  const a = bruit(i * 7 + cycle, 92) * Math.PI * 2;
  const r = 0.08 + Math.sqrt(bruit(i * 13 + cycle, 93)) * 2.4;
  return { x: cx + (Math.cos(a) * r * FOCALE) / z, y: cy + (Math.sin(a) * r * FOCALE * 0.85) / z, z };
}

/** La teinte d'une étoile selon sa profondeur : sombre au loin, blanche tout près ; quelques-unes dorées ou turquoise. */
export function teinteDEtoile(i: number, z: number): Rgb {
  const proche = Math.max(0, Math.min(5, Math.floor((1 - z) * 6.5)));
  if (proche >= 4 && i % 11 === 0) return TEINTES_ETOILES[6];
  if (proche >= 4 && i % 13 === 0) return TEINTES_ETOILES[7];
  return TEINTES_ETOILES[proche];
}
