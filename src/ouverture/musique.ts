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
 *   mesure 45 (99 s)   le calme : l'accord final ;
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
 * Les cloches de l'intro : l'enregistrement d'une cloche d'église (ré 3), lu à la vitesse `vitesse` (la hauteur).
 * Pendant qu'elles sonnent, la musique baisse à `attenuation` (0 à 1) pendant `duree` secondes.
 * La cloche de la fonderie sonne si bémol (quatre demi-tons sous ré) : l'accord de la musique à ce moment-là.
 * À minuit, les douze coups se chevauchent (chacun sonne 7 s) : ils prennent tout le bas médium. La musique n'y baisse
 * qu'à 0,8 et les cloches sonnent à 0,75 : la mélodie, au-dessus, s'entend autant qu'elles (mesuré, `npm run ecoute -- --intro`).
 */
export const CLOCHES = {
  fonderie: { mesure: RENDEZ_VOUS.cloche, vitesse: Math.pow(2, -4 / 12), volume: 0.85, attenuation: 0.5, duree: 4 },
  minuit: { mesure: RENDEZ_VOUS.minuit, coups: 12, vitesse: 1, volume: 0.75, dernier: 1, attenuation: 0.8, duree: 12 * MESURE + 1.5 },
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
