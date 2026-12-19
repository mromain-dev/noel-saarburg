/**
 * La météo de la route (docs/route.md, « La météo ») : les temps qu'il peut faire, ce qui peut suivre quoi,
 * ce que chaque temps fait à la voiture et à la vue, le tirage, l'annonce et le fondu.
 *
 * Chaque étape a sa propre suite de temps, tirée de la graine (`melange(graine, etape, …)`) : la même graine donne
 * la même suite, quoi que fasse le joueur. Le moment des changements, lui, compte en secondes de course :
 * le premier vient dix à vingt secondes après le début de l'étape, les suivants toutes les vingt à quarante secondes.
 * Cinq secondes avant, le changement s'annonce ; puis trois secondes de fondu, où tout se mêle entre les deux temps.
 * La fin de l'étape 5 impose la neige, pour l'histoire.
 *
 * La neige au sol suit le temps : elle monte sous la neige, vite sous la grosse neige, et fond à l'éclaircie.
 * C'est le même nombre qui blanchit la route et baisse l'adhérence : ce qu'on voit est ce qui glisse.
 */

import { PAS_PAR_SECONDE } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import { bruit } from '../gfx/effets';
import type { EtatDeLaRoute } from './etat';
import { ETAPES } from './trace';

export type Meteo = 'eclaircie' | 'neige' | 'grosse-neige' | 'brouillard' | 'verglas' | 'vent';

export const METEOS: readonly Meteo[] = ['eclaircie', 'neige', 'grosse-neige', 'brouillard', 'verglas', 'vent'];

/** Ce qui peut suivre chaque temps, avec son poids. Après la grosse neige, d'abord le brouillard ou le verglas ; jamais deux verglas de suite. */
export const SUITES: Readonly<Record<Meteo, readonly (readonly [Meteo, number])[]>> = {
  eclaircie: [
    ['neige', 3],
    ['brouillard', 2],
    ['vent', 2],
    ['grosse-neige', 1],
    ['verglas', 1],
  ],
  neige: [
    ['eclaircie', 2],
    ['grosse-neige', 2],
    ['vent', 2],
    ['brouillard', 1],
    ['verglas', 1],
  ],
  'grosse-neige': [
    ['brouillard', 3],
    ['verglas', 3],
    ['neige', 1],
    ['vent', 1],
  ],
  brouillard: [
    ['eclaircie', 2],
    ['neige', 2],
    ['verglas', 1],
  ],
  verglas: [
    ['eclaircie', 2],
    ['neige', 2],
    ['vent', 2],
    ['grosse-neige', 1],
    ['brouillard', 1],
  ],
  vent: [
    ['grosse-neige', 2],
    ['neige', 2],
    ['eclaircie', 1],
    ['verglas', 1],
  ],
};

/** Ce que chaque temps fait à la voiture et à la vue. */
export interface EffetsDuTemps {
  /** La vitesse de pointe, en part de celle du beau temps (la neige au sol la baisse en plus). */
  pointe: number;
  /** Le brouillard : la distance, en mètres, où l'air commence à voiler, et celle où il voile tout ce qu'il peut. */
  vueDebut: number;
  vueFin: number;
  /** La force du voile au plus loin (de 0 à 1). */
  voile: number;
  /** Le ciel couvert : de 0 (le ciel net, les étoiles) à 1 (le ciel gris, rien au-dessus). */
  couvert: number;
  /** Les flocons, en part d'une neige ordinaire. */
  flocons: number;
  /** Les flocons tombent en traits (la grosse neige), de 0 à 1. */
  traits: number;
  /** La force du vent, de 0 à 1 : la neige de travers, la voiture poussée par rafales. */
  vent: number;
  /** Ce que la neige au sol gagne (ou perd) par seconde. */
  neige: number;
  /** Les plaques de verglas se voient et glissent (de 0 à 1). */
  verglas: number;
}

