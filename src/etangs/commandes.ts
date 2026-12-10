/**
 * Les commandes de la glisse : ce qui est tenu (la poussée) et ce qui est appuyé (la pirouette).
 * Clavier et boutons par la liste d'actions commune (src/input/actions.ts) ; le stick en continu ; le doigt pousse
 * l'enfant vers lui, deux touches rapides font la pirouette. Sans Phaser.
 *
 * | | Pousser, virer | Tournoyer |
 * | --- | --- | --- |
 * | Clavier | les flèches (ou Z Q S D) | Espace, Entrée |
 * | Manette | le stick, ou la croix | bouton du bas |
 * | Doigt | toucher l'écran : l'enfant est poussé vers le doigt | toucher deux fois |
 */

import { type Action, actionsDeLaManette, actionsDuClavier } from '../input/actions';
import type { PadState } from '../input/gamepad';
import type { CommandeDeGlisse } from './glisse';

/** Un doigt posé, en pixels du jeu (320 × 256). */
export interface Doigt {
  x: number;
  y: number;
}

/** Ce qu'il faut retenir d'un pas à l'autre. */
export interface MemoireDeLaGlisse {
  /** Le pas en cours (compté ici). */
  pas: number;
  /** « Agir » était tenu au pas d'avant : un appui ne compte qu'une fois. */
  agirTenu: boolean;
  /** Un doigt était posé au pas d'avant. */
  doigtPose: boolean;
  /** Le pas du dernier doigt posé (pour la double touche). */
  dernierePose: number;
}

export function memoireDeGlisse(): MemoireDeLaGlisse {
  return { pas: 0, agirTenu: false, doigtPose: false, dernierePose: -1000 };
}

/** Deux touches du doigt en moins de ce nombre de pas (0,3 seconde) font une pirouette. */
export const DOUBLE_TOUCHE = 15;

/** À cette distance de l'enfant, le doigt pousse à fond ; tout près, il ne pousse plus. */
const PORTEE_DU_DOIGT = 40;
const MORT_DU_DOIGT = 4;

/** Les poussées de chaque action de déplacement. */
const POUSSEES: Partial<Record<Action, readonly [number, number]>> = {
  avancer: [0, -1],
  reculer: [0, 1],
  'tourner-gauche': [-1, 0],
  'pas-gauche': [-1, 0],
  'tourner-droite': [1, 0],
  'pas-droite': [1, 0],
};

/**
 * À appeler à chaque pas fixe, avec ce qui est tenu : les codes des touches enfoncées, la manette (ou null),
 * les doigts posés, et où est l'enfant (le doigt le pousse vers lui). Remplit et rend `sortie`.
 */
export function lireLaGlisse(
  m: MemoireDeLaGlisse,
  touches: Iterable<string>,
  manette: PadState | null,
  doigts: readonly Doigt[],
  enfant: { x: number; y: number },
  sortie: CommandeDeGlisse,
): CommandeDeGlisse {
  m.pas++;
  let x = 0;
  let y = 0;
  let agir = false;
  const tenues = actionsDuClavier(touches);
  if (manette) {
    // Le stick en continu ; la croix et le bouton du bas par la liste d'actions.
    if (manette.x !== 0 || manette.y !== 0) {
      x += manette.x;
      y += manette.y;
    } else for (const a of actionsDeLaManette(manette)) tenues.push(a);
    if (manette.south) agir = true;
  }
  let gx = 0;
  let gy = 0;
  for (const a of tenues) {
    if (a === 'agir') agir = true;
    const p = POUSSEES[a];
    if (p) {
      gx = p[0] === 0 ? gx : p[0];
      gy = p[1] === 0 ? gy : p[1];
    }
  }
  x += gx;
  y += gy;

  // Le doigt : la poussée va de l'enfant vers lui.
  const pose = doigts.length > 0;
  if (pose) {
    const d = doigts[0];
    const dx = d.x - enfant.x;
    const dy = d.y - enfant.y;
    const l = Math.hypot(dx, dy);
    if (l > MORT_DU_DOIGT) {
      const force = Math.min(1, l / PORTEE_DU_DOIGT);
      x += (dx / l) * force;
      y += (dy / l) * force;
    }
    if (!m.doigtPose) {
      if (m.pas - m.dernierePose <= DOUBLE_TOUCHE) agir = true;
      m.dernierePose = m.pas;
    }
  }
  m.doigtPose = pose;

  const l = Math.hypot(x, y);
  sortie.x = l > 1 ? x / l : x;
  sortie.y = l > 1 ? y / l : y;
  sortie.pirouette = agir && !m.agirTenu;
  m.agirTenu = agir;
  return sortie;
}
