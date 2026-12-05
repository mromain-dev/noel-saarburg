import type { Rgb } from './copper.ts';
import type { ImageIndexee } from './cycle.ts';
import { bayer, rgb } from './palette.ts';

/**
 * La lumière qui simule le relief : les outils communs à tous les écrans (docs/effets.md).
 *
 * Chaque pixel d'une image reçoit une petite flèche, sa normale : la direction vers laquelle sa surface regarde.
 * Elle se tire de la clarté de l'image (le clair avance). Plus la flèche pointe vers une lampe, plus le pixel s'éclaire :
 * quand la lampe bouge, le relief apparaît. Le pixel art garde ses couleurs ; la lumière les multiplie, comme un effet.
 * Les effets calculés n'ont pas de limite de couleurs depuis le 4 décembre 2026 : la lumière en fait partie.
 */

/**
 * Le choix de Mathieu sur le banc de la lumière (5 décembre 2026) : ce qui s'allume, le rendu, la force, la nuit.
 * Le même jour, après l'essai dans la ville : un petit halo autour des fenêtres (`HALO`), et la lumière qui ne brûle plus l'image (`adoucir`).
 */
export const CHOIX_DE_LA_LUMIERE = {
  relief: true,
  reflets: true,
  ombres: true,
  lune: true,
  halo: true,
  rendu: 'paliers',
  force: 1.9,
  nuit: 0.3,
} as const;

/** La hauteur du relief, en pixels de l'image, pour une clarté de 0 à 1 (celle des brouillons et du banc). */
export const RELIEF = 6;

/** Le registre des pixels vides (src/gfx/cycle.ts). */
const VIDE = 255;

/** La clarté d'une teinte, de 0 à 1. */
export function clarte(c: Rgb): number {
  return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255;
}

/** Les normales d'une image, pixel par pixel : x vers la droite de l'image, y vers le bas, z hors de l'image. */
export interface Normales {
  readonly nx: Float32Array;
  readonly ny: Float32Array;
  readonly nz: Float32Array;
}

/** Les normales déjà calculées, par force de relief, puis par image. */
const NORMALES = new Map<number, WeakMap<ImageIndexee, Normales>>();

/**
 * Les normales d'une image, tirées de sa clarté : un flou de 3 × 3 (le relief suit les formes, pas chaque pixel),
 * puis la pente entre les voisins. Un pixel vide ne compte pas : le bord d'un objet ne plonge pas dans le vide.
 * Calculées une fois par image, puis gardées.
 */
export function normalesDe(image: ImageIndexee, relief = RELIEF): Normales {
  let parImage = NORMALES.get(relief);
  if (!parImage) NORMALES.set(relief, (parImage = new WeakMap()));
  const gardees = parImage.get(image);
  if (gardees) return gardees;
  const { largeur: L, hauteur: H, registres } = image;
  const clartes = image.palette.map((hex) => clarte(rgb(hex)));
  const brute = new Float32Array(L * H);
  for (let i = 0; i < L * H; i++) brute[i] = registres[i] === VIDE ? 0 : clartes[registres[i]];
  const hauteur = new Float32Array(L * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      const i = y * L + x;
      if (registres[i] === VIDE) continue;
      let somme = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= L || yy >= H || registres[yy * L + xx] === VIDE) continue;
          somme += brute[yy * L + xx];
          n++;
        }
      hauteur[i] = (somme / n) * relief;
    }
  const nx = new Float32Array(L * H);
  const ny = new Float32Array(L * H);
  const nz = new Float32Array(L * H).fill(1);
  const h = (x: number, y: number, i: number) => {
    // Au bord de l'image ou d'un objet, le pixel compte pour son voisin : la pente s'y aplatit.
    if (x < 0 || y < 0 || x >= L || y >= H) return hauteur[i];
    const j = y * L + x;
    return registres[j] === VIDE ? hauteur[i] : hauteur[j];
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      const i = y * L + x;
      if (registres[i] === VIDE) continue;
      const gx = (h(x + 1, y, i) - h(x - 1, y, i)) / 2;
      const gy = (h(x, y + 1, i) - h(x, y - 1, i)) / 2;
      const l = Math.hypot(gx, gy, 1);
      nx[i] = -gx / l;
      ny[i] = -gy / l;
      nz[i] = 1 / l;
    }
  const normales = { nx, ny, nz };
  parImage.set(image, normales);
  return normales;
}

