/**
 * La navette du vol, calculée une fois au lancement à partir d'un petit modèle en trois dimensions, comme les lutins
 * « précalculés » des jeux de l'époque : chaque pose est rendue en pixels nets, ombrée par paliers, cernée de sombre.
 * C'est la navette blanche de la chambre (aux ailes en delta, au nez gris, à la verrière sombre, aux canons orange),
 * vue de côté, le nez vers la droite.
 *
 * Le mouvement, comme dans les jeux de tir de l'époque : la navette reste à plat et roule sur elle-même quand elle
 * monte ou descend (cinq poses de roulis : on voit le dessus des ailes en montant, le ventre en descendant).
 * Le looping tourne en seize poses ; la panne la penche, une aile vers nous.
 *
 * Tout est calculé à la création, jamais pendant le jeu (aucune mémoire jetée par image).
 */

import type { PoseDeLaNavette } from './images';

type V3 = [number, number, number];
type Matiere = 'coque' | 'dessous' | 'nez' | 'verriere' | 'canon' | 'tuyere';

interface Triangle {
  a: V3;
  b: V3;
  c: V3;
  m: Matiere;
}

/** Les teintes de chaque matière, du plus sombre au plus clair (cinq paliers), en #rrggbb. */
const RAMPES: Record<Matiere, readonly number[]> = {
  coque: [0x2a3058, 0x56609a, 0x8c98cc, 0xc0caec, 0xeeeeff],
  dessous: [0x22264a, 0x40467a, 0x6a72a4, 0x949cc8, 0xbcc4e4],
  nez: [0x2a2c3c, 0x4a4e64, 0x6e7290, 0x989eb8, 0xc4c8d8],
  verriere: [0x080a22, 0x121a44, 0x1e3070, 0x3658a4, 0x78aef0],
  canon: [0x5a1c0a, 0x9a3a12, 0xd0641e, 0xf08c34, 0xffc070],
  tuyere: [0x0e0e18, 0x1e1e2c, 0x323244, 0x4a4a60, 0x6a6a86],
};
/** Le trait qui cerne la navette. */
const CERNE = 0x0a0a1e;
/** La lumière : d'en haut, un peu de derrière, un peu de face. */
const LUMIERE: V3 = normer([-0.4, 0.8, 0.5]);

/** Les poses de roulis : de −2 (elle descend, on voit son ventre) à 2 (elle monte, on voit le dessus des ailes). */
export const ROULIS = [-2, -1, 0, 1, 2] as const;
/** L'angle du roulis à la pose 0 : un peu penchée vers nous, pour qu'on voie ses ailes, et chaque pose en plus. */
const ROULIS_DE_BASE = 0.3;
const ROULIS_PAR_POSE = 0.25;
/** Et le nez qui se lève un tout petit peu en montant. */
const TANGAGE_PAR_POSE = 0.035;
/** Le nombre de poses du looping. */
export const POSES_DU_LOOPING = 16;

/** La taille de l'image de chaque pose (le milieu de l'image est le milieu de la navette). */
const L_ROULIS = 54;
const H_ROULIS = 40;
const COTE_DU_LOOPING = 56;

function normer(v: V3): V3 {
  const d = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / d, v[1] / d, v[2] / d];
}

// ——— Le modèle ———

function quad(t: Triangle[], a: V3, b: V3, c: V3, d: V3, m: Matiere): void {
  t.push({ a, b, c, m }, { a, b: c, c: d, m });
}

/** Une boîte alignée sur les axes. */
function boite(t: Triangle[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: Matiere): void {
  const p = (x: number, y: number, z: number): V3 => [x, y, z];
  quad(t, p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1), m); // dessus
  quad(t, p(x0, y0, z1), p(x1, y0, z1), p(x1, y0, z0), p(x0, y0, z0), m); // dessous
  quad(t, p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), m); // vers nous
  quad(t, p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), p(x1, y0, z0), m); // de l'autre côté
  quad(t, p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1), m); // devant
  quad(t, p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), m); // derrière
}

