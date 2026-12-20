/**
 * Les dessins du vol, faits par code en attendant les images (docs/evasion.md, partie B, étape 2). Sans Phaser.
 *
 * Chaque dessin est une petite toile de numéros de teinte (0 : transparent), faite une fois au départ :
 * - le décor, en bandes qui se répètent : les nuages, les collines et le château, les toits de Saarburg, la Sarre,
 *   les montagnes, la forêt, les grands sapins, la mer de nuages du matin ;
 * - la sortie, une seule fois : le mur de la grande maison et sa fenêtre, la cascade, le pont ;
 * - les lutins (la navette est calculée à part, `navette3d.ts`) : les papillotes et les sucettes qui volent, les ombres
 *   à chapeau et leurs corbeaux, le chapeau qui tombe en tournant, les barreaux, les ailes,
 *   la bouteille qui flotte, le sapin illuminé suspendu. L'éclat d'un bonbon est un effet, calculé à l'image (`rendu.ts`).
 *
 * Chaque toile a sa famille de teintes (`Famille`) : un tableau de mots de couleur, rangés par numéro.
 * Une teinte peut changer pendant le jeu (l'eau qui coule, les guirlandes) : c'est un cycle de couleurs, comme sur l'Amiga.
 * Tous les dessins regardent vers la droite, sauf les ombres et leurs corbeaux, qui viennent de la droite.
 */

import { H } from '../../config';
import { melange, pasDuHasard } from '../../core/hasard';
import { rgb } from '../../gfx/palette';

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

/** Une ellipse pleine ; `k` peut dépendre de la place dans l'ellipse (u, v de −1 à 1). */
function ellipse(t: Toile, cx: number, cy: number, rx: number, ry: number, k: number | ((u: number, v: number, x: number, y: number) => number)): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const u = (x - cx) / rx;
      const v = (y - cy) / ry;
      if (u * u + v * v > 1) continue;
      const n = typeof k === 'number' ? k : k(u, v, x, y);
      if (n) poser(t, x, y, n);
    }
}

/** Un trait d'un pixel. */
function trait(t: Toile, x0: number, y0: number, x1: number, y1: number, k: number): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let s = 0; s <= n; s++) poser(t, x0 + ((x1 - x0) * s) / n, y0 + ((y1 - y0) * s) / n, k);
}

/** Un triangle plein (un toit, un sapin). */
function triangle(t: Toile, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, k: number | ((x: number, y: number) => number)): void {
  const x0 = Math.floor(Math.min(ax, bx, cx));
  const x1 = Math.ceil(Math.max(ax, bx, cx));
  const y0 = Math.floor(Math.min(ay, by, cy));
  const y1 = Math.ceil(Math.max(ay, by, cy));
  const cote = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => (qx - px) * (ry - py) - (qy - py) * (rx - px);
  const aire = cote(ax, ay, bx, by, cx, cy);
  if (aire === 0) return;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const w0 = cote(bx, by, cx, cy, px, py) / aire;
      const w1 = cote(cx, cy, ax, ay, px, py) / aire;
      const w2 = cote(ax, ay, bx, by, px, py) / aire;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      poser(t, x, y, typeof k === 'number' ? k : k(x, y));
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
  let h = melange(graine, 0x7a11);
  return () => (h = pasDuHasard(h)) / 4294967296;
}

/** Une toile tournée de `angle` radians autour de son milieu, au plus proche (sans mélange : du pixel art). */
export function tourner(t: Toile, angle: number): Toile {
  const cote = Math.ceil(Math.sqrt(t.l * t.l + t.h * t.h)) | 1;
  const r = toile(cote, cote);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const mx = (t.l - 1) / 2;
  const my = (t.h - 1) / 2;
  const m = (cote - 1) / 2;
  for (let y = 0; y < cote; y++)
    for (let x = 0; x < cote; x++) {
      const dx = x - m;
      const dy = y - m;
      const u = Math.round(dx * c + dy * s + mx);
      const v = Math.round(-dx * s + dy * c + my);
      r.px[y * cote + x] = lire(t, u, v);
    }
  return r;
}

// ---------- Les couleurs ----------

/**
 * Une couleur en un nombre, rangée comme dans un tampon RGBA lu en mots de 32 bits (petit-boutiste).
 * Le nombre est signé (l'opacité met le premier bit à 1) : il reste un petit entier, que le moteur JavaScript n'emballe jamais.
 */
export function mot(hex: string): number {
  const [r, g, b] = rgb(hex);
  return (255 << 24) | (b << 16) | (g << 8) | r;
}

/** Une teinte entre deux mots de couleur, dosée par un entier `n` de 0 à 1024. */
export function entreDose(a: number, b: number, n: number): number {
  const r = (a & 255) + ((((b & 255) - (a & 255)) * n) >> 10);
  const g = ((a >>> 8) & 255) + (((((b >>> 8) & 255) - ((a >>> 8) & 255)) * n) >> 10);
  const bl = ((a >>> 16) & 255) + (((((b >>> 16) & 255) - ((a >>> 16) & 255)) * n) >> 10);
  return (255 << 24) | (bl << 16) | (g << 8) | r;
}

/** Une famille de teintes, rangées par numéro (le 0, transparent, ne sert pas). */
export type Famille = Int32Array;

