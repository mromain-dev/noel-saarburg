/**
 * L'état d'une course sur la route : tout ce qu'il faut pour la reprendre ou la rejouer.
 * Des nombres simples, sans Phaser, sans horloge : la logique avance par pas fixes de 1/50 s (`pas` les compte)
 * et garde son hasard dans `hasard` (un état du générateur à graine). Le tracé ne s'y trouve pas : il naît de la graine
 * et de l'étape (`traceDe`), toujours le même.
 */

import { PAS_PAR_SECONDE } from '../config';
import { melange } from '../core/hasard';
import { entrerDansLaCirculation } from './circulation';
import { type Meteo, entrerDansLEtape } from './meteo';
import { ETAPES } from './trace';

/** Les pas fixes par seconde (src/config.ts). */
export { PAS_PAR_SECONDE };

/** Un véhicule sur la route : une voiture (dans notre sens ou en face), le chasse-neige. */
export interface Vehicule {
  sorte: 'voiture' | 'chasse-neige';
  /** En mètres depuis le départ de l'étape (le milieu du véhicule). */
  z: number;
  /** Sa place, en demi-largeurs de route (à droite : notre voie ; à gauche : celle d'en face). */
  x: number;
  /** En mètres par seconde : positive dans notre sens, négative en face. */
  v: number;
  /** La vitesse où il revient après un coup de frein (négative en face). */
  croisiere: number;
  /** Sa couleur, de 0 à 4 (celle d'une des cinq époques, jamais celle de Peter). */
  couleur: number;
  /** L'année de son modèle : celle de l'étape où il est né. */
  annee: number;
  /** Les pas qui restent avant qu'un nouveau contact compte (un choc ne sonne qu'une fois). */
  contact: number;
  /** Chasse-neige : les pas où quelqu'un le suit de près ; au bout de quelques secondes, il se range. */
  suivi: number;
  /** Chasse-neige : il s'est rangé sur le bas-côté. */
  range: boolean;
}

/** La voiture noire de 1986 : elle roule devant, phares allumés ; Peter la suit jusqu'à la grande maison. */
export interface VoitureNoire {
  /** Son arrière, en mètres depuis le départ de l'étape. */
  z: number;
  x: number;
  /** En mètres par seconde. */
  v: number;
  /** Peter l'a vue : dès lors, elle règle sa vitesse sur lui. */
  vue: boolean;
  /** Elle est trop loin devant : le temps file deux fois plus vite. */
  perdue: boolean;
}

/** La ligne que dit la voix de l'enfant, en bas de l'écran, et les pas depuis qu'elle a commencé. */
export interface LigneDeLaVoix {
  texte: string;
  pas: number;
}

/** Le passage à niveau : loin, l'alerte (les feux clignotent), fermé, le train passe, ça rouvre, passé. */
export type PhaseDuPassage = 'loin' | 'alerte' | 'fermee' | 'train' | 'rouvre' | 'fini';

/** Ce qui se passe en ce moment. */
export type Mode =
  /** Le compte à rebours avant de partir (au départ et à la reprise). */
  | 'depart'
  | 'course'
  /** La voiture a heurté un sapin, un tronc, une congère : arrêt, deux secondes. */
  | 'choc'
  /** Le temps est à zéro : l'écran « Guru Meditation » passe devant, la route attend `reprendre`. */
  | 'defaite'
  /** Le dernier point de contrôle de la dernière étape est passé : la fin se joue. */
  | 'arrivee'
  /** Une étape courue seule (`uneSeule`) : son dernier point de contrôle est passé, la route se fige dans l'éclat blanc. */
  | 'bout'
  | 'fini';

export interface EtatDeLaRoute {
  graine: number;
  /** L'état du générateur à graine (`pasDuHasard`). */
  hasard: number;
  pas: number;
  mode: Mode;
  /** Les pas qui restent dans le mode en cours (le compte à rebours, le choc, la fin). */
  attente: number;

