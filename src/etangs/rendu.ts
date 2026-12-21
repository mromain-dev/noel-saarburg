/**
 * L'image des étangs en isométrique (docs/etangs.md, « L'écran ») : un petit monde de cases en losange posé
 * dans la nuit, comme les jeux isométriques de l'Amiga. Sans Phaser.
 *
 * - **Le fond de chaque tableau se fait une fois** (à la première visite) : le ciel, la lune, puis chaque case
 *   en bloc, ses deux tranches et son dessus, posés point par point avec un tampon de profondeur ; puis le décor.
 *   Les traits des patins s'y ajoutent au fur et à mesure, jamais effacés : à la fin, on les voit tous.
 * - **Chaque image** recopie ce fond, puis pose par-dessus, en respectant la profondeur : les ombres, les étoiles,
 *   Peter et sa lanterne, l'enfant, la neige qui vole, la neige qui tombe, et le bandeau des étoiles en bas.
 * - **La fin** : la vue s'élève, les trois tableaux ensemble, réduits, avec tous les traits des patins ;
 *   les étoiles remontent au ciel.
 *
 * Les matières (glace, neige, bois, pierre) sont dessinées par code, ou prises des images de Gemini quand elles sont
 * là (docs/prompts-gemini.md, partie Z). Rien n'est jeté dans ce qui tourne à chaque image.
 * Couleurs : de petites palettes, tramées ; le pixel art reste sous 256 couleurs par ligne.
 * Les effets (la lueur de la lanterne, la neige qui tombe) se coupent avec `effets: false`, pour compter le pixel art seul.
 */

import { type Travail, dUnTrait } from '../core/preparation';
import { H, PAS, W } from '../config';
import { bayer } from '../gfx/palette';
import { type Case, type Matiere, type NomDeDecor, type Tableau, caseDu, hauteurDansLaCase } from './carte';
import { DUREE_DE_LA_FIN, type EtatDesEtangs, FINESSE, FLOCONS, TRAITS_L, lireLesTraitsNeufs } from './etat';
import { ETOILES_TOTAL } from './etoiles';
import { tourDeLaPirouette } from './glisse';
import { DIAGONALES, type ImagesDesEtangs, type LutinEnImage, type MatieresEnImages, type NomDeMatiere } from './images';
import { BANDEAU, COLONNES, DEMI_H, DEMI_L, MARCHE, ORIGINE_X, ORIGINE_Y, RANGEES, ecranX, ecranY } from './iso';

/** Une couleur 0xrrggbb en un mot de tampon RGBA lu en 32 bits (petit-boutiste). */
export function couleur(n: number): number {
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | ((n >>> 16) & 255)) >>> 0;
}

const liste = (l: readonly number[]) => l.map(couleur);

/** Les palettes des étangs, la nuit claire (les mêmes codes que les prompts de la partie Z). */
export const TEINTES = {
  glace: [0x10264a, 0x1d3f7a, 0x24508f, 0x2e63a6, 0x3a78bc, 0x5a98d4, 0x8cc0ec, 0xc8e4fa],
  neige: [0x6c7cb8, 0x8e9cc8, 0xaab8e0, 0xc6d0ec, 0xdde4f6, 0xeeeeff, 0xffffff],
  bois: [0x3a2210, 0x4e3018, 0x6e4626, 0x8a5a32, 0xa8723f, 0xc89058],
  pierre: [0x232a40, 0x323a54, 0x48546f, 0x5f687c, 0x737d92, 0x8a94a8, 0xa8b0c2],
  terre: [0x141020, 0x1e1a2c, 0x2a2438, 0x3a3048],
  ciel: [0x03050f, 0x060a1c, 0x0a1028, 0x0e1634, 0x121c40, 0x16224c],
  lune: [0x8a96c0, 0xc6d0ec, 0xeef0ff, 0xfffbe8],
  etoile: [0x8a5418, 0xd08a2a, 0xf5c451, 0xfff4b0, 0xffffff],
  sapin: [0x0b1c2c, 0x143040, 0x1e4650],
  bandeau: [0x070c1e, 0x0c1530, 0x14224a, 0x2a3a6a, 0xa8762c, 0xf5c451],
  /** La terre brune du socle, en couches (comme la maquette, Z0). */
  brun: [0x22160f, 0x342216, 0x4a301c, 0x5e3e24, 0x7a5432],
  /** Le halo de la lune, tramé sur le ciel. */
  halo: [0x18224e, 0x202d60, 0x2a3a72],
} as const;

const GLACE = liste(TEINTES.glace);
const NEIGE = liste(TEINTES.neige);
const BOIS = liste(TEINTES.bois);
const PIERRE = liste(TEINTES.pierre);
const TERRE = liste(TEINTES.terre);
const CIEL = liste(TEINTES.ciel);
const LUNE = liste(TEINTES.lune);
const ETOILE = liste(TEINTES.etoile);
const SAPIN = liste(TEINTES.sapin);
const BANDE = liste(TEINTES.bandeau);
const BRUN = liste(TEINTES.brun);
const HALO = liste(TEINTES.halo);
const RAYURE = couleur(0xb8dcf8);
const RAYURE_CLAIRE = couleur(0xe4f2ff);

/** Le ciel, au loin : rien n'y est posé (le tampon de profondeur y vaut cela). */
const LOIN = -1e9;

/** La lune, en haut à droite. */
const LUNE_X = 404;
const LUNE_Y = 34;
const LUNE_R = 11;
/** Les mers de la lune : x, y, rayon (depuis son centre). */
const MERS = [-4, -2, 2.6, 3, 2, 1.8, 1, -6, 1.4, -2, 5, 1.5];

