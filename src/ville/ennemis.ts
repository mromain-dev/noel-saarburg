/**
 * Les ennemis de la ville : trois corbeaux dans la rue haute, un chien au fond de la ruelle. Sans Phaser. Voir docs/ville.md.
 *
 * Tout se compte en pas fixes du temps du monde (`etat.temps`) : pendant un dialogue, la lettre relue ou la défaite, ils attendent.
 * Le hasard (le repos d'un corbeau entre deux plongeons) passe par la graine de l'état.
 * Ce module dit ce que font les ennemis ; les coups qu'ils portent, Peter les reçoit dans combat.ts.
 * Personne n'est blessé : les corbeaux s'envolent, le chien s'apaise.
 */

import { CASE_DU_CHIEN, type Point } from './carte';

// ---------- Les corbeaux ----------

export type EtatDuCorbeau =
  /** Perché au-dessus de la rue, il guette. */
  | 'perche'
  /** Il plonge sur Peter. */
  | 'plonge'
  /** Il remonte à son perchoir. */
  | 'remonte'
  /** Chassé pour de bon : il ne revient plus. */
  | 'parti';

export interface Corbeau {
  /** Son perchoir : la case au-dessus de laquelle il guette. */
  x: number;
  y: number;
  etat: EtatDuCorbeau;
  /** Les pas fixes depuis le début de l'état. */
  ecoule: number;
  /** Les pas fixes à attendre avant de pouvoir plonger de nouveau. */
  repos: number;
  /** Les boules de neige reçues. */
  touches: number;
  /** Où il plonge : la case de Peter au début du plongeon. */
  cible: Point | null;
}

/** Les perchoirs des trois corbeaux, dans la rue haute, sur le chemin du nid. */
export const PERCHOIRS: readonly Point[] = [
  { x: 12, y: 4 },
  { x: 13, y: 3 },
  { x: 13, y: 2 },
];

export const CORBEAU = {
  /** Il plonge quand Peter est à deux cases au plus (en marchant, sans diagonale). */
  portee: 2,
  /** Le plongeon dure une demi-seconde ; le coup de bec tombe à la fin. */
  plongee: 25,
  /** La remontée. */
  remontee: 40,
  /** Le repos entre deux plongeons : de 0,8 à 2,4 secondes, tiré au hasard. */
  reposMin: 40,
  reposEcart: 80,
  /** Un coup de bec : un point de vie. */
  bec: 1,
  /** Deux boules de neige, et il part pour de bon. */
  boules: 2,
  /** Sa hauteur, perché (en cases) : devant les façades plutôt que sur le ciel, où il se perdrait. */
  hauteur: 0.8,
} as const;

// ---------- Le chien ----------

export type EtatDuChien =
  /** Il dort, couché devant la cour. */
  | 'dort'
  /** Réveillé, il grogne. */
  | 'grogne'
  /** Il mord (la pose dure un instant). */
  | 'mord'
  /** Une boule de neige l'a fait reculer un instant. */
  | 'recule'
  /** La saucisse l'a calmé : il se couche, le passage est libre. */
  | 'calme';

export interface Chien {
  etat: EtatDuChien;
  ecoule: number;
  /** Les pas fixes avant la prochaine morsure, quand Peter est tout près. */
  avantMorsure: number;
}

export const CHIEN = {
  /** Il se réveille et grogne quand Peter est à deux cases au plus. */
  eveil: 2,
  /** Il mord à une case, pas à deux. */
  portee: 1,
  /** La première morsure, 0,6 seconde après que Peter s'est approché ; puis une toutes les 1,2 secondes. */
  premiere: 30,
  intervalle: 60,
  /** Une morsure : quatre points de vie. */
  morsure: 4,
  /** La pose de la morsure. */
  dureeDeLaMorsure: 12,
  /** Une boule de neige le fait reculer une seconde. */
  recul: 50,
} as const;

export interface Ennemis {
  corbeaux: Corbeau[];
  chien: Chien;
}

export function ennemisDeDepart(): Ennemis {
  return {
    corbeaux: PERCHOIRS.map((p) => ({ x: p.x, y: p.y, etat: 'perche', ecoule: 0, repos: 0, touches: 0, cible: null })),
    chien: { etat: 'dort', ecoule: 0, avantMorsure: CHIEN.premiere },
  };
}

/** La distance en cases, en marchant (sans diagonale). */
export function distance(a: Point, b: Point): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** Ce qui arrive pendant un pas : les événements, et les coups portés à Peter. */
export interface Suite {
  evenements: EvenementDesEnnemis[];
  /** Les points de vie que Peter perd. */
  coups: number;
}

export type EvenementDesEnnemis =
  /** Un corbeau plonge en croassant. */
  | 'croasse'
  /** Un coup de bec. */
  | 'bec'
  /** Le chien se réveille et grogne. */
  | 'grogne'
  /** Le chien mord. */
  | 'morsure'
  /** Un danger commence (un corbeau plonge, le chien grogne) : la musique de danger peut prendre le relais. */
  | 'danger'
  /** Plus aucun danger : la musique d'exploration revient. */
  | 'calme';

/** Un tirage du hasard, depuis la graine de l'état (qui avance). Entre 0 et 1. */
export function tirer(etat: { graine: number }): number {
  const g = generateurPas(etat.graine);
  etat.graine = g.graine;
  return g.valeur;
}

/** Un pas du générateur à graine (xorshift 32 bits, comme src/core/hasard.ts), sans fermeture : la graine reste dans l'état. */
function generateurPas(graine: number): { graine: number; valeur: number } {
  let s = graine >>> 0 || 1;
  s ^= s << 13;
  s ^= s >>> 17;
  s ^= s << 5;
  s >>>= 0;
  return { graine: s, valeur: s / 4294967296 };
}