export function famille(teintes: readonly string[]): Famille {
  const f = new Int32Array(teintes.length + 1);
  teintes.forEach((h, i) => (f[i + 1] = mot(h)));
  return f;
}

/** Un cycle de couleurs : les numéros `de` à `a` d'une famille tournent, un cran tous les `pas` pas. */
export interface Cycle {
  de: number;
  a: number;
  pas: number;
}

// ---------- Le décor : les bandes ----------

/** Une bande du décor : sa toile, son haut à l'écran, sa vitesse (1 : celle du vol), sa famille, ses cycles. */
export interface Bande {
  nom: string;
  toile: Toile;
  haut: number;
  vitesse: number;
  teintes: Famille;
  /** Les teintes d'origine, d'où les cycles repartent à chaque image. */
  base: Famille;
  cycles: readonly Cycle[];
  /** Elle se répète (d'ordinaire) ; sinon, elle passe une fois (la sortie). */
  repete: boolean;
  /** Les colonnes où elle peut s'arrêter quand le décor change (entre deux maisons) ; sans elles, partout. */
  coupes?: Uint8Array;
}

function bande(nom: string, t: Toile, haut: number, vitesse: number, teintes: readonly string[], cycles: readonly Cycle[] = [], repete = true): Bande {
  const base = famille(teintes);
  return { nom, toile: t, haut, vitesse, teintes: base.slice(), base, cycles, repete };
}

/** Une ligne de crête qui ondule, raccordée à ses deux bouts (la bande se répète sans couture). */
function crete(l: number, graine: number, ondes: readonly [number, number][]): Float32Array {
  const g = hasardFixe(graine);
  const r = new Float32Array(l);
  const phases = ondes.map(() => g() * Math.PI * 2);
  for (let x = 0; x < l; x++) {
    let v = 0;
    ondes.forEach(([periodes, ampleur], i) => (v += ampleur * Math.sin((x / l) * periodes * Math.PI * 2 + phases[i])));
    r[x] = v;
  }
  return r;
}

/** Les nuages : des bosses rondes sur un dessous plat, le dessus éclairé. Numéros : 1 dessous, 2 corps, 3 dessus. */
function nuages(l: number, h: number, graine: number, n: number, taille: number, plats = false): Toile {
  const t = toile(l, h);
  const g = hasardFixe(graine);
  for (let i = 0; i < n; i++) {
    const cx = g() * l;
    const bas = h - 2 - g() * (h * 0.35);
    const largeur = taille * (0.6 + g() * 0.8);
    const bosses = 2 + Math.floor(g() * 4);
    for (let b = 0; b < bosses; b++) {
      const bx = cx + (b - bosses / 2) * largeur * 0.45 + g() * 4;
      const r = largeur * (0.3 + g() * 0.25) * (plats ? 0.55 : 1);
      // Chaque bosse, posée trois fois (à gauche, au milieu, à droite) : la bande se raccorde.
      for (const dx of [-l, 0, l])
        ellipse(t, bx + dx, bas - r * 0.4, r, r * (plats ? 0.45 : 0.7), (_u, v, _x, y) => {
          if (y > bas) return 0;
          if (y > bas - 2) return 1;
          return v < -0.45 ? 3 : 2;
        });
    }
  }
  return t;
}

/** Les nuages hauts de la nuit : de longs traits minces. */
function nuagesHauts(): Bande {
  return bande('nuages-hauts', nuages(640, 34, 11, 9, 46, true), 26, 0.05, ['#10143e', '#1a2058', '#2c3674']);
}

/** Les nuées roses du matin, tout en haut. */
function nueesDuMatin(): Bande {
  return bande('nuees', nuages(640, 34, 12, 8, 50, true), 24, 0.05, ['#b46a9a', '#e28eaa', '#ffd0c0']);
}

/** Les collines au loin, et le château de Saarburg sur son rocher, une fenêtre allumée. */
function collinesEtChateau(): Bande {
  const l = 640;
  const h = 74;
  const t = toile(l, h);
  const loin = crete(l, 21, [[3, 7], [7, 3], [13, 1.5]]);
  const pres = crete(l, 22, [[4, 6], [9, 3]]);
  for (let x = 0; x < l; x++) {
    const y1 = Math.round(26 + loin[x]);
    for (let y = y1; y < h; y++) poser(t, x, y, y < y1 + 2 ? 3 : 1);
    const y2 = Math.round(44 + pres[x]);
    for (let y = y2; y < h; y++) poser(t, x, y, y < y2 + 2 ? 4 : 2);
  }
  // Le château : un rocher, des murs, une tour ronde, à un seul endroit de la bande.
  const cx = 420;
  ellipse(t, cx, 40, 46, 18, 2);
  rectangle(t, cx - 30, 16, 56, 18, 5);
  rectangle(t, cx + 14, 4, 12, 30, 5);
  for (let i = 0; i < 4; i++) rectangle(t, cx - 30 + i * 14, 13, 6, 3, 5);
  rectangle(t, cx + 13, 1, 14, 3, 5);
  rectangle(t, cx + 12, 0, 16, 1, 3);
  rectangle(t, cx - 31, 15, 58, 1, 3);
  poser(t, cx - 18, 24, 6);
  poser(t, cx - 18, 25, 6);
  poser(t, cx + 19, 12, 6);
  poser(t, cx + 19, 13, 6);
  return bande('collines', t, 116, 0.12, ['#141a46', '#1c2458', '#5a68a8', '#7a88c4', '#0e1234', '#ffb040']);
}

