import { H } from '../config.ts';
import { DEBUT_DU_MENU, RENDEZ_VOUS, tempsDeLaMesure } from '../ouverture/musique.ts';

/**
 * Le temps du générique, en pas de 1/50 de seconde. La musique mène : c'est celle de l'intro, « O Tannenbaum »
 * (sapin-de-saarburg.mod), jouée depuis le début. La bande monte pendant que la musique joue ; le nom du studio
 * s'arrête au milieu de l'écran sur l'accord du calme (mesure 45, 99 s) ; l'image s'éteint pendant qu'il sonne ;
 * à 108 s, la musique entre dans la boucle de l'écran titre, et le jeu y revient : la boucle se ferme.
 * Sans Phaser, testé.
 */

/** Deux secondes de neige seule avant que la bande paraisse. */
export const DEBUT_DU_DEFILEMENT = 100;
/** Le nom du studio arrive au milieu de l'écran sur l'accord du calme. */
export const FIN_DU_DEFILEMENT = Math.round(tempsDeLaMesure(RENDEZ_VOUS.calme) * 50);
/** L'image s'éteint pendant les quatre dernières secondes de l'accord. */
export const DEBUT_DU_NOIR = Math.round((DEBUT_DU_MENU - 5) * 50);
/** À l'entrée de la boucle de l'écran titre : le générique est fini. */
export const FIN = Math.round(DEBUT_DU_MENU * 50);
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

/** La lumière de l'image, de 1 (tout) à 0 (le noir). */
export function lumiere(e: EtatDuGenerique): number {
  const finNormale = 1 - (e.pas - DEBUT_DU_NOIR) / (FIN - 50 - DEBUT_DU_NOIR);
  const finVoulue = e.quitte >= 0 ? 1 - (e.pas - e.quitte) / NOIR_D_UN_APPUI : 1;
  return Math.max(0, Math.min(1, finNormale, finVoulue));
}

export function fini(e: EtatDuGenerique): boolean {
  return e.pas >= FIN || (e.quitte >= 0 && e.pas >= e.quitte + NOIR_D_UN_APPUI + 10);
}

/**
 * Le générique recalé sur la musique : `position` est la position de la musique de l'intro, en secondes (null si elle ne joue pas).
 * Un écart de plus de trois pas se rattrape d'un coup : l'image rejoint le son (comme la marche, src/ouverture/musique.ts, `tempsRecale`).
 */
export function recaler(e: EtatDuGenerique, position: number | null): void {
  if (position === null) return;
  const cible = Math.round(position * 50);
  if (Math.abs(cible - e.pas) > 3) e.pas = cible;
}
