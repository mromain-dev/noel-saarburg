/**
 * Ce que fait Peter quand il ne marche pas : agir sur la case devant lui, se servir de l'objet en main,
 * choisir un objet. Sans Phaser. Appelé par `avancer` (deplacement.ts), qui rend les événements à l'écran.
 *
 * « Agir » dépend de la case devant Peter : un tas de neige donne une boule, le nid se fouille,
 * la porte de la cour s'ouvre avec la clé. Devant rien, avec la lettre en main, Peter la relit.
 */

import type { Action } from '../input/actions';
import { CASES_D_INVENTAIRE, ajouter, objetEnMain, possede, prendreEnMain } from '../jeu/inventaire';
import { type Effet, depart, repondre, reponsesVisibles } from '../jeu/dialogue';
import { CASE_DU_CHIEN, PAS_DE, caseEn, habitantEn } from './carte';
import { type EvenementDuCombat, donnerLaSaucisse, lancer } from './combat';
import { nidGarde } from './ennemis';
import { type DialogueEnCours, type EtatDeLaVille, ecrire } from './etat';
import { DIALOGUES, type Habitant, NOMS, mondeDeLaVille } from './habitants';
import { BOULES_MAX, FICHES, type ObjetDeLaVille, REGLES } from './objets';

export type Evenement =
  | EvenementDuCombat
  /** Un objet rejoint l'inventaire. */
  | 'prendre'
  /** Rien ne se fait : poches pleines, porte fermée, nid gardé. */
  | 'refus'
  /** La clé tourne dans la serrure. */
  | 'cle'
  /** La porte de la cour s'ouvre. */
  | 'porte'
  /** La lettre s'ouvre ou se referme. */
  | 'papier'
  /** Un objet passe en main, ou le curseur des objets bouge. */
  | 'en-main'
  /** Un dialogue s'ouvre. */
  | 'parle'
  /** Le curseur des réponses bouge, ou Peter répond. */
  | 'choisit'
  /** Un habitant rend la vie à Peter (le chocolat chaud). */
  | 'vie';

/** Ce que dit le journal. Chaque ligne tient en 53 lettres. */
export const TEXTES = {
  boule: (n: number) => `Tu fais une boule de neige. (${n}/${BOULES_MAX})`,
  poches: 'Tes poches sont pleines : six boules, pas plus.',
  pleines: 'Plus de place dans tes poches.',
  nidGarde: 'Un corbeau garde le nid. Il te fixe, bec ouvert.',
  nidVide: 'Le nid est vide. Des brindilles, des plumes.',
  piece: 'Dans le nid, entre les brindilles : une pièce !',
  porteOuverte: 'La porte de la cour est ouverte.',
  porteFermee: 'La porte est fermée à clé.',
  /** La marchande a parlé du fondeur : la porte le rappelle. */
  porteFermeeFondeur: 'Fermée à clé. Le fondeur les a toutes.',
  porteOuvre: 'La clé tourne dans la serrure. La porte s’ouvre.',
  condamnee: 'Des planches clouées. Cette porte ne s’ouvre plus.',
  donne: (habitant: Habitant, objet: ObjetDeLaVille) => `${majuscule(NOMS[habitant])} te donne ${FICHES[objet].nom}.`,
  prend: (objet: ObjetDeLaVille) => `Tu donnes ${FICHES[objet].nom.replace(/^une? /, 'la ')}.`,
  vie: 'Ça réchauffe. Ta vie est pleine.',
} as const;

