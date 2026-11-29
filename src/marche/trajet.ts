import { W } from '../config';
import type { PoseDuPorteur } from '../ouverture/porteur';
import { FONDERIE, LONGUEUR_DE_LA_RUE, PONT, taille } from './rue';

/**
 * La marche du porteur (storyboard, plan 2) : il traverse la vieille ville de droite à gauche,
 * s'arrête devant la fonderie de cloches, longe la Sarre et s'arrête sur le pont, au pied de la cascade.
 * Positions en pixels de la rue (la couche de premier plan), temps en secondes depuis le début du plan.
 */

export const DUREE_MARCHE = 40;

/** La rue, de gauche à droite : le pont, puis les maisons et la fonderie (voir rue.ts). */
export const RUE = { largeur: LONGUEUR_DE_LA_RUE } as const;

/** Où il se trouve (bord gauche de son dessin, tourné vers la gauche) à chaque étape. */
export const ETAPES = {
  /** Devant la vitrine de la fonderie, juste à droite de la cloche. */
  fonderie: FONDERIE.x + 68,
  /** Au départ, devant les maisons, six secondes de marche avant la fonderie. */
  depart: FONDERIE.x + 68 + 168,
  /** Au milieu du pont. */
  pont: PONT.x + Math.round(taille('pont')[0] / 2) - 11,
} as const;

/** Le déroulé, en secondes. */
export const TEMPS_MARCHE = {
  arriveeFonderie: 6,
  /** Il lève la tête vers la cloche ; une cloche grave sonne une fois, au début de la mesure 5 de la musique. */
  regardCloche: 7,
  cloche: 9,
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

/** Où en est le porteur au temps t de la marche. Il change d'image de marche tous les 0,16 s (quatre images par pas double). */
export function etatDuPorteurDansLaMarche(t: number): EtatDuPorteur {
  const T = TEMPS_MARCHE;
  const pas = Math.floor(t / 0.16);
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
