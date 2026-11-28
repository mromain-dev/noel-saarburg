import { bayer } from '../gfx/palette';
import type { Carreau } from './carreaux';

/**
 * Le givre sur les carreaux. Chaque carreau a un niveau de givre, de 1 (couvert) à 0 (dégagé).
 * Le givre tient plus longtemps dans les coins, comme sur une vraie vitre, et son bord est irrégulier.
 */

/** Bruit fixe par pixel, entre 0 et 1 : toujours le même pour un même pixel. */
export function bruit(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** 0 au coin le plus proche, 1 au centre du carreau. */
export function distanceAuCoin(c: Carreau, x: number, y: number): number {
  const dx = Math.min(x - c.x, c.x + c.w - 1 - x) / (c.w / 2);
  const dy = Math.min(y - c.y, c.y + c.h - 1 - y) / (c.h / 2);
  return Math.min(1, Math.hypot(dx, dy) / Math.SQRT2);
}

/** Les couleurs du givre et des flocons, dans la palette de l'écran : blanc, pervenche, bleu clair. */
export const GIVRE_BLANC = '#eeeeff';
export const GIVRE_CLAIR = '#bbccff';
export const GIVRE_BLEU = '#8899ee';

export const SANS = 0;
export const GIVRE = 1;
export const BORD = 2;

/** État d'un pixel du carreau pour un niveau de givre donné : SANS, GIVRE ou BORD (la frange cristalline). */
export function etatGivre(c: Carreau, x: number, y: number, niveau: number): number {
  if (niveau >= 1) return GIVRE;
  if (niveau <= 0) return SANS;
  const tenue = 1 - distanceAuCoin(c, x, y) + 0.25 * bruit(x, y);
  const seuil = 1.25 * (1 - niveau);
  if (tenue <= seuil) return SANS;
  return tenue - seuil < 0.07 ? BORD : GIVRE;
}

/** Choix entre deux couleurs par tramage : vrai pour la couleur claire. */
export function clair(x: number, y: number, part: number): boolean {
  return part > bayer(x, y);
}

/** Courbe douce entre 0 et 1. */
export function adoucir(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

/**
 * Niveau de givre d'un carreau au temps `t` (en secondes) de la séquence.
 * Le givre commence à fondre à `debut`, carreau par carreau selon leur ordre, chacun en `duree` secondes.
 */
export function niveauGivre(ordre: number, t: number, debut = 1, ecart = 0.9, duree = 2.4): number {
  return 1 - adoucir((t - debut - ordre * ecart) / duree);
}