/**
 * Les toits de Saarburg sous la neige, la nuit : des maisons serrées, leurs pignons, leurs fenêtres allumées.
 * Numéros : 1 contour, 2 à 4 les murs, 5 le toit, 6 la neige, 7 son ombre, 8 et 9 les fenêtres, 10 les colombages.
 */
function toits(): Bande {
  const l = 640;
  const h = 100;
  const t = toile(l, h);
  const g = hasardFixe(31);
  const coupes = new Uint8Array(l);
  let x = 0;
  while (x < l - 20) {
    coupes[x] = 1;
    const largeur = Math.min(l - x, 22 + Math.floor(g() * 20));
    const haut = 34 + Math.floor(g() * 30);
    const mur = 2 + Math.floor(g() * 3);
    const y0 = h - haut;
    rectangle(t, x, y0, largeur, haut, mur);
    // Le pignon, pointu, sous la neige.
    const pointe = y0 - Math.round(largeur * 0.75);
    triangle(t, x - 1, y0 + 1, x + largeur, y0 + 1, x + largeur / 2 - 0.5, pointe, (_px, py) => (py < pointe + (y0 - pointe) * 0.45 ? 6 : py < pointe + (y0 - pointe) * 0.6 ? 7 : 5));
    // Les colombages, sur une maison sur deux.
    if (g() < 0.5) {
      for (let yy = y0 + 9; yy < h; yy += 11) rectangle(t, x, yy, largeur, 1, 10);
      for (let xx = x + 3; xx < x + largeur; xx += 8) rectangle(t, xx, y0, 1, haut, 10);
    }
    // Les fenêtres : la plupart allumées, chaudes.
    for (let yy = y0 + 4; yy < h - 6; yy += 11)
      for (let xx = x + 3; xx + 3 < x + largeur - 1; xx += 7) {
        const r = g();
        rectangle(t, xx, yy, 3, 4, r < 0.55 ? 8 : r < 0.8 ? 9 : 1);
        rectangle(t, xx, yy + 4, 3, 1, 6);
      }
    // Une cheminée de temps en temps.
    if (g() < 0.4) {
      const cx = x + Math.floor(largeur * 0.7);
      rectangle(t, cx, pointe + 4, 3, 8, 1);
      rectangle(t, cx, pointe + 3, 3, 1, 6);
    }
    x += largeur + (g() < 0.25 ? 2 : 0);
  }
  contour(t, 1);
  const b = bande('toits', t, 132, 0.3, ['#0a0c24', '#232a5c', '#2e2450', '#3a3050', '#1a1c3e', '#eeeeff', '#8a98d2', '#ffc860', '#ff9a3a', '#141632']);
  // Le contour déborde d'un pixel à gauche de chaque maison : on coupe juste avant.
  b.coupes = new Uint8Array(l);
  for (let i = 0; i < l; i++) if (coupes[i]) b.coupes[(i - 1 + l) % l] = 1;
  return b;
}

/**
 * La Sarre : le quai sous la neige, puis l'eau sombre où tremblent les reflets des fenêtres.
 * Les numéros 6 à 9 (les rides et les reflets) tournent : l'eau coule.
 */
function riviere(): Bande {
  const l = 512;
  const h = 44;
  const t = toile(l, h);
  const g = hasardFixe(41);
  rectangle(t, 0, 0, l, 2, 1);
  rectangle(t, 0, 2, l, 2, 2);
  rectangle(t, 0, 4, l, 3, 3);
  for (let x = 0; x < l; x += 9) rectangle(t, x, 4, 1, 3, 4);
  for (let y = 7; y < h; y++) for (let x = 0; x < l; x++) poser(t, x, y, y < 9 ? 4 : 5);
  // Les rides de l'eau.
  for (let i = 0; i < 160; i++) {
    const y = 10 + Math.floor(g() * (h - 11));
    const x = Math.floor(g() * l);
    const n = 3 + Math.floor(g() * 9);
    const k = 6 + Math.floor(g() * 2);
    for (let d = 0; d < n; d++) poser(t, (x + d) % l, y, k);
  }
  // Les reflets des fenêtres : de petits traits dorés, l'un sous l'autre.
  for (let i = 0; i < 14; i++) {
    const x = Math.floor(g() * l);
    const fin = 14 + Math.floor(g() * 22);
    for (let y = 10; y < fin; y += 2 + Math.floor(g() * 2)) {
      const n = Math.max(1, 5 - Math.floor((y - 10) / 6) - Math.floor(g() * 2));
      const k = 8 + Math.floor(g() * 2);
      const dx = Math.floor(g() * 3) - 1;
      for (let d = 0; d < n; d++) poser(t, (x + dx + d + l) % l, y, k);
    }
  }
  return bande(
    'riviere',
    t,
    H_RIVIERE,
    0.6,
    ['#eeeeff', '#8a98d2', '#2a2e58', '#141838', '#0c1438', '#1e2c62', '#2e3e7a', '#ffc860', '#ff9a3a'],
    // Les rides et les reflets tournent chacun de leur côté : un reflet reste doré, une ride reste bleue.
    [
      { de: 6, a: 7, pas: 9 },
      { de: 8, a: 9, pas: 6 },
    ],
  );
}

