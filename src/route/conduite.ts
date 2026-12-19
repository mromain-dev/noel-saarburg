/**
 * La conduite : un pas fixe de la course (voir src/route/physique.ts et PLAN_ROUTE.md).
 *
 * - La boîte à cinq rapports, le turbo, l'inertie latérale, la dérive et les sauts sur crêtes sont calculés dans `physique.ts`.
 * - Un sapin, un tronc, une congère : arrêt net, deux secondes, puis on repart au milieu de la route.
 * - Les points de contrôle rendent du temps ; le dernier de l'étape fait reculer l'année (`controle.ts`). Une étape
 *   courue seule (`uneSeule`, le fil) s'arrête là : l'éclat blanc tenu, puis `etape-finie`.
 * - La météo : la neige au sol baisse l'adhérence et la pointe, le verglas fait glisser sur ses plaques, le vent pousse.
 * - La circulation (`circulation.ts`) : toucher une voiture coûte de la vitesse ; le passage à niveau (`dangers.ts`) :
 *   ses barrières baissées et son train arrêtent net, comme un sapin.
 * - À la dernière étape, la voiture noire roule devant ; après le dernier point de contrôle, la fin se joue toute seule
 *   (`poursuite.ts`). La voix de l'enfant parle après chaque pas (`voix.ts`).
 */

import type { Conduite } from '../input/conduite';
import { DEMI_VOITURE, avancerLaCirculation, reprendreLaCirculation, toucherLesVehicules } from './circulation';
import { DUREE_DE_L_ECLAT, passerLesControles } from './controle';
import { avancerLePassage, barreLePassage, reprendreLePassage } from './dangers';
import { COMPTE_A_REBOURS, type EtatDeLaRoute, PAS_PAR_SECONDE, heureDe } from './etat';
import { FONDU, avancerLaMeteo, effetsDuMoment, souffle } from './meteo';
import { RALENTI } from './musique';
import {
  ACCELERATION,
  CENTRIFUGE,
  DIRECTION,
  DT,
  ESSOUFFLEMENT,
  type EvenementPhysique,
  FREIN,
  FREIN_HORS,
  FREIN_PAROI,
  FROTTEMENT,
  PARAMETRES_CONDUITE,
  PAROI,
  PENCHE_PAR_PAS,
  PENTE,
  POINTE,
  POINTE_HORS,
  POUSSEE_DU_VENT,
  REACTION,
  REACTION_GLACE,
  X_MAX,
  avancerLaSuspension,
  pasPhysique,
  reinitialiserLaPhysique,
} from './physique';
import { avancerLaFin, avancerLaNoire } from './poursuite';
import { ETAPES, type Trace, passageA, premierApres, traceDe } from './trace';
import { parler } from './voix';

export {
  ACCELERATION,
  CENTRIFUGE,
  DIRECTION,
  ESSOUFFLEMENT,
  FREIN,
  FREIN_HORS,
  FREIN_PAROI,
  FROTTEMENT,
  PARAMETRES_CONDUITE,
  PAROI,
  PENCHE_PAR_PAS,
  PENTE,
  POINTE,
  POINTE_HORS,
  POUSSEE_DU_VENT,
  REACTION,
  REACTION_GLACE,
  X_MAX,
};

/** La demi-largeur de la voiture, en demi-largeurs de route (1,8 mètre de large) : dans `circulation.ts`. */
export { DEMI_VOITURE };

/** Plus lente que ça (en m/s), la voiture qui touche une barrière baissée s'arrête sans choc. */
export const ARRET_SANS_CHOC = 3;
/** La durée d'un choc, en pas : deux secondes. */
export const DUREE_DU_CHOC = 2 * PAS_PAR_SECONDE;
/** La durée de l'éclat blanc : dans `controle.ts`. */
export { DUREE_DE_L_ECLAT };

