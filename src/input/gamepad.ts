/**
 * Manettes : Xbox, PlayStation 4 et 5, manettes MFi (iPhone, iPad, Mac), Switch Pro, et les autres.
 * On lit directement l'API Gamepad du navigateur, toutes manettes branchées confondues.
 *
 * Presque tous les navigateurs (Chrome, Edge, Safari, Firefox sous Windows et macOS) rangent les boutons
 * dans la disposition « standard » : 0 bas (A, Croix), 1 droite (B, Rond), 2 gauche (X, Carré),
 * 3 haut (Y, Triangle), 4 et 5 boutons dorsaux, 6 et 7 gâchettes, 8 Select (Vue, Partager),
 * 9 Start (Menu, Options), 12 à 15 la croix. Sinon (Firefox sous Linux, vieilles manettes),
 * on suit la disposition du pilote Linux, la plus courante.
 *
 * Sur iPhone et iPad, Safari ne montre la manette qu'après un premier appui sur un de ses boutons.
 */

import { manetteVirtuelle, uneVraieManetteSert } from './manetteAEcran';

export type PadFamily = 'xbox' | 'playstation' | 'nintendo' | 'generic';

/** L'état d'une manette, ramené à ce dont le jeu a besoin. */
export interface PadState {
  /** Stick gauche (ou croix), de −1 à 1, zone morte retirée. */
  x: number;
  y: number;
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  /** Bouton du bas (A, Croix) : tirer, valider. */
  south: boolean;
  /** Bouton de droite (B, Rond) : retour. */
  east: boolean;
  /** Boutons de gauche et du haut (X, Y, Carré, Triangle) : changer d'arme. */
  west: boolean;
  north: boolean;
  /** Boutons dorsaux : arme précédente, arme suivante. */
  l1: boolean;
  r1: boolean;
  /** Gâchette droite : tirer aussi. */
  r2: boolean;
  /** Les gâchettes, en continu, de 0 à 1 (la route : l'accélérateur et le frein). Absentes si la manette ne les donne pas. */
  gachetteDroite?: number;
  gachetteGauche?: number;
  start: boolean;
  select: boolean;
}

const DEAD = 0.25;

/** Zone morte, puis on étire le reste pour garder toute la course du stick. */
function stick(v: number): number {
  const a = Math.abs(v);
  if (a < DEAD) return 0;
  return Math.sign(v) * Math.min(1, (a - DEAD) / (1 - DEAD));
}

export function familyOf(id: string): PadFamily {
  const s = id.toLowerCase();
  // Xbox d'abord : « Xbox Wireless Controller » contient les mots d'une manette Sony.
  if (/045e|xbox|xinput|microsoft/.test(s)) return 'xbox';
  if (/054c|playstation|dualsense|dualshock|\bps[345]\b/.test(s)) return 'playstation';
  if (/057e|nintendo|switch|joy-con|pro controller/.test(s)) return 'nintendo';
  return 'generic';
}

const pressed = (b: GamepadButton | undefined, threshold = 0.5) => !!b && (b.pressed || b.value > threshold);

/** Une gâchette, de 0 à 1, une petite zone morte retirée. */
const gachette = (b: GamepadButton | undefined) => {
  if (!b) return 0;
  const v = b.value > 0 ? b.value : b.pressed ? 1 : 0;
  return v < 0.08 ? 0 : Math.min(1, (v - 0.08) / 0.92);
};

/** Lit une manette, quelle que soit sa disposition. */
export function readPad(p: Gamepad): PadState {
  const b = p.buttons;
  const ax = p.axes;
  if (p.mapping === 'standard') {
    const up = pressed(b[12]);
    const down = pressed(b[13]);
    const left = pressed(b[14]);
    const right = pressed(b[15]);
    let x = stick(ax[0] ?? 0);
    let y = stick(ax[1] ?? 0);
    if (left || right) x = (right ? 1 : 0) - (left ? 1 : 0);
    if (up || down) y = (down ? 1 : 0) - (up ? 1 : 0);
    return {
      x,
      y,
      up,
      down,
      left,
      right,
      south: pressed(b[0]),
      east: pressed(b[1]),
      west: pressed(b[2]),
      north: pressed(b[3]),
      l1: pressed(b[4]),
      r1: pressed(b[5]),
      r2: pressed(b[7], 0.3),
      gachetteDroite: gachette(b[7]),
      gachetteGauche: gachette(b[6]),
      start: pressed(b[9]),
      select: pressed(b[8]),
    };
  }
  // Disposition du pilote Linux : croix sur les axes 6 et 7 (ou 4 et 5 sur certaines manettes).
  const sony = familyOf(p.id) === 'playstation';
  const hx = ax.length > 7 ? ax[6] : ax.length > 5 ? ax[4] : 0;
  const hy = ax.length > 7 ? ax[7] : ax.length > 5 ? ax[5] : 0;
  const left = hx < -0.5;
  const right = hx > 0.5;
  const up = hy < -0.5;
  const down = hy > 0.5;
  let x = stick(ax[0] ?? 0);
  let y = stick(ax[1] ?? 0);
  if (left || right) x = right ? 1 : -1;
  if (up || down) y = down ? 1 : -1;
  return {
    x,
    y,
    up,
    down,
    left,
    right,
    south: pressed(b[0]),
    east: pressed(b[1]),
    // Sony sous Linux : 2 Triangle, 3 Carré ; Xbox : 2 X, 3 Y. Les deux changent d'arme.
    west: pressed(b[sony ? 3 : 2]),
    north: pressed(b[sony ? 2 : 3]),
    l1: pressed(b[4]),
    r1: pressed(b[5]),
    // La gâchette droite analogique sur l'axe 5, seulement quand la croix est sur 6 et 7 : sinon l'axe 5 est la croix.
    r2: sony ? pressed(b[7]) : ax.length > 7 && (ax[5] ?? -1) > 0.2,
    start: pressed(b[sony ? 9 : 7]),
    select: pressed(b[sony ? 8 : 6]),
  };
}

