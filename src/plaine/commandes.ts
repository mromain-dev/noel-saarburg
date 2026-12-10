/**
 * Les commandes de la plaine : clavier, manette et doigt ramenés aux quatre gestes de la logique
 * (marcher, lancer, ramasser, et viser au doigt). Sans Phaser. Voir docs/plaine.md, « Les commandes ».
 *
 * | | Marcher | Lancer | Ramasser |
 * | --- | --- | --- | --- |
 * | Clavier | flèches gauche et droite (ou Q et D) | Espace, Entrée | flèche bas (ou S) |
 * | Manette | croix ou stick | bouton du bas | bas |
 * | Doigt | toucher la moitié gauche ou droite du bas de l'écran | toucher le haut de l'écran, du côté visé | glisser vers le bas |
 *
 * Le clavier passe par la liste commune (src/input/actions.ts), lue sans créer de tableau : un pas ne jette rien.
 */

import { H, W } from '../config';
import { TOUCHES } from '../input/actions';
import type { PadState } from '../input/gamepad';
import type { CommandesDeLaPlaine } from './plaine';

/** Un doigt posé (ou la souris enfoncée), en pixels du jeu. */
export interface DoigtDeLaPlaine {
  x: number;
  y: number;
  /** Quand il s'est posé (un nombre qui change à chaque toucher) : un doigt levé et reposé dans le même pas est un nouveau toucher. */
  pose?: number;
}

/** Le haut de l'écran, où toucher lance ; dessous, on marche (et l'on glisse vers le bas pour ramasser). */
export const ZONE_DU_LANCER = Math.round(H * 0.45);

/** Glisser le doigt de ceci vers le bas : Peter se baisse et ramasse, tant que le doigt reste posé. */
export const GLISSER = 14;

/** Le seuil du stick. */
const SEUIL = 0.5;

/** Ce qu'il faut retenir d'un pas à l'autre. */
export interface MemoireDesCommandes {
  /** Un doigt était posé au pas d'avant, et où il s'est posé. */
  doigtPose: boolean;
  departX: number;
  departY: number;
  /** Ce doigt a glissé vers le bas : il ramasse jusqu'à ce qu'il se lève. */
  glisse: boolean;
  /** Ce doigt a lancé en se posant : il ne fait plus marcher. */
  aLance: boolean;
  /** Quand ce doigt s'est posé. */
  quand: number;
}

export function memoireDesCommandes(): MemoireDesCommandes {
  return { doigtPose: false, departX: 0, departY: 0, glisse: false, aLance: false, quand: -1 };
}

export function commandesVides(): CommandesDeLaPlaine {
  return { gauche: false, droite: false, lancer: false, ramasser: false, viser: 0 };
}

/**
 * À appeler à chaque pas fixe : les touches tenues (leurs codes), la manette (ou null), les doigts posés,
 * et la place de Peter à l'écran (le doigt vise de son côté). Remplit et rend `sortie`.
 */
export function lireLesCommandes(
  m: MemoireDesCommandes,
  touches: Iterable<string>,
  manette: PadState | null,
  doigts: readonly DoigtDeLaPlaine[],
  peterX: number,
  sortie: CommandesDeLaPlaine,
): CommandesDeLaPlaine {
  let gauche = false;
  let droite = false;
  let lancer = false;
  let ramasser = false;
  for (const code of touches) {
    const a = TOUCHES[code];
    if (a === 'tourner-gauche' || a === 'pas-gauche') gauche = true;
    else if (a === 'tourner-droite' || a === 'pas-droite') droite = true;
    else if (a === 'reculer') ramasser = true;
    else if (a === 'agir') lancer = true;
  }
  if (manette) {
    if (manette.left || manette.x < -SEUIL) gauche = true;
    if (manette.right || manette.x > SEUIL) droite = true;
    if (manette.down || manette.y > SEUIL) ramasser = true;
    if (manette.south || manette.r2) lancer = true;
  }

  // Le doigt.
  let viser: -1 | 0 | 1 = 0;
  if (doigts.length > 0) {
    const d = doigts[0];
    if (!m.doigtPose || (d.pose !== undefined && d.pose !== m.quand)) {
      m.doigtPose = true;
      m.quand = d.pose ?? -1;
      m.departX = d.x;
      m.departY = d.y;
      m.glisse = false;
      m.aLance = false;
      // En haut : Peter se tourne de ce côté et lance.
      if (d.y < ZONE_DU_LANCER) {
        viser = d.x < peterX ? -1 : 1;
        m.aLance = true;
      }
    }
    if (!m.aLance) {
      if (d.y - m.departY >= GLISSER) m.glisse = true;
      if (m.glisse) ramasser = true;
      else if (d.x < W / 2) gauche = true;
      else droite = true;
    }
  } else m.doigtPose = false;

  sortie.gauche = gauche;
  sortie.droite = droite;
  sortie.lancer = lancer;
  sortie.ramasser = ramasser;
  sortie.viser = viser;
  return sortie;
}
