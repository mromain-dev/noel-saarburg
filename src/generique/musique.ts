/**
 * La musique du mur des jeux (src/music/mur.ts) : ce que partagent le morceau et le générique (src/generique/generique.ts).
 * Sans Phaser et sans son : testé. Sans autre import : Node lit ce fichier en écrivant les .mod (scripts/exporter-musique.ts).
 *
 * Le générique monte sur la musique de l'intro, « O Tannenbaum ». Quand le nom du studio s'arrête au milieu de l'écran,
 * quand la boucle de l'intro se pose sur fa (mesure 81), la musique du mur entre en fondu enchaîné, sur sol, un ton plus haut.
 * Son entrée (un motif, 8 s) monte : sol, sol, fa, mi. Puis l'air du jeu éclate en la mineur : le défilé commence en bas.
 * Après l'entrée, le morceau tourne sans fin : le joueur peut le laisser jouer.
 */

/** Le morceau (music/). */
export const MORCEAU_DU_MUR = 'le-mur.mod';

/** 120 noires par minute, vitesse 6 : une ligne dure 1/8 s, une mesure de quatre temps 16 lignes (2 s). */
export const TEMPO = 120;
export const VITESSE = 6;
export const LIGNE = (2.5 * VITESSE) / TEMPO;
export const LIGNES_PAR_MESURE = 16;
/** Un motif : quatre mesures, 64 lignes (8 s). */
export const MESURES_PAR_MOTIF = 4;
export const LIGNES_PAR_MOTIF = MESURES_PAR_MOTIF * LIGNES_PAR_MESURE;

/** L'entrée : un motif, joué une fois. */
export const MOTIFS_DE_L_ENTREE = 1;
/** La boucle : douze motifs, 96 s. Au bout, le morceau repart au début de la boucle (pas de l'entrée). */
export const MOTIFS_DE_LA_BOUCLE = 12;
export const MOTIFS = MOTIFS_DE_L_ENTREE + MOTIFS_DE_LA_BOUCLE;
export const REPRISE = MOTIFS_DE_L_ENTREE;

/** La durée de l'entrée, en secondes : l'air éclate au bout. */
export const DUREE_DE_L_ENTREE = MOTIFS_DE_L_ENTREE * LIGNES_PAR_MOTIF * LIGNE;
/** La durée de la boucle, en secondes. */
export const DUREE_DE_LA_BOUCLE = MOTIFS_DE_LA_BOUCLE * LIGNES_PAR_MOTIF * LIGNE;

/** Le fondu enchaîné de l'intro vers le mur, en secondes : les deux accords de sol se croisent. */
export const FONDU_VERS_LE_MUR = 3;
