/**
 * La manette à l'écran : une croix et des boutons dessinés à côté de l'image, dans les bandes noires,
 * pour jouer au doigt sans clavier ni manette. Ce fichier n'a ni Phaser ni page (testé) : ce que chaque épreuve
 * montre, où se posent les commandes, ce que lit la croix, et l'état de cette manette, que `pollPads()` fond
 * avec les vraies (src/input/gamepad.ts). Ainsi chaque écran la lit comme une manette, sans rien changer à sa logique.
 * Le dessin et les doigts : src/input/manetteAEcranPage.ts.
 *
 * Elle se montre au doigt et se cache dès qu'on touche au clavier ou à une vraie manette.
 */

import { H, W } from '../config';
import { BANDE_MIN, type PlaceDeLaManette } from '../core/cadre';
import type { PadState } from './gamepad';

/**
 * La croix : quatre directions, une seule à la fois (la ville, case par case) ; huit, en continu comme un stick
 * (les étangs) ; ou seulement gauche et droite, en continu (la route, la plaine).
 */
export type GenreDeCroix = 'quatre' | 'huit' | 'horizontale';

/** Le bouton de la manette que chaque bouton à l'écran tient (« down » : le bas de la croix). */
export type ToucheAEcran = 'south' | 'west' | 'north' | 'east' | 'down';

export interface BoutonAEcran {
  touche: ToucheAEcran;
  /** Ce que fait le bouton, en lettres du jeu, 8 au plus. */
  texte: string;
}

export interface Rect {
  x: number;
  y: number;
  l: number;
  h: number;
}

export interface Disposition {
  croix: GenreDeCroix;
  /** Le premier est le bouton principal : le plus près du pouce. */
  boutons: readonly BoutonAEcran[];
  /** Zone à ne pas couvrir quand la manette est posée par-dessus le jeu, en pixels du jeu (W × H). */
  zoneLibre?: Rect;
}

/** Ce que chaque épreuve montre. Les boutons tiennent ce que la vraie manette tient déjà (voir le document de chaque épreuve). */
export const DISPOSITIONS = {
  ville: {
    croix: 'quatre',
    boutons: [
      { touche: 'south', texte: 'AGIR' },
      { touche: 'west', texte: 'SERVIR' },
      { touche: 'north', texte: 'OBJET' },
    ],
  },
  route: {
    croix: 'horizontale',
    boutons: [
      { touche: 'south', texte: 'GAZ' },
      { touche: 'west', texte: 'FREIN' },
      { touche: 'north', texte: 'RADIO' },
    ],
    // La voiture et le milieu de la route.
    zoneLibre: { x: Math.round(W * 0.28), y: 120, l: Math.round(W * 0.44), h: 112 },
  },
  etangs: {
    croix: 'huit',
    boutons: [{ touche: 'south', texte: 'TOURNE' }],
    // Le milieu de la glace.
    zoneLibre: { x: Math.round(W * 0.28), y: 76, l: Math.round(W * 0.44), h: 120 },
  },
  plaine: {
    croix: 'horizontale',
    boutons: [
      { touche: 'south', texte: 'LANCER' },
      { touche: 'down', texte: 'RAMASSER' },
    ],
    // Peter et le dinosaure.
    zoneLibre: { x: Math.round(W * 0.28), y: 112, l: Math.round(W * 0.44), h: 108 },
  },
} as const satisfies Record<string, Disposition>;

// ——— La taille des commandes, en pixels du dessin (agrandis ensuite, nets) ———

/** La croix : un rond de 48 pixels ; la croix horizontale : deux flèches côte à côte. */
export function tailleDeLaCroix(genre: GenreDeCroix): { l: number; h: number } {
  return genre === 'horizontale' ? { l: 64, h: 30 } : { l: 48, h: 48 };
}
/** Un bouton : un socle carré de 30 pixels, et ce qu'il fait écrit dessous. */
export const BOUTON = { l: 50, h: 42, socle: 30 } as const;

/**
 * La teinte du verre de chaque bouton, dans l'ordre de la disposition : le principal en rubis, puis le saphir, le sapin,
 * le givre (assets/manette/bouton-*.png, faits par `npm run manette`).
 */
export const TEINTES_DES_BOUTONS = ['rubis', 'saphir', 'sapin', 'givre'] as const;

