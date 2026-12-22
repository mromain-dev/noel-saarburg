/**
 * Le minutage commun à la musique de l'intro (« Sapin de Saarburg », src/music/noel.ts) et à ses écrans
 * (la marche, la montée, la fenêtre, l'écran titre). La musique mène : chaque écran se recale sur son horloge.
 *
 * 80 noires par minute, vitesse 6 : une ligne dure 0,1875 s ; une mesure à trois temps fait 12 lignes, 2,25 s.
 * La musique commence avec la marche. Ses rendez-vous avec l'image tombent sur des débuts de mesure :
 *
 *   mesure  5 (9 s)    la cloche de la fonderie ;
 *   mesure 23 (49,5 s) le givre commence à fondre : la boîte à musique ;
 *   mesure 31 (67,5 s) l'étoile filante ;
 *   mesures 33 à 44    les douze coups de minuit, un par mesure (72 à 96,75 s) ;
 *   mesure 45 (99 s)   le calme : le dernier couplet, le titre s'écrit ;
 *   mesure 49 (108 s)  l'écran titre : la boucle du menu.
 *
 * Sans import : Node lit ce fichier en écrivant les .mod (scripts/exporter-musique.ts).
 */

export const MORCEAU_DE_L_INTRO = 'sapin-de-saarburg.mod';
export const TEMPO = 80;
/** Durée d'une ligne, en secondes (vitesse 6 : six tics de 2,5 / TEMPO secondes). */
export const LIGNE = (2.5 * 6) / TEMPO;
export const LIGNES_PAR_MESURE = 12;
/** Une mesure : l'écart entre deux coups de minuit. */
export const MESURE = LIGNES_PAR_MESURE * LIGNE;
/** Les motifs du module font 64 lignes (12 s). */
export const LIGNES_PAR_MOTIF = 64;

/** Le début de la mesure `m` (la première est la mesure 1), en secondes depuis le début de la musique. */
export function tempsDeLaMesure(m: number): number {
  return (m - 1) * MESURE;
}

/** Où commence chaque écran de l'intro, en secondes depuis le début de la musique. */
export const DEBUTS = { marche: 0, montee: 40, fenetre: 48, menu: 108 } as const;

/** Les mesures où l'image et la musique se donnent rendez-vous. */
export const RENDEZ_VOUS = { cloche: 5, degivrage: 23, etoile: 31, minuit: 33, calme: 45, menu: 49 } as const;

/** La boucle de l'écran titre : sa place dans l'ordre des motifs, et son début en secondes. */
export const ORDRE_DU_MENU = ((RENDEZ_VOUS.menu - 1) * LIGNES_PAR_MESURE) / LIGNES_PAR_MOTIF;
export const DEBUT_DU_MENU = tempsDeLaMesure(RENDEZ_VOUS.menu);

/**
 * L'intro courte (PLAN_NARRATION.md, docs/sequences.md) : au premier lancement, l'intro ne garde que quelques tranches
 * de l'intro entière. « REVOIR L'INTRO » la joue en entier. Cette table fait l'image : les écrans sautent les coupes.
 * La musique, elle, ne se coupe pas : elle a sa propre partition, seize mesures d'un trait (src/music/noel.ts).
 * Chaque tranche : de la mesure `a` à la mesure `b`, comprises.
 *
 *   mesures 13 à 17   la marche, du quai au pont ; le porteur lève les yeux ;
 *   mesures 21 et 22  la fin de la montée, la vitre vue du dehors ;
 *   mesures 27 et 28  le garçon apparaît ;
 *   mesures 33 et 34  les deux premiers coups de minuit : il sourit, il s'efface ;
 *   mesures 44 à 48   le douzième coup, le givre illuminé, le calme, le titre.
 *
 * Seize mesures : trois motifs de 64 lignes tout juste, 36 secondes. La boucle de l'écran titre suit.
 * Les coups de minuit gardés tombent aux mesures 10, 11 et 12 de la musique courte : le pont de l'air, son plus haut.
 */