/** Ce qui s'est passé pendant un pas : l'écran en tire les sons et les images. */
export type Evenement =
  | 'compte'
  | 'partez'
  | 'derape'
  | 'sort'
  | 'frole'
  | 'rapport'
  | 'saut'
  | 'atterrit'
  | 'choc'
  | 'controle'
  | 'annee'
  | 'station'
  | 'defaite'
  | 'arrivee'
  | 'fini'
  /** Une étape courue seule : son dernier point de contrôle (l'éclat monte), puis, l'éclat tenu, son bout (le fil reprend la main). */
  | 'bout'
  | 'etape-finie'
  /** Le temps va changer dans cinq secondes (la voix, le ciel au loin). */
  | 'meteo-annoncee'
  /** Le temps change (trois secondes de fondu). */
  | 'meteo'
  /** La voiture touche une autre voiture, ou le chasse-neige. */
  | 'touche'
  /** Le passage à niveau : les feux clignotent, la sonnerie part ; puis le train arrive. */
  | 'sonnerie'
  | 'train'
  /** Une ligne de la voix commence (le poste grésille). */
  | 'voix'
  /** La voiture noire : Peter la voit, puis la perd. */
  | 'noire-en-vue'
  | 'noire-perdue'
  /** La fin : la fenêtre s'allume en haut de la grande maison ; puis, dans le noir, le coup de cloche. */
  | 'fenetre'
  | 'cloche';

/** Le nombre de stations de la radio : la musique de l'époque, celle d'une autre, le moteur seul. */
export const STATIONS = 3;

/** L'adhérence d'une plaque de verglas, quand il gèle. */
export const GLACE = 0.12;
/** Ce que la neige au sol ôte à l'adhérence et à la pointe, quand la route est toute blanche. */
const NEIGE_ADHERENCE = 0.4;
const NEIGE_POINTE = 0.2;

/** La voiture est sur une plaque de verglas (qu'il gèle ou non). */
export function surUnePlaque(t: Trace, z: number, x: number): boolean {
  for (let i = premierApres(t.dangers, z - 80); i < t.dangers.length && t.dangers[i].z <= z; i++) {
    const d = t.dangers[i];
    if (d.type === 'plaque' && z < d.z + d.longueur && Math.abs(d.x - x) < d.largeur / 2 + DEMI_VOITURE * 0.5) return true;
  }
  return false;
}

/**
 * L'adhérence en ce moment, de 0 à 1 : la neige au sol la baisse (ce qu'on voit est ce qui glisse ; dans le tunnel,
 * la route est sèche), et une plaque de verglas, quand il gèle, la fait tomber presque à rien.
 */
export function adherence(e: EtatDeLaRoute): number {
  const t = traceEnCours(e);
  const abrite = passageA(t, e.z)?.type === 'tunnel';
  const neige = abrite ? 1 : 1 - NEIGE_ADHERENCE * e.neigeAuSol;
  const gel = effetsDuMoment(e).verglas;
  if (gel <= 0 || !surUnePlaque(t, e.z, e.x)) return neige;
  return neige * (1 - gel) + GLACE * gel;
}

/** La vitesse de pointe en ce moment : elle baisse quand la route blanchit, et par grosse neige. */
export function pointe(e: EtatDeLaRoute): number {
  return POINTE * (1 - NEIGE_POINTE * e.neigeAuSol) * effetsDuMoment(e).pointe;
}

/** Le tracé de l'étape en cours. */
export function traceEnCours(e: EtatDeLaRoute): Trace {
  return traceDe(e.graine, e.etape);
}

/** Ce qui arrête la voiture entre z0 et z1 (exclu, inclus), à sa place x : un objet du bord dur, un tronc, une congère. */
function heurte(t: Trace, z0: number, z1: number, x: number): boolean {
  const demi = DEMI_VOITURE * 0.8;
  for (let i = premierApres(t.bord, z0); i < t.bord.length && t.bord[i].z <= z1; i++) {
    const o = t.bord[i];
    if (o.z > z0 && o.dur && Math.abs(o.x - x) < o.largeur / 2 + demi) return true;
  }
  for (let i = premierApres(t.dangers, z0 - 10); i < t.dangers.length && t.dangers[i].z <= z1; i++) {
    const d = t.dangers[i];
    if ((d.type === 'tronc' || d.type === 'congere') && d.z + d.longueur > z0 && d.z <= z1 && Math.abs(d.x - x) < d.largeur / 2 + demi) return true;
  }
  return false;
}

