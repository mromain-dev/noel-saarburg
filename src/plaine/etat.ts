/**
 * L'état de la plaine, sans Phaser. Voir docs/plaine.md.
 *
 * Les places se comptent en pixels du monde : `x` le long de la plaine (vers la droite, là où va le dinosaure),
 * `z` la hauteur au-dessus de la neige. L'écran suit le dinosaure : il reste au milieu.
 *
 * La mémoire : tout ce qui bouge est créé une fois, au départ (les ombres, les boules en vol, la liste des événements),
 * puis réutilisé. Un pas de la logique ne crée aucun objet : rien à ramasser pour le navigateur, pas de petits gels.
 */

import { W } from '../config';
import { pasDuHasard } from '../core/hasard';
import { BOULE as BOULE_DE_LA_VILLE } from '../ville/combat';
import type { SorteDOmbre } from './veilles';

// ---------- Les mesures ----------

export const PETER = {
  /** La vitesse de marche : 60 pixels par seconde. */
  vitesse: 1.2,
  /** Il reste à côté du dinosaure : jamais plus loin que ceci de lui (l'écran fait `W` de large). */
  ecartMax: Math.floor(W / 2) - 20,
  /** Il porte six boules au plus, et part les mains pleines. */
  boulesMax: 6,
  /** Se baisser une demi-seconde refait trois boules. */
  ramasser: 25,
  parRamassage: 3,
  /** Le geste du lancer (ses trois poses) : 0,3 seconde avant de pouvoir relancer. */
  lancer: 15,
  /** La place de départ, à gauche du dinosaure. */
  departX: -40,
} as const;

export const DINO = {
  /** Il avance seul, lentement, toujours vers la droite : 12 pixels par seconde. */
  vitesse: 0.24,
  /** Il se lève au départ, en deux secondes, avant de marcher. */
  leve: 100,
  /** Un pas lourd toutes les 0,9 seconde (le bruit sourd, la manette qui tremble un peu). */
  pas: 45,
  /** Sa demi-largeur (il fait environ 96 × 72). */
  demiLargeur: 48,
} as const;

/** La capsule de verre sur le dos du dinosaure, où l'enfant dort. */
export const CAPSULE = {
  /** Sa hauteur au-dessus de la neige (le milieu de la bulle). */
  hauteur: 48,
  /** Une ombre qui marche la touche à cette distance du dinosaure (ses pattes) ; un corbeau, à cette distance de la bulle. */
  porteeAuSol: 36,
  porteeEnVol: 14,
} as const;

export const SOMMEIL = {
  /** Trois crans de bleu : il dort bien. */
  max: 3,
  /** Vingt secondes sans qu'une ombre touche, et la bulle retrouve un cran de bleu. */
  reparation: 1000,
  /** Le frémissement de la bulle : 0,6 seconde. */
  fremissement: 30,
  /** Le réveil en criant dure une seconde, avant l'écran de la défaite. */
  reveil: 50,
} as const;

/** La boule de neige, lancée en cloche. Le vol est assez bas pour qu'une ombre debout soit toujours touchée. */
export const BOULE = {
  /** Elle part de la main de Peter. */
  depart: 24,
  /** Vers l'avant et vers le haut, puis elle retombe : elle monte jusqu'à 46 pixels et porte à 160 pixels environ. */
  vx: 2.2,
  vz: 1.4,
  gravite: 0.045,
  /** Son rayon, et la marge qui pardonne un peu. */
  rayon: 3,
  marge: 5,
  /** L'éclat de neige, quand elle touche ou retombe : le même que dans la ville. */
  eclat: BOULE_DE_LA_VILLE.eclat,
} as const;

/** Une ombre qui se défait en neige : 0,8 seconde de flocons. Personne n'est blessé. */
export const DEFAIRE = 40;

// ---------- Les pièces de l'état ----------

export type EtatDOmbre =
  /** Libre dans la réserve : elle n'est pas là. */
  | 'absente'
  /** Elle marche (ou vole) vers la capsule. */
  | 'vient'
  /** Le corbeau pique : il descend vers la bulle. */
  | 'pique'
  /** Le corbeau rase la neige jusqu'à la bulle. */
  | 'rase'
  /** Le grand recule après une boule. */
  | 'recule'
  /** Elle se défait en neige. */
  | 'defaite';

export interface Ombre {
  sorte: SorteDOmbre;
  etat: EtatDOmbre;
  x: number;
  z: number;
  /** D'où elle vient : −1 de la gauche, 1 de la droite. */
  cote: -1 | 1;
  /** Les pas depuis le début de son état (pour l'animation, et ses temps). */
  ecoule: number;
  /** Les boules reçues (le grand en demande trois). */
  touches: number;
  /** Le début du piqué, par rapport au dinosaure. */
  depuisX: number;
  depuisZ: number;
  /** De combien elle a bougé au dernier pas : l'image la place entre deux pas, sans à-coups. */
  dx: number;
  dz: number;
  /** Elle s'est défaite en touchant la bulle (et non sous une boule, ni dans la lumière). */
  aTouche: boolean;
}

