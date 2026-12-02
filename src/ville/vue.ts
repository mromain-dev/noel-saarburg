/**
 * La caméra de la ville : ce que Peter voit depuis sa case, dans sa direction. Sans Phaser.
 *
 * La ville est une grille de cases d'une unité de côté ; la case (x, y) couvre [x, x+1] × [y, y+1].
 * L'œil se tient au fond de la case de Peter, à hauteur d'homme : la face de la case de devant est à une unité,
 * Peter voit six cases devant lui (jusqu'à `Z_LOIN`) et deux de chaque côté.
 *
 * Coordonnées de la caméra : x vers la droite, z droit devant (la profondeur). À l'écran (en pixels de la vue) :
 * une profondeur z donne `FOCALE / z` pixels par unité, autour de la colonne `CENTRE_X` et de la ligne `HORIZON`.
 *
 * Ce qui se voit se trouve en lançant un rayon par colonne de la vue, case par case, jusqu'à la première façade :
 * une case cachée par une façade plus proche n'est jamais listée.
 */

import { type Direction, PAS_DE, type TypeDeCase, caseEn } from './carte';
import { VUE } from './interface';

/** Pixels par unité, à une unité de profondeur : la face de la case de devant fait 180 pixels de large. */
export const FOCALE = 180;
/** La colonne du milieu de la vue. */
export const CENTRE_X = VUE.largeur / 2;
/** La ligne de l'horizon, dans la vue. */
export const HORIZON = 64;
/** La hauteur de l'œil, en cases : le sol de la case de devant tombe près du bas de la vue. */
export const HAUTEUR_OEIL = 0.42;
/** L'œil est au fond de la case de Peter, une demi-case derrière son milieu. */
export const RECUL_DE_L_OEIL = 0.5;
/** Plus près que cela, on ne dessine pas. */
export const Z_PRES = 0.1;
/** Au-delà, plus rien : six cases devant la case de Peter. Le brouillard, lui, est au plus épais bien avant (rendu.ts). */
export const Z_LOIN = 7;

export interface Camera {
  /** L'œil, en coordonnées de la carte. */
  ex: number;
  ey: number;
  /** Devant, et à droite (vecteurs d'une unité). */
  fx: number;
  fy: number;
  rx: number;
  ry: number;
}

const DROITE: Readonly<Record<Direction, Direction>> = { nord: 'est', est: 'sud', sud: 'ouest', ouest: 'nord' };

/**
 * La caméra de Peter, en (x, y), regardant vers `direction`.
 * Pendant un pas (`mouvement`), l'œil glisse de l'ancienne case vers la nouvelle : `avancee` va de 0 à 1.
 */
export function cameraDe(x: number, y: number, direction: Direction, mouvement: { dx: number; dy: number } | null = null, avancee = 1): Camera {
  const f = PAS_DE[direction];
  const r = PAS_DE[DROITE[direction]];
  const reste = mouvement ? 1 - avancee : 0;
  return {
    ex: x + 0.5 - f.dx * RECUL_DE_L_OEIL - (mouvement?.dx ?? 0) * reste,
    ey: y + 0.5 - f.dy * RECUL_DE_L_OEIL - (mouvement?.dy ?? 0) * reste,
    fx: f.dx,
    fy: f.dy,
    rx: r.dx,
    ry: r.dy,
  };
}

/** Un point de la carte, en coordonnées de la caméra : [x à droite, z devant]. */
export function versCamera(cam: Camera, wx: number, wy: number): [number, number] {
  const dx = wx - cam.ex;
  const dy = wy - cam.ey;
  return [dx * cam.rx + dy * cam.ry, dx * cam.fx + dy * cam.fy];
}

/** La colonne de la vue où tombe un point de la caméra (z > 0). */
export function colonneAEcran(x: number, z: number): number {
  return CENTRE_X + (FOCALE * x) / z;
}

/** La ligne de la vue où tombe le sol à la profondeur z. */
export function ligneDuSol(z: number): number {
  return HORIZON + (FOCALE * HAUTEUR_OEIL) / z;
}

