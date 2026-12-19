/**
 * Les commandes du vol : clavier, manette et doigt ramenés au geste de la logique (`CommandesDuVol`). Sans Phaser.
 * Voir docs/evasion.md, partie B, « Les commandes ».
 *
 * | | Voler | Tirer |
 * | --- | --- | --- |
 * | Clavier | les quatre flèches (ou Z, Q, S, D) | Espace, Entrée |
 * | Manette | croix ou stick | bouton du bas, gâchette droite |
 * | Doigt | la navette suit le doigt, un peu en avant de lui | elle tire toute seule |
 *
 * Au doigt, la manette à l'écran (sa croix à huit directions et son bouton TIRER) se lit comme une vraie manette.
 * Le clavier passe par la liste commune (src/input/actions.ts), lue sans créer de tableau : un pas ne jette rien.
 */

import { TOUCHES } from '../../input/actions';
import type { PadState } from '../../input/gamepad';
import type { CommandesDuVol } from './vol';

/** Un doigt posé (ou la souris enfoncée), en pixels du jeu. */
export interface DoigtDuVol {
  x: number;
  y: number;
}

/** Des commandes neuves, et la place du doigt, gardée d'un pas à l'autre : rien ne se crée pendant le vol. */
export function commandesVides(): CommandesDuVol & { place: DoigtDuVol } {
  return { x: 0, y: 0, tir: false, doigt: null, place: { x: 0, y: 0 } };
}

/**
 * À appeler à chaque pas fixe : les touches tenues (leurs codes), la manette (ou null), les doigts posés.
 * Remplit et rend `sortie`.
 */
export function lireLesCommandes(
  touches: Iterable<string>,
  manette: PadState | null,
  doigts: readonly DoigtDuVol[],
  sortie: CommandesDuVol & { place: DoigtDuVol },
): CommandesDuVol {
  let x = 0;
  let y = 0;
  let tir = false;
  for (const code of touches) {
    const a = TOUCHES[code];
    if (a === 'avancer') y = -1;
    else if (a === 'reculer') y = 1;
    else if (a === 'tourner-gauche' || a === 'pas-gauche') x = -1;
    else if (a === 'tourner-droite' || a === 'pas-droite') x = 1;
    else if (a === 'agir') tir = true;
  }
  if (manette) {
    // Le stick en continu ; la croix, franche.
    if (x === 0 && manette.x !== 0) x = manette.x;
    if (y === 0 && manette.y !== 0) y = manette.y;
    if (manette.left) x = -1;
    if (manette.right) x = 1;
    if (manette.up) y = -1;
    if (manette.down) y = 1;
    if (manette.south || manette.r2) tir = true;
  }
  sortie.x = x;
  sortie.y = y;
  sortie.tir = tir;
  if (doigts.length > 0) {
    sortie.place.x = doigts[0].x;
    sortie.place.y = doigts[0].y;
    sortie.doigt = sortie.place;
  } else sortie.doigt = null;
  return sortie;
}