export const MORCEAU_COURT = 'sapin-de-saarburg-court.mod';
export const TRANCHES: readonly (readonly [number, number])[] = [[13, 17], [21, 22], [27, 28], [33, 34], [44, 48]];
/** Seize mesures : l'air de « O Tannenbaum » en entier, une fois. */
export const MESURES_COURTES = TRANCHES.reduce((n, [a, b]) => n + b - a + 1, 0);
/** La boucle de l'écran titre, dans le morceau court. */
export const ORDRE_DU_MENU_COURT = (MESURES_COURTES * LIGNES_PAR_MESURE) / LIGNES_PAR_MOTIF;
export const DEBUT_DU_MENU_COURT = MESURES_COURTES * MESURE;
/** Les coups de minuit de l'intro courte : la musique ne baisse que le temps de trois mesures. */
export const COUPS_COURTS = 3;

/** Un temps du morceau court, en secondes, rendu dans le temps de l'intro entière. Après les tranches : l'écran titre. */
export function versLEntiere(court: number): number {
  let debut = 0;
  for (const [a, b] of TRANCHES) {
    const duree = (b - a + 1) * MESURE;
    if (court < debut + duree) return tempsDeLaMesure(a) + Math.max(0, court - debut);
    debut += duree;
  }
  return DEBUT_DU_MENU + (court - debut);
}

/** La mesure de l'intro courte où tombe la mesure `m` de l'intro entière ; null si elle est coupée. */
export function mesureCourte(m: number): number | null {
  let debut = 1;
  for (const [a, b] of TRANCHES) {
    if (m >= a && m <= b) return debut + m - a;
    debut += b - a + 1;
  }
  return null;
}

/** Un temps de l'intro entière, poussé hors des coupes : lui-même s'il est gardé, sinon le début de la tranche suivante. */
export function sauterLesCoupes(t: number): number {
  for (const [a, b] of TRANCHES) {
    if (t < tempsDeLaMesure(a)) return tempsDeLaMesure(a);
    if (t < tempsDeLaMesure(b + 1)) return t;
  }
  return Math.max(t, DEBUT_DU_MENU);
}

/**
 * Les cloches de l'intro : l'enregistrement d'une cloche d'église (ré 3), lu à la vitesse `vitesse` (la hauteur).
 * Pendant qu'elles sonnent, la musique baisse à `attenuation` (0 à 1) pendant `duree` secondes.
 * La cloche de la fonderie sonne si bémol (quatre demi-tons sous ré) : l'accord de la musique à ce moment-là.
 * Elles sonnent dans la musique, comme une église au loin, sans la couvrir ni la couper (22 décembre 2026) : à 0,75 et 1, avec la
 * musique qui baissait de moitié sous la fonderie, chaque cloche faisait un bond de 5 à 8 dB (mesuré, `npm run ecoute -- --intro`).
 * À minuit, les coups se chevauchent (chacun sonne 7 s) ; le douzième est un peu plus fort.
 */
export const CLOCHES = {
  fonderie: { mesure: RENDEZ_VOUS.cloche, vitesse: Math.pow(2, -4 / 12), volume: 0.34, attenuation: 0.95, duree: 4 },
  minuit: { mesure: RENDEZ_VOUS.minuit, coups: 12, vitesse: 1, volume: 0.36, dernier: 0.4, attenuation: 0.92, duree: 12 * MESURE + 1.5 },
} as const;

/**
 * Le temps d'un écran, recalé sur la musique : `position` est la position de la musique de l'intro (null si elle ne joue pas),
 * `debut` le moment où l'écran commence dans la musique. Un petit écart se rattrape d'un coup : l'image rejoint le son.
 */
export function tempsRecale(t: number, position: number | null, debut: number): number {
  if (position === null) return t;
  const cible = position - debut;
  return Math.abs(cible - t) > 0.06 ? cible : t;
}

/**
 * Le temps d'un écran de l'intro, entière ou courte. `t` : le temps de l'écran, déjà avancé d'un pas.
 * Entière : recalé sur la musique. Courte : la musique courte mène, traduite dans le temps de l'intro entière ;
 * sans musique, l'écran saute lui-même les coupes.
 */
export function tempsDeLIntro(t: number, position: number | null, debut: number, courte: boolean): number {
  if (!courte) return tempsRecale(t, position, debut);
  if (position !== null) return tempsRecale(t, versLEntiere(position), debut);
  return sauterLesCoupes(debut + t) - debut;
}