/** Le haut de la rivière à l'écran. */
export const H_RIVIERE = 212;

/** Les montagnes rondes sous la neige, derrière la forêt. */
function montagnes(): Bande {
  const l = 640;
  const h = 96;
  const t = toile(l, h);
  const c = crete(l, 51, [[3, 16], [6, 7], [11, 3]]);
  for (let x = 0; x < l; x++) {
    const y1 = Math.round(34 + c[x]);
    for (let y = y1; y < h; y++) poser(t, x, y, y < y1 + 3 ? 4 : y < y1 + 8 && (x + y) % 2 === 0 ? 3 : y < y1 + 12 ? 2 : 1);
  }
  return bande('montagnes', t, 98, 0.1, ['#1a2456', '#26326e', '#7a8ac4', '#c8d0ee']);
}

/** Les nuages bas, entre les montagnes et la forêt. */
function nuagesBas(): Bande {
  return bande('nuages-bas', nuages(512, 40, 61, 7, 40, true), 92, 0.2, ['#1c2258', '#2a3270', '#3e4a8a']);
}

/** Un sapin sous la neige : un tronc et des étages de branches, de la neige sur chaque étage. */
function sapin(t: Toile, cx: number, bas: number, haut: number, sombre: number, clair: number, neige: number, ombreNeige: number): void {
  const etages = Math.max(3, Math.round(haut / 9));
  rectangle(t, cx - 1, bas - 3, 2, 3, sombre);
  for (let i = 0; i < etages; i++) {
    const yb = bas - 3 - (i * (haut - 3)) / etages;
    const yh = yb - ((haut - 3) / etages) * 1.6;
    const demi = ((etages - i) / etages) * haut * 0.36 + 1.5;
    triangle(t, cx - demi, yb, cx + demi, yb, cx, yh, (x, y) => (y < yb - 1 && x < cx ? clair : sombre));
    for (let x = Math.round(cx - demi * 0.85); x <= cx + demi * 0.2; x++) poser(t, x, Math.round(yb - 1), x < cx - demi * 0.4 ? ombreNeige : neige);
  }
  poser(t, cx, bas - haut - 1, neige);
}

/** La forêt, serrée, au loin. */
function foret(): Bande {
  const l = 512;
  const h = 108;
  const pied = 70;
  const t = toile(l, h);
  const g = hasardFixe(71);
  // Le sol de la forêt, sombre, jusqu'en bas de l'écran, semé de neige.
  rectangle(t, 0, pied - 14, l, h - pied + 14, 1);
  for (let i = 0; i < 260; i++) poser(t, Math.floor(g() * l), pied + Math.floor(g() * (h - pied)), g() < 0.5 ? 4 : 3);
  for (let i = 0; i < 90; i++) {
    const x = g() * l;
    const haut = 26 + g() * 34;
    const bas = pied - 6 - g() * 6;
    for (const dx of [-l, 0, l]) sapin(t, x + dx, bas, haut, 1, 2, 3, 4);
  }
  return bande('foret', t, 148, 0.3, ['#0e2230', '#173040', '#8a98d2', '#4a5890']);
}

/** Les grands sapins, tout près, et la neige à leur pied. */
function grandsSapins(): Bande {
  const l = 640;
  const h = 124;
  const t = toile(l, h);
  const g = hasardFixe(81);
  let x = 10;
  while (x < l - 30) {
    const n = 1 + Math.floor(g() * 3);
    for (let i = 0; i < n; i++) sapin(t, x + i * 18 + g() * 6, h - 12, 60 + g() * 50, 1, 2, 3, 4);
    x += n * 18 + 50 + g() * 90;
  }
  const sol = crete(l, 82, [[5, 2], [11, 1]]);
  for (let xx = 0; xx < l; xx++) {
    const y1 = Math.round(h - 14 + sol[xx]);
    for (let y = y1; y < h; y++) poser(t, xx, y, y < y1 + 2 ? 3 : y < y1 + 4 ? 4 : 5);
  }
  return bande('grands-sapins', t, H - h, 0.6, ['#0a1a26', '#163646', '#eeeeff', '#8a98d2', '#5a68a8']);
}

/** La mer de nuages du matin, sur trois plans, éclairée de rose par en dessous du ciel. */
function merDeNuages(nom: string, l: number, h: number, haut: number, vitesse: number, graine: number, taille: number, teintes: readonly string[]): Bande {
  const t = nuages(l, h, graine, Math.round(l / taille) + 4, taille);
  // Sous les bosses, la mer est pleine : un plancher de nuage, et tout ce qui est sous le haut de chaque colonne.
  const plancher = h - 12;
  for (let x = 0; x < l; x++) {
    let y = 0;
    while (y < plancher && t.px[y * l + x] === 0) y++;
    for (let yy = y; yy < h; yy++) if (t.px[yy * l + x] === 0 || t.px[yy * l + x] === 1) t.px[yy * l + x] = yy < y + 2 && y === plancher ? 3 : 2;
  }
  return bande(nom, t, haut, vitesse, teintes);
}