const EMPTY: PadState = {
  x: 0,
  y: 0,
  up: false,
  down: false,
  left: false,
  right: false,
  south: false,
  east: false,
  west: false,
  north: false,
  l1: false,
  r1: false,
  r2: false,
  start: false,
  select: false,
};

let lastFamily: PadFamily | null = null;
let lastUse = -Infinity;

function connected(): Gamepad[] {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return [];
  try {
    return [...navigator.getGamepads()].filter((p): p is Gamepad => !!p && p.connected);
  } catch {
    return [];
  }
}

/**
 * Toutes les manettes branchées, fondues en une : n’importe laquelle commande le jeu.
 * La manette à l'écran (src/input/manetteAEcran.ts), quand elle est montrée, compte comme les autres.
 */
export function pollPads(): PadState {
  const pads = connected();
  const virtuelle = manetteVirtuelle();
  if (!pads.length) return virtuelle ?? EMPTY;
  const out: PadState = { ...EMPTY };
  let reelle = false;
  for (const p of pads) {
    const s = readPad(p);
    if (Math.abs(s.x) > Math.abs(out.x)) out.x = s.x;
    if (Math.abs(s.y) > Math.abs(out.y)) out.y = s.y;
    let any = s.x !== 0 || s.y !== 0;
    for (const g of ['gachetteDroite', 'gachetteGauche'] as const) {
      const v = s[g];
      if (v === undefined) continue;
      out[g] = Math.max(out[g] ?? 0, v);
      if (v > 0) any = true;
    }
    for (const k of Object.keys(s) as (keyof PadState)[]) {
      if (k === 'x' || k === 'y' || k === 'gachetteDroite' || k === 'gachetteGauche') continue;
      if (s[k]) {
        (out[k] as boolean) = true;
        any = true;
      }
    }
    if (any) {
      lastFamily = familyOf(p.id);
      lastUse = typeof performance !== 'undefined' ? performance.now() : 0;
      reelle = true;
    }
  }
  if (reelle) uneVraieManetteSert();
  if (virtuelle) fondre(out, virtuelle);
  return out;
}

/** Ajoute une manette à une autre : le stick le plus poussé, les boutons de l'une ou de l'autre. */
function fondre(out: PadState, s: PadState): void {
  if (Math.abs(s.x) > Math.abs(out.x)) out.x = s.x;
  if (Math.abs(s.y) > Math.abs(out.y)) out.y = s.y;
  for (const k of Object.keys(s) as (keyof PadState)[]) {
    if (k === 'x' || k === 'y' || k === 'gachetteDroite' || k === 'gachetteGauche') continue;
    if (s[k]) (out[k] as boolean) = true;
  }
}

/** La famille de la dernière manette utilisée (null : aucune n'a encore servi). */
export function padFamily(): PadFamily | null {
  return lastFamily;
}

/** Une manette a-t-elle servi récemment (pour afficher ses boutons plutôt que les touches) ? */
export function padActive(): boolean {
  return lastFamily !== null && (typeof performance === 'undefined' || performance.now() - lastUse < 120000);
}

/** Le nom des boutons, selon la manette : « A » sur Xbox, « CROIX » sur PlayStation… */
export function padButton(action: 'confirm' | 'back' | 'fire' | 'weapon' | 'pause'): string {
  const f = lastFamily ?? 'xbox';
  const names: Record<PadFamily, Record<typeof action, string>> = {
    xbox: { confirm: 'A', back: 'B', fire: 'A', weapon: 'X', pause: 'MENU' },
    playstation: { confirm: 'CROIX', back: 'ROND', fire: 'CROIX', weapon: 'CARRÉ', pause: 'OPTIONS' },
    nintendo: { confirm: 'B', back: 'A', fire: 'B', weapon: 'Y', pause: '+' },
    generic: { confirm: 'A', back: 'B', fire: 'A', weapon: 'X', pause: 'START' },
  };
  return names[f][action];
}

/** Fait vibrer les manettes qui le savent (Chrome, Edge, Safari récents ; sinon rien). */
export function rumble(strong: number, weak: number, ms: number): void {
  for (const p of connected()) {
    const act = (p as Gamepad & { vibrationActuator?: { playEffect?: (t: string, o: object) => Promise<unknown> } }).vibrationActuator;
    try {
      act?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {});
    } catch {
      /* manette sans vibration */
    }
  }
}