export interface Balle {
  /** En vol, ou son éclat de neige ; false : libre. */
  active: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  /** Les pas qui restent à l'éclat ; 0 : elle vole. */
  eclat: number;
}

export type PoseDePeter = 'debout' | 'marche' | 'lance' | 'baisse';

export interface Peter {
  x: number;
  /** De combien il a bougé au dernier pas : l'image le place entre deux pas (comme le dinosaure, par `avance`). */
  dx: number;
  /** Où il regarde : −1 à gauche, 1 à droite. Il lance de ce côté. */
  regard: -1 | 1;
  pose: PoseDePeter;
  /** Les pas depuis le début de sa pose. */
  ecoule: number;
  boules: number;
  /** Le temps passé baissé depuis les dernières boules refaites. */
  ramasse: number;
  /** Le geste du lancer en cours (pas qui restent). */
  lancer: number;
}

/** Au départ, il se lève ; à l'aube, il bâille, s'assoit, puis se couche en rond autour de la capsule. */
export type PoseDuDino = 'leve' | 'marche' | 'baille' | 'assis' | 'couche';

export interface Dino {
  x: number;
  pose: PoseDuDino;
  ecoule: number;
  /** Ce qu'il a avancé au dernier pas (les ombres le suivent). Gardé ici, pas rendu par une fonction : un nombre à virgule rendu jette de la mémoire. */
  avance: number;
}

export interface Enfant {
  /** Les crans de sommeil : 3, il dort bien ; 0, il se réveille. */
  sommeil: number;
  /** Les pas depuis la dernière ombre qui a touché, ou le dernier cran regagné. */
  calme: number;
  /** Le frémissement de la bulle (pas qui restent). */
  fremit: number;
  /** Le souffle : une phase qui avance, plus lente quand il dort bien (pour le son et la lueur de la bulle). */
  souffle: number;
}

export type EvenementDeLaPlaine =
  /** Un pas lourd du dinosaure. */
  | 'pas-du-dino'
  /** Peter lance une boule. */
  | 'lance'
  /** Elle retombe dans la neige. */
  | 'ecrase'
  /** Elle touche une ombre (le grand recule). */
  | 'touche'
  /** Une ombre se défait en neige : un souffle. */
  | 'defait'
  /** Peter refait trois boules. */
  | 'ramasse'
  /** Une ombre touche la bulle : l'enfant frémit, une note de verre. */
  | 'fremit'
  /** Le sommeil regagne un cran : la bulle rebleuit. */
  | 'repare'
  /** Le début d'une veille (un point de passage). */
  | 'veille'
  /** Le début d'un moment calme. */
  | 'calme'
  /** La neige cesse. */
  | 'neige-cesse'
  /** L'aube : la lumière défait les ombres. */
  | 'aube'
  /** L'enfant se réveille en criant. */
  | 'reveil'
  /** L'écran « Guru Meditation ». */
  | 'defaite'
  /** On reprend au début de la veille, les mains pleines. */
  | 'reprise'
  /** Le dinosaure bâille, s'assoit, se couche en rond. */
  | 'baille'
  | 'assis'
  | 'couche'
  /** Un tout petit ronflement, dans le poste. */
  | 'ronfle'
  /** L'épreuve est finie : `halteFinie(this, 'plaine')`. */
  | 'fini';

/**
 * Les événements d'un pas, dans une liste fixe qu'on vide en remettant le compte à zéro.
 * (Vider un tableau par `length = 0` lui fait perdre sa place : le suivant `push` en recrée une, à chaque pas.)
 */
export class Evenements {
  /** La place, prise une fois : bien plus d'événements qu'un pas n'en produit jamais. */
  private readonly liste: EvenementDeLaPlaine[] = new Array<EvenementDeLaPlaine>(32).fill('fini');
  /** Le nombre d'événements du pas. */
  n = 0;

  ajouter(e: EvenementDeLaPlaine): void {
    if (this.n < this.liste.length) this.liste[this.n++] = e;
  }

  vider(): void {
    this.n = 0;
  }

  /** Le `i`-ième événement du pas. */
  a(i: number): EvenementDeLaPlaine {
    return this.liste[i];
  }

  contient(e: EvenementDeLaPlaine): boolean {
    for (let i = 0; i < this.n; i++) if (this.liste[i] === e) return true;
    return false;
  }

  /** Une copie, pour les tests et le débogage (elle crée un tableau : pas à chaque pas du jeu). */
  enTableau(): EvenementDeLaPlaine[] {
    return this.liste.slice(0, this.n);
  }

  /** Pour comparer deux parties : seulement les événements du pas. */
  toJSON(): EvenementDeLaPlaine[] {
    return this.enTableau();
  }
}