/** L'agrandissement des commandes, en pixels CSS par pixel du dessin : jamais énorme. */
const ECHELLE_MAX = 3;
/** La croix, plus grande que les boutons : le pouce la cherche sans regarder (demandé par Mathieu, 12 décembre 2026). */
const ECHELLE_MAX_CROIX = 4.5;
/** Le bord laissé autour des commandes, et entre elles, en pixels CSS. */
const MARGE = 8;

export interface Places {
  /** Façon retenue pour poser les commandes. */
  place: PlaceDeLaManette;
  /** Pixels CSS par pixel du dessin. */
  echelle: number;
  /** Celui de la croix, plus grand. */
  echelleCroix: number;
  croix: Rect;
  /** Où le pouce prend la croix : plus large qu'elle, pour un pouce qui tombe à côté. */
  zoneCroix: Rect;
  /** Dans l'ordre de la disposition. */
  boutons: Rect[];
}

const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Une échelle qui tombe sur des pixels réels entiers (des commandes nettes), au plus `s`. */
function surDesPixelsEntiers(s: number, dpr: number): number {
  // Pas de remontée à 1 : une échelle trop petite reste trop petite, et l'appelant renonce (sinon la manette déborderait).
  return Math.floor(s * dpr + 1e-6) / dpr;
}

/** Convertit la zone libre (en pixels du jeu) en pixels CSS dans la fenêtre. */
export function zoneLibreAEcran(jeu: Rect, d: Disposition): Rect | null {
  if (!d.zoneLibre) return null;
  const kx = jeu.l / W;
  const ky = jeu.h / H;
  return {
    x: jeu.x + d.zoneLibre.x * kx,
    y: jeu.y + d.zoneLibre.y * ky,
    l: d.zoneLibre.l * kx,
    h: d.zoneLibre.h * ky,
  };
}

/**
 * Où se posent les commandes, en pixels CSS, dans une fenêtre de `vw` × `vh` où l'image du jeu occupe `jeu`.
 * - « bandes » : bandes noires >= BANDE_MIN de chaque côté ; rien ne touche l'image.
 * - « par-dessus » : écran couché sans bandes assez larges ; la croix en bas à gauche, les boutons en bas à droite, hors de `zoneLibre`.
 * - « dessous » : écran tenu debout ; sous l'image, rien ne touche l'image.
 * null : pas la place.
 */
