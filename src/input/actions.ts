/**
 * Les commandes de jeu : clavier, manette et tactile ramenés à une seule liste d'actions.
 * Commun à tout le jeu, sans Phaser : l'écran donne ce qui est tenu à chaque pas fixe, la logique ne voit que des actions.
 *
 * Le clavier se lit par place de touche (`KeyboardEvent.code`), pas par lettre : Z Q S D en AZERTY
 * sont W A S D en QWERTY, et les deux claviers jouent pareil.
 */

import type { PadState } from './gamepad';

export type Action =
  | 'avancer'
  | 'reculer'
  | 'tourner-gauche'
  | 'tourner-droite'
  | 'pas-gauche'
  | 'pas-droite'
  /** Parler, prendre, ouvrir. */
  | 'agir'
  /** Se servir de l'objet en main. */
  | 'servir'
  /** Manette : passer au choix d'un objet (bouton du haut, puis la croix). */
  | 'choisir'
  | 'choix-1'
  | 'choix-2'
  | 'choix-3'
  | 'choix-4'
  | 'choix-5'
  | 'choix-6'
  | 'choix-7'
  | 'choix-8';

/** Toutes les actions, dans l'ordre où elles sortent quand plusieurs partent au même pas. */
export const ACTIONS: readonly Action[] = [
  'avancer',
  'reculer',
  'tourner-gauche',
  'tourner-droite',
  'pas-gauche',
  'pas-droite',
  'agir',
  'servir',
  'choisir',
  'choix-1',
  'choix-2',
  'choix-3',
  'choix-4',
  'choix-5',
  'choix-6',
  'choix-7',
  'choix-8',
];

/** Les actions de déplacement : elles seules se répètent quand on tient la touche. */
export const DEPLACEMENTS: ReadonlySet<Action> = new Set<Action>(['avancer', 'reculer', 'tourner-gauche', 'tourner-droite', 'pas-gauche', 'pas-droite']);

/**
 * Le clavier, par place de touche. En AZERTY : Z avance (place de W), S recule, A et E tournent (places de Q et E),
 * Q et D font un pas de côté (places de A et D).
 */
export const TOUCHES: Readonly<Record<string, Action>> = {
  ArrowUp: 'avancer',
  KeyW: 'avancer',
  ArrowDown: 'reculer',
  KeyS: 'reculer',
  ArrowLeft: 'tourner-gauche',
  KeyQ: 'tourner-gauche',
  ArrowRight: 'tourner-droite',
  KeyE: 'tourner-droite',
  KeyA: 'pas-gauche',
  KeyD: 'pas-droite',
  Space: 'agir',
  Enter: 'agir',
  NumpadEnter: 'agir',
  KeyF: 'servir',
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [[`Digit${n}`, `choix-${n}`], [`Numpad${n}`, `choix-${n}`]])),
};

/** Une touche tenue se répète tous les 10 pas fixes : 0,2 seconde. */
export const REPETITION = 10;

/** Seuil du stick : au-delà, il compte comme la croix. */
const SEUIL = 0.5;

/** Les actions que tient la manette. */
export function actionsDeLaManette(pad: PadState): Action[] {
  const tenues: Action[] = [];
  if (pad.y < -SEUIL) tenues.push('avancer');
  if (pad.y > SEUIL) tenues.push('reculer');
  if (pad.x < -SEUIL) tenues.push('tourner-gauche');
  if (pad.x > SEUIL) tenues.push('tourner-droite');
  if (pad.l1) tenues.push('pas-gauche');
  if (pad.r1) tenues.push('pas-droite');
  if (pad.south) tenues.push('agir');
  if (pad.west) tenues.push('servir');
  if (pad.north) tenues.push('choisir');
  return tenues;
}

/** Les actions que tient le clavier. */
export function actionsDuClavier(touches: Iterable<string>): Action[] {
  const tenues: Action[] = [];
  for (const code of touches) {
    const a = TOUCHES[code];
    if (a) tenues.push(a);
  }
  return tenues;
}

/** Ce qu'il faut retenir d'un pas à l'autre : depuis combien de pas chaque action est tenue. */
export interface MemoireDesActions {
  tenues: Map<Action, number>;
}

export function memoireNeuve(): MemoireDesActions {
  return { tenues: new Map() };
}

/**
 * À appeler à chaque pas fixe, avec ce qui est tenu en ce moment :
 * - `touches` : les codes des touches enfoncées ;
 * - `manette` : l'état des manettes (ou null) ;
 * - `toucher` : l'action de la zone sous le doigt ou la souris (ou null), traduite par l'écran.
 * Rend les actions qui partent à ce pas : une par appui, puis, pour un déplacement tenu, une tous les `REPETITION` pas.
 */
export function lireLesActions(memoire: MemoireDesActions, touches: Iterable<string>, manette: PadState | null, toucher: Action | null): Action[] {
  const tenues = new Set<Action>([...actionsDuClavier(touches), ...(manette ? actionsDeLaManette(manette) : []), ...(toucher ? [toucher] : [])]);
  const parties: Action[] = [];
  for (const a of ACTIONS) {
    if (!tenues.has(a)) {
      memoire.tenues.delete(a);
      continue;
    }
    const depuis = memoire.tenues.get(a);
    if (depuis === undefined) {
      memoire.tenues.set(a, 0);
      parties.push(a);
      continue;
    }
    const n = depuis + 1;
    memoire.tenues.set(a, n);
    if (DEPLACEMENTS.has(a) && n % REPETITION === 0) parties.push(a);
  }
  return parties;
}
