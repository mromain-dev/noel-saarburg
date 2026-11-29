/**
 * Le minutage de la séquence titre du studio, commun à l'image (src/titre/) et à la musique (src/music/studio.ts) :
 * chaque lettre du logo se cogne sur la barrière à une ligne précise de la partition.
 * Musique à 105 battements par minute, vitesse 6 : une ligne dure 2,5 × 6 / 105 s, un temps 4 lignes, une mesure 16.
 *
 * Syntaxe TypeScript effaçable uniquement : Node lit ce fichier en écrivant les .mod (npm run musique).
 */

export const TEMPO = 105;
export const VITESSE = 6;
/** Durée d'une ligne de partition, en secondes. */
export const LIGNE = (2.5 * VITESSE) / TEMPO;

/** Le jingle : huit mesures, deux motifs de 64 lignes. */
export const LIGNES_DU_JINGLE = 128;
export const DUREE_DU_JINGLE = LIGNES_DU_JINGLE * LIGNE;

/**
 * Le rappel : un jeu peut ajouter à la fin du jingle quelques mesures de son propre thème, comme les logos de studio
 * arrangés pour un film. Le logo reste alors à l'écran pendant le rappel. Pour This Old Dream : quarante lignes,
 * l'appel de « O Tannenbaum » à la flûte de Pan (src/music/studio.ts, `jingleDeNoel`).
 */
export const LIGNES_DU_RAPPEL = 40;

/**
 * La ligne où chaque lettre se cogne, dans l'ordre du logo (INFINITE, MEGA, STARS).
 * INFINITE : une lettre par temps, deuxième et troisième mesures (la timbale monte la gamme).
 * MEGA : une par croche, au début de la quatrième mesure ; puis la caisse claire roule.
 * STAR : une par croche, cinquième mesure ; les toms dévalent ; le dernier S tombe sur la sixième mesure,
 * et le thème éclate.
 */
export const IMPACTS: readonly number[] = [16, 20, 24, 28, 32, 36, 40, 44, 48, 50, 52, 54, 64, 66, 68, 70, 80];

/** La ligne où le thème éclate (le dernier S). */
export const ECLAT = 80;

/** Le temps d'une ligne de partition, en secondes depuis le début de la musique. */
export const tempsDeLaLigne = (ligne: number) => ligne * LIGNE;
