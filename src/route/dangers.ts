/**
 * Les dangers qui bougent (docs/route.md, « Les cinq étapes ») : le chasse-neige de l'étape 3, le passage à niveau
 * et son train de l'étape 5. Les troncs, les congères et les plaques de verglas ont leur place dans le tracé
 * (`trace.ts`) ; le tunnel, ses lampes et l'éblouissement de la sortie sont dans le rendu.
 *
 * Deux promesses, tenues ici et vérifiées par les tests :
 * - le chasse-neige ne bloque jamais la route plus de quelques secondes : suivi de près trois secondes, il se range ;
 * - les barrières ne tombent jamais sur la voiture : tant qu'elle est entre elles (ou dessous), elles attendent.
 */

import { PAS_PAR_SECONDE } from '../config';
import { melange } from '../core/hasard';
import type { EtatDeLaRoute, PhaseDuPassage, Vehicule } from './etat';
import type { PassagePose, Trace } from './trace';

const DT = 1 / PAS_PAR_SECONDE;

/** Le chasse-neige : lent, large, dans notre voie ; suivi de près, il finit par se ranger sur le bas-côté. */
export const CHASSE_NEIGE = {
  /** En m/s (32 km/h). */
  vitesse: 9,
  /** Sa place, en demi-largeurs de route. */
  x: 0.45,
  /** Sa largeur, en demi-largeurs de route (2,5 m), et sa longueur en mètres. */
  largeur: 0.62,
  longueur: 8,
  /** Rangé : sa place sur le bas-côté, et sa vitesse. */
  rangeX: 1.18,
  rangeVitesse: 7,
  /** Il se range quand on le suit de près depuis tant de pas. */
  patience: 3 * PAS_PAR_SECONDE,
  /** « De près » : à moins de tant de mètres derrière lui. */
  pres: 30,
  /** Il glisse vers le bas-côté à tant de demi-largeurs par seconde. */
  glisse: 0.7,
} as const;

/** Un pas du chasse-neige : `suiviDePres`, quelqu'un est juste derrière lui (Peter ou une voiture). */
export function conduireLeChasseNeige(v: Vehicule, suiviDePres: boolean): void {
  if (!v.range) {
    v.suivi = suiviDePres ? v.suivi + 1 : Math.max(0, v.suivi - 1);
    if (v.suivi >= CHASSE_NEIGE.patience) v.range = true;
  }
  if (v.range) {
    v.x = Math.min(CHASSE_NEIGE.rangeX, v.x + CHASSE_NEIGE.glisse * DT);
    v.croisiere = CHASSE_NEIGE.rangeVitesse;
  }
}

/** Le passage à niveau : ses distances en mètres, ses durées en pas. */
export const PASSAGE = {
  /** Les rails, à tant de mètres du début du passage. */
  rails: 30,
  /** Les barrières, à tant de mètres avant et après les rails. */
  barriere: 7,
  /** Les feux clignotent tant de pas avant que les barrières tombent. */
  alerte: 3 * PAS_PAR_SECONDE,
  /** La barrière met tant de pas à descendre (et autant à remonter). */
  baisse: PAS_PAR_SECONDE,
  /** Fermé, le train arrive au bout de tant de pas. */
  avantLeTrain: 1.5 * PAS_PAR_SECONDE,
  /** Le train passé, les barrières remontent au bout de tant de pas. */
  rouvre: PAS_PAR_SECONDE,
  /** L'alerte part quand Peter est à cette distance des rails, tirée par la graine (en mètres). */
  declenche: [140, 260] as const,
  /** Une voiture qui attend s'arrête, son nez à tant de mètres avant la barrière. */
  arret: 2.5,
} as const;

/** La longueur d'une voiture, celle de Peter comprise, en mètres : Peter occupe [z, z + LONGUEUR_VOITURE] (z : son arrière). */
export const LONGUEUR_VOITURE = 4.2;

/** Le train : une locomotive et trois wagons, de gauche à droite ou de droite à gauche. */
export const TRAIN = {
  /** En m/s (115 km/h). */
  vitesse: 32,
  /** En mètres : ceux de l'image de Gemini (src/route/images.ts, `HAUTEUR_DU_TRAIN`), un petit train de campagne. */
  locomotive: 9.7,
  wagon: 9.35,
  wagons: 4,
  /** Il part de si loin du milieu de la route, et va aussi loin de l'autre côté. */
  depart: 40,
} as const;