export function placerLesCommandes(vw: number, vh: number, dpr: number, jeu: Rect, d: Disposition): Places | null {
  const c = tailleDeLaCroix(d.croix);
  const n = d.boutons.length;
  const gauche = jeu.x;
  const droite = vw - (jeu.x + jeu.l);
  const dessous = vh - (jeu.y + jeu.h);
  const bande = Math.min(gauche, droite);

  if (bande >= BANDE_MIN) {
    // Bandes : chaque commande tient dans sa bande, et la colonne des boutons dans la hauteur.
    const mh = bande < 120 ? 4 : MARGE;
    let s = Math.min((bande - 2 * mh) / Math.max(c.l, BOUTON.l), (vh - 2 * MARGE - (n - 1) * MARGE) / (n * BOUTON.h), (vh - 2 * MARGE) / c.h);
    s = surDesPixelsEntiers(Math.min(s, ECHELLE_MAX), dpr);
    if (s >= 1) {
      const sc = Math.max(s, surDesPixelsEntiers(Math.min(ECHELLE_MAX_CROIX, (bande - 2 * mh) / c.l, (vh - 2 * MARGE) / c.h), dpr));
      const cl = c.l * sc;
      const ch = c.h * sc;
      const bl = BOUTON.l * s;
      const bh = BOUTON.h * s;
      const croix = { x: (gauche - cl) / 2, y: borne(vh * 0.62 - ch / 2, MARGE, vh - MARGE - ch), l: cl, h: ch };
      // Toute la bande de gauche, à hauteur de la croix et un peu au-delà.
      const zy = Math.max(0, croix.y - ch * 0.35);
      const zoneCroix = { x: 0, y: zy, l: gauche, h: Math.min(vh, croix.y + ch * 1.35) - zy };
      const total = n * bh + (n - 1) * MARGE;
      const haut = borne(vh * 0.62 - total / 2, MARGE, vh - MARGE - total);
      const bx = jeu.x + jeu.l + (droite - bl) / 2;
      const boutons = d.boutons.map((_, i) => ({ x: bx, y: haut + total - bh - i * (bh + MARGE), l: bl, h: bh }));
      return { place: 'bandes', echelle: s, echelleCroix: sc, croix, zoneCroix, boutons };
    }
  }

  if (vw > vh) {
    // Par-dessus : croix en bas à gauche, boutons en bas à droite, en évitant la zone libre au milieu.
    const libre = zoneLibreAEcran(jeu, d);
    const dispoGauche = libre ? Math.max(0, libre.x - 3 * MARGE) : vw * 0.32 - 3 * MARGE;
    const dispoDroite = libre ? Math.max(0, vw - (libre.x + libre.l) - 3 * MARGE) : vw * 0.32 - 3 * MARGE;
    const dispo = Math.min(dispoGauche, dispoDroite);
    let s = Math.min(dispo / Math.max(c.l, BOUTON.l), (vh - 2 * MARGE - (n - 1) * MARGE) / (n * BOUTON.h), (vh - 2 * MARGE) / c.h);
    s = surDesPixelsEntiers(Math.min(s, ECHELLE_MAX), dpr);
    if (s < 1) return null;
    const sc = Math.max(s, surDesPixelsEntiers(Math.min(ECHELLE_MAX_CROIX, dispo / c.l, (vh - 2 * MARGE) / c.h), dpr));
    const cl = c.l * sc;
    const ch = c.h * sc;
    const bl = BOUTON.l * s;
    const bh = BOUTON.h * s;
    const croix = { x: MARGE * 2, y: vh - MARGE * 2 - ch, l: cl, h: ch };
    // Zone tactile plus large autour de la croix, sans empiéter sur la zone libre ni sur les boutons.
    const bordMaxX = libre ? libre.x : vw / 2;
    const zTop = Math.max(0, croix.y - ch * 0.45);
    const zoneCroix = { x: 0, y: zTop, l: Math.min(bordMaxX, croix.x + cl + MARGE * 2), h: vh - zTop };
    const total = n * bh + (n - 1) * MARGE;
    const bas = vh - MARGE * 2;
    const bx = vw - MARGE * 2 - bl;
    const boutons = d.boutons.map((_, i) => ({ x: bx, y: bas - bh - i * (bh + MARGE), l: bl, h: Math.min(bh, total) }));
    return { place: 'par-dessus', echelle: s, echelleCroix: sc, croix, zoneCroix, boutons };
  }

  if (dessous >= 60) {
    // Debout : la croix à gauche ; les boutons à droite, sur deux colonnes au plus, le principal en bas, au bord.
    const colonnes = Math.min(2, n);
    const rangees = Math.ceil(n / colonnes);
    let s = Math.min(
      (dessous - 2 * MARGE) / c.h,
      (dessous - (rangees + 1) * MARGE) / (rangees * BOUTON.h),
      (vw - (colonnes + 4) * MARGE) / (c.l + colonnes * BOUTON.l),
    );
    s = surDesPixelsEntiers(Math.min(s, ECHELLE_MAX), dpr);
    if (s < 1) return null;
    const bl = BOUTON.l * s;
    const bh = BOUTON.h * s;
    // La croix prend ce que les boutons laissent en largeur.
    const reste = vw - (colonnes + 4) * MARGE - colonnes * bl - (colonnes === 2 && n > 2 ? (bl + MARGE) / 2 : 0);
    const sc = Math.max(s, surDesPixelsEntiers(Math.min(ECHELLE_MAX_CROIX, (dessous - 2 * MARGE) / c.h, reste / c.l), dpr));
    const cl = c.l * sc;
    const ch = c.h * sc;
    const milieu = jeu.y + jeu.h + dessous / 2;
    const croix = { x: MARGE * 2, y: milieu - ch / 2, l: cl, h: ch };
    // Toute la bande du bas, de gauche jusqu'au milieu de ce qui reste entre la croix et les boutons.
    const zy = jeu.y + jeu.h;
    const total = rangees * bh + (rangees - 1) * MARGE;
    const bas = milieu + total / 2;
    // Rangée par rangée, de bas en haut et de droite à gauche ; la rangée du haut, décalée d'une demi-colonne, en quinconce.
    const boutons = d.boutons.map((_, i) => {
      const rangee = Math.floor(i / colonnes);
      const col = i % colonnes;
      const decale = rangee % 2 === 1 && colonnes === 2 ? (bl + MARGE) / 2 : 0;
      return { x: vw - MARGE * 2 - bl - col * (bl + MARGE) - decale, y: bas - bh - rangee * (bh + MARGE), l: bl, h: bh };
    });
    const bord = Math.min(...boutons.map((b) => b.x));
    const zoneCroix = { x: 0, y: zy, l: (croix.x + cl + bord) / 2, h: vh - zy };
    return { place: 'dessous', echelle: s, echelleCroix: sc, croix, zoneCroix, boutons };
  }
  return null;
}

