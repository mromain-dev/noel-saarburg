/**
 * La carte de la ville, la nuit : une grille de cases, écrite en texte.
 * Sans Phaser. Voir docs/ville.md.
 *
 * Deux grilles de même taille :
 * - `GRILLE` dit ce qu'est chaque case (rue, façade, eau…) ;
 * - `GRILLE_DES_LIEUX` dit à quel lieu nommé elle appartient (quai, pont, place…).
 *
 * x va de gauche à droite (ouest → est), y de haut en bas (nord → sud).
 */

import type { EtatDeLaVille } from './etat';

/** Ce qu'est une case. */
export type TypeDeCase =
  | 'rue'
  | 'facade'
  | 'eau'
  /** La porte de la cour : fermée tant qu'on ne l'a pas ouverte avec la clé. */
  | 'porte'
  /** La porte de la grande maison sur la rue : condamnée, elle ne s'ouvre jamais. */
  | 'porte-condamnee'
  | 'tas-de-neige'
  | 'nid'
  /** La pièce où l'enfant était retenu. */
  | 'piece';

/** Les signes de `GRILLE`. */
export const SIGNES: Readonly<Record<string, TypeDeCase>> = {
  '.': 'rue',
  '#': 'facade',
  '~': 'eau',
  P: 'porte',
  X: 'porte-condamnee',
  '*': 'tas-de-neige',
  N: 'nid',
  E: 'piece',
};

/**
 * La ville. Le quai longe la Sarre (à l'ouest et au sud-ouest) ; le pont passe au-dessus de la cascade,
 * qui tombe entre la grande maison et la place.
 */
export const GRILLE: readonly string[] = [
  '################',
  '#####.#######N##',
  '#####.#######.##',
  '#*##...######.##',
  '#.............##',
  '~~~#X#~....*####',
  '~~~###~....#####',
  '~~~##E~##.*#####',
  '~~~##P.##.######',
  '~~~##.....######',
  '~~~#############',
  '################',
];

/** Les lieux nommés. */
export type Lieu =
  | 'quai'
  | 'pont'
  | 'fonderie'
  | 'place'
  | 'rue-haute'
  | 'grande-maison'
  | 'ruelle'
  | 'chien'
  | 'cour'
  | 'piece';

/** Les signes de `GRILLE_DES_LIEUX`. Une espace : aucun lieu (façade, eau). */
export const SIGNES_DES_LIEUX: Readonly<Record<string, Lieu>> = {
  q: 'quai',
  p: 'pont',
  f: 'fonderie',
  m: 'place',
  h: 'rue-haute',
  g: 'grande-maison',
  r: 'ruelle',
  c: 'chien',
  k: 'cour',
  e: 'piece',
};

export const GRILLE_DES_LIEUX: readonly string[] = [
  '                ',
  '     f       h  ',
  '     f       h  ',
  ' q  ppp      h  ',
  ' qqqpppmmmmhhh  ',
  '    g  mmmmh    ',
  '       mmmm     ',
  '     e   rm     ',
  '     kk  r      ',
  '     kkcrr      ',
  '                ',
  '                ',
];

export const LARGEUR = GRILLE[0].length;
export const HAUTEUR = GRILLE.length;

/** Les quatre directions, dans l'ordre d'un quart de tour à droite. */
export type Direction = 'nord' | 'est' | 'sud' | 'ouest';
export const DIRECTIONS: readonly Direction[] = ['nord', 'est', 'sud', 'ouest'];

/** Le pas d'une case dans chaque direction. */
export const PAS_DE: Readonly<Record<Direction, { dx: number; dy: number }>> = {
  nord: { dx: 0, dy: -1 },
  est: { dx: 1, dy: 0 },
  sud: { dx: 0, dy: 1 },
  ouest: { dx: -1, dy: 0 },
};

export interface Point {
  x: number;
  y: number;
}

/** Peter commence sur le quai, la lettre en main, face au pont. */
export const DEPART: Readonly<Point & { direction: Direction }> = { x: 1, y: 4, direction: 'est' };

/** Le chien garde la dernière case de la ruelle, devant la cour. */
export const CASE_DU_CHIEN: Readonly<Point> = { x: 7, y: 9 };

/** Les trois habitants, sans prénom. */
export type Habitant = 'marchande' | 'fondeur' | 'veilleur';
export const HABITANTS: readonly Habitant[] = ['marchande', 'fondeur', 'veilleur'];

/**
 * La case de chaque habitant. Ils ne bougent pas et on ne traverse pas leur case : aucune ne coupe un chemin.
 * La marchande, au coin sud-ouest de la place, loin du sapin ; le fondeur, au fond de sa rue, devant la fonderie ;
 * le veilleur, sur le pont, côté nord.
 */
export const PLACES_DES_HABITANTS: Readonly<Record<Habitant, Readonly<Point>>> = {
  marchande: { x: 7, y: 6 },
  fondeur: { x: 5, y: 1 },
  veilleur: { x: 6, y: 3 },
};

/** L'habitant de la case (x, y), ou null. */
export function habitantEn(x: number, y: number): Habitant | null {
  return HABITANTS.find((h) => PLACES_DES_HABITANTS[h].x === x && PLACES_DES_HABITANTS[h].y === y) ?? null;
}

/** La première case de la ruelle, en sortant de la place. */
export const ENTREE_DE_LA_RUELLE: Readonly<Point> = { x: 9, y: 7 };

export function dansLaCarte(x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < LARGEUR && y < HAUTEUR;
}

/** Ce qu'est la case (x, y). Hors de la carte : une façade. */
export function caseEn(x: number, y: number): TypeDeCase {
  if (!dansLaCarte(x, y)) return 'facade';
  return SIGNES[GRILLE[y][x]] ?? 'facade';
}

/** Le lieu de la case (x, y), ou `null` (façade, eau, hors de la carte). */
export function lieuEn(x: number, y: number): Lieu | null {
  if (!dansLaCarte(x, y)) return null;
  return SIGNES_DES_LIEUX[GRILLE_DES_LIEUX[y][x]] ?? null;
}

/** Toutes les cases d'un lieu. */
export function casesDuLieu(lieu: Lieu): Point[] {
  const cases: Point[] = [];
  for (let y = 0; y < HAUTEUR; y++) {
    for (let x = 0; x < LARGEUR; x++) if (lieuEn(x, y) === lieu) cases.push({ x, y });
  }
  return cases;
}

/**
 * Peter peut-il entrer dans la case (x, y) ?
 * La rue et la pièce, oui, sauf la case d'un habitant, et celle du chien tant qu'il n'est pas calmé ;
 * la porte de la cour, seulement ouverte ; tout le reste, non.
 */
export function franchissable(etat: Pick<EtatDeLaVille, 'drapeaux'>, x: number, y: number): boolean {
  if (habitantEn(x, y)) return false;
  if (x === CASE_DU_CHIEN.x && y === CASE_DU_CHIEN.y && etat.drapeaux.chienCalme !== true) return false;
  switch (caseEn(x, y)) {
    case 'rue':
    case 'piece':
      return true;
    case 'porte':
      return etat.drapeaux.porteDeLaCourOuverte === true;
    default:
      return false;
  }
}
