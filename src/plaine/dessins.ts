/**
 * Les dessins de la plaine, faits par code en attendant les images (docs/plaine.md, étape 2). Sans Phaser.
 *
 * Chaque dessin est une petite toile de numéros de teinte (0 : transparent), faite une fois au départ :
 * les six plans du décor en bandes qui se répètent, les ruines, la forêt, le chalet, le dinosaure et sa capsule,
 * Peter, les trois ombres, le bonhomme de neige. Chaque famille a ses teintes de nuit et ses teintes d'aube :
 * l'écran les mêle à chaque image d'après l'heure (comme les registres de couleur de l'Amiga), sans rien créer.
 *
 * Les dessins sont tournés vers la droite ; l'écran les retourne au besoin.
 */

import { melange, pasDuHasard } from '../core/hasard';
import { bayer, rgb } from '../gfx/palette';

// ---------- Les toiles ----------

/** Une toile de numéros de teinte, ligne par ligne ; 0 : transparent. */
export interface Toile {
  l: number;
  h: number;
  px: Uint8Array;
}

export function toile(l: number, h: number): Toile {
  return { l, h, px: new Uint8Array(l * h) };
}

function poser(t: Toile, x: number, y: number, k: number): void {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= t.l || y >= t.h) return;
  t.px[y * t.l + x] = k;
}

function lire(t: Toile, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= t.l || y >= t.h) return 0;
  return t.px[y * t.l + x];
}

function rectangle(t: Toile, x: number, y: number, l: number, h: number, k: number): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) poser(t, x + i, y + j, k);
}

/**
 * Remplit une ellipse. `teinte(u, v)` reçoit la place dans l'ellipse (de −1 à 1) et rend le numéro ; 0 : rien.
 * Faite au départ seulement : la fermeture ne coûte rien pendant le jeu.
 */
function ellipse(t: Toile, cx: number, cy: number, rx: number, ry: number, teinte: (u: number, v: number, x: number, y: number) => number): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const u = (x - cx) / rx;
      const v = (y - cy) / ry;
      if (u * u + v * v > 1) continue;
      const k = teinte(u, v, x, y);
      if (k) poser(t, x, y, k);
    }
}

/** Un trait épais le long d'une courbe (de `a` à `b`, tirée vers `c`), du rayon `r0` au rayon `r1`. */
function courbe(
  t: Toile,
  a: readonly [number, number],
  c: readonly [number, number],
  b: readonly [number, number],
  r0: number,
  r1: number,
  teinte: (u: number, v: number, x: number, y: number) => number,
): void {
  const n = 24;
  for (let s = 0; s <= n; s++) {
    const q = s / n;
    const x = (1 - q) * (1 - q) * a[0] + 2 * (1 - q) * q * c[0] + q * q * b[0];
    const y = (1 - q) * (1 - q) * a[1] + 2 * (1 - q) * q * c[1] + q * q * b[1];
    const r = r0 + (r1 - r0) * q;
    ellipse(t, x, y, r, r, teinte);
  }
}

/** Un contour d'un pixel autour de ce qui est dessiné (le trait sombre du pixel art). */
function contour(t: Toile, k: number): void {
  const copie = t.px.slice();
  for (let y = 0; y < t.h; y++)
    for (let x = 0; x < t.l; x++) {
      if (copie[y * t.l + x] !== 0) continue;
      const voisin =
        (x > 0 && copie[y * t.l + x - 1] !== 0) ||
        (x < t.l - 1 && copie[y * t.l + x + 1] !== 0) ||
        (y > 0 && copie[(y - 1) * t.l + x] !== 0) ||
        (y < t.h - 1 && copie[(y + 1) * t.l + x] !== 0);
      if (voisin) t.px[y * t.l + x] = k;
    }
}

/** Un hasard fixe, tiré d'une graine : les dessins sont toujours les mêmes. */
function hasardFixe(graine: number): () => number {
  let h = melange(graine, 0x91a1);
  return () => (h = pasDuHasard(h)) / 4294967296;
}

// ---------- Les familles de teintes ----------

/** Une famille : ses teintes de nuit et ses teintes d'aube, rangées par numéro (le 0 ne sert pas). */
export interface Famille {
  nuit: readonly string[];
  aube: readonly string[];
}

/**
 * Une couleur en un nombre, rangée comme dans un tampon RGBA lu en mots de 32 bits (petit-boutiste).
 * Le nombre est signé (l'opacité met le premier bit à 1) : il reste un petit entier pour le moteur JavaScript,
 * qui ne l'emballe jamais. Un nombre non signé au-dessus de 2³¹ serait emballé à chaque appel : de la mémoire jetée.
 */
export function mot(hex: string): number {
  const [r, g, b] = rgb(hex);
  return (255 << 24) | (b << 16) | (g << 8) | r;
}

/** Une teinte entre deux mots de couleur (`t` de 0 à 1). */
export function entre(a: number, b: number, t: number): number {
  const r = (a & 255) + ((b & 255) - (a & 255)) * t;
  const g = ((a >>> 8) & 255) + (((b >>> 8) & 255) - ((a >>> 8) & 255)) * t;
  const bl = ((a >>> 16) & 255) + (((b >>> 16) & 255) - ((a >>> 16) & 255)) * t;
  return (255 << 24) | (Math.round(bl) << 16) | (Math.round(g) << 8) | Math.round(r);
}

/** Le dosage des mélanges pendant le jeu : un entier, de 0 à `DOSE` (un nombre à virgule passé à une fonction serait emballé). */
export const DOSE = 1024;

/** Une teinte entre deux mots de couleur, dosée par un entier `n` de 0 à `DOSE`. */
export function entreDose(a: number, b: number, n: number): number {
  const r = (a & 255) + ((((b & 255) - (a & 255)) * n) >> 10);
  const g = ((a >>> 8) & 255) + (((((b >>> 8) & 255) - ((a >>> 8) & 255)) * n) >> 10);
  const bl = ((a >>> 16) & 255) + (((((b >>> 16) & 255) - ((a >>> 16) & 255)) * n) >> 10);
  return (255 << 24) | (bl << 16) | (g << 8) | r;
}

/**
 * Les teintes d'une famille, prêtes à mêler : `teinter(heure)` remplit `actuelles` (0 : la nuit, `DOSE` : l'aube).
 * Le tableau est fait une fois ; la même place sert à chaque image.
 */
export class Teintes {
  private readonly nuit: Int32Array;
  private readonly aube: Int32Array;
  readonly actuelles: Int32Array;
  private heure = -1;

  constructor(f: Famille) {
    this.nuit = Int32Array.from(['#000000', ...f.nuit].map(mot));
    this.aube = Int32Array.from(['#000000', ...f.aube].map(mot));
    this.actuelles = new Int32Array(this.nuit.length);
  }

