/**
 * Les sons de l'écran « Guru Meditation » : la musique au piano, et le lecteur de disquette qui charge en boucle,
 * tout bas, derrière elle. Partagé par l'écran (src/scenes/GuruScene.ts) et par `npm run ecoute -- --guru`,
 * qui fait entendre le mélange tel que le jeu le joue.
 * Sans import : Node peut lire ce fichier (scripts/ecouter.ts).
 */

/** La musique : « Méditation », au piano (src/music/meditation.ts). */
export const MORCEAU_DU_GURU = 'meditation.mod';

/** La musique entre presque d'un coup (le piano frappe), et s'éteint en fondu quand on repart. */
export const FONDUS = { musique: 0.1, sortie: 0.8 } as const;

/**
 * Le lecteur de disquette (assets/bruitages/disquette.wav, un Amiga 600) : discret, en arrière-plan.
 * Mesuré (`npm run ecoute -- music/meditation.mod --guru`) : à 0,3, il sonne environ 15 dB sous la musique (qui sort à 0,9),
 * ses coups de tête à peine plus forts que le piano le plus doux.
 */
export const DISQUETTE = { volume: 0.3, fondu: 2 } as const;
