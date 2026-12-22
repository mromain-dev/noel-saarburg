/**
 * L'état du vol de l'évasion : tout ce qu'il faut pour le reprendre ou le rejouer.
 * Des nombres simples, sans Phaser, sans horloge : la logique avance par pas fixes de 1/50 s
 * et garde son hasard dans `hasard` (un état du générateur à graine).
 *
 * Rien ne se crée pendant le vol : les ennemis, les tirs et les événements vivent dans des listes
 * de taille fixe, faites une fois ici. Un pas ne jette aucune mémoire.
 *
 * C'est l'enfant qui pilote la navette. Rien n'y meurt : les bonbons éclatent en paillettes,
 * les ombres perdent leur chapeau et se défont en neige, la grande aussi, la navette penche et repart.
 */

import { H, W } from '../../config';
import { melange } from '../../core/hasard';
import { type SorteEnnemi, type Temps, type Vague, vaguesDu } from './vagues';

export type { SorteEnnemi, Temps, Vague };

/** La navette fait 48 × 24 pixels : on garde son milieu. Elle reste toujours tout entière dans l'écran. */
export const DEMI_LARGEUR = 24;
export const DEMI_HAUTEUR = 12;
export const NAVETTE_X_MIN = DEMI_LARGEUR;
export const NAVETTE_X_MAX = W - DEMI_LARGEUR;
export const NAVETTE_Y_MIN = DEMI_HAUTEUR;
export const NAVETTE_Y_MAX = H - DEMI_HAUTEUR;

/** Où la navette part, au début de chaque temps. */
export const DEPART_X = 64;
export const DEPART_Y = 128;

/** Trois ailes : trois chocs. */
export const AILES = 3;

/** Les places des listes, faites une fois. */
/** 48 ennemis : la fin de « La Sarre » en montre une trentaine à la fois, éclats compris. */
export const PLACES_ENNEMIS = 48;
export const PLACES_TIRS = 16;
export const PLACES_EVENEMENTS = 16;

/** Ce que le vol fait en ce moment. */
export type Mode =
  | 'vol'
  /** Le troisième choc : l'écran « Guru Meditation » passe devant, le vol attend `reprendre`. */
  | 'defaite'
  /** Le ciel est fini : le matin. */
  | 'fini';

/**
 * Où en est un ennemi.
 * - `vole` : un bonbon traverse l'écran ;
 * - `arrive`, `guette`, `fond`, `remonte` : une ombre entre, attend, fond sur la navette pour l'attraper, revient ;
 * - `eclate` : un bonbon touché éclate en paillettes, en sucre et en bolduc, comme une papillote de Noël ;
 * - `defaite` : une ombre a perdu son chapeau, elle se défait en neige ; son corbeau s'en va, libre
 *   (la grande ombre : ses deux corbeaux) ;
 * - `fuite` : il s'en va sans plus rien toucher (son temps est passé, ou le ciel commence).
 */
export type Phase = 'vole' | 'arrive' | 'guette' | 'fond' | 'remonte' | 'eclate' | 'defaite' | 'fuite';

export interface Ennemi {
  actif: boolean;
  sorte: SorteEnnemi;
  phase: Phase;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Sa ligne d'ondulation (bonbons), ou la hauteur où l'ombre guette. */
  y0: number;
  ampleur: number;
  periode: number;
  phaseOnde: number;
  vitesse: number;
  /** Les coups qu'il peut encore prendre. */
  vie: number;
  /** Les pas depuis son entrée. */
  age: number;
  /** Les pas depuis le début de sa phase. */
  compte: number;
  /** Ombre : les pas qu'elle guette avant de fondre. */
  attente: number;
  /** Les pas qui restent où il brille d'avoir été touché (et, pour une ombre, ne compte pas un nouveau coup). */
  touche: number;
  /** Ombre : où elle guette, depuis la gauche, et à quelle hauteur au-dessus ou au-dessous de la navette. */
  guetX: number;
  ecart: number;
  /** Le chapeau d'une ombre défaite, qui tombe en tournant. */
  chapeauX: number;
  chapeauY: number;
  chapeauVy: number;
  chapeauAngle: number;
}

