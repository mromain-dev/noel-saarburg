/**
 * Les treize étoiles des étangs gelés, l'aide discrète et la fin (PLAN_NOEL.md, partie 0, session N5).
 * Sans Phaser.
 */

import type { Etang } from './carte';
import type { Cote } from './glisse';

/** Le nombre total d'étoiles sur les trois étangs. */
export const ETOILES_TOTAL = 13;

/** Seuil de la fin réduite : 11 étoiles au moins, avec toutes celles de l'étang de la lune. */
export const ETOILES_FIN_LUNE = 11;

/** Distance à laquelle l'enfant ramasse une étoile, en pixels. */
export const RAYON_ETOILE = 14;

/** Deux minutes sans nouvelle étoile (à 50 pas par seconde) : une étoile brille plus fort. */
export const DELAI_AIDE = 120 * 50;

export interface Etoile {
  id: number;
  etang: number;
  x: number;
  y: number;
  /** La note jouée quand on la ramasse (0 à 7). */
  note: number;
  ramassee: boolean;
}

/** Place les 13 étoiles sur les trois étangs : 3 sur le petit, 5 sur le grand, 5 en cercle sur la lune. */
export function placerLesEtoiles(etangs: readonly Etang[]): Etoile[] {
  const out: Etoile[] = [];
  let id = 0;
  const ajouter = (etang: number, x: number, y: number) => {
    out.push({ id, etang, x: Math.round(x), y: Math.round(y), note: id % 8, ramassee: false });
    id++;
  };

  // 0. Le petit étang : 3 étoiles en arc, du départ vers le chenal est.
  const f0 = etangs[0].forme;
  ajouter(0, f0.cx - 64, f0.cy - 28);
  ajouter(0, f0.cx + 6, f0.cy - 54);
  ajouter(0, f0.cx + 76, f0.cy - 24);

  // 1. Le grand étang : 5 étoiles autour de l'île et devant le chenal de la lune.
  const f1 = etangs[1].forme;
  ajouter(1, f1.cx - 64, f1.cy - 58);
  ajouter(1, f1.cx + 58, f1.cy - 58);
  ajouter(1, f1.cx - 64, f1.cy + 58);
  ajouter(1, f1.cx + 58, f1.cy + 58);
  ajouter(1, f1.cx + 122, f1.cy + 20);

  // 2. L'étang de la lune : 5 étoiles en cercle.
  const f2 = etangs[2].forme;
  for (let k = 0; k < 5; k++) {
    const angle = -Math.PI / 2 + (k * Math.PI * 2) / 5;
    ajouter(2, f2.cx + Math.cos(angle) * 60, f2.cy + Math.sin(angle) * 54);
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

/** Sur la chaîne 0 <-> 1 <-> 2, quel côté prendre pour rejoindre l'étang cible. */
export function directionVersEtang(etangActuel: number, etangCible: number): Cote | null {
  if (etangCible > etangActuel) return 'est';
  if (etangCible < etangActuel) return 'ouest';
  return null;
}