/** La ligne de la vue où tombe une hauteur h (en cases, depuis le sol) à la profondeur z. */
export function ligneDeHauteur(h: number, z: number): number {
  return HORIZON - (FOCALE * (h - HAUTEUR_OEIL)) / z;
}

/** Les cases qui arrêtent le regard : façades, portes, le nid dans son mur. */
export function opaque(t: TypeDeCase): boolean {
  return t === 'facade' || t === 'porte' || t === 'porte-condamnee' || t === 'nid';
}

/**
 * Y a-t-il une face entre une case de ce type et sa voisine ? Une façade montre une face à tout ce qui n'est pas façade ;
 * l'eau montre le garde-corps du quai aux cases où l'on marche.
 */
export function faceEntre(t: TypeDeCase, voisine: TypeDeCase): boolean {
  if (opaque(t)) return !opaque(voisine);
  if (t === 'eau') return voisine !== 'eau' && !opaque(voisine);
  return false;
}

/** La pente du rayon d'une colonne de la vue (son centre) : x / z. */
export function penteDeColonne(colonne: number): number {
  return (colonne + 0.5 - CENTRE_X) / FOCALE;
}

/**
 * Lance un rayon depuis l'œil, de pente `k` (x / z), case par case : rend les cases traversées, de la plus proche à la plus lointaine,
 * jusqu'à la première case opaque (comprise) ou jusqu'à `Z_LOIN`.
 */
export function lancerUnRayon(cam: Camera, k: number): { x: number; y: number }[] {
  const dx = cam.fx + k * cam.rx;
  const dy = cam.fy + k * cam.ry;
  // Le paramètre t le long du rayon est la profondeur : sa composante vers l'avant vaut 1.
  let cx = Math.floor(cam.ex + dx * 1e-9);
  let cy = Math.floor(cam.ey + dy * 1e-9);
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  let tmx = dx > 0 ? (cx + 1 - cam.ex) / dx : dx < 0 ? (cam.ex - cx) / -dx : Infinity;
  let tmy = dy > 0 ? (cy + 1 - cam.ey) / dy : dy < 0 ? (cam.ey - cy) / -dy : Infinity;
  const cases = [{ x: cx, y: cy }];
  if (opaque(caseEn(cx, cy))) return cases;
  for (;;) {
    let t: number;
    if (tmx < tmy) {
      t = tmx;
      cx += sx;
      tmx += tdx;
    } else {
      t = tmy;
      cy += sy;
      tmy += tdy;
    }
    if (t >= Z_LOIN) break;
    cases.push({ x: cx, y: cy });
    if (opaque(caseEn(cx, cy))) break;
  }
  return cases;
}

/** Une face d'une case vue : un segment vertical au sol, de la gauche vers la droite de l'écran, déjà coupé à `Z_PRES`. */
export interface FaceVue {
  /** La case et le côté (la direction vers laquelle la face regarde). */
  x: number;
  y: number;
  cote: Direction;
  /** Les deux bouts, en coordonnées de la caméra, et la place sur l'image de la face (0 à gauche, 1 à droite). */
  a: { x: number; z: number; u: number };
  b: { x: number; z: number; u: number };
  /** Colonnes de la vue des deux bouts (non coupées au bord de la vue). */
  gauche: number;
  droite: number;
}

export interface CaseVue {
  x: number;
  y: number;
  type: TypeDeCase;
  /** Le milieu de la case, en coordonnées de la caméra. */
  lateral: number;
  profondeur: number;
  /** Les faces de la case tournées vers l'œil, dans la vue. */
  faces: FaceVue[];
}