  teinter(heure: number): Int32Array {
    if (heure === this.heure) return this.actuelles;
    this.heure = heure;
    for (let i = 1; i < this.nuit.length; i++) this.actuelles[i] = entreDose(this.nuit[i], this.aube[i], heure);
    return this.actuelles;
  }
}

export const FAMILLES = {
  /** Les montagnes du fond : 1 le corps, 2 le flanc éclairé, 3 la neige des sommets. */
  montagnes: { nuit: ['#1a2050', '#2e3a78', '#7a8ac4'], aube: ['#4a3a78', '#8a5a8c', '#ffc8c0'] },
  /** Les collines et les ruines : 1 le corps, 2 la neige, 3 la pierre, 4 la pierre éclairée, 5 les fenêtres. */
  collines: { nuit: ['#1e2858', '#46569a', '#262a4a', '#3c4270', '#0c0e22'], aube: ['#5a4a88', '#d898b0', '#5a3c60', '#9a6478', '#2a1830'] },
  /** Les sapins lointains et le chalet : 1 le sapin sombre, 2 le sapin, 3 la neige des branches, 4 le tronc, 5 le bois, 6 le bois sombre, 7 la neige du toit, 8 la fenêtre. */
  sapins: {
    nuit: ['#0c1c2e', '#183448', '#6676ac', '#1a1420', '#4a3028', '#2a1a18', '#a8b4e4', '#ffc860'],
    aube: ['#1e2a40', '#2e4a50', '#f0c0c8', '#2a1a20', '#8a5038', '#4a2a22', '#ffe0d8', '#ffd890'],
  },
  /** Les nuages, en trois bandes : 1 le dessous, 2 le corps, 3 le dessus sous la lune. */
  nuages: { nuit: ['#10143e', '#222a66', '#5562a6'], aube: ['#7a4a86', '#d27a96', '#ffd2a4'] },
  /**
   * Le sol où l'on marche, de l'herbe en lanières et des plaques de neige : 1 à 5 la neige, de la plus claire à la plus bleue ;
   * 6 l'ombre au sol ; 7 les cailloux ; 8 à 11 l'herbe, de la plus sombre à la plus claire ; 12 le brin sous la lune ; 13 le givre.
   */
  sol: {
    nuit: ['#c8d2f2', '#a8b4e4', '#8a98d2', '#6c7cbc', '#5262a4', '#0a2030', '#262a48', '#0e2c3c', '#14484a', '#1c6652', '#2a8660', '#58b482', '#c0dcec'],
    aube: ['#fff0f0', '#f4d0d8', '#dcb0c8', '#b890b8', '#9474a4', '#3a3a34', '#3a2a3a', '#3c4a36', '#4e7038', '#6c9a3e', '#96be4c', '#d4e272', '#fff2dc'],
  },
  /** Le premier plan : 1 la tige sombre, 2 la tige, 3 le givre, 4 le piquet, 5 le piquet sombre, 6 la neige du piquet, 7 la congère dans l'ombre, 8 la congère. */
  avant: {
    nuit: ['#04121a', '#0e3436', '#a0aee0', '#3a2c2a', '#1e1618', '#c0ccf0', '#3a4682', '#5a68a8'],
    aube: ['#1c2a1e', '#48602e', '#ffd8d0', '#6a4030', '#3a2220', '#fff0ea', '#8a6090', '#b884a8'],
  },
  /**
   * Le puits : 1 la pierre sombre, 2 la pierre, 3 la pierre sous la lune, 4 le bois sombre, 5 le bois, 6 la neige, 7 son ombre,
   * 8 le verre de la lanterne, 9 sa flamme (toujours chauds), 10 la corde.
   */
  puits: {
    nuit: ['#141830', '#3a4270', '#6a76a8', '#2a1a18', '#5a3a28', '#dce4fc', '#8e9cd4', '#ffb040', '#fff0b0', '#8a7a60'],
    aube: ['#3a2434', '#8a6478', '#d8a8a8', '#4a2a22', '#9a5a38', '#fff4f4', '#d0a8c0', '#ffc060', '#fff4c8', '#b89a70'],
  },
  /**
   * Le dinosaure de la chambre, vert, au long cou, et sa capsule d'argent : 1 le contour, 2 le vert sombre, 3 le vert,
   * 4 le vert clair, 5 le ventre, 6 l'œil, 7 le blanc de l'œil, 8 la bouche, 9 à 11 l'argent, 12 les tuyères, 13 les pattes du fond.
   */
  dino: {
    nuit: ['#0c2018', '#1c5034', '#2c7a48', '#52aa68', '#a4ccb0', '#0c0c16', '#eeeeff', '#8a3a5a', '#4a5478', '#8894bc', '#d2daf4', '#1e2238', '#143c28'],
    aube: ['#2a2018', '#46682c', '#6aa040', '#a8d070', '#f0e0a8', '#201418', '#fff4e8', '#e07a8a', '#7a6a7a', '#c8acb0', '#fff0e0', '#3a2a34', '#3a5424'],
  },
  /**
   * Peter : 1 les cheveux et le contour, 2 la peau, 3 le bonnet, 4 le manteau, 5 son ombre, 6 l'écharpe, 7 le pantalon,
   * 8 les bottes, 9 le verre de la lanterne (toujours chaud), 10 son métal, 11 les gants, 12 la boule en main, 13 le pompon.
   */
  peter: {
    nuit: ['#1a1018', '#d8a888', '#b0303a', '#2a6038', '#1a4028', '#e8b448', '#26346a', '#3a2418', '#ffd27a', '#3a3a4e', '#7a3428', '#e4e8fc', '#e4e8fc'],
    aube: ['#2a1418', '#ffd0b0', '#e85a4a', '#4a8a40', '#2e5a2a', '#f5c451', '#4a4a7a', '#4a2c20', '#ffe0a0', '#5a4a52', '#9a4a32', '#fff4f0', '#fff4f0'],
  },
  /** Les ombres : 1 le corps, 2 le bord, un liseré de lune pour les détacher de la nuit, 3 les yeux pâles, 4 les plis (ombres en images). Des silhouettes plates, sans relief. */
  ombres: { nuit: ['#100e26', '#a2aef2', '#d8e0ff', '#262448'], aube: ['#3a2440', '#e6b0c0', '#fff0d8', '#5a3a5c'] },
  /** Le bonhomme de neige : 1 la neige, 2 son ombre, 3 le charbon, 4 la carotte, 5 l'écharpe, 6 le chapeau. */
  bonhomme: { nuit: ['#dce4fc', '#8e9cd4', '#141420', '#e0762a', '#c83a3a', '#202030'], aube: ['#fff4f4', '#d0a8c0', '#201418', '#ff8a3a', '#e85a4a', '#2a1a24'] },
} as const satisfies Record<string, Famille>;

export type NomDeFamille = keyof typeof FAMILLES;

// ---------- Les plans du décor ----------

/** Une bande du décor : une toile qui se répète, posée à partir de la ligne `haut` de l'écran. */
export interface Bande {
  toile: Toile;
  haut: number;
  /** La vitesse du plan, par rapport au sol où l'on marche (1). */
  parallaxe: number;
}