function majuscule(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** La réplique s'écrit lettre à lettre : une lettre par pas fixe (50 par seconde). */
export const LETTRES_PAR_PAS = 1;

/** Combien de lettres de la réplique sont écrites. */
export function lettresEcrites(d: Pick<DialogueEnCours, 'ecoule'>, replique: string): number {
  return Math.min(replique.length, d.ecoule * LETTRES_PAR_PAS);
}

/** La case juste devant Peter. */
export function caseDevant(etat: Pick<EtatDeLaVille, 'x' | 'y' | 'direction'>): { x: number; y: number } {
  const p = PAS_DE[etat.direction];
  return { x: etat.x + p.dx, y: etat.y + p.dy };
}

/** Le numéro de case (0 à 7) d'une action « choix-n », ou null. */
function numeroDuChoix(action: Action): number | null {
  const m = /^choix-(\d)$/.exec(action);
  return m ? Number(m[1]) - 1 : null;
}

/** Prend en main l'objet de la case `numero`, et le dit. Une case vide ne fait rien. */
function enMain(etat: EtatDeLaVille, numero: number): Evenement[] {
  if (!prendreEnMain(etat.inventaire, numero)) return [];
  ecrire(etat, FICHES[objetEnMain(etat.inventaire) as ObjetDeLaVille].description);
  return ['en-main'];
}

/** La lettre, en plein écran. */
export function relire(etat: EtatDeLaVille): Evenement[] {
  etat.mode = 'lettre';
  etat.curseur = null;
  // Un pas demandé avant n'attend pas la fin de la lecture : Peter ne repart pas seul.
  etat.enAttente = null;
  return ['papier'];
}

function prendreDeLaNeige(etat: EtatDeLaVille): Evenement[] {
  const r = ajouter(etat.inventaire, 'boule-de-neige', REGLES);
  if (r === 'ajoute') {
    ecrire(etat, TEXTES.boule(possede(etat.inventaire, 'boule-de-neige')));
    return ['prendre'];
  }
  ecrire(etat, r === 'pile-pleine' ? TEXTES.poches : TEXTES.pleines);
  return ['refus'];
}

function fouillerLeNid(etat: EtatDeLaVille): Evenement[] {
  if (nidGarde(etat.ennemis)) {
    ecrire(etat, TEXTES.nidGarde);
    return ['refus'];
  }
  if (etat.drapeaux.nidFouille) {
    ecrire(etat, TEXTES.nidVide);
    return [];
  }
  if (ajouter(etat.inventaire, 'piece', REGLES) !== 'ajoute') {
    ecrire(etat, TEXTES.pleines);
    return ['refus'];
  }
  etat.drapeaux.nidFouille = true;
  ecrire(etat, TEXTES.piece);
  return ['prendre'];
}

/** La porte de la cour : fermée sans la clé ; avec, elle s'ouvre et le reste (la clé reste dans la poche). */
function ouvrirLaPorte(etat: EtatDeLaVille): Evenement[] {
  if (etat.drapeaux.porteDeLaCourOuverte) {
    ecrire(etat, TEXTES.porteOuverte);
    return [];
  }
  if (!possede(etat.inventaire, 'cle')) {
    ecrire(etat, etat.drapeaux.maisonSituee ? TEXTES.porteFermeeFondeur : TEXTES.porteFermee);
    return ['refus'];
  }
  etat.drapeaux.porteDeLaCourOuverte = true;
  ecrire(etat, TEXTES.porteOuvre);
  return ['cle', 'porte'];
}

/** Ouvre le dialogue d'un habitant : Peter ne bouge plus, le temps du monde s'arrête. */
export function parler(etat: EtatDeLaVille, habitant: Habitant): Evenement[] {
  etat.mode = 'dialogue';
  etat.curseur = null;
  // Un pas demandé avant n'attend pas la fin du dialogue : Peter ne repart pas seul.
  etat.enAttente = null;
  etat.dialogue = { habitant, noeud: depart(DIALOGUES[habitant], mondeDeLaVille(etat)), ecoule: 0, choix: 0 };
  return ['parle'];
}

/** « Agir » : selon la case devant Peter. */
function agirDevant(etat: EtatDeLaVille): Evenement[] {
  const { x, y } = caseDevant(etat);
  const habitant = habitantEn(x, y);
  if (habitant) return parler(etat, habitant);
  if (x === CASE_DU_CHIEN.x && y === CASE_DU_CHIEN.y) return donnerLaSaucisse(etat);
  switch (caseEn(x, y)) {
    case 'tas-de-neige':
      return prendreDeLaNeige(etat);
    case 'nid':
      return fouillerLeNid(etat);
    case 'porte':
      return ouvrirLaPorte(etat);
    case 'porte-condamnee':
      ecrire(etat, TEXTES.condamnee);
      return ['refus'];
    default:
      return objetEnMain(etat.inventaire) === 'lettre' ? relire(etat) : [];
  }
}

/**
 * « Se servir » de l'objet en main : relire la lettre, ouvrir la porte avec la clé, lancer une boule de neige,
 * donner la saucisse au chien ; sinon, le journal le décrit.
 */
function servir(etat: EtatDeLaVille): Evenement[] {
  const objet = objetEnMain(etat.inventaire) as ObjetDeLaVille | null;
  if (!objet) return [];
  if (objet === 'lettre') return relire(etat);
  const devant = caseDevant(etat);
  if (objet === 'cle' && caseEn(devant.x, devant.y) === 'porte') return ouvrirLaPorte(etat);
  if (objet === 'boule-de-neige') return lancer(etat);
  if (objet === 'saucisse' && devant.x === CASE_DU_CHIEN.x && devant.y === CASE_DU_CHIEN.y) return donnerLaSaucisse(etat);
  ecrire(etat, FICHES[objet].description);
  return [];
}

/** Le curseur des objets, à la manette : la croix le déplace, le bouton du bas prend l'objet, reculer le referme. */
function auCurseur(etat: EtatDeLaVille, action: Action, curseur: number): Evenement[] {
  const n = numeroDuChoix(action);
  if (n !== null) {
    etat.curseur = null;
    return enMain(etat, n);
  }
  switch (action) {
    case 'tourner-gauche':
    case 'pas-gauche':
      etat.curseur = (curseur + CASES_D_INVENTAIRE - 1) % CASES_D_INVENTAIRE;
      return ['en-main'];
    case 'tourner-droite':
    case 'pas-droite':
      etat.curseur = (curseur + 1) % CASES_D_INVENTAIRE;
      return ['en-main'];
    case 'agir':
    case 'choisir':
      etat.curseur = null;
      return enMain(etat, curseur);
    case 'reculer':
      etat.curseur = null;
      return [];
    case 'servir':
      etat.curseur = null;
      return servir(etat);
    default:
      return [];
  }
}

/** Une action qui n'est pas un déplacement (ou n'importe quelle action quand le curseur des objets est ouvert). */
export function agir(etat: EtatDeLaVille, action: Action): Evenement[] {
  if (etat.curseur !== null) return auCurseur(etat, action, etat.curseur);
  const n = numeroDuChoix(action);
  if (n !== null) return enMain(etat, n);
  switch (action) {
    case 'agir':
      return agirDevant(etat);
    case 'servir':
      return servir(etat);
    case 'choisir':
      etat.curseur = etat.inventaire.enMain ?? 0;
      return ['en-main'];
    default:
      return [];
  }
}

/**
 * Un pas fixe en mode « dialogue ». La réplique s'écrit ; « agir » (ou un choix) la finit d'un coup.
 * Une fois écrite : haut et bas (avancer, reculer, la croix) déplacent le curseur des réponses, « agir » répond,
 * 1 à 4 répondent directement. Une réponse sans suite ferme le dialogue.
 */
export function dansLeDialogue(etat: EtatDeLaVille, action: Action | null): Evenement[] {
  const d = etat.dialogue;
  if (!d) {
    etat.mode = 'marche';
    return [];
  }
  d.ecoule++;
  const dialogue = DIALOGUES[d.habitant];
  const replique = dialogue.noeuds[d.noeud].replique;
  if (!action) return [];
  const n = numeroDuChoix(action);
  if (lettresEcrites(d, replique) < replique.length) {
    if (action === 'agir' || n !== null) d.ecoule = Math.ceil(replique.length / LETTRES_PAR_PAS);
    return [];
  }
  const effets: Effet[] = [];
  const monde = mondeDeLaVille(etat, effets);
  const nombre = reponsesVisibles(dialogue, d.noeud, monde).length;
  let index: number;
  switch (action) {
    case 'avancer':
    case 'tourner-gauche':
    case 'pas-gauche':
      d.choix = (d.choix + nombre - 1) % nombre;
      return ['choisit'];
    case 'reculer':
    case 'tourner-droite':
    case 'pas-droite':
      d.choix = (d.choix + 1) % nombre;
      return ['choisit'];
    case 'agir':
      index = d.choix;
      break;
    default:
      if (n === null || n >= nombre) return [];
      index = n;
  }
  const vers = repondre(dialogue, d.noeud, index, monde);
  if (vers === undefined) return [];
  const ev: Evenement[] = ['choisit'];
  for (const e of effets) {
    if (e.type === 'donner') {
      ecrire(etat, TEXTES.donne(d.habitant, e.objet as ObjetDeLaVille));
      ev.push('prendre');
    } else if (e.type === 'prendre') ecrire(etat, TEXTES.prend(e.objet as ObjetDeLaVille));
    else if (e.type === 'vie') {
      ecrire(etat, TEXTES.vie);
      ev.push('vie');
    }
  }
  if (vers === null) {
    etat.mode = 'marche';
    etat.dialogue = null;
  } else {
    d.noeud = vers;
    d.ecoule = 0;
    d.choix = 0;
  }
  return ev;
}
