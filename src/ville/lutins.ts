/**
 * Les images qui bougent dans la vue de la ville : les poses du corbeau, du chien et de la boule de neige lancée. Sans Phaser.
 * Chaque pose est une image d'une planche (assets/ville/corbeau-*.png, chien-*.png, boule-*.png, palette de la marche) ;
 * celles qui manquent sont dessinées par code (`poseDessinee`). La vue les réduit au plus proche pixel selon la distance.
 */

import { type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { bayer } from '../gfx/palette';
import type { Boule } from './combat';
import type { Corbeau, Chien } from './ennemis';
import { registreProche } from './facades';

export const POSES = ['corbeau-perche', 'corbeau-plonge', 'corbeau-remonte', 'corbeau-parti', 'chien-dort', 'chien-grogne', 'chien-mord', 'chien-calme', 'boule-vol', 'boule-ecrase'] as const;
export type Pose = (typeof POSES)[number];

/** La largeur de chaque lutin dans la vue, en cases (sa hauteur suit l'image). */
export const LARGEURS: Readonly<Record<'corbeau' | 'chien' | 'boule', number>> = { corbeau: 0.32, chien: 0.55, boule: 0.12 };

/** La pose d'un corbeau. Perché, il bat parfois des ailes (la pose de la remontée, un instant toutes les trois secondes). */
export function poseDuCorbeau(c: Corbeau, temps: number): Pose {
  switch (c.etat) {
    case 'plonge':
      return 'corbeau-plonge';
    case 'remonte':
      return 'corbeau-remonte';
    case 'parti':
      return 'corbeau-parti';
    default:
      return (temps + c.x * 37) % 150 < 6 ? 'corbeau-remonte' : 'corbeau-perche';
  }
}

/** La pose du chien. En grognant, il aboie la gueule ouverte un instant, toutes les secondes. */
export function poseDuChien(ch: Chien): Pose {
  switch (ch.etat) {
    case 'dort':
      return 'chien-dort';
    case 'mord':
      return 'chien-mord';
    case 'calme':
      return 'chien-calme';
    case 'recule':
      return 'chien-dort';
    default:
      return ch.ecoule % 50 < 8 ? 'chien-mord' : 'chien-grogne';
  }
}

export function poseDeLaBoule(b: Boule): Pose {
  return b.eclat > 0 ? 'boule-ecrase' : 'boule-vol';
}

// ---------- Les poses dessinées par code, en attendant les planches ----------

type Dessin = (x: number, y: number) => string | null;

function dessiner(largeur: number, hauteur: number, palette: readonly string[], dessin: Dessin): ImageIndexee {
  const cache = new Map<string, number>();
  const registres = new Uint8Array(largeur * hauteur).fill(TRANSPARENT);
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const c = dessin(x, y);
      if (c === null) continue;
      if (!cache.has(c)) cache.set(c, registreProche(palette, c));
      registres[y * largeur + x] = cache.get(c)!;
    }
  }
  return { largeur, hauteur, registres, palette };
}

const NOIR = '#111122';
const BLEU_NUIT = '#2a2a55';
const OEIL = '#ffcc44';
const BRUN = '#5a3418';
const FAUVE = '#a07040';
const NEIGE = '#eeeeff';
const NEIGE_OMBRE = '#99aadd';

/** Dans une ellipse de centre (cx, cy) et de rayons (rx, ry) ? */
const dans = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;

