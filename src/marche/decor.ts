import { H, W } from '../config';
import { type Rgb, melanger } from '../gfx/copper';
import type { Cycle } from '../gfx/cycle';
import { rgb } from '../gfx/palette';
import { bruit } from '../ouverture/givre';
import { COULEURS_PORTEUR } from '../ouverture/porteur';
import { RACCORD, RUE } from './trajet';

/**
 * Le décor de la marche : où se posent les couches, le ciel copper, le soir qui tombe sur les couleurs,
 * et ce qui bouge par cycle de couleurs (la forge, l'eau, la cascade, le sapin).
 * Les couleurs sont celles de assets/marche/marche.palette.json.
 */

/** Le bas des pieds du porteur, à l'écran : le trottoir des trois images de la rue est aligné sur cette ligne. */
export const SOL = 210;

export interface Placement {
  /** Bord gauche dans la rue (0 pour les plans lointains, qui ne bougent qu'avec la parallaxe). */
  x: number;
  /** Bord haut à l'écran. */
  y: number;
  /** Vitesse par rapport à la rue : 0,15 pour le château, au loin ; 1 pour la rue. */
  parallaxe: number;
  /** Répète la dernière ligne jusqu'en bas de l'écran. */
  prolonger?: boolean;
  /** Largeur du fondu tramé sur le bord gauche (le raccord avec l'image précédente). */
  fondu?: number;
}

/** Les couches, du fond vers l'avant. Hauteurs du trottoir relevées sur les images : 108 (pont), 138 (quai), 152 (fonderie). */
export const PLACEMENTS = {
  chateau: { x: 0, y: -10, parallaxe: 0.15 },
  toits: { x: 0, y: -70, parallaxe: 0.4 },
  pont: { x: RUE.pont.x, y: SOL - 108, parallaxe: 1 },
  sarre: { x: RUE.sarre.x, y: SOL - 138, parallaxe: 1, fondu: RACCORD },
  fonderie: { x: RUE.fonderie.x, y: SOL - 152, parallaxe: 1, prolonger: true, fondu: RACCORD },
} as const satisfies Record<string, Placement>;

export type NomDeCouche = keyof typeof PLACEMENTS;

/** Le bord gauche d'une couche à l'écran, pour une caméra donnée. */
export function xAEcran(p: Placement, camera: number): number {
  return Math.round(p.x - camera * p.parallaxe);
}

// ---------- Le ciel ----------

/** Les trois ciels du copper, du haut vers l'horizon : la marche passe de l'un à l'autre. */
export const CIELS = {
  crepuscule: ['#221155', '#663399', '#ee4477', '#ff9933'],
  entreChienEtLoup: ['#110033', '#331166', '#882266', '#cc5544'],
  nuit: ['#000022', '#000044', '#112266', '#2233aa'],
} as const;
const CLES = [CIELS.crepuscule, CIELS.entreChienEtLoup, CIELS.nuit].map((c) => c.map(rgb));
/** Ligne de l'horizon : sous les toits, le ciel garde sa dernière teinte. */
const HORIZON = 175;