/** Un petit hachage de deux entiers, de 0 à 1. */
function hache(a: number, b: number): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Un bruit doux du monde, de 0 à 1 (des valeurs au hasard aux coins d'une grille, mêlées). */
function bruit(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hache(ix, iy);
  const b = hache(ix + 1, iy);
  const c = hache(ix, iy + 1);
  const d = hache(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Une teinte tramée : `v` choisit entre deux teintes voisines d'une palette, la trame de Bayer les alterne. */
function tramee(teintes: readonly number[], v: number, x: number, y: number): number {
  const max = teintes.length - 1;
  if (v <= 0) return teintes[0];
  if (v >= max) return teintes[max];
  const i = Math.floor(v);
  return v - i > bayer(x, y) ? teintes[i + 1] : teintes[i];
}

/** L'ombre : la couleur assombrie, un peu bleuie. */
function ombre(c: number): number {
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  return ((255 << 24) | (((b * 0.55 + 12) | 0) << 16) | (((g * 0.5) | 0) << 8) | ((r * 0.45) | 0)) >>> 0;
}

/** Ce que la pente change à la lumière du dessus : la lune éclaire ce qui regarde vers la gauche. */
const LUMIERE_DE_PENTE = [0, 0.5, 0.6, -0.6, -0.8];

/** Les poses de l'enfant faites par code (quand les images manquent), 12 × 16. */
const POSES = {
  face: ['.....pp.....', '....bbbb....', '...bbbbbb...', '...hhhhhh...', '...hffffh...', '...feffef...', '....ffff....', '..ssssssss..', '.gmmmmmmmmg.', '.gmmmmmmmmg.', '..mmmmmmmm..', '..MMMMMMMM..', '...jj..jj...', '...jj..jj...', '...kk..kk...', '..lll..lll..'],
  dos: ['.....pp.....', '....bbbb....', '...bbbbbb...', '...hhhhhh...', '...hhhhhh...', '...hhhhhh...', '....hhhh....', '..ssssssss..', '.gmmmsmmmmg.', '.gmmmsmmmmg.', '..mmmmmmmm..', '..MMMMMMMM..', '...jj..jj...', '...jj..jj...', '...kk..kk...', '..lll..lll..'],
  profil: ['....pp......', '....bbbb....', '...bbbbbb...', '...hhhhff...', '...hhhffef..', '...hhhffff..', '....hfff....', '..sssssss...', '.sssmmmmm...', '...mmmmmmg..', '...mmmmmm...', '...MMMMMM...', '....jjj.....', '....jj.j....', '....kk.kk...', '..llllllll..'],
} as const;

const COULEURS_ENFANT: Record<string, number> = {
  b: 0xd23c3c,
  p: 0xeeeeff,
  h: 0xb08850,
  f: 0xf2c6a0,
  e: 0x3a2418,
  s: 0xf5c451,
  m: 0x6a3a9a,
  M: 0x4a2878,
  g: 0xd23c3c,
  j: 0x2a2a4a,
  k: 0x4a2c20,
  l: 0xdfe6f2,
};

function lutinDePose(lignes: readonly string[], miroir: boolean): LutinEnImage {
  const l = lignes[0].length;
  const h = lignes.length;
  const px = new Uint32Array(l * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const ch = lignes[y][miroir ? l - 1 - x : x];
      const c = COULEURS_ENFANT[ch];
      px[y * l + x] = c === undefined ? 0 : couleur(c);
    }
  return { l, h, px };
}

/** Un sapin fait par code, quand les images manquent : des étages de branches chargés de neige. */
function sapinDeCode(hauteur: number, largeur: number): LutinEnImage {
  const l = largeur;
  const h = hauteur;
  const px = new Uint32Array(l * h);
  const tronc = Math.max(2, Math.round(h * 0.12));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < l; x++) {
      const cx = x - (l - 1) / 2;
      let c = 0;
      if (y >= h - tronc) {
        if (Math.abs(cx) < 1.2) c = BOIS[1];
      } else {
        const t = y / (h - tronc);
        const etage = (t * 3) % 1;
        const demi = (0.18 + 0.82 * t) * (0.55 + 0.45 * etage) * (l / 2);
        if (Math.abs(cx) <= demi) {
          const neige = etage < 0.3 || (cx < 0 && etage < 0.5);
          c = neige ? (cx < 0 ? NEIGE[5] : NEIGE[3]) : cx < 0 ? SAPIN[2] : cx > demi * 0.4 ? SAPIN[0] : SAPIN[1];
        }
      }
      px[y * l + x] = c;
    }
  }
  return { l, h, px };
}

/** Un tas fait par code (congère, rocher, buisson), quand les images manquent. */
function tasDeCode(largeur: number, hauteur: number, teintes: readonly number[]): LutinEnImage {
  const px = new Uint32Array(largeur * hauteur);
  for (let y = 0; y < hauteur; y++)
    for (let x = 0; x < largeur; x++) {
      const u = (x - (largeur - 1) / 2) / (largeur / 2);
      const v = (y - (hauteur - 1)) / hauteur;
      if (u * u + v * v > 1) continue;
      const lum = 0.5 - u * 0.6 - v * 0.8;
      px[y * largeur + x] = tramee(teintes, Math.max(0, Math.min(teintes.length - 1, lum * (teintes.length - 1))), x, y);
    }
  return { l: largeur, h: hauteur, px };
}

function decorDeCode(nom: NomDeDecor): LutinEnImage {
  switch (nom) {
    case 'sapin-grand':
      return sapinDeCode(30, 20);
    case 'sapin-petit':
      return sapinDeCode(20, 15);
    case 'sapins-duo':
      return sapinDeCode(24, 20);
    case 'bouleau': {
      const s = sapinDeCode(26, 14);
      for (let i = 0; i < s.px.length; i++) if (s.px[i] && (i % 14 === 6 || i % 14 === 7)) s.px[i] = NEIGE[4];
      return s;
    }
    case 'rocher':
      return tasDeCode(18, 12, [PIERRE[1], PIERRE[3], PIERRE[5], NEIGE[5]]);
    case 'buisson':
      return tasDeCode(16, 12, [SAPIN[0], SAPIN[1], SAPIN[2], NEIGE[4]]);
    case 'souche':
    case 'buches':
    case 'luge':
      return tasDeCode(16, nom === 'luge' ? 8 : 11, [BOIS[0], BOIS[2], BOIS[4], NEIGE[4]]);
    case 'lanterne': {
      // Un poteau de bois et une lanterne allumée, en haut à droite.
      const l = 11;
      const h = 24;
      const px = new Uint32Array(l * h);
      for (let y = 0; y < h; y++) px[y * l + 2] = px[y * l + 3] = BOIS[y < 2 ? 4 : 2];
      for (let x = 2; x < l - 1; x++) px[2 * l + x] = BOIS[3];
      for (let y = 8; y < 13; y++) for (let x = 6; x < 10; x++) px[y * l + x] = y === 8 || y === 12 ? BOIS[0] : couleur(0xffd070);
      return { l, h, px };
    }
    default:
      return tasDeCode(nom === 'congere-longue' ? 24 : 18, 10, [NEIGE[1], NEIGE[3], NEIGE[5]]);
  }
}

/** Les objets du décor presque tout blancs, qui se perdraient sur la neige. */
const BLANCS: ReadonlySet<NomDeDecor> = new Set<NomDeDecor>(['bonhomme', 'congere-ronde', 'congere-longue']);

/**
 * Un cerne d'un pixel autour des parties claires d'une image, sur les côtés et en haut (pas en bas : l'objet reste
 * posé sur la neige). L'image grandit d'un pixel à gauche, à droite et en haut.
 */
function cerne(img: LutinEnImage, teinte: number): LutinEnImage {
  const l = img.l + 2;
  const h = img.h + 1;
  const px = new Uint32Array(l * h);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.l; x++) px[(y + 1) * l + x + 1] = img.px[y * img.l + x];
  const clair = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= img.l || y >= img.h) return false;
    const k = img.px[y * img.l + x];
    return k !== 0 && (k & 255) + ((k >>> 8) & 255) + ((k >>> 16) & 255) > 560;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      if (px[y * l + x]) continue;
      const ix = x - 1;
      const iy = y - 1;
      if (clair(ix - 1, iy) || clair(ix + 1, iy) || clair(ix, iy + 1) || (iy > 0 && clair(ix, iy - 1))) px[y * l + x] = teinte;
    }
  return { l, h, px };
}

/** Le cœur allumé d'une lanterne : le milieu de ses pixels chauds et clairs (le haut de l'image s'il n'y en a pas). */
function flammeDe(img: LutinEnImage): readonly [number, number] {
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.l; x++) {
      const k = img.px[y * img.l + x];
      if (!k) continue;
      const r = k & 255;
      const g = (k >>> 8) & 255;
      const b = (k >>> 16) & 255;
      if (r < 170 || g < 110 || b > r * 0.75) continue;
      sx += x;
      sy += y;
      n++;
    }
  return n ? [sx / n, sy / n] : [img.l / 2, 2];
}

/** Les cinq étoiles qui tournent sur le tableau : 9 × 9, quatre branches et quatre petites, qui scintillent. */
/** Le coin du cadre du bandeau, en haut à gauche (G : or, d : or sombre) ; les trois autres en miroir. */
const COIN = ['GGGGGGG', 'GdddG..', 'GdG.d..', 'GdGG...', 'GG.....', 'G.d....', 'G......'];

const FORME_ETOILE = ['....a....', '....b....', '.c..b..c.', '...bcb...', 'abbcdcbba', '...bcb...', '.c..b..c.', '....b....', '....a....'];

