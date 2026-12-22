/**
 * La disquette en trois dimensions, sans Phaser : sa forme (une boîte plate au coin coupé), sa pose dans l'espace,
 * la caméra et la projection en perspective, la lumière. Le rendu (rendu.ts) remplit les faces en polygones,
 * comme dans les démos de l'Amiga.
 *
 * L'espace est compté en pixels de l'écran à la profondeur 0 : x vers la droite, y vers le bas, z vers le fond.
 * La disquette mesure 58 × 62 × 3 ; sa face avant (celle de l'étiquette) est en z = 0 dans son propre repère.
 */
import { W } from '../config';
import type { Point } from '../vectoriel/moteur';

/** La disquette : largeur, hauteur, épaisseur (la vraie fait 90 × 94 × 3,3 mm). */
export const TAILLE = { w: 58, h: 62, t: 3 } as const;

/** Le contour de la face, dans le repère de la face : le coin haut droit est coupé en biais. */
export const CONTOUR: readonly Point[] = [
  [0, 0],
  [TAILLE.w - 5, 0],
  [TAILLE.w, 5],
  [TAILLE.w, TAILLE.h],
  [0, TAILLE.h],
];

/** L'œil de la caméra : un peu au-dessus de la disquette posée, pour qu'on n'en voie que la tranche. */
export const CAMERA = { x: W / 2, y: 88, recul: 260 } as const;

/** Où est la disquette, et comment elle est tournée (en degrés). */
export interface Pose {
  /** Le centre de la disquette, dans l'espace. */
  x: number;
  y: number;
  z: number;
  /** Tangage : -90, posée à plat, la face vers le haut ; 0, debout, la face vers nous. */
  tangage: number;
  /** Lacet : elle tourne autour d'un axe vertical. */
  lacet: number;
  /** Roulis : elle penche d'un côté. */
  roulis: number;
}

/** Posée dans le vide, à plat, un peu au fond : on n'en voit que la tranche. L'enfant y dessine. */
export const A_PLAT: Pose = { x: W / 2 + 20, y: 104, z: 80, tangage: -90, lacet: 0, roulis: 0 };

/** Au-dessus du lecteur, debout, de face, au premier plan : elle attend qu'on l'insère. */
export const AU_LECTEUR: Pose = { x: W / 2 + 1, y: 145, z: 0, tangage: 0, lacet: 0, roulis: 0 };

export type Vecteur = readonly [number, number, number];

/** Tourne un vecteur du repère de la disquette vers l'espace : roulis, puis tangage, puis lacet. */
export function tourner(v: Vecteur, pose: Pose): Vecteur {
  const r = (pose.roulis * Math.PI) / 180;
  const p = (pose.tangage * Math.PI) / 180;
  const l = (pose.lacet * Math.PI) / 180;
  let [x, y, z] = v;
  // Roulis, autour de l'axe qui va vers le fond.
  [x, y] = [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
  // Tangage, autour de l'axe horizontal.
  [y, z] = [y * Math.cos(p) - z * Math.sin(p), y * Math.sin(p) + z * Math.cos(p)];
  // Lacet, autour de l'axe vertical.
  [x, z] = [x * Math.cos(l) + z * Math.sin(l), -x * Math.sin(l) + z * Math.cos(l)];
  return [x, y, z];
}

/** Un point de la disquette (px, py sur la face, pz dans l'épaisseur) dans l'espace. */
export function dansLEspace(pose: Pose, px: number, py: number, pz = 0): Vecteur {
  const [x, y, z] = tourner([px - TAILLE.w / 2, py - TAILLE.h / 2, pz - TAILLE.t / 2], pose);
  return [pose.x + x, pose.y + y, pose.z + z];
}

/** Un point de l'espace vers l'écran, en perspective. */
export function versLEcran(v: Vecteur): Point {
  const k = CAMERA.recul / (CAMERA.recul + v[2]);
  return [CAMERA.x + (v[0] - CAMERA.x) * k, CAMERA.y + (v[1] - CAMERA.y) * k];
}

/** Un point de la disquette vers l'écran. */
export function projeter(pose: Pose, px: number, py: number, pz = 0): Point {
  return versLEcran(dansLEspace(pose, px, py, pz));
}

/** Le cadre de la disquette à l'écran. */
export function boiteALEcran(pose: Pose): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [px, py] of CONTOUR)
    for (const pz of [0, TAILLE.t]) {
      const [x, y] = projeter(pose, px, py, pz);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  return { x0, y0, x1, y1 };
}

/** La lumière vient d'en haut, un peu de face et de la gauche (le vecteur va de la surface vers la lumière). */
const LUMIERE: Vecteur = (() => {
  const v: Vecteur = [-0.3, -0.7, -0.65];
  const n = Math.hypot(...v);
  return [v[0] / n, v[1] / n, v[2] / n];
})();

/** Une face : sa normale vers l'extérieur et un de ses points, dans le repère de la disquette. */
export interface Face {
  normale: Vecteur;
  point: Vecteur;
}

/**
 * Une face se voit-elle, et avec quelle lumière ? `vue` : la face regarde la caméra ; `lumiere` : de 0,4 (dans l'ombre)
 * à 1 (en plein dans la lumière).
 */
export function eclairage(pose: Pose, face: Face): { vue: boolean; lumiere: number } {
  const n = tourner(face.normale, pose);
  const p = dansLEspace(pose, face.point[0], face.point[1], face.point[2]);
  const versLaFace: Vecteur = [p[0] - CAMERA.x, p[1] - CAMERA.y, p[2] + CAMERA.recul];
  const vue = n[0] * versLaFace[0] + n[1] * versLaFace[1] + n[2] * versLaFace[2] < 0;
  const lumiere = 0.4 + 0.6 * Math.max(0, n[0] * LUMIERE[0] + n[1] * LUMIERE[1] + n[2] * LUMIERE[2]);
  return { vue, lumiere };
}

/** La face avant (l'étiquette, le volet), la face arrière (le moyeu), et les cinq côtés de la tranche. */
export const AVANT: Face = { normale: [0, 0, -1], point: [0, 0, 0] };
export const ARRIERE: Face = { normale: [0, 0, 1], point: [0, 0, TAILLE.t] };

/** Les côtés de la tranche : un par bord du contour, avec ses deux coins. */
export const COTES: readonly (Face & { de: Point; a: Point })[] = CONTOUR.map((de, i) => {
  const a = CONTOUR[(i + 1) % CONTOUR.length];
  const dx = a[0] - de[0];
  const dy = a[1] - de[1];
  const l = Math.hypot(dx, dy);
  // Le contour tourne dans le sens des aiguilles d'une montre (y vers le bas) : la normale extérieure est (dy, -dx).
  return { de, a, normale: [dy / l, -dx / l, 0] as Vecteur, point: [de[0], de[1], 0] as Vecteur };
});
