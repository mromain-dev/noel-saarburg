/**
 * Le combat dans la ville, sans Phaser : lancer une boule de neige, toucher un corbeau ou le chien, perdre de la vie,
 * donner la saucisse, la défaite (l'écran « Guru Meditation ») et la reprise sur la place. Voir docs/ville.md.
 * Personne n'est blessé : deux boules de neige font partir un corbeau pour de bon, une boule fait reculer le chien un instant,
 * la saucisse le calme.
 */

import { possede, retirer } from '../jeu/inventaire';
import { CASE_DU_CHIEN, type Direction, PAS_DE, caseEn, habitantEn } from './carte';
import { CORBEAU, type Corbeau, type EvenementDesEnnemis, avancerLesEnnemis, nidGarde, positionDuCorbeau, remettreLesEnnemis } from './ennemis';
import { type EtatDeLaVille, VIE_MAX, ecrire } from './etat';
import { REGLES } from './objets';

/** Une boule de neige lancée : en vol, puis l'éclat de neige un instant. */
export interface Boule {
  /** Sa place, en coordonnées de la carte. */
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** Les cases parcourues. */
  parcouru: number;
  /** Les pas fixes qui restent à l'éclat ; 0 : elle vole. */
  eclat: number;
}

export const BOULE = {
  /** Un quart de case par pas fixe : trois cases en 0,24 seconde. */
  vitesse: 0.25,
  /** Elle vole en ligne droite, trois cases au plus. */
  portee: 3,
  /** L'éclat de neige reste 0,2 seconde. */
  eclat: 10,
} as const;

/** L'éclair rouge du coup reçu : 0,2 seconde. */
export const ECLAIR = 10;

/** La défaite : l'écran reste au moins une seconde ; un appui ensuite, ou cinq secondes, et Peter reprend sur la place. */
export const DEFAITE = { attente: 50, max: 250 } as const;

/** Où Peter reprend après la défaite : sur la place, face au sud, près de la marchande. */
export const REPRISE: Readonly<{ x: number; y: number; direction: Direction }> = { x: 8, y: 4, direction: 'sud' };

export type EvenementDuCombat =
  | EvenementDesEnnemis
  /** Peter lance une boule de neige. */
  | 'lance'
  /** Elle s'écrase. */
  | 'ecrase'
  /** Elle touche un corbeau, qui croasse de colère. */
  | 'touche'
  /** Un corbeau s'envole pour de bon. */
  | 'ailes'
  /** Elle fait reculer le chien. */
  | 'recule'
  /** Peter perd de la vie : l'éclair rouge, la manette vibre. */
  | 'coup'
  /** Peter n'a plus de vie : l'écran « Guru Meditation ». */
  | 'defaite'
  /** Il reprend sur la place, vie pleine. */
  | 'reprise'
  /** Le chien mange la saucisse et se couche. */
  | 'chien-calme';

export const TEXTES_DU_COMBAT = {
  toucheCorbeau: 'Touché ! Le corbeau croasse de colère.',
  corbeauParti: 'Le corbeau s’envole pour de bon.',
  dernierCorbeau: 'Le dernier corbeau s’envole. Le nid est libre.',
  recule: 'La boule fait reculer le chien. Un instant.',
  bec: 'Un coup de bec !',
  morsure: 'Le chien te mord !',
  chienGronde: 'Le chien gronde. Il garde la cour.',
  chienCalme: 'Le chien engloutit la saucisse et se couche.',
  chienDort: 'Le chien dort, repu. Il te laisse passer.',
  dejaLancee: 'Attends que la boule retombe.',
  reprise: 'Tu reprends tes esprits sur la place.',
} as const;

/** Peter perd des points de vie (jamais sous zéro). À zéro : la défaite. */
export function recevoir(etat: EtatDeLaVille, coups: number): EvenementDuCombat[] {
  if (coups <= 0) return [];
  etat.vie = Math.max(0, Math.min(VIE_MAX, etat.vie - coups));
  etat.eclair = ECLAIR;
  if (etat.vie > 0) return ['coup'];
  etat.mode = 'defaite';
  etat.defaite = 0;
  etat.boule = null;
  etat.curseur = null;
  return ['coup', 'defaite'];
}

/** « Se servir » d'une boule de neige : elle part droit devant, depuis le milieu de la case de Peter. */
export function lancer(etat: EtatDeLaVille): EvenementDuCombat[] {
  if (etat.boule) {
    ecrire(etat, TEXTES_DU_COMBAT.dejaLancee);
    return [];
  }
  if (!retirer(etat.inventaire, 'boule-de-neige', REGLES)) return [];
  const p = PAS_DE[etat.direction];
  etat.boule = { x: etat.x + 0.5, y: etat.y + 0.5, dx: p.dx, dy: p.dy, parcouru: 0, eclat: 0 };
  return ['lance'];
}

/** Une boule de neige s'arrête sur ce qui n'est pas de la rue (une façade, une porte, un tas de neige) ou sur un habitant. */
function arreteLaBoule(x: number, y: number): boolean {
  const t = caseEn(x, y);
  return !(t === 'rue' || t === 'eau' || t === 'piece') || habitantEn(x, y) !== null;
}

