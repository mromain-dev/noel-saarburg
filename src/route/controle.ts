/**
 * Les points de contrôle (docs/route.md, « Ce qu'on fait ») : chacun rend du temps ; le dernier de l'étape fait reculer
 * l'année de dix ans et change la voiture de Peter, dans un éclat blanc ; le dernier de la course mène à la fin
 * (un peu avant le bout de la dernière étape : la voiture noire, la grande maison, `poursuite.ts`).
 */

import { entrerDansLaCirculation } from './circulation';
import { type EtatDeLaRoute, PAS_PAR_SECONDE } from './etat';
import { entrerDansLEtape } from './meteo';
import { ETAPES, type Trace } from './trace';

/** La durée de l'éclat blanc quand l'année change, en pas. */
export const DUREE_DE_L_ECLAT = 25;

/** Ce que les points de contrôle font arriver. `bout` : le bout d'une étape courue seule, la route se fige. */
export type EvenementDuControle = 'controle' | 'annee' | 'arrivee' | 'bout';

/**
 * Les points de contrôle passés à ce pas. Rend les événements, dans l'ordre ; après `annee`, la voiture est au début
 * de l'étape suivante ; après `arrivee`, la course est finie (mode `arrivee`) ; après `bout`, l'étape courue seule
 * est finie (mode `bout`).
 */
export function passerLesControles(e: EtatDeLaRoute, t: Trace): EvenementDuControle[] {
  const ev: EvenementDuControle[] = [];
  const r = ETAPES[e.etape];
  while (e.controles < t.controles.length && e.z >= t.controles[e.controles]) {
    e.controles++;
    ev.push('controle');
    if (e.controles < t.controles.length) {
      e.temps += r.temps.parControle * PAS_PAR_SECONDE;
      continue;
    }
    // Le dernier de l'étape : l'année recule, ou c'est la fin.
    if (e.etape >= ETAPES.length - 1) {
      // La fin se joue toute seule (`poursuite.ts`).
      e.mode = 'arrivee';
      e.attente = 0;
      e.finPas = -1;
      ev.push('arrivee');
      return ev;
    }
    // Une étape courue seule s'arrête là : l'éclat blanc monte et reste, la route se fige, puis le fil reprend la main
    // (`etape-finie`, conduite.ts). L'année ne recule pas ici : l'étape suivante la reculera à son départ.
    if (e.uneSeule) {
      e.mode = 'bout';
      e.attente = DUREE_DE_L_ECLAT;
      e.eclat = DUREE_DE_L_ECLAT;
      ev.push('bout');
      return ev;
    }
    e.z -= t.longueur;
    e.etape++;
    e.controles = 0;
    e.annee = ETAPES[e.etape].annee;
    // Chaque étape a son propre temps : le reste de la précédente ne se garde pas, la tension revient à chaque décennie.
    e.temps = ETAPES[e.etape].temps.depart * PAS_PAR_SECONDE;
    e.eclat = DUREE_DE_L_ECLAT;
    entrerDansLEtape(e);
    // Sous l'éclat blanc, les voitures de l'autre époque disparaissent.
    entrerDansLaCirculation(e);
    ev.push('annee');
    break;
  }
  return ev;
}
