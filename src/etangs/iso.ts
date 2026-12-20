/**
 * La vue isométrique des étangs (docs/etangs.md, « L'écran ») : des cases en losange de 32 × 16 pixels,
 * des marches de 8 pixels, comme les jeux isométriques de l'Amiga. Sans Phaser.
 *
 * Le monde se mesure en cases (x, y) et en niveaux (z). À l'écran :
 * - x avance vers le bas à droite (le « sud-est » de l'écran) ;
 * - y avance vers le bas à gauche (le « sud-ouest ») ;
 * - z monte.
 * Un tableau fait COLONNES × RANGEES cases ; le coin (0, 0) est la pointe du haut du losange.
 */

import { H, W } from '../config';

/** La demi-largeur et la demi-hauteur d'une case à l'écran, en pixels. */
export const DEMI_L = 16;
export const DEMI_H = 8;
/** La hauteur d'un niveau (une marche), en pixels. */
export const MARCHE = 8;

/** La taille d'un tableau, en cases. */
export const COLONNES = 12;
export const RANGEES = 10;

/** Le bandeau du bas (les étoiles ramassées), en pixels. */
export const BANDEAU = 24;

/** Où tombe le coin (0, 0, 0) d'un tableau à l'écran : le losange centré au-dessus du bandeau. */
export const ORIGINE_X = Math.round(W / 2 - ((COLONNES - RANGEES) * DEMI_L) / 2);
export const ORIGINE_Y = H - BANDEAU - 6 - (COLONNES + RANGEES) * DEMI_H - MARCHE;

/** La colonne de l'écran d'un point du tableau. */
export function ecranX(x: number, y: number): number {
  return ORIGINE_X + (x - y) * DEMI_L;
}

/** La ligne de l'écran d'un point du tableau, à la hauteur z. */
export function ecranY(x: number, y: number, z: number): number {
  return ORIGINE_Y + (x + y) * DEMI_H - z * MARCHE;
}

/**
 * La profondeur d'un point : plus elle est grande, plus il est près de nous.
 * Deux points qui tombent sur le même pixel se comparent ainsi (le tampon de profondeur du rendu).
 */
export function profondeurDe(x: number, y: number, z: number): number {
  return x + y + z;
}

const RACINE = Math.SQRT1_2;

/** Une direction rendue par `versLeMonde`, réutilisée (aucune mémoire jetée). */
export interface Direction {
  x: number;
  y: number;
}

/**
 * Une poussée donnée à l'écran (la flèche du haut, le stick) tournée vers le monde, d'un huitième de tour :
 * le haut de l'écran pousse vers (−1, −1), la droite vers (1, −1), et les diagonales suivent les bords des cases
 * (haut-droite pousse le long de −y). La longueur ne change pas.
 */
export function versLeMonde(sx: number, sy: number, sortie: Direction): Direction {
  sortie.x = (sx + sy) * RACINE;
  sortie.y = (sy - sx) * RACINE;
  return sortie;
}

/** L'inverse : une direction du monde rendue à l'écran (pour les tests et le doigt). */
export function versLEcran(wx: number, wy: number, sortie: Direction): Direction {
  sortie.x = (wx - wy) * RACINE;
  sortie.y = (wx + wy) * RACINE;
  return sortie;
}