// ---------- La sortie : le mur, la fenêtre, la cascade, le pont ----------

/** La fenêtre aux barreaux, dans la toile de la sortie (et donc à l'écran au départ, la sortie allant à la vitesse 1). */
export const FENETRE = { x: 30, y: 104, l: 64, h: 50 } as const;
/** Les barreaux de la fenêtre : leurs places, à l'écran au départ. */
export const BARREAUX: readonly number[] = [42, 54, 66, 78];

/** La longueur de la sortie : ce que le décor parcourt en trente secondes, plus un écran. */
export const LONGUEUR_DE_LA_SORTIE = 1500 + 456 + 40;

/**
 * La sortie : la grande maison, sa fenêtre allumée, la cascade qui tombe du rocher, le pont de pierre.
 * Numéros : 1 contour, 2 et 3 la pierre, 4 le joint, 5 et 6 la neige, 7 et 8 la lumière de la pièce,
 * 9 à 12 l'eau qui tombe (elle tourne), 13 l'écume, 14 la lanterne, 15 le rocher sombre.
 */
function sortie(): Bande {
  const l = LONGUEUR_DE_LA_SORTIE;
  const h = 216;
  const t = toile(l, h);
  // La grande maison : un mur de pierre, du haut de l'écran jusqu'à l'eau.
  const murL = 150;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < murL - Math.max(0, (y - 180) * 0.4); x++) {
      const rang = Math.floor(y / 8);
      const joint = y % 8 === 0 || (x + (rang % 2) * 7) % 14 === 0;
      poser(t, x, y, joint ? 4 : (x * 3 + rang * 5) % 11 < 4 ? 3 : 2);
    }
  // Les rebords sous la neige.
  for (const y of [40, 172]) {
    rectangle(t, 0, y, murL + 4, 3, 2);
    rectangle(t, 0, y - 2, murL + 4, 2, 5);
    rectangle(t, 0, y - 3, murL + 2, 1, 6);
  }
  // La fenêtre, grande, allumée : la pièce aux barreaux, vue du dehors.
  const f = FENETRE;
  rectangle(t, f.x - 4, f.y - 4, f.l + 8, f.h + 8, 1);
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.l; x++) poser(t, f.x + x, f.y + y, y > f.h * 0.55 || (x + y) % 5 === 0 ? 8 : 7);
  rectangle(t, f.x - 6, f.y + f.h + 2, f.l + 12, 3, 2);
  rectangle(t, f.x - 6, f.y + f.h, f.l + 12, 2, 5);
  // Une seconde fenêtre, plus haut, éteinte.
  rectangle(t, 70, 8, 22, 26, 1);
  rectangle(t, 72, 10, 18, 22, 4);
  // Le rocher de la cascade, et l'eau qui en tombe dans la Sarre.
  const cx = 420;
  for (let y = 30; y < h; y++) {
    const demi = 34 + (y - 30) * 0.32 + Math.sin(y * 0.21) * 4;
    for (let x = Math.round(cx - demi); x <= cx + demi; x++) poser(t, x, y, (x + y * 2) % 13 === 0 ? 4 : 15);
  }
  for (let y = 26; y < 34; y++) for (let x = cx - 30; x <= cx + 30; x++) poser(t, x, y, y < 29 ? 6 : 5);
  for (let y = 32; y < h; y++) {
    const demi = 10 + (y - 32) * 0.06;
    for (let x = Math.round(cx - demi); x <= cx + demi; x++) poser(t, x, y, 9 + (((y >> 1) + ((x * 5) % 4)) & 3));
  }
  for (let x = cx - 26; x <= cx + 26; x++) for (let y = h - 5; y < h; y++) if ((x * 5 + y) % 3 !== 0) poser(t, x, y, 13);
  // Le pont : un tablier sous la neige, trois arches, deux lanternes.
  const p0 = 820;
  const p1 = 1180;
  rectangle(t, p0, 168, p1 - p0, 16, 2);
  rectangle(t, p0, 164, p1 - p0, 4, 5);
  rectangle(t, p0, 163, p1 - p0, 1, 6);
  for (let x = p0; x < p1; x += 6) rectangle(t, x, 158, 3, 5, 3);
  rectangle(t, p0, 157, p1 - p0, 1, 6);
  for (let a = 0; a < 3; a++) {
    const ax = p0 + 60 + a * 120;
    for (let y = 184; y < h; y++) for (let x = ax - 54; x <= ax + 54; x++) poser(t, x, y, (x + Math.floor(y / 6)) % 16 === 0 ? 4 : 2);
  }
  for (let a = 0; a < 3; a++) {
    const ax = p0 + 60 + a * 120;
    for (let y = 184; y < h; y++)
      for (let x = ax - 44; x <= ax + 44; x++) {
        const u = (x - ax) / 44;
        const v = (y - (h + 6)) / 30;
        if (u * u + v * v <= 1) poser(t, x, y, 0);
      }
  }
  for (const lx of [p0 + 120, p1 - 120]) {
    rectangle(t, lx, 140, 2, 18, 1);
    rectangle(t, lx - 2, 134, 6, 6, 1);
    rectangle(t, lx - 1, 135, 4, 4, 14);
  }
  contour(t, 1);
  return bande(
    'sortie',
    t,
    0,
    1,
    ['#0a0a20', '#2e2a4a', '#3e3860', '#1c1834', '#eeeeff', '#8a98d2', '#ffd27a', '#ffb040', '#cfe0ff', '#7a9ad8', '#3e5aa0', '#eeeeff', '#eeeeff', '#ffc860', '#1e2040'],
    [{ de: 9, a: 12, pas: 3 }],
    false,
  );
}

