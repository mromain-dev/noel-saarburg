/**
 * L'état d'une partie dans la ville : tout ce qu'il faut pour la reprendre ou la rejouer.
 * Des données simples, sans Phaser, sans horloge : la logique avance par pas fixes de 1/50 s
 * (`pas` les compte) et tire son hasard de `graine`.
 */

import type { Action } from '../input/actions';
import { DEPART, type Direction } from './carte';

/** La vie pleine de Peter. */
export const VIE_MAX = 12;

/** Ce que fait le joueur en ce moment. */
export type Mode =
  /** Peter se promène dans la rue. */
  | 'marche'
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
  /** L'état du générateur à graine : il avance à chaque tirage. */
  graine: number;
  /** Le nombre de pas fixes joués depuis le début. */
  pas: number;
  /** Le glissement d'une case à l'autre, ou null quand Peter est arrêté. */
  mouvement: Mouvement | null;
  /** Un déplacement demandé pendant le glissement : il part dès que le glissement finit. */
  enAttente: Action | null;
}

/** La graine de départ : le 25 décembre 1986. */
export const GRAINE_DE_DEPART = 25121986;

/** Le début de la partie : sur le quai, la lettre en main. Chaque appel rend un état neuf. */
export function etatDeDepart(graine = GRAINE_DE_DEPART): EtatDeLaVille {
  return {
    x: DEPART.x,
    y: DEPART.y,
    direction: DEPART.direction,
    vie: VIE_MAX,
    mode: 'marche',
    drapeaux: {},
    journal: ['Tu as la lettre en main.', 'Devant la cascade, de grandes maisons. Laquelle ?'],
    graine,
    pas: 0,
    mouvement: null,
    enAttente: null,
  };
}