/** Une boule de lumière orange. */
export interface Tir {
  actif: boolean;
  x: number;
  y: number;
}

export interface Navette {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ailes: number;
  /** Les pas qui restent où la dernière aile rendue brille, en haut à gauche. */
  rendue: number;
  /** Les pas qui restent où une aile est en panne : la navette penche, plus lente, et descend un peu. */
  panne: number;
  /** Les pas qui restent où rien ne peut la toucher, après un choc. */
  garde: number;
  /** Les pas avant le prochain tir, quand on tient le bouton. */
  cadence: number;
  /** Les pas depuis la dernière fois qu'on a touché aux commandes. */
  immobile: number;
  /** Le looping : les pas déjà faits, ou −1 s'il n'y en a pas. */
  looping: number;
  /** Le centre du cercle du looping. */
  boucleX: number;
  boucleY: number;
  /** L'angle du nez, en radians (0 : vers la droite ; il tourne pendant le looping). */
  angle: number;
  /**
   * Le roulis, de −2 à 2 : la navette reste à plat et roule sur elle-même quand elle monte (vers −2, on voit son
   * ventre) ou descend (vers 2, le dessus de ses ailes), puis revient doucement. L'image en tire sa pose.
   */
  roulis: number;
  /** La place au pas d'avant, pour que l'image glisse entre deux pas (l'écran tourne plus vite que la logique). */
  avantX: number;
  avantY: number;
}

export type Evenement =
  /** Les barreaux de la fenêtre sautent : le vol commence. */
  | 'barreaux'
  | 'tir'
  /** Un tir a touché, sans abattre. */
  | 'touche'
  /** Un bonbon éclate (des tintements). */
  | 'eclat'
  /** Une ombre perd son chapeau et se défait en neige. */
  | 'chapeau'
  /** La grande ombre se défait en neige, ses deux corbeaux s'en vont. */
  | 'grande'
  /** Un choc : la navette penche. */
  | 'choc'
  /** Au milieu de la Sarre, une aile perdue revient. */
  | 'aile'
  | 'defaite'
  /** Un nouveau temps commence (`temps` le dit). */
  | 'temps'
  /** La navette fait un looping, toute seule. */
  | 'looping'
  /** Le ciel est fini. */
  | 'fin';

export interface EtatDuVol {
  graine: number;
  /** L'état du générateur à graine (`pasDuHasard`). */
  hasard: number;
  /** Les pas depuis le début du vol (reprises comprises). */
  pas: number;
  mode: Mode;
  temps: Temps;
  /** Les pas depuis le début du temps en cours. */
  pasDuTemps: number;
  /** Combien de fois on a repris (après une défaite). */
  reprises: number;
  /** Le chemin fait par le décor, en pixels, depuis le début du temps (pour la parallaxe). */
  distance: number;
  /** Ce qui vient dans le temps en cours, et le prochain à entrer. */
  vagues: Vague[];
  prochaine: number;
  navette: Navette;
  ennemis: Ennemi[];
  tirs: Tir[];
  /** Ce qui s'est passé au dernier pas : les `nbEvenements` premiers de la liste. */
  evenements: Evenement[];
  nbEvenements: number;
}

function ennemiVide(): Ennemi {
  return {
    actif: false,
    sorte: 'papillote',
    phase: 'vole',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    y0: 0,
    ampleur: 0,
    periode: 1,
    phaseOnde: 0,
    vitesse: 0,
    vie: 0,
    age: 0,
    compte: 0,
    attente: 0,
    touche: 0,
    guetX: 0,
    ecart: 0,
    chapeauX: 0,
    chapeauY: 0,
    chapeauVy: 0,
    chapeauAngle: 0,
  };
}

