/**
 * Les commandes du vol : clavier, manette et doigt ramenés au geste de la logique (une direction, le tir, le doigt).
 * Sans Phaser. Voir docs/evasion.md, « Les commandes ».
 *
 * | | Voler | Tirer |
 * | --- | --- | --- |
 * | Clavier | les quatre flèches (ou Z, Q, S, D, par place de touche) | Espace, Entrée, X |
 * | Manette | croix ou stick | bouton du bas, ou la gâchette droite |
 * | Doigt | la navette suit le doigt, un peu en avant de lui | elle tire toute seule |
 *
 * La manette à l'écran (la croix et le bouton dans les bandes noires) se lit comme une vraie manette.
 * Rien ne se crée ici : un pas ne jette aucune mémoire.
 */

import { H, W } from '../../config';
import type { PadState } from '../../input/gamepad';
import type { CommandesDuVol } from './vol';

/** Un doigt posé (ou la souris enfoncée), en pixels du jeu. */
export interface DoigtDuVol {
  x: number;
  y: number;
}

/** Des commandes lâchées, à remplir à chaque pas. */
export function commandesVides(): CommandesDuVol {
  return { x: 0, y: 0, tir: false, doigt: null };
}

/**
 * À appeler à chaque pas fixe : les touches tenues (leurs codes, par place de touche), la manette (ou null),
 * le doigt posé sur l'image (ou null). Remplit et rend `sortie`.
 */
export function lireLesCommandes(touches: Iterable<string>, manette: PadState | null, doigt: DoigtDuVol | null, sortie: CommandesDuVol): CommandesDuVol {
  let gauche = false;
  let droite = false;
  let haut = false;
  let bas = false;
  let tir = false;
  for (const code of touches) {
    if (code === 'ArrowLeft' || code === 'KeyA') gauche = true;
    else if (code === 'ArrowRight' || code === 'KeyD') droite = true;
    else if (code === 'ArrowUp' || code === 'KeyW') haut = true;
    else if (code === 'ArrowDown' || code === 'KeyS') bas = true;
    else if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter' || code === 'KeyX') tir = true;
  }
  let x = (droite ? 1 : 0) - (gauche ? 1 : 0);
  let y = (bas ? 1 : 0) - (haut ? 1 : 0);
  let manetteTenue = false;
  if (manette) {
    // La croix d'abord ; sinon le stick, qui dose la vitesse.
    const cx = (manette.right ? 1 : 0) - (manette.left ? 1 : 0);
    const cy = (manette.down ? 1 : 0) - (manette.up ? 1 : 0);
    const mx = cx !== 0 ? cx : manette.x;
    const my = cy !== 0 ? cy : manette.y;
    if (x === 0) x = mx;
    if (y === 0) y = my;
    if (manette.south || manette.r2) tir = true;
    manetteTenue = mx !== 0 || my !== 0 || manette.south || manette.r2;
  }
  sortie.x = Math.max(-1, Math.min(1, x));
  sortie.y = Math.max(-1, Math.min(1, y));
  sortie.tir = tir;
  // Le doigt ne compte que sur l'image, et jamais quand la manette est tenue (un pouce sur la croix n'est pas un doigt sur le ciel).
  sortie.doigt = doigt && !manetteTenue && doigt.x >= 0 && doigt.x < W && doigt.y >= 0 && doigt.y < H ? doigt : null;
  return sortie;
}