export interface OptionsDuRendu {
  /** Les effets calculés (la lueur, la neige qui tombe) ; faux pour compter le pixel art seul. */
  effets?: boolean;
  /** Les matières prises dans les images (si elles sont là) ; les autres sont dessinées par le code. */
  matieres?: readonly NomDeMatiere[];
}

/**
 * Les matières en images retenues, à l'œil, le 20 décembre 2026 : la neige, le bois et la pierre de Gemini (Z1).
 * La glace reste au code : la fêlure de Gemini se répétait sur chaque case, et le reflet de la lune y faisait du bruit.
 * Les tranches restent au code aussi : la terre brune en couches de la maquette (Z0).
 */
export const MATIERES_CHOISIES: readonly NomDeMatiere[] = ['neige', 'bois', 'pierre'];

export class RenduDesEtangs {
  /** Le fond de chaque tableau (fait à la première visite) et sa profondeur. */
  private readonly fonds: (Uint32Array | null)[];
  private readonly profondeurs: (Float32Array | null)[];
  private readonly ciel = new Uint32Array(W * H);
  private readonly effets: boolean;
  /** Les matières en images à utiliser (celles qui sont là et retenues). */
  private readonly tex: MatieresEnImages;
  private readonly enfantImages: { directions: LutinEnImage[]; pirouette: LutinEnImage[]; pouf: LutinEnImage };
  private readonly decor = new Map<NomDeDecor, LutinEnImage>();
  /** Peter en losange : ses huit images (debout, en marche, par diagonale) et où brille sa lanterne, depuis ses pieds. */
  private readonly peterEnLosange: readonly { img: LutinEnImage; lx: number; ly: number }[] | null;
  /** Où Peter regarde, gardé d'une image à l'autre : il ne se retourne que si l'enfant passe franchement de l'autre côté. */
  private peterVersLaDroite = true;
  private peterVersLeBas = true;
  /** L'enfant file, accroupi : gardé d'une image à l'autre, pour ne pas clignoter au seuil. */
  private enfantFile = false;
  /** Les lanternes des poteaux de chaque tableau, à l'écran : là où leur lueur se pose. */
  private readonly lampes: { x: number; y: number }[][];
  /** La neige qui tombe : des flocons à l'écran, en tableaux faits une fois. */
  private readonly neigeX = new Float32Array(90);
  private readonly neigeY = new Float32Array(90);
  private readonly neigeV = new Float32Array(90);
  private readonly neigeP = new Uint8Array(90);
  /** Le pas où l'enfant est tombé dans la neige (pour la pose assise). */
  private pasDuPouf = -1000;
  private dernierPas = -1;
  private etangDessine = -1;

  constructor(
    private readonly etat: EtatDesEtangs,
    private readonly images?: ImagesDesEtangs,
    options: OptionsDuRendu = {},
  ) {
    this.effets = options.effets ?? true;
    this.tex = {};
    for (const nom of options.matieres ?? MATIERES_CHOISIES) {
      const img = images?.matieres?.[nom];
      if (img) this.tex[nom] = img;
    }
    this.fonds = etat.etangs.map(() => null);
    this.lampes = etat.etangs.map(() => []);
    const pd = images?.peterEnDiagonales;
    this.peterEnLosange = pd
      ? DIAGONALES.flatMap((d) => [pd[d].debout, pd[d].pas]).map((img) => {
          const [fx, fy] = flammeDe(img);
          // La lueur se pose un peu sous la flamme (voir dessiner : + 6), pour éclairer la neige autour.
          return { img, lx: Math.round(fx - img.l / 2), ly: Math.round(fy) - img.h - 1 };
        })
      : null;
    this.profondeurs = etat.etangs.map(() => null);
    const e = images?.enfant;
    if (e) this.enfantImages = e;
    else {
      const face = lutinDePose(POSES.face, false);
      const dos = lutinDePose(POSES.dos, false);
      const droite = lutinDePose(POSES.profil, false);
      const gauche = lutinDePose(POSES.profil, true);
      // Est, sud-est, sud, sud-ouest, ouest, nord-ouest, nord, nord-est (à l'écran).
      this.enfantImages = { directions: [droite, face, face, face, gauche, dos, dos, dos], pirouette: [face, droite, dos, gauche], pouf: face };
    }
    this.peindreLeCiel();
    let h = 1225;
    for (let i = 0; i < this.neigeX.length; i++) {
      h = (Math.imul(h, 1103515245) + 12345) >>> 0;
      this.neigeX[i] = (h >>> 8) % W;
      h = (Math.imul(h, 1103515245) + 12345) >>> 0;
      this.neigeY[i] = (h >>> 8) % H;
      this.neigeP[i] = i % 3;
      this.neigeV[i] = 0.25 + 0.2 * this.neigeP[i];
    }
  }

  /** L'image d'un objet du décor : celle de Gemini, ou celle faite par code. */
  private imageDuDecor(nom: NomDeDecor): LutinEnImage {
    let l = this.decor.get(nom);
    if (!l) {
      const image = this.images?.bords?.[nom];
      // Le blanc sur le blanc : un fin cerne bleuté détache le bonhomme et la congère de la neige.
      l = image ? (BLANCS.has(nom) ? cerne(image, NEIGE[1]) : image) : decorDeCode(nom);
      this.decor.set(nom, l);
    }
    return l;
  }

  // --- Le fond -------------------------------------------------------------------------------------------

  /** Le ciel de nuit : un dégradé par bandes tramées, des étoiles, la lune. Commun aux trois tableaux. */
  private peindreLeCiel(): void {
    const c = this.ciel;
    for (let y = 0; y < H; y++) {
      const v = (y / H) * (CIEL.length - 1) * 1.15;
      for (let x = 0; x < W; x++) c[y * W + x] = tramee(CIEL, v, x, y);
    }
    for (let i = 0; i < 160; i++) {
      const x = Math.floor(hache(i, 7) * W);
      const y = Math.floor(hache(i, 11) * (H - BANDEAU));
      c[y * W + x] = hache(i, 13) > 0.8 ? LUNE[2] : LUNE[0];
    }
    // Le halo : trois anneaux tramés, de plus en plus clairs vers la lune.
    const HALO_R = LUNE_R + 18;
    for (let y = -HALO_R; y <= HALO_R; y++)
      for (let x = -HALO_R; x <= HALO_R; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (d > HALO_R || d <= LUNE_R) continue;
        const v = ((HALO_R - d) / (HALO_R - LUNE_R)) * 3;
        const k = Math.floor(v);
        const i = (LUNE_Y + y) * W + LUNE_X + x;
        if (v - k > bayer(x, y)) c[i] = HALO[Math.min(2, k)];
        else if (k > 0) c[i] = HALO[k - 1];
      }
    for (let y = -LUNE_R - 3; y <= LUNE_R + 3; y++)
      for (let x = -LUNE_R - 3; x <= LUNE_R + 3; x++) {
        const d = Math.sqrt(x * x + y * y);
        const i = (LUNE_Y + y) * W + LUNE_X + x;
        if (d <= LUNE_R) {
          // Quatre mers rondes, posées à la main ; le bord en bas à droite, dans l'ombre.
          let creux = false;
          for (let k = 0; k < MERS.length; k += 3) {
            const mx = x - MERS[k];
            const my = y - MERS[k + 1];
            if (mx * mx + my * my <= MERS[k + 2] * MERS[k + 2]) creux = true;
          }
          const bord = -x * 0.5 - y * 0.6 + LUNE_R * 0.3;
          const ombre = x * 0.6 + y * 0.5 > LUNE_R * 0.72 && bayer(x, y) < 0.35;
          c[i] = ombre ? LUNE[1] : creux ? LUNE[1] : bord > 2 ? LUNE[3] : LUNE[2];
        }
      }
  }