export const EFFETS: Readonly<Record<Meteo, EffetsDuTemps>> = {
  eclaircie: { pointe: 1, vueDebut: 160, vueFin: 600, voile: 0.6, couvert: 0, flocons: 0, traits: 0, vent: 0, neige: -1 / 40, verglas: 0 },
  neige: { pointe: 1, vueDebut: 110, vueFin: 480, voile: 0.65, couvert: 0.45, flocons: 1, traits: 0.2, vent: 0.12, neige: 1 / 70, verglas: 0 },
  'grosse-neige': { pointe: 0.88, vueDebut: 35, vueFin: 240, voile: 0.85, couvert: 0.8, flocons: 2.6, traits: 1, vent: 0.35, neige: 1 / 30, verglas: 0 },
  brouillard: { pointe: 1, vueDebut: 12, vueFin: 140, voile: 0.92, couvert: 0.75, flocons: 0.06, traits: 0, vent: 0, neige: -1 / 300, verglas: 0 },
  verglas: { pointe: 1, vueDebut: 160, vueFin: 600, voile: 0.6, couvert: 0.15, flocons: 0, traits: 0, vent: 0, neige: -1 / 120, verglas: 1 },
  vent: { pointe: 1, vueDebut: 140, vueFin: 560, voile: 0.62, couvert: 0.3, flocons: 0.5, traits: 0.5, vent: 1, neige: 1 / 250, verglas: 0 },
};

/** Le changement s'annonce cinq secondes avant. */
export const ANNONCE = 5 * PAS_PAR_SECONDE;
/** Le passage d'un temps à l'autre dure trois secondes. */
export const FONDU = 3 * PAS_PAR_SECONDE;
/** Entre deux changements : de vingt à quarante secondes de course. */
export const INTERVALLE = [20 * PAS_PAR_SECONDE, 40 * PAS_PAR_SECONDE] as const;
/** Le premier changement d'une étape : de dix à vingt secondes après son début. */
export const PREMIER = [10 * PAS_PAR_SECONDE, 20 * PAS_PAR_SECONDE] as const;
/** Sur la fin de l'étape 5 (cette part de sa longueur), la neige s'impose. */
export const FIN_EN_NEIGE = 0.72;
/** Plus aucun changement : un nombre de pas qu'aucune course n'atteint. */
const JAMAIS = 1e9;

/** Le hasard de la météo d'une étape : sa propre suite, tirée de la graine. */
export function hasardDeLaMeteo(graine: number, etape: number): number {
  return melange(graine, etape, 7);
}

function tirage(e: EtatDeLaRoute): number {
  e.hasardMeteo = pasDuHasard(e.hasardMeteo);
  return e.hasardMeteo / 4294967296;
}

/** Les pas avant le prochain changement, tirés entre `a` et `b`. */
function delai(e: EtatDeLaRoute, [a, b]: readonly [number, number]): number {
  return Math.round(a + (b - a) * tirage(e));
}

/** Le temps qui suivra : parmi ceux qui peuvent suivre et que l'étape permet ; jamais le même, jamais deux verglas de suite. */
export function prochaine(e: EtatDeLaRoute): Meteo {
  const permis = ETAPES[e.etape].meteos;
  let choix = SUITES[e.meteo].filter(([m]) => permis.includes(m) && m !== e.meteo);
  if (choix.length === 0) choix = permis.filter((m) => m !== e.meteo).map((m) => [m, 1] as const);
  if (choix.length === 0) return e.meteo;
  const total = choix.reduce((s, [, p]) => s + p, 0);
  let u = tirage(e) * total;
  for (const [m, p] of choix) {
    u -= p;
    if (u < 0) return m;
  }
  return choix[choix.length - 1][0];
}

/** Le début d'une étape (le départ, ou le changement d'année) : le temps de l'étape, sa suite, le premier changement. */
export function entrerDansLEtape(e: EtatDeLaRoute): void {
  const permis = ETAPES[e.etape].meteos;
  e.hasardMeteo = hasardDeLaMeteo(e.graine, e.etape);
  // Un temps que l'étape ne permet pas s'en va d'un coup, caché par l'éclat blanc du changement d'année.
  if (!permis.includes(e.meteo)) e.meteo = permis[0];
  e.suivante = null;
  e.fondu = 0;
  e.avantChangement = delai(e, PREMIER);
}

/** Ce qui arrive à la météo pendant un pas : rien, l'annonce, le début du changement, sa fin. */
export type EvenementDeLaMeteo = 'meteo-annoncee' | 'meteo' | null;