/** Le décor de chaque temps : ses bandes, du fond vers l'avant (toutes derrière la navette). */
export interface DecorDuVol {
  sortie: Bande[];
  sarre: Bande[];
  sapins: Bande[];
  ciel: Bande[];
}

/** Fait tout le décor, une fois. La sortie et la Sarre partagent leurs bandes : le décor continue. */
export function decorDuVol(): DecorDuVol {
  const hauts = nuagesHauts();
  const collines = collinesEtChateau();
  const lesToits = toits();
  const laSarre = riviere();
  return {
    sortie: [hauts, collines, lesToits, laSarre, sortie()],
    sarre: [hauts, collines, lesToits, laSarre],
    sapins: [montagnes(), nuagesBas(), foret(), grandsSapins()],
    ciel: [
      nueesDuMatin(),
      merDeNuages('mer-loin', 512, 46, 164, 0.15, 91, 36, ['#7a6aa8', '#a07ab8', '#e8a8c0']),
      merDeNuages('mer-milieu', 640, 52, 186, 0.35, 92, 48, ['#8a78b4', '#b48ac4', '#f4c0c8']),
      merDeNuages('mer-pres', 640, 60, 206, 0.7, 93, 64, ['#9a88c0', '#c8a0cc', '#ffd8d0']),
    ],
  };
}

// ---------- Les lutins ----------

/** Un lutin : sa toile et sa famille. Les poses d'un même lutin partagent la famille. */
export interface Lutin {
  toile: Toile;
  teintes: Famille;
  /** Les teintes d'origine, quand certaines tournent (les guirlandes du sapin). */
  base?: Famille;
}

export interface LutinsDuVol {
  /** La papillote : deux poses (les bouts de papier battent, comme des ailes). Ses teintes : `COULEURS_DES_PAPILLOTES`. */
  papillote: Lutin[];
  /** La grosse sucette sur son bâton : quatre poses (la spirale tourne). Ses teintes : `COULEURS_DES_SUCETTES`. */
  sucette: Lutin[];
  /** Le corbeau : ailes en haut, ailes en bas (regarde vers la gauche). */
  corbeau: Lutin[];
  /** L'ombre à chapeau, pendue aux pattes du corbeau. */
  ombre: Lutin;
  /** L'ombre sans chapeau (elle se défait). */
  ombreNue: Lutin;
  /** Le chapeau qui tombe, en huit angles. */
  chapeau: Lutin[];
  /** Un barreau qui saute, en huit angles. */
  barreau: Lutin[];
  /** Une aile, en haut à gauche : là, et perdue. */
  aile: Lutin;
  ailePerdue: Lutin;
  /** La bouteille qui flotte sur la Sarre. */
  bouteille: Lutin;
  /** Le sapin illuminé suspendu au-dessus de la Sarre ; ses guirlandes tournent (numéros 6 à 8). */
  sapinSuspendu: Lutin;
}

/** Huit angles d'une toile (un huitième de tour chacun). */
export function huitAngles(t: Toile, teintes: Famille): Lutin[] {
  return Array.from({ length: 8 }, (_, i) => ({ toile: i === 0 ? t : tourner(t, (i * Math.PI) / 4), teintes }));
}

/**
 * Les couleurs des papillotes, une par bonbon (d'après sa place) : rouge rayé de blanc dans un papier rose,
 * vert dans un papier doré, or dans un papier d'argent, violet dans un papier bleu ciel.
 * Les numéros : le corps, son clair, son ombre, la rayure, le papier, ses plis, le contour, le brillant.
 */
export const COULEURS_DES_PAPILLOTES: readonly Famille[] = [
  famille(['#d8203a', '#ff6a78', '#8a1030', '#eeeeff', '#ff9aaa', '#c8405a', '#2a0818', '#ffffff']),
  famille(['#20a050', '#74e284', '#0e5a2c', '#c8f0c0', '#ffd848', '#c08a18', '#08200e', '#ffffff']),
  famille(['#f0a818', '#ffe068', '#a06010', '#fff4c8', '#dce4ff', '#8c98cc', '#2a1604', '#ffffff']),
  famille(['#8a40d0', '#c890ff', '#4a1c88', '#ffb0e0', '#a8e8ff', '#5aa0d0', '#180a30', '#ffffff']),
];

/**
 * Les couleurs des sucettes : rose et blanc, rouge et blanc, bleu et jaune.
 * Les numéros : la spirale, l'autre spirale, leurs ombres, le bâton et son ombre, le contour, le nœud de bolduc, le brillant, l'ombre du nœud.
 */
