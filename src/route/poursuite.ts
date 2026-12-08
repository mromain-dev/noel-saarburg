/**
 * La poursuite et la fin (docs/route.md, étape 5 et « La fin »).
 *
 * Après le passage à niveau, une voiture noire de 1986 roule devant, phares allumés. Elle naît hors de la vue et roule
 * doucement jusqu'à ce que Peter la voie ; dès lors, elle tient son allure à elle, plus lente dans les virages.
 * Trop près, elle accélère : on ne la double pas, on ne la touche pas. Trop loin, on la perd : le temps file deux fois
 * plus vite, jusqu'à ce qu'on la retrouve.
 *
 * Le dernier point de contrôle de la course passé, la fin se joue toute seule, minutée en pas fixes : la voiture noire
 * entre dans Saarburg et s'arrête devant la grande maison ; Peter s'arrête derrière elle, un peu plus loin d'elle
 * (« Peter s'arrête plus loin » : on lit « à distance », pour que la maison reste à l'écran). Une fenêtre s'allume
 * en haut. Noir, un coup de cloche, la chambre.
 */

import { PAS_PAR_SECONDE } from '../config';
import { LARGEUR_VOITURE, LONGUEUR_VOITURE, NAISSANCE, sensDe } from './circulation';
import { passageANiveau, railsDe } from './dangers';
import { type EtatDeLaRoute, heureDe } from './etat';
import { regime } from './musique';
import { POINTE } from './physique';
import { APRES_LE_DERNIER_CONTROLE, DEMI_ROUTE, ETAPES, LA_GRANDE_MAISON, type Trace, courbureA, premierApres } from './trace';

const DT = 1 / PAS_PAR_SECONDE;

/** La voiture noire. Les distances en mètres, les vitesses en m/s, les places en demi-largeurs de route. */
export const NOIRE = {
  /** Elle naît quand Peter est à tant de mètres après les rails. */
  apresLesRails: 80,
  /** Son allure tant que Peter ne l'a pas vue : lente, pour qu'il la rattrape. */
  attente: 12,
  /** Son allure à elle : cette part de la vitesse de pointe du moment (elle aussi sent la neige)… */
  croisiere: 0.68,
  /** … moins cette part dans le virage le plus serré. */
  virage: 0.35,
  /** Peter plus près que ça (de son nez à elle) : elle accélère… */
  ecart: 45,
  /** … de tant de m/s par mètre de trop près… */
  rappel: 0.6,
  /** … jusqu'à cette vitesse, plus haute que la pointe de Peter (52 m/s, 187 km/h). */
  max: 52,
  /** Son accélération et son freinage, en m/s². */
  acceleration: 6,
  frein: 10,
  /** Peter la voit à moins de tant de mètres ; la perd au-delà de `perdue` ; la retrouve en deçà de `retrouvee`. */
  vue: 150,
  perdue: 220,
  retrouvee: 160,
  /** Jamais plus près de Peter que ça : elle est poussée devant lui (la règle des tests). */
  pres: 2,
  /** Sa place dans sa voie, et la vitesse où elle change de place (pour éviter une congère). */
  x: 0.45,
  glisse: 1,
} as const;

/** La fin, après le dernier point de contrôle de la course. Les distances en mètres, la durée en pas fixes. */
export const FIN = {
  /** La voiture noire s'arrête l'arrière à tant de mètres avant la maison… */
  arretNoire: 6,
  /** … et Peter le nez à tant de mètres derrière elle. */
  ecartPeter: 8,
  /** Le freinage voulu pour s'arrêter, en m/s² ; l'allure de la fin au moins (12 m/s), pour ne pas traîner. */
  freinage: 6,
  allure: 12,
  /** Les pas après l'arrêt des deux voitures : la fenêtre s'allume, le noir tombe (et dure), la cloche, la chambre. */
  fenetre: 75,
  noir: 200,
  dureeDuNoir: 75,
  cloche: 275,
  /** Le code de la course s'écrit dans le noir avec la cloche, et reste trois secondes. */
  fini: 425,
} as const;

/** Ce que la poursuite et la fin font arriver. */
export type EvenementDeLaPoursuite = 'noire-en-vue' | 'noire-perdue' | 'fenetre' | 'cloche' | 'fini';

/** La demi-largeur d'une voiture, en demi-largeurs de route. */
const DEMI = LARGEUR_VOITURE / 2;

/** C'est l'étape de la voiture noire (la dernière). */
export function etapeDeLaNoire(etape: number): boolean {
  return etape === ETAPES.length - 1;
}

/** Où Peter doit être pour que la voiture noire naisse (hors de la vue, devant), ou null hors de l'étape 5. */
export function apparitionDeLaNoire(t: Trace): number | null {
  if (!etapeDeLaNoire(t.etape)) return null;
  const p = passageANiveau(t);
  return (p ? railsDe(p) : 0) + NOIRE.apresLesRails;
}