const melangeLibre = (a: Rgb, b: Rgb, t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** La teinte du ciel sur la ligne y, quand la nuit est tombée de `nuit` (0 : crépuscule, 1 : nuit). Une teinte Amiga par ligne. */
export function couleurDuCiel(y: number, nuit: number): Rgb {
  const u = (Math.min(HORIZON, Math.max(0, y)) / HORIZON) * 3;
  const i = Math.min(2, Math.floor(u));
  const f = u - i;
  const [a, b, k] = nuit < 0.5 ? [CLES[0], CLES[1], nuit * 2] : [CLES[1], CLES[2], (nuit - 0.5) * 2];
  return melanger(melangeLibre(a[i], a[i + 1], f), melangeLibre(b[i], b[i + 1], f), k);
}

/** Les étoiles : elles s'allument une à une quand la nuit tombe, puis scintillent. */
export const ETOILES = Array.from({ length: 50 }, (_, i) => ({
  x: Math.floor(bruit(i, 21) * W),
  y: Math.floor(bruit(i, 22) * 120),
  seuil: 0.35 + bruit(i, 23) * 0.5,
}));
export const TEINTES_ETOILES = ['#eeeeff', '#ccddff', '#8899ff', '#ccddff'] as const;

// ---------- Le soir qui tombe sur les couleurs ----------

const ROSE = rgb('#ffaacc');
const VEILLEUSE = rgb('#331122');
/**
 * Les fenêtres s'allument en deux temps : les plus jaunes d'abord, les plus orangées ensuite.
 * Une teinte de fenêtre : un jaune ou un orangé clair et chaud.
 */
export const FENETRES = [
  { famille: (c: Rgb) => c[0] > 200 && c[1] > 175 && c[2] < 150, allumage: 3 },
  { famille: (c: Rgb) => c[0] > 190 && c[1] > 120 && c[1] <= 175 && c[2] < 140, allumage: 7 },
] as const;

const adoucir = (v: number) => {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
};

/** Une couleur de neige ou de lumière froide : plus de bleu que de rouge, et claire. */
const estNeige = (c: Rgb) => c[2] >= c[0] && c[0] + c[1] + c[2] > 450;

/**
 * La palette de la marche au temps t : au crépuscule, la neige prend le rose du couchant ;
 * les fenêtres, éteintes au début, s'allument par groupe. Chaque registre ne prend qu'une teinte à la fois.
 */
export function teintesDuSoir(palette: readonly string[], t: number, nuit: number): Rgb[] {
  const rose = 0.4 * (1 - adoucir(nuit / 0.55));
  return palette.map((hex) => {
    const c = rgb(hex);
    const fenetre = FENETRES.find((f) => f.famille(c));
    if (fenetre) return melanger(VEILLEUSE, c, adoucir((t - fenetre.allumage) / 0.6));
    if (estNeige(c) && rose > 0) return melanger(c, ROSE, rose);
    return melanger(c, c, 0);
  });
}

// ---------- Le porteur, dans la palette de la marche ----------

/** Les couleurs du porteur, ramenées aux plus proches de la palette de la marche. */
export function couleursDuPorteur(palette: readonly string[]): Map<string, Rgb> {
  const teintes = palette.map(rgb);
  const out = new Map<string, Rgb>();
  for (const hex of Object.values(COULEURS_PORTEUR)) {
    const c = rgb(hex);
    let meilleure = teintes[0];
    let d = Infinity;
    for (const t of teintes) {
      const e = (t[0] - c[0]) ** 2 * 0.3 + (t[1] - c[1]) ** 2 * 0.59 + (t[2] - c[2]) ** 2 * 0.11;
      if (e < d) {
        d = e;
        meilleure = t;
      }
    }
    out.set(hex, meilleure);
  }
  return out;
}

// ---------- Premier plan : lanternes et gros flocons ----------

export const LANTERNES = { ecart: 260, decalage: 140, parallaxe: 1.6, haut: 104, allumage: 0.25 } as const;
export const COULEURS_LANTERNES = { poteau: '#000022', lampe: '#ffbb33', halo: '#cc7722' } as const;
export const FLOCONS = Array.from({ length: 28 }, (_, i) => ({ x: bruit(i, 31) * W * 2, y: bruit(i, 32) * H, vitesse: 38 + bruit(i, 33) * 24 }));

// ---------- Ce qui bouge par cycle de couleurs ----------

type Rect = { x: number; y: number; w: number; h: number };
const dans = (r: Rect, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

/** Clarté perçue d'une teinte, de 0 à 255. */
const clarte = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;
/** Une place de départ dans une rampe de n teintes, selon la clarté (de `bas` à `haut`). */
const place = (r: number, g: number, b: number, n: number, bas: number, haut: number) =>
  Math.max(0, Math.min(n - 1, Math.floor(((clarte(r, g, b) - bas) / (haut - bas)) * n)));

/** L'eau qui coule de côté (la Sarre, le ruisseau sous le pont) : des reflets clairs glissent sur le bleu nuit. */
function eau(zone: Rect): Cycle {
  return {
    rampe: ['#0a0a44', '#111a55', '#14226a', '#14226a', '#6666cc', '#14226a', '#111a55'],
    // Un bleu nuit : l'eau sombre de la rivière.
    couleurs: (r, g, b) => (b > r + 20 && clarte(r, g, b) < 90 ? place(r, g, b, 3, 15, 75) : undefined),
    vitesse: 6,
    zone: (x, y) => dans(zone, x, y),
    decalage: (x, y) => -Math.floor((x + Math.floor(bruit(y, 41) * 12)) / 5),
  };
}

/**
 * Les cycles de chaque couche, en pixels de la couche. Depuis le passage à l'AGA, les pixels animés se reconnaissent
 * à leur famille de teintes (un rouge de forge, un bleu d'eau), et non à une couleur exacte.
 */
export const CYCLES_DES_COUCHES: Partial<Record<NomDeCouche, Cycle[]>> = {
  fonderie: [
    {
      // La forge pulse : des anneaux de lumière partent du foyer, la cloche reste dorée.
      rampe: ['#661122', '#883322', '#bb4422', '#dd7722', '#ffbb33', '#dd7722', '#bb4422', '#883322'],
      couleurs: (r, g, b) => (r > 110 && r > b + 50 ? 1 + place(r, g, b, 4, 50, 200) : undefined),
      vitesse: 5,
      zone: (x, y) => dans({ x: 42, y: 100, w: 93, h: 42 }, x, y) && !dans({ x: 98, y: 100, w: 34, h: 38 }, x, y),
      decalage: (x, y) => -Math.floor(Math.hypot(x - 72, (y - 128) * 1.5) / 4),
    },
  ],
  sarre: [eau({ x: 0, y: 166, w: 344, h: 26 })],
  pont: [
    {
      // L'écume de la cascade descend en filets ; les filets bleus restent en place.
      rampe: ['#6666cc', '#7799dd', '#aaaadd', '#ccddff', '#f0f4ff', '#ccddff', '#aaaadd', '#7799dd'],
      couleurs: (r, g, b) => (b >= r && clarte(r, g, b) > 130 ? 1 + place(r, g, b, 4, 130, 240) : undefined),
      vitesse: 12,
      zone: (x, y) => dans({ x: 88, y: 60, w: 40, h: 44 }, x, y),
      decalage: (x, y) => -Math.floor((y + Math.floor(bruit(Math.floor(x / 3), 7) * 8)) / 4),
    },
    {
      // Les lumières du sapin suspendu clignotent.
      rampe: ['#ffbb33', '#dd7722', '#cc1133', '#7799dd', '#eef0ff', '#1a4a2a'],
      couleurs: (r, g, b) => ((r > 150 && r > b + 40) || clarte(r, g, b) > 200 ? 0 : undefined),
      vitesse: 2.5,
      zone: (x, y) => dans({ x: 84, y: 8, w: 42, h: 52 }, x, y),
      decalage: (x, y) => Math.floor(bruit(Math.floor(x / 2), Math.floor(y / 2)) * 24),
    },
    eau({ x: 60, y: 125, w: 90, h: 29 }),
  ],
};