/** Le fuselage : des sections ovales le long de l'axe, le ventre aplati, la pointe du nez au bout. */
function fuselage(t: Triangle[]): void {
  // [x, centre en hauteur, demi-hauteur, demi-largeur]
  const sections: [number, number, number, number][] = [
    [-21, 1.0, 3.6, 3.4],
    [-12, 1.0, 4.0, 3.8],
    [9, 1.0, 4.0, 3.8],
    [14.5, 0.5, 3.5, 3.3],
    [19, -0.2, 2.6, 2.5],
    [22.5, -0.7, 1.4, 1.4],
  ];
  const cotes = 12;
  const anneau = (s: [number, number, number, number]): V3[] => {
    const [x, cy, ry, rz] = s;
    const pts: V3[] = [];
    for (let k = 0; k < cotes; k++) {
      const a = (k / cotes) * Math.PI * 2;
      // Le ventre aplati : la section ne descend pas sous les trois quarts.
      const y = cy + Math.max(-0.72, Math.cos(a)) * ry;
      pts.push([x, y, Math.sin(a) * rz]);
    }
    return pts;
  };
  const anneaux = sections.map(anneau);
  for (let s = 0; s + 1 < anneaux.length; s++) {
    const A = anneaux[s];
    const B = anneaux[s + 1];
    for (let k = 0; k < cotes; k++) {
      const k2 = (k + 1) % cotes;
      const cx = (A[k][0] + B[k2][0]) / 2;
      const ny = (A[k][1] + A[k2][1] + B[k][1] + B[k2][1]) / 4 - sections[s][1];
      const haut = ny > sections[s][2] * 0.2;
      const bas = ny < -sections[s][2] * 0.45;
      let m: Matiere = bas ? 'dessous' : 'coque';
      if (cx > 19) m = 'nez';
      else if (cx > 10 && cx < 18 && haut) m = 'verriere';
      quad(t, A[k], A[k2], B[k2], B[k], m);
    }
  }
  // La pointe du nez.
  const bout: V3 = [24.5, -1.0, 0];
  const D = anneaux[anneaux.length - 1];
  for (let k = 0; k < cotes; k++) t.push({ a: D[k], b: D[(k + 1) % cotes], c: bout, m: 'nez' });
  // Le dos, fermé derrière.
  const F = anneaux[0];
  const milieu: V3 = [-21, 1.0, 0];
  for (let k = 0; k < cotes; k++) t.push({ a: F[(k + 1) % cotes], b: F[k], c: milieu, m: 'tuyere' });
}

/** Les ailes en delta, basses, une de chaque côté, avec leur épaisseur. */
function ailes(t: Triangle[]): void {
  const dessus = -1.3;
  const dessous = -2.3;
  // Le contour d'une aile, de l'emplanture avant à l'emplanture arrière (x, z).
  const contour: [number, number][] = [
    [9, 3.4],
    [-3, 5.6],
    [-15, 13.5],
    [-19, 13.5],
    [-21, 3.4],
  ];
  for (const s of [1, -1]) {
    const P = (i: number, y: number): V3 => [contour[i][0], y, contour[i][1] * s];
    // Le dessus et le dessous, en éventail depuis l'emplanture arrière.
    for (const [i, j] of [
      [0, 1],
      [1, 2],
      [2, 3],
    ]) {
      t.push({ a: P(4, dessus), b: P(i, dessus), c: P(j, dessus), m: 'coque' });
      t.push({ a: P(4, dessous), b: P(j, dessous), c: P(i, dessous), m: 'dessous' });
    }
    // La tranche.
    for (let i = 0; i < 4; i++) quad(t, P(i, dessus), P(i + 1, dessus), P(i + 1, dessous), P(i, dessous), 'coque');
  }
}