/** La grande maison : sa distance depuis le départ de l'étape (à la dernière étape seulement). */
export function maisonDe(t: Trace): number {
  return t.longueur - LA_GRANDE_MAISON.avantLeBout;
}

/** Où s'arrête l'arrière de la voiture noire, devant la grande maison. */
export function arretDeLaNoire(t: Trace): number {
  return maisonDe(t) - FIN.arretNoire;
}

/** Où s'arrête l'arrière de la voiture de Peter, derrière elle. */
export function arretDePeter(t: Trace): number {
  return arretDeLaNoire(t) - FIN.ecartPeter - LONGUEUR_VOITURE;
}

/** Le dernier point de contrôle de la course est à tant de mètres du bout ; la grande maison, sa place. */
export { APRES_LE_DERNIER_CONTROLE, LA_GRANDE_MAISON };

/** Où la voiture noire veut rouler de côté : dans sa voie, ou à côté d'un tronc, d'une congère qui la barre. */
export function voieDeLaNoire(t: Trace, z: number): number {
  for (let i = premierApres(t.dangers, z - 10); i < t.dangers.length && t.dangers[i].z < z + 50; i++) {
    const d = t.dangers[i];
    if (d.type !== 'tronc' && d.type !== 'congere') continue;
    if (d.z + d.longueur < z - 2 || Math.abs(d.x - NOIRE.x) >= d.largeur / 2 + DEMI + 0.05) continue;
    return d.x > 0 ? d.x - d.largeur / 2 - DEMI - 0.1 : d.x + d.largeur / 2 + DEMI + 0.1;
  }
  return NOIRE.x;
}

/** La vitesse qui s'approche de `voulue`, avec ces accélération et freinage. */
function versLaVitesse(v: number, voulue: number, acceleration: number, frein: number): number {
  return voulue > v ? Math.min(voulue, v + acceleration * DT) : Math.max(voulue, v - frein * DT);
}

/** La vitesse qui permet encore de s'arrêter dans `reste` mètres, avec le freinage de la fin. */
function pourSArreter(reste: number): number {
  return reste > 0.05 ? Math.sqrt(2 * FIN.freinage * reste) : 0;
}

/** Glisse `x` vers `cible`, à `vitesse` demi-largeurs par seconde. */
function glisser(x: number, cible: number, vitesse: number): number {
  const pas = vitesse * DT;
  return x + Math.max(-pas, Math.min(pas, cible - x));
}

/** La voiture noire reste devant Peter : jamais à moins de `NOIRE.pres` de son nez, jamais moins vite que lui alors. */
export function garderLaNoireDevant(e: EtatDeLaRoute): void {
  const n = e.noire;
  if (!n) return;
  const devant = e.z + LONGUEUR_VOITURE + NOIRE.pres;
  if (n.z < devant) {
    n.z = devant;
    n.v = Math.max(n.v, e.vitesse);
  }
}

/**
 * Un pas de la voiture noire, pendant la course (`pointe` : la vitesse de pointe de Peter en ce moment, que la neige
 * baisse pour elle aussi). Elle naît, roule, s'arrête devant la grande maison si Peter est encore loin.
 * Perdue, elle coûte un pas de temps de plus à chaque pas.
 */
export function avancerLaNoire(e: EtatDeLaRoute, t: Trace, pointe: number): EvenementDeLaPoursuite | null {
  const apparition = apparitionDeLaNoire(t);
  if (apparition === null) return null;
  if (!e.noire) {
    if (e.z < apparition) return null;
    const z = Math.min(e.z + NAISSANCE + 20, arretDeLaNoire(t));
    e.noire = { z, x: NOIRE.x, v: NOIRE.attente, vue: false, perdue: false };
    // Devant elle, plus personne dans notre sens : la route est à elle (ces voitures-là sont hors de la vue).
    e.vehicules = e.vehicules.filter((v) => sensDe(v) < 0 || v.z < z - 10);
    garderLaNoireDevant(e);
    return null;
  }
  const n = e.noire;
  const ecart = n.z - e.z - LONGUEUR_VOITURE;
  let voulue: number = NOIRE.attente;
  if (n.vue) {
    voulue = pointe * NOIRE.croisiere * (1 - NOIRE.virage * Math.min(1, Math.abs(courbureA(t, n.z))));
    if (ecart < NOIRE.ecart) voulue = Math.min(NOIRE.max, voulue + (NOIRE.ecart - ecart) * NOIRE.rappel);
  }
  const arret = arretDeLaNoire(t);
  voulue = Math.min(voulue, pourSArreter(arret - n.z));
  n.v = versLaVitesse(n.v, voulue, NOIRE.acceleration, NOIRE.frein);
  n.z = Math.min(arret, n.z + n.v * DT);
  if (n.z >= arret) n.v = 0;
  n.x = glisser(n.x, voieDeLaNoire(t, n.z), NOIRE.glisse);
  garderLaNoireDevant(e);

  const loin = n.z - e.z - LONGUEUR_VOITURE;
  let ev: EvenementDeLaPoursuite | null = null;
  if (!n.vue && loin < NOIRE.vue) {
    n.vue = true;
    ev = 'noire-en-vue';
  } else if (n.vue && !n.perdue && loin > NOIRE.perdue) {
    n.perdue = true;
    ev = 'noire-perdue';
  } else if (n.perdue && loin < NOIRE.retrouvee) n.perdue = false;
  // Perdue, le temps file deux fois plus vite.
  if (n.perdue && e.mode === 'course') e.temps--;
  return ev;
}

