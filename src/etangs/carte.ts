/**
 * La carte des étangs gelés, version réduite de Noël (PLAN_NOEL.md, partie 0, session N5) :
 * trois étangs reliés par des chenaux :
 * - 0 : le petit étang (3 étoiles) ;
 * - 1 : le grand étang, avec une île au milieu (5 étoiles) ;
 * - 2 : l'étang de la lune, presque rond (5 étoiles en cercle).
 *
 * Pas de glace mince dans cette version réduite. Sans Phaser.
 */

import { H, W } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import type { Cote, FormeDeLEtang, OuvertureDeChenal } from './glisse';

export type NomDEtang = 'petit' | 'grand' | 'lune';

/** Un chenal qui mène d'un étang à un autre. */
export interface Chenal extends OuvertureDeChenal {
  /** L'indice de l'étang où il mène. */
  vers: number;
  /** Le côté par lequel l'enfant arrive dans l'étang voisin. */
  coteArrivee: Cote;
  /** Le centre du chenal à l'arrivée. */
  positionArrivee: number;
}

/** Un étang complet : son nom, sa géométrie (avec île et ouvertures) et ses sorties. */
export interface Etang {
  index: number;
  nom: NomDEtang;
  titre: string;
  forme: FormeDeLEtang;
  chenaux: readonly Chenal[];
}

/** Distance au bord de l'écran où le chenal fait passer à l'étang voisin. */
export const MARGE_CHENAL = 10;

/** Distance au bord d'arrivée où l'enfant réapparaît dans le nouvel étang. */
export const ARRIVEE_CHENAL = 22;

/** Construit les trois étangs à partir de la graine. */
export function carteDesEtangs(graine: number): readonly Etang[] {
  const cx = Math.round(W / 2);
  const cy = 140;

  // 0. Le petit étang : garde la graine de l'étape 1 ; le chenal est décalé vers le haut (y = 104)
  // pour laisser une vraie congère pleine plein est, à la hauteur du centre.
  let h0 = melange(graine, 1);
  const t0 = () => (h0 = pasDuHasard(h0)) / 4294967296;
  const chenauxPetit: readonly Chenal[] = [
    { cote: 'est', position: 104, demiLargeur: 24, vers: 1, coteArrivee: 'ouest', positionArrivee: 104 },
  ];
  const petit: FormeDeLEtang = {
    cx,
    cy,
    a: 138,
    b: 96,
    bosses: [
      { k: 2, ampleur: 0.03 + t0() * 0.03, phase: t0() * Math.PI * 2 },
      { k: 3, ampleur: 0.02 + t0() * 0.03, phase: t0() * Math.PI * 2 },
      { k: 5, ampleur: 0.01 + t0() * 0.015, phase: t0() * Math.PI * 2 },
    ],
    chenaux: chenauxPetit,
  };

  // 1. Le grand étang : de longues courbes et une petite île au milieu.
  let h1 = melange(graine, 11);
  const t1 = () => (h1 = pasDuHasard(h1)) / 4294967296;
  const chenauxGrand: readonly Chenal[] = [
    { cote: 'ouest', position: 104, demiLargeur: 24, vers: 0, coteArrivee: 'est', positionArrivee: 104 },
    { cote: 'est', position: 168, demiLargeur: 24, vers: 2, coteArrivee: 'ouest', positionArrivee: 168 },
  ];
  const ile: FormeDeLEtang = {
    cx,
    cy,
    a: 34,
    b: 22,
    bosses: [
      { k: 2, ampleur: 0.015 + t1() * 0.015, phase: t1() * Math.PI * 2 },
      { k: 3, ampleur: 0.01 + t1() * 0.015, phase: t1() * Math.PI * 2 },
    ],
  };
  const grand: FormeDeLEtang = {
    cx,
    cy,
    a: 178,
    b: 98,
    bosses: [
      { k: 2, ampleur: 0.02 + t1() * 0.02, phase: t1() * Math.PI * 2 },
      { k: 3, ampleur: 0.015 + t1() * 0.015, phase: t1() * Math.PI * 2 },
      { k: 5, ampleur: 0.008 + t1() * 0.01, phase: t1() * Math.PI * 2 },
    ],
    ile,
    chenaux: chenauxGrand,
  };

  // 2. L'étang de la lune : un rond presque parfait.
  let h2 = melange(graine, 21);
  const t2 = () => (h2 = pasDuHasard(h2)) / 4294967296;
  const chenauxLune: readonly Chenal[] = [
    { cote: 'ouest', position: 168, demiLargeur: 24, vers: 1, coteArrivee: 'est', positionArrivee: 168 },
  ];
  const lune: FormeDeLEtang = {
    cx,
    cy,
    a: 108,
    b: 96,
    bosses: [
      { k: 2, ampleur: 0.006 + t2() * 0.006, phase: t2() * Math.PI * 2 },
      { k: 3, ampleur: 0.004 + t2() * 0.006, phase: t2() * Math.PI * 2 },
    ],
    chenaux: chenauxLune,
  };

  return [
    { index: 0, nom: 'petit', titre: 'Le petit étang', forme: petit, chenaux: chenauxPetit },
    { index: 1, nom: 'grand', titre: 'Le grand étang', forme: grand, chenaux: chenauxGrand },
    { index: 2, nom: 'lune', titre: "L'étang de la lune", forme: lune, chenaux: chenauxLune },
  ];
}

/** Retourne le chenal franchi si l'enfant a atteint la marge de sortie dans sa bande, sinon null. */
export function chenalFranchi(etang: Etang, x: number, y: number): Chenal | null {
  const chenaux = etang.chenaux;
  for (let i = 0; i < chenaux.length; i++) {
    const ch = chenaux[i];
    if (ch.cote === 'est') {
      if (x >= W - MARGE_CHENAL && Math.abs(y - ch.position) <= ch.demiLargeur) return ch;
    } else if (ch.cote === 'ouest') {
      if (x <= MARGE_CHENAL && Math.abs(y - ch.position) <= ch.demiLargeur) return ch;
    } else if (ch.cote === 'sud') {
      if (y >= H - MARGE_CHENAL && Math.abs(x - ch.position) <= ch.demiLargeur) return ch;
    } else {
      if (y <= MARGE_CHENAL && Math.abs(x - ch.position) <= ch.demiLargeur) return ch;
    }
  }
  return null;
}
