import { PAS } from '../config';
import { apresUnAppui, dessinEnCours, ecritureEnCours } from '../fin/lettre';
import {
  type Couche,
  DUREE_FONDU,
  type Fondu,
  type Locuteur,
  type LutinDePlan,
  MAX_LETTRES_LIGNE,
  MAX_LIGNES,
  PAS_PAR_LETTRE,
  type Plan,
  type Sequence,
  type SonDePlan,
} from './types';

/**
 * La logique d'une séquence, sans Phaser : avancement par pas fixes (1/50 s),
 * fondus de palette, glissements de couches, poses des lutins, texte lettre à lettre,
 * simple appui (plan suivant) et double appui rapide (saute la séquence entière, sauf si elle est `sansSaut` : la fin).
 */

/** 0,2 s de garde au début : un appui résiduel de l'écran précédent ne saute pas le plan 1. */
export const GARDE_DEBUT = 10;
/** Deux appuis espacés de 2 à 25 pas (0,04 à 0,5 s) sautent toute la séquence. */
export const ECART_DOUBLE_APPUI = 2;
export const FENETRE_DOUBLE_APPUI = 25;

export type EvenementDeSequence =
  | { type: 'plan'; nom: string }
  | { type: 'son'; son: SonDePlan['son']; frequence?: number; volume?: number }
  | { type: 'fini' };

export interface EtatDeSequence {
  sequence: Sequence;
  rang: number;
  pas: number;
  total: number;
  dernierAppui: number;
  prochainCrayon: number;
  commence: boolean;
  fini: boolean;
}

export function etatDeSequence(sequence: Sequence): EtatDeSequence {
  return {
    sequence,
    rang: 0,
    pas: 0,
    total: 0,
    dernierAppui: -1000,
    prochainCrayon: 0,
    commence: false,
    fini: false,
  };
}

export function planEnCours(etat: EtatDeSequence): Plan {
  const idx = Math.max(0, Math.min(etat.rang, etat.sequence.plans.length - 1));
  return etat.sequence.plans[idx];
}

function passerAuSuivant(etat: EtatDeSequence, events: EvenementDeSequence[]): void {
  etat.rang++;
  etat.pas = 0;
  etat.prochainCrayon = 0;
  if (etat.rang >= etat.sequence.plans.length) {
    etat.fini = true;
    events.push({ type: 'fini' });
  } else {
    events.push({ type: 'plan', nom: etat.sequence.plans[etat.rang].nom });
  }
}

/**
 * Fait avancer la séquence d'un pas fixe (1/50 s).
 * `appui` vaut vrai sur le front montant d'une touche, d'un bouton de manette ou d'un toucher.
 */
export function avancer(etat: EtatDeSequence, appui: boolean): EvenementDeSequence[] {
  const events: EvenementDeSequence[] = [];
  if (etat.fini) return events;
  if (etat.sequence.plans.length === 0) {
    etat.fini = true;
    events.push({ type: 'fini' });
    return events;
  }
  if (!etat.commence) {
    etat.commence = true;
    events.push({ type: 'plan', nom: etat.sequence.plans[0].nom });
  }

  const plan = planEnCours(etat);
  const ecart = etat.total - etat.dernierAppui;
  // Une séquence qui ne se saute pas (la fin) : un appui trop près du précédent ne compte pas, le temps continue.
  const ignore = etat.sequence.sansSaut === true && etat.dernierAppui >= 0 && ecart <= FENETRE_DOUBLE_APPUI;
  if (appui && !ignore && etat.total >= GARDE_DEBUT) {
    if (etat.dernierAppui >= 0 && ecart >= ECART_DOUBLE_APPUI && ecart <= FENETRE_DOUBLE_APPUI) {
      etat.fini = true;
      etat.total++;
      events.push({ type: 'fini' });
      return events;
    }
    etat.dernierAppui = etat.total;
    etat.total++;
    if (plan.secondeLettre) {
      const cible = Math.round(apresUnAppui(etat.pas * PAS) / PAS);
      if (cible >= plan.duree || cible <= etat.pas) passerAuSuivant(etat, events);
      else etat.pas = cible;
    } else {
      passerAuSuivant(etat, events);
    }
    return events;
  }

  etat.pas++;
  etat.total++;

  if (plan.sons) {
    for (let i = 0; i < plan.sons.length; i++) {
      const s = plan.sons[i];
      if (s.pas === etat.pas) {
        events.push({ type: 'son', son: s.son, frequence: s.frequence, volume: s.volume });
      }
    }
  }

  if (plan.secondeLettre) {
    const t = etat.pas * PAS;
    if ((ecritureEnCours(t) || dessinEnCours(t)) && t >= etat.prochainCrayon) {
      events.push({ type: 'son', son: 'crayon' });
      etat.prochainCrayon = t + (dessinEnCours(t) ? 0.13 : 0.19);
    }
  }

  if (etat.pas >= plan.duree) passerAuSuivant(etat, events);
  return events;
}

