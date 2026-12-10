import { H, W } from '../config';

/**
 * Le cadre du jeu dans la fenêtre, en nombres seuls (sans Phaser, testé) : l'agrandissement par un nombre entier
 * de pixels réels, et la place gardée à côté de l'image pour la manette à l'écran (src/input/manetteAEcran.ts).
 * Le reste (lire la fenêtre, appliquer le zoom) est dans src/core/cadrage.ts.
 */

/** La largeur gardée de chaque côté de l'image pour la manette à l'écran, en pixels CSS. */
export const RESERVE_COTE = 104;
/** La hauteur gardée sous l'image, quand la manette se met dessous (un téléphone tenu debout). */
export const RESERVE_BAS = 150;

/**
 * L'agrandissement de l'image dans une place donnée (en pixels CSS) : chaque pixel du jeu devient un carré net
 * de 2 × 2, 3 × 3… pixels réels. Sur un écran trop petit pour cela, on se contente de remplir la place.
 */
export function zoomDuJeu(largeur: number, hauteur: number, dpr: number): number {
  const l = Math.max(1, largeur);
  const h = Math.max(1, hauteur);
  const entier = Math.floor(Math.min((l * dpr) / W, (h * dpr) / H));
  return entier >= 2 ? entier / dpr : Math.min(l / W, h / H);
}

/** Où se met la manette à l'écran : de part et d'autre de l'image, ou dessous. */
export type PlaceDeLaManette = 'cotes' | 'bas';

export interface Cadre {
  zoom: number;
  /** null : pas de manette à l'écran. */
  place: PlaceDeLaManette | null;
  /** La hauteur où l'image se centre : toute la fenêtre, ou ce qui reste au-dessus de la manette. */
  hauteur: number;
}

/**
 * Le cadre du jeu. Sans manette à l'écran, l'image prend toute la place. Avec, on garde à la manette une bande
 * de chaque côté ou dessous, celle qui laisse l'image la plus grande (les côtés si c'est égal : on tient le téléphone couché).
 */
export function choisirLeCadre(vw: number, vh: number, dpr: number, manette: boolean): Cadre {
  if (!manette) return { zoom: zoomDuJeu(vw, vh, dpr), place: null, hauteur: vh };
  const cotes = zoomDuJeu(vw - 2 * RESERVE_COTE, vh, dpr);
  const bas = zoomDuJeu(vw, vh - RESERVE_BAS, dpr);
  if (cotes >= bas) return { zoom: cotes, place: 'cotes', hauteur: vh };
  return { zoom: bas, place: 'bas', hauteur: vh - RESERVE_BAS };
}
