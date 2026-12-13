/**
 * La plaine : le dinosaure en images (docs/plaine.md, « Les images »), à la place du dessin fait par code.
 * Les neuf poses viennent de la planche de Gemini (assets/plaine/, `npm run couches -- assets/plaine/couches.json`).
 * Sans Phaser : l'écran lit les images et les donne ici en mots de couleur.
 *
 * - Chaque pose est teintée deux fois, une fois pour toutes : la nuit (bleue, sombre) et l'aube (rose, claire).
 *   Pendant le jeu, `teinter(pose, heure)` mêle les deux, et seulement quand l'heure change.
 * - La bulle de verre est retrouvée dans l'image (la plus grande tache de bleu vif) : le jeu la repeint, du bleu au rouge
 *   selon le sommeil de l'enfant, et y pose l'enfant endormi.
 */
import { entreDose, mot } from './dessins';

/** Une image en couleurs : des mots de 32 bits RGBA (petit-boutiste) ; opacité à 0 : rien. */
export interface ImageEnCouleurs {
  l: number;
  h: number;
  px: Uint32Array;
}

/** Ce qu'est un pixel pour la bulle : rien, le verre, son bord, son reflet. */
export const BULLE = { rien: 0, verre: 1, bord: 2, reflet: 3 } as const;

export interface PoseEnImage {
  l: number;
  h: number;
  /** Les teintes de nuit et d'aube de chaque pixel (0 : rien), et celles de l'heure en cours. */
  nuit: Int32Array;
  aube: Int32Array;
  actuelles: Int32Array;
  heure: number;
  /** La bulle : pour chaque pixel, une valeur de `BULLE`. */
  bulle: Uint8Array;
  /** Le milieu du bas de la bulle, dans l'image : l'enfant y est couché. */
  bulleX: number;
  bulleY: number;
}

export interface PosesEnImages {
  marche: PoseEnImage[];
  leve: PoseEnImage[];
  baille: PoseEnImage[];
  assis: PoseEnImage;
  couche: PoseEnImage;
}

/** Les noms des images, tels que la conversion les écrit (assets/plaine/dinosaure-<nom>.png). */
export const NOMS_DU_DINO = ['marche-1', 'marche-2', 'marche-3', 'marche-4', 'marche-5', 'marche-6', 'baille', 'assis', 'couche'] as const;
export type NomDuDino = (typeof NOMS_DU_DINO)[number];

/** La nuit : tout s'assombrit et tire vers le bleu. L'aube : tout s'éclaire et rosit un peu. */
const NUIT = { r: 0.66, g: 0.8, b: 1, voile: mot('#2a3a80'), dose: 110 };
const AUBE = { r: 1.06, g: 0.97, b: 0.9, voile: mot('#ffc8c0'), dose: 130 };

function teinte(c: number, t: typeof NUIT): number {
  const r = Math.min(255, Math.round((c & 255) * t.r));
  const g = Math.min(255, Math.round(((c >>> 8) & 255) * t.g));
  const b = Math.min(255, Math.round(((c >>> 16) & 255) * t.b));
  return entreDose((255 << 24) | (b << 16) | (g << 8) | r, t.voile, t.dose);
}

/** Le bleu vif du verre, que rien d'autre ne porte dans l'image. */
function estDuVerre(c: number): boolean {
  if (c >>> 24 < 128) return false;
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  return b >= 170 && b - r >= 90 && b - g >= 40;
}

/** Prépare une pose : ses deux teintes, et sa bulle. */
export function poseEnImage(img: ImageEnCouleurs): PoseEnImage {
  const { l, h, px } = img;
  const n = l * h;
  const nuit = new Int32Array(n);
  const aube = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (px[i] >>> 24 < 128) continue;
    nuit[i] = teinte(px[i], NUIT);
    aube[i] = teinte(px[i], AUBE);
  }
  // La plus grande tache de bleu vif : la bulle.
  const tache = new Int32Array(n);
  const pile = new Int32Array(n);
  let meilleure = 0;
  let taille = 0;
  let numero = 0;
  for (let i = 0; i < n; i++) {
    if (tache[i] !== 0 || !estDuVerre(px[i])) continue;
    numero++;
    let haut = 0;
    let compte = 0;
    pile[haut++] = i;
    tache[i] = numero;
    while (haut > 0) {
      const j = pile[--haut];
      compte++;
      const x = j % l;
      const voisins = [x > 0 ? j - 1 : -1, x < l - 1 ? j + 1 : -1, j - l, j + l];
      for (const v of voisins) {
        if (v < 0 || v >= n || tache[v] !== 0 || !estDuVerre(px[v])) continue;
        tache[v] = numero;
        pile[haut++] = v;
      }
    }
    if (compte > taille) {
      taille = compte;
      meilleure = numero;
    }
  }
  // Sur chaque ligne, du premier au dernier pixel de verre : le reflet clair, au milieu, en fait partie.
  const bulle = new Uint8Array(n);
  let x0 = l;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    let a = -1;
    let b = -1;
    for (let x = 0; x < l; x++)
      if (tache[y * l + x] === meilleure && meilleure !== 0) {
        if (a < 0) a = x;
        b = x;
      }
    if (a < 0) continue;
    for (let x = a; x <= b; x++) bulle[y * l + x] = estDuVerre(px[y * l + x]) ? BULLE.verre : BULLE.reflet;
    x0 = Math.min(x0, a);
    x1 = Math.max(x1, b);
    y1 = y;
  }
  // Le bord : le verre qui touche autre chose que la bulle, en haut ou sur les côtés.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const i = y * l + x;
      if (bulle[i] === BULLE.rien) continue;
      const dehors = x === 0 || x === l - 1 || y === 0 || bulle[i - 1] === BULLE.rien || bulle[i + 1] === BULLE.rien || bulle[i - l] === BULLE.rien;
      if (dehors) bulle[i] = BULLE.bord;
    }
  return { l, h, nuit, aube, actuelles: new Int32Array(n), heure: -1, bulle, bulleX: x1 < 0 ? l >> 1 : (x0 + x1) >> 1, bulleY: y1 < 0 ? h >> 1 : y1 };
}

/** Les teintes de la pose à cette heure (0 : la nuit, `DOSE` : l'aube). Refaites seulement quand l'heure change. */
export function teinter(pose: PoseEnImage, heure: number): Int32Array {
  if (pose.heure === heure) return pose.actuelles;
  pose.heure = heure;
  const { nuit, aube, actuelles } = pose;
  for (let i = 0; i < nuit.length; i++) actuelles[i] = nuit[i] === 0 ? 0 : entreDose(nuit[i], aube[i], heure);
  return actuelles;
}

/**
 * Les poses du jeu, à partir des neuf images. La planche n'a ni le lever ni la bouche à demi ouverte :
 * il se lève en passant par couché, assis, debout ; il bâille d'un coup.
 * Rend `null` s'il manque une image : l'écran garde alors le dessin fait par code.
 */
export function posesEnImages(images: Partial<Record<NomDuDino, ImageEnCouleurs>>): PosesEnImages | null {
  const p = {} as Record<NomDuDino, PoseEnImage>;
  for (const nom of NOMS_DU_DINO) {
    const img = images[nom];
    if (!img) return null;
    p[nom] = poseEnImage(img);
  }
  const debout = p['marche-1'];
  return {
    marche: [p['marche-1'], p['marche-2'], p['marche-3'], p['marche-4'], p['marche-5'], p['marche-6']],
    leve: [p.couche, p.assis, p.assis, debout],
    baille: [debout, p.baille, p.baille],
    assis: p.assis,
    couche: p.couche,
  };
}
