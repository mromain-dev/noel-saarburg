import { H, W } from '../config';
import { generateur } from '../core/hasard';
import { GLYPH_TOP, CELL_W, pointsDuGlyphe } from '../gfx/glyphs';
import { CARTOUCHES, CHOIX_DE_LA_PAUSE, type EtatDeLaPause, PLAQUE, Y_DU_TITRE, largeurDuTexte, noir, presence } from './pause';

/**
 * L'image de la pause, sans Phaser (les tests la dessinent aussi) : une image transparente posée sur l'épreuve figée.
 * Un voile de nuit descend sur le jeu, la neige continue de tomber devant, doucement, et la plaque bleu nuit
 * cerclée d'or porte « PAUSE » et les deux choix, le choix éclairé dans un cartouche chaud qui respire.
 *
 * Le voile et la neige sont des effets calculés (une vraie transparence, permise : CLAUDE.md, « Couleurs »).
 * Aucune allocation pendant `dessiner()`.
 */

type Rgb = readonly [number, number, number];

const NUIT: Rgb = [0x08, 0x0a, 0x24];
const PLAQUE_FOND: Rgb = [0x10, 0x14, 0x3a];
const PLAQUE_BORD: Rgb = [0x3a, 0x4a, 0x8a];
const OR: Rgb = [0xe3, 0x9b, 0x27];
const OR_VIF: Rgb = [0xff, 0xe6, 0xa0];
const GIVRE: Rgb = [0xee, 0xee, 0xff];
const GIVRE_DOUX: Rgb = [0x9d, 0xb0, 0xe3];
/** Le cœur du cartouche éclairé : une braise qui respire entre ces deux teintes. */
const BRAISE_A: Rgb = [0x4a, 0x24, 0x10];
const BRAISE_B: Rgb = [0x6e, 0x3a, 0x14];

/** L'opacité du voile, tout à fait descendu : on devine encore le jeu derrière. */
const VOILE = 0.62;
/** L'opacité de la plaque. */
const OPACITE_PLAQUE = 0.94;

/** Les flocons, en trois plans : les lointains, petits et lents ; les proches, plus gros, plus vifs. */
const NB_FLOCONS = 48;

export class RenduDeLaPause {
  private readonly fx = new Float32Array(NB_FLOCONS);
  private readonly fy = new Float32Array(NB_FLOCONS);
  private readonly plan = new Uint8Array(NB_FLOCONS);
  private readonly phase = new Float32Array(NB_FLOCONS);
  private readonly braise: [number, number, number] = [0, 0, 0];

  constructor(graine = 1225) {
    const h = generateur(graine);
    for (let i = 0; i < NB_FLOCONS; i++) {
      this.fx[i] = h() * W;
      this.fy[i] = h() * H;
      this.plan[i] = Math.floor(h() * 3);
      this.phase[i] = h() * Math.PI * 2;
    }
  }

  /** Dessine la pause dans `d` (W × H, RGBA) : tout est effacé, puis peint, avec sa transparence. */
  dessiner(e: EtatDeLaPause, d: Uint8ClampedArray): void {
    d.fill(0);
    const p = presence(e);
    const n = noir(e);
    const t = e.pas;

    // 1. Le voile de nuit sur le jeu figé.
    remplir(d, 0, 0, W, H, NUIT, VOILE * p);

    // 2. La neige, qui tombe toujours : le monde s'est arrêté, pas elle.
    for (let i = 0; i < NB_FLOCONS; i++) {
      const plan = this.plan[i];
      const vitesse = 0.12 + plan * 0.1;
      const y = Math.floor((this.fy[i] + t * vitesse) % H);
      const x = Math.floor((this.fx[i] + Math.sin(t * 0.02 + this.phase[i]) * (2 + plan * 2) + W) % W);
      const a = (0.35 + plan * 0.25) * p;
      poser(d, x, y, GIVRE, a);
      if (plan === 2) {
        poser(d, x + 1, y, GIVRE, a * 0.6);
        poser(d, x, y + 1, GIVRE, a * 0.6);
      }
    }

    // 3. La plaque, cerclée d'or, ses coins arrondis d'un pixel.
    const ap = OPACITE_PLAQUE * p;
    remplir(d, PLAQUE.x + 1, PLAQUE.y + 1, PLAQUE.l - 2, PLAQUE.h - 2, PLAQUE_FOND, ap);
    cadre(d, PLAQUE.x, PLAQUE.y, PLAQUE.l, PLAQUE.h, OR, ap, true);
    cadre(d, PLAQUE.x + 2, PLAQUE.y + 2, PLAQUE.l - 4, PLAQUE.h - 4, PLAQUE_BORD, ap, false);

    // 4. « PAUSE », entre deux petits flocons d'or.
    const titre = 'PAUSE';
    const xt = Math.round((W - largeurDuTexte(titre)) / 2);
    ecrire(d, titre, xt, Y_DU_TITRE, GIVRE, p);
    flocon(d, xt - 12, Y_DU_TITRE + 3, OR, p);
    flocon(d, xt + largeurDuTexte(titre) + 11, Y_DU_TITRE + 3, OR, p);

    // 5. Les choix : l'éclairé dans un cartouche chaud qui respire, les autres cerclés de nuit.
    const souffle = 0.5 + 0.5 * Math.sin(t * 0.08);
    const braise = this.braise;
    for (let k = 0; k < 3; k++) braise[k] = Math.round(BRAISE_A[k] + (BRAISE_B[k] - BRAISE_A[k]) * souffle);
    for (let i = 0; i < CHOIX_DE_LA_PAUSE.length; i++) {
      const c = CARTOUCHES[i];
      const eclaire = i === e.selection;
      if (eclaire) {
        remplir(d, c.x + 1, c.y + 1, c.l - 2, c.h - 2, braise, ap);
        cadre(d, c.x, c.y, c.l, c.h, OR, ap, true);
      } else cadre(d, c.x, c.y, c.l, c.h, PLAQUE_BORD, ap, true);
      const texte = CHOIX_DE_LA_PAUSE[i].texte;
      ecrire(d, texte, Math.round(c.x + (c.l - largeurDuTexte(texte)) / 2), c.y + 5, eclaire ? OR_VIF : GIVRE_DOUX, p);
    }

    // 6. Vers l'écran titre : tout s'éteint au noir, le jeu derrière aussi.
    if (n > 0) eteindre(d, n);
  }
}

