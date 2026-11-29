import { H, W } from '../config';
import { ECLAT, IMPACTS, tempsDeLaLigne } from './minutage';

/**
 * Le vol des lettres du logo : chacune part du fond des étoiles, au centre, toute petite, et fonce vers nous
 * en grossissant (de plus en plus vite), jusqu'à la barrière invisible. Là, elle se cogne : elle s'écrase un peu,
 * rebondit et se fige à sa place dans le logo. L'écran tremble, une onde lumineuse dessine la barrière.
 */

export interface PlaceDeLettre {
  lettre: string;
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

/** Le logo, centré sur l'écran. */
export function origineDuLogo(largeur: number, hauteur: number): { x: number; y: number } {
  return { x: Math.round((W - largeur) / 2), y: Math.round((H - hauteur) / 2) };
}

/** La profondeur de départ : la lettre naît 7 fois plus petite qu'à l'arrivée. */
const PROFONDEUR_DE_DEPART = 7;

/** La durée du vol, en secondes : les premières lettres prennent leur temps, les dernières filent. */
export function dureeDuVol(i: number): number {
  return i < 8 ? 1.1 : 0.8;
}

export const tempsDImpact = (i: number) => tempsDeLaLigne(IMPACTS[i]);
export const TEMPS_DE_L_ECLAT = tempsDeLaLigne(ECLAT);

export interface EtatDeLettre {
  /** Le centre de la lettre à l'écran. */
  x: number;
  y: number;
  /** L'échelle en largeur et en hauteur (1 : sa taille dans le logo). */
  ex: number;
  ey: number;
  /** La profondeur (pour dessiner les plus lointaines d'abord). */
  z: number;
}

/**
 * La lettre i au temps t, ou null si elle n'est pas encore partie.
 * `cx`, `cy` : le centre de la lettre une fois en place. Elle part du centre de l'écran.
 */
export function etatDeLettre(i: number, t: number, cx: number, cy: number): EtatDeLettre | null {
  const impact = tempsDImpact(i);
  const vol = dureeDuVol(i);
  if (t < impact - vol) return null;
  if (t < impact) {
    const u = (t - (impact - vol)) / vol;
    // De plus en plus vite : elle fonce sur nous.
    const z = PROFONDEUR_DE_DEPART - (PROFONDEUR_DE_DEPART - 1) * Math.pow(u, 1.6);
    const k = 1 / z;
    return { x: W / 2 + (cx - W / 2) * k, y: H / 2 + (cy - H / 2) * k, ex: k, ey: k, z };
  }
  // Le choc : écrasée contre la barrière (plus large, moins haute), puis un petit rebond qui s'amortit.
  const d = t - impact;
  const ecrase = Math.exp(-d / 0.07);
  const rebond = 1 - 0.1 * Math.sin(d * 22) * Math.exp(-d / 0.13);
  return { x: cx, y: cy, ex: (1 + 0.24 * ecrase) * rebond, ey: (1 - 0.2 * ecrase) * rebond, z: 1 };
}

/** Le tremblement de l'écran : la somme des chocs récents, plus fort pour le dernier S. */
export function tremblement(t: number): { x: number; y: number } {
  let x = 0;
  let y = 0;
  IMPACTS.forEach((_, i) => {
    const d = t - tempsDImpact(i);
    if (d < 0 || d > 0.5) return;
    const force = i === IMPACTS.length - 1 ? 6 : i >= 8 ? 2 : 3;
    const a = force * Math.exp(-d / 0.09);
    x += a * Math.sin(d * 71 + i);
    y += a * Math.cos(d * 53 + i * 2);
  });
  return { x: Math.round(x), y: Math.round(y) };
}

/** L'onde lumineuse d'un choc : son rayon et sa force (0 : éteinte), d secondes après. */
export function onde(d: number, grande: boolean): { rayon: number; force: number } {
  if (d < 0 || d > 0.6) return { rayon: 0, force: 0 };
  return { rayon: 4 + d * (grande ? 420 : 170), force: Math.max(0, 1 - d / 0.6) };
}

/** L'éclair blanc du dernier S (0 à 1). */
export function eclair(t: number): number {
  const d = t - TEMPS_DE_L_ECLAT;
  return d < 0 ? 0 : Math.max(0, 1 - d / 0.25);
}

/** Le reflet qui balaie le logo une fois complet : sa position (en pixels le long de la diagonale), ou null. */
export function reflet(t: number, largeur: number): number | null {
  const d = t - TEMPS_DE_L_ECLAT - 0.4;
  if (d < 0) return null;
  const periode = 7;
  const u = (d % periode) / 1.1;
  return u <= 1 ? -30 + u * (largeur + 120) : null;
}
