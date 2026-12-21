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

/** Les normales déjà calculées, par force de relief, puis par image (ou par carte de relief). */
const NORMALES = new Map<number, WeakMap<object, Normales>>();

/** Les normales gardées pour cet objet et cette force, ou celles que `calculer` donne, gardées à leur tour. */
function gardees(cle: object, relief: number, calculer: () => Normales): Normales {
  let parObjet = NORMALES.get(relief);
  if (!parObjet) NORMALES.set(relief, (parObjet = new WeakMap()));
  let normales = parObjet.get(cle);
  if (!normales) parObjet.set(cle, (normales = calculer()));
  return normales;
}

/**
 * Les normales tirées d'une hauteur par pixel (de 0 à 1 ; `pleins[i]` à 0 : un pixel vide) : un flou de 3 × 3 (le relief suit
 * les formes, pas chaque pixel), puis la pente entre les voisins. Un pixel vide ne compte pas : le bord d'un objet ne plonge pas dans le vide.
 */
function normalesDesHauteurs(brute: Float32Array, pleins: Uint8Array, L: number, H: number, relief: number): Normales {
  const hauteur = new Float32Array(L * H);
  // Le flou en fenêtre qui glisse : la somme de trois hauteurs par colonne, avec une colonne vide de chaque côté. Avancer d'un pixel
  // ne demande que trois additions. Les hauteurs tiennent sur 24 bits et leurs sommes sur 53 : l'ordre des additions n'y change rien.
  const sommes = new Float64Array(L + 2);
  const nombres = new Uint8Array(L + 2);
  for (let y = 0; y < H; y++) {
    const ligne = y * L;
    sommes.fill(0);
    nombres.fill(0);
    for (let yy = y > 0 ? y - 1 : 0; yy <= y + 1 && yy < H; yy++)
      for (let x = 0, j = yy * L; x < L; x++, j++) {
        if (!pleins[j]) continue;
        sommes[x + 1] += brute[j];
        nombres[x + 1]++;
      }
    for (let x = 0; x < L; x++)
      if (pleins[ligne + x]) hauteur[ligne + x] = ((sommes[x] + sommes[x + 1] + sommes[x + 2]) / (nombres[x] + nombres[x + 1] + nombres[x + 2])) * relief;
  }
  const nx = new Float32Array(L * H);
  const ny = new Float32Array(L * H);
  const nz = new Float32Array(L * H).fill(1);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      const i = y * L + x;
      if (!pleins[i]) continue;
      // Au bord de l'image ou d'un objet, le pixel compte pour son voisin : la pente s'y aplatit.
      const ici = hauteur[i];
      const gx = ((x < L - 1 && pleins[i + 1] ? hauteur[i + 1] : ici) - (x > 0 && pleins[i - 1] ? hauteur[i - 1] : ici)) / 2;
      const gy = ((y < H - 1 && pleins[i + L] ? hauteur[i + L] : ici) - (y > 0 && pleins[i - L] ? hauteur[i - L] : ici)) / 2;
      const l = Math.sqrt(gx * gx + gy * gy + 1);
      nx[i] = -gx / l;
      ny[i] = -gy / l;
      nz[i] = 1 / l;
    }
  return { nx, ny, nz };
}

/** Les normales d'une image, tirées de sa clarté (le clair avance). Calculées une fois par image, puis gardées. */
export function normalesDe(image: ImageIndexee, relief = RELIEF): Normales {
  return gardees(image, relief, () => {
    const { largeur: L, hauteur: H, registres } = image;
    const clartes = image.palette.map((hex) => clarte(rgb(hex)));
    const brute = new Float32Array(L * H);
    const pleins = new Uint8Array(L * H);
    for (let i = 0; i < L * H; i++) {
      if (registres[i] === VIDE) continue;
      pleins[i] = 1;
      brute[i] = clartes[registres[i]];
    }
    return normalesDesHauteurs(brute, pleins, L, H, relief);
  });
}

/**
 * Une carte de relief dessinée (docs/prompts-gemini.md, partie O) : la hauteur de chaque point de l'image, de 0 (le plus enfoncé)
 * à 1 (ce qui avance le plus). Plus juste que la clarté : un tuyau sombre avance, une pierre claire peut être en retrait.
 */
export interface CarteDeRelief {
  readonly largeur: number;
  readonly hauteur: number;
  readonly hauteurs: Float32Array;
  /** 1 là où l'image a un pixel, 0 là où elle est vide. */
  readonly pleins: Uint8Array;
}

/** La carte de relief d'une image en gris (RGBA, le rouge suffit) ; un pixel transparent est vide. */
export function carteDeRelief(rgba: ArrayLike<number>, largeur: number, hauteur: number): CarteDeRelief {
  const hauteurs = new Float32Array(largeur * hauteur);
  const pleins = new Uint8Array(largeur * hauteur);
  for (let i = 0; i < largeur * hauteur; i++) {
    if (rgba[i * 4 + 3] < 128) continue;
    pleins[i] = 1;
    hauteurs[i] = rgba[i * 4] / 255;
  }
  return { largeur, hauteur, hauteurs, pleins };
}

/** Les colonnes [gauche, gauche + largeur[ d'une carte de relief, comme une façade recadrée sur son mur (src/ville/facades.ts). */
export function colonnesDuRelief(carte: CarteDeRelief, gauche: number, largeur: number): CarteDeRelief {
  if (gauche === 0 && largeur === carte.largeur) return carte;
  const hauteurs = new Float32Array(largeur * carte.hauteur);
  const pleins = new Uint8Array(largeur * carte.hauteur);
  for (let y = 0; y < carte.hauteur; y++) {
    hauteurs.set(carte.hauteurs.subarray(y * carte.largeur + gauche, y * carte.largeur + gauche + largeur), y * largeur);
    pleins.set(carte.pleins.subarray(y * carte.largeur + gauche, y * carte.largeur + gauche + largeur), y * largeur);
  }
  return { largeur, hauteur: carte.hauteur, hauteurs, pleins };
}

/** Les normales d'une carte de relief dessinée, à la même force que celles tirées de la clarté. Calculées une fois, puis gardées. */
export function normalesDuRelief(carte: CarteDeRelief, relief = RELIEF): Normales {
  return gardees(carte, relief, () => normalesDesHauteurs(carte.hauteurs, carte.pleins, carte.largeur, carte.hauteur, relief));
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
