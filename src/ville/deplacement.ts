/**
 * Le déplacement de Peter dans la ville, en mode « marche », case par case. Sans Phaser.
 * `avancer(etat, action)` est appelé à chaque pas fixe (1/50 s) avec l'action partie à ce pas, ou null.
 * Il change l'état et rend les événements du pas ; l'écran les joue (les sons).
 */

import type { Action } from '../input/actions';
import { DIRECTIONS, type Direction, type Lieu, PAS_DE, caseEn, franchissable, lieuEn } from './carte';
import { type Evenement as EvenementDAction, agir, dansLeDialogue } from './agir';
import { type EvenementDuCombat, avancerLeCombat } from './combat';
import { type EvenementDeLaPiece, dansLaPiece, entrerDansLaPiece } from './piece';
import { type EtatDeLaVille, ecrire } from './etat';

export { LIGNES_DU_JOURNAL, ecrire } from './etat';

/** Un pas d'une case dure 8 pas fixes : 0,16 seconde de glissement. */
export const DUREE_DU_PAS = 8;


export type Evenement =
  | EvenementDAction
  | EvenementDuCombat
  | EvenementDeLaPiece
  /** Peter a fait un pas : bruit de pas dans la neige. */
  | 'pas-dans-la-neige'
  /** Il s'est cogné : façade, eau, porte fermée. */
  | 'choc'
  /** Il a tourné sur place. */
  | 'tourne';

/** Ce que le journal dit en arrivant dans un lieu. */
export const ARRIVEES: Readonly<Record<Lieu, string>> = {
  quai: 'Le quai. La Sarre coule, noire, sous la neige.',
  pont: 'Le pont. La cascade gronde sous tes pieds.',
  fonderie: 'La rue de la fonderie. Une odeur de métal froid.',
  place: 'La place du marché. Les chalets sont fermés.',
  'rue-haute': 'La rue haute. Des ailes noires sur les toits.',
  'grande-maison': 'La grande maison. Sa porte est condamnée.',
  ruelle: 'Une ruelle étroite. Il y fait très noir.',
  chien: 'Le fond de la ruelle. Une gamelle vide.',
  cour: 'Une cour, derrière la grande maison.',
  piece: 'La pièce. Le temps s’y est arrêté.',
};

/** La direction après un quart de tour (+1 : à droite, −1 : à gauche). */
export function tourner(direction: Direction, sens: 1 | -1): Direction {
  return DIRECTIONS[(DIRECTIONS.indexOf(direction) + sens + 4) % 4];
}

/** Le pas d'une case que demande une action de déplacement, selon la direction du regard (ou null). */
export function pasDeLAction(action: Action, direction: Direction): { dx: number; dy: number } | null {
  switch (action) {
    case 'avancer':
      return PAS_DE[direction];
    case 'reculer':
      return PAS_DE[tourner(tourner(direction, 1), 1)];
    case 'pas-gauche':
      return PAS_DE[tourner(direction, -1)];
    case 'pas-droite':
      return PAS_DE[tourner(direction, 1)];
    default:
      return null;
  }
}

export const estDeplacement = (a: Action) => a === 'avancer' || a === 'reculer' || a === 'pas-gauche' || a === 'pas-droite' || a === 'tourner-gauche' || a === 'tourner-droite';


/**
 * Avance la partie d'un pas fixe. En mode « marche » : les déplacements (ici), et le reste (agir, se servir,
 * choisir un objet) par `agir` (agir.ts). En mode « lettre » : n'importe quelle action referme la lettre.
 * En mode « dialogue » : `dansLeDialogue` (agir.ts) ; Peter ne bouge pas, le temps du monde s'arrête.
 * En mode « pièce » : `dansLaPiece` (piece.ts) ; en mode « défaite » : `avancerLaDefaite` (combat.ts).
 */
export function avancer(etat: EtatDeLaVille, action: Action | null): Evenement[] {
  etat.pas++;
  if (etat.mode === 'dialogue') return dansLeDialogue(etat, action);
  // La défaite : l'écran « Guru Meditation » est devant (src/guru/) ; la ville attend la reprise (`reprendre`, combat.ts).
  if (etat.mode === 'defaite') return [];
  if (etat.mode === 'piece') return dansLaPiece(etat, action);
  if (etat.mode === 'lettre') {
    if (!action) return [];
    etat.mode = 'marche';
    return ['papier'];
  }
  if (etat.mode !== 'marche') return [];
  etat.temps++;
  const ev = marcher(etat, action);
  // Le temps du monde : la boule lancée, les corbeaux, le chien (combat.ts). Seulement si Peter marche encore.
  if (etat.mode === 'marche') ev.push(...avancerLeCombat(etat));
  return ev;
}

/** L'action de Peter, en mode « marche » : un déplacement, ou ce qu'en fait `agir`. */
function marcher(etat: EtatDeLaVille, action: Action | null): Evenement[] {
  // Le glissement avance à chaque pas fixe, quoi qu'on fasse.
  let glisse = false;
  if (etat.mouvement) {
    etat.mouvement.ecoule++;
    if (etat.mouvement.ecoule < DUREE_DU_PAS) glisse = true;
    else etat.mouvement = null;
  }

  // Le curseur des objets (à la manette) prend la croix pour lui ; agir, se servir et choisir ne déplacent pas.
  if (action && (etat.curseur !== null || !estDeplacement(action))) return agir(etat, action);

  // Pendant le glissement, Peter ne repart pas : un déplacement demandé attend la fin du pas.
  if (glisse) {
    if (action) etat.enAttente = action;
    return [];
  }

  const a = action ?? etat.enAttente;
  etat.enAttente = null;
  if (!a) return [];

  if (a === 'tourner-gauche' || a === 'tourner-droite') {
    etat.direction = tourner(etat.direction, a === 'tourner-droite' ? 1 : -1);
    return ['tourne'];
  }

  const pas = pasDeLAction(a, etat.direction);
  if (!pas) return [];
  const x = etat.x + pas.dx;
  const y = etat.y + pas.dy;
  if (!franchissable(etat, x, y)) return ['choc'];

  const avant = lieuEn(etat.x, etat.y);
  etat.x = x;
  etat.y = y;
  etat.mouvement = { dx: pas.dx, dy: pas.dy, ecoule: 0 };
  // Franchir la porte de la cour, c'est entrer dans la pièce : la vue fixe (piece.ts).
  if (caseEn(x, y) === 'porte') return ['pas-dans-la-neige', ...entrerDansLaPiece(etat)];
  const apres = lieuEn(x, y);
  if (apres && apres !== avant) ecrire(etat, ARRIVEES[apres]);
  return ['pas-dans-la-neige'];
}

/** Où en est le glissement, de 0 (ancienne case) à 1 (arrivé). `fraction` : la part du pas fixe entamée, pour lisser l'image. */
export function avanceeDuPas(etat: Pick<EtatDeLaVille, 'mouvement'>, fraction = 0): number {
  if (!etat.mouvement) return 1;
  return Math.min(1, (etat.mouvement.ecoule + fraction) / DUREE_DU_PAS);
}
