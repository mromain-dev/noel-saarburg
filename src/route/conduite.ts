/**
 * La conduite : un pas fixe de la course. Volontairement simple, réglée à la main (voir PLAN_ROUTE.md, « La physique »).
 *
 * - La vitesse monte vers la pointe, tombe au frein, tombe fort hors de la route.
 * - `x` change selon le volant, la vitesse et l'adhérence ; le virage pousse vers l'extérieur, d'autant plus qu'on va vite.
 * - Le volant de la voiture suit celui du joueur avec retard, plus encore quand ça glisse.
 * - Un sapin, un tronc, une congère : arrêt net, deux secondes, puis on repart au milieu de la route.
 * - Les points de contrôle rendent du temps ; le dernier de l'étape fait reculer l'année (`controle.ts`).
 * - La météo : la neige au sol baisse l'adhérence et la pointe, le verglas fait glisser sur ses plaques, le vent pousse.
 * - La circulation (`circulation.ts`) : toucher une voiture coûte de la vitesse ; le passage à niveau (`dangers.ts`) :
 *   ses barrières baissées et son train arrêtent net, comme un sapin.
 * - À la dernière étape, la voiture noire roule devant ; après le dernier point de contrôle, la fin se joue toute seule
 *   (`poursuite.ts`). La voix de l'enfant parle après chaque pas (`voix.ts`).
 *
 * Toutes les constantes sont en tête, nommées, avec leur unité.
 */

import type { Conduite } from '../input/conduite';
import { DEMI_VOITURE, avancerLaCirculation, reprendreLaCirculation, toucherLesVehicules } from './circulation';
import { DUREE_DE_L_ECLAT, passerLesControles } from './controle';
import { avancerLePassage, barreLePassage, reprendreLePassage } from './dangers';
import { COMPTE_A_REBOURS, type EtatDeLaRoute, PAS_PAR_SECONDE, heureDe } from './etat';
import { FONDU, avancerLaMeteo, effetsDuMoment, souffle } from './meteo';
import { avancerLaFin, avancerLaNoire } from './poursuite';
import { ETAPES, type Trace, courbureA, passageA, penteA, premierApres, traceDe } from './trace';
import { parler } from './voix';

/** La durée d'un pas, en secondes. */
const DT = 1 / PAS_PAR_SECONDE;

/** La vitesse de pointe sur route sèche, en m/s (165 km/h). */
export const POINTE = 46;
/** L'accélération à l'arrêt, en m/s² ; elle baisse avec la vitesse (`ESSOUFFLEMENT`). */
export const ACCELERATION = 10;
/** La part de l'accélération perdue à la vitesse de pointe. */
export const ESSOUFFLEMENT = 0.75;
/** Le ralentissement sans gaz, en m/s². */
export const FROTTEMENT = 2;
/** Le freinage, en m/s². */
export const FREIN = 16;
/** Hors de la route, la vitesse ne dépasse pas cette part de la pointe… */
export const POINTE_HORS = 0.3;
/** … et tombe vers elle à ce rythme, en m/s². */
export const FREIN_HORS = 14;
/** La pente freine ou pousse : la part de la gravité qui compte (9,8 m/s² par unité de pente). */
export const PENTE = 0.5 * 9.8;