/** Un vol neuf, dans la pièce aux barreaux (`temps` permet de commencer plus loin, pour essayer). */
export function volNeuf(graine: number, temps: Temps = 'sortie'): EtatDuVol {
  const e: EtatDuVol = {
    graine,
    hasard: 1,
    pas: 0,
    mode: 'vol',
    temps,
    pasDuTemps: 0,
    reprises: 0,
    distance: 0,
    vagues: [],
    prochaine: 0,
    navette: { x: DEPART_X, y: DEPART_Y, vx: 0, vy: 0, ailes: AILES, rendue: 0, panne: 0, garde: 0, cadence: 0, immobile: 0, looping: -1, boucleX: 0, boucleY: 0, angle: 0, roulis: 0, avantX: DEPART_X, avantY: DEPART_Y },
    ennemis: Array.from({ length: PLACES_ENNEMIS }, ennemiVide),
    tirs: Array.from({ length: PLACES_TIRS }, () => ({ actif: false, x: 0, y: 0 })),
    evenements: new Array<Evenement>(PLACES_EVENEMENTS).fill('tir'),
    nbEvenements: 0,
  };
  entrerDansLeTemps(e, temps);
  return e;
}

/** Le numéro d'un temps, de 0 (la sortie) à 3 (le ciel). */
export function rangDu(temps: Temps): number {
  return temps === 'sortie' ? 0 : temps === 'sarre' ? 1 : temps === 'sapins' ? 2 : 3;
}

/**
 * Entrer dans un temps : ses vagues se tirent, son hasard repart de la graine.
 * La navette garde sa place (le vol continue), sauf à une reprise (`reprendre`).
 * Les ennemis encore là s'en vont sans plus rien toucher ; les tirs s'éteignent.
 */
export function entrerDansLeTemps(e: EtatDuVol, temps: Temps): void {
  e.temps = temps;
  e.pasDuTemps = 0;
  e.distance = 0;
  e.vagues = vaguesDu(e.graine, temps);
  e.prochaine = 0;
  e.hasard = melange(e.graine, rangDu(temps), e.reprises);
  for (const en of e.ennemis) {
    if (!en.actif) continue;
    if (en.phase !== 'eclate' && en.phase !== 'defaite') {
      en.phase = 'fuite';
      en.compte = 0;
    }
  }
  for (const t of e.tirs) t.actif = false;
}

/** Ce qui s'est passé au dernier pas. */
export function aSignale(e: EtatDuVol, ev: Evenement): boolean {
  for (let i = 0; i < e.nbEvenements; i++) if (e.evenements[i] === ev) return true;
  return false;
}

/**
 * Une copie pour essayer un vol sans toucher l'autre. Elle ne partage rien, sauf la liste des vagues du temps en cours :
 * aucun pas ne la retouche, et elle est longue (plus de cent bonbons dans la Sarre).
 */
export function copierLeVol(e: EtatDuVol): EtatDuVol {
  const vagues = e.vagues;
  e.vagues = [];
  const copie = structuredClone(e);
  e.vagues = vagues;
  copie.vagues = vagues;
  return copie;
}

/**
 * La pose de la navette, pour l'image : le looping d'abord, puis la panne, puis le sens où elle monte ou descend.
 */
export type Pose = 'droite' | 'monte' | 'descend' | 'penche' | 'looping';

/** La pose de roulis à montrer, de −2 à 2. */
export function rangDuRoulis(n: Navette): number {
  // `| 0` : un entier sans signe à zéro (Math.round d'un petit négatif donne −0).
  return Math.max(-2, Math.min(2, Math.round(n.roulis))) | 0;
}

export function poseDe(n: Navette): Pose {
  if (n.looping >= 0) return 'looping';
  if (n.panne > 0) return 'penche';
  if (n.vy < -0.8) return 'monte';
  if (n.vy > 0.8) return 'descend';
  return 'droite';
}