/**
 * Où repartir après un choc : au milieu de la route, ou, si un tronc ou une congère y barre la route juste devant,
 * au milieu de la moitié libre.
 */
export function placeLibre(t: Trace, z: number): number {
  for (const x of [0, 0.55, -0.55]) if (!heurte(t, z - 1, z + 12, x)) return x;
  return 0;
}

/** Un pas fixe de la course, puis celui de la voix. Rend ce qui s'est passé. */
export function avancer(e: EtatDeLaRoute, c: Conduite): Evenement[] {
  const ev = unPas(e, c);
  if (parler(e, traceEnCours(e), ev)) ev.push('voix');
  return ev;
}

/** Un pas fixe de la course, sans la voix. */
function unPas(e: EtatDeLaRoute, c: Conduite): Evenement[] {
  const ev: Evenement[] = [];
  e.pas++;
  // Au bout d'une étape courue seule, l'éclat blanc reste plein jusqu'à la fin.
  if (e.eclat > 0 && e.mode !== 'bout') e.eclat--;
  if (c.radio && e.mode !== 'defaite' && e.mode !== 'fini') {
    e.station = (e.station + 1) % STATIONS;
    e.stationPas = e.pas;
    ev.push('station');
  }

  switch (e.mode) {
    case 'depart':
      e.regime += (RALENTI + 0.45 * c.gaz - e.regime) * 0.2;
      e.freine = c.frein;
      if (e.attente % PAS_PAR_SECONDE === 0 && e.attente > 0) ev.push('compte');
      e.attente--;
      if (e.attente <= 0) {
        e.mode = 'course';
        ev.push('partez');
      }
      return ev;
    case 'choc':
      e.regime += (RALENTI - e.regime) * 0.2;
      e.freine = 0;
      e.attente--;
      autour(e, 0, ev);
      meteo(e, ev);
      tic(e, ev);
      if (e.attente <= 0 && e.mode === 'choc') {
        e.mode = 'course';
        e.x = placeLibre(traceEnCours(e), e.z);
        reinitialiserLaPhysique(e);
      }
      return ev;
    case 'arrivee': {
      // La fin se joue toute seule : les deux voitures s'arrêtent devant la grande maison, la fenêtre, le noir, la cloche.
      const z0 = e.z;
      ev.push(...avancerLaFin(e, traceEnCours(e)));
      avancerLaCirculation(e, traceEnCours(e), e.z - z0);
      meteo(e, ev);
      return ev;
    }
    case 'bout':
      // La route se fige dans le blanc : plus de chronomètre, le moteur retombe au ralenti ; puis le fil reprend la main.
      e.regime += (RALENTI - e.regime) * 0.2;
      e.freine = 0;
      e.attente--;
      if (e.attente <= 0) {
        e.mode = 'fini';
        ev.push('etape-finie');
      }
      return ev;
    case 'defaite':
    case 'fini':
      return ev;
    case 'course':
      break;
  }

  const t = traceEnCours(e);
  const p = pointe(e);
  const adh = adherence(e);
  const ici = passageA(t, e.z);
  const surParoi = !!ici && (ici.type === 'tunnel' || ici.type === 'pont');
  const res = pasPhysique(e, t, c, p, adh, souffle(e), surParoi);
  ev.push(...res.ev);

  // On avance ; un choc arrête net (un sapin, un tronc, une congère, une barrière baissée, le train).
  const v = res.v;
  const z0 = e.z;
  const z1 = e.z + v * DT;
  // Au pas, contre une barrière baissée : la voiture s'arrête, sans choc.
  if (v < ARRET_SANS_CHOC && barreLePassage(e, t, z0, z1, e.x, DEMI_VOITURE)) {
    e.vitesse = 0;
    e.vx = 0;
    e.cap = 0;
    e.decalageCamera = 0;
    e.derive = 0;
    e.patinage = 0;
    e.hauteur = 0;
    e.vy = 0;
    e.regime += (RALENTI - e.regime) * 0.25;
    meteo(e, ev);
    autour(e, 0, ev);
    tic(e, ev);
    return ev;
  }
  if (heurte(t, z0, z1, e.x) || barreLePassage(e, t, z0, z1, e.x, DEMI_VOITURE)) {
    e.vitesse = 0;
    reinitialiserLaPhysique(e);
    e.mode = 'choc';
    e.attente = DUREE_DU_CHOC;
    ev.push('choc');
    tic(e, ev);
    return ev;
  }
  e.vitesse = v;
  e.z = z1;

  const evSusp: EvenementPhysique[] = [];
  avancerLaSuspension(e, t, z0, z1, v, res.accel, res.chargeSol, evSusp);
  ev.push(...evSusp);

  // Les autres véhicules avancent ; les toucher coûte de la vitesse.
  autour(e, z1 - z0, ev);
  if (toucherLesVehicules(e)) ev.push('touche');

  // Les points de contrôle.
  const controles = passerLesControles(e, t);
  ev.push(...controles);
  if (controles.includes('annee')) {
    e.hauteur = 0;
    e.vy = 0;
  }
  if (controles.includes('arrivee') || controles.includes('bout')) return ev;
  meteo(e, ev);
  tic(e, ev);
  return ev;
}

