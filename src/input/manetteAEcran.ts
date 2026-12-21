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
import { BANDE_MIN, type PlaceDeLaManette, RESERVE_BAS } from '../core/cadre';
import type { PadState } from './gamepad';

/**
 * La croix : quatre directions, une seule à la fois (la ville, case par case) ; huit, en continu comme un stick
 * (les étangs) ; ou seulement gauche et droite, en continu (la route, la plaine).
 */
export type GenreDeCroix = 'quatre' | 'huit' | 'horizontale';

/** Le bouton de la manette que chaque bouton à l'écran tient (« down » : le bas de la croix ; « start » : le bouton pause). */
export type ToucheAEcran = 'south' | 'west' | 'north' | 'east' | 'down' | 'start';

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
  /** false : pas de manette par-dessus le jeu (la ville : son cadre de bois a déjà ses flèches et ses boutons). */
  parDessus?: boolean;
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
    // Par-dessus le jeu, le cadre de bois de la ville sert de manette (src/ville/interface.ts).
    parDessus: false,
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
  evasion: {
    croix: 'huit',
    boutons: [{ touche: 'south', texte: 'TIRER' }],
    // Le milieu du ciel, où l'on vole le plus.
    zoneLibre: { x: Math.round(W * 0.28), y: 64, l: Math.round(W * 0.44), h: 128 },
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
  /** Le flocon qu'on tient une seconde pour régler la manette : dans un coin, hors des commandes. */
  poignee: Rect;
  /** Le bouton pause, deux barres de givre : à côté du flocon, sinon dans un autre coin. Il tient le bouton Start. */
  pause: Rect;
  /** La taille retenue du réglage du joueur (1 : celle de départ) ; plus petite que demandée si la fenêtre manque de place. */
  taille?: number;
}

/** Le flocon du réglage, en pixels du dessin. */
export const POIGNEE = 12;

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
      return { place: 'bandes', echelle: s, echelleCroix: sc, croix, zoneCroix, boutons, ...placerLeSysteme(vw, vh, s, [croix, zoneCroix, ...boutons]) };
    }
  }

  if (vw > vh && dessous < RESERVE_BAS - 1) {
    if (d.parDessus === false) return null;
    // Par-dessus : croix en bas à gauche, boutons en bas à droite, en évitant la zone libre au milieu.
    // Trois boutons ou plus : sur deux colonnes, en quinconce, pour rester bas (le haut de l'image a ses compteurs).
    const libre = zoneLibreAEcran(jeu, d);
    const dispoGauche = libre ? Math.max(0, libre.x - 3 * MARGE) : vw * 0.32 - 3 * MARGE;
    const dispoDroite = libre ? Math.max(0, vw - (libre.x + libre.l) - 3 * MARGE) : vw * 0.32 - 3 * MARGE;
    // Les boutons ne montent pas sur le haut de l'image, où sont les compteurs (le temps, la vitesse, la vie).
    const plafond = jeu.y + jeu.h * 0.13;
    const echelleDe = (colonnes: number) => {
      const rangees = Math.ceil(n / colonnes);
      const enLargeur = colonnes * BOUTON.l + (colonnes === 2 && rangees > 1 ? BOUTON.l / 2 : 0);
      return surDesPixelsEntiers(
        Math.min(
          ECHELLE_MAX,
          dispoGauche / c.l,
          (dispoDroite - (colonnes - 1) * MARGE) / enLargeur,
          (vh - 2 * MARGE - plafond - (rangees - 1) * MARGE) / (rangees * BOUTON.h),
          (vh - 4 * MARGE) / c.h,
        ),
        dpr,
      );
    };
    // Une colonne, ou deux en quinconce si les boutons y sont au moins aussi gros.
    const colonnes = n > 2 && echelleDe(2) >= echelleDe(1) ? 2 : 1;
    const s = echelleDe(colonnes);
    if (s < 1) return null;
    const sc = Math.max(s, surDesPixelsEntiers(Math.min(ECHELLE_MAX_CROIX, dispoGauche / c.l, (vh - 4 * MARGE) / c.h), dpr));
    const cl = c.l * sc;
    const ch = c.h * sc;
    const bl = BOUTON.l * s;
    const bh = BOUTON.h * s;
    const croix = { x: MARGE * 2, y: vh - MARGE * 2 - ch, l: cl, h: ch };
    // Zone tactile plus large autour de la croix, sans empiéter sur la zone libre ni sur les boutons.
    const bordMaxX = libre ? libre.x : vw / 2;
    const zTop = Math.max(0, croix.y - ch * 0.45);
    const zoneCroix = { x: 0, y: zTop, l: Math.min(bordMaxX, croix.x + cl + MARGE * 2), h: vh - zTop };
    const bas = vh - MARGE * 2;
    // Rangée par rangée, de bas en haut et de droite à gauche ; la rangée du haut décalée d'une demi-colonne.
    const boutons = d.boutons.map((_, i) => {
      const rangee = Math.floor(i / colonnes);
      const col = i % colonnes;
      const decale = rangee % 2 === 1 && colonnes === 2 ? (bl + MARGE) / 2 : 0;
      return { x: vw - MARGE * 2 - bl - col * (bl + MARGE) - decale, y: bas - bh - rangee * (bh + MARGE), l: bl, h: bh };
    });
    return { place: 'par-dessus', echelle: s, echelleCroix: sc, croix, zoneCroix, boutons, ...placerLeSysteme(vw, vh, s, [croix, zoneCroix, ...boutons], zoneCroix) };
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
    return { place: 'dessous', echelle: s, echelleCroix: sc, croix, zoneCroix, boutons, ...placerLeSysteme(vw, vh, s, [croix, zoneCroix, ...boutons]) };
  }
  return null;
}