/**
 * Ce qui brille seul et garde sa couleur la nuit : une fenêtre allumée, une lanterne, une braise.
 * Un jaune ou un orange vif, ou un jaune pâle très clair (le bord des vitres) ; pas l'enduit beige ni la peau.
 */
export function brilleSeul(c: Rgb): boolean {
  const [r, g, b] = c;
  return (r > 200 && g > 120 && b < 0.45 * g) || (r > 235 && g > 200 && b < 160);
}

/** Ce qui renvoie un reflet : la neige et la glace, claires, froides, peu colorées. */
export function renvoieUnReflet(c: Rgb): boolean {
  const [r, g, b] = c;
  return r > 160 && g > 170 && b > 190 && Math.abs(r - g) < 40;
}

/** Le nombre de paliers de la lumière, et la lumière la plus forte qu'ils montrent (au-delà, le dernier palier). */
export const PALIERS = 6;
export const LUMIERE_MAX = 1.3;

/**
 * Le rendu par paliers (le choix de Mathieu) : la lumière reçue ramenée à six marches plates.
 * La trame de Bayer ne joue que sur un liseré entre deux marches : le mouvement reste fluide, le pixel art reste net.
 */
export function enPaliers(s: number, x: number, y: number): number {
  const v = Math.min(1, Math.max(0, s / LUMIERE_MAX)) * PALIERS;
  const bas = Math.floor(v);
  const reste = v - bas;
  const haut = reste > 0.62 ? 1 : reste < 0.38 ? 0 : reste > 0.38 + bayer(x, y) * 0.24 ? 1 : 0;
  return (Math.min(PALIERS, bas + haut) / PALIERS) * LUMIERE_MAX;
}

/** L'éclat d'un reflet (Blinn-Phong) : le cosinus à la puissance 24, un point serré. Sans Math.pow : c'est calculé pour chaque pixel. */
export function eclat(c: number): number {
  if (c <= 0) return 0;
  const c2 = c * c;
  const c4 = c2 * c2;
  const c8 = c4 * c4;
  return c8 * c8 * c8;
}

/** L'affaiblissement d'une lampe à la distance √d2 : plein à son pied, nul à `rayon`, doux entre les deux. */
export function affaiblissement(d2: number, rayon: number): number {
  const r2 = rayon * rayon;
  if (d2 >= r2) return 0;
  const a = 1 - d2 / r2;
  return a * a;
}

/** La lumière à partir de laquelle `adoucir` plie : en dessous, elle multiplie le pixel art telle quelle. */
export const GENOU = 0.6;

/**
 * La lumière pliée, pour une couleur (rouge, vert ou bleu) : jusqu'à `GENOU`, elle ne change pas ; au-dessus, elle monte
 * de moins en moins vite et n'atteint jamais 1. Le pixel le plus éclairé retrouve donc la couleur de l'image, sans la dépasser :
 * deux lanternes qui s'additionnent près d'un mur ne la brûlent plus, et ses contrastes restent ceux du dessin.
 * Chaque couleur plie seule : une lumière chaude teinte ce qu'elle touche de loin, et rend sa vraie couleur à ce qu'elle touche de près.
 */
export function adoucir(l: number): number {
  if (l <= GENOU) return l;
  const d = l - GENOU;
  const w = 1 - GENOU;
  return GENOU + (d * w) / (w + d);
}

/**
 * Le halo de ce qui brille seul (les fenêtres, les lanternes) : la lumière bave un peu autour, quatre pixels au plus.
 * `rayon` : la demi-largeur d'un flou en boîte, passé deux fois (le halo s'étend sur deux fois ce rayon) ; `couleur` : sa teinte,
 * celle d'une fenêtre allumée ; `force` : sa part ajoutée, avant qu'elle ne s'efface au milieu des fenêtres (src/ville/lumiere.ts) :
 * ce n'est qu'un anneau autour d'elles.
 */
export const HALO = { rayon: 2, couleur: [255, 196, 80], force: 1.5 } as const;