/** Une pose dessinée par code, avec les couleurs de la palette. */
export function poseDessinee(pose: Pose, palette: readonly string[]): ImageIndexee {
  switch (pose) {
    case 'corbeau-perche':
      return dessiner(16, 20, palette, (x, y) => {
        if (dans(x, y, 8, 5, 3.5, 3.5)) return (x === 9 || x === 6) && y === 4 ? OEIL : NOIR;
        if (y >= 4 && y <= 6 && x >= 11 && x <= 13 - (y - 4)) return '#555566';
        if (dans(x, y, 8, 12, 5, 6)) return bayer(x, y) < 0.3 ? BLEU_NUIT : NOIR;
        if (y >= 17 && (x === 6 || x === 10)) return '#555566';
        return null;
      });
    case 'corbeau-plonge':
      return dessiner(32, 18, palette, (x, y) => {
        if (dans(x, y, 16, 8, 3.5, 4)) return (x === 15 || x === 17) && y === 7 ? OEIL : NOIR;
        if (y >= 10 && y <= 12 && Math.abs(x - 16) <= 1 - (y - 10) / 2) return '#555566';
        const aile = Math.abs(x - 16);
        if (aile >= 3 && aile <= 15 && y >= 2 + aile / 3 && y <= 8 + aile / 4) return bayer(x, y) < 0.25 ? BLEU_NUIT : NOIR;
        return null;
      });
    case 'corbeau-remonte':
      return dessiner(28, 18, palette, (x, y) => {
        if (dans(x, y, 14, 12, 3, 5)) return NOIR;
        const aile = Math.abs(x - 14);
        if (aile >= 2 && aile <= 13 && y >= 9 - aile * 0.6 && y <= 12 - aile * 0.3) return bayer(x, y) < 0.25 ? BLEU_NUIT : NOIR;
        return null;
      });
    case 'corbeau-parti':
      return dessiner(12, 6, palette, (x, y) => (Math.abs(y - 3 + Math.abs(x - 6) * 0.4) < 1 ? NOIR : null));
    case 'chien-dort':
      return dessiner(36, 16, palette, (x, y) => {
        if (dans(x, y, 18, 10, 15, 6)) return bayer(x, y) < 0.3 ? FAUVE : BRUN;
        if (dans(x, y, 7, 9, 6, 5)) return y === 9 && x >= 4 && x <= 9 ? NOIR : BRUN;
        return null;
      });
    case 'chien-grogne':
    case 'chien-mord':
      return dessiner(30, 28, palette, (x, y) => {
        const mord = pose === 'chien-mord';
        if (dans(x, y, 15, 9, 8, 7)) {
          if ((x === 11 || x === 19) && y === 7) return '#dd2233';
          if (y >= 11 && Math.abs(x - 15) < (mord ? 5 : 3)) return y === 11 || (mord && y > 13) ? NEIGE : NOIR;
          return bayer(x, y) < 0.3 ? FAUVE : BRUN;
        }
        if ((x < 9 || x > 21) && y < 6 && dans(x, y, x < 15 ? 7 : 23, 3, 3, 4)) return BRUN;
        if (dans(x, y, 15, 20, 11, 7)) return bayer(x, y) < 0.3 ? FAUVE : BRUN;
        if (y >= 24 && (Math.abs(x - 8) < 2 || Math.abs(x - 22) < 2)) return BRUN;
        return null;
      });
    case 'chien-calme':
      return dessiner(36, 18, palette, (x, y) => {
        if (dans(x, y, 18, 12, 15, 6)) return bayer(x, y) < 0.3 ? FAUVE : BRUN;
        if (dans(x, y, 18, 6, 6, 5)) return (x === 16 || x === 20) && y === 5 ? NOIR : BRUN;
        if (y >= 13 && y <= 14 && x >= 12 && x <= 24) return '#dd5577';
        return null;
      });
    case 'boule-vol':
      return dessiner(8, 8, palette, (x, y) => (dans(x, y, 3.5, 3.5, 3.6, 3.6) ? (x + y > 8 ? NEIGE_OMBRE : NEIGE) : null));
    case 'boule-ecrase':
      return dessiner(14, 12, palette, (x, y) => {
        const dx = x - 6.5;
        const dy = y - 6;
        const r = Math.hypot(dx, dy);
        const rayon = 3 + 3 * Math.abs(Math.sin(Math.atan2(dy, dx) * 4));
        return r < rayon ? (r > rayon - 1.5 ? NEIGE_OMBRE : NEIGE) : null;
      });
  }
}

/** Toutes les poses : celles lues, et les autres dessinées par code. Rend aussi la liste des poses dessinées. */
export function poses(lues: Partial<Record<Pose, ImageIndexee>>, palette: readonly string[]): { images: Record<Pose, ImageIndexee>; dessinees: Pose[] } {
  const dessinees: Pose[] = [];
  const images = Object.fromEntries(
    POSES.map((p) => {
      const lue = lues[p];
      if (lue) return [p, lue];
      dessinees.push(p);
      return [p, poseDessinee(p, palette)];
    }),
  ) as Record<Pose, ImageIndexee>;
  return { images, dessinees };
}