  /** La couleur du dessus d'une case en un point (X, Y : dans le tableau ; px, py : à l'écran). */
  private dessus(c: Case, X: number, Y: number, u: number, v: number, px: number, py: number, reflet: number): number {
    const lumiere = LUMIERE_DE_PENTE[c.pente];
    const joint = u < 0.04 || v < 0.04;
    const tex = this.tex;
    switch (c.matiere) {
      case 'glace': {
        const img = tex.glace;
        if (img) {
          const k = img.px[Math.min(img.h - 1, (v * img.h) | 0) * img.l + Math.min(img.l - 1, (u * img.l) | 0)];
          if (reflet > 0 && bayer(px, py) < reflet * 0.7) return GLACE[6];
          return joint ? GLACE[4] : k;
        }
        let val = 2.3 + bruit(X * 1.3, Y * 1.3) * 1.1 + lumiere;
        val += reflet * 3.2;
        if (joint) val += 0.9;
        if (hache((X * 32) | 0, (Y * 32) | 0) > 0.996) return GLACE[7];
        return tramee(GLACE, val, px, py);
      }
      case 'neige': {
        const img = tex.neige;
        if (img && c.pente === 0) return img.px[Math.min(img.h - 1, (v * img.h) | 0) * img.l + Math.min(img.l - 1, (u * img.l) | 0)];
        if (hache((X * 32) | 0, (Y * 32 + 7) | 0) > 0.992) return NEIGE[6];
        let val = 4.1 + bruit(X * 2.1 + 9, Y * 2.1) * 0.9 + lumiere * 1.4;
        if (joint) val -= 0.8;
        return tramee(NEIGE, val, px, py);
      }
      case 'bois': {
        const img = tex.bois;
        if (img) return img.px[Math.min(img.h - 1, (v * img.h) | 0) * img.l + Math.min(img.l - 1, (u * img.l) | 0)];
        const planche = Math.floor(v * 5);
        const dans = v * 5 - planche;
        if (dans < 0.14) return BOIS[1];
        if (Math.abs(u - 0.12) < 0.03 && Math.abs(dans - 0.55) < 0.12) return BOIS[0];
        if (hache((X * 32) | 0, (Y * 32 + 3) | 0) > 0.95) return NEIGE[5];
        const val = 3 + (planche % 2) * 0.6 + (bruit(X * 9, planche * 3.1) - 0.5) * 1.2 + lumiere;
        return tramee(BOIS, val, px, py);
      }
      default: {
        const img = tex.pierre;
        if (img) return img.px[Math.min(img.h - 1, (v * img.h) | 0) * img.l + Math.min(img.l - 1, (u * img.l) | 0)];
        const fu = (u * 2) % 1;
        const fv = (v * 2) % 1;
        if (fu < 0.07 || fv < 0.07) return PIERRE[1];
        const claire = (Math.floor(u * 2) + Math.floor(v * 2)) % 2 === 0;
        return tramee(PIERRE, (claire ? 4.4 : 3.4) + lumiere + (fu < 0.16 || fv < 0.16 ? 0.8 : 0), px, py);
      }
    }
  }

  /** La terre brune, à cette profondeur (en niveaux) : des couches qui ondulent un peu, des cailloux. */
  private terre(profond: number, sombre: number, px: number, py: number): number {
    // Une couche tous les cinq pixels, d'un pixel de trait (un niveau fait huit pixels de haut).
    const couche = profond * 1.6 + (bruit(px * 0.07, 5) - 0.5) * 0.6;
    if (couche % 1 < 0.2) return BRUN[0];
    if (hache(px >> 1, (py >> 1) + 101) > 0.965) return PIERRE[2 + (hache(px, py) > 0.5 ? 1 : 0)];
    return tramee(BRUN, 3.1 - sombre * 1.2 - profond * 0.6 + (Math.floor(couche) % 2) * 0.35, px, py);
  }

  /**
   * La couleur d'une tranche : `a` le long du bord (0 à 1), `d` la profondeur sous le haut de la case (en niveaux),
   * `z` la hauteur ; `droite` pour la tranche de droite (vers +x), plus sombre.
   */
  private tranche(c: Case, a: number, d: number, z: number, droite: boolean, px: number, py: number): number {
    const sombre = droite ? 1.1 : 0;
    // Le socle de terre brune, en couches, sous tout le petit monde ; quelques cailloux pris dedans.
    if (z < -0.45) return this.terre(-z, sombre, px, py);
    const tex = this.tex;
    const matiere: Matiere = c.matiere === 'bois' && z < 0 ? 'glace' : c.matiere;
    if (matiere === 'neige' || matiere === 'pierre') {
      const img = matiere === 'neige' ? tex.trancheBerge : tex.tranchePierre;
      if (img) {
        // Le haut de l'image (le bourrelet) au premier niveau ; plus bas, sa partie basse se répète.
        const v = d < 1 ? d : 0.4 + ((d - 1) % 1) * 0.6;
        const k = img.px[Math.min(img.h - 1, (v * img.h) | 0) * img.l + Math.min(img.l - 1, (a * img.l) | 0)];
        return droite ? ombre(k) : k;
      }
      if (matiere === 'neige') {
        // Un bourrelet de neige au bord ondulé, puis un rang de galets, puis la terre.
        const bord = 0.24 + Math.sin(a * Math.PI * 5 + z * 3) * 0.05;
        if (d < bord) return tramee(NEIGE, 4.8 - sombre * 1.6 - d * 4, px, py);
        if (d < bord + 0.4) {
          const ga = a * 5;
          const fa = ga % 1;
          const fd = (d - bord) / 0.4;
          const dd = (fa - 0.5) * (fa - 0.5) * 4 + (fd - 0.5) * (fd - 0.5) * 4;
          if (dd < 0.9) {
            const variation = hache(Math.floor(ga) + 31, 7) * 0.8;
            return tramee(PIERRE, 3.6 + variation - sombre - dd * 1.2, px, py);
          }
          return BRUN[droite ? 0 : 1];
        }
        return this.terre(d + Math.max(0, -z), sombre, px, py);
      }
      // Des pierres posées en briques, des joints sombres.
      const rang = Math.floor(d * 2);
      const decale = (rang % 2) * 0.25;
      const fa = (a * 2 + decale) % 1;
      const fd = (d * 2) % 1;
      if (fa < 0.08 || fd < 0.14) return TERRE[1 + (droite ? 0 : 1)];
      const variation = hache(Math.floor(a * 2 + decale) + 17, rang) * 0.9;
      return tramee(PIERRE, 3.3 + variation - sombre + (fd < 0.3 ? 0.6 : 0), px, py);
    }
    if (matiere === 'bois') {
      const img = tex.trancheBois;
      if (img) {
        const k = img.px[Math.min(img.h - 1, ((d % 1) * img.h) | 0) * img.l + Math.min(img.l - 1, (a * img.l) | 0)];
        return droite ? ombre(k) : k;
      }
      if (a < 0.14 || a > 0.86) return BOIS[1 + (droite ? 0 : 1)];
      const fd = (d * 4) % 1;
      if (fd < 0.2) return BOIS[1];
      return tramee(BOIS, 3.4 - sombre, px, py);
    }
    // La glace : un bloc translucide, clair en haut, sombre en bas, quelques bulles.
    const img = tex.trancheGlace;
    if (img) {
      const k = img.px[Math.min(img.h - 1, ((d % 1) * img.h) | 0) * img.l + Math.min(img.l - 1, (a * img.l) | 0)];
      return droite ? ombre(k) : k;
    }
    if (d < 0.1) return GLACE[droite ? 6 : 7];
    if (hache((a * 40) | 0, (z * 30) | 0) > 0.97) return GLACE[5];
    return tramee(GLACE, 4.6 - d * 5 - sombre, px, py);
  }