/** Y a-t-il un danger en ce moment ? */
export function enDanger(e: Ennemis): boolean {
  return e.corbeaux.some((c) => c.etat === 'plonge' || c.etat === 'remonte') || e.chien.etat === 'grogne' || e.chien.etat === 'mord';
}

/** Où est un corbeau, en coordonnées de la carte (le milieu de sa case), et à quelle hauteur (en cases). */
export function positionDuCorbeau(c: Corbeau): { x: number; y: number; hauteur: number } {
  const perchoir = { x: c.x + 0.5, y: c.y + 0.5, hauteur: CORBEAU.hauteur };
  if (!c.cible || c.etat === 'perche' || c.etat === 'parti') return perchoir;
  // Il s'arrête juste devant le visage de Peter.
  const bout = { x: c.cible.x + 0.5 + (perchoir.x - c.cible.x - 0.5) * 0.3, y: c.cible.y + 0.5 + (perchoir.y - c.cible.y - 0.5) * 0.3, hauteur: 0.28 };
  const t = c.etat === 'plonge' ? c.ecoule / CORBEAU.plongee : 1 - c.ecoule / CORBEAU.remontee;
  const u = Math.max(0, Math.min(1, t));
  return { x: perchoir.x + (bout.x - perchoir.x) * u, y: perchoir.y + (bout.y - perchoir.y) * u, hauteur: perchoir.hauteur + (bout.hauteur - perchoir.hauteur) * u };
}

/** Un pas d'un corbeau. `peter` : la case de Peter. */
function avancerLeCorbeau(c: Corbeau, peter: Point, etat: { graine: number }, suite: Suite): void {
  c.ecoule++;
  switch (c.etat) {
    case 'parti':
      return;
    case 'perche':
      if (c.repos > 0) {
        c.repos--;
        return;
      }
      if (distance(c, peter) <= CORBEAU.portee) {
        c.etat = 'plonge';
        c.ecoule = 0;
        c.cible = { x: peter.x, y: peter.y };
        suite.evenements.push('croasse', 'danger');
      }
      return;
    case 'plonge':
      if (c.ecoule < CORBEAU.plongee) return;
      // Le coup de bec, si Peter n'a pas filé.
      if (c.cible && distance(c.cible, peter) <= 1) {
        suite.coups += CORBEAU.bec;
        suite.evenements.push('bec');
      }
      c.etat = 'remonte';
      c.ecoule = 0;
      return;
    case 'remonte':
      if (c.ecoule < CORBEAU.remontee) return;
      c.etat = 'perche';
      c.ecoule = 0;
      c.cible = null;
      c.repos = CORBEAU.reposMin + Math.floor(tirer(etat) * CORBEAU.reposEcart);
      return;
  }
}

/** Un pas du chien. Il ne quitte jamais sa case, au fond de la ruelle. */
function avancerLeChien(ch: Chien, peter: Point, suite: Suite): void {
  ch.ecoule++;
  const d = distance(CASE_DU_CHIEN, peter);
  switch (ch.etat) {
    case 'calme':
      return;
    case 'dort':
      if (d <= CHIEN.eveil) {
        ch.etat = 'grogne';
        ch.ecoule = 0;
        ch.avantMorsure = CHIEN.premiere;
        suite.evenements.push('grogne', 'danger');
      }
      return;
    case 'recule':
      if (ch.ecoule >= CHIEN.recul) {
        ch.etat = 'grogne';
        ch.ecoule = 0;
        ch.avantMorsure = CHIEN.premiere;
      }
      return;
    case 'mord':
      if (ch.ecoule >= CHIEN.dureeDeLaMorsure) {
        ch.etat = 'grogne';
        ch.ecoule = 0;
      }
      return;
    case 'grogne':
      if (d > CHIEN.eveil + 1) {
        ch.etat = 'dort';
        ch.ecoule = 0;
        return;
      }
      if (d > CHIEN.portee) {
        ch.avantMorsure = CHIEN.premiere;
        return;
      }
      ch.avantMorsure--;
      if (ch.avantMorsure > 0) return;
      ch.etat = 'mord';
      ch.ecoule = 0;
      ch.avantMorsure = CHIEN.intervalle - CHIEN.dureeDeLaMorsure;
      suite.coups += CHIEN.morsure;
      suite.evenements.push('morsure');
      return;
  }
}

/**
 * Un pas du temps du monde pour les ennemis. `peter` : la case de Peter. `etat` : la graine du hasard.
 * Rend ce qui s'est passé ; les coups sont à retirer de la vie de Peter (combat.ts).
 */
export function avancerLesEnnemis(e: Ennemis, peter: Point, etat: { graine: number }): Suite {
  const suite: Suite = { evenements: [], coups: 0 };
  const avant = enDanger(e);
  for (const c of e.corbeaux) avancerLeCorbeau(c, peter, etat, suite);
  avancerLeChien(e.chien, peter, suite);
  if (avant && !enDanger(e)) suite.evenements.push('calme');
  return suite;
}

/** Le nid est-il gardé ? Tant qu'un corbeau n'est pas parti. */
export function nidGarde(e: Ennemis): boolean {
  return e.corbeaux.some((c) => c.etat !== 'parti');
}

/** Après la défaite : le chien se rendort, les corbeaux qui restent regagnent leur perchoir. Ceux qui sont partis le restent. */
export function remettreLesEnnemis(e: Ennemis): void {
  for (const c of e.corbeaux) {
    if (c.etat === 'parti') continue;
    c.etat = 'perche';
    c.ecoule = 0;
    c.cible = null;
    c.repos = CORBEAU.reposMin;
  }
  if (e.chien.etat !== 'calme') e.chien = { etat: 'dort', ecoule: 0, avantMorsure: CHIEN.premiere };
}
