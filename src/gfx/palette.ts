/**
 * Couleurs, à la manière de l'Amiga OCS : chaque canal n'a que 16 niveaux (0, 17, 34… 255),
 * soit 4 096 teintes en tout, dont 32 au plus à l'écran.
 */

/** Ramène une valeur de canal (0 à 255) au niveau Amiga le plus proche. */
export function amiga(v: number): number {
  return Math.min(15, Math.max(0, Math.round(v / 17))) * 17;
}

/** Vrai si la couleur (#rrggbb) existe sur Amiga. */
export function estCouleurAmiga(hex: string): boolean {
  const [r, g, b] = rgb(hex);
  return r % 17 === 0 && g % 17 === 0 && b % 17 === 0;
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
