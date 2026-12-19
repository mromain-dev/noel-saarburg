import { H, W } from '../config';
import { generateur } from '../core/hasard';
import { CELL_W, GLYPH_TOP, glyphPixels } from '../gfx/glyphs';
import { NeigeQuiTient } from '../titre/neige';

/**
 * L'écran « Guru Meditation » : la défaite, comme le plantage de l'Amiga (docs/defaite.md). Sans Phaser.
 * En haut, le cadre rouge qui clignote et son message ; au milieu, ce qui est arrivé ; derrière, la nuit, ses étoiles,
 * de temps en temps une étoile filante ; devant, la neige qui tombe et tient sur les lettres, puis au pied de l'écran.
 * La logique avance par pas fixes de 1/50 s ; le hasard vient d'une graine.
 */

/** Le cadre rouge, en haut de l'écran : sa place et l'épaisseur de son trait. */
export const CADRE = { x: 4, y: 6, largeur: W - 8, hauteur: 44, trait: 3 } as const;

/** Le cadre clignote, en pas fixes : allumé la première moitié de chaque seconde (une noire de la musique). */
export const CLIGNOTEMENT = { periode: 50, allume: 25 } as const;

export function cadreAllume(pas: number): boolean {
  return pas % CLIGNOTEMENT.periode < CLIGNOTEMENT.allume;
}

/** La date de la lettre de l'enfant : le numéro de l'erreur. */
export const DATE_DE_LA_LETTRE = '25121986';