/** Le flocon du réglage : au-dessus de la croix si on le demande, sinon dans le premier coin de la fenêtre libre de toute commande. */
function placerLaPoignee(vw: number, vh: number, echelle: number, occupes: readonly Rect[], auDessusDe?: Rect): Rect {
  const c = Math.max(POIGNEE * echelle, 30);
  const coins: Rect[] = [
    // Par-dessus le jeu : juste au-dessus de la croix, loin des compteurs du haut de l'image.
    ...(auDessusDe && auDessusDe.y - MARGE - c >= 0 ? [{ x: MARGE, y: auDessusDe.y - MARGE - c, l: c, h: c }] : []),
    { x: MARGE, y: MARGE, l: c, h: c },
    { x: vw - MARGE - c, y: MARGE, l: c, h: c },
    { x: MARGE, y: vh - MARGE - c, l: c, h: c },
    { x: vw - MARGE - c, y: vh - MARGE - c, l: c, h: c },
  ];
  return coins.find((k) => !occupes.some((o) => seCroisent(k, o))) ?? coins[0];
}

/** Le flocon du réglage et le bouton pause : le flocon d'abord, puis la pause juste à sa droite, ou sous lui, sinon dans un coin libre. */
function placerLeSysteme(vw: number, vh: number, echelle: number, occupes: readonly Rect[], auDessusDe?: Rect): { poignee: Rect; pause: Rect } {
  const poignee = placerLaPoignee(vw, vh, echelle, occupes, auDessusDe);
  const c = poignee.l;
  const pris = [...occupes, poignee];
  const places: Rect[] = [
    { x: poignee.x + c + MARGE, y: poignee.y, l: c, h: c },
    { x: poignee.x - c - MARGE, y: poignee.y, l: c, h: c },
    { x: poignee.x, y: poignee.y + c + MARGE, l: c, h: c },
    { x: poignee.x, y: poignee.y - c - MARGE, l: c, h: c },
    { x: vw - MARGE - c, y: MARGE, l: c, h: c },
    { x: MARGE, y: MARGE, l: c, h: c },
    { x: vw - MARGE - c, y: vh - MARGE - c, l: c, h: c },
    { x: MARGE, y: vh - MARGE - c, l: c, h: c },
  ];
  const dedans = (k: Rect) => k.x >= 0 && k.y >= 0 && k.x + k.l <= vw && k.y + k.h <= vh;
  const pause = places.find((k) => dedans(k) && !pris.some((o) => seCroisent(k, o))) ?? places.find(dedans) ?? places[0];
  return { poignee, pause };
}

const seCroisent = (a: Rect, b: Rect) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;

// ——— Le réglage du joueur : la manette déplacée et agrandie au doigt ———

/** La taille que le joueur peut donner aux commandes, par rapport à celle de départ. */
export const TAILLE_MIN = 0.75;
export const TAILLE_MAX = 1.5;

/**
 * Le réglage d'une manette : sa taille (une pour toutes les commandes), et le centre de chaque commande
 * (la croix, puis les boutons dans l'ordre), en fractions de la fenêtre : il se relit sur une autre fenêtre.
 */