/**
 * Le cran : la caméra avance par crans, un cinquième de pixel du sol (à 12 pixels par seconde, soixante crans par seconde,
 * un par image à 60 Hz). Tous les plans se calent sur ce même compte : chacun avance d'un pixel tous les n crans,
 * n entier. Ils bougent donc tous aux mêmes images, chacun à une cadence régulière, comme sur l'Amiga.
 */
export const CRANS = 5;

/** La vitesse d'un plan qui avance d'un pixel tous les `n` crans. */
const tousLes = (n: number): number => CRANS / n;

/** Les vitesses des plans, du fond vers l'avant (un pixel tous les 80, 28, 12, 5 et 2 crans). Le ciel ne bouge pas. */
export const PARALLAXE = { ciel: 0, montagnes: tousLes(80), collines: tousLes(28), sapins: tousLes(12), sol: 1, avant: tousLes(2) } as const;

/** La ligne du sol de chaque plan, à l'écran. */
export const LIGNES = {
  /** Le bas des montagnes (les collines les cachent dessous). */
  montagnes: 172,
  /** Le bas des collines. */
  collines: 188,
  /** Le pied des sapins lointains. */
  sapins: 194,
  /** Le haut du sol où l'on marche. */
  horizon: 190,
  /** Les pieds du dinosaure, des ombres (et des boules), de Peter. */
  dino: 204,
  ombres: 206,
  peter: 210,
} as const;

const TOUR = Math.PI * 2;

/** Les montagnes : une chaîne qui se répète tous les 640 pixels, la neige sur les sommets, le flanc gauche sous la lune. */
export function montagnes(): Bande {
  const l = 640;
  const haut = 80;
  const t = toile(l, LIGNES.montagnes - haut);
  const hauteur = (u: number) => 44 + 20 * Math.sin((TOUR * 2 * u) / l + 0.6) + 11 * Math.sin((TOUR * 5 * u) / l + 2.1) + 5 * Math.sin((TOUR * 11 * u) / l + 0.3);
  for (let u = 0; u < l; u++) {
    const h = hauteur(u);
    const pente = hauteur(u + 1) - h;
    const sommet = LIGNES.montagnes - h - haut;
    for (let y = Math.max(0, Math.floor(sommet)); y < t.h; y++) {
      const dans = y - sommet;
      // La neige tient plus bas sur les hauts sommets.
      const neige = 3 + Math.max(0, h - 40) * 0.35;
      let k = 1;
      if (dans < neige + (bayer(u, y) - 0.5) * 3) k = 3;
      // Le flanc tourné vers la lune : éclairé d'autant plus bas que la pente est forte.
      else if (dans < Math.max(0, pente) * 34 + (bayer(u, y) - 0.5) * 6) k = 2;
      t.px[y * l + u] = k;
    }
  }
  return { toile: t, haut, parallaxe: PARALLAXE.montagnes };
}

/** Les collines : douces, neigeuses sur le dessus. */
export function collines(): Bande {
  const l = 768;
  const haut = 130;
  const t = toile(l, LIGNES.collines - haut);
  for (let u = 0; u < l; u++) {
    const sommet = hauteurDesCollines(u) - haut;
    for (let y = Math.max(0, Math.floor(sommet)); y < t.h; y++) {
      const dans = y - sommet;
      t.px[y * l + u] = dans < 2 + bayer(u, y) * 3 ? 2 : 1;
    }
  }
  return { toile: t, haut, parallaxe: PARALLAXE.collines };
}

/** Le haut des collines à l'écran, à la place `u` de leur plan (elles se répètent tous les 768 pixels). */
export function hauteurDesCollines(u: number): number {
  return LIGNES.collines - (24 + 9 * Math.sin((TOUR * 3 * u) / 768 + 1.2) + 5 * Math.sin((TOUR * 7 * u) / 768 + 0.4));
}

/** Un sapin : des étages de branches, la neige dessus, le côté de la lune plus clair. */
function sapin(t: Toile, cx: number, pied: number, hauteur: number): void {
  const largeur = hauteur * 0.42;
  rectangle(t, cx - 1, pied - 3, 2, 3, 4);
  const etages = Math.max(3, Math.round(hauteur / 7));
  for (let e = 0; e < etages; e++) {
    const bas = pied - 2 - (e * (hauteur - 4)) / etages;
    const haut = bas - (hauteur / etages) * 1.6;
    const demi = largeur * (1 - e / (etages + 0.6));
    for (let y = Math.floor(haut); y <= bas; y++) {
      const q = (y - haut) / (bas - haut);
      const d = demi * q;
      for (let x = Math.floor(cx - d); x <= cx + d; x++) {
        // La neige pose une ligne sur le haut de chaque étage, le côté gauche est sous la lune.
        const k = q < 0.22 && bayer(x, y) < 0.7 ? 3 : x < cx - d * 0.25 ? 2 : 1;
        if (lire(t, x, y) === 0 || k !== 1) poser(t, x, y, k);
      }
    }
  }
}

/** Les sapins lointains, épars : ils se répètent tous les 896 pixels. */
export function sapinsLointains(): Bande {
  const l = 896;
  const haut = 136;
  const t = toile(l, LIGNES.sapins - haut);
  const h = hasardFixe(3);
  let x = 10;
  while (x < l - 20) {
    // Par petits groupes, avec des trous.
    const groupe = 1 + Math.floor(h() * 4);
    for (let g = 0; g < groupe && x < l - 20; g++) {
      sapin(t, x, t.h, 16 + h() * 26);
      x += 8 + h() * 12;
    }
    x += 30 + h() * 70;
  }
  return { toile: t, haut, parallaxe: PARALLAXE.sapins };
}

/** La forêt de sapins, dense, qui vient au loin après la deuxième veille (dans le plan des sapins). */
export function foret(): Toile {
  const t = toile(560, LIGNES.sapins - 126);
  const h = hasardFixe(5);
  // Du fond vers l'avant : les plus petits d'abord, puis les grands devant.
  for (let rang = 0; rang < 2; rang++) {
    let x = 6 + rang * 9;
    while (x < t.l - 8) {
      // Elle s'épaissit au milieu, et s'éclaircit sur les bords.
      const bord = Math.min(x, t.l - x) / 90;
      const grand = Math.min(1, bord);
      sapin(t, x, t.h - rang * 2, (rang === 0 ? 30 : 22) + grand * (rang === 0 ? 34 : 24) * (0.6 + h() * 0.4));
      x += (rang === 0 ? 11 : 15) + h() * 8 + (1 - grand) * 14;
    }
  }
  return t;
}