export const COULEURS_DES_SUCETTES: readonly Famille[] = [
  famille(['#ff4a8a', '#eeeeff', '#c0205a', '#b8c0e8', '#f0e6d0', '#b0a080', '#2a0818', '#40c060', '#ffffff', '#1a7a30']),
  famille(['#e02838', '#eeeeff', '#901428', '#b8c0e8', '#f0e6d0', '#b0a080', '#2a0818', '#ffc840', '#ffffff', '#b07810']),
  famille(['#3a8aff', '#ffe070', '#1a4ab0', '#c8a030', '#f0e6d0', '#b0a080', '#0a1430', '#ff4a8a', '#ffffff', '#b02060']),
];

/**
 * La papillote : un bonbon rond, rayé, entre deux bouts de papier tortillés qui battent comme des ailes.
 * Pose 0 : les papiers ouverts ; pose 1 : repliés.
 */
function papillotes(): Lutin[] {
  return [5, 3].map((ouvert) => {
    const t = toile(26, 14);
    const cy = 7;
    // Les deux bouts de papier, en éventail depuis le nœud, frangés au bord.
    for (const cote of [-1, 1]) {
      const noeud = 13 + cote * 6;
      const bord = 13 + cote * 12;
      triangle(t, noeud, cy, bord, cy - ouvert, bord, cy + ouvert, 5);
      // Les plis, du nœud vers le bord.
      trait(t, noeud, cy, bord, cy - ouvert + 1, 6);
      trait(t, noeud, cy, bord, cy + ouvert - 1, 6);
      // La frange : un pixel sur deux au bord.
      for (let y = cy - ouvert; y <= cy + ouvert; y += 2) poser(t, bord + cote, y, 5);
      // Le tortillon, serré contre le bonbon.
      rectangle(t, Math.min(noeud, noeud - cote), cy - 1, 2, 3, 6);
    }
    // Le bonbon : rond, rayé en biais, clair en haut à gauche.
    ellipse(t, 12.5, cy, 5.5, 4.5, (u, v, x, y) => {
      if (u + v < -0.9) return 2;
      if (u + v > 0.8) return 3;
      return (x + y) % 4 === 0 ? 4 : 1;
    });
    poser(t, 10, 4, 8);
    poser(t, 11, 4, 8);
    poser(t, 10, 5, 8);
    contour(t, 7);
    return { toile: t, teintes: COULEURS_DES_PAPILLOTES[0] };
  });
}

/** La grosse sucette : un disque en spirale de deux couleurs, un brillant, un nœud de bolduc, le bâton. Quatre poses : la spirale tourne. */
function sucettes(): Lutin[] {
  return [0, 1, 2, 3].map((pose) => {
    const t = toile(22, 32);
    const cx = 10.5;
    const cy = 10.5;
    // Le bâton, puis le disque par-dessus.
    rectangle(t, 10, 18, 2, 14, 5);
    rectangle(t, 11, 18, 1, 14, 6);
    ellipse(t, cx, cy, 9.5, 9.5, (u, v, x, y) => {
      const r = Math.hypot(x - cx, y - cy);
      const a = Math.atan2(y - cy, x - cx) / (Math.PI * 2);
      const s = (((a * 2 + r / 5 - pose / 4) % 1) + 1) % 1;
      const sombre = u + v > 0.7;
      return s < 0.5 ? (sombre ? 3 : 1) : sombre ? 4 : 2;
    });
    // Le brillant, en haut à gauche.
    trait(t, 5, 7, 7, 5, 9);
    poser(t, 5, 8, 9);
    // Le nœud de bolduc, sous le disque : deux boucles et deux brins.
    ellipse(t, 8, 21, 2, 1.4, 8);
    ellipse(t, 14, 21, 2, 1.4, 8);
    rectangle(t, 10, 20, 2, 2, 10);
    trait(t, 10, 22, 8, 25, 8);
    trait(t, 11, 22, 13, 25, 8);
    contour(t, 7);
    return { toile: t, teintes: COULEURS_DES_SUCETTES[0] };
  });
}

const TEINTES_DES_OMBRES = ['#100e26', '#262448', '#d8e0ff', '#3a3866'];

function corbeaux(): Lutin[] {
  const teintes = famille(TEINTES_DES_OMBRES);
  return [0, 1].map((pose) => {
    const t = toile(32, 18);
    // Le corps rond, la tête à gauche, le bec, l'œil pâle.
    ellipse(t, 16, 10, 8, 4, 1);
    ellipse(t, 8, 8, 3.5, 3, 1);
    triangle(t, 2, 8, 5, 7, 5, 9.5, 4);
    poser(t, 7, 7, 3);
    // La queue.
    triangle(t, 23, 9, 29, 7, 29, 12, 1);
    // Les ailes : en haut, ou en bas.
    if (pose === 0) {
      triangle(t, 12, 8, 22, 8, 22, 0, 1);
      triangle(t, 14, 8, 20, 8, 25, 1, 2);
    } else {
      triangle(t, 12, 11, 22, 11, 20, 17, 1);
      triangle(t, 14, 11, 20, 11, 24, 16, 2);
    }
    // Un tout petit chapeau sur la tête.
    rectangle(t, 6, 4, 5, 1, 1);
    rectangle(t, 7, 2, 3, 2, 1);
    contour(t, 2);
    return { toile: t, teintes };
  });
}

