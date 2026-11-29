/**
 * L'état d'une partie dans la ville : tout ce qu'il faut pour la reprendre ou la rejouer.
 * Des données simples, sans Phaser, sans horloge : la logique avance par pas fixes de 1/50 s
 * (`pas` les compte) et tire son hasard de `graine`.
 */

import type { Action } from '../input/actions';
import { type Inventaire, ajouter, inventaireVide, prendreEnMain } from '../jeu/inventaire';
import { DEPART, type Direction, type Habitant, type Point } from './carte';
import { REGLES } from './objets';

/** La vie pleine de Peter. */
export const VIE_MAX = 12;

/** Ce que fait le joueur en ce moment. */
export type Mode =
  /** Peter se promène dans la rue. */
  | 'marche'
  /** Peter relit la lettre, en plein écran. */
  | 'lettre'
  /** Peter parle à un habitant (étape 4). */
  | 'dialogue'
  /** Peter est dans la pièce de l'enfant (étape 6). */
  | 'piece'
  /** L'écran « Guru Meditation » (étape 5). */
  | 'defaite'
  /** Peter a touché le chat en peluche : le niveau est fini (étape 6). */
  | 'fini';

/** Ce qui a eu lieu dans la partie. Les étapes suivantes en ajoutent. */
export interface Drapeaux {
  porteDeLaCourOuverte?: boolean;
  /** Le nid est fouillé : la pièce est prise. */
  nidFouille?: boolean;
  /** Un corbeau garde le nid : il ne se fouille pas. Posé par les corbeaux (étape 5). */
  nidGarde?: boolean;
  /** La marchande a lu la lettre : elle a montré la grande maison. */
  maisonSituee?: boolean;
  /** Le fondeur a donné la clé. */
  cleDonnee?: boolean;
}

/** Un dialogue en cours (mode « dialogue »). */
export interface DialogueEnCours {
  habitant: Habitant;
  /** Le nœud du dialogue (src/ville/habitants.ts). */
  noeud: string;
  /** Les pas fixes depuis le début de la réplique : elle s'écrit lettre à lettre. */
  ecoule: number;
  /** La réponse sous le curseur (0 : la première visible). */
  choix: number;
}

/**
 * Le pas en cours : Peter est déjà sur sa nouvelle case, la vue glisse depuis l'ancienne.
 * (dx, dy) : le pas fait, en cases ; `ecoule` : les pas fixes écoulés depuis le départ.
 */
export interface Mouvement {
  dx: number;
  dy: number;
  ecoule: number;
}

export interface EtatDeLaVille {
  /** La case de Peter. */
  x: number;
  y: number;
  direction: Direction;
  /** De 0 à `VIE_MAX`. */
  vie: number;
  mode: Mode;
  drapeaux: Drapeaux;
  /** Les lignes du journal, la plus récente à la fin. */
  journal: string[];
  /** L'inventaire (huit cases, l'objet en main). */
  inventaire: Inventaire;
  /**
   * Le choix d'un objet à la manette : le bouton du haut ouvre le curseur sur les cases, la croix le déplace,
   * le bouton du bas prend l'objet. Le numéro de la case sous le curseur, ou null.
   */
  curseur: number | null;
  /** L'état du générateur à graine : il avance à chaque tirage. */
  graine: number;
  /** Le nombre de pas fixes joués depuis le début. */
  pas: number;
  /**
   * Le temps du monde, en pas fixes : il n'avance qu'en mode « marche ». Les ennemis (étape 5) le suivent :
   * pendant un dialogue ou la lettre relue, il s'arrête.
   */
  temps: number;
  /** Le dialogue en cours, ou null. */
  dialogue: DialogueEnCours | null;
  /** Le glissement d'une case à l'autre, ou null quand Peter est arrêté. */
  mouvement: Mouvement | null;
  /** Un déplacement demandé pendant le glissement : il part dès que le glissement finit. */
  enAttente: Action | null;
  /** Le nombre de défaites : l'écran « Guru Meditation » l'écrit dans son numéro. */
  defaites: number;
}

/** La graine de départ : le 25 décembre 1986. */
export const GRAINE_DE_DEPART = 25121986;

/** Le début de la partie : sur le quai, la lettre en main. Chaque appel rend un état neuf. */
export function etatDeDepart(graine = GRAINE_DE_DEPART): EtatDeLaVille {
  const inventaire = inventaireVide();
  ajouter(inventaire, 'lettre', REGLES);
  prendreEnMain(inventaire, 0);
  return {
    x: DEPART.x,
    y: DEPART.y,
    direction: DEPART.direction,
    vie: VIE_MAX,
    mode: 'marche',
    drapeaux: {},
    journal: ['Tu as la lettre en main.', 'Devant la cascade, de grandes maisons. Laquelle ?'],
    inventaire,
    curseur: null,
    graine,
    pas: 0,
    temps: 0,
    dialogue: null,
    mouvement: null,
    enAttente: null,
    defaites: 0,
  };
}

/** Où Peter se relève après la défaite : au milieu de la place, face au grand sapin. */
export const RELEVE: Readonly<Point & { direction: Direction }> = { x: 8, y: 5, direction: 'est' };

/**
 * Peter a perdu (mode « défaite ») : la ville montre l'écran « Guru Meditation » (src/guru/), puis appelle ceci.
 * Peter repart de la place, vie pleine, inventaire gardé.
 */
export function relever(etat: EtatDeLaVille): void {
  etat.x = RELEVE.x;
  etat.y = RELEVE.y;
  etat.direction = RELEVE.direction;
  etat.vie = VIE_MAX;
  etat.mode = 'marche';
  etat.dialogue = null;
  etat.mouvement = null;
  etat.enAttente = null;
  etat.curseur = null;
  ecrire(etat, 'Tu te relèves sur la place. La neige tombe toujours.');
}

/** Le journal garde ses dernières lignes ; l'écran en montre quatre. */
export const LIGNES_DU_JOURNAL = 40;

/** Ajoute une ligne au journal, en gardant les dernières. */
export function ecrire(etat: EtatDeLaVille, ligne: string): void {
  etat.journal.push(ligne);
  if (etat.journal.length > LIGNES_DU_JOURNAL) etat.journal.splice(0, etat.journal.length - LIGNES_DU_JOURNAL);
}
