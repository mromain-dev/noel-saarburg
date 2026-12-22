/**
 * La forme de la disquette pour la puce graphique, et sa place à l'écran, sans WebGPU : tout se teste.
 * Mêmes mesures, même pose, même caméra que la disquette en polygones (src/passage/disquette3d.ts) :
 * l'une tombe exactement sur l'autre.
 */
import { CAMERA, CONTOUR, type Pose, TAILLE, boiteALEcran, projeter, tourner } from '../../passage/disquette3d';

/** Le rayon des coins, vu de face, et l'arrondi de l'arête, en pixels : de quoi accrocher la lumière. */
const COIN = 1.6;
const ARETE = 1.3;
/** Un coin se plie en tant de points. */
const PLIS = 4;

/** Les anneaux de la coque, de la face avant à la face arrière : le retrait, la profondeur, la part de la normale vers le bord et vers le fond. */
const D = Math.SQRT1_2;
const ANNEAUX = [
  [ARETE, 0, 0, -1],
  [ARETE * (1 - D), ARETE * (1 - D), D, -D],
  [0, ARETE, 1, 0],
  [0, TAILLE.t - ARETE, 1, 0],
  [ARETE * (1 - D), TAILLE.t - ARETE * (1 - D), D, D],
  [ARETE, TAILLE.t, 0, 1],
] as const;

/** Le contour aux coins arrondis : des points et leur normale vers l'extérieur. */
function contourArrondi(): { x: number; y: number; nx: number; ny: number }[] {
  const n = CONTOUR.length;
  const normales = CONTOUR.map(([x, y], i) => {
    const [x2, y2] = CONTOUR[(i + 1) % n];
    const l = Math.hypot(x2 - x, y2 - y);
    return [(y2 - y) / l, -(x2 - x) / l] as const;
  });
  return CONTOUR.flatMap(([x, y], i) => {
    // Le coin est entre le bord d'avant et le sien. Le centre de l'arrondi est à `COIN` des deux.
    const a = normales[(i + n - 1) % n];
    const b = normales[i];
    const k = COIN / (1 + a[0] * b[0] + a[1] * b[1]);
    const cx = x - (a[0] + b[0]) * k;
    const cy = y - (a[1] + b[1]) * k;
    const debut = Math.atan2(a[1], a[0]);
    const tour = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
    return Array.from({ length: PLIS }, (_, j) => {
      const angle = debut + (tour * j) / (PLIS - 1);
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      return { x: cx + nx * COIN, y: cy + ny * COIN, nx, ny };
    });
  });
}

/** La coque : six nombres par sommet (la place, la normale), et trois rangs par triangle, tournés vers l'extérieur. */
export function maillage(): { sommets: Float32Array; triangles: Uint16Array } {
  const tour = contourArrondi();
  const n = tour.length;
  const sommets: number[] = [];
  for (const [retrait, z, bord, fond] of ANNEAUX) for (const p of tour) sommets.push(p.x - p.nx * retrait, p.y - p.ny * retrait, z, p.nx * bord, p.ny * bord, fond);
  const triangles: number[] = [];
  for (let k = 0; k + 1 < ANNEAUX.length; k++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [a, b, c, d] = [k * n + i, k * n + j, (k + 1) * n + i, (k + 1) * n + j];
      triangles.push(a, b, c, b, d, c);
    }
  // Les deux faces, en éventail.
  const fin = (ANNEAUX.length - 1) * n;
  for (let i = 1; i + 1 < n; i++) triangles.push(0, i + 1, i, fin, fin + i, fin + i + 1);
  return { sommets: new Float32Array(sommets), triangles: new Uint16Array(triangles) };
}

/** Le côté de la fenêtre où la disquette se dessine en grand : elle y tient dans toutes ses poses. */
export const FENETRE = 112;
/** Chaque pixel de l'écran y est coupé en tant de points, dans chaque sens. */
export const FINESSE = 4;

/** Le coin haut gauche de la fenêtre, sur un pixel entier : les points fins tombent toujours juste sur ceux de l'écran. */
export function coinDeLaFenetre(pose: Pose): [number, number] {
  const b = boiteALEcran(pose);
  return [Math.round((b.x0 + b.x1 - FENETRE) / 2), Math.round((b.y0 + b.y1 - FENETRE) / 2)];
}

/** La matrice qui mène un point de la disquette dans la fenêtre (colonne par colonne) : `projeter`, en une multiplication. */
export function matriceDeLaPose(pose: Pose, [ox, oy]: readonly [number, number], sortie = new Float32Array(16)): Float32Array {
  const axes = [tourner([1, 0, 0], pose), tourner([0, 1, 0], pose), tourner([0, 0, 1], pose)];
  const demi = [TAILLE.w / 2, TAILLE.h / 2, TAILLE.t / 2];
  const { x: cx, y: cy, recul } = CAMERA;
  for (let c = 0; c < 4; c++) {
    // Chaque axe de la disquette dans l'espace ; pour la dernière colonne, son coin.
    const v = [0, 1, 2].map((k) => (c < 3 ? axes[c][k] : [pose.x, pose.y, pose.z][k] - axes[0][k] * demi[0] - axes[1][k] * demi[1] - axes[2][k] * demi[2]));
    const w = v[2] / recul + (c < 3 ? 0 : 1);
    const x = v[0] - (c < 3 ? 0 : cx) + (cx - ox) * w;
    const y = v[1] - (c < 3 ? 0 : cy) + (cy - oy) * w;
    sortie.set([(2 * x) / FENETRE - w, w - (2 * y) / FENETRE, w / 2, w], c * 4);
  }
  return sortie;
}

/** Les quatre coins de la disquette à l'écran, au milieu de son épaisseur : le halo part de sa vraie forme. */
export function coinsALEcran(pose: Pose): number[] {
  const { w, h, t } = TAILLE;
  return [[0, 0], [w, 0], [w, h], [0, h]].flatMap(([x, y]) => projeter(pose, x, y, t / 2));
}