/** Le chalet au milieu des sapins, ses deux fenêtres dorées (dans le plan des sapins). */
export function chalet(): Toile {
  const t = toile(72, 54);
  const pied = t.h;
  // Les murs de rondins.
  for (let y = 26; y < pied; y++) for (let x = 10; x < 62; x++) poser(t, x, y, y % 4 === 0 ? 6 : 5);
  // Le toit, la neige épaisse dessus.
  for (let y = 4; y < 28; y++) {
    const d = 4 + (y - 4) * 1.45;
    for (let x = Math.floor(36 - d); x <= 36 + d; x++) poser(t, x, y, y < 24 - Math.abs(x - 36) * 0.1 ? 7 : 6);
  }
  // La cheminée.
  rectangle(t, 46, 2, 6, 12, 6);
  rectangle(t, 45, 1, 8, 2, 7);
  // Les deux fenêtres dorées, en croix.
  for (const fx of [17, 43]) {
    rectangle(t, fx, 33, 12, 10, 8);
    rectangle(t, fx + 5, 33, 2, 10, 6);
    rectangle(t, fx, 37, 12, 1, 6);
  }
  // La porte.
  rectangle(t, 32, 38, 8, 16, 6);
  return t;
}

/** Les ruines au loin, sur les collines : une tour rompue, des pans de mur, des fenêtres en arc. */
export function ruines(): Toile {
  const t = toile(96, 52);
  const pied = t.h;
  const h = hasardFixe(7);
  // Les pans de mur, d'une hauteur rompue.
  for (let x = 0; x < 96; x++) {
    const tour = x >= 58 && x < 74;
    const haut = tour ? 2 : 22 + Math.round(8 * Math.sin(x * 0.21) + 5 * Math.sin(x * 0.53) + h() * 3);
    // Les créneaux de la tour.
    const creneau = tour && Math.floor((x - 58) / 3) % 2 === 1 ? 3 : 0;
    for (let y = haut + creneau; y < pied; y++) {
      const eclaire = x % 16 < 5 || (tour && x < 62);
      poser(t, x, y, eclaire ? 4 : 3);
    }
  }
  // Les fenêtres en arc.
  for (const [fx, fy] of [
    [10, 34],
    [30, 30],
    [63, 14],
    [63, 30],
    [84, 36],
  ] as const) {
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 5; x++) {
        const arc = y < 2 && (x === 0 || x === 4);
        if (!arc) poser(t, fx + x, fy + y, 5);
      }
  }
  // La neige sur les sommets des murs.
  for (let x = 0; x < 96; x++)
    for (let y = 0; y < pied; y++)
      if (lire(t, x, y) !== 0) {
        poser(t, x, y, 2);
        break;
      }
  return t;
}

/** Les lignes du sol où l'on marche : du haut (le lointain) jusqu'en bas de l'écran. */
export const SOL = { haut: LIGNES.horizon, l: 512 } as const;

/**
 * Le sol est fait de lanières d'herbe, comme sur l'Amiga : chacune défile d'un bloc, à sa vitesse, plus vite vers le bas.
 * `haut` : sa première ligne à l'écran ; `brins` : de combien ses brins dépassent sur la lanière du dessus ;
 * `fond` : sa teinte d'herbe. On marche sur la troisième, à la vitesse 1.
 * Chacune avance d'un pixel tous les 7, 6, 5, 4, 3 et 2 crans (CRANS) : des cadences régulières, sur l'horloge commune.
 * La dernière va du même pas que le premier plan, dont les herbes et les crayons ont le pied en bas de l'écran.
 */
export const LANIERES = [
  { haut: 190, vitesse: tousLes(7), brins: 2, fond: 8 },
  { haut: 194, vitesse: tousLes(6), brins: 2, fond: 9 },
  { haut: 199, vitesse: 1, brins: 3, fond: 9 },
  { haut: 213, vitesse: tousLes(4), brins: 5, fond: 10 },
  { haut: 225, vitesse: tousLes(3), brins: 7, fond: 10 },
  { haut: 239, vitesse: tousLes(2), brins: 9, fond: 11 },
] as const;

/**
 * Le sol où l'on marche : six lanières d'herbe, du lointain jusqu'à nous. Sur chacune, des brins qui dépassent en haut,
 * le givre au bout, et des plaques de neige posées dans l'herbe (c'est là que Peter prend ses boules).
 */
export function sol(): Bande[] {
  const l = SOL.l;
  return LANIERES.map((n, rang) => {
    const bas = rang + 1 < LANIERES.length ? LANIERES[rang + 1].haut : 256;
    const hh = bas - n.haut;
    const t = toile(l, n.brins + hh);
    const h = hasardFixe(31 + rang);
    const clair = Math.min(11, n.fond + 1);
    const sombre = Math.max(8, n.fond - 1);
    // L'herbe : plus sombre en bas (les brins de la lanière suivante lui font de l'ombre), des brins plus clairs çà et là.
    for (let y = 0; y < hh; y++)
      for (let u = 0; u < l; u++) {
        const q = y / hh;
        let k: number = n.fond;
        if (q > 0.6 && bayer(u, y) < (q - 0.6) * 2) k = sombre;
        else if (q < 0.3 && bayer(u, y) < 0.3 - q) k = clair;
        t.px[(n.brins + y) * l + u] = k;
      }
    for (let i = 0; i < l * hh * 0.07; i++) {
      const u = Math.floor(h() * l);
      const y = Math.floor(h() * hh);
      const long = 1 + Math.floor(h() * Math.min(3, 1 + rang));
      for (let j = 0; j < long; j++) if (y - j >= 0) t.px[(n.brins + y - j) * l + u] = clair;
    }
    // Les plaques de neige, aplaties par la distance : claires dessus, bleues dessous, le bord qui s'effrange.
    const grandeur = 0.55 + rang * 0.3;
    const neige = rang < 2 ? [3, 4, 5] : rang < 4 ? [1, 2, 4] : [1, 2, 3];
    let x = h() * 40;
    while (x < l - 10) {
      const rx = (10 + h() * 26) * grandeur * (rang === 2 ? 1.3 : 1);
      const ry = Math.max(1.2, hh * (0.2 + h() * 0.22));
      const cy = n.brins + ry + 1 + h() * Math.max(0, hh - 2 * ry - 2);
      ellipse(t, x + rx, cy, rx, ry, (u, v, px, py) => {
        const d = u * u + v * v;
        if (d > 0.7 && bayer(px, py) < (d - 0.7) * 3) return 0;
        if (v < -0.25) return neige[0];
        return v > 0.45 && bayer(px, py) < 0.6 ? neige[2] : neige[1];
      });
      x += rx * 2 + (16 + h() * 60) * grandeur;
    }
    // Les brins du haut, qui dépassent sur la lanière du dessus : par touffes, le bout sous la lune, parfois givré.
    for (let u = 0; u < l; u++) {
      const touffe = 0.5 + 0.3 * Math.sin((TOUR * 9 * u) / l + rang) + 0.2 * Math.sin((TOUR * 23 * u) / l + rang * 2.1);
      const long = Math.round(n.brins * Math.max(0, Math.min(1, touffe * 0.6 + h() * 0.6)));
      for (let j = 0; j < long; j++) t.px[(n.brins - 1 - j) * l + u] = j === long - 1 ? (h() < 0.22 ? 13 : 12) : clair;
    }
    // Quelques brins percent la neige, et de rares cailloux.
    for (let i = 0; i < l * 0.12; i++) {
      const u = Math.floor(h() * l);
      const y = n.brins + 1 + Math.floor(h() * (hh - 1));
      if (t.px[y * l + u] <= 5) {
        t.px[y * l + u] = clair;
        if (rang > 2) t.px[(y - 1) * l + u] = 12;
      }
    }
    for (let i = 0; i < 5 + rang; i++) {
      const u = Math.floor(h() * (l - 3));
      const y = n.brins + 1 + Math.floor(h() * (hh - 1));
      for (let j = 0; j <= Math.min(2, rang >> 1); j++) t.px[y * l + u + j] = 7;
    }
    return { toile: t, haut: n.haut - n.brins, parallaxe: n.vitesse };
  });
}