/**
 * Ce qui bouge autour de Peter : la circulation (`dz` : les mètres qu'il vient de faire), le passage à niveau,
 * la voiture noire.
 */
function autour(e: EtatDeLaRoute, dz: number, ev: Evenement[]): void {
  const t = traceEnCours(e);
  avancerLaCirculation(e, t, dz);
  const p = avancerLePassage(e, t);
  if (p) ev.push(p);
  const n = avancerLaNoire(e, t, pointe(e));
  if (n) ev.push(n);
}

/** La météo, à chaque pas de course. */
function meteo(e: EtatDeLaRoute, ev: Evenement[]): void {
  const t = traceEnCours(e);
  const m = avancerLaMeteo(e, e.z / t.longueur, passageA(t, e.z)?.type === 'tunnel');
  if (m) ev.push(m);
}

/** Le chronomètre et l'horloge du ciel, à chaque pas de course. */
function tic(e: EtatDeLaRoute, ev: Evenement[]): void {
  const t = traceEnCours(e);
  e.heure = heureDe(e.etape, e.z / t.longueur);
  e.temps--;
  if (e.temps <= 0) {
    e.temps = 0;
    e.mode = 'defaite';
    e.defaites++;
    ev.push('defaite');
  }
}

/** Après la défaite : on reprend au dernier point de contrôle passé, avec le temps de l'étape, après le compte à rebours. */
export function reprendre(e: EtatDeLaRoute): void {
  const t = traceEnCours(e);
  e.z = e.controles > 0 ? t.controles[e.controles - 1] : 0;
  e.x = 0;
  e.vitesse = 0;
  reinitialiserLaPhysique(e);
  e.temps = ETAPES[e.etape].temps.depart * PAS_PAR_SECONDE;
  // Un changement de temps en cours s'achève.
  if (e.fondu > 0) e.fondu = FONDU;
  // La route se vide ; le passage à niveau revient à son début s'il est devant ; la voiture noire renaîtra devant.
  reprendreLaCirculation(e, t);
  reprendreLePassage(e, t);
  e.noire = null;
  e.mode = 'depart';
  e.attente = COMPTE_A_REBOURS;
  e.heure = heureDe(e.etape, e.z / t.longueur);
}
