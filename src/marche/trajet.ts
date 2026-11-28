import type { PoseDuPorteur } from '../ouverture/porteur';
import { W } from '../config';

/**
 * La marche du porteur (storyboard, plan 2) : il traverse la vieille ville de droite à gauche,
 * s'arrête devant la fonderie de cloches, longe la Sarre et s'arrête sur le pont, au pied de la cascade.
 * Positions en pixels de la rue (la couche de premier plan), temps en secondes depuis le début du plan.
 */

export const DUREE_MARCHE = 40;

/**
 * La rue, de gauche à droite : le pont, le quai de la Sarre, la fonderie et les maisons.
 * Deux images voisines se chevauchent de RACCORD pixels, où la suivante apparaît en tramage : pas de bord net.
 */
export const RACCORD = 24;
export const RUE = {
  pont: { x: 0, largeur: 206 },
  sarre: { x: 206 - RACCORD, largeur: 344 },
  fonderie: { x: 206 + 344 - 2 * RACCORD, largeur: 452 },
  largeur: 206 + 344 + 452 - 2 * RACCORD,
} as const;

/** Où il se trouve (bord gauche de son dessin, tourné vers la gauche) à chaque étape. */
export const ETAPES = {
  /** Au départ, devant les maisons à colombages. */
  depart: 800,
  /** Devant la vitrine de la fonderie, juste à droite de la cloche (à 115 pixels du bord de son image). */
  fonderie: 642,
  /** Au milieu du pont. */
  pont: 92,
} as const;

/** Le déroulé, en secondes. */
export const TEMPS_MARCHE = {
  arriveeFonderie: 6,
  /** Il lève la tête vers la cloche ; une cloche grave sonne une fois. */
  regardCloche: 7,
  cloche: 8,
  repart: 12,
  arriveePont: 35,
  /** Il lève les yeux vers une fenêtre éclairée, en haut. */
  regardFenetre: 36,
} as const;

/** Où se tient le porteur à l'écran, quand la caméra le suit : devant lui, la place de voir venir la rue. */
export const PORTEUR_A_L_ECRAN = 200;

export interface EtatDuPorteur {
  x: number;
  pose: PoseDuPorteur;
  image: number;
}

const entre = (a: number, b: number, u: number) => a + (b - a) * Math.min(1, Math.max(0, u));

/** Où en est le porteur au temps t de la marche. Il change d'image de marche tous les 0,12 s. */
export function etatDuPorteurDansLaMarche(t: number): EtatDuPorteur {
  const T = TEMPS_MARCHE;
  const pas = Math.floor(t / 0.12);
  if (t < T.arriveeFonderie) return { x: Math.round(entre(ETAPES.depart, ETAPES.fonderie, t / T.arriveeFonderie)), pose: 'marche', image: pas };
  if (t < T.repart) return { x: ETAPES.fonderie, pose: t >= T.regardCloche ? 'regard' : 'arret', image: 0 };
  if (t < T.arriveePont) {
    return { x: Math.round(entre(ETAPES.fonderie, ETAPES.pont, (t - T.repart) / (T.arriveePont - T.repart))), pose: 'marche', image: pas };
  }
  return { x: ETAPES.pont, pose: t >= T.regardFenetre ? 'regard' : 'arret', image: 0 };
}

/** La caméra suit le porteur, sans sortir de la rue. Renvoie le bord gauche de l'écran, en pixels de la rue. */
export function camera(xPorteur: number): number {
  return Math.round(Math.min(RUE.largeur - W, Math.max(0, xPorteur - PORTEUR_A_L_ECRAN)));
}

/** Du crépuscule (0) à la nuit (1), pendant la marche. */
export function tombeeDeLaNuit(t: number): number {
  return Math.min(1, Math.max(0, t / (DUREE_MARCHE - 2)));
}
