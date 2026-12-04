/**
 * Couleurs, à la manière de l'Amiga 1200 (jeu de puces AGA) : 8 bits par canal, soit 16,8 millions de teintes,
 * dont 256 au plus sur une ligne d'écran pour le pixel art (voir COULEURS_MAX dans src/config.ts).
 * Les effets calculés n'ont pas de limite de couleurs depuis le 4 décembre 2026.
 * L'intro est d'abord partie sur l'Amiga de base (OCS, 4 096 teintes, 32 couleurs) ; elle est passée à l'AGA
 * le 28 novembre 2026, à la demande de Mathieu.
 */

/** Ramène une valeur de canal à un entier de 0 à 255 (les 256 niveaux de l'AGA). */
export function amiga(v: number): number {
  return Math.min(255, Math.max(0, Math.round(v)));
}

/** Vrai si la chaîne est une teinte AGA valide (#rrggbb). */
export function estCouleurAmiga(hex: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(hex);
}

export function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Matrice de tramage de Bayer 4 × 4 : alterne deux couleurs pour en imiter une troisième. */
export const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

/** Seuil de tramage d'un pixel, entre 0 et 1. */
export function bayer(x: number, y: number): number {
  return (BAYER4[y & 3][x & 3] + 0.5) / 16;
}
