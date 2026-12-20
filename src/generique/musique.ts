/**
 * La musique du générique (src/music/generique.ts) : ce que partagent le morceau et l'image (src/generique/).
 * Sans Phaser et sans son : testé. Sans autre import : Node lit ce fichier en écrivant les .mod (scripts/exporter-musique.ts).
 *
 * Un seul morceau, d'une seule pièce, recomposé pour le générique le 20 décembre 2026 (Mathieu : « qu'elle soit entièrement calée,
 * il y a des trous » : la bande montait sur la musique de l'intro, faite pour d'autres images, avec ses silences et ses cloches) :
 *
 *   la bande (« O Tannenbaum », 3/4, 80 noires par minute) : chaque bloc du générique entre sur le début d'une phrase,
 *     la liste des jeux sur l'air entier, et chaque vignette du mur se pose sur une note ;
 *   puis le mur (« Le mur », src/music/mur.ts, 4/4, 120 noires par minute) : son entrée naît sur le sol où la bande se pose,
 *     huit secondes, puis l'air du jeu éclate en la mineur : le défilé commence en bas. Il tourne ensuite sans fin.
 *
 * Plus de fondu enchaîné entre deux musiques : le passage est écrit dans la partition.
 */

/** Le morceau (music/) : la bande, puis le mur. */
export const MORCEAU_DU_GENERIQUE = 'generique.mod';

// ---------------------------------------------------------------- la bande

/** 80 noires par minute, vitesse 6, à trois temps : une ligne dure 0,1875 s, une mesure 12 lignes (2,25 s), comme l'intro. */
export const TEMPO_DE_LA_BANDE = 80;
export const LIGNE_DE_LA_BANDE = (2.5 * 6) / TEMPO_DE_LA_BANDE;
export const LIGNES_PAR_MESURE_DE_LA_BANDE = 12;
export const MESURE_DE_LA_BANDE = LIGNES_PAR_MESURE_DE_LA_BANDE * LIGNE_DE_LA_BANDE;
/**
 * Les motifs de la bande font 64 lignes (12 s), comme ceux de l'intro : la partition s'écrit sur une seule ligne de temps,
 * puis se coupe en motifs ; les mesures passent d'un motif à l'autre. Le dernier motif s'arrête au bout de la bande (D00).
 */
export const LIGNES_PAR_MOTIF_DE_LA_BANDE = 64;

/** Le début de la mesure `m` de la bande (la première est la mesure 1), en secondes. */
export function tempsDeLaMesure(m: number): number {
  return (m - 1) * MESURE_DE_LA_BANDE;
}

/**
 * Le plan de la bande, en mesures. L'ouverture, sous la neige, avec l'en-tête. Puis un passage par bloc du générique
 * (credits.ts) : une phrase de l'air et son écho (6 mesures), ou deux phrases (8), selon la hauteur du bloc ; la capture du jeu
 * entre en bas de l'écran sur le premier temps, la photo deux temps plus tard. La liste des jeux, sur l'air entier, en grand.
 * Le montage du mur, six mesures : chaque vignette se pose sur une note. Un test vérifie que chaque bloc tient dans ses mesures.
 */
export const OUVERTURE = 3;
export const MESURES_DES_BLOCS: readonly number[] = [6, 8, 6, 6, 6, 8, 6, 8, 8];
export const MESURES_DE_LA_LISTE = 13;
export const MESURES_DU_MONTAGE = 6;

/** La première mesure du bloc `i` (à partir de 0). */
export function debutDuBloc(i: number): number {
  let m = OUVERTURE + 1;
  for (let k = 0; k < i; k++) m += MESURES_DES_BLOCS[k];
  return m;
}
export const DEBUT_DE_LA_LISTE = debutDuBloc(MESURES_DES_BLOCS.length);
export const DEBUT_DU_MONTAGE = DEBUT_DE_LA_LISTE + MESURES_DE_LA_LISTE;
/** La mesure où la bande s'arrête (le mot de la fin au milieu de l'écran) et où la musique du mur entre. */
export const MESURE_DE_LA_FIN = DEBUT_DU_MONTAGE + MESURES_DU_MONTAGE;
export const MESURES_DE_LA_BANDE = MESURE_DE_LA_FIN - 1;
export const LIGNES_DE_LA_BANDE = MESURES_DE_LA_BANDE * LIGNES_PAR_MESURE_DE_LA_BANDE;
export const MOTIFS_DE_LA_BANDE = Math.ceil(LIGNES_DE_LA_BANDE / LIGNES_PAR_MOTIF_DE_LA_BANDE);
/** La durée de la bande, en secondes : la musique du mur commence là. */
export const DUREE_DE_LA_BANDE = MESURES_DE_LA_BANDE * MESURE_DE_LA_BANDE;

/**
 * Le montage du mur : la première vignette part au deuxième temps du montage ; chacune vole une noire (4 lignes), puis se pose.
 * Trois vignettes à la noire, six à la croche, puis toutes les autres à la double croche. La musique joue une note à chaque pose.
 */
export const DEBUT_DU_MUR_EN_LIGNES = 4;
/** Les vignettes du mur (mur.ts, `VIGNETTES_DU_MUR` : un test vérifie qu'elles sont bien 48). */
export const NOMBRE_DE_VIGNETTES = 48;
export const VOL_EN_LIGNES = 4;
/** Le départ de la k-ième vignette, en lignes de la bande depuis le début du mur. */
export function departEnLignes(k: number): number {
  if (k < 3) return 4 * k;
  if (k < 9) return 12 + 2 * (k - 3);
  return 24 + (k - 9);
}

/** Le motif de la bande où l'on est à `t` secondes, et son début (pour partir au milieu du générique). */
export function motifDeLaBande(t: number): { ordre: number; temps: number } {
  const ordre = Math.min(MOTIFS_DE_LA_BANDE - 1, Math.max(0, Math.floor(t / (LIGNES_PAR_MOTIF_DE_LA_BANDE * LIGNE_DE_LA_BANDE))));
  return { ordre, temps: ordre * LIGNES_PAR_MOTIF_DE_LA_BANDE * LIGNE_DE_LA_BANDE };
}

// ---------------------------------------------------------------- le mur

/** La musique du mur seule (src/music/mur.ts) : elle n'est plus écrite à part dans music/, mais vit dans le morceau du générique. */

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

/** Dans le morceau du générique, le mur commence après les motifs de la bande ; il reprend ici au bout de sa boucle. */
export const REPRISE_DU_GENERIQUE = MOTIFS_DE_LA_BANDE + REPRISE;
