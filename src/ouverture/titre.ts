import { CELL_W, glyphPixels } from '../gfx/glyphs';
import { CARREAU_CENTRAL } from './carreaux';

/**
 * Le titre écrit au doigt dans le givre (storyboard, plan 6), en haut du grand carreau du centre.
 * La police en pixels du jeu, doublée : un trait de la largeur d'un doigt.
 * À travers les lettres, on voit la nuit : les étoiles et les lumières du sapin qui clignotent.
 */

/** Le titre du jeu, encore provisoire (voir les questions ouvertes de docs/conception.md). */
export const LIGNES_DU_TITRE = ['THIS OLD', 'DREAM'] as const;
export const ECHELLE_DU_TITRE = 2;
/**
 * Haut de chaque ligne (haut de sa case, accents compris) : devant le ciel et le sapin, sombres.
 * Devant la neige des toits, les lettres (où l'on voit la ville) se perdraient dans le givre blanc.
 */
const HAUTS = [14, 40];

export interface PixelDuTitre {
  x: number;
  y: number;
  /** Quand le doigt passe ici, de 0 (première lettre) à 1 (fin de la dernière). */
  ordre: number;
}

/** Les pixels du titre, chacun avec son moment d'écriture : lettre après lettre, chaque lettre de gauche à droite. */
export function pixelsDuTitre(): PixelDuTitre[] {
  const e = ECHELLE_DU_TITRE;
  const lettres = LIGNES_DU_TITRE.flatMap((l) => [...l]).filter((c) => c !== ' ').length;
  const out: PixelDuTitre[] = [];
  let rang = 0;
  LIGNES_DU_TITRE.forEach((ligne, n) => {
    const largeur = (ligne.length * CELL_W - 1) * e;
    const x0 = Math.round(CARREAU_CENTRAL.x + (CARREAU_CENTRAL.w - largeur) / 2);
    [...ligne].forEach((ch, k) => {
      if (ch === ' ') return;
      for (const [gx, gy] of glyphPixels(ch)) {
        const ordre = (rang + (gx + 0.5) / CELL_W) / lettres;
        for (let j = 0; j < e; j++) for (let i = 0; i < e; i++) out.push({ x: x0 + (k * CELL_W + gx) * e + i, y: HAUTS[n] + gy * e + j, ordre });
      }
      rang++;
    });
  });
  return out;
}

/** Le moment d'écriture de chaque lettre (pour un petit son de doigt sur la vitre à chacune). */
export function debutsDesLettres(): number[] {
  const n = LIGNES_DU_TITRE.flatMap((l) => [...l]).filter((c) => c !== ' ').length;
  return Array.from({ length: n }, (_, i) => i / n);
}