  /** L'étape, de 0 (2026) à 4 (1986). */
  etape: number;
  /**
   * L'étape est courue seule, lancée par le fil (src/scenes/fil.ts) : à son bout, la route s'arrête (`etape-finie`)
   * au lieu d'enchaîner l'étape suivante. Faux : les cinq étapes d'affilée (l'adresse `#route`).
   */
  uneSeule: boolean;
  /** En mètres depuis le départ de l'étape. */
  z: number;
  /** De −1 à 1 : les deux bords de la route ; au-delà, la neige du bas-côté. */
  x: number;
  /** En mètres par seconde. */
  vitesse: number;
  /** Le volant tel que la voiture le suit : en retard sur celui du joueur, d'autant plus que ça glisse. */
  volant: number;
  /** Le volant tel que l'image le montre : il suit `volant` sans dépasser un pas d'image à la fois, pour que la voiture passe par chaque pose du virage. */
  penche: number;
  /** De 0 à 1 : combien la voiture glisse en ce moment (pour le bruit des pneus et la voix). */
  glisse: number;
  /** La voiture est hors de la route. */
  hors: boolean;
  /** La voiture dérape (le bruit des pneus ne part qu'au début). */
  derape: boolean;
  /** La vitesse latérale, en demi-largeurs de route par seconde. */
  vx: number;
  /** L'orientation (cap) de la voiture par rapport à l'axe de la route, en radians (découplée du vecteur vitesse). */
  cap: number;
  /** Le retard latéral de la caméra derrière la voiture (`xVoiture - xCamera`), en demi-largeurs de route. */
  decalageCamera: number;
  /** L'angle de dérive de l'arrière, de −1 à 1. */
  derive: number;
  /** Le rapport de boîte engagé, de 1 à 5. */
  rapport: number;
  /** Le régime réel du moteur, du ralenti (0,2) à 1. */
  regime: number;
  /** Les pas restants de coupure d'embrayage lors d'un changement de rapport. */
  passageRapport: number;
  /** La charge du turbo, de 0 à 1. */
  turbo: number;
  /** Le patinage des roues motrices au sol, de 0 à 1. */
  patinage: number;
  /** L'intensité du freinage en cours, de 0 à 1 (pour les feux stop). */
  freine: number;
  /** La hauteur de la voiture au-dessus de la route lors d'un saut sur crête, en mètres. */
  hauteur: number;
  /** La vitesse verticale de la voiture dans le monde, en m/s. */
  vy: number;
  /** Le tassement de la suspension, de −0,5 (détente) à 1 (écrasée). */
  tassement: number;
  /** La vitesse verticale de la suspension, par seconde. */
  vTassement: number;
  /** Les roues extérieures roulent sur le bourrelet du bord avant le hors-piste. */
  vibre: boolean;

  /** Les pas qui restent au chronomètre. */
  temps: number;
  /** Les points de contrôle passés dans l'étape. */
  controles: number;
  annee: number;
  /** L'horloge du ciel, de 0 à 1,5 pour toute la course (voir `heureDe`). */
  heure: number;
  /** De 0 à 1 : la neige sur la route. Elle blanchit la chaussée, baisse l'adhérence et la pointe. */
  neigeAuSol: number;
  /** Le temps qu'il fait (pendant un fondu : celui qui s'en va). */
  meteo: Meteo;
  /** Le temps annoncé, qui vient, ou null. */
  suivante: Meteo | null;
  /** Les pas de course avant le prochain changement de temps (l'annonce part cinq secondes avant). */
  avantChangement: number;
  /** Les pas déjà faits du fondu en cours, ou 0. */
  fondu: number;
  /** Le hasard de la météo de l'étape (`pasDuHasard`) : sa propre suite, la même pour une graine, quoi que fasse le joueur. */
  hasardMeteo: number;
  /** Les véhicules autour de Peter. */
  vehicules: Vehicule[];
  /** Les mètres avant la prochaine voiture dans notre sens, et en face. */
  avantMeme: number;
  avantFace: number;
  /** Le prochain chasse-neige de l'étape à sortir (son rang parmi les dangers de type chasse-neige). */
  chasseNeige: number;
  /** Le hasard de la circulation (`pasDuHasard`) : sa propre suite, reprise à chaque étape. */
  hasardCirculation: number;
  /** Le passage à niveau de l'étape, et les pas passés dans sa phase. */
  passage: PhaseDuPassage;
  passagePas: number;
  /** La station de la radio (src/route/musique.ts), et le pas du dernier appui sur le bouton (son nom s'affiche un moment). */
  station: number;
  stationPas: number;
  /** Les pas qui restent à l'éclat blanc du changement d'année. */
  eclat: number;
  defaites: number;
  /** La voiture noire (étape 5), ou null. */
  noire: VoitureNoire | null;
  /** La fin : les pas depuis que les deux voitures sont arrêtées devant la grande maison, ou −1. */
  finPas: number;
  /** La voix : la ligne en cours, ou null ; les pas depuis la dernière ligne ; ce qu'elle a déjà dit dans l'étape. */
  voix: LigneDeLaVoix | null;
  silence: number;
  annonces: string[];
}

