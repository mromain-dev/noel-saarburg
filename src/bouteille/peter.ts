import type { NomDePeter } from './images';

/**
 * Peter dans le plan large du quai, en images, comme le porteur de la marche : les quatre images de son pas
 * et son arrêt (la planche du porteur, retournée : il marche vers la droite), puis les poses de la nouvelle planche :
 * il baisse les yeux vers l'eau, pose son sapin dans la neige, regarde, s'accroupit au bord des marches.
 * La scène coupe alors sur le gros plan de sa main.
 */

/** Le déroulé du plan large, en secondes depuis son début. */
export const TEMPS_QUAI = {
  /** Il quitte le pont, longe le quai vers la droite. */
  finDeLaMarche: 5,
  /** Il voit quelque chose dans l'eau : il baisse la tête. */
  regard: 5.5,
  /** Il pose son sapin dans la neige, debout. */
  pose: 6.9,
  /** Le sapin est planté ; Peter regarde l'eau, les mains vides. */
  plante: 7.9,
  /** Il s'accroupit au bord des marches. */
  accroupi: 8.6,
  fin: 9.4,
} as const;

/** Le quai, en pixels de la rue (voir src/marche/rue.ts) : les marches qui descendent à l'eau, la trouée du garde-corps. */
export const MARCHES = [
  { x: 361, y: 216 },
  { x: 368, y: 222 },
  { x: 375, y: 228 },
] as const;
export const TROUEE = [356, 388] as const;

/**
 * Où il marche : du pont jusqu'au haut des marches, en pixels de la rue (milieu des pieds).
 * Il s'arrête devant le mur clair de la maison violette : son manteau sombre s'y détache.
 */
export const DEPART = 180;
export const ARRET = 340;

/** Les images de chaque pose. Il change d'image de marche tous les 0,16 s, comme le porteur. */
export const IMAGES_DE_PETER = {
  marche: ['peter-marche-1', 'peter-marche-2', 'peter-marche-3', 'peter-marche-4'],
  arret: ['peter-arret'],
  regarde: ['peter-regarde'],
  pose: ['peter-pose'],
  baisse: ['peter-baisse'],
  accroupi: ['peter-accroupi'],
} as const satisfies Record<string, readonly NomDePeter[]>;

export type PoseDePeter = keyof typeof IMAGES_DE_PETER;

export interface EtatDePeter {
  /** Le milieu de ses pieds, en pixels de la rue. */
  x: number;
  pose: PoseDePeter;
  image: NomDePeter;
  /** Le sapin est planté dans la neige (sinon, il est sur son épaule ou dans ses mains, dans l'image de Peter). */
  sapinPlante: boolean;
}

/** Peter au temps τ du plan large. */
export function peterAuQuai(tau: number): EtatDePeter {
  const T = TEMPS_QUAI;
  const etat = (pose: PoseDePeter, x = ARRET, image = 0): EtatDePeter => {
    const images: readonly NomDePeter[] = IMAGES_DE_PETER[pose];
    return { x, pose, image: images[image % images.length], sapinPlante: tau >= T.plante };
  };
  if (tau < T.finDeLaMarche) return etat('marche', Math.round(DEPART + ((ARRET - DEPART) * Math.max(0, tau)) / T.finDeLaMarche), Math.floor(tau / 0.16));
  if (tau < T.regard) return etat('arret');
  if (tau < T.pose) return etat('regarde');
  if (tau < T.plante) return etat('pose');
  if (tau < T.accroupi) return etat('baisse');
  return etat('accroupi');
}