export interface Reglage {
  taille: number;
  centres: { x: number; y: number }[];
}

/** Les réglages gardés : par épreuve, puis par façon de tenir l'écran. */
export type Reglages = Record<string, Partial<Record<PlaceDeLaManette, Reglage>>>;

/** La clé des réglages dans la mémoire du navigateur. */
export const CLE_DES_REGLAGES = 'this-old-dream-manette';

/** Le réglage qui décrit des commandes posées telles quelles. */
export function reglageDe(p: Places, vw: number, vh: number, taille = 1): Reglage {
  return { taille, centres: [p.croix, ...p.boutons].map((r) => ({ x: (r.x + r.l / 2) / vw, y: (r.y + r.h / 2) / vh })) };
}

/** Un réglage relu de la mémoire, s'il a la bonne forme pour `n` commandes ; sinon null (une mémoire abîmée est ignorée). */
export function reglageValable(brut: unknown, n: number): Reglage | null {
  if (!brut || typeof brut !== 'object') return null;
  const r = brut as { taille?: unknown; centres?: unknown };
  if (typeof r.taille !== 'number' || !Number.isFinite(r.taille)) return null;
  if (!Array.isArray(r.centres) || r.centres.length !== n) return null;
  const centres: { x: number; y: number }[] = [];
  for (const c of r.centres as unknown[]) {
    if (!c || typeof c !== 'object') return null;
    const { x, y } = c as { x?: unknown; y?: unknown };
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    centres.push({ x: borne(x, 0, 1), y: borne(y, 0, 1) });
  }
  return { taille: borne(r.taille, TAILLE_MIN, TAILLE_MAX), centres };
}

/** Les réglages relus du texte gardé ; ce qui est abîmé est oublié, le reste est gardé. */
export function relireLesReglages(texte: string | null): Reglages {
  if (!texte) return {};
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    return {};
  }
  if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return {};
  const sortie: Reglages = {};
  for (const [epreuve, parPlace] of Object.entries(brut as Record<string, unknown>)) {
    if (!parPlace || typeof parPlace !== 'object') continue;
    for (const place of ['bandes', 'par-dessus', 'dessous'] as const) {
      const r = (parPlace as Record<string, unknown>)[place];
      // Le nombre de commandes se vérifie à la lecture (`reglageValable`) ; ici, seulement la forme.
      const n = r && typeof r === 'object' && Array.isArray((r as { centres?: unknown }).centres) ? (r as { centres: unknown[] }).centres.length : -1;
      const bon = reglageValable(r, n);
      if (bon) (sortie[epreuve] ??= {})[place] = bon;
    }
  }
  return sortie;
}

/** Un rectangle de `l` × `h` centré sur (cx, cy). */
function recentrer(cx: number, cy: number, l: number, h: number): Rect {
  return { x: cx - l / 2, y: cy - h / 2, l, h };
}

/** Ramène un rectangle dans la fenêtre. */
function dansLaFenetre(r: Rect, vw: number, vh: number): Rect {
  return { ...r, x: borne(r.x, 0, vw - r.l), y: borne(r.y, 0, vh - r.h) };
}

/**
 * Les commandes posées selon le réglage du joueur : à leur taille, à leur place, ramenées dans la fenêtre
 * et écartées les unes des autres. Si elles ne tiennent pas (une fenêtre bien plus petite), la pose de départ.
 */
export function appliquerLeReglage(base: Places, r: Reglage, vw: number, vh: number, dpr: number): Places {
  const n = 1 + base.boutons.length;
  const bon = reglageValable(r, n);
  if (!bon) return base;
  // Trop grandes pour la fenêtre : un peu plus petites, jusqu'à ce que tout tienne.
  for (let t = bon.taille; t >= TAILLE_MIN - 1e-9; t -= 0.05) {
    const p = poserALaTaille(base, bon, t, vw, vh, dpr);
    if (p) return p;
  }
  return base;
}