/** Les pas du compte à rebours : trois secondes. */
export const COMPTE_A_REBOURS = 3 * PAS_PAR_SECONDE;

/** L'horloge du ciel : un quart par étape, de jour (0) au soir (0,25), à la nuit (0,5), à l'aube (0,75), au jour (1) ; la dernière va du jour à la nuit tombée (1,5). */
export function heureDe(etape: number, part: number): number {
  const p = Math.max(0, Math.min(1, part));
  return etape < 4 ? etape * 0.25 + 0.25 * p : 1 + 0.5 * p;
}

/**
 * Le départ de la course. `etape` : pour commencer plus loin (le fil, les tests, l'adresse `?etape=3`).
 * `uneSeule` : l'étape s'arrête à son bout (le fil) ; sans lui, la course va jusqu'au bout de la cinquième.
 */
export function etatDeDepart(graine: number, etapeVoulue = 0, uneSeule = false): EtatDeLaRoute {
  // Une étape mal écrite (« ?etape=1.5 ») retombe sur une vraie étape.
  const etape = Math.max(0, Math.min(ETAPES.length - 1, Math.trunc(etapeVoulue) || 0));
  const r = ETAPES[etape];
  const e: EtatDeLaRoute = {
    graine,
    hasard: melange(graine, 99),
    pas: 0,
    mode: 'depart',
    attente: COMPTE_A_REBOURS,
    etape,
    uneSeule,
    z: 0,
    x: 0,
    vitesse: 0,
    volant: 0,
    penche: 0,
    glisse: 0,
    hors: false,
    derape: false,
    vx: 0,
    cap: 0,
    decalageCamera: 0,
    derive: 0,
    rapport: 1,
    regime: 0.2,
    passageRapport: 0,
    turbo: 0,
    patinage: 0,
    freine: 0,
    hauteur: 0,
    vy: 0,
    tassement: 0,
    vTassement: 0,
    vibre: false,
    temps: r.temps.depart * PAS_PAR_SECONDE,
    controles: 0,
    annee: r.annee,
    heure: heureDe(etape, 0),
    neigeAuSol: 0,
    meteo: r.meteos[0],
    suivante: null,
    avantChangement: 0,
    fondu: 0,
    hasardMeteo: 1,
    vehicules: [],
    avantMeme: 0,
    avantFace: 0,
    chasseNeige: 0,
    hasardCirculation: 1,
    passage: 'loin',
    passagePas: 0,
    station: 0,
    stationPas: -1000,
    eclat: 0,
    defaites: 0,
    noire: null,
    finPas: -1,
    voix: null,
    silence: 10 * PAS_PAR_SECONDE,
    annonces: [],
  };
  entrerDansLEtape(e);
  entrerDansLaCirculation(e);
  return e;
}
