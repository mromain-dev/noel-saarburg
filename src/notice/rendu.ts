import { H, W } from '../config';
import { generateur } from '../core/hasard';
import { CELL_W, GLYPH_TOP, pointsDuGlyphe } from '../gfx/glyphs';
import { CADRE, COLONNE_TEXTE, ECHELLE_DU_TITRE, type Ecrit, type EtatDeLaNotice, type Page, type Teinte, Y_DU_TITRE, clarte, gardeFinie, largeurDuTitre } from './notice';

/**
 * L'image de la notice, sans Phaser (les tests la dessinent aussi) : la nuit en bandes, la neige qui tombe derrière,
 * un cadre cerclé d'or comme la plaque de la pause, le titre entre deux flocons, le petit tableau à gauche
 * (une ou deux images du jeu, sur un peu de neige), le texte à droite, l'invite qui respire en bas.
 *
 * Tout est opaque et en peu de teintes : avec les images du jeu, une ligne reste loin des 256 couleurs.
 * Le fondu assombrit l'image entière. Aucune allocation pendant `dessiner()`.
 */

type Rgb = readonly [number, number, number];

const NUIT: Rgb = [0x08, 0x0a, 0x24];
const BORD: Rgb = [0x3a, 0x4a, 0x8a];
const OR: Rgb = [0xe3, 0x9b, 0x27];
const OR_VIF: Rgb = [0xff, 0xe6, 0xa0];
const OR_SOMBRE: Rgb = [0x9a, 0x66, 0x22];
const GIVRE: Rgb = [0xee, 0xee, 0xff];
const GIVRE_DOUX: Rgb = [0x9d, 0xb0, 0xe3];
/** La nuit, du haut (bleu nuit) au bas (un bleu plus clair), en bandes de huit lignes. */
const CIEL_HAUT: Rgb = [0x0a, 0x0c, 0x2a];
const CIEL_BAS: Rgb = [0x1a, 0x22, 0x58];
const BANDE = 8;
/** Les flocons, du plus loin au plus près. */
const FLOCONS: readonly Rgb[] = [
  [0x34, 0x40, 0x7c],
  [0x55, 0x64, 0xa4],
  [0x8a, 0x9c, 0xd6],
];
/** Le peu de neige sous le tableau : l'ombre, la neige, son haut clair. */
const NEIGE: readonly Rgb[] = [
  [0x6c, 0x7c, 0xb8],
  [0xbf, 0xcc, 0xf2],
  [0xee, 0xee, 0xff],
];

const TEINTES: Readonly<Record<Teinte, Rgb>> = { titre: GIVRE, or: OR, givre: GIVRE, doux: GIVRE_DOUX };

const NB_FLOCONS = 70;

/** Une image du jeu, en RGBA : ce que l'écran donne au rendu pour chaque vignette. */
export interface ImageDeNotice {
  l: number;
  h: number;
  rgba: ArrayLike<number>;
}

export class RenduDeLaNotice {
  private readonly fx = new Float32Array(NB_FLOCONS);
  private readonly fy = new Float32Array(NB_FLOCONS);
  private readonly plan = new Uint8Array(NB_FLOCONS);
  private readonly phase = new Float32Array(NB_FLOCONS);
  /** Le ciel, fait une fois : une teinte par ligne. */
  private readonly ciel = new Uint8Array(H * 3);

  constructor(graine = 1986) {
    const h = generateur(graine);
    for (let i = 0; i < NB_FLOCONS; i++) {
      this.fx[i] = h() * W;
      this.fy[i] = h() * H;
      this.plan[i] = Math.floor(h() * 3);
      this.phase[i] = h() * Math.PI * 2;
    }
    const bandes = Math.ceil(H / BANDE);
    for (let y = 0; y < H; y++) {
      const k = Math.floor(y / BANDE) / (bandes - 1);
      for (let c = 0; c < 3; c++) this.ciel[y * 3 + c] = Math.round(CIEL_HAUT[c] + (CIEL_BAS[c] - CIEL_HAUT[c]) * k);
    }
  }

