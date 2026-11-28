/** Résolution interne du jeu : la basse résolution PAL de l'Amiga. */
export const W = 320;
export const H = 256;

/** La logique du jeu avance par pas fixes, au rythme d'un Amiga PAL. L'affichage, lui, suit l'écran. */
export const PAS_PAR_SECONDE = 50;
export const PAS = 1 / PAS_PAR_SECONDE;

/**
 * Au plus 256 couleurs par ligne d'écran, comme sur l'Amiga 1200 (jeu de puces AGA) : 256 registres,
 * pris dans 16,8 millions de teintes (8 bits par canal). Le copper peut changer un registre d'une ligne à l'autre.
 */
export const COULEURS_MAX = 256;

/** Couleurs que garde un décor converti : le reste des 256 registres sert aux cycles, aux personnages et aux effets. */
export const COULEURS_DECOR = 200;