/** Pose une couleur d'opacité `a` par-dessus ce qui est déjà là (transparence vraie, en alpha droit). */
function poser(d: Uint8ClampedArray, x: number, y: number, c: Rgb, a: number): void {
  if (x < 0 || x >= W || y < 0 || y >= H || a <= 0) return;
  const o = (y * W + x) * 4;
  const ad = d[o + 3] / 255;
  const ar = a + ad * (1 - a);
  if (ar <= 0) return;
  for (let k = 0; k < 3; k++) d[o + k] = Math.round((c[k] * a + d[o + k] * ad * (1 - a)) / ar);
  d[o + 3] = Math.round(ar * 255);
}

function remplir(d: Uint8ClampedArray, x0: number, y0: number, l: number, h: number, c: Rgb, a: number): void {
  const x1 = Math.min(W, x0 + l);
  const y1 = Math.min(H, y0 + h);
  for (let y = Math.max(0, y0); y < y1; y++) for (let x = Math.max(0, x0); x < x1; x++) poser(d, x, y, c, a);
}

/** Un cadre d'un pixel ; `arrondi` : sans ses quatre coins. */
function cadre(d: Uint8ClampedArray, x0: number, y0: number, l: number, h: number, c: Rgb, a: number, arrondi: boolean): void {
  const r = arrondi ? 1 : 0;
  for (let x = x0 + r; x < x0 + l - r; x++) {
    poser(d, x, y0, c, a);
    poser(d, x, y0 + h - 1, c, a);
  }
  for (let y = y0 + 1; y < y0 + h - 1; y++) {
    poser(d, x0, y, c, a);
    poser(d, x0 + l - 1, y, c, a);
  }
}

/** Un texte dans la police du jeu ; (x0, y0) : le haut des majuscules. Une ombre de nuit d'un pixel, en bas à droite. */
function ecrire(d: Uint8ClampedArray, texte: string, x0: number, y0: number, c: Rgb, a: number): void {
  lettres(d, texte, x0 + 1, y0 + 1, NUIT, a);
  lettres(d, texte, x0, y0, c, a);
}

function lettres(d: Uint8ClampedArray, texte: string, x0: number, y0: number, c: Rgb, a: number): void {
  for (let k = 0; k < texte.length; k++) {
    const pts = pointsDuGlyphe(texte.charCodeAt(k));
    for (let i = 0; i < pts.length; i += 2) poser(d, x0 + k * CELL_W + pts[i], y0 + pts[i + 1] - GLYPH_TOP, c, a);
  }
}

/** Un petit flocon de cinq pixels de haut, centré en (cx, cy). */
function flocon(d: Uint8ClampedArray, cx: number, cy: number, c: Rgb, a: number): void {
  for (let k = -2; k <= 2; k++) {
    poser(d, cx + k, cy, c, a);
    if (k !== 0) poser(d, cx, cy + k, c, a);
  }
  for (let dy = -1; dy <= 1; dy += 2) for (let dx = -1; dx <= 1; dx += 2) poser(d, cx + dx, cy + dy, c, a * 0.6);
}

/** Éteint l'image au noir, de `n` (0 à 1) : la pause, et le jeu qu'on devine derrière, sous un noir qui monte. */
function eteindre(d: Uint8ClampedArray, n: number): void {
  for (let o = 0; o < d.length; o += 4) {
    const ad = d[o + 3] / 255;
    const ar = n + ad * (1 - n);
    if (ar <= 0) continue;
    const k = (ad * (1 - n)) / ar;
    d[o] = Math.round(d[o] * k);
    d[o + 1] = Math.round(d[o + 1] * k);
    d[o + 2] = Math.round(d[o + 2] * k);
    d[o + 3] = Math.round(ar * 255);
  }
}
