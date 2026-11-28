/** Résolution interne du jeu : la basse résolution PAL de l'Amiga. */
export const W = 320;
export const H = 256;

/** La logique du jeu avance par pas fixes, au rythme d'un Amiga PAL. L'affichage, lui, suit l'écran. */
export const PAS_PAR_SECONDE = 50;
export const PAS = 1 / PAS_PAR_SECONDE;

/** Au plus 32 couleurs par écran, prises dans les 4 096 teintes de l'Amiga (4 bits par canal). */
export const COULEURS_MAX = 32;
