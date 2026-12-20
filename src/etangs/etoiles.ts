/**
 * Les treize étoiles des étangs gelés, l'aide discrète et la fin (PLAN_NOEL.md, partie 0).
 * Elles flottent au-dessus d'une case, à hauteur d'enfant : on les ramasse en passant dessus.
 * Une étoile posée sur une hauteur (la terrasse, l'île, le ponton) demande d'y monter. Sans Phaser.
 */

import { type Tableau, sol, tableauEn } from './carte';

/** Le nombre total d'étoiles sur les trois étangs. */
export const ETOILES_TOTAL = 13;

/** Seuil de la fin réduite : 11 étoiles au moins, avec toutes celles de l'étang de la lune. */
export const ETOILES_FIN_LUNE = 11;

/** Distance à laquelle l'enfant ramasse une étoile, en cases. */
export const RAYON_ETOILE = 0.45;

/** L'écart de hauteur où l'enfant attrape encore une étoile (il saute, elle flotte), en niveaux. */
export const HAUTEUR_ETOILE = 0.7;

/** Deux minutes sans nouvelle étoile (à 50 pas par seconde) : une étoile brille plus fort. */
export const DELAI_AIDE = 120 * 50;

export interface Etoile {
  id: number;
  /** Le tableau où elle est. */
  etang: number;
  /** Sa place dans le monde, en cases. */
  x: number;
  y: number;
  /** Le sol sous elle, en niveaux. */
  z: number;
  /** La note jouée quand on la ramasse (0 à 7). */
  note: number;
  ramassee: boolean;
}

/** Place les étoiles de chaque tableau, dans le monde. */
export function placerLesEtoiles(tableaux: readonly Tableau[]): Etoile[] {
  const out: Etoile[] = [];
  let id = 0;
  for (const t of tableaux) {
    for (const [lx, ly] of t.etoiles) {
      const x = t.ox + lx;
      const y = t.oy + ly;
      out.push({ id, etang: t.index, x, y, z: sol(tableaux, x, y), note: id % 8, ramassee: false });
      id++;
    }
  }
  return out;
}

/** Vrai quand l'épreuve est finie : les 13 étoiles, ou au moins 11 dont les 5 de l'étang de la lune. */
export function estFini(etoiles: readonly Etoile[], ramassees: number): boolean {
  if (ramassees >= ETOILES_TOTAL) return true;
  if (ramassees < ETOILES_FIN_LUNE) return false;
  for (let i = 0; i < etoiles.length; i++) {
    const s = etoiles[i];
    if (s.etang === 2 && !s.ramassee) return false;
  }
  return true;
}

/** L'identifiant de l'étoile à faire briller plus fort : d'abord sur l'étang actuel, sinon ailleurs, sinon -1. */
export function choisirEtoileAidee(etoiles: readonly Etoile[], etangActuel: number): number {
  let autre = -1;
  for (let i = 0; i < etoiles.length; i++) {
    const s = etoiles[i];
    if (s.ramassee) continue;
    if (s.etang === etangActuel) return s.id;
    if (autre < 0) autre = s.id;
  }
  return autre;
}

/** L'étang d'un point du monde (pour savoir où est une étoile ou l'enfant). */
export function etangEn(tableaux: readonly Tableau[], x: number, y: number): number {
  return tableauEn(tableaux, x, y);
}
