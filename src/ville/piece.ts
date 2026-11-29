/**
 * La pièce où l'enfant était retenu, sans Phaser. Voir docs/ville.md.
 *
 * Peter y entre en franchissant la porte de la cour. Une vue fixe, comme dans les jeux d'aventure : trois choses à toucher,
 * la fenêtre à barreaux, le lit, le vieux chat en peluche. Au doigt ou à la souris, on touche ; au clavier et à la manette,
 * un curseur passe de l'une à l'autre. La fenêtre et le lit écrivent une ligne dans le journal ; seul le chat termine le niveau :
 * un éclat, le blanc, puis le noir (mode « fini »).
 */

import type { Action } from '../input/actions';
import { type EtatDeLaVille, ecrire } from './etat';
import { ZONES_DE_LA_PIECE as ZONES, type ZoneDeLaPiece } from './interface';

export { ZONES_DE_LA_PIECE as ZONES, BANDE_DU_JOURNAL, IMAGE_DE_LA_PIECE, actionDansLaPiece, zoneDeLaPieceEn } from './interface';

export type { ZoneDeLaPiece } from './interface';

/** Ce que dit le journal. Une ligne de 53 lettres au plus. */
export const TEXTES_DE_LA_PIECE: Readonly<Record<ZoneDeLaPiece | 'entree', string>> = {
  entree: 'La pièce. Le temps s’y est arrêté.',
  fenetre: 'Des barreaux. Derrière, la cascade gronde.',
  lit: 'Le lit est froid. Une petite place, au milieu.',
  chat: 'Un vieux chat en peluche. Tu le prends.',
};

/** La fin, en pas fixes : l'éclat (deux secondes), puis le fondu au noir (une seconde et demie). */
export const FIN = { eclat: 100, fondu: 75 } as const;

export interface EtatDeLaPiece {
  /** La chose sous le curseur (clavier et manette). */
  curseur: number;
  /** Les pas fixes depuis que Peter a touché le chat, ou null. */
  fin: number | null;
}

export type EvenementDeLaPiece =
  /** Peter entre dans la pièce. */
  | 'entre'
  /** Le curseur passe à une autre chose. */
  | 'curseur'
  /** Peter regarde la fenêtre ou le lit. */
  | 'regarde'
  /** Peter touche le chat : l'éclat commence. */
  | 'chat'
  /** Le noir : le niveau est fini. */
  | 'fini';

/** Peter franchit la porte de la cour : la vue fixe de la pièce, le curseur sur la fenêtre. */
export function entrerDansLaPiece(etat: EtatDeLaVille): EvenementDeLaPiece[] {
  etat.mode = 'piece';
  etat.piece = { curseur: 0, fin: null };
  etat.mouvement = null;
  etat.enAttente = null;
  etat.curseur = null;
  etat.boule = null;
  ecrire(etat, TEXTES_DE_LA_PIECE.entree);
  return ['entre'];
}

/** Toucher une chose de la pièce. */
export function toucher(etat: EtatDeLaVille, zone: ZoneDeLaPiece): EvenementDeLaPiece[] {
  const p = etat.piece;
  if (!p || p.fin !== null) return [];
  p.curseur = ZONES.findIndex((z) => z.nom === zone);
  ecrire(etat, TEXTES_DE_LA_PIECE[zone]);
  if (zone !== 'chat') return ['regarde'];
  p.fin = 0;
  return ['chat'];
}

/**
 * Un pas fixe en mode « pièce ». Gauche et droite (la croix, les flèches, les pas de côté) déplacent le curseur ;
 * « agir » ou « se servir » touche la chose sous le curseur ; 1 à 3 (ou le doigt, la souris) touchent directement.
 * Après le chat : l'éclat, puis le fondu ; à la fin, le mode « fini ».
 */
export function dansLaPiece(etat: EtatDeLaVille, action: Action | null): EvenementDeLaPiece[] {
  const p = etat.piece;
  if (!p) {
    etat.mode = 'marche';
    return [];
  }
  if (p.fin !== null) {
    p.fin++;
    if (p.fin < FIN.eclat + FIN.fondu) return [];
    etat.mode = 'fini';
    return ['fini'];
  }
  if (!action) return [];
  const m = /^choix-(\d)$/.exec(action);
  if (m) {
    const zone = ZONES[Number(m[1]) - 1];
    return zone ? toucher(etat, zone.nom) : [];
  }
  switch (action) {
    case 'tourner-gauche':
    case 'pas-gauche':
      p.curseur = (p.curseur + ZONES.length - 1) % ZONES.length;
      return ['curseur'];
    case 'tourner-droite':
    case 'pas-droite':
      p.curseur = (p.curseur + 1) % ZONES.length;
      return ['curseur'];
    case 'agir':
    case 'servir':
      return toucher(etat, ZONES[p.curseur].nom);
    default:
      return [];
  }
}
