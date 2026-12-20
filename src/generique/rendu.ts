import { H, W } from '../config.ts';
import type { Rgb } from '../gfx/copper.ts';
import { type Neige, neige } from '../gfx/neige.ts';
import { SOL, type Vu, bercement, defileAuPas, imageDeLaPiece } from './defile.ts';
import { type EtatDuGenerique, hautDeLaBande, lumiere } from './generique.ts';
import { type Bande, type Teinte, bande, ecrireGrand, ecrirePetit } from './lettres.ts';
import type { MiseEnPage, Ton } from './mise.ts';
import { PLANCHE, type Place, RECUL, VIGNETTE, enVol, lumiereDuMur, placesDuMur, recule, reculDuMur } from './mur.ts';

/**
 * L'image du générique. La bande (les images et les lettres) est faite une fois ; à chaque pas, l'écran en recopie
 * la partie visible sur la nuit (un dégradé du copper) et la neige qui tombe derrière, le mur des jeux, le tapis de neige
 * et le défilé, puis passe le reflet sur les noms, et éteint l'image quand le joueur s'en va. Sans Phaser, testé.
 */

/** Une image chargée : ses pixels RGBA. */
export interface ImageDuGenerique {
  readonly l: number;
  readonly h: number;
  readonly rgba: Uint8ClampedArray;
}

export type LireImage = (cle: string) => ImageDuGenerique | null;

/** Les teintes des petites lettres. */
export const TONS: Readonly<Record<Ton, Teinte>> = {
  /** Le rôle : l'or des lettres du jeu. */
  role: [255, 204, 68],
  /** La précision : le bleu pâle de la neige dans la nuit. */
  precision: [159, 177, 230],
  /** Le titre d'un jeu : le blanc de la neige. */
  titre: [238, 238, 255],
  /** Le studio et l'année, le photographe : un gris bleuté. */
  credit: [130, 134, 172],
};
const OMBRE: Teinte = [7, 5, 15];
/** Le bord d'un cadre vide, quand une image manque. */
const CADRE_VIDE: Teinte = [58, 62, 104];

/** La bande entière : les images à leur place, les lettres par-dessus. */
export function bandeDuGenerique(mise: MiseEnPage, lire: LireImage): Bande {
  const b = bande(W, mise.hauteur);
  for (const el of mise.elements) {
    if (el.sorte === 'image') {
      const img = el.vide ? null : lire(el.cle);
      if (img) {
        for (let y = 0; y < el.h; y++)
          for (let x = 0; x < el.l; x++) {
            const s = (y * img.l + x) * 4;
            if (img.rgba[s + 3] === 0) continue;
            const d = ((el.y + y) * b.largeur + el.x + x) * 4;
            b.rgba[d] = img.rgba[s];
            b.rgba[d + 1] = img.rgba[s + 1];
            b.rgba[d + 2] = img.rgba[s + 2];
            b.rgba[d + 3] = 255;
          }
      } else {
        // Un cadre vide : le générique défile quand même.
        for (let x = 0; x < el.l; x++)
          for (const y of [el.y, el.y + el.h - 1]) {
            const d = (y * b.largeur + el.x + x) * 4;
            b.rgba.set([CADRE_VIDE[0], CADRE_VIDE[1], CADRE_VIDE[2], 255], d);
          }
        for (let y = el.y; y < el.y + el.h; y++)
          for (const x of [el.x, el.x + el.l - 1]) {
            const d = (y * b.largeur + x) * 4;
            b.rgba.set([CADRE_VIDE[0], CADRE_VIDE[1], CADRE_VIDE[2], 255], d);
          }
      }
    }
  }
  for (const el of mise.elements) {
    if (el.sorte === 'petit') ecrirePetit(b, el.texte, el.x, el.y, TONS[el.ton], OMBRE);
    else if (el.sorte === 'grand') ecrireGrand(b, el.texte, el.x, el.y);
  }
  return b;
}

/** L'ombre d'une vignette du mur, portée en bas à droite : plus grande pour une vignette plus proche. */
const OMBRE_DU_MUR: Teinte = [3, 2, 8];

/**
 * Le mur des jeux au pas `pas` (mur.ts) : les vignettes posées, de la plus lointaine à la plus proche, puis celles qui volent,
 * par-dessus, la plus petite d'abord. Chacune est agrandie ou réduite au plus proche (sans nouvelle couleur), avec son ombre.
 * Après l'éclat, la caméra recule : tout le mur rapetisse vers son haut.
 */