/** Le numéro du message : la date de la lettre, puis le nombre de défaites, en hexadécimal sur huit chiffres. */
export function numeroDuGuru(defaites: number): string {
  return `#${DATE_DE_LA_LETTRE}.${(Math.max(0, Math.floor(defaites)) >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

/**
 * Les deux lignes du message, comme sur l'Amiga (« Software Failure. Press left mouse button to continue. ») :
 * c'est Peter qui a planté. Le jeu dit « tu ».
 */
export function lignesDuMessage(defaites: number): readonly [string, string] {
  return ['ERREUR DE PETER.    APPUIE POUR CONTINUER.', `GURU MEDITATION ${numeroDuGuru(defaites)}`];
}

/**
 * Sous le cadre, au milieu de la nuit, ce qui est arrivé, en pâle. La neige tient aussi sur ces lettres.
 * Chaque niveau peut dire le sien, et ajouter des lignes dessous (`entre` pixels de l'une à l'autre) : la route y écrit son code.
 */
export const RECIT = { texte: 'TU AS PERDU CONNAISSANCE DANS LA NEIGE.', haut: 124, entre: 16 } as const;

/** Le haut des lettres de chaque ligne : la même marge au-dessus de la première et sous la seconde. */
export const HAUT_DES_LIGNES = [17, 31] as const;

/** La largeur d'un texte en pixels (la dernière colonne de chaque case est vide). */
export const largeurDuTexte = (texte: string) => texte.length * CELL_W - 1;

/** Les pixels d'un texte centré dans l'écran, le haut de ses lettres à `haut`. */
function pixelsDuTexte(texte: string, haut: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const x0 = Math.round((W - largeurDuTexte(texte)) / 2);
  [...texte].forEach((ch, i) => {
    for (const [gx, gy] of glyphPixels(ch)) out.push({ x: x0 + i * CELL_W + gx, y: haut + gy - GLYPH_TOP });
  });
  return out;
}

/** Les pixels des lettres du message, dans le cadre, chaque ligne centrée. */
export function pixelsDuMessage(defaites: number): { x: number; y: number }[] {
  return lignesDuMessage(defaites).flatMap((texte, n) => pixelsDuTexte(texte, HAUT_DES_LIGNES[n]));
}

/** Les pixels des lettres du récit, sous le cadre : une ligne sous l'autre. */
export function pixelsDuRecit(lignes: readonly string[] = [RECIT.texte], haut: number = RECIT.haut): { x: number; y: number }[] {
  return lignes.flatMap((texte, n) => pixelsDuTexte(texte, haut + n * RECIT.entre));
}

/**
 * Une image derrière le récit, à la place de la nuit et de ses étoiles : chaque niveau peut montrer la sienne (la plaine : l'enfant
 * réveillé dans son lit). Elle se pose sous le cadre, sur toute la largeur ; ce qui dépasse en bas est coupé.
 */
export interface FondDuGuru {
  /** Les pixels de l'image, quatre octets par pixel. */
  pixels: Uint8ClampedArray | Uint8Array;
  largeur: number;
  hauteur: number;
  /**
   * Ce qui bouge dans l'image (une lueur, des yeux qui clignent) : appelée à chaque image, une fois l'image posée dans `sortie`,
   * sa première ligne à la ligne `haut` de l'écran, `lignes` lignes visibles, centrée à `gauche`. Des effets calculés : sans limite de couleurs.
   */
  vivre?: (pas: number, sortie: Uint8ClampedArray | Uint8Array, haut: number, lignes: number, gauche: number) => void;
}

/** Le haut d'une image de fond : juste sous le cadre. */
export const HAUT_DU_FOND = CADRE.y + CADRE.hauteur;

/** Une étoile fixe du ciel : sa place, son éclat (0 à 1) et son scintillement. */
export interface Etoile {
  x: number;
  y: number;
  eclat: number;
  phase: number;
  vitesse: number;
}

/** Le ciel commence sous le cadre. */
export const HAUT_DU_CIEL = CADRE.y + CADRE.hauteur + 4;
export const NOMBRE_D_ETOILES = 70;

/** Les étoiles fixes, toujours les mêmes pour une graine. */
export function etoilesDuCiel(graine = 1986): Etoile[] {
  const hasard = generateur(graine);
  return Array.from({ length: NOMBRE_D_ETOILES }, () => ({
    x: Math.floor(hasard() * W),
    y: HAUT_DU_CIEL + Math.floor(hasard() * (H - 16 - HAUT_DU_CIEL)),
    // Beaucoup de petites étoiles pâles, quelques-unes vives.
    eclat: 0.25 + 0.75 * hasard() ** 3,
    phase: hasard() * Math.PI * 2,
    vitesse: 1.5 + hasard() * 2.5,
  }));
}

/** L'éclat d'une étoile au temps t (secondes) : elle scintille doucement autour de son éclat. */
export function eclatDEtoile(e: Etoile, t: number): number {
  return Math.max(0, Math.min(1, e.eclat * (0.7 + 0.3 * Math.sin(t * e.vitesse + e.phase))));
}

/**
 * Les étoiles filantes : la première passe peu après l'arrivée sur l'écran, puis une toutes les 6 à 10 secondes.
 * Chacune traverse le ciel de droite à gauche, en descendant, sous le cadre : elle passe en arrière-plan.
 */
export const ETOILES_FILANTES = { premiere: 2.5, ecartMin: 6, ecartMax: 10, duree: 1.4, traine: 46 } as const;

export interface EtoileFilante {
  debut: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** L'étoile filante qui passe au temps t (secondes), et où elle en est (0 à 1) ; null s'il n'y en a pas. */
export function etoileFilante(t: number, graine = 2512): { u: number; etoile: EtoileFilante } | null {
  const hasard = generateur(graine);
  const { premiere, ecartMin, ecartMax, duree } = ETOILES_FILANTES;
  let debut = premiere;
  for (;;) {
    const x0 = 140 + (W - 320) + hasard() * 200;
    const y0 = HAUT_DU_CIEL + 4 + hasard() * 70;
    const angle = ((18 + hasard() * 14) * Math.PI) / 180;
    const longueur = Math.min(150 + hasard() * 90, (H - 20 - y0) / Math.sin(angle));
    const etoile = { debut, x0, y0, x1: x0 - longueur * Math.cos(angle), y1: y0 + longueur * Math.sin(angle) };
    if (t < debut) return null;
    if (t < debut + duree) return { u: (t - debut) / duree, etoile };
    debut += ecartMin + hasard() * (ecartMax - ecartMin);
  }
}

/** Avant ce nombre de pas (une seconde), un appui ne compte pas : un bouton encore enfoncé ne fait pas repartir. */
export const GARDE = 50;
/** Le fondu au noir quand on repart, en pas fixes : par paliers, comme les fondus de l'Amiga. */
export const DUREE_DE_SORTIE = 40;
export const PALIERS_DU_FONDU = 16;

export interface EtatDuGuru {
  /** Les pas fixes depuis l'arrivée sur l'écran. */
  pas: number;
  /** Le nombre de défaites, écrit dans le numéro du message. */
  defaites: number;
  /** Les pixels des lettres, ligne par ligne : 1 pour le message, 2 pour le récit. La neige s'y pose. */
  lettres: Uint8Array;
  neige: NeigeQuiTient;
  /** Les pas depuis qu'on repart ; -1 tant qu'on reste. */
  sortie: number;
}

/** Le nombre de flocons. */
export const FLOCONS = Math.round((260 * W) / 320);

export function etatDuGuru(defaites = 1, graine = 1986, recit: readonly string[] = [RECIT.texte], hautDuRecit: number = RECIT.haut): EtatDuGuru {
  const lettres = new Uint8Array(W * H);
  for (const { x, y } of pixelsDuMessage(defaites)) lettres[y * W + x] = 1;
  for (const { x, y } of pixelsDuRecit(recit, hautDuRecit)) lettres[y * W + x] = 2;
  // La neige tient sur les lettres, et au pied de l'écran.
  const obstacle = (x: number, y: number) => y >= H || lettres[y * W + x] > 0;
  return { pas: 0, defaites, lettres, neige: new NeigeQuiTient(W, H, obstacle, FLOCONS, graine), sortie: -1 };
}

/** Un pas de 1/50 de seconde. */
export function avancerLeGuru(etat: EtatDuGuru): void {
  etat.pas++;
  etat.neige.pas();
  if (etat.sortie >= 0) etat.sortie++;
}

/** Le joueur appuie : on repart, si la garde est passée. Vrai si l'appui a compté. */
export function continuer(etat: EtatDuGuru): boolean {
  if (etat.pas < GARDE || etat.sortie >= 0) return false;
  etat.sortie = 0;
  return true;
}

/** Vrai quand le fondu au noir est fini : l'écran suivant peut commencer. */
export function fini(etat: EtatDuGuru): boolean {
  return etat.sortie >= DUREE_DE_SORTIE;
}

/** La lumière de l'écran (0 à 1) : pleine, puis elle baisse par paliers quand on repart. */
export function lumiere(etat: EtatDuGuru): number {
  if (etat.sortie < 0) return 1;
  const reste = Math.max(0, 1 - etat.sortie / DUREE_DE_SORTIE);
  return Math.floor(reste * (PALIERS_DU_FONDU - 1)) / (PALIERS_DU_FONDU - 1);
}
