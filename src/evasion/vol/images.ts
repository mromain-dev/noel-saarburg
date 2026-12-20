/**
 * La navette en images (docs/evasion.md, « Les images »), à la place de la navette calculée (`navette3d.ts`).
 * Ses poses viennent d'une planche de Gemini (assets/evasion/, `npm run couches -- assets/evasion/couches.json`),
 * sur la palette de la marche. Sans Phaser : l'écran lit les images et les donne ici en mots de couleur.
 *
 * Comme dans les jeux de tir de l'époque, la navette reste à plat et roule sur elle-même : cinq poses de roulis, de
 * la première (elle descend : on voit son ventre) à la cinquième (elle monte : on voit le dessus de ses ailes).
 * La panne : penchée, une aile vers nous. Le looping : huit poses, un huitième de tour chacune, du nez à droite (1)
 * au nez en bas à droite (8), en passant par le haut et sur le dos.
 */

import type { Pose } from './etat';

/** Une image en couleurs : des mots de 32 bits RGBA (petit-boutiste) ; opacité sous la moitié : rien. */
export interface ImageEnCouleurs {
  l: number;
  h: number;
  px: Uint32Array;
}

/** Les noms des images, tels que la conversion les écrit (assets/evasion/navette-<nom>.png). */
export const NOMS_DE_LA_NAVETTE = [
  'roulis-1',
  'roulis-2',
  'roulis-3',
  'roulis-4',
  'roulis-5',
  'panne',
  'looping-1',
  'looping-2',
  'looping-3',
  'looping-4',
  'looping-5',
  'looping-6',
  'looping-7',
  'looping-8',
] as const;
export type NomDeLaNavette = (typeof NOMS_DE_LA_NAVETTE)[number];

/** Une pose prête à poser : ses couleurs (0 : rien), sa taille, son milieu. */
export interface PoseDeLaNavette {
  l: number;
  h: number;
  px: Int32Array;
  /** Le blanc qu'elle prend quand elle clignote, pixel par pixel (0 : rien). */
  eclat: Int32Array;
}

/** Les poses de la navette, en images ou calculées. */
export interface NavetteEnImages {
  /** Les cinq poses de roulis, de la plus basse (on voit son ventre) à la plus haute (on voit le dessus des ailes). */
  roulis: PoseDeLaNavette[];
  /**
   * Le rang de la pose à plat, quand on ne monte ni ne descend : les poses d'avant servent à descendre, celles d'après
   * à monter. Pour la planche de Gemini, la deuxième (de profil), choisie par Mathieu le 20 décembre 2026.
   */
  aPlat: number;
  penche: PoseDeLaNavette;
  /** Les poses du looping (huit ou plus), du nez à droite, en tournant vers le haut. */
  looping: PoseDeLaNavette[];
}

/** Le blanc de la neige, que prend la navette quand elle brille. */
const BLANC = (255 << 24) | (0xff << 16) | (0xee << 8) | 0xee;

/** Prépare une pose : les pixels opaques gardent leur couleur (rendue signée, un petit entier), les autres deviennent 0. */
export function poseDeLaNavette(img: ImageEnCouleurs): PoseDeLaNavette {
  const n = img.l * img.h;
  const px = new Int32Array(n);
  const eclat = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const c = img.px[i];
    if (c >>> 24 < 128) continue;
    px[i] = (c | 0xff000000) | 0;
    eclat[i] = BLANC;
  }
  return { l: img.l, h: img.h, px, eclat };
}

/** Les quatorze poses, ou rien si l'une manque (le rendu prend alors la navette calculée). */
export function navetteEnImages(images: Partial<Record<NomDeLaNavette, ImageEnCouleurs>>): NavetteEnImages | null {
  for (const nom of NOMS_DE_LA_NAVETTE) if (!images[nom]) return null;
  const p = (nom: NomDeLaNavette) => poseDeLaNavette(images[nom]!);
  return {
    roulis: [1, 2, 3, 4, 5].map((i) => p(`roulis-${i}` as NomDeLaNavette)),
    aPlat: 1,
    penche: p('panne'),
    looping: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => p(`looping-${i}` as NomDeLaNavette)),
  };
}

/**
 * La pose du looping pour l'angle du nez (0 : vers la droite ; négatif : vers le haut de l'écran), sur `poses` poses
 * (huit par défaut) : un tour divisé en parts égales, arrondi au plus proche.
 */
export function rangDuLooping(angle: number, poses = 8): number {
  const a = -angle;
  const parts = Math.round(a / ((Math.PI * 2) / poses));
  return ((parts % poses) + poses) % poses;
}

/**
 * L'image d'une pose. `roulis` de −2 (elle descend) à 2 (elle monte), en nombre à virgule : de 0 à 2, il parcourt
 * les poses d'après la pose à plat ; de 0 à −2, celles d'avant. `angle` pour le looping.
 */
export function imageDeLaPose(n: NavetteEnImages, pose: Pose, roulis: number, angle: number): PoseDeLaNavette {
  if (pose === 'looping') return n.looping[rangDuLooping(angle, n.looping.length)];
  if (pose === 'penche') return n.penche;
  const poses = roulis > 0 ? n.roulis.length - 1 - n.aPlat : n.aPlat;
  const rang = n.aPlat + Math.round((Math.max(-2, Math.min(2, roulis)) * poses) / 2);
  return n.roulis[Math.max(0, Math.min(n.roulis.length - 1, rang))];
}