  /** Dessine la notice dans `d` (W × H, RGBA, opaque). `images` : les images des vignettes, par clé ; une image absente est sautée. */
  dessiner(e: EtatDeLaNotice, page: Page, images: ReadonlyMap<string, ImageDeNotice>, d: Uint8ClampedArray): void {
    const t = e.pas;

    // 1. La nuit, en bandes.
    for (let y = 0, o = 0; y < H; y++) {
      const r = this.ciel[y * 3];
      const g = this.ciel[y * 3 + 1];
      const b = this.ciel[y * 3 + 2];
      for (let x = 0; x < W; x++, o += 4) {
        d[o] = r;
        d[o + 1] = g;
        d[o + 2] = b;
        d[o + 3] = 255;
      }
    }

    // 2. La neige, derrière tout : trois plans, les lointains petits et lents.
    for (let i = 0; i < NB_FLOCONS; i++) {
      const plan = this.plan[i];
      const y = Math.floor((this.fy[i] + t * (0.14 + plan * 0.11)) % H);
      const x = Math.floor((this.fx[i] + Math.sin(t * 0.02 + this.phase[i]) * (2 + plan * 2) + W) % W);
      // Sur le texte, seuls les flocons lointains passent : un flocon clair se lirait comme un point.
      if (plan > 0 && x >= COLONNE_TEXTE.x - 3 && y >= COLONNE_TEXTE.y - 3 && y < COLONNE_TEXTE.y + COLONNE_TEXTE.h + 3) continue;
      const c = FLOCONS[plan];
      poser(d, x, y, c);
      if (plan === 2) {
        poser(d, x + 1, y, c);
        poser(d, x, y + 1, c);
      }
    }

    // 3. Le cadre, cerclé d'or, ses coins arrondis d'un pixel ; un filet bleu dedans.
    cadre(d, CADRE.x, CADRE.y, CADRE.l, CADRE.h, OR, true);
    cadre(d, CADRE.x + 2, CADRE.y + 2, CADRE.l - 4, CADRE.h - 4, BORD, false);

    // 4. Le titre, en grand, entre deux flocons d'or, sur un filet.
    lettres(d, page.titre.texte, page.titre.x + 1, Y_DU_TITRE + 1, NUIT, ECHELLE_DU_TITRE);
    lettres(d, page.titre.texte, page.titre.x, Y_DU_TITRE, GIVRE, ECHELLE_DU_TITRE);
    const lt = largeurDuTitre(page.titre.texte);
    flocon(d, page.titre.x - 14, Y_DU_TITRE + 6);
    flocon(d, page.titre.x + lt + 13, Y_DU_TITRE + 6);
    for (let x = CADRE.x + 12; x < CADRE.x + CADRE.l - 12; x++) poser(d, x, Y_DU_TITRE + 21, BORD);

    // 5. Le petit tableau : un peu de neige, puis les images du jeu.
    if (page.sol) {
      const { x, y, demi } = page.sol;
      for (let dy = 0; dy < 6; dy++) {
        const l = Math.round(demi * Math.sqrt(1 - (dy / 6) ** 2));
        for (let dx = -l; dx <= l; dx++) poser(d, x + dx, y - 1 + dy, dy === 0 ? NEIGE[2] : dy < 4 ? NEIGE[1] : NEIGE[0]);
      }
    }
    for (const v of page.vignettes) {
      const im = images.get(v.cle);
      if (im) coller(d, im, v.x, v.y, v.echelle);
    }

    // 6. Le texte.
    for (const ecrit of page.ecrits) ecrire(d, ecrit, TEINTES[ecrit.teinte]);

    // 7. L'invite : elle vient quand l'appui compte, et respire entre deux ors.
    if (gardeFinie(e)) ecrire(d, page.invite, Math.sin(t * 0.1) > 0 ? OR_VIF : OR);

    // 8. Le fondu : l'image entière monte du noir, ou s'y éteint.
    const c = clarte(e);
    if (c < 1) {
      const k = Math.round(c * 256);
      for (let o = 0; o < d.length; o += 4) {
        d[o] = (d[o] * k) >> 8;
        d[o + 1] = (d[o + 1] * k) >> 8;
        d[o + 2] = (d[o + 2] * k) >> 8;
      }
    }
  }
}