export function dessinerLeMur(sortie: Uint8ClampedArray, planche: ImageDuGenerique, places: readonly Place[], pas: number): void {
  const lum = lumiereDuMur(pas);
  const g = reculDuMur(pas);
  const vues: { p: Place; cx: number; cy: number; echelle: number; posee: boolean }[] = [];
  for (const p of places) {
    const v = enVol(p, pas);
    if (!v) continue;
    const c = recule(v.cx, v.cy, g);
    vues.push({ p, cx: c.x, cy: c.y, echelle: v.echelle * g, posee: v.posee });
  }
  vues.sort((a, b) => (a.posee === b.posee ? a.echelle - b.echelle : a.posee ? -1 : 1));
  for (const v of vues) {
    const l = Math.round(VIGNETTE.l * v.echelle);
    const h = Math.round(VIGNETTE.h * v.echelle);
    if (l < 1 || h < 1) continue;
    const x0 = Math.round(v.cx - l / 2);
    const y0 = Math.round(v.cy - h / 2);
    const sx0 = (v.p.jeu % PLANCHE.colonnes) * VIGNETTE.l;
    const sy0 = Math.floor(v.p.jeu / PLANCHE.colonnes) * VIGNETTE.h;
    const d = Math.max(1, Math.round(3 * v.echelle));
    for (let y = 0; y < h; y++) {
      const ys = sy0 + Math.floor((y * VIGNETTE.h) / h);
      for (let x = 0; x < l; x++) {
        // L'ombre d'abord, là où la vignette ne la recouvrira pas.
        const xo = x0 + x + d;
        const yo = y0 + y + d;
        if ((x + d >= l || y + d >= h) && xo >= 0 && yo >= 0 && xo < W && yo < H) {
          const o = (yo * W + xo) * 4;
          sortie[o] = OMBRE_DU_MUR[0];
          sortie[o + 1] = OMBRE_DU_MUR[1];
          sortie[o + 2] = OMBRE_DU_MUR[2];
        }
        const xe = x0 + x;
        const ye = y0 + y;
        if (xe < 0 || ye < 0 || xe >= W || ye >= H) continue;
        const s = (ys * planche.l + sx0 + Math.floor((x * VIGNETTE.l) / l)) * 4;
        const o = (ye * W + xe) * 4;
        sortie[o] = planche.rgba[s] * lum;
        sortie[o + 1] = planche.rgba[s + 1] * lum;
        sortie[o + 2] = planche.rgba[s + 2] * lum;
      }
    }
  }
}

/** Le tapis de neige du défilé, du haut (éclairé) vers le bas : une teinte par ligne. */
const NEIGE_AU_SOL: readonly Teinte[] = [
  [238, 238, 255],
  [206, 212, 244],
  [178, 188, 232],
  [160, 170, 222],
  [142, 152, 208],
  [124, 134, 194],
];

/** Le tapis de neige : il monte du bas de l'écran pendant que la caméra recule. */
export function dessinerLeSol(sortie: Uint8ClampedArray, pas: number): void {
  const u = (1 - reculDuMur(pas)) / (1 - RECUL);
  if (u <= 0) return;
  const descente = Math.round((H - SOL) * (1 - u));
  for (let i = 0; i < NEIGE_AU_SOL.length; i++) {
    const y = SOL + i + descente;
    if (y >= H) break;
    const [r, v, b] = NEIGE_AU_SOL[i];
    for (let x = 0, o = y * W * 4; x < W; x++, o += 4) {
      sortie[o] = r;
      sortie[o + 1] = v;
      sortie[o + 2] = b;
    }
  }
}

/**
 * Le défilé (defile.ts) : chaque pièce de chaque passant, à sa taille (au plus proche), retournée s'il le faut, bercée.
 * Ceux qui apparaissent se mêlent à la nuit pendant leur fondu (un effet : une vraie transparence). Sans `fondus`, ils sont
 * entiers : le pixel art seul, pour compter ses couleurs.
 */
export function dessinerLeDefile(sortie: Uint8ClampedArray, vus: readonly Vu[], lire: LireImage, fondus = true): void {
  for (const vu of vus) {
    const a = fondus ? vu.alpha : 1;
    if (a <= 0) continue;
    for (const q of vu.passant.pieces) {
      const img = lire(q.images[imageDeLaPiece(q, vu.t)]);
      if (!img) continue;
      const l = Math.max(1, Math.round(img.l * q.echelle));
      const h = Math.max(1, Math.round(img.h * q.echelle));
      const x0 = vu.x + q.dx + Math.floor((Math.round(q.l * q.echelle) - l) / 2);
      const y0 = vu.passant.bas - q.dy - bercement(q, vu.t) - h;
      for (let y = 0; y < h; y++) {
        const ye = y0 + y;
        if (ye < 0 || ye >= H) continue;
        const sy = Math.floor((y * img.h) / h);
        for (let x = 0; x < l; x++) {
          const xe = x0 + x;
          if (xe < 0 || xe >= W) continue;
          const fx = Math.floor((x * img.l) / l);
          const s = (sy * img.l + (q.miroir ? img.l - 1 - fx : fx)) * 4;
          if (img.rgba[s + 3] < 128) continue;
          const o = (ye * W + xe) * 4;
          if (a >= 1) {
            sortie[o] = img.rgba[s];
            sortie[o + 1] = img.rgba[s + 1];
            sortie[o + 2] = img.rgba[s + 2];
          } else {
            sortie[o] += (img.rgba[s] - sortie[o]) * a;
            sortie[o + 1] += (img.rgba[s + 1] - sortie[o + 1]) * a;
            sortie[o + 2] += (img.rgba[s + 2] - sortie[o + 2]) * a;
          }
        }
      }
    }
  }
}

