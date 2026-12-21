import { H, W } from '../config';
import { pointsDuGlyphe } from '../gfx/glyphs';
import type { Rgb } from '../gfx/copper';
import type { Poser } from '../gfx/lutin';
import { bayer, rgb } from '../gfx/palette';
import { emballer, vue32 } from '../gfx/tampon';
import { bruit } from '../ouverture/givre';
import { FEUILLE, type LigneEcrite, TACHE } from './lettre';

/**
 * La feuille de cahier des deux lettres (celle de la bouteille, et la seconde, src/fin/) : son papier, la tache d'eau qui noie la
 * signature, ses lettres. Le papier ne bouge pas : il se calcule une fois, en pixels prêts à copier, une ligne d'un coup.
 */

/** Les couleurs de la feuille de cahier. */
export const COULEURS_FEUILLE = {
  papier: rgb('#f3ecd6'),
  fibre: rgb('#e8dfc4'),
  bord: rgb('#cfc3a2'),
  ligne: rgb('#a9bde3'),
  marge: rgb('#e08a96'),
  encre: rgb('#26348a'),
  encrePale: rgb('#4652a6'),
  aureole: rgb('#ddd0ac'),
  rouleau: ['#9a8c6a', '#c2b593', '#e6dcc0', '#f8f3e4', '#fdf9ee'].map(rgb),
  tache: ['#5a63ad', '#7d86c4', '#a8aedb'].map(rgb),
};

/**
 * Au-delà de cette distance de la tache (en rayons), aucun pixel ne peut être de l'auréole : celle-ci demande une distance
 * de 1,325 au plus, ou de 2,325 sous une coulure (`dansLaTache` : la distance, plus un bruit de ± 0,175, moins 1 sous une coulure).
 */
const LOIN_DE_LA_TACHE = 2.5;
const AUREOLE = [0.95, 1.15] as const;

/** Où est un pixel par rapport à la tache : 0 en son milieu, 1 à son bord, plus loin au-delà. (dx, dy) : depuis son centre ; (x, y) : à l'écran. */
function dansLaTache(dx: number, dy: number, x: number, y: number): number {
  const coulure = dy > 0 && Math.abs(((dx + 40) % 13) - 6) < 1 && dy < 8 + bruit(Math.floor((dx + 40) / 13), 9) * 16;
  return Math.hypot(dx / TACHE.rx, dy / TACHE.ry) + (bruit(x >> 1, y >> 1) - 0.5) * 0.35 + (coulure ? -1 : 0);
}

const EN_OCTETS = new Uint8Array(0);
/** Le papier de chaque hauteur de feuille : ses fibres, les lignes du cahier, la marge rouge, le bord ; un mot par pixel. */
const papiers = new Map<number, Int32Array>();
function papier(hauteur: number): Int32Array {
  let p = papiers.get(hauteur);
  if (p) return p;
  const F = FEUILLE;
  const C = COULEURS_FEUILLE;
  const mot = (c: Rgb) => emballer(c, EN_OCTETS);
  const [uni, fibre, ligne, marge, bord] = [mot(C.papier), mot(C.fibre), mot(C.ligne), mot(C.marge), mot(C.bord)];
  p = new Int32Array(F.largeur * hauteur);
  for (let py = 0; py < hauteur; py++) {
    const reglee = py > F.haut && (py - F.haut - 10) % F.interligne === 0;
    for (let px = 0; px < F.largeur; px++) {
      let c = bruit(F.x + px, py) > 0.93 ? fibre : uni;
      if (reglee) c = ligne;
      if (px === F.marge) c = marge;
      if (px === 0 || px === F.largeur - 1) c = bord;
      p[py * F.largeur + px] = c;
    }
  }
  papiers.set(hauteur, p);
  return p;
}

/**
 * Pose le papier, son haut à la ligne `haut` de l'écran, déroulé sur `deroule` pixels ; puis l'auréole laissée par l'eau autour de la
 * tache, dont le centre est à la ligne `yTache`. `hauteur` : celle de toute la feuille.
 */
export function poserLePapier(sortie: Uint8ClampedArray | Uint8Array, poser: Poser, haut: number, deroule: number, hauteur: number, yTache: number): void {
  const F = FEUILLE;
  const p = papier(hauteur);
  const y0 = Math.max(0, haut);
  const y1 = Math.min(H, haut + deroule);
  const s32 = vue32(sortie);
  const octets = s32 ? null : new Uint8Array(p.buffer);
  for (let y = y0; y < y1; y++) {
    const o = (y - haut) * F.largeur;
    if (s32) s32.set(p.subarray(o, o + F.largeur), y * W + F.x);
    else if (octets) sortie.set(octets.subarray(4 * o, 4 * (o + F.largeur)), 4 * (y * W + F.x));
  }
  const rx = LOIN_DE_LA_TACHE * TACHE.rx;
  const ry = LOIN_DE_LA_TACHE * TACHE.ry;
  for (let y = Math.max(y0, Math.ceil(yTache - ry)); y < y1 && y <= yTache + ry; y++) {
    for (let dx = Math.max(-TACHE.x, -rx); dx < F.largeur - TACHE.x && dx <= rx; dx++) {
      const x = F.x + TACHE.x + dx;
      const d = dansLaTache(dx, y - yTache, x, y);
      if (d > AUREOLE[0] && d < AUREOLE[1]) poser(x, y, COULEURS_FEUILLE.aureole);
    }
  }
}

/** La tache d'encre délavée qui noie la signature, et ses coulures. `sur` : pose un pixel sur la feuille seulement. */
export function poserLaTache(sur: Poser, yTache: number): void {
  const xTache = FEUILLE.x + TACHE.x;
  for (let y = Math.max(0, yTache - TACHE.ry - 4); y < Math.min(H, yTache + 30); y++) {
    for (let dx = -TACHE.rx - 4; dx < TACHE.rx + 4; dx++) {
      const x = xTache + dx;
      const d = dansLaTache(dx, y - yTache, x, y);
      if (d >= 1) continue;
      const k = d < 0.45 ? 0 : d < 0.75 ? 1 : 2;
      if (k < 2 || bayer(x, y) < 0.6) sur(x, y, COULEURS_FEUILLE.tache[k]);
    }
  }
}

/** Une lettre d'une ligne : sa colonne dans la feuille, son petit saut d'un pixel, ses points (x, y, x, y…). */
export interface LettrePosee {
  x: number;
  dy: number;
  points: Int8Array;
}
const lettresDesLignes = new WeakMap<LigneEcrite, readonly LettrePosee[]>();

/** Les lettres d'une ligne, un peu de travers, comme un enfant les écrit ; placées une fois, puis gardées. */
export function lettresDe(l: LigneEcrite): readonly LettrePosee[] {
  let lettres = lettresDesLignes.get(l);
  if (!lettres) {
    lettres = [...l.texte].map((ch, i) => ({
      x: l.x + i * 6,
      // Une lettre sur quatre monte d'un pixel ; pas les lettres accentuées, dont l'accent toucherait la ligne du dessus.
      dy: bruit(i * 7 + l.n, 3) > 0.72 && /[A-Z0-9]/.test(ch) ? -1 : 0,
      points: pointsDuGlyphe(ch.charCodeAt(0)),
    }));
    lettresDesLignes.set(l, lettres);
  }
  return lettres;
}