export type ModeDeLaPlaine = 'jeu' | 'reveil' | 'defaite' | 'fini';

/** Le point de passage : de quoi reprendre au début de la dernière veille commencée. */
export interface Passage {
  /** Le rang du moment ; −1 : aucune veille encore. */
  moment: number;
  dinoX: number;
  hasard: number;
}

export interface EtatDeLaPlaine {
  mode: ModeDeLaPlaine;
  /** Le rang du moment (MOMENTS, veilles.ts), et les pas passés dedans. */
  moment: number;
  dansLeMoment: number;
  /** Les pas depuis le début de l'épreuve (la défaite ne le remet pas à zéro). */
  pas: number;
  /** Le hasard à graine : un nombre qui avance (pasDuHasard). */
  hasard: number;
  graine: number;
  peter: Peter;
  dino: Dino;
  enfant: Enfant;
  /** Le bonhomme de neige du départ, pour apprendre à lancer. Il ne menace rien. */
  bonhomme: { x: number; etat: 'debout' | 'defait'; ecoule: number };
  /** Les ombres : une réserve fixe, réutilisée. */
  ombres: Ombre[];
  /** Les boules en vol : une réserve fixe, réutilisée. */
  balles: Balle[];
  /** La venue des ombres : le temps avant la prochaine, combien sont venues dans la veille, le côté de la vague. */
  prochaine: number;
  venues: number;
  cote: -1 | 1;
  grandVenu: boolean;
  /** Le réveil en cours (pas qui restent). */
  reveil: number;
  passage: Passage;
  /** Les défaites, pour varier un peu la reprise. */
  defaites: number;
  /** Le lancer était tenu au pas d'avant : un appui ne lance qu'une boule. */
  lancerTenu: boolean;
  /** Les événements du dernier pas. La même liste sert à chaque pas. */
  evenements: Evenements;
}

/** La taille des réserves : plus d'ombres que l'écran n'en montre jamais, plus de boules qu'on n'en lance à la fois. */
export const OMBRES_MAX = 16;
export const BALLES_MAX = 8;

export function ombreAbsente(): Ombre {
  return { sorte: 'marcheur', etat: 'absente', x: 0, z: 0, cote: 1, ecoule: 0, touches: 0, depuisX: 0, depuisZ: 0, dx: 0, dz: 0, aTouche: false };
}

export function etatDeDepart(graine = 1): EtatDeLaPlaine {
  const hasard = pasDuHasard(graine);
  return {
    mode: 'jeu',
    moment: 0,
    dansLeMoment: 0,
    pas: 0,
    hasard,
    graine,
    peter: { x: PETER.departX, dx: 0, regard: 1, pose: 'debout', ecoule: 0, boules: PETER.boulesMax, ramasse: 0, lancer: 0 },
    dino: { x: 0, pose: 'leve', ecoule: 0, avance: 0 },
    enfant: { sommeil: SOMMEIL.max, calme: 0, fremit: 0, souffle: 0 },
    bonhomme: { x: 110, etat: 'debout', ecoule: 0 },
    ombres: Array.from({ length: OMBRES_MAX }, ombreAbsente),
    balles: Array.from({ length: BALLES_MAX }, () => ({ active: false, x: 0, z: 0, vx: 0, vz: 0, eclat: 0 })),
    prochaine: 0,
    venues: 0,
    cote: 1,
    grandVenu: false,
    reveil: 0,
    passage: { moment: -1, dinoX: 0, hasard },
    defaites: 0,
    lancerTenu: false,
    evenements: new Evenements(),
  };
}

/** Un tirage du hasard, de 0 à 1 ; le hasard de l'état avance. */
export function tirer(etat: EtatDeLaPlaine): number {
  etat.hasard = pasDuHasard(etat.hasard);
  return etat.hasard / 4294967296;
}

/** Un nombre entier de `min` à `min + ecart` (compris), au hasard. */
export function tirerEntre(etat: EtatDeLaPlaine, min: number, ecart: number): number {
  return min + Math.floor(tirer(etat) * (ecart + 1));
}

/** Le souffle de l'enfant : un cycle en pas, plus long quand il dort bien (4 secondes), plus court quand il frémit. */
export function periodeDuSouffle(enfant: Enfant): number {
  return 120 + 40 * enfant.sommeil;
}

/** La couleur de la bulle, de 0 (rouge, il va se réveiller) à 1 (bleue, il dort bien), avec le cran qui revient doucement. */
export function bleuDeLaBulle(enfant: Enfant): number {
  const vers = Math.min(1, enfant.calme / SOMMEIL.reparation);
  const crans = enfant.sommeil < SOMMEIL.max ? enfant.sommeil + vers * 0.5 : enfant.sommeil;
  return Math.max(0, Math.min(1, crans / SOMMEIL.max));
}