/** Les commandes posées à la taille `t`, ou null si elles ne tiennent pas sans se chevaucher. */
function poserALaTaille(base: Places, bon: Reglage, t: number, vw: number, vh: number, dpr: number): Places | null {
  // Sur des pixels réels entiers (des commandes nettes), sans sortir de 0,75 à 1,5 fois la taille de départ.
  const net = (e: number) => Math.min(Math.floor(e * TAILLE_MAX * dpr + 1e-6), Math.max(Math.ceil(e * TAILLE_MIN * dpr - 1e-6), Math.round(e * t * dpr))) / dpr;
  const echelle = net(base.echelle);
  const echelleCroix = Math.max(echelle, net(base.echelleCroix));
  const kc = echelleCroix / base.echelleCroix;
  const kb = echelle / base.echelle;
  const rects = [base.croix, ...base.boutons].map((b, i) => {
    const k = i === 0 ? kc : kb;
    return dansLaFenetre(recentrer(bon.centres[i].x * vw, bon.centres[i].y * vh, b.l * k, b.h * k), vw, vh);
  });
  if (rects.some((q) => q.l > vw || q.h > vh)) return null;
  // Écarter ce qui se chevauche : la commande qui gêne s'en va par le chemin le plus court.
  for (let passe = 0; passe < 24; passe++) {
    let bouge = false;
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        if (!seCroisent(a, b)) continue;
        bouge = true;
        const versDroite = b.x + b.l / 2 >= a.x + a.l / 2;
        const versBas = b.y + b.h / 2 >= a.y + a.h / 2;
        const dx = versDroite ? a.x + a.l - b.x : b.x + b.l - a.x;
        const dy = versBas ? a.y + a.h - b.y : b.y + b.h - a.y;
        // Contre un bord, on pousse de l'autre côté.
        const gx = versDroite ? b.x + b.l + dx <= vw : b.x - dx >= 0;
        const gy = versBas ? b.y + b.h + dy <= vh : b.y - dy >= 0;
        let nb: Rect;
        if ((dx <= dy && gx) || !gy) nb = { ...b, x: b.x + (versDroite ? dx : -dx) + (versDroite ? 0.5 : -0.5) };
        else nb = { ...b, y: b.y + (versBas ? dy : -dy) + (versBas ? 0.5 : -0.5) };
        rects[j] = dansLaFenetre(nb, vw, vh);
      }
    }
    if (!bouge) break;
  }
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (seCroisent(rects[i], rects[j])) return null;
  const [croix, ...boutons] = rects;
  // La zone du pouce : la croix et un peu autour, dans la fenêtre, rognée là où commence un bouton.
  let g = Math.max(0, croix.x - croix.l * 0.3);
  let hh = Math.max(0, croix.y - croix.h * 0.35);
  let d = Math.min(vw, croix.x + croix.l * 1.3);
  let b = Math.min(vh, croix.y + croix.h * 1.35);
  for (const k of boutons) {
    if (!seCroisent({ x: g, y: hh, l: d - g, h: b - hh }, k)) continue;
    if (k.x >= croix.x + croix.l) d = Math.min(d, k.x);
    else if (k.x + k.l <= croix.x) g = Math.max(g, k.x + k.l);
    else if (k.y >= croix.y + croix.h) b = Math.min(b, k.y);
    else hh = Math.max(hh, k.y + k.h);
  }
  const zoneCroix = { x: g, y: hh, l: d - g, h: b - hh };
  const systeme = placerLeSysteme(vw, vh, echelle, [croix, zoneCroix, ...boutons], base.place === 'par-dessus' ? zoneCroix : undefined);
  return { place: base.place, echelle, echelleCroix, croix, zoneCroix, boutons, ...systeme, taille: t };
}

// ——— Ce que lit la croix ———

/** Au centre de la croix, rien ne bouge. */
const MORT = 0.25;
/**
 * La croix à huit directions : un petit centre mort, puis à fond dès la pointe intérieure des flèches.
 * Sur l'image (assets/manette/croix.png), les flèches sont tout près du centre : de 0,31 à 0,65 du rayon, la flèche du
 * haut la plus proche. Avant le 20 décembre 2026, le pouce posé sur la flèche du haut ne donnait qu'un quart de la
 * vitesse : la navette du vol montait comme si elle était lourde (Mathieu, sur iPhone).
 */
const MORT_HUIT = 0.14;
export const A_FOND_HUIT = 0.3;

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
  if (genre === 'quatre') {
    if (l <= MORT) {
      sortie.x = 0;
      sortie.y = 0;
      return;
    }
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
  if (l <= MORT_HUIT) {
    sortie.x = 0;
    sortie.y = 0;
    return;
  }
  const force = Math.min(1, (l - MORT_HUIT) / (A_FOND_HUIT - MORT_HUIT));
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
const tenus: Record<ToucheAEcran, boolean> = { south: false, west: false, north: false, east: false, down: false, start: false };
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
  virtuelle.start = tenus.start;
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