/** La dérive, en haut à l'arrière. */
function derive(t: Triangle[]): void {
  const e = 0.55;
  const contour: [number, number][] = [
    [-12.5, 4.4],
    [-19.5, 12.5],
    [-23, 12.5],
    [-21.5, 4.4],
  ];
  for (const s of [1, -1]) {
    const P = (i: number): V3 => [contour[i][0], contour[i][1], e * s];
    quad(t, P(0), P(1), P(2), P(3), 'coque');
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(t, [contour[i][0], contour[i][1], e], [contour[j][0], contour[j][1], e], [contour[j][0], contour[j][1], -e], [contour[i][0], contour[i][1], -e], 'coque');
  }
}

/** Les trois tuyères, derrière : des cônes qui s'évasent. */
function tuyeres(t: Triangle[]): void {
  const places: [number, number, number][] = [
    [2.9, 0, 1.25],
    [-0.4, 1.7, 1.1],
    [-0.4, -1.7, 1.1],
  ];
  const cotes = 8;
  for (const [cy, cz, r] of places) {
    for (let k = 0; k < cotes; k++) {
      const a0 = (k / cotes) * Math.PI * 2;
      const a1 = ((k + 1) / cotes) * Math.PI * 2;
      const p = (x: number, rr: number, a: number): V3 => [x, cy + Math.cos(a) * rr, cz + Math.sin(a) * rr];
      quad(t, p(-21, r * 0.8, a0), p(-21, r * 0.8, a1), p(-24.2, r * 1.25, a1), p(-24.2, r * 1.25, a0), 'tuyere');
    }
  }
}

/** Le modèle entier : environ 200 triangles. */
export function modeleDeLaNavette(): Triangle[] {
  const t: Triangle[] = [];
  fuselage(t);
  ailes(t);
  derive(t);
  tuyeres(t);
  // Les deux nacelles de l'arrière, de chaque côté de la dérive.
  boite(t, -21, -12, 3.0, 5.0, 2.0, 3.6, 'coque');
  boite(t, -21, -12, 3.0, 5.0, -3.6, -2.0, 'coque');
  // Les canons orange, sur le dos, et leur bouche plus fine.
  boite(t, -8, 7, 4.6, 6.2, 1.2, 2.8, 'canon');
  boite(t, -8, 7, 4.6, 6.2, -2.8, -1.2, 'canon');
  boite(t, 7, 9.5, 5.0, 5.8, 1.6, 2.4, 'canon');
  boite(t, 7, 9.5, 5.0, 5.8, -2.4, -1.6, 'canon');
  return t;
}

// ——— Le rendu d'une pose ———

/** Tourne un point : le roulis autour de l'axe de la navette, puis le tangage (le nez qui monte). */
function tourner(p: V3, roulis: number, tangage: number): V3 {
  const cr = Math.cos(roulis);
  const sr = Math.sin(roulis);
  // Le roulis : le dessus vient vers nous quand il est positif.
  const y1 = p[1] * cr - p[2] * sr;
  const z1 = p[1] * sr + p[2] * cr;
  const ct = Math.cos(tangage);
  const st = Math.sin(tangage);
  return [p[0] * ct - y1 * st, p[0] * st + y1 * ct, z1];
}

function couleur(rgb: number): number {
  return ((255 << 24) | ((rgb & 0xff) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 0xff)) | 0;
}

/** Le blanc de la neige, que prend la navette quand elle brille. */
const BLANC = couleur(0xeeeeff);

/**
 * Rend une pose : chaque pixel prend la face la plus proche, ombrée par paliers ; puis le haut de la coque s'éclaire
 * d'un palier, le bas s'assombrit d'un, et tout le tour est cerné de sombre.
 */
