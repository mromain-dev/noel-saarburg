/**
 * Les commandes de conduite : ce qui est tenu, pas seulement ce qui est appuyé (la route en a besoin, la ville non).
 * Clavier, manette et doigt ramenés à un volant, un accélérateur, un frein et le bouton de la radio.
 * Sans Phaser : l'écran donne, à chaque pas fixe, les touches tenues, la manette et les doigts posés.
 *
 * - Clavier : tout ou rien, adouci par la voiture (src/route/conduite.ts). Le clavier se lit par place de touche :
 *   flèches, ou Q et D (places de A et D en QWERTY) pour tourner, Z (place de W) ou Espace pour accélérer, S pour freiner, R pour la radio.
 * - Manette : le stick ou la croix, en continu ; le bouton du bas ou la gâchette droite pour accélérer ;
 *   le bouton de gauche ou la gâchette gauche pour freiner ; le bouton du haut pour la radio.
 * - Doigt : la moitié gauche ou droite de l'écran pour tourner ; l'accélérateur est à fond tant qu'on joue au doigt ;
 *   deux doigts freinent ; le poste, en haut de l'écran, change de station.
 */

import { W } from '../config';
import type { PadState } from './gamepad';

export interface Conduite {
  /** De −1 (à gauche) à 1 (à droite). */
  volant: number;
  /** De 0 à 1. */
  gaz: number;
  /** De 0 à 1. */
  frein: number;
  /** Un appui sur le bouton de la radio, ce pas-ci. */
  radio: boolean;
}

/** Un doigt posé, en pixels du jeu (`W` × `H`). */
export interface Doigt {
  x: number;
  y: number;
}

/** Ce qu'il faut retenir d'un pas à l'autre. */
export interface MemoireDeLaConduite {
  /** La radio était tenue au pas d'avant : un appui ne compte qu'une fois. */
  radioTenue: boolean;
  /** On joue au doigt : l'accélérateur est à fond. Le clavier ou la manette le retirent. */
  auDoigt: boolean;
}

export function memoireDeConduite(): MemoireDeLaConduite {
  return { radioTenue: false, auDoigt: false };
}

/** La conduite immobile. */
export const AU_REPOS: Readonly<Conduite> = { volant: 0, gaz: 0, frein: 0, radio: false };

/** La hauteur du poste, en haut de l'écran : un doigt posé là change de station. */
export const HAUT_DU_POSTE = 24;

/** La largeur de l'écran, pour couper en deux moitiés. */
const LARGEUR = W;

const GAUCHE = new Set(['ArrowLeft', 'KeyA']);
const DROITE = new Set(['ArrowRight', 'KeyD']);
const GAZ = new Set(['ArrowUp', 'KeyW', 'Space']);
const FREIN = new Set(['ArrowDown', 'KeyS']);
const RADIO = new Set(['KeyR']);

const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/**
 * À appeler à chaque pas fixe, avec ce qui est tenu en ce moment : les codes des touches enfoncées,
 * la manette (ou null), les doigts posés sur l'écran.
 */
export function lireLaConduite(memoire: MemoireDeLaConduite, touches: Iterable<string>, manette: PadState | null, doigts: readonly Doigt[]): Conduite {
  let gauche = false;
  let droite = false;
  let gaz = 0;
  let frein = 0;
  let radio = false;
  let clavierOuManette = false;
  for (const t of touches) {
    if (GAUCHE.has(t)) gauche = true;
    else if (DROITE.has(t)) droite = true;
    else if (GAZ.has(t)) gaz = 1;
    else if (FREIN.has(t)) frein = 1;
    else if (RADIO.has(t)) radio = true;
    else continue;
    clavierOuManette = true;
  }
  let volant = (droite ? 1 : 0) - (gauche ? 1 : 0);

  if (manette) {
    if (manette.x !== 0) volant = Math.abs(manette.x) > Math.abs(volant) ? manette.x : volant;
    const g = Math.max(manette.south ? 1 : 0, manette.gachetteDroite ?? (manette.r2 ? 1 : 0));
    const f = Math.max(manette.west ? 1 : 0, manette.gachetteGauche ?? 0);
    gaz = Math.max(gaz, g);
    frein = Math.max(frein, f);
    if (manette.north) radio = true;
    if (manette.x !== 0 || g > 0 || f > 0 || manette.north) clavierOuManette = true;
  }

  if (clavierOuManette) memoire.auDoigt = false;
  if (doigts.length) {
    memoire.auDoigt = true;
    const surLaRoute = doigts.filter((d) => d.y >= HAUT_DU_POSTE);
    if (surLaRoute.length < doigts.length) radio = true;
    let v = 0;
    for (const d of surLaRoute) v += d.x < LARGEUR / 2 ? -1 : 1;
    if (surLaRoute.length >= 2) frein = 1;
    if (v !== 0) volant = borne(v, -1, 1);
  }
  if (memoire.auDoigt && frein === 0) gaz = 1;
  if (frein > 0 && memoire.auDoigt) gaz = 0;

  const appui = radio && !memoire.radioTenue;
  memoire.radioTenue = radio;
  return { volant: borne(volant, -1, 1), gaz: borne(gaz, 0, 1), frein: borne(frein, 0, 1), radio: appui };
}
