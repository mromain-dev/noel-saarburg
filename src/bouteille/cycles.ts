import type { Cycle, ImageIndexee } from '../gfx/cycle';
import { FAMILLES, clarte } from '../ouverture/cycles';

/**
 * Ce qui coule dans le gros plan sur la Sarre : l'écume claire de la cascade, en haut à gauche, descend en bandes
 * (cycle de couleurs). L'eau, elle, ondule ligne par ligne au rendu (src/bouteille/rendu.ts).
 */

/** La chute d'eau et son écume, relevées sur l'image faite avec Canva (assets/bouteille/riviere.png). */
export const ZONE_CASCADE = { x: 12, y: 6, w: 44, h: 38 } as const;

const ECUME = ['#33aadd', '#88bbee', '#bbddff', '#eef4ff', '#bbddff', '#88bbee'];

export function cyclesDeLaRiviere(_image: ImageIndexee): Cycle[] {
  const Z = ZONE_CASCADE;
  return [
    {
      rampe: ECUME,
      couleurs: (r, g, b) => (FAMILLES.ecume(r, g, b) ? Math.max(0, Math.min(ECUME.length - 1, Math.floor(((clarte(r, g, b) - 130) / 115) * 4))) : undefined),
      vitesse: 12,
      zone: (x, y) => x >= Z.x && x < Z.x + Z.w && y >= Z.y && y < Z.y + Z.h,
      decalage: (x, y) => -Math.floor(y / 4) + Math.floor(x / 3) * 2,
    },
  ];
}