export function rendreUnePose(modele: Triangle[], roulis: number, tangage: number, l: number, h: number): PoseDeLaNavette {
  const n = l * h;
  const prof = new Float64Array(n).fill(-Infinity);
  const matiere = new Int8Array(n).fill(-1);
  const palier = new Int8Array(n);
  const noms = Object.keys(RAMPES) as Matiere[];
  const cx = l / 2;
  const cy = h / 2;
  for (const tr of modele) {
    const a = tourner(tr.a, roulis, tangage);
    const b = tourner(tr.b, roulis, tangage);
    const c = tourner(tr.c, roulis, tangage);
    // La normale, tournée ; une face vue de dos prend la lumière de l'autre côté (les ailes sont minces).
    const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let no = normer([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
    if (no[2] < 0) no = [-no[0], -no[1], -no[2]];
    const lum = Math.max(0, no[0] * LUMIERE[0] + no[1] * LUMIERE[1] + no[2] * LUMIERE[2]);
    const i = 0.22 + 0.78 * lum;
    const p = Math.max(0, Math.min(4, Math.floor(i * 5)));
    const m = noms.indexOf(tr.m);
    // À l'écran : x à droite, y vers le bas.
    const ax = cx + a[0];
    const ay = cy - a[1];
    const bx = cx + b[0];
    const by = cy - b[1];
    const qx = cx + c[0];
    const qy = cy - c[1];
    const aire = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
    if (Math.abs(aire) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, qx)));
    const x1 = Math.min(l - 1, Math.ceil(Math.max(ax, bx, qx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, qy)));
    const y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, qy)));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        const w0 = ((bx - px) * (qy - py) - (by - py) * (qx - px)) / aire;
        const w1 = ((qx - px) * (ay - py) - (qy - py) * (ax - px)) / aire;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-9 || w1 < -1e-9 || w2 < -1e-9) continue;
        const z = w0 * a[2] + w1 * b[2] + w2 * c[2];
        const k = y * l + x;
        if (z <= prof[k]) continue;
        prof[k] = z;
        matiere[k] = m;
        palier[k] = p;
      }
  }
  const px = new Int32Array(n);
  const eclat = new Int32Array(n);
  const plein = (x: number, y: number) => x >= 0 && y >= 0 && x < l && y < h && matiere[y * l + x] >= 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const k = y * l + x;
      if (matiere[k] < 0) {
        // Le cerne : un pixel sombre autour de la silhouette.
        if (plein(x - 1, y) || plein(x + 1, y) || plein(x, y - 1) || plein(x, y + 1)) {
          px[k] = couleur(CERNE);
          eclat[k] = BLANC;
        }
        continue;
      }
      let p = palier[k];
      // Le bord du haut prend la lumière, le bord du bas l'ombre : le relief des lutins de l'époque.
      if (!plein(x, y - 1)) p = Math.min(4, p + 1);
      else if (!plein(x, y + 1)) p = Math.max(0, p - 1);
      px[k] = couleur(RAMPES[noms[matiere[k]]][p]);
      eclat[k] = BLANC;
    }
  return { l, h, px, eclat };
}

/** La navette calculée : cinq poses de roulis, la panne, et le looping. */
export interface NavetteCalculee {
  /** De la pose −2 (elle descend) à la pose 2 (elle monte), rangées de 0 à 4. */
  roulis: PoseDeLaNavette[];
  penche: PoseDeLaNavette;
  /** Les poses du looping, du nez à droite, tournant vers le haut. */
  looping: PoseDeLaNavette[];
}

/** Calcule toutes les poses (quelques millisecondes, une fois). */
export function calculerLaNavette(): NavetteCalculee {
  const m = modeleDeLaNavette();
  return {
    roulis: ROULIS.map((r) => rendreUnePose(m, ROULIS_DE_BASE + r * ROULIS_PAR_POSE, r * TANGAGE_PAR_POSE, L_ROULIS, H_ROULIS)),
    // La panne : une aile vers nous, le nez un peu bas.
    penche: rendreUnePose(m, 1.15, -0.12, L_ROULIS, H_ROULIS),
    looping: Array.from({ length: POSES_DU_LOOPING }, (_, i) =>
      rendreUnePose(m, ROULIS_DE_BASE, (i / POSES_DU_LOOPING) * Math.PI * 2, COTE_DU_LOOPING, COTE_DU_LOOPING),
    ),
  };
}