// ---------- Le ciel : les nuages ----------

/** Une bande de nuages : elle défile avec la caméra (très peu) et dérive toute seule, de `derive` 256es de pixel par pas. */
export interface Nuages extends Bande {
  derive: number;
}

/**
 * Les nuages, en trois bandes, comme sur l'Amiga : les plus hauts sont gros et filent vite, les plus bas sont minces et lents.
 * Le dessous est plat, le dessus bosselé, éclairé par la lune.
 */
export function nuages(): Nuages[] {
  const plans = [
    { haut: 0, h: 34, l: 640, rx: 30, ry: 22, trou: 110, parallaxe: 0.05, derive: 40, graine: 21 },
    { haut: 32, h: 20, l: 512, rx: 20, ry: 12, trou: 80, parallaxe: 0.035, derive: 24, graine: 22 },
    { haut: 51, h: 11, l: 448, rx: 13, ry: 6, trou: 56, parallaxe: 0.02, derive: 12, graine: 23 },
  ];
  return plans.map((p) => {
    const t = toile(p.l, p.h);
    const h = hasardFixe(p.graine);
    const base = p.h - 3;
    const sommet = new Float32Array(p.l);
    let x = h() * p.trou;
    while (x < p.l - p.rx * 3) {
      // Un nuage : des bosses côte à côte, les plus hautes au milieu.
      const bosses = 3 + Math.floor(h() * 4);
      for (let b = 0; b < bosses; b++) {
        const milieu = 1 - Math.abs((b + 0.5) / bosses - 0.5) * 1.3;
        const rx = p.rx * (0.5 + h() * 0.4);
        const ry = Math.min(base, p.ry * milieu * (0.6 + h() * 0.4));
        const cx = x + b * p.rx * 0.62 + h() * 4;
        for (let dx = -Math.ceil(rx); dx <= rx; dx++) {
          const u = (((Math.round(cx) + dx) % p.l) + p.l) % p.l;
          const s = ry * Math.sqrt(Math.max(0, 1 - (dx * dx) / (rx * rx)));
          if (s > sommet[u]) sommet[u] = s;
        }
      }
      x += bosses * p.rx * 0.62 + p.rx + p.trou * (0.3 + h());
    }
    for (let u = 0; u < p.l; u++) {
      const s = sommet[u];
      if (s < 0.8) continue;
      for (let y = Math.round(base - s); y <= base; y++) {
        const duHaut = y - (base - s);
        const duBas = base - y;
        const k = duHaut < 1 + bayer(u, y) * (p.ry * 0.22) ? 3 : duBas < s * 0.3 + bayer(u, y) * 2 ? 1 : 2;
        if (y >= 0) t.px[y * p.l + u] = k;
      }
      // Le ventre du nuage : une ligne de plus, là où il est épais.
      if (s > 3) t.px[(base + 1) * p.l + u] = 1;
      if (s > p.ry * 0.6 && bayer(u, 0) < 0.5) t.px[(base + 2) * p.l + u] = 1;
    }
    return { toile: t, haut: p.haut, parallaxe: p.parallaxe, derive: p.derive };
  });
}

// ---------- Le puits ----------

/** La toile du puits : ses pieds sur la dernière ligne, son milieu à `x` ; sa lanterne à (`lx`, `ly`). */
export const PUITS_TOILE = { l: 34, h: 38, x: 17, lx: 17, ly: 18 } as const;

/** Un puits de pierre sous son petit toit enneigé. Une lanterne allumée pend à la place du seau : on le voit de loin. */
export function puits(): Toile {
  const t = toile(PUITS_TOILE.l, PUITS_TOILE.h);
  // Le toit : deux pans de bois, la neige épaisse dessus.
  for (let y = 1; y <= 9; y++) {
    const d = 1 + (y - 1) * 1.75;
    for (let x = Math.floor(17 - d); x <= Math.ceil(16 + d); x++) poser(t, x, y, y >= 8 ? 4 : x > 20 && bayer(x, y) < 0.45 ? 7 : 6);
  }
  poser(t, 16, 0, 6);
  poser(t, 17, 0, 6);
  // Les deux montants, la traverse, la corde.
  for (const mx of [8, 24]) {
    rectangle(t, mx, 10, 2, 14, 5);
    rectangle(t, mx + 1, 10, 1, 14, 4);
  }
  rectangle(t, 8, 11, 18, 1, 4);
  rectangle(t, 17, 12, 1, 3, 10);
  // La lanterne : son chapeau, son verre, sa flamme.
  rectangle(t, 15, 15, 5, 1, 4);
  rectangle(t, 15, 16, 5, 5, 8);
  rectangle(t, 16, 17, 3, 3, 9);
  rectangle(t, 15, 21, 5, 1, 4);
  // La margelle ronde : des rangs de pierres, le côté gauche sous la lune.
  for (let y = 24; y < 38; y++)
    for (let x = 5; x <= 28; x++) {
      const rang = (y - 24) >> 2;
      const joint = (y - 24) % 4 === 3 || (x + rang * 3) % 6 === 0;
      poser(t, x, y, joint ? 1 : x < 10 ? 3 : x > 24 ? 1 : 2);
    }
  // Le bord de la margelle et sa neige.
  rectangle(t, 4, 23, 26, 2, 3);
  rectangle(t, 5, 22, 24, 1, 6);
  for (let x = 4; x < 30; x++) if (bayer(x, 23) < 0.6) poser(t, x, 23, x > 20 ? 7 : 6);
  // La neige au pied.
  for (let x = 2; x < 32; x++) if (x < 6 || x > 27 || bayer(x, 37) < 0.5) poser(t, x, 37, 6);
  return t;
}