  /** Fait les fonds des trois tableaux d'avance (sinon, à la première visite : un petit à-coup), une rangée de cases à la fois. */
  *preparerLesFonds(): Travail<void> {
    for (let i = 0; i < this.etat.etangs.length; i++) if (!this.fonds[i]) yield* this.peindreLeFond(i);
  }

  /** Le fond d'un tableau : le ciel, les cases en blocs, le décor, les traits déjà faits. */
  private fondDe(index: number): Uint32Array {
    return this.fonds[index] ?? dUnTrait(this.peindreLeFond(index));
  }

  private *peindreLeFond(index: number): Travail<Uint32Array> {
    const t = this.etat.etangs[index];
    const fond = new Uint32Array(W * H);
    fond.set(this.ciel);
    const prof = new Float32Array(W * H).fill(LOIN);
    // Le reflet de la lune : une bande claire sur la glace, au milieu de l'étang, verticale à l'écran.
    let somme = 0;
    let n = 0;
    for (let j = 0; j < RANGEES; j++)
      for (let i = 0; i < COLONNES; i++)
        if (caseDu(t, i, j).matiere === 'glace') {
          somme += ecranX(i + 0.5, j + 0.5);
          n++;
        }
    const refletX = n > 0 ? somme / n + 34 : -999;

    const poser = (px: number, py: number, p: number, couleurDuPoint: () => number) => {
      if (px < 0 || py < 0 || px >= W || py >= H - BANDEAU) return;
      const k = py * W + px;
      if (p <= prof[k]) return;
      prof[k] = p;
      fond[k] = couleurDuPoint();
    };

    const PAS_U = 40;
    for (let j = 0; j < RANGEES; j++) {
      yield;
      for (let i = 0; i < COLONNES; i++) {
        const c = caseDu(t, i, j);
        // La tranche de droite (vers +x) : de ce que cache la case voisine jusqu'au haut de la case.
        const voisineX = i + 1 < COLONNES ? caseDu(t, i + 1, j) : null;
        const voisineY = j + 1 < RANGEES ? caseDu(t, i, j + 1) : null;
        for (let s = 0; s < PAS_U; s++) {
          const a = (s + 0.5) / PAS_U;
          // Tranche de droite, en x = i + 1.
          {
            const haut = hauteurDansLaCase(c, 1, a);
            const bas = voisineX ? Math.max(-1, hauteurDansLaCase(voisineX, 0, a)) : -1;
            const X = i + 1;
            const Y = j + a;
            for (let z = haut - 1 / 32; z > bas - 1 / 16; z -= 1 / 16) {
              const px = Math.floor(ecranX(X, Y));
              const py = Math.floor(ecranY(X, Y, z));
              const d = haut - z;
              poser(px, py, X + Y + z - 0.01, () => this.tranche(c, a, d, z, true, px, py));
            }
          }
          // Tranche de gauche, en y = j + 1.
          {
            const haut = hauteurDansLaCase(c, a, 1);
            const bas = voisineY ? Math.max(-1, hauteurDansLaCase(voisineY, a, 0)) : -1;
            const X = i + a;
            const Y = j + 1;
            for (let z = haut - 1 / 32; z > bas - 1 / 16; z -= 1 / 16) {
              const px = Math.floor(ecranX(X, Y));
              const py = Math.floor(ecranY(X, Y, z));
              const d = haut - z;
              poser(px, py, X + Y + z - 0.01, () => this.tranche(c, 1 - a, d, z, false, px, py));
            }
          }
        }
        // Le dessus.
        for (let su = 0; su < PAS_U; su++) {
          const u = (su + 0.5) / PAS_U;
          for (let sv = 0; sv < PAS_U; sv++) {
            const v = (sv + 0.5) / PAS_U;
            const X = i + u;
            const Y = j + v;
            const z = hauteurDansLaCase(c, u, v);
            const px = Math.floor(ecranX(X, Y));
            const py = Math.floor(ecranY(X, Y, z));
            let reflet = 0;
            if (c.matiere === 'glace' && c.pente === 0) {
              const ecart = Math.abs(px - refletX + (py - 120) * 0.1);
              const vague = hache(py, 3) > 0.45 ? 1 : 0.35;
              reflet = Math.max(0, 1 - ecart / 13) * vague * 0.8;
            }
            poser(px, py, X + Y + z, () => this.dessus(c, X, Y, u, v, px, py, reflet));
          }
        }
      }
    }

    // Le décor : posé au milieu de sa case, sa base sur le dessus ; plus haut, plus près de nous.
    for (const d of t.decor) {
      const img = this.imageDuDecor(d.nom);
      const c = caseDu(t, d.x, d.y);
      const X = d.x + 0.5;
      const Y = d.y + 0.5;
      const z = c.niveau;
      const bx = Math.round(ecranX(X, Y) - img.l / 2);
      const by = Math.round(ecranY(X, Y, z)) + 2;
      if (d.nom === 'lanterne') {
        const [lx, ly] = flammeDe(img);
        this.lampes[index].push({ x: bx + lx, y: by - img.h + ly });
      }
      for (let y = 0; y < img.h; y++)
        for (let x = 0; x < img.l; x++) {
          const k = img.px[y * img.l + x];
          if (!k) continue;
          const px = bx + x;
          const py = by - img.h + y;
          if (px < 0 || py < 0 || px >= W || py >= H - BANDEAU) continue;
          const p = X + Y + z + 0.3 + (img.h - y) / MARCHE;
          const o = py * W + px;
          if (p <= prof[o]) continue;
          prof[o] = p;
          fond[o] = k;
        }
    }

    this.fonds[index] = fond;
    this.profondeurs[index] = prof;
    this.redessinerLesTraits(index);
    return fond;
  }

  // --- Les traits des patins -----------------------------------------------------------------------------

  /** Pose un point de trait de la grille sur le fond de son tableau, s'il se voit (rien ne le cache). */
  private poserUnTrait(index: number, i: number): void {
    const fond = this.fonds[index];
    const prof = this.profondeurs[index];
    if (!fond || !prof) return;
    const t = this.etat.etangs[index];
    const gx = i % TRAITS_L;
    const gy = (i - gx) / TRAITS_L;
    const X = (gx + 0.5) / FINESSE;
    const Y = (gy + 0.5) / FINESSE;
    const cx = Math.floor(X);
    const cy = Math.floor(Y);
    const c = caseDu(t, cx, cy);
    if (c.matiere !== 'glace') return;
    const z = hauteurDansLaCase(c, X - cx, Y - cy);
    const px = Math.floor(ecranX(X, Y));
    const py = Math.floor(ecranY(X, Y, z));
    if (px < 0 || py < 0 || px >= W || py >= H - BANDEAU) return;
    const o = py * W + px;
    if (Math.abs(prof[o] - (X + Y + z)) > 0.2) return;
    fond[o] = fond[o] === GLACE[6] || fond[o] === GLACE[7] ? RAYURE_CLAIRE : RAYURE;
  }

  private redessinerLesTraits(index: number): void {
    const grille = this.etat.traitsParEtang[index];
    for (let i = 0; i < grille.length; i++) if (grille[i]) this.poserUnTrait(index, i);
  }

  private lireLesTraits(): void {
    const e = this.etat;
    const n = lireLesTraitsNeufs(e);
    if (n < 0) {
      for (let i = 0; i < e.etangs.length; i++) if (this.fonds[i]) this.redessinerLesTraits(i);
      return;
    }
    for (let k = 0; k < n; k++) {
      const m = e.neufs[k];
      const index = Math.floor(m / 65536);
      this.poserUnTrait(index, m - index * 65536);
    }
  }

