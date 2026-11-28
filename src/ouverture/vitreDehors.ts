import { W } from '../config';
import { CARREAUX, dansRect } from './carreaux';
import { bruit } from './givre';

/**
 * La fenêtre vue du dehors, en plein écran, à la fin de la montée (storyboard, plan 3) : les carreaux couverts de givre,
 * éclairés de l'intérieur, dans le bois sombre des montants. Le quadrillage est celui du dedans, à l'envers :
 * le fondu en tramage tombe pile sur la fenêtre vue de la pièce.
 * Ses couleurs sont à la fois dans la palette de la montée et dans celle de la fenêtre : le fondu ne dépasse jamais
 * 32 couleurs par ligne.
 */

export const COULEURS_VITRE_DEHORS = {
  bois: '#440000',
  boisClair: '#772200',
  givre: '#eeeeff',
  lueur: '#dd9944',
  lueurVive: '#ee9922',
} as const;

const C = COULEURS_VITRE_DEHORS;

/** La couleur du pixel (x, y) de la fenêtre vue du dehors. */
export function couleurDeLaVitreDuDehors(x: number, y: number): string {
  const xm = W - 1 - x;
  const c = CARREAUX.find((k) => dansRect(k, xm, y));
  if (!c) {
    // Le bois : un fil plus clair sur le bord des montants, pour le relief.
    const bord = CARREAUX.some((k) => dansRect({ x: k.x - 1, y: k.y - 1, w: k.w + 2, h: k.h + 2 }, xm, y));
    return bord || bruit(x >> 1, y) < 0.08 ? C.boisClair : C.bois;
  }
  const marge = Math.min(xm - c.x, c.x + c.w - 1 - xm, y - c.y, c.y + c.h - 1 - y);
  if (marge < 2) return C.lueurVive;
  const v = bruit(x * 3 + 5, y * 5 + 1);
  // La lueur de la pièce perce davantage au milieu du carreau.
  const milieu = 1 - Math.min(1, marge / (Math.min(c.w, c.h) / 2));
  if (v < 0.5 + 0.25 * milieu) return C.givre;
  return v < 0.88 ? C.lueur : C.lueurVive;
}