// ——— Ce que lit la croix ———

/** Au centre de la croix, rien ne bouge. */
const MORT = 0.25;

/**
 * La croix sous le pouce. `nx` et `ny` : où est le pouce, par rapport au centre de la croix, rapporté à son rayon
 * (−1 à 1, au-delà pour un pouce qui a glissé hors de la croix). Écrit le stick dans `sortie`, de −1 à 1.
 */
export function lireLaCroix(genre: GenreDeCroix, nx: number, ny: number, sortie: { x: number; y: number }): void {
  if (genre === 'horizontale') {
    // En continu : à fond dès les trois quarts de la flèche.
    const a = Math.abs(nx);
    sortie.x = a <= 0.15 ? 0 : Math.sign(nx) * Math.min(1, (a - 0.15) / 0.55);
    sortie.y = 0;
    return;
  }
  const l = Math.hypot(nx, ny);
  if (l <= MORT) {
    sortie.x = 0;
    sortie.y = 0;
    return;
  }
  if (genre === 'quatre') {
    // Une seule direction : la plus marquée.
    if (Math.abs(nx) >= Math.abs(ny)) {
      sortie.x = Math.sign(nx);
      sortie.y = 0;
    } else {
      sortie.x = 0;
      sortie.y = Math.sign(ny);
    }
    return;
  }
  const force = Math.min(1, (l - MORT) / (0.85 - MORT));
  sortie.x = (nx / l) * force;
  sortie.y = (ny / l) * force;
}

// ——— L'état de la manette à l'écran, lu par pollPads() ———

const virtuelle: PadState = {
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
const stick = { x: 0, y: 0 };
const tenus: Record<ToucheAEcran, boolean> = { south: false, west: false, north: false, east: false, down: false };
let montree = false;

function composer(): void {
  virtuelle.x = stick.x;
  virtuelle.y = stick.y;
  virtuelle.left = stick.x < -0.5;
  virtuelle.right = stick.x > 0.5;
  virtuelle.up = stick.y < -0.5;
  virtuelle.down = stick.y > 0.5 || tenus.down;
  virtuelle.south = tenus.south;
  virtuelle.west = tenus.west;
  virtuelle.north = tenus.north;
  virtuelle.east = tenus.east;
}

/** Le pouce sur la croix (voir `lireLaCroix`) ; `null` : il s'est levé. */
export function poserLeStick(genre: GenreDeCroix, nx: number | null, ny = 0): void {
  if (nx === null) {
    stick.x = 0;
    stick.y = 0;
  } else lireLaCroix(genre, nx, ny, stick);
  composer();
}

/** Un bouton à l'écran, tenu ou lâché. */
export function tenirLeBouton(touche: ToucheAEcran, tenu: boolean): void {
  tenus[touche] = tenu;
  composer();
}

/** Tout lâcher : quand la manette se cache, change d'écran, ou que la page perd la main. */
export function toutLacher(): void {
  stick.x = 0;
  stick.y = 0;
  for (const t of Object.keys(tenus) as ToucheAEcran[]) tenus[t] = false;
  composer();
}

/** La manette à l'écran se montre ou se cache (tenue par src/input/manetteAEcranPage.ts). */
export function montrerLaManette(oui: boolean): void {
  if (montree === oui) return;
  montree = oui;
  toutLacher();
}

/** La manette à l'écran, si elle est montrée ; sinon null. Le même objet d'un pas à l'autre : la lire ne crée rien. */
export function manetteVirtuelle(): PadState | null {
  return montree ? virtuelle : null;
}

let quandUneVraieManetteSert: (() => void) | null = null;

/** Ce qu'il faut faire quand une vraie manette sert : la manette à l'écran se cache. */
export function surUneVraieManette(f: (() => void) | null): void {
  quandUneVraieManetteSert = f;
}

/** Appelé par pollPads() quand une vraie manette sert. */
export function uneVraieManetteSert(): void {
  quandUneVraieManetteSert?.();
}
