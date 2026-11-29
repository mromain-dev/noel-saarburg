import type { Rgb } from './copper';
import { type ImageIndexee, TRANSPARENT } from './cycle';
import { rgb } from './palette';

/**
 * Les lutins : les images qui bougent devant un décor (un personnage, un objet), comme les sprites et les bobs de l'Amiga.
 * Une animation est une suite de poses, chacune une image tirée d'une planche (scripts/couches.mjs).
 * Chaque image garde ses points nommés (le goulot d'une bouteille, les pieds d'un personnage), relevés à la conversion :
 * on pose un lutin par l'un de ses points, et deux lutins s'accrochent l'un à l'autre (la main au goulot).
 */

/** Pose un pixel de couleur dans l'image d'écran (hors écran : rien). */
export type Poser = (x: number, y: number, c: Rgb) => void;

export type PointDuLutin = readonly [number, number];

export interface Lutin {
  readonly image: ImageIndexee;
  /** La palette de l'image, en teintes. */
  readonly teintes: readonly Rgb[];
  /** Ses points nommés, en pixels de l'image. */
  readonly points: Readonly<Record<string, PointDuLutin>>;
}

export function lutin(image: ImageIndexee, points: Readonly<Record<string, PointDuLutin>> = {}): Lutin {
  return { image, teintes: image.palette.map(rgb), points };
}

/** Un point du lutin ; sans lui, le milieu du bas de l'image (là où se posent les pieds). */
export function pointDuLutin(l: Lutin, nom: string): PointDuLutin {
  return l.points[nom] ?? [l.image.largeur / 2, l.image.hauteur];
}

export interface OptionsDuLutin {
  /** Ne pose que les pixels où le filtre dit oui (une bouteille à moitié dans l'eau). */
  filtre?: (x: number, y: number) => boolean;
  /** Répète la première ligne de l'image jusqu'en haut de l'écran (un bras qui descend du haut de l'écran). */
  prolongerEnHaut?: boolean;
}

/**
 * Pose le lutin de sorte que son point `nom` tombe en (x, y) de l'écran.
 * Rend le coin haut gauche de l'image, pour y accrocher autre chose.
 */
export function poserLutin(l: Lutin, poser: Poser, nom: string, x: number, y: number, options: OptionsDuLutin = {}): PointDuLutin {
  const [px, py] = pointDuLutin(l, nom);
  const dx = Math.round(x - px);
  const dy = Math.round(y - py);
  const { largeur, hauteur, registres } = l.image;
  const debut = options.prolongerEnHaut ? Math.min(0, dy) : dy;
  for (let y2 = debut; y2 < dy + hauteur; y2++) {
    const sy = Math.max(0, y2 - dy);
    for (let sx = 0; sx < largeur; sx++) {
      const reg = registres[sy * largeur + sx];
      if (reg === TRANSPARENT) continue;
      const x2 = dx + sx;
      if (options.filtre && !options.filtre(x2, y2)) continue;
      poser(x2, y2, l.teintes[reg]);
    }
  }
  return [dx, dy];
}

/** Où tombe à l'écran le point `vers` du lutin, quand son point `depuis` est en (x, y). */
export function pointAEcran(l: Lutin, depuis: string, x: number, y: number, vers: string): PointDuLutin {
  const [ax, ay] = pointDuLutin(l, depuis);
  const [bx, by] = pointDuLutin(l, vers);
  return [Math.round(x - ax) + bx, Math.round(y - ay) + by];
}