/** La longueur du train, en mètres. */
export const LONGUEUR_DU_TRAIN = TRAIN.locomotive + TRAIN.wagon * TRAIN.wagons;
/** Le temps du train, en pas : de son départ à la sortie de sa queue. */
export const DUREE_DU_TRAIN = Math.ceil(((2 * TRAIN.depart + LONGUEUR_DU_TRAIN) / TRAIN.vitesse) * PAS_PAR_SECONDE);

/** Le passage à niveau de l'étape, s'il y en a un. */
export function passageANiveau(t: Trace): PassagePose | undefined {
  return t.passages.find((p) => p.type === 'passage-a-niveau');
}

/** Les rails du passage à niveau, en mètres depuis le départ de l'étape. */
export function railsDe(p: PassagePose): number {
  return p.debut + PASSAGE.rails;
}

/** La distance où l'alerte part, tirée de la graine : la même course, le même minutage. */
export function declenchement(graine: number): number {
  const [a, b] = PASSAGE.declenche;
  return a + ((b - a) * melange(graine, 4, 9)) / 4294967296;
}

/** Le sens du train, tiré de la graine : 1, de gauche à droite ; −1, de droite à gauche. */
export function sensDuTrain(graine: number): 1 | -1 {
  return melange(graine, 4, 10) % 2 === 0 ? 1 : -1;
}

/** La voiture (son arrière en z) est entre les barrières, ou dessous : son nez a passé la première, son arrière pas la seconde. */
export function entreLesBarrieres(z: number, rails: number): boolean {
  // Sans trou entre « dessous » et « sur le point d'arriver » (arriveSousLaBarriere) : la barrière ne tombe jamais sur un nez.
  return z + LONGUEUR_VOITURE > rails - PASSAGE.barriere && z < rails + PASSAGE.barriere + 0.5;
}

/**
 * La voiture arrive sous la première barrière avant qu'elle soit descendue (à sa vitesse, pendant la moitié de la descente) :
 * la barrière l'attend. Plus loin, elle descend, et c'est à la voiture de s'arrêter.
 */
export function arriveSousLaBarriere(e: EtatDeLaRoute, rails: number): boolean {
  const reste = rails - PASSAGE.barriere - (e.z + LONGUEUR_VOITURE);
  return reste >= 0 && reste < (e.vitesse * PASSAGE.baisse) / 2 / PAS_PAR_SECONDE + 0.5;
}

/** Ce qui arrive au passage à niveau pendant un pas : l'alerte qui part, le train qui arrive. */
export type EvenementDuPassage = 'sonnerie' | 'train' | null;

/** Un pas du passage à niveau. */
export function avancerLePassage(e: EtatDeLaRoute, t: Trace): EvenementDuPassage {
  const p = passageANiveau(t);
  if (!p) return null;
  const rails = railsDe(p);
  e.passagePas++;
  const changer = (phase: PhaseDuPassage) => {
    e.passage = phase;
    e.passagePas = 0;
  };
  switch (e.passage) {
    case 'loin':
      if (e.z >= rails - declenchement(e.graine) && e.z < rails) {
        changer('alerte');
        return 'sonnerie';
      }
      return null;
    case 'alerte':
      // Les barrières attendent que la voiture ne soit plus entre elles, ni sur le point d'y entrer.
      if (e.passagePas >= PASSAGE.alerte && !entreLesBarrieres(e.z, rails) && !arriveSousLaBarriere(e, rails)) changer('fermee');
      return null;
    case 'fermee':
      // Elles descendent encore, et la voiture passe dessous : elles remontent l'attendre (jamais sur la voiture).
      if (e.passagePas <= PASSAGE.baisse / 2 && entreLesBarrieres(e.z, rails)) {
        e.passage = 'alerte';
        e.passagePas = PASSAGE.alerte;
        return null;
      }
      if (e.passagePas >= PASSAGE.baisse + PASSAGE.avantLeTrain) {
        changer('train');
        return 'train';
      }
      return null;
    case 'train':
      if (e.passagePas >= DUREE_DU_TRAIN) changer('rouvre');
      return null;
    case 'rouvre':
      if (e.passagePas >= PASSAGE.baisse + PASSAGE.rouvre) changer('fini');
      return null;
    case 'fini':
      return null;
  }
}