/** Le premier plan : de hautes herbes gelées, des piquets coiffés de neige, une congère. Il passe devant tout. */
export function premierPlan(): Bande {
  const l = 1024;
  const haut = 164;
  const t = toile(l, 256 - haut);
  const h = hasardFixe(13);
  // La congère du bas, à la crête qui ondule.
  for (let u = 0; u < l; u++) {
    const crete = t.h - 12 + Math.round(3 * Math.sin((TOUR * 6 * u) / l) + 2 * Math.sin((TOUR * 17 * u) / l + 1));
    for (let y = crete; y < t.h; y++) t.px[y * l + u] = y - crete < 2 ? 8 : 7;
  }
  // Les piquets, de loin en loin, et le fil qui les relie (un peu tombant).
  let x = 40;
  const piquets: number[] = [];
  while (x < l - 60) {
    piquets.push(x);
    x += 240 + Math.floor(h() * 110);
  }
  for (const px of piquets) {
    const sommet = 14 + Math.floor(h() * 14);
    for (let y = sommet; y < t.h; y++) for (let i = 0; i < 5; i++) poser(t, px + i, y, i === 4 || i === 0 ? 5 : 4);
    // La neige sur le piquet.
    rectangle(t, px - 1, sommet - 2, 7, 2, 6);
    poser(t, px + 1, sommet - 3, 6);
    poser(t, px + 2, sommet - 3, 6);
    poser(t, px + 3, sommet - 3, 6);
  }
  // Les herbes gelées, en touffes.
  for (let n = 0; n < 120; n++) {
    const cx = Math.floor(h() * l);
    const tiges = 3 + Math.floor(h() * 8);
    for (let s = 0; s < tiges; s++) {
      const bx = cx + Math.floor((h() - 0.5) * 10);
      const hauteur = 8 + Math.floor(h() * 26);
      const penche = (h() - 0.5) * 0.5;
      const pied = t.h - 8;
      for (let y = 0; y < hauteur; y++) {
        const xx = bx + Math.round(penche * y);
        poser(t, xx, pied - y, y > hauteur - 3 ? 3 : s % 2 ? 1 : 2);
      }
    }
  }
  return { toile: t, haut, parallaxe: PARALLAXE.avant };
}

// ---------- Le dinosaure ----------

/** La toile du dinosaure : son point d'appui (le milieu de la bulle, sous les pieds) est à `DINO_X`, les pieds sur la dernière ligne. */
export const DINO_TOILE = { l: 124, h: 82, x: 56 } as const;

export interface PoseDuDinoDessinee {
  toile: Toile;
  /** Le milieu de la bulle de verre, dans la toile. */
  bulleX: number;
  bulleY: number;
}

/** Ce qui change d'une pose du dinosaure à l'autre. */
interface Allure {
  /** La phase de la marche, de 0 à 1 ; −1 : il ne marche pas. */
  phase: number;
  /** De combien le corps descend (il se lève, il se couche). */
  basse: number;
  /** L'arrière descend encore de ceci (assis). */
  arriere: number;
  /** La bouche ouverte, de 0 à 1 (le bâillement). */
  bouche: number;
  /** La tête : levée (le bâillement), d'ordinaire, ou posée dans la neige (couché, en rond). */
  tete: 'levee' | 'droite' | 'posee';
  /** Les yeux fermés (il dort). */
  dort: boolean;
}

const RAYON_DE_LA_BULLE = 10;
export { RAYON_DE_LA_BULLE };

function dessinerLeDino(a: Allure): PoseDuDinoDessinee {
  const { l, h } = DINO_TOILE;
  const t = toile(l, h);
  const pied = h - 1;
  const cx = DINO_TOILE.x;
  const dessus = a.basse;
  // La pente du dos : l'arrière plus bas quand il s'assoit.
  const pente = (x: number) => (a.arriere * Math.max(0, Math.min(1, (cx + 20 - x) / 50)));

  // Les pattes : celles du fond d'abord (plus sombres), puis le corps, puis celles de devant.
  const pattes = [
    { x: cx - 14, fond: true, decalage: 0.5 },
    { x: cx + 20, fond: true, decalage: 0 },
    { x: cx - 22, fond: false, decalage: 0 },
    { x: cx + 12, fond: false, decalage: 0.5 },
  ];
  const patte = (p: (typeof pattes)[number]) => {
    const haut = 60 + dessus + pente(p.x);
    if (haut > pied - 3) {
      // Repliée sous lui : seulement le bout du pied.
      rectangle(t, p.x - 4, pied - 2, 9, 3, p.fond ? 13 : 2);
      return;
    }
    const swing = a.phase < 0 ? 0 : Math.sin(TOUR * (a.phase + p.decalage));
    const dx = swing * 4;
    const leve = a.phase < 0 ? 0 : Math.max(0, Math.cos(TOUR * (a.phase + p.decalage))) * 2.5;
    const bas = pied - leve;
    for (let y = Math.floor(haut); y <= bas; y++) {
      const q = (y - haut) / Math.max(1, bas - haut);
      const x0 = Math.round(p.x - 3 + dx * q);
      for (let i = 0; i < 7; i++) poser(t, x0 + i, y, p.fond ? 13 : i < 2 ? 4 : i > 4 ? 2 : 3);
    }
    // Le pied, un peu plus large, et ses trois ongles clairs.
    const xp = Math.round(p.x - 4 + dx);
    for (let i = 0; i < 9; i++) poser(t, xp + i, bas, p.fond ? 13 : 2);
    if (!p.fond) for (const o of [1, 4, 7]) poser(t, xp + o, bas, 5);
  };
  for (const p of pattes) if (p.fond) patte(p);

  // La queue : épaisse au corps, fine au bout ; elle se balance à la marche, ou s'enroule dans la neige.
  const balance = a.phase < 0 ? 0 : Math.sin(TOUR * a.phase) * 2;
  const corpsDroite = (_u: number, v: number) => (v < -0.45 ? 4 : v < 0.25 ? 3 : 2);
  if (a.tete === 'posee')
    courbe(t, [cx - 26, 58 + dessus + a.arriere], [cx - 50, pied - 2], [cx - 10, pied - 2], 8, 2.5, corpsDroite);
  else courbe(t, [cx - 26, 56 + dessus + a.arriere], [cx - 46, 58 + dessus + a.arriere], [cx - 54, 70 + balance + dessus * 0.4], 9, 2, corpsDroite);

  // Le corps : un gros ovale, le ventre clair, des taches sombres sur le dos.
  for (let y = 36; y < pied; y++)
    for (let x = cx - 32; x <= cx + 32; x++) {
      const u = (x - cx) / 31;
      const v = (y - (54 + dessus + pente(x))) / 14;
      if (u * u + v * v > 1) continue;
      let k = v < -0.55 ? 4 : v < 0.2 ? 3 : 2;
      if (v > 0.35 && Math.abs(u) < 0.7) k = 5;
      // Les taches du jouet.
      const tx = (x - cx + 40) % 13;
      const ty = (y + 3) % 9;
      if (v < 0.1 && v > -0.85 && tx < 3 && ty < 2) k = 2;
      poser(t, x, y, k);
    }

  // Le cou et la tête.
  const neck: [readonly [number, number], readonly [number, number], readonly [number, number]] =
    a.tete === 'posee'
      ? [
          [cx + 26, 52 + dessus],
          [cx + 44, 60 + dessus],
          [cx + 50, pied - 6],
        ]
      : a.tete === 'levee'
        ? [
            [cx + 26, 50 + dessus],
            [cx + 40, 40 + dessus],
            [cx + 44, 18 + dessus],
          ]
        : [
            [cx + 26, 50 + dessus],
            [cx + 42, 44 + dessus],
            [cx + 46, 24 + dessus],
          ];
  courbe(t, neck[0], neck[1], neck[2], 7.5, 5, (u, v) => (u < -0.3 || v < -0.6 ? 4 : u > 0.5 ? 2 : 3));
  const [tx, ty] = neck[2];
  // La tête, le museau vers la droite.
  ellipse(t, tx + 6, ty - 1, 10, 6.5, (_u, v) => (v < -0.4 ? 4 : v > 0.5 ? 2 : 3));
  // L'œil : ouvert (un point noir et sa lumière), ou fermé (un trait).
  if (a.dort) {
    poser(t, tx + 6, ty - 3, 1);
    poser(t, tx + 7, ty - 2, 1);
    poser(t, tx + 8, ty - 2, 1);
  } else {
    rectangle(t, tx + 6, ty - 4, 3, 3, 7);
    rectangle(t, tx + 7, ty - 3, 2, 2, 6);
  }
  // La narine, et la bouche : un sourire, ou grande ouverte quand il bâille.
  poser(t, tx + 14, ty - 2, 2);
  if (a.bouche > 0) {
    const ouverte = Math.round(a.bouche * 5);
    for (let j = 0; j <= ouverte; j++) for (let i = 0; i < 9 - j; i++) poser(t, tx + 7 + i + j, ty + 2 + j, j === 0 || j === ouverte ? 1 : 8);
  } else for (let i = 0; i < 7; i++) poser(t, tx + 8 + i, ty + 2 - (i > 4 ? 1 : 0), 1);

  // Les pattes de devant, par-dessus le corps.
  for (const p of pattes) if (!p.fond) patte(p);

  // La capsule d'argent sur le dos, ses deux petites tuyères à l'arrière.
  const coque = 42 + dessus + pente(cx);
  ellipse(t, cx, coque, 17, 6, (_u, v) => (v < -0.3 ? 11 : v < 0.4 ? 10 : 9));
  rectangle(t, cx - 21, coque - 2, 4, 3, 12);
  rectangle(t, cx - 21, coque + 2, 4, 3, 12);
  rectangle(t, cx - 18, coque - 1, 2, 5, 9);

  contour(t, 1);
  return { toile: t, bulleX: cx, bulleY: coque - 7 };
}