  // --- Ce qui bouge --------------------------------------------------------------------------------------

  /** Pose un lutin, sa base au point (bx, by) de l'écran, à la profondeur p de sa base ; plus haut, plus près. */
  private poserLutin(cible: Uint32Array, prof: Float32Array, img: LutinEnImage, bx: number, by: number, p: number): void {
    const x0 = Math.round(bx - img.l / 2);
    const y0 = Math.round(by) - img.h + 1;
    for (let y = 0; y < img.h; y++) {
      const py = y0 + y;
      if (py < 0 || py >= H - BANDEAU) continue;
      const pp = p + (img.h - y) / MARCHE;
      for (let x = 0; x < img.l; x++) {
        const k = img.px[y * img.l + x];
        if (!k) continue;
        const px = x0 + x;
        if (px < 0 || px >= W) continue;
        const o = py * W + px;
        if (prof[o] > pp) continue;
        cible[o] = k;
      }
    }
  }

  /** Une ombre ronde sur le sol, là où le sol est à cette profondeur (rien de ce qui est devant n'est assombri). */
  private poserOmbre(cible: Uint32Array, prof: Float32Array, cx: number, cy: number, rx: number, ry: number, p: number): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      if (y < 0 || y >= H - BANDEAU) continue;
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (x < 0 || x >= W) continue;
        const u = (x - cx) / rx;
        const v = (y - cy) / ry;
        if (u * u + v * v > 1) continue;
        const o = y * W + x;
        if (Math.abs(prof[o] - p) > 0.7) continue;
        cible[o] = ombre(cible[o]);
      }
    }
  }

  /** Une étoile qui scintille, centrée en (cx, cy). */
  private poserEtoile(cible: Uint32Array, prof: Float32Array | null, cx: number, cy: number, p: number, phase: number, grande: boolean): void {
    const eclat = (phase & 15) < 8 ? 1 : 0;
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 9; x++) {
        const ch = FORME_ETOILE[y][x];
        if (ch === '.') continue;
        let teinte = ch === 'a' ? 1 : ch === 'b' ? 2 : ch === 'c' ? 3 : 4;
        if (!grande && ch === 'a') continue;
        teinte = Math.min(4, teinte + eclat - (grande ? 0 : 1));
        const px = cx - 4 + x;
        const py = cy - 4 + y;
        if (px < 0 || py < 0 || px >= W || py >= H) continue;
        const o = py * W + px;
        if (prof && prof[o] > p + 1) continue;
        cible[o] = ETOILE[Math.max(0, teinte)];
      }
  }

  /** La lueur chaude de la lanterne : un effet calculé, sans limite de couleurs. */
  private poserLueur(cible: Uint32Array, prof: Float32Array, cx: number, cy: number, rayon: number, force: number): void {
    const r2 = rayon * rayon;
    for (let y = Math.floor(cy - rayon * 0.6); y <= Math.ceil(cy + rayon * 0.6); y++) {
      if (y < 0 || y >= H - BANDEAU) continue;
      for (let x = Math.floor(cx - rayon); x <= Math.ceil(cx + rayon); x++) {
        if (x < 0 || x >= W) continue;
        const dx = x - cx;
        const dy = (y - cy) * 1.7;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const o = y * W + x;
        if (prof[o] === LOIN) continue;
        const k = (1 - d2 / r2) * force;
        const c = cible[o];
        const r = Math.min(255, (c & 255) + 90 * k);
        const g = Math.min(255, ((c >>> 8) & 255) + 62 * k);
        const b = Math.min(255, ((c >>> 16) & 255) + 18 * k);
        cible[o] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
      }
    }
  }

  /** L'image de l'enfant selon où il va, ou la pose de la pirouette, ou assis dans la neige. */
  private poseDeLEnfant(): LutinEnImage {
    const p = this.etat.enfant;
    const im = this.enfantImages;
    if (p.pirouette > 0) {
      const a = tourDeLaPirouette(p, this.etat.reglages);
      return im.pirouette[Math.floor((a / (Math.PI * 2)) * 4) % 4];
    }
    if (this.etat.pas - this.pasDuPouf < 30 && p.dansLaNeige) return im.pouf;
    // Le cap du monde, vu à l'écran.
    const sx = Math.cos(p.cap) - Math.sin(p.cap);
    const sy = (Math.cos(p.cap) + Math.sin(p.cap)) * 0.5;
    const angle = Math.atan2(sy, sx);
    const k = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
    const losange = this.images?.enfantEnLosange;
    if (losange) {
      // En l'air : il saute de joie, de face s'il vient vers nous, de dos s'il s'en va.
      if (p.enLAir) return k <= 4 ? losange.sautFace : losange.sautDos;
      // Vite sur la glace, vers le bas de l'écran : il file, accroupi.
      const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      this.enfantFile = p.surLaGlace && v > this.etat.reglages.vitesseMax * (this.enfantFile ? 0.6 : 0.72);
      if (this.enfantFile && k <= 4) return k < 2 || (k === 2 && sx >= 0) ? losange.fileSe : losange.fileSo;
    }
    return im.directions[k];
  }

  /** La pose de Peter, gardée d'une image à l'autre (aucun objet neuf). */
  private readonly pose: { img: LutinEnImage | null; lx: number; ly: number } = { img: null, lx: 0, ly: 0 };

  private tourner(img: LutinEnImage | undefined, lx: number, ly: number): void {
    this.pose.img = img ?? null;
    this.pose.lx = lx;
    this.pose.ly = ly;
  }

  /** Peter, tourné vers l'enfant ; la lanterne au bout de son bras (lx, ly depuis ses pieds). */
  private poseDePeter(): void {
    const e = this.etat;
    const t = e.etangs[e.etangIndex];
    const dx = ecranX(e.enfant.x - t.ox, e.enfant.y - t.oy) - ecranX(e.peter.x - t.ox, e.peter.y - t.oy);
    const dy = ecranY(e.enfant.x - t.ox, e.enfant.y - t.oy, e.enfant.z) - ecranY(e.peter.x - t.ox, e.peter.y - t.oy, e.peter.z);
    const l = this.peterEnLosange;
    if (l) {
      if (Math.abs(dx) > 3) this.peterVersLaDroite = dx > 0;
      if (Math.abs(dy) > 2) this.peterVersLeBas = dy > 0;
      // Dans l'ordre de DIAGONALES : le bas à droite, le bas à gauche, le haut à droite, le haut à gauche.
      const d = (this.peterVersLeBas ? 0 : 2) + (this.peterVersLaDroite ? 0 : 1);
      const enAvant = e.peter.marche && ((e.peter.pas >> 3) & 1) === 1;
      const pose = l[d * 2 + (enAvant ? 1 : 0)];
      this.tourner(pose.img, pose.lx, pose.ly);
      return;
    }
    const p = this.images?.peter;
    if (Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx > 0) this.tourner(p?.e, 6, -11);
      else this.tourner(p?.o, -6, -11);
    } else if (dy > 0) this.tourner(p?.s, 5, -12);
    else this.tourner(p?.n, 5, -11);
  }

  /** Peter fait par code : une silhouette sombre et sa lanterne (quand les images manquent). */
  private poserPeterDeCode(cible: Uint32Array, prof: Float32Array, bx: number, by: number, p: number): void {
    for (let y = 0; y < 22; y++)
      for (let x = -3; x <= 3; x++) {
        const tete = y < 5;
        if (tete && Math.abs(x) > 2) continue;
        const px = Math.round(bx) + x;
        const py = Math.round(by) - 21 + y;
        if (px < 0 || py < 0 || px >= W || py >= H - BANDEAU) continue;
        const o = py * W + px;
        if (prof[o] > p + (22 - y) / MARCHE) continue;
        cible[o] = tete ? (y < 2 ? couleur(0x3a2418) : couleur(0xf2c6a0)) : y > 18 ? couleur(0x2a1a14) : x < 0 ? couleur(0x2a3a6a) : couleur(0x1a2448);
      }
  }

  private dessinerLaNeigeQuiTombe(cible: Uint32Array, prof: Float32Array, devant: boolean): void {
    const pas = this.etat.pas;
    for (let i = 0; i < this.neigeX.length; i++) {
      const plan = this.neigeP[i];
      if ((plan === 2) !== devant) continue;
      const y = (this.neigeY[i] + pas * this.neigeV[i]) % (H - BANDEAU);
      const x = (this.neigeX[i] + Math.sin(pas * 0.03 + i) * 3 * (plan + 1) + pas * 0.08 * (plan + 1)) % W;
      const px = Math.floor(x);
      const py = Math.floor(y);
      const o = py * W + px;
      if (!devant && prof[o] !== LOIN) continue;
      cible[o] = plan === 0 ? NEIGE[1] : plan === 1 ? NEIGE[3] : NEIGE[5];
      if (plan === 2 && px + 1 < W) cible[o + 1] = NEIGE[4];
    }
  }

  /** Le bandeau du bas : les trois étangs (où l'on est) et les treize étoiles ramassées. */
  private dessinerLeBandeau(cible: Uint32Array): void {
    const e = this.etat;
    const y0 = H - BANDEAU;
    // Le fond bleu nuit, puis un cadre doré à deux traits, des coins ouvragés (comme la maquette, Z0).
    for (let y = y0; y < H; y++) {
      const v = 0.6 + ((y - y0) / BANDEAU) * 1.1;
      for (let x = 0; x < W; x++) cible[y * W + x] = tramee(BANDE, v, x, y);
    }
    const gauche = 3;
    const droite = W - 4;
    const haut = y0 + 2;
    const bas = H - 3;
    for (let x = gauche; x <= droite; x++) {
      cible[haut * W + x] = BANDE[5];
      cible[(haut + 1) * W + x] = BANDE[4];
      cible[bas * W + x] = BANDE[5];
      cible[(bas - 1) * W + x] = BANDE[4];
    }
    for (let y = haut; y <= bas; y++) {
      cible[y * W + gauche] = BANDE[5];
      cible[y * W + gauche + 1] = BANDE[4];
      cible[y * W + droite] = BANDE[5];
      cible[y * W + droite - 1] = BANDE[4];
    }
    for (let j = 0; j < COIN.length; j++)
      for (let i = 0; i < COIN[j].length; i++) {
        const ch = COIN[j][i];
        if (ch === '.') continue;
        const k = ch === 'G' ? BANDE[5] : BANDE[4];
        cible[(haut + j) * W + gauche + i] = k;
        cible[(haut + j) * W + droite - i] = k;
        cible[(bas - j) * W + gauche + i] = k;
        cible[(bas - j) * W + droite - i] = k;
      }
    // Les trois étangs, en petits losanges à gauche.
    for (let k = 0; k < e.etangs.length; k++) {
      const cx = 22 + k * 16;
      const cy = y0 + 12;
      const teinte = k === e.etangIndex ? GLACE[7] : e.etangsVisites[k] ? GLACE[4] : BANDE[3];
      for (let y = -4; y <= 4; y++)
        for (let x = -7; x <= 7; x++) if (Math.abs(x) / 2 + Math.abs(y) <= 3.6) cible[(cy + y) * W + cx + x] = teinte;
    }
    // Les treize étoiles.
    const pas = 12;
    const x0 = Math.round(W / 2 - ((ETOILES_TOTAL - 1) * pas) / 2);
    for (let k = 0; k < ETOILES_TOTAL; k++) {
      const cx = x0 + k * pas;
      const cy = y0 + 12;
      if (k < e.etoilesRamassees) this.poserEtoile(cible, null, cx, cy, 0, e.pas + k * 3, false);
      else
        for (let d = -2; d <= 2; d++) {
          cible[cy * W + cx + d] = BANDE[3];
          cible[(cy + d) * W + cx] = BANDE[3];
        }
    }
  }

  /** La vue d'ensemble de la fin : les trois tableaux réduits, ensemble, avec tous les traits. */
  private dessinerLaVueDEnsemble(cible: Uint32Array, montee: number): void {
    cible.set(this.ciel);
    const e = this.etat;
    for (let i = 0; i < e.etangs.length; i++) this.fondDe(i);
    // Le monde entier, de la pointe du premier tableau au bout du dernier.
    const echelle = 0.62 - 0.25 * (1 - montee);
    const centreX = 228 + 176;
    const centreY = 120 + 48;
    // Du fond vers l'avant : le plus petit x + y d'abord.
    const ordre = [0, 2, 1];
    for (let n = 0; n < ordre.length; n++) {
      const i = ordre[n];
      const t = e.etangs[i];
      const fond = this.fonds[i]!;
      const prof = this.profondeurs[i]!;
      const dx = (t.ox - t.oy) * DEMI_L;
      const dy = (t.ox + t.oy) * DEMI_H;
      for (let y = 0; y < H - BANDEAU; y++) {
        const sy = Math.floor((y - (H - BANDEAU) / 2) / echelle + centreY - dy);
        if (sy < 0 || sy >= H - BANDEAU) continue;
        for (let x = 0; x < W; x++) {
          const sx = Math.floor((x - W / 2) / echelle + centreX - dx);
          if (sx < 0 || sx >= W) continue;
          const o = sy * W + sx;
          if (prof[o] === LOIN) continue;
          cible[y * W + x] = fond[o];
        }
      }
    }
    // Les treize étoiles convergent et se fondent en une seule, rayonnante, en haut au centre (fragment S4).
    const temps = e.pasDeLaFin;
    const foyerX = W >> 1;
    const foyerY = 38;
    for (let k = 0; k < e.etoiles.length; k++) {
      const s = e.etoiles[k];
      if (!s.ramassee) continue;
      const t = e.etangs[s.etang];
      const lx = s.x - t.ox;
      const ly = s.y - t.oy;
      const fx = ecranX(lx, ly) + (t.ox - t.oy) * DEMI_L;
      const fy = ecranY(lx, ly, s.z + 0.6) + (t.ox + t.oy) * DEMI_H;
      const qx = (fx - centreX) * echelle + W / 2;
      const qy = (fy - centreY) * echelle + (H - BANDEAU) / 2;
      const depart = 55 + k * 9;
      const u = Math.max(0, Math.min(1, (temps - depart) / 110));
      const v = u * u;
      const xx = Math.round(qx + (foyerX - qx) * v);
      const yy = Math.round(qy + (foyerY - qy) * v);
      if (u < 1) this.poserEtoile(cible, null, xx, yy, 0, temps + k * 5, u > 0.78);
    }
    if (temps >= 165) {
      const monteeEtoile = Math.min(1, (temps - 165) / 80);
      const rayon = Math.round(10 + monteeEtoile * 18);
      const r2 = rayon * rayon;
      for (let y = Math.max(0, foyerY - rayon); y < Math.min(H - BANDEAU, foyerY + rayon); y++) {
        const dy = y - foyerY;
        for (let x = Math.max(0, foyerX - rayon); x < Math.min(W, foyerX + rayon); x++) {
          const dx = x - foyerX;
          const d2 = dx * dx + dy * dy;
          if (d2 >= r2) continue;
          const d = Math.sqrt(d2) / rayon;
          const p = (1 - d) * (1 - d) * (0.35 + monteeEtoile * 0.5);
          if (p > bayer(x, y)) cible[y * W + x] = d < 0.35 ? NEIGE[5] : ETOILE[Math.min(ETOILE.length - 1, d < 0.68 ? 3 : 1)];
        }
      }
      this.poserEtoile(cible, null, foyerX, foyerY, 0, temps, true);
    }
  }

  /** Dessine une image complète dans `pixels` (W × H mots RGBA). */
  dessiner(pixels: Uint32Array, _fraction = 0): void {
    const e = this.etat;
    if (e.pas !== this.dernierPas) {
      for (let i = 0; i < e.evenements.length; i++) if (e.evenements[i] === 'pouf') this.pasDuPouf = e.pas;
      this.dernierPas = e.pas;
    }
    if (e.fini && e.pasDeLaFin > 50) {
      const montee = Math.min(1, (e.pasDeLaFin - 50) / 100);
      this.dessinerLaVueDEnsemble(pixels, montee * montee * (3 - 2 * montee));
      this.dessinerLeBandeau(pixels);
      // Un voile blanc qui monte doucement, juste avant de rendre la main.
      const voile = Math.max(0, (e.pasDeLaFin - (DUREE_DE_LA_FIN - 60)) / 60);
      if (voile > 0)
        for (let i = 0; i < pixels.length; i++) if (bayer(i % W, (i / W) | 0) < voile) pixels[i] = NEIGE[5];
      return;
    }

    const index = e.etangIndex;
    const fond = this.fondDe(index);
    this.lireLesTraits();
    if (this.etangDessine !== index) this.etangDessine = index;
    const prof = this.profondeurs[index]!;
    pixels.set(fond);
    const t = e.etangs[index];

    if (this.effets) this.dessinerLaNeigeQuiTombe(pixels, prof, false);

    // Les lanternes des poteaux : une lueur chaude qui respire à peine.
    if (this.effets)
      for (let k = 0; k < this.lampes[index].length; k++) {
        const l = this.lampes[index][k];
        const souffle = 0.03 * Math.sin(e.pas * 0.09 + k * 2.1) + 0.015 * Math.sin(e.pas * 0.31 + k);
        this.poserLueur(pixels, prof, l.x, l.y + 3, 24, 0.46 + souffle);
      }

    // Peter, sa lanterne et sa lueur.
    const peter = e.peter;
    const plx = peter.x - t.ox;
    const ply = peter.y - t.oy;
    const pbx = ecranX(plx, ply);
    const pby = ecranY(plx, ply, peter.z);
    // Il marche : une jambe en avant (en losange), ou un petit balancement (les images d'avant).
    const balance = peter.marche && !this.peterEnLosange ? (peter.pas >> 3) & 1 : 0;
    this.poseDePeter();
    const pose = this.pose;
    if (this.effets) this.poserLueur(pixels, prof, pbx + pose.lx, pby + pose.ly + 6, 34, 0.55);

    // Les ombres : l'enfant, les étoiles.
    const p = e.enfant;
    const lx = p.x - t.ox;
    const ly = p.y - t.oy;
    const solSous = p.enLAir ? Math.min(p.z, this.solSous(t, lx, ly)) : p.z;
    this.poserOmbre(pixels, prof, ecranX(lx, ly), ecranY(lx, ly, solSous) + 1, 5, 2.5, lx + ly + solSous);
    for (let k = 0; k < e.etoiles.length; k++) {
      const s = e.etoiles[k];
      if (s.ramassee || s.etang !== index) continue;
      const sx = s.x - t.ox;
      const sy = s.y - t.oy;
      this.poserOmbre(pixels, prof, ecranX(sx, sy), ecranY(sx, sy, s.z) + 1, 3, 1.5, sx + sy + s.z);
    }

    // Les étoiles, qui flottent et tournent.
    for (let k = 0; k < e.etoiles.length; k++) {
      const s = e.etoiles[k];
      if (s.ramassee || s.etang !== index) continue;
      const sx = s.x - t.ox;
      const sy = s.y - t.oy;
      const flotte = Math.sin((e.pas + k * 11) * 0.08) * 0.12;
      const aidee = e.etoileAidee === s.id;
      const cy = ecranY(sx, sy, s.z + 0.75 + flotte);
      this.poserEtoile(pixels, prof, Math.round(ecranX(sx, sy)), Math.round(cy), sx + sy + s.z + 0.6, e.pas + k * 5, aidee || ((e.pas + k * 37) & 63) < 6);
      if (aidee && this.effets) this.poserLueur(pixels, prof, ecranX(sx, sy), cy, 16, 0.4);
    }
    // L'aide : un scintillement doré à l'entrée du chenal qui mène vers l'étoile, sur un autre étang.
    if (e.etoileAidee >= 0) {
      const cible = e.etoiles[e.etoileAidee];
      if (cible.etang !== index) {
        const vers = cible.etang > index ? index + 1 : index - 1;
        for (let k = 0; k < e.portes.length; k++) {
          const porte = e.portes[k];
          if (porte.de !== index || porte.vers !== vers) continue;
          const qx = porte.x - t.ox;
          const qy = porte.y - t.oy;
          if (((e.pas >> 2) & 3) !== 0) this.poserEtoile(pixels, null, Math.round(ecranX(qx, qy)), Math.round(ecranY(qx, qy, 0.7)), 0, e.pas, true);
        }
      }
    }

    // Peter et l'enfant : le plus loin d'abord.
    const peterDevant = plx + ply > lx + ly;
    if (!peterDevant) this.poserPeter(pixels, prof, pose.img, pbx, pby - balance, plx + ply + peter.z);
    const img = this.poseDeLEnfant();
    this.poserLutin(pixels, prof, img, ecranX(lx, ly), ecranY(lx, ly, p.z) + 1, lx + ly + p.z + 0.05);
    if (peterDevant) this.poserPeter(pixels, prof, pose.img, pbx, pby - balance, plx + ply + peter.z);

    // La neige qui vole.
    const f = e.flocons;
    for (let i = 0; i < FLOCONS; i++) {
      if (f.vie[i] === 0) continue;
      const fx = f.x[i] - t.ox;
      const fy = f.y[i] - t.oy;
      const px = Math.floor(ecranX(fx, fy));
      const py = Math.floor(ecranY(fx, fy, f.z[i]));
      if (px < 0 || py < 0 || px >= W || py >= H - BANDEAU) continue;
      pixels[py * W + px] = i % 3 === 0 ? NEIGE[3] : NEIGE[6];
    }

    if (this.effets) this.dessinerLaNeigeQuiTombe(pixels, prof, true);
    this.dessinerLeBandeau(pixels);
  }

  private poserPeter(pixels: Uint32Array, prof: Float32Array, img: LutinEnImage | null, bx: number, by: number, p: number): void {
    if (img) this.poserLutin(pixels, prof, img, bx, by + 1, p + 0.05);
    else this.poserPeterDeCode(pixels, prof, bx, by, p + 0.05);
  }

  /** La hauteur du sol sous un point du tableau (pour l'ombre de l'enfant en l'air). */
  private solSous(t: Tableau, x: number, y: number): number {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= COLONNES || cy >= RANGEES) return 0;
    return hauteurDansLaCase(caseDu(t, cx, cy), x - cx, y - cy);
  }
}

/** Le pas de la logique, en secondes (pour qui voudrait l'heure de l'image). */
export const PAS_DES_ETANGS = PAS;
/** Où tombe le coin d'un tableau (pour les tests et les outils). */
export const ORIGINE = { x: ORIGINE_X, y: ORIGINE_Y } as const;