/** Les barrières sont en travers de la route (descendues plus qu'à moitié). */
export function barrieresBaissees(e: EtatDeLaRoute): boolean {
  switch (e.passage) {
    case 'fermee':
      return e.passagePas >= PASSAGE.baisse / 2;
    case 'train':
      return true;
    case 'rouvre':
      return e.passagePas < PASSAGE.rouvre + PASSAGE.baisse / 2;
    default:
      return false;
  }
}

/** Les feux clignotent : 0, éteints ; 1 ou 2, celui qui est allumé. */
export function feuxDuPassage(e: EtatDeLaRoute): 0 | 1 | 2 {
  if (e.passage === 'loin' || e.passage === 'fini') return 0;
  // Ils clignotent tant que les barrières barrent la route : on ne bute pas sur une barrière aux feux éteints.
  if (e.passage === 'rouvre' && !barrieresBaissees(e)) return 0;
  return Math.floor(e.pas / 20) % 2 === 0 ? 1 : 2;
}

/** La tête du train, en mètres depuis le milieu de la route, le long de sa voie (dans son sens) ; null s'il ne passe pas. */
export function teteDuTrain(e: EtatDeLaRoute): number | null {
  if (e.passage !== 'train') return null;
  return -TRAIN.depart + (TRAIN.vitesse * e.passagePas) / PAS_PAR_SECONDE;
}

/** Le train barre la route (une partie de lui est sur la chaussée, à 5 mètres du milieu au plus). */
export function trainSurLaRoute(e: EtatDeLaRoute): boolean {
  const tete = teteDuTrain(e);
  if (tete === null) return false;
  return tete > -5 && tete - LONGUEUR_DU_TRAIN < 5;
}

/**
 * Ce qui arrête la voiture au passage à niveau entre z0 et z1, à sa place x : une barrière baissée (chacune couvre
 * une moitié de la route, celle de son côté), le train sur les rails.
 */
export function barreLePassage(e: EtatDeLaRoute, t: Trace, z0: number, z1: number, x: number, demiVoiture: number): boolean {
  const p = passageANiveau(t);
  if (!p) return false;
  const rails = railsDe(p);
  if (barrieresBaissees(e)) {
    const avant = rails - PASSAGE.barriere;
    const apres = rails + PASSAGE.barriere;
    // Le nez de la voiture arrive à la barrière.
    if (z0 + LONGUEUR_VOITURE < avant && z1 + LONGUEUR_VOITURE >= avant && x > -0.1 - demiVoiture) return true;
    if (z0 + LONGUEUR_VOITURE < apres && z1 + LONGUEUR_VOITURE >= apres && x < 0.1 + demiVoiture) return true;
  }
  if (trainSurLaRoute(e) && z1 + LONGUEUR_VOITURE >= rails - 2.5 && z0 < rails + 2.5) return true;
  return false;
}

/**
 * Où une voiture de la circulation s'arrête devant le passage fermé : une ligne avant la barrière de son côté,
 * ou null si elle peut passer. `sens` : 1 dans notre sens, −1 en face.
 */
export function ligneDArret(e: EtatDeLaRoute, t: Trace, z: number, sens: 1 | -1): number | null {
  const p = passageANiveau(t);
  if (!p || e.passage === 'loin' || e.passage === 'fini') return null;
  if (e.passage === 'rouvre' && !barrieresBaissees(e)) return null;
  const rails = railsDe(p);
  // z : la face tournée vers Peter (l'arrière dans notre sens, le nez en face) ; dans notre sens, le nez est devant.
  const ligne = rails - sens * (PASSAGE.barriere + PASSAGE.arret) - (sens > 0 ? LONGUEUR_VOITURE : 0);
  // Déjà passée, ou trop près pour s'arrêter pendant l'alerte : elle passe.
  if (sens * (z - ligne) > 0) return null;
  if (e.passage === 'alerte' && Math.abs(z - ligne) < 15) return null;
  return ligne;
}

/** Après une défaite ou au départ de l'étape : le passage revient à son début si la voiture repart avant lui. */
export function reprendreLePassage(e: EtatDeLaRoute, t: Trace): void {
  const p = passageANiveau(t);
  e.passagePas = 0;
  e.passage = p && e.z < railsDe(p) ? 'loin' : 'fini';
}