/** La nuit derrière, une teinte par ligne (le copper) : du bleu nuit en haut au violet doux en bas. */
const NUIT_HAUT: Teinte = [6, 4, 20];
const NUIT_BAS: Teinte = [24, 14, 46];

/** Le reflet qui passe sur les noms : une bande en biais, une fois toutes les cinq secondes. */
export const PERIODE_DU_REFLET = 250;
const LARGEUR_DU_REFLET = 3;

export class RenduDuGenerique {
  private readonly nuit = new Uint8Array(H * 3);
  private readonly neige: Neige;
  private readonly places = placesDuMur();
  private sortie: Uint8ClampedArray | null = null;
  private readonly poser = (x: number, y: number, c: Rgb) => {
    const s = this.sortie;
    if (!s || x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    s[o] = c[0];
    s[o + 1] = c[1];
    s[o + 2] = c[2];
  };

  constructor(
    readonly bande: Bande,
    readonly milieuDuStudio: number,
    /** La planche des vignettes du mur ; sans elle, pas de mur. */
    readonly planche: ImageDuGenerique | null = null,
    /** Les images du défilé ; sans elles, pas de défilé. */
    readonly lireDefile: LireImage | null = null,
    graine = 25121986,
  ) {
    for (let y = 0; y < H; y++) {
      const u = y / (H - 1);
      for (let c = 0; c < 3; c++) this.nuit[y * 3 + c] = Math.round(NUIT_HAUT[c] + (NUIT_BAS[c] - NUIT_HAUT[c]) * u);
    }
    this.neige = neige({ densite: 0.7, vent: 4, souffle: 6, tient: false, graine });
  }

  /** Un pas des effets (la neige). */
  pas(): void {
    this.neige.pas();
  }

  dessiner(e: EtatDuGenerique, sortie: Uint8ClampedArray): void {
    this.sortie = sortie;
    // La nuit.
    for (let y = 0; y < H; y++) {
      const r = this.nuit[y * 3];
      const g = this.nuit[y * 3 + 1];
      const b = this.nuit[y * 3 + 2];
      for (let x = 0, o = y * W * 4; x < W; x++, o += 4) {
        sortie[o] = r;
        sortie[o + 1] = g;
        sortie[o + 2] = b;
        sortie[o + 3] = 255;
      }
    }
    // La neige qui tombe derrière.
    this.neige.dessiner(this.poser, 'derriere');
    // Le mur des jeux, à la fin ; le sol et le défilé, quand la caméra a reculé.
    if (this.planche) dessinerLeMur(sortie, this.planche, this.places, e.pas);
    dessinerLeSol(sortie, e.pas);
    if (this.lireDefile) dessinerLeDefile(sortie, defileAuPas(e.pas), this.lireDefile);
    // La bande ; après l'éclat, le nom du studio monte avec le milieu du mur.
    const haut = hautDeLaBande(e, this.milieuDuStudio) + Math.round(H / 2 - recule(W / 2, H / 2, reculDuMur(e.pas)).y);
    const bd = this.bande;
    const reflet = (e.pas % PERIODE_DU_REFLET) * 4 - 80;
    for (let y = 0; y < H; y++) {
      const ligne = haut + y;
      if (ligne < 0 || ligne >= bd.hauteur) continue;
      for (let x = 0; x < W; x++) {
        const s = (ligne * W + x) * 4;
        if (bd.rgba[s + 3] === 0) continue;
        const o = (y * W + x) * 4;
        let r = bd.rgba[s];
        let g = bd.rgba[s + 1];
        let b = bd.rgba[s + 2];
        // Le reflet, seulement sur le corps des grandes lettres.
        if (bd.chrome[ligne * W + x] === 1) {
          const d = x + y - reflet;
          if (d >= 0 && d < LARGEUR_DU_REFLET) {
            r += (255 - r) * 0.7;
            g += (255 - g) * 0.7;
            b += (255 - b) * 0.7;
          }
        }
        sortie[o] = r;
        sortie[o + 1] = g;
        sortie[o + 2] = b;
      }
    }
    // Quelques flocons devant.
    this.neige.dessiner(this.poser, 'devant');
    // Le noir de la fin.
    const l = lumiere(e);
    if (l < 1) for (let i = 0; i < W * H * 4; i += 4) {
      sortie[i] *= l;
      sortie[i + 1] *= l;
      sortie[i + 2] *= l;
    }
    this.sortie = null;
  }
}