/**
 * L'ombre, pendue aux pattes du corbeau : les bras levés, un chapeau à large bord, deux yeux pâles et ronds,
 * un long manteau qui s'effiloche en fumée vers le bas. Triste et têtue plutôt que méchante.
 */
function ombre(avecChapeau: boolean): Lutin {
  const t = toile(22, 32);
  // Les bras levés, qui tiennent les pattes du corbeau.
  trait(t, 6, 14, 8, 0, 1);
  trait(t, 7, 14, 9, 0, 1);
  trait(t, 16, 14, 14, 0, 1);
  trait(t, 15, 14, 13, 0, 1);
  ellipse(t, 11, 11, 4.5, 4, 1);
  // Le manteau, qui s'élargit, puis s'effiloche.
  for (let y = 14; y < 32; y++) {
    const demi = 4.5 + (y - 14) * 0.3;
    for (let x = Math.round(11 - demi); x <= 11 + demi; x++) if (y < 27 || (x + y) % 2 === 0 || (y < 30 && (x * 3 + y) % 4 !== 0)) poser(t, x, y, 1);
  }
  poser(t, 9, 11, 3);
  poser(t, 13, 11, 3);
  poser(t, 9, 12, 3);
  poser(t, 13, 12, 3);
  if (avecChapeau) {
    rectangle(t, 4, 7, 15, 1, 1);
    rectangle(t, 7, 2, 9, 5, 1);
    rectangle(t, 7, 6, 9, 1, 4);
  }
  contour(t, 2);
  return { toile: t, teintes: famille(TEINTES_DES_OMBRES) };
}

function chapeau(): Lutin[] {
  const t = toile(15, 7);
  rectangle(t, 0, 5, 15, 1, 1);
  rectangle(t, 3, 0, 9, 5, 1);
  rectangle(t, 3, 4, 9, 1, 4);
  contour(t, 2);
  return huitAngles(t, famille(TEINTES_DES_OMBRES));
}

function barreaux(): Lutin[] {
  const t = toile(3, 46);
  rectangle(t, 0, 0, 3, 46, 1);
  rectangle(t, 0, 0, 1, 46, 2);
  return huitAngles(t, famille(['#2a2e48', '#6a7098']));
}

function ailes(): [Lutin, Lutin] {
  const t = toile(12, 7);
  triangle(t, 0, 6, 11, 6, 11, 0, 1);
  rectangle(t, 5, 4, 5, 1, 2);
  const perdue = toile(12, 7);
  triangle(perdue, 0, 6, 11, 6, 11, 0, 3);
  contour(t, 4);
  contour(perdue, 4);
  const teintes = famille(['#eeeeff', '#e0762a', '#2a2e58', '#0a0c24']);
  return [
    { toile: t, teintes },
    { toile: perdue, teintes },
  ];
}

function bouteille(): Lutin {
  const t = toile(11, 5);
  ellipse(t, 4.5, 2, 4.5, 2, (_u, v) => (v < -0.3 ? 2 : 1));
  rectangle(t, 3, 2, 3, 1, 4);
  rectangle(t, 9, 1, 2, 2, 3);
  return { toile: t, teintes: famille(['#2a7a5a', '#a8e0c0', '#c89058', '#eeeeff']) };
}

function sapinSuspendu(): Lutin {
  const t = toile(30, 52);
  // Le câble, qui pend en V au-dessus du sapin, jusqu'aux bords.
  trait(t, 0, 0, 15, 8, 5);
  trait(t, 29, 0, 15, 8, 5);
  sapin(t, 15, 50, 40, 1, 2, 3, 4);
  // L'étoile en haut, les guirlandes qui clignotent (les numéros 6 à 8 tournent).
  poser(t, 15, 9, 9);
  poser(t, 14, 10, 9);
  poser(t, 16, 10, 9);
  const g = hasardFixe(101);
  for (let i = 0; i < 26; i++) {
    const y = 14 + Math.floor(g() * 32);
    const demi = ((y - 10) / 40) * 14;
    const x = Math.round(15 + (g() * 2 - 1) * demi);
    if (lire(t, x, y) === 1 || lire(t, x, y) === 2) poser(t, x, y, 6 + (i % 3));
  }
  const base = famille(['#0e3a2a', '#1a5a3a', '#eeeeff', '#8a98d2', '#6a7098', '#ff5a5a', '#ffd060', '#6ab0ff', '#fff0a0']);
  return { toile: t, teintes: base.slice(), base };
}

export function lutinsDuVol(): LutinsDuVol {
  const [aile, ailePerdue] = ailes();
  return {
    papillote: papillotes(),
    sucette: sucettes(),
    corbeau: corbeaux(),
    ombre: ombre(true),
    ombreNue: ombre(false),
    chapeau: chapeau(),
    barreau: barreaux(),
    aile,
    ailePerdue,
    bouteille: bouteille(),
    sapinSuspendu: sapinSuspendu(),
  };
}

/** Les guirlandes du sapin suspendu : les numéros 6 à 8 de sa famille tournent. */
export const GUIRLANDES: Cycle = { de: 6, a: 8, pas: 14 };