/** La face `cote` de la case (x, y), si elle est tournée vers l'œil et dans la vue ; sinon null. */
export function faceVue(cam: Camera, x: number, y: number, cote: Direction): FaceVue | null {
  const n = PAS_DE[cote];
  const px = x + 0.5 + n.dx * 0.5;
  const py = y + 0.5 + n.dy * 0.5;
  if ((cam.ex - px) * n.dx + (cam.ey - py) * n.dy <= 1e-9) return null;
  // Les deux bouts : à gauche et à droite pour qui regarde la face.
  let [ax, az] = versCamera(cam, px + n.dy * 0.5, py - n.dx * 0.5);
  let [bx, bz] = versCamera(cam, px - n.dy * 0.5, py + n.dx * 0.5);
  if (ax * bz - az * bx > 0) [ax, az, bx, bz] = [bx, bz, ax, az];
  let ua = 0;
  let ub = 1;
  if (az < Z_PRES && bz < Z_PRES) return null;
  if (az < Z_PRES) {
    const s = (Z_PRES - az) / (bz - az);
    ax += (bx - ax) * s;
    az = Z_PRES;
    ua = s;
  } else if (bz < Z_PRES) {
    const s = (Z_PRES - az) / (bz - az);
    bx = ax + (bx - ax) * s;
    bz = Z_PRES;
    ub = s;
  }
  const gauche = colonneAEcran(ax, az);
  const droite = colonneAEcran(bx, bz);
  if (droite <= 0 || gauche >= VUE.largeur || droite - gauche < 1e-6) return null;
  return { x, y, cote, a: { x: ax, z: az, u: ua }, b: { x: bx, z: bz, u: ub }, gauche, droite };
}

const COTES: readonly Direction[] = ['nord', 'est', 'sud', 'ouest'];

/** Les cases vues, de la plus lointaine à la plus proche (l'ordre où on les peint), avec leurs faces tournées vers l'œil. */
export function casesVues(cam: Camera): CaseVue[] {
  const vues = new Map<string, { x: number; y: number }>();
  for (let col = 0; col < VUE.largeur; col++) {
    for (const c of lancerUnRayon(cam, penteDeColonne(col))) vues.set(`${c.x},${c.y}`, c);
  }
  const cases: CaseVue[] = [];
  for (const { x, y } of vues.values()) {
    const type = caseEn(x, y);
    const [lateral, profondeur] = versCamera(cam, x + 0.5, y + 0.5);
    const faces: FaceVue[] = [];
    for (const cote of COTES) {
      const p = PAS_DE[cote];
      if (!faceEntre(type, caseEn(x + p.dx, y + p.dy))) continue;
      const f = faceVue(cam, x, y, cote);
      if (f) faces.push(f);
    }
    cases.push({ x, y, type, lateral, profondeur, faces });
  }
  return cases.sort((a, b) => b.profondeur - a.profondeur || Math.abs(b.lateral) - Math.abs(a.lateral));
}

/** Le point de la face à la colonne `colonne` de la vue : sa profondeur et sa place sur l'image (0 à 1), ou null. */
export function surLaFace(face: FaceVue, colonne: number): { z: number; u: number } | null {
  const k = penteDeColonne(colonne);
  const { a, b } = face;
  const den = b.x - a.x - k * (b.z - a.z);
  if (Math.abs(den) < 1e-12) return null;
  const s = (k * a.z - a.x) / den;
  if (s < -1e-6 || s > 1 + 1e-6) return null;
  const t = Math.min(1, Math.max(0, s));
  return { z: a.z + t * (b.z - a.z), u: a.u + t * (b.u - a.u) };
}

/** Le trapèze d'une face de hauteur `hauteur` (en cases) à l'écran : le haut et le bas de ses deux bords. */
export function trapeze(face: FaceVue, hauteur: number): { gauche: { x: number; haut: number; bas: number }; droite: { x: number; haut: number; bas: number } } {
  return {
    gauche: { x: face.gauche, haut: ligneDeHauteur(hauteur, face.a.z), bas: ligneDuSol(face.a.z) },
    droite: { x: face.droite, haut: ligneDeHauteur(hauteur, face.b.z), bas: ligneDuSol(face.b.z) },
  };
}

/** Le point du sol sous le pixel (colonne, ligne) de la vue : en coordonnées de la carte, avec sa profondeur ; null au-dessus de l'horizon. */
export function solSous(cam: Camera, colonne: number, ligne: number): { wx: number; wy: number; z: number } | null {
  const dy = ligne + 0.5 - HORIZON;
  if (dy <= 0) return null;
  const z = (FOCALE * HAUTEUR_OEIL) / dy;
  const k = penteDeColonne(colonne);
  return { wx: cam.ex + z * (cam.fx + k * cam.rx), wy: cam.ey + z * (cam.fy + k * cam.ry), z };
}