/** Les poses du dinosaure, faites une fois. */
export interface PosesDuDino {
  /** La marche, en six poses. */
  marche: PoseDuDinoDessinee[];
  /** Il se lève, en quatre temps (du couché au debout). */
  leve: PoseDuDinoDessinee[];
  /** Le bâillement : la bouche qui s'ouvre, en trois temps. */
  baille: PoseDuDinoDessinee[];
  assis: PoseDuDinoDessinee;
  couche: PoseDuDinoDessinee;
}

export function posesDuDino(): PosesDuDino {
  const base: Allure = { phase: -1, basse: 0, arriere: 0, bouche: 0, tete: 'droite', dort: false };
  return {
    marche: [0, 1, 2, 3, 4, 5].map((i) => dessinerLeDino({ ...base, phase: i / 6 })),
    leve: [12, 8, 4, 1].map((basse) => dessinerLeDino({ ...base, basse })),
    baille: [0.35, 0.7, 1].map((bouche) => dessinerLeDino({ ...base, tete: 'levee', bouche })),
    assis: dessinerLeDino({ ...base, arriere: 9, basse: 2 }),
    couche: dessinerLeDino({ ...base, basse: 13, tete: 'posee', dort: true }),
  };
}

// ---------- Peter ----------

/** La toile de Peter : 24 × 40, les pieds sur la dernière ligne, le milieu à 12. */
export const PETER_TOILE = { l: 24, h: 40, x: 12 } as const;

interface GesteDePeter {
  /** Les jambes : de −1 à 1, l'écart du pas. */
  pas: number;
  /** La main de devant (le bras qui lance), en pixels de la toile. */
  main: readonly [number, number];
  /** Une boule dans la main. */
  boule: boolean;
  /** Baissé : le haut du corps descend de ceci. */
  baisse: number;
  /** Le petit rebond de la marche. */
  rebond: number;
}

function dessinerPeter(g: GesteDePeter): Toile {
  const t = toile(PETER_TOILE.l, PETER_TOILE.h);
  const b = g.baisse + g.rebond;
  // La lanterne, dans la main de derrière, et le bras qui la tient.
  const lx = 6 + Math.round(-g.pas);
  rectangle(t, 9, 17 + b, 2, 8, 5);
  poser(t, 8, 25 + b, 11);
  rectangle(t, lx, 26 + b, 4, 1, 10);
  rectangle(t, lx, 27 + b, 4, 4, 9);
  rectangle(t, lx, 31 + b, 4, 1, 10);
  // Les jambes et les bottes.
  const jambes = g.baisse > 0 ? 4 : 7;
  for (const [ecart, k] of [
    [-g.pas, 7],
    [g.pas, 7],
  ] as const) {
    const x0 = 10 + Math.round(ecart * 2);
    for (let y = 0; y < jambes; y++) rectangle(t, x0 + Math.round((ecart * y) / 3), 30 + b - (g.baisse > 0 ? 0 : 0) + y, 3, 1, k);
    rectangle(t, x0 + Math.round((ecart * jambes) / 3) - (ecart > 0 ? 0 : 1), PETER_TOILE.h - 3, 4, 3, 8);
  }
  // Le manteau.
  for (let y = 15; y < 31; y++) {
    const evase = y > 25 ? 1 : 0;
    for (let x = 8 - evase; x <= 15 + evase; x++) poser(t, x, y + b, x < 10 ? 5 : 4);
  }
  // L'écharpe, son bout qui pend derrière.
  rectangle(t, 8, 14 + b, 8, 2, 6);
  rectangle(t, 7, 16 + b, 2, 5, 6);
  // La tête, les cheveux derrière, l'œil.
  rectangle(t, 9, 7 + b, 7, 7, 2);
  rectangle(t, 9, 7 + b, 2, 6, 1);
  poser(t, 14, 9 + b, 1);
  poser(t, 16, 11 + b, 2);
  // Le bonnet et son pompon.
  rectangle(t, 8, 3 + b, 9, 4, 3);
  rectangle(t, 9, 2 + b, 7, 1, 3);
  rectangle(t, 11, 0 + b, 3, 2, 13);
  // Le bras de devant, de l'épaule à la main.
  const [mx, my] = g.main;
  const ex = 13;
  const ey = 16 + b;
  const n = Math.max(Math.abs(mx - ex), Math.abs(my - ey), 1);
  for (let s = 0; s <= n; s++) {
    const x = ex + ((mx - ex) * s) / n;
    const y = ey + ((my - ey) * s) / n;
    poser(t, x, y, 4);
    poser(t, x + 1, y, 5);
  }
  rectangle(t, mx - 1, my - 1, 2, 2, 11);
  if (g.boule) {
    rectangle(t, mx - 1, my - 3, 3, 3, 12);
  }
  contour(t, 1);
  return t;
}

