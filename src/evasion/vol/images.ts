/**
 * La navette en images (docs/evasion.md, « Les images »), à la place du dessin fait par code.
 * Ses douze poses viennent des planches de Gemini (assets/evasion/, `npm run couches -- assets/evasion/couches.json`),
 * sur la palette de la marche. Sans Phaser : l'écran lit les images et les donne ici en mots de couleur.
 *
 * Le looping : huit poses, un huitième de tour chacune, du nez à droite (1) au nez en bas à droite (8),
 * en passant par le haut et sur le dos.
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
  'droite',
  'monte',
  'descend',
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

export interface NavetteEnImages {
  droite: PoseDeLaNavette;
  monte: PoseDeLaNavette;
  descend: PoseDeLaNavette;
  penche: PoseDeLaNavette;
  /** Les huit poses du looping, du nez à droite au nez en bas à droite. */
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

/** Les douze poses, ou rien si l'une manque (le rendu dessine alors la navette par code). */
export function navetteEnImages(images: Partial<Record<NomDeLaNavette, ImageEnCouleurs>>): NavetteEnImages | null {
  for (const nom of NOMS_DE_LA_NAVETTE) if (!images[nom]) return null;
  const p = (nom: NomDeLaNavette) => poseDeLaNavette(images[nom]!);
  return {
    droite: p('droite'),
    monte: p('monte'),
    descend: p('descend'),
    penche: p('panne'),
    looping: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => p(`looping-${i}` as NomDeLaNavette)),
  };
}

/**
 * La pose du looping pour l'angle du nez (0 : vers la droite ; négatif : vers le haut de l'écran).
 * Un huitième de tour par pose, arrondi au plus proche.
 */
export function rangDuLooping(angle: number): number {
  const a = -angle;
  const huitiemes = Math.round(a / (Math.PI / 4));
  return ((huitiemes % 8) + 8) % 8;
}

/** L'image d'une pose, et du rang du looping. */
export function imageDeLaPose(n: NavetteEnImages, pose: Pose, angle: number): PoseDeLaNavette {
  if (pose === 'looping') return n.looping[rangDuLooping(angle)];
  if (pose === 'penche') return n.penche;
  if (pose === 'monte') return n.monte;
  if (pose === 'descend') return n.descend;
  return n.droite;
}
