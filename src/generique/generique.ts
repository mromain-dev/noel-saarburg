import { H } from '../config.ts';
import { DEBUT_DU_MENU, LIGNES_PAR_MESURE, LIGNES_PAR_MOTIF, LIGNE, ORDRE_DU_MENU, RENDEZ_VOUS, tempsDeLaMesure } from '../ouverture/musique.ts';
import { DUREE_DE_L_ENTREE } from './musique.ts';

/**
 * Le temps du générique, en pas de 1/50 de seconde. La musique mène : c'est d'abord celle de l'intro, « O Tannenbaum »
 * (sapin-de-saarburg.mod), jouée depuis le début, puis deux tours de sa boucle de l'écran titre (l'air entier) : la bande monte
 * lentement, pour qu'on ait le temps de lire (demandé par Mathieu le 20 décembre 2026). Sur la fin du dernier tour, le mur des jeux
 * se monte ; le mot de la fin s'arrête au milieu de l'écran quand la boucle se pose sur fa (mesure 81, 180 s).
 * Là, la musique du mur entre en fondu enchaîné : son entrée monte de fa à sol (src/generique/musique.ts) ; son entrée monte, huit secondes,
 * puis l'air du jeu éclate : la caméra recule, le défilé passe en bas, de droite à gauche. Cela dure tant que le joueur veut :
 * plus de fin d'elle-même. Un appui éteint l'image et la musique, et ramène à l'écran titre.
 * Sans Phaser, testé.
 */

/** Deux secondes de neige seule avant que la bande paraisse. */
export const DEBUT_DU_DEFILEMENT = 100;
/** Les tours de la boucle de l'écran titre que la bande prend après l'intro : deux, la bande monte deux fois moins vite (20 pixels par seconde au lieu de 39). */
export const TOURS_EN_PLUS = 2;
/** La mesure où la bande s'arrête : la fin du dernier tour de la boucle (elle fait 16 mesures). */
export const MESURE_DE_LA_FIN = RENDEZ_VOUS.menu + 16 * TOURS_EN_PLUS;
/** Le mot de la fin arrive au milieu de l'écran au bout du dernier tour de la boucle. */
export const FIN_DU_DEFILEMENT = Math.round(tempsDeLaMesure(MESURE_DE_LA_FIN) * 50);

/** Le motif de la musique de l'intro où l'on est à `t` secondes (la boucle compte depuis l'écran titre), et son début. */
export function motifDeLIntro(t: number): { ordre: number; temps: number } {
  const motif = LIGNES_PAR_MOTIF * LIGNE;
  if (t < DEBUT_DU_MENU) return { ordre: Math.floor(t / motif), temps: Math.floor(t / motif) * motif };
  const n = Math.floor((t - DEBUT_DU_MENU) / motif);
  const parTour = (16 * LIGNES_PAR_MESURE) / LIGNES_PAR_MOTIF;
  return { ordre: ORDRE_DU_MENU + (n % parTour), temps: DEBUT_DU_MENU + n * motif };
}
/** La musique du mur entre quand le mot de la fin s'arrête. */
export const DEBUT_DE_LA_MUSIQUE_DU_MUR = FIN_DU_DEFILEMENT;
/** L'air éclate au bout de l'entrée de la musique du mur : la caméra recule, le défilé commence. */
export const ECLAT = DEBUT_DE_LA_MUSIQUE_DU_MUR + Math.round(DUREE_DE_L_ENTREE * 50);
/** Un appui ne compte qu'après trois secondes ; il éteint l'image en une seconde. */
export const GARDE = 150;
export const NOIR_D_UN_APPUI = 50;

export interface EtatDuGenerique {
  pas: number;
  /** Le pas où le joueur a demandé de partir, ou -1. */
  quitte: number;
}

export function etatDuGenerique(): EtatDuGenerique {
  return { pas: 0, quitte: -1 };
}

export function avancerLeGenerique(e: EtatDuGenerique): void {
  e.pas++;
}

/** Un appui : après la garde, l'image s'éteint en une seconde. Rend vrai s'il a compté. */
export function appuyer(e: EtatDuGenerique): boolean {
  if (e.pas < GARDE || e.quitte >= 0) return false;
  e.quitte = e.pas;
  return true;
}

/**
 * La ligne de la bande montrée en haut de l'écran. Au début, la bande est sous l'écran (−H) ;
 * à la fin, le milieu du nom du studio est au milieu de l'écran. Entre les deux, une vitesse constante.
 */
export function hautDeLaBande(e: EtatDuGenerique, milieuDuStudio: number): number {
  const depart = -H;
  const arrivee = milieuDuStudio - H / 2;
  const u = Math.min(1, Math.max(0, (e.pas - DEBUT_DU_DEFILEMENT) / (FIN_DU_DEFILEMENT - DEBUT_DU_DEFILEMENT)));
  return Math.floor(depart + (arrivee - depart) * u);
}

/** La vitesse de la bande, en pixels par seconde. */
export function vitesse(milieuDuStudio: number): number {
  return ((milieuDuStudio - H / 2 + H) / (FIN_DU_DEFILEMENT - DEBUT_DU_DEFILEMENT)) * 50;
}

/** La lumière de l'image, de 1 (tout) à 0 (le noir) : elle ne s'éteint que sur un appui. */
export function lumiere(e: EtatDuGenerique): number {
  const finVoulue = e.quitte >= 0 ? 1 - (e.pas - e.quitte) / NOIR_D_UN_APPUI : 1;
  return Math.max(0, Math.min(1, finVoulue));
}

/** Le générique est fini une fois l'image éteinte par un appui : jamais de lui-même. */
export function fini(e: EtatDuGenerique): boolean {
  return e.quitte >= 0 && e.pas >= e.quitte + NOIR_D_UN_APPUI + 10;
}

/**
 * La position de la musique, en secondes depuis le début du générique : celle de l'intro, ou, quand la musique du mur
 * a pris le relais, la sienne comptée depuis son entrée. Null si aucune ne joue (le son bloqué).
 */
export function positionDuGenerique(intro: number | null, mur: number | null): number | null {
  if (intro !== null) return intro;
  return mur === null ? null : DEBUT_DE_LA_MUSIQUE_DU_MUR / 50 + mur;
}

/**
 * Le générique recalé sur la musique : `position` est la position de la musique (`positionDuGenerique`), en secondes (null si elle ne joue pas).
 * Un écart de plus de trois pas se rattrape d'un coup : l'image rejoint le son (comme la marche, src/ouverture/musique.ts, `tempsRecale`).
 */
export function recaler(e: EtatDuGenerique, position: number | null): void {
  if (position === null) return;
  const cible = Math.round(position * 50);
  if (Math.abs(cible - e.pas) > 3) e.pas = cible;
}