export interface PosesDePeter {
  debout: Toile;
  marche: Toile[];
  lance: Toile[];
  baisse: Toile;
}

export function posesDePeter(): PosesDePeter {
  const g: GesteDePeter = { pas: 0, main: [14, 26], boule: false, baisse: 0, rebond: 0 };
  return {
    debout: dessinerPeter(g),
    marche: [-1, 0, 1, 0].map((pas, i) => dessinerPeter({ ...g, pas, rebond: i % 2, main: [14 - pas * 2, 26 + (i % 2)] })),
    // Le bras en arrière, en haut, puis devant : la boule part.
    lance: [
      dessinerPeter({ ...g, main: [7, 13], boule: true }),
      dessinerPeter({ ...g, main: [13, 5], boule: true }),
      dessinerPeter({ ...g, pas: 0.6, main: [21, 15] }),
    ],
    baisse: dessinerPeter({ ...g, pas: 0.8, baisse: 6, main: [19, 38] }),
  };
}

// ---------- Les ombres ----------

/** Les ombres regardent vers la gauche (elles viennent de la droite) ; l'écran les retourne pour l'autre côté. */
export interface PosesDesOmbres {
  marcheur: Toile[];
  corbeau: { vol: Toile[]; pique: Toile; rase: Toile };
  grand: Toile[];
}

/** Une silhouette à chapeau, le manteau long. `l`, `h` : sa taille ; `pas` : l'écart des jambes. */
function silhouette(l: number, h: number, pas: number, epaule: number): Toile {
  const t = toile(l, h);
  const m = l / 2;
  const s = h / 40;
  // Le chapeau : un bord large, une calotte.
  rectangle(t, Math.round(m - 7 * s), Math.round(6 * s), Math.round(14 * s) + 1, Math.max(1, Math.round(s)), 1);
  rectangle(t, Math.round(m - 4 * s), 0, Math.round(8 * s) + 1, Math.round(6 * s), 1);
  // La tête et les yeux pâles (ils regardent à gauche).
  rectangle(t, Math.round(m - 3 * s), Math.round(7 * s), Math.round(6 * s) + 1, Math.round(5 * s), 1);
  poser(t, Math.round(m - 2 * s), Math.round(9 * s), 3);
  poser(t, Math.round(m), Math.round(9 * s), 3);
  // Le manteau, qui s'évase.
  const haut = Math.round(12 * s);
  const bas = Math.round(33 * s);
  for (let y = haut; y < bas; y++) {
    const q = (y - haut) / (bas - haut);
    const d = epaule * s + q * 2.5 * s;
    for (let x = Math.round(m - d); x <= Math.round(m + d); x++) poser(t, x, y, x === Math.round(m - d) ? 2 : 1);
  }
  // Les jambes.
  for (let y = bas; y < h; y++) {
    const q = (y - bas) / (h - bas);
    rectangle(t, Math.round(m - 3 * s - pas * q * 2 * s), y, Math.max(2, Math.round(2 * s)), 1, 1);
    rectangle(t, Math.round(m + 1 * s + pas * q * 2 * s), y, Math.max(2, Math.round(2 * s)), 1, 1);
  }
  return t;
}

/** Le corbeau, une ombre lui aussi (avec son petit chapeau). `ailes` : −1 en bas, 1 en haut, 0 repliées. */
function corbeau(ailes: number, penche: number): Toile {
  const t = toile(24, 16);
  ellipse(t, 13, 8 + penche, 6, 3, () => 1);
  ellipse(t, 6, 7, 3, 2.5, () => 1);
  // Le bec, vers la gauche ; l'œil pâle.
  poser(t, 2, 7, 1);
  poser(t, 3, 7, 1);
  poser(t, 1, 8, 1);
  poser(t, 5, 6, 3);
  // Le petit chapeau.
  rectangle(t, 4, 4, 5, 1, 1);
  rectangle(t, 5, 2, 3, 2, 1);
  // La queue.
  for (let i = 0; i < 4; i++) rectangle(t, 18 + i, 8 + penche + (i >> 1), 1, 2, 1);
  // Les ailes.
  if (ailes === 0) for (let i = 0; i < 8; i++) poser(t, 10 + i, 7 + penche - (i >> 2), 2);
  else
    for (let i = 0; i < 9; i++) {
      const y = 7 - ailes * Math.round((i < 5 ? i : 9 - i) * 1.3);
      rectangle(t, 9 + i, Math.min(y, 7), 1, Math.abs(7 - y) + 1, i === 4 ? 2 : 1);
    }
  return t;
}

export function posesDesOmbres(): PosesDesOmbres {
  return {
    marcheur: [-1, 0, 1, 0].map((pas) => silhouette(20, 40, pas, 4)),
    corbeau: { vol: [corbeau(1, 0), corbeau(-1, 0)], pique: corbeau(0, 2), rase: corbeau(-0.5, 0) },
    grand: [-1, 0, 1, 0].map((pas) => silhouette(40, 56, pas, 9)),
  };
}

// ---------- Le bonhomme de neige ----------

export function bonhomme(): Toile {
  const t = toile(16, 40);
  const boule = (cy: number, r: number) => ellipse(t, 8, cy, r, r, (u, v) => (u + v > 0.7 ? 2 : 1));
  boule(32, 7.5);
  boule(21, 5.5);
  boule(12, 4.5);
  // Le chapeau, l'écharpe, les yeux, la carotte, les boutons.
  rectangle(t, 4, 7, 9, 1, 6);
  rectangle(t, 5, 2, 7, 5, 6);
  rectangle(t, 3, 16, 10, 2, 5);
  rectangle(t, 10, 18, 2, 4, 5);
  poser(t, 7, 11, 3);
  poser(t, 10, 11, 3);
  rectangle(t, 12, 12, 3, 1, 4);
  poser(t, 9, 20, 3);
  poser(t, 9, 23, 3);
  poser(t, 9, 30, 3);
  contour(t, 2);
  return t;
}

/** Le tas de neige qui reste du bonhomme. */
export function tasDeNeige(): Toile {
  const t = toile(16, 40);
  ellipse(t, 8, 37, 8, 3.5, (u, v) => (u + v > 0.6 ? 2 : 1));
  poser(t, 6, 36, 4);
  return t;
}