/** La vitesse de côté au volant à fond, à la vitesse de pointe, en demi-largeurs de route par seconde. */
export const DIRECTION = 2.2;
/** La poussée du virage le plus serré à la vitesse de pointe, en demi-largeurs de route par seconde. */
export const CENTRIFUGE = 1.8;
/** La part du volant rattrapée à chaque pas sur route sèche (le clavier tout ou rien s'en trouve adouci). */
export const REACTION = 0.3;
/** La même sur le verglas : la voiture répond en retard. */
export const REACTION_GLACE = 0.03;
/** Ce que la voiture peut pencher de plus à chaque pas, à l'image : du tout droit au volant à fond en une demi-seconde. */
export const PENCHE_PAR_PAS = 0.04;
/** Au-delà, la forêt : la voiture ne va pas plus loin de côté. */
export const X_MAX = 3.6;
/** La demi-largeur de la voiture, en demi-largeurs de route (1,8 mètre de large) : dans `circulation.ts`. */
export { DEMI_VOITURE };
/** Dans le tunnel et sur le pont, les parois : la voiture les frotte et ralentit. */
export const PAROI = 1.05;
/** Le frottement contre une paroi, en m/s². */
export const FREIN_PAROI = 10;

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
  | 'choc'
  | 'controle'
  | 'annee'
  | 'station'
  | 'defaite'
  | 'arrivee'
  | 'fini'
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
/** La poussée du vent à pleine rafale, en demi-largeurs de route par seconde (lancée ; à l'arrêt, rien). */
export const POUSSEE_DU_VENT = 0.35;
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
  for (let i = premierApres(t.bord, z0); i < t.bord.length && t.bord[i].z <= z1; i++) {
    const o = t.bord[i];
    if (o.z > z0 && o.dur && Math.abs(o.x - x) < o.largeur / 2 + DEMI_VOITURE) return true;
  }
  for (let i = premierApres(t.dangers, z0 - 10); i < t.dangers.length && t.dangers[i].z <= z1; i++) {
    const d = t.dangers[i];
    if ((d.type === 'tronc' || d.type === 'congere') && d.z + d.longueur > z0 && d.z <= z1 && Math.abs(d.x - x) < d.largeur / 2 + DEMI_VOITURE) return true;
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
  if (e.eclat > 0) e.eclat--;
  if (c.radio && e.mode !== 'defaite' && e.mode !== 'fini') {
    e.station = (e.station + 1) % STATIONS;
    e.stationPas = e.pas;
    ev.push('station');
  }

  switch (e.mode) {
    case 'depart':
      if (e.attente % PAS_PAR_SECONDE === 0 && e.attente > 0) ev.push('compte');
      e.attente--;
      if (e.attente <= 0) {
        e.mode = 'course';
        ev.push('partez');
      }
      return ev;
    case 'choc':
      e.attente--;
      autour(e, 0, ev);
      meteo(e, ev);
      tic(e, ev);
      if (e.attente <= 0 && e.mode === 'choc') {
        e.mode = 'course';
        e.x = placeLibre(traceEnCours(e), e.z);
        e.volant = 0;
        e.penche = 0;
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
    case 'defaite':
    case 'fini':
      return ev;
    case 'course':
      break;
  }

  const t = traceEnCours(e);
  const p = pointe(e);
  const adh = adherence(e);

  // Le volant : la voiture suit le joueur, en retard quand ça glisse.
  const reaction = REACTION * adh + REACTION_GLACE * (1 - adh);
  e.volant += (c.volant - e.volant) * reaction;
  e.penche += Math.max(-PENCHE_PAR_PAS, Math.min(PENCHE_PAR_PAS, e.volant - e.penche));

  // La vitesse.
  const hors = Math.abs(e.x) > 1 + DEMI_VOITURE * 0.5;
  let v = e.vitesse;
  if (c.gaz > 0 && v < p * c.gaz) v = Math.min(p * c.gaz, v + ACCELERATION * c.gaz * (1 - (ESSOUFFLEMENT * v) / p) * DT);
  else if (v > p * c.gaz) v = Math.max(p * c.gaz, v - FROTTEMENT * DT);
  if (c.frein > 0) v -= FREIN * c.frein * DT;
  v -= PENTE * penteA(t, e.z) * DT;
  if (hors && v > p * POINTE_HORS) v = Math.max(p * POINTE_HORS, v - FREIN_HORS * DT);
  v = Math.max(0, Math.min(p, v));

  // Le côté : le volant, la poussée du virage.
  const allure = v / POINTE;
  const courbure = courbureA(t, e.z);
  const pousse = courbure * allure * allure * CENTRIFUGE;
  const tourne = e.volant * DIRECTION * allure * adh;
  // Le vent pousse par rafales, d'autant plus fort qu'on va vite (à l'arrêt, les pneus tiennent).
  const vent = souffle(e) * POUSSEE_DU_VENT * Math.min(1, v / 10);
  e.x += (tourne - pousse + vent) * DT;
  e.glisse = Math.min(1, Math.abs(c.volant - e.volant) * (1 - adh) * 2 + Math.max(0, Math.abs(pousse) - DIRECTION * allure * adh * 0.8));
  // Le dérapage ne sonne qu'au début.
  const derape = e.glisse > 0.3 && !hors;
  if (derape && !e.derape) ev.push('derape');
  e.derape = derape;

  // Les parois du tunnel et du pont.
  const ici = passageA(t, e.z);
  if (ici && (ici.type === 'tunnel' || ici.type === 'pont') && Math.abs(e.x) > PAROI - DEMI_VOITURE) {
    e.x = Math.sign(e.x) * (PAROI - DEMI_VOITURE);
    v = Math.max(0, v - FREIN_PAROI * DT);
    if (e.pas % 10 === 0) ev.push('frole');
  }
  e.x = Math.max(-X_MAX, Math.min(X_MAX, e.x));

  if (hors && !e.hors) ev.push('sort');
  e.hors = hors;

  // On avance ; un choc arrête net (un sapin, un tronc, une congère, une barrière baissée, le train).
  const z0 = e.z;
  const z1 = e.z + v * DT;
  // Au pas, contre une barrière baissée : la voiture s'arrête, sans choc.
  if (v < ARRET_SANS_CHOC && barreLePassage(e, t, z0, z1, e.x, DEMI_VOITURE)) {
    e.vitesse = 0;
    meteo(e, ev);
    autour(e, 0, ev);
    tic(e, ev);
    return ev;
  }
  if (heurte(t, z0, z1, e.x) || barreLePassage(e, t, z0, z1, e.x, DEMI_VOITURE)) {
    e.vitesse = 0;
    e.mode = 'choc';
    e.attente = DUREE_DU_CHOC;
    ev.push('choc');
    tic(e, ev);
    return ev;
  }
  e.vitesse = v;
  e.z = z1;

  // Les autres véhicules avancent ; les toucher coûte de la vitesse.
  autour(e, z1 - z0, ev);
  if (toucherLesVehicules(e)) ev.push('touche');

  // Les points de contrôle.
  const controles = passerLesControles(e, t);
  ev.push(...controles);
  if (controles.includes('arrivee')) return ev;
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
  e.volant = 0;
  e.penche = 0;
  e.glisse = 0;
  e.hors = false;
  e.derape = false;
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
