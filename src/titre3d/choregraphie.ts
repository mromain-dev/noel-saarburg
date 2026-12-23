import { IMPACTS, ECLAT, tempsDeLaLigne } from '../titre/minutage';
import { PLACES } from './glyphes';

/**
 * Qui est où, et quand : la caméra, les lettres, la vitesse, la lumière, d'après le temps de la musique.
 * Le minutage est celui de la séquence d'origine (src/titre/minutage.ts). Sans WebGPU ici, tout se teste.
 */

/** L'instant du choc de chaque lettre, en secondes de musique ; le dernier fait éclater le thème et la barrière. */
export const CHOCS = IMPACTS.map(tempsDeLaLigne);
export const T_ECLAT = tempsDeLaLigne(ECLAT);

export type Vec3 = [number, number, number];

export const borner = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lisser = (a: number, b: number, x: number) => {
  const u = borner((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/** Un plan de caméra : l'instant, le point visé, la demi-largeur et la demi-hauteur à montrer, l'azimut, la hauteur, le roulis (degrés). */
type Plan = readonly [t: number, x: number, y: number, z: number, large: number, haut: number, azimut: number, site: number, roulis: number];
const PLANS: readonly Plan[] = [
  [0, 0, 0, 0, 3.4, 2.4, 0, 0, 0],
  [1.5, -0.8, 0.5, 0, 2.6, 1.7, -14, -6, 5],
  [2.25, -2.2, 1.2, 0, 1.45, 0.95, -34, -12, 6],
  [3.43, -1.2, 1.25, 0, 1.5, 0.95, -25, -10, 4],
  [4.6, 0, 1.27, 0, 1.5, 0.95, -8, 3, 0],
  [5.7, 1.3, 1.25, 0, 1.55, 1, 17, 9, -4],
  [6.45, 1.5, 0.95, 0, 1.9, 1.15, 26, 8, -5],
  [7.0, -0.3, 0.1, 0, 2.05, 1.15, 14, -8, -2],
  [7.8, 0.4, 0, 0, 2.15, 1.2, -10, -10, 3],
  [8.8, -0.7, -0.75, 0, 2.3, 1.35, -24, 9, 4],
  [9.9, 0.1, -0.7, 0, 2.6, 1.6, 2, 5, 0],
  [11.2, 0.35, -0.25, 0, 2.75, 1.9, 9, 0, -1],
  [11.43, 0.2, -0.1, 0, 2.9, 2.1, 7, 0, 0],
  [12.0, 0, 0, 0, 4.0, 2.9, 1, 0, 0],
  [14.2, 0, 0, 0, 3.42, 2.35, -9, 2, 0],
  [18.4, 0, 0, 0, 3.3, 2.28, 9, -3, 0],
];
/** Avant l'appui : une dérive lente, plus loin. */
const ATTENTE: Plan = [0, 0, 0, 0, 3.4, 2.4, 0, 0, 0];

/** La courbe qui passe par tous les plans, sans à-coup (Hermite, pentes prises aux voisins). */
export function planA(t: number): number[] {
  const n = PLANS.length;
  if (t >= PLANS[n - 1][0]) {
    // La pose : le logo tourne doucement, sans fin.
    const u = t - PLANS[n - 1][0];
    const p = [...PLANS[n - 1]].slice(1);
    p[5] = 9 * Math.cos(u * 0.27);
    p[6] = -3 + 6 * Math.sin(u * 0.19) * lisser(0, 6, u);
    return p;
  }
  let i = 0;
  while (i < n - 2 && t >= PLANS[i + 1][0]) i++;
  const [a, b] = [PLANS[i], PLANS[i + 1]];
  const h = b[0] - a[0];
  const u = borner((t - a[0]) / h);
  const pente = (k: number, c: number) => {
    const [p, s] = [PLANS[Math.max(0, k - 1)], PLANS[Math.min(n - 1, k + 1)]];
    return k === 0 || k === n - 1 ? 0 : (s[c] - p[c]) / (s[0] - p[0]);
  };
  return a.slice(1).map((v, k) => {
    const c = k + 1;
    const [u2, u3] = [u * u, u * u * u];
    return v * (2 * u3 - 3 * u2 + 1) + pente(i, c) * h * (u3 - 2 * u2 + u) + b[c] * (3 * u2 - 2 * u3) + pente(i + 1, c) * h * (u3 - u2);
  });
}

/** La force de chaque choc : les lettres d'INFINITE frappent lourd, MEGA et STAR en rafale, le dernier S emporte tout. */
export const forceDuChoc = (i: number) => (i === 16 ? 3 : i < 8 ? 1 : 0.8);

/** Un tremblement qui s'éteint, somme de tous les chocs passés. */
function secousse(t: number, graine: number): number {
  let s = 0;
  CHOCS.forEach((c, i) => {
    const a = t - c;
    if (a > 0 && a < 1.6) s += forceDuChoc(i) * Math.exp(-a * (i === 16 ? 3.2 : 8)) * Math.sin(a * (61 + graine * 13) + graine * 2.4 + i);
  });
  return s;
}

export interface Camera {
  place: Vec3;
  droite: Vec3;
  haut: Vec3;
  avant: Vec3;
  /** Les tangentes des demi-angles de vue. */
  tx: number;
  ty: number;
}

/** La caméra : `rapport` est la largeur de l'écran sur sa hauteur ; `doigt` l'orbite donnée au doigt, en degrés ; `recul` : de combien elle s'éloigne une fois le logo complet. */
export function cameraA(t: number, rapport: number, doigt: readonly [number, number] = [0, 0], calme = false, recul = 1): Camera {
  const [x, y, z, large, haut, azimut, site, roulis] = t < 0 ? ATTENTE.slice(1) : planA(t);
  const ty = Math.tan(((rapport < 1 ? 50 : 38) * Math.PI) / 360);
  const tx = ty * rapport;
  const tremble = calme ? 0 : 0.028 * Math.min(1.4, large / 2.4);
  const saut = lisser(0, 0.5, t) * (1 - lisser(1.7, 2.4, t));
  const d = Math.max(large / tx, haut / ty) * (1 - 0.18 * saut) * (1 + (recul - 1) * lisser(T_ECLAT, 14.2, t));
  const rad = Math.PI / 180;
  const a = (azimut + doigt[0]) * rad;
  const e = borner(site + doigt[1], -70, 70) * rad;
  const avant: Vec3 = [-Math.sin(a) * Math.cos(e), -Math.sin(e), -Math.cos(a) * Math.cos(e)];
  const r = (roulis + (calme ? 0 : 0.5 * secousse(t, 3)) + saut * 10 * Math.sin(t * 1.4)) * rad;
  const d0: Vec3 = [Math.cos(a), 0, -Math.sin(a)];
  const h0: Vec3 = [d0[1] * avant[2] - d0[2] * avant[1], d0[2] * avant[0] - d0[0] * avant[2], d0[0] * avant[1] - d0[1] * avant[0]];
  const [c, s] = [Math.cos(r), Math.sin(r)];
  const droite = d0.map((v, k) => v * c + h0[k] * s) as Vec3;
  const vertical = h0.map((v, k) => v * c - d0[k] * s) as Vec3;
  const sx = tremble * secousse(t, 0) * large * 0.5;
  const sy = tremble * secousse(t, 1) * large * 0.5;
  const vise = [x, y, z];
  const place = vise.map((v, k) => v - avant[k] * d + droite[k] * sx + vertical[k] * sy) as Vec3;
  return { place, droite, haut: vertical, avant, tx: tx * (1 + 0.55 * saut), ty: ty * (1 + 0.55 * saut) };
}

/** Durée du vol d'une lettre, du fond des étoiles à la barrière. */
export const VOL = 1.25;

export interface PoseDeLettre {
  /** Trois lignes de quatre nombres : la rotation, l'échelle, la place. */
  matrice: number[];
  chaleur: number;
  /** 0 : pas encore là ; 1 : contre la barrière. */
  arrivee: number;
  visible: boolean;
}

/** La lettre `i` au temps `t`. */
export function lettreA(i: number, t: number): PoseDeLettre {
  const { x, y } = PLACES[i];
  const s = t - CHOCS[i];
  const vol = i < 8 ? VOL : VOL * 0.8;
  const u = borner(1 + s / vol);
  let [px, py, pz] = [x, y, 0];
  let [ax, ay, az] = [0, 0, 0];
  let plat = 0;
  if (s < 0) {
    const reste = 1 - u;
    const cote = i % 2 ? 1 : -1;
    // Elle sort du soleil, dérive sur le côté, puis se redresse au tout dernier moment.
    pz = -78 * Math.pow(reste, 1.25);
    const ouvre = Math.pow(u, 1.6);
    px = x * ouvre + cote * 5.5 * Math.sin(Math.PI * Math.min(1, u * 1.08)) * reste;
    py = y * ouvre + 4 * Math.sin(i * 2.4) * Math.sin(Math.PI * u) * reste + 0.35 * reste;
    const tour = Math.pow(reste, 1.15);
    ax = (3.2 + (i % 3)) * tour * cote;
    ay = 5.2 * tour * -cote;
    az = 2.6 * tour * Math.cos(i * 1.7);
    plat = -0.35 * lisser(0.7, 1, u);
  } else {
    const f = forceDuChoc(i);
    // Le choc : écrasée contre la barrière, elle rebondit, et se fige.
    pz = -0.62 * f ** 0.4 * Math.exp(-s * 5.2) * Math.abs(Math.sin(s * 10.5));
    plat = 0.62 * Math.exp(-s * 10) * Math.cos(s * 27);
    const w = Math.exp(-s * 4.6);
    ax = 0.26 * w * Math.sin(s * 17) * (i % 2 ? 1 : -1);
    ay = 0.30 * w * Math.sin(s * 15 + 0.4) * (i % 3 ? 1 : -1);
    // Les chocs voisins, puis l'éclat, font trembler les lettres déjà posées.
    for (let k = i + 1; k < CHOCS.length; k++) {
      const e = t - CHOCS[k] - Math.hypot(x - PLACES[k].x, y - PLACES[k].y) / 15;
      if (e > 0 && e < 2.5) {
        const g = (k === 16 ? 0.34 : 0.035) * Math.exp(-e * (k === 16 ? 3 : 7));
        pz -= g * Math.sin(e * (k === 16 ? 9 : 26));
        ax += g * 0.7 * Math.sin(e * 13 + i);
        ay += g * 0.8 * Math.cos(e * 11 + i * 2) * Math.min(1, e * 8);
      }
    }
  }
  const ez = 1 - plat;
  const exy = 1 + plat * 0.24;
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)];
  // Rz · Ry · Rx · échelle.
  const m = [
    cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
    sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
    -sy, cy * sx, cy * cx,
  ];
  const visible = u > 0;
  const e = visible ? 1 : 0;
  const matrice = [m[0] * exy * e, m[1] * exy * e, m[2] * ez * e, px, m[3] * exy * e, m[4] * exy * e, m[5] * ez * e, py, m[6] * exy * e, m[7] * exy * e, m[8] * ez * e, pz];
  const chaleur = s < 0 ? 0.25 * lisser(0.5, 1, u) : forceDuChoc(i) ** 0.5 * Math.exp(-s * 3.8);
  return { matrice, chaleur, arrivee: s >= 0 ? 1 : 0, visible };
}

/** La vitesse du voyage, en unités par seconde : le saut, le freinage, puis le recul de l'éclat. */
export function vitesseA(t: number): number {
  if (t < 0) return 5;
  const saut = 5 + 175 * lisser(0, 0.7, t) * (1 - lisser(1.6, 2.5, t));
  const e = t - T_ECLAT;
  return e < 0 ? saut + 9 * lisser(2.2, 3, t) + 10 * lisser(8, 11.3, t) : 4 - 60 * Math.exp(-e * 2.2);
}

export interface Ambiance {
  saut: number;
  soleil: number;
  eclair: number;
  neige: number;
  barriere: number;
  flou: number;
  exposition: number;
  onde: number;
  reflet: number;
}

/** La lumière et les effets de l'image, au temps `t`. */
export function ambianceA(t: number, calme = false): Ambiance {
  const e = t - T_ECLAT;
  const saut = t < 0 ? 0 : lisser(0, 0.6, t) * (1 - lisser(1.7, 2.45, t));
  const apres = e > 0 ? 1 : 0;
  // Le reflet balaie le logo à 11,9 s, puis toutes les sept secondes.
  const r = e < 0.4 ? -9 : ((e - 0.4) % 7) * 1.7 - 1.9;
  return {
    saut,
    soleil: t < 0 ? 0.34 : (0.34 + 0.5 * lisser(0, 2, t) - 0.3 * lisser(2.2, 3.4, t) + 0.25 * lisser(8, 11.4, t)) * (1 - apres) + apres * (0.72 + 1.0 * Math.exp(-e * 1.9)),
    eclair: apres * Math.exp(-e * 17) * (calme ? 0.15 : 1),
    neige: lisser(0.9, 16, e),
    barriere: t < 0 ? 0 : 1 + 1.4 * lisser(-0.35, 0, e),
    flou: calme ? 0 : borner(saut * 0.8 + apres * 1.2 * Math.exp(-e * 6)),
    exposition: 0.35 + 0.65 * lisser(-1, 0.4, t < 0 ? 0 : t),
    onde: apres * (3 + 46 * (1 - Math.exp(-e * 0.9)) + e * 5),
    reflet: r > 3 ? -9 : r,
  };
}