function poser(d: Uint8ClampedArray, x: number, y: number, c: Rgb): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const o = (y * W + x) * 4;
  d[o] = c[0];
  d[o + 1] = c[1];
  d[o + 2] = c[2];
}

/** Un cadre d'un pixel ; `arrondi` : sans ses quatre coins. */
function cadre(d: Uint8ClampedArray, x0: number, y0: number, l: number, h: number, c: Rgb, arrondi: boolean): void {
  const r = arrondi ? 1 : 0;
  for (let x = x0 + r; x < x0 + l - r; x++) {
    poser(d, x, y0, c);
    poser(d, x, y0 + h - 1, c);
  }
  for (let y = y0 + 1; y < y0 + h - 1; y++) {
    poser(d, x0, y, c);
    poser(d, x0 + l - 1, y, c);
  }
}

/** Un texte dans la police du jeu, avec une ombre de nuit d'un pixel, en bas à droite. */
function ecrire(d: Uint8ClampedArray, e: Ecrit, c: Rgb): void {
  lettres(d, e.texte, e.x + 1, e.y + 1, NUIT);
  lettres(d, e.texte, e.x, e.y, c);
}

/** Les lettres d'un texte ; `echelle` : chaque point de la police devient un carré de ce côté. */
function lettres(d: Uint8ClampedArray, texte: string, x0: number, y0: number, c: Rgb, echelle = 1): void {
  for (let k = 0; k < texte.length; k++) {
    const pts = pointsDuGlyphe(texte.charCodeAt(k));
    for (let i = 0; i < pts.length; i += 2) {
      const x = x0 + (k * CELL_W + pts[i]) * echelle;
      const y = y0 + (pts[i + 1] - GLYPH_TOP) * echelle;
      for (let dy = 0; dy < echelle; dy++) for (let dx = 0; dx < echelle; dx++) poser(d, x + dx, y + dy, c);
    }
  }
}

/** Un flocon d'or de sept pixels, centré en (cx, cy) : une croix, et quatre petites branches plus sombres. */
function flocon(d: Uint8ClampedArray, cx: number, cy: number): void {
  for (let k = -3; k <= 3; k++) {
    poser(d, cx + k, cy, OR);
    poser(d, cx, cy + k, OR);
  }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) === Math.abs(dy) && dx !== 0) poser(d, cx + dx, cy + dy, OR_SOMBRE);
}

/** Colle une image du jeu, agrandie par un nombre entier ; ses pixels à demi transparents ou vides sont sautés. */
function coller(d: Uint8ClampedArray, im: ImageDeNotice, x0: number, y0: number, echelle: number): void {
  for (let sy = 0; sy < im.h; sy++) {
    for (let sx = 0; sx < im.l; sx++) {
      const s = (sy * im.l + sx) * 4;
      if (im.rgba[s + 3] < 128) continue;
      for (let dy = 0; dy < echelle; dy++) {
        const y = y0 + sy * echelle + dy;
        if (y < 0 || y >= H) continue;
        for (let dx = 0; dx < echelle; dx++) {
          const x = x0 + sx * echelle + dx;
          if (x < 0 || x >= W) continue;
          const o = (y * W + x) * 4;
          d[o] = im.rgba[s];
          d[o + 1] = im.rgba[s + 1];
          d[o + 2] = im.rgba[s + 2];
        }
      }
    }
  }
}
