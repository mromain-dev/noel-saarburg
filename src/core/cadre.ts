import { H, W } from '../config';

/**
 * Le cadre du jeu dans la fenêtre, en nombres seuls (sans Phaser, testé) : l'agrandissement par un nombre entier
 * de pixels réels, et la place gardée à côté de l'image pour la manette à l'écran (src/input/manetteAEcran.ts).
 * Le reste (lire la fenêtre, appliquer le zoom) est dans src/core/cadrage.ts.
 */

/** La largeur gardée de chaque côté de l'image pour la manette à l'écran, en pixels CSS. */
export const RESERVE_COTE = 104;
/** La largeur minimale d'une bande laissée par l'image en plein écran pour y poser la manette sans chevaucher le jeu. */
export const BANDE_MIN = 100;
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

/** Où se met la manette à l'écran : dans les bandes latérales, par-dessus le jeu, ou dessous (écran debout). */
export type PlaceDeLaManette = 'bandes' | 'par-dessus' | 'dessous';

export interface Cadre {
  zoom: number;
  /** null : pas de manette à l'écran. */
  place: PlaceDeLaManette | null;
  /** La hauteur où l'image se centre : toute la fenêtre, ou ce qui reste au-dessus de la manette. */
  hauteur: number;
}

/**
 * Le cadre du jeu. Sans manette à l'écran, l'image prend toute la place.
 * Avec, sur un écran couché, l'image ne rapetisse jamais :
 * - si les bandes noires font au moins BANDE_MIN de chaque côté : « bandes » ;
 * - sinon, si l'image garde sa taille en laissant RESERVE_BAS dessous (une tablette) : « dessous » ;
 * - sinon : « par-dessus », l'image garde son zoom maximal.
 * Sur un écran debout : « dessous », on garde RESERVE_BAS sous l'image.
 */
export function choisirLeCadre(vw: number, vh: number, dpr: number, manette: boolean): Cadre {
  const plein = zoomDuJeu(vw, vh, dpr);
  if (!manette) return { zoom: plein, place: null, hauteur: vh };
  if (vw > vh) {
    const bande = (vw - W * plein) / 2;
    if (bande >= BANDE_MIN) return { zoom: plein, place: 'bandes', hauteur: vh };
    // Assez de place sous l'image sans la rapetisser (une tablette) : la manette dessous, rien ne couvre le jeu.
    if (zoomDuJeu(vw, vh - RESERVE_BAS, dpr) >= plein) return { zoom: plein, place: 'dessous', hauteur: vh - RESERVE_BAS };
    return { zoom: plein, place: 'par-dessus', hauteur: vh };
  }
  return { zoom: zoomDuJeu(vw, vh - RESERVE_BAS, dpr), place: 'dessous', hauteur: vh - RESERVE_BAS };
}