/** Ce qui reste de la fin quand le noir est tombé : de 0 (rien) à 1 (tout noir). */
export function partDuNoir(e: EtatDeLaRoute): number {
  if (e.finPas < FIN.noir) return 0;
  return Math.min(1, (e.finPas - FIN.noir) / FIN.dureeDuNoir);
}

/** La fenêtre du haut de la grande maison est allumée. */
export function fenetreAllumee(e: EtatDeLaRoute): boolean {
  return e.finPas >= FIN.fenetre;
}

/**
 * Un pas de la fin (mode `arrivee`) : les deux voitures roulent jusqu'à leur place et s'y arrêtent, Peter revient
 * dans sa voie tout seul ; puis la fenêtre, le noir, la cloche, et `fini`.
 */
export function avancerLaFin(e: EtatDeLaRoute, t: Trace): EvenementDeLaPoursuite[] {
  const ev: EvenementDeLaPoursuite[] = [];
  const arret = arretDeLaNoire(t);
  if (!e.noire) e.noire = { z: arret, x: NOIRE.x, v: 0, vue: true, perdue: false };
  const n = e.noire;
  n.perdue = false;
  n.v = versLaVitesse(n.v, Math.min(Math.max(n.v, FIN.allure), pourSArreter(arret - n.z)), NOIRE.acceleration, NOIRE.frein);
  n.z = Math.min(arret, n.z + n.v * DT);
  // À quelques centimètres de sa place, elle y est.
  if (arret - n.z < 0.05) {
    n.z = arret;
    n.v = 0;
  }
  n.x = glisser(n.x, NOIRE.x, NOIRE.glisse);

  const place = arretDePeter(t);
  e.vitesse = versLaVitesse(e.vitesse, Math.min(Math.max(e.vitesse, FIN.allure), pourSArreter(place - e.z)), 4, NOIRE.frein);
  e.z = Math.min(place, e.z + e.vitesse * DT);
  if (place - e.z < 0.05) {
    e.z = place;
    e.vitesse = 0;
  }
  const avant = e.x;
  e.x = glisser(e.x, NOIRE.x, 0.8);
  e.volant = Math.max(-1, Math.min(1, (e.x - avant) / (0.8 * DT)));
  e.vx = (e.x - avant) / DT;
  e.cap = e.vitesse > 0.5 ? Math.atan2(e.vx * DEMI_ROUTE, e.vitesse) : 0;
  e.decalageCamera = Math.abs(e.decalageCamera) < 1e-4 && e.vitesse <= 0 ? 0 : e.decalageCamera * 0.85;
  const ciblePenche = Math.max(-1, Math.min(1, e.cap / 0.24));
  e.penche += Math.max(-0.04, Math.min(0.04, ciblePenche - e.penche));
  e.derive = 0;
  e.glisse = 0;
  e.derape = false;
  e.hors = Math.abs(e.x) > 1;
  e.vibre = false;
  e.hauteur = 0;
  e.vy = 0;
  e.tassement = Math.abs(e.tassement) < 1e-4 && e.vitesse <= 0 ? 0 : e.tassement * 0.85;
  e.vTassement = Math.abs(e.vTassement) < 1e-4 && e.vitesse <= 0 ? 0 : e.vTassement * 0.85;
  e.turbo = 0;
  e.patinage = 0;
  e.passageRapport = 0;
  e.freine = e.vitesse > 0.2 ? 0.5 : 0;
  e.regime = regime(e.vitesse, POINTE);
  if (e.vitesse <= 0) e.rapport = 1;
  garderLaNoireDevant(e);
  e.heure = heureDe(e.etape, e.z / t.longueur);

  if (e.vitesse > 0 || n.v > 0) return ev;
  e.finPas++;
  if (e.finPas === FIN.fenetre) ev.push('fenetre');
  if (e.finPas === FIN.cloche) ev.push('cloche');
  if (e.finPas >= FIN.fini) {
    e.mode = 'fini';
    ev.push('fini');
  }
  return ev;
}