/**
 * Un pas de météo (pendant la course, et pendant un choc : le temps ne s'arrête pas). `part` : la part de l'étape faite.
 * `abrite` : la voiture est dans le tunnel (il n'y neige pas, la route y est sèche).
 */
export function avancerLaMeteo(e: EtatDeLaRoute, part: number, abrite: boolean): EvenementDeLaMeteo {
  let ev: EvenementDeLaMeteo = null;
  const derniere = e.etape === ETAPES.length - 1;
  if (e.fondu > 0) {
    e.fondu++;
    if (e.fondu > FONDU && e.suivante) {
      e.meteo = e.suivante;
      e.suivante = null;
      e.fondu = 0;
      e.avantChangement = derniere && part >= FIN_EN_NEIGE && e.meteo === 'neige' ? JAMAIS : delai(e, INTERVALLE);
    }
  } else {
    // La fin de l'étape 5 : la neige, annoncée comme les autres.
    if (derniere && part >= FIN_EN_NEIGE && e.suivante !== 'neige') {
      if (e.meteo === 'neige') {
        // Il neige déjà : il neigera jusqu'au bout, et le temps annoncé avant n'arrivera plus.
        e.avantChangement = JAMAIS;
        e.suivante = null;
      } else {
        e.suivante = 'neige';
        e.avantChangement = Math.min(e.avantChangement, ANNONCE);
        ev = 'meteo-annoncee';
      }
    }
    e.avantChangement--;
    if (e.suivante === null && e.avantChangement <= ANNONCE) {
      e.suivante = prochaine(e);
      ev = 'meteo-annoncee';
    }
    if (e.avantChangement <= 0 && e.suivante) {
      e.fondu = 1;
      ev = 'meteo';
    }
  }
  // La neige au sol : elle suit le temps (dans le tunnel, rien ne tombe, mais rien ne fond non plus).
  if (!abrite) e.neigeAuSol = Math.max(0, Math.min(1, e.neigeAuSol + effetsDuMoment(e).neige / PAS_PAR_SECONDE));
  return ev;
}

/** La part du fondu faite, de 0 à 1 (0 hors d'un changement). */
export function partDuFondu(e: EtatDeLaRoute): number {
  return e.fondu > 0 && e.suivante ? Math.min(1, e.fondu / FONDU) : 0;
}

/** Les effets du moment : ceux du temps qu'il fait, mêlés à ceux du temps qui vient pendant le fondu. */
export function effetsDuMoment(e: EtatDeLaRoute): EffetsDuTemps {
  const a = EFFETS[e.meteo];
  const f = partDuFondu(e);
  if (f <= 0 || !e.suivante) return a;
  const b = EFFETS[e.suivante];
  const m = (x: number, y: number) => x + (y - x) * f;
  return {
    pointe: m(a.pointe, b.pointe),
    vueDebut: m(a.vueDebut, b.vueDebut),
    vueFin: m(a.vueFin, b.vueFin),
    voile: m(a.voile, b.voile),
    couvert: m(a.couvert, b.couvert),
    flocons: m(a.flocons, b.flocons),
    traits: m(a.traits, b.traits),
    vent: m(a.vent, b.vent),
    neige: m(a.neige, b.neige),
    verglas: m(a.verglas, b.verglas),
  };
}

/** Combien le temps qui vient se voit déjà au loin, pendant l'annonce (de 0 à 1). */
export function partDeLAnnonce(e: EtatDeLaRoute): number {
  if (!e.suivante || e.fondu > 0) return 0;
  return Math.max(0, Math.min(1, 1 - e.avantChangement / ANNONCE));
}

/**
 * Le souffle du vent en ce moment, de −1 (vers la gauche) à 1 (vers la droite), déjà multiplié par sa force :
 * un sens qui tourne lentement, et des rafales. Le même nombre pousse la voiture, couche la neige et fait le bruit du vent.
 */
export function souffle(e: EtatDeLaRoute): number {
  const force = effetsDuMoment(e).vent;
  if (force <= 0) return 0;
  const t = e.pas / PAS_PAR_SECONDE;
  const g = e.graine % 1000;
  const sens = bruit(t * 0.04, g);
  const rafale = Math.max(0, bruit(t * 0.7, g + 1));
  return force * (0.45 * sens + 0.55 * Math.sign(sens) * Math.min(1, Math.abs(sens) * 4) * rafale);
}