function toucherLeCorbeau(etat: EtatDeLaVille, c: Corbeau): EvenementDuCombat[] {
  c.touches++;
  if (c.touches >= CORBEAU.boules) {
    c.etat = 'parti';
    c.cible = null;
    const tous = etat.ennemis.corbeaux.every((k) => k.etat === 'parti');
    ecrire(etat, tous ? TEXTES_DU_COMBAT.dernierCorbeau : TEXTES_DU_COMBAT.corbeauParti);
    return ['ailes'];
  }
  ecrire(etat, TEXTES_DU_COMBAT.toucheCorbeau);
  // Touché en plein plongeon, il remonte d'où il est ; perché, il se tient coi un moment.
  if (c.etat === 'plonge') {
    const t = Math.min(1, c.ecoule / CORBEAU.plongee);
    c.etat = 'remonte';
    c.ecoule = Math.round((1 - t) * CORBEAU.remontee);
  } else c.repos = Math.max(c.repos, CORBEAU.reposMin + CORBEAU.reposEcart);
  return ['touche'];
}

/** Un pas de la boule de neige lancée. */
function avancerLaBoule(etat: EtatDeLaVille): EvenementDuCombat[] {
  const b = etat.boule;
  if (!b) return [];
  if (b.eclat > 0) {
    b.eclat--;
    if (b.eclat === 0) etat.boule = null;
    return [];
  }
  b.x += b.dx * BOULE.vitesse;
  b.y += b.dy * BOULE.vitesse;
  b.parcouru += BOULE.vitesse;
  const cx = Math.floor(b.x);
  const cy = Math.floor(b.y);
  const ecraser = (ev: EvenementDuCombat[]): EvenementDuCombat[] => {
    b.eclat = BOULE.eclat;
    return [...ev, 'ecrase'];
  };
  // Un corbeau sur sa route : au perchoir, ou en train de plonger.
  for (const c of etat.ennemis.corbeaux) {
    if (c.etat === 'parti') continue;
    const p = positionDuCorbeau(c);
    if (Math.floor(p.x) === cx && Math.floor(p.y) === cy) return ecraser(toucherLeCorbeau(etat, c));
  }
  // Le chien, s'il n'est pas calmé.
  const ch = etat.ennemis.chien;
  if (cx === CASE_DU_CHIEN.x && cy === CASE_DU_CHIEN.y && ch.etat !== 'calme') {
    ch.etat = 'recule';
    ch.ecoule = 0;
    ecrire(etat, TEXTES_DU_COMBAT.recule);
    return ecraser(['recule']);
  }
  if (arreteLaBoule(cx, cy) || b.parcouru >= BOULE.portee) {
    // Contre un mur, elle s'écrase juste devant.
    if (arreteLaBoule(cx, cy)) {
      b.x -= b.dx * BOULE.vitesse;
      b.y -= b.dy * BOULE.vitesse;
    }
    return ecraser([]);
  }
  return [];
}

/** Donner la saucisse au chien : il se couche, le passage est libre. Sans saucisse, il gronde. */
export function donnerLaSaucisse(etat: EtatDeLaVille): EvenementDuCombat[] {
  const ch = etat.ennemis.chien;
  if (ch.etat === 'calme') {
    ecrire(etat, TEXTES_DU_COMBAT.chienDort);
    return [];
  }
  if (!possede(etat.inventaire, 'saucisse')) {
    ecrire(etat, TEXTES_DU_COMBAT.chienGronde);
    return [];
  }
  retirer(etat.inventaire, 'saucisse', REGLES);
  ch.etat = 'calme';
  ch.ecoule = 0;
  etat.drapeaux.chienCalme = true;
  ecrire(etat, TEXTES_DU_COMBAT.chienCalme);
  return ['chien-calme', 'calme'];
}

/** Un pas du combat, en mode « marche », après l'action de Peter : la boule, les ennemis, les coups reçus. */
export function avancerLeCombat(etat: EtatDeLaVille): EvenementDuCombat[] {
  if (etat.eclair > 0) etat.eclair--;
  const ev: EvenementDuCombat[] = [...avancerLaBoule(etat)];
  const suite = avancerLesEnnemis(etat.ennemis, { x: etat.x, y: etat.y }, etat);
  ev.push(...suite.evenements);
  if (suite.evenements.includes('bec')) ecrire(etat, TEXTES_DU_COMBAT.bec);
  if (suite.evenements.includes('morsure')) ecrire(etat, TEXTES_DU_COMBAT.morsure);
  ev.push(...recevoir(etat, suite.coups));
  etat.drapeaux.nidGarde = nidGarde(etat.ennemis);
  return ev;
}

/** Un pas fixe de l'écran de défaite : au bout d'une seconde, un appui fait reprendre ; au bout de cinq, la reprise vient seule. */
export function avancerLaDefaite(etat: EtatDeLaVille, appui: boolean): EvenementDuCombat[] {
  etat.defaite++;
  if ((appui && etat.defaite >= DEFAITE.attente) || etat.defaite >= DEFAITE.max) return reprendre(etat);
  return [];
}

/** La reprise sur la place : vie pleine, inventaire gardé ; le chien se rendort, les corbeaux restants regagnent leur perchoir. */
export function reprendre(etat: EtatDeLaVille): EvenementDuCombat[] {
  etat.x = REPRISE.x;
  etat.y = REPRISE.y;
  etat.direction = REPRISE.direction;
  etat.vie = VIE_MAX;
  etat.mode = 'marche';
  etat.defaite = 0;
  etat.eclair = 0;
  etat.boule = null;
  etat.mouvement = null;
  etat.enAttente = null;
  etat.curseur = null;
  remettreLesEnnemis(etat.ennemis);
  ecrire(etat, TEXTES_DU_COMBAT.reprise);
  return ['reprise', 'calme'];
}