/** Force du fondu de palette du plan : 0 = image pleine, 1 = tout noir ou tout blanc. */
export function fonduDuPlan(plan: Plan, pas: number): { type: Fondu; force: number } {
  const dEntree = plan.dureeEntree ?? DUREE_FONDU;
  const dSortie = plan.dureeSortie ?? DUREE_FONDU;
  if (plan.entree !== 'coupe' && dEntree > 0 && pas < dEntree) {
    return { type: plan.entree, force: Math.max(0, Math.min(1, 1 - pas / dEntree)) };
  }
  if (plan.sortie !== 'coupe' && Number.isFinite(plan.duree) && dSortie > 0 && pas >= plan.duree - dSortie) {
    return { type: plan.sortie, force: Math.max(0, Math.min(1, (pas - (plan.duree - dSortie)) / dSortie)) };
  }
  return { type: 'coupe', force: 0 };
}

/** Position arrondie d'une couche à ce pas du plan. */
export function decalageCouche(couche: Couche, pas: number, duree: number, sortie?: { x: number; y: number }): { x: number; y: number } {
  let x = couche.x;
  let y = couche.y;
  if (couche.glisse && Number.isFinite(duree) && duree > 1) {
    const u = Math.max(0, Math.min(1, pas / (duree - 1)));
    x = Math.round(couche.x + couche.glisse.dx * u);
    y = Math.round(couche.y + couche.glisse.dy * u);
  }
  if (sortie) {
    sortie.x = x;
    sortie.y = y;
    return sortie;
  }
  return { x, y };
}

/** Dernière pose active d'un lutin au pas donné. */
export function poseDuLutin(
  lutin: LutinDePlan,
  pas: number,
  sortie?: { pose: string; x: number; y: number },
): { pose: string; x: number; y: number } | null {
  let choisie: string | null = null;
  let x = lutin.x;
  let y = lutin.y;
  for (let i = 0; i < lutin.moments.length; i++) {
    const m = lutin.moments[i];
    if (m.pas <= pas) {
      choisie = m.pose;
      if (m.x !== undefined) x = m.x;
      if (m.y !== undefined) y = m.y;
    }
  }
  if (choisie === null) return null;
  if (sortie) {
    sortie.pose = choisie;
    sortie.x = x;
    sortie.y = y;
    return sortie;
  }
  return { pose: choisie, x, y };
}

/** Normalise et met en capitales pour la police 5 × 7 (apostrophe droite ASCII). */
export function normaliserTexte(texte: string): string {
  return texte.replace(/[’‘]/g, "'").toUpperCase().trim();
}

/**
 * Découpe une réplique en lignes d'au plus `max` caractères (et `MAX_LIGNES` au plus).
 * Sans couper au milieu d'un mot tant que possible.
 */
export function decouperLignes(texte: string, max = MAX_LETTRES_LIGNE): string[] {
  const propre = normaliserTexte(texte);
  if (propre.length === 0) return [];
  const mots = propre.split(/\s+/);
  const lignes: string[] = [];
  let courante = '';
  for (let i = 0; i < mots.length; i++) {
    const mot = mots[i];
    const essai = courante ? `${courante} ${mot}` : mot;
    if (essai.length <= max || !courante) {
      courante = essai;
    } else {
      lignes.push(courante);
      courante = mot;
    }
  }
  if (courante) lignes.push(courante);
  return lignes.slice(0, MAX_LIGNES);
}

/** La dernière ligne commencée avant `pas`, avec le nombre de caractères déjà révélés. */
export function ligneActive(plan: Plan, pas: number): { texte: string; lettres: number; qui: Locuteur } | null {
  if (!plan.lignes || plan.lignes.length === 0) return null;
  let active = null;
  for (let i = 0; i < plan.lignes.length; i++) {
    const l = plan.lignes[i];
    if (l.pas <= pas) active = l;
  }
  if (!active) return null;
  const texte = normaliserTexte(active.texte);
  const lettres = Math.min(texte.length, Math.max(0, Math.floor((pas - active.pas) / PAS_PAR_LETTRE)));
  return { texte, lettres, qui: active.qui ?? 'chat' };
}
