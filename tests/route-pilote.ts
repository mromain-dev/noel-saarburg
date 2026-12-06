/**
 * Les pilotes de test de la route : ils conduisent seuls, pour vérifier qu'une course se finit (ou non).
 */

import type { Conduite } from '../src/input/conduite';
import { CENTRIFUGE, DIRECTION, POINTE, adherence, avancer, pointe, traceEnCours, type Evenement } from '../src/route/conduite';
import type { EtatDeLaRoute } from '../src/route/etat';
import { courbureA, premierApres } from '../src/route/trace';

/** Où le pilote veut être : au milieu, ou à côté d'un tronc ou d'une congère qui vient. */
function cible(e: EtatDeLaRoute): number {
  const t = traceEnCours(e);
  const loin = e.z + Math.max(40, e.vitesse * 1.6);
  for (let i = premierApres(t.dangers, e.z - 5); i < t.dangers.length && t.dangers[i].z < loin; i++) {
    const d = t.dangers[i];
    if (d.type !== 'tronc' && d.type !== 'congere') continue;
    // Le côté le plus large.
    const gauche = d.x - d.largeur / 2 + 1;
    const droite = 1 - (d.x + d.largeur / 2);
    return droite > gauche ? (d.x + d.largeur / 2 + 1) / 2 : (d.x - d.largeur / 2 - 1) / 2;
  }
  return 0;
}

/** Le pilote simple : il vise le milieu de la route, compense le virage qui vient, lève le pied quand il ne tient plus. */
export function pilote(e: EtatDeLaRoute): Conduite {
  const t = traceEnCours(e);
  const allure = e.vitesse / POINTE;
  const adh = adherence(e);
  // Il regarde un peu devant : le virage qui arrive.
  const devant = courbureA(t, e.z + e.vitesse * 0.25);
  const ici = courbureA(t, e.z);
  const c = Math.abs(devant) > Math.abs(ici) ? devant : ici;
  const besoin = allure > 0.05 ? (c * allure * CENTRIFUGE) / (DIRECTION * adh) : 0;
  const volant = Math.max(-1, Math.min(1, besoin + (cible(e) - e.x) * 1.6));
  // Il lève le pied s'il n'a plus de volant pour tenir.
  const tropVite = Math.abs(besoin) > 0.92 && e.vitesse > pointe(e) * 0.5;
  return { volant, gaz: tropVite ? 0 : 1, frein: Math.abs(besoin) > 1.1 ? 0.5 : 0, radio: false };
}

/** Le pilote qui ne tourne jamais. */
export function piloteToutDroit(): Conduite {
  return { volant: 0, gaz: 1, frein: 0, radio: false };
}

/** Fait rouler `e` jusqu'à ce que `fin` soit vraie ou que `max` pas passent. Rend les événements, comptés. */
export function rouler(e: EtatDeLaRoute, qui: (e: EtatDeLaRoute) => Conduite, fin: (e: EtatDeLaRoute, ev: Evenement[]) => boolean, max = 50 * 60 * 15): Map<Evenement, number> {
  const comptes = new Map<Evenement, number>();
  for (let i = 0; i < max; i++) {
    const ev = avancer(e, qui(e));
    for (const x of ev) comptes.set(x, (comptes.get(x) ?? 0) + 1);
    if (fin(e, ev)) break;
  }
  return comptes;
}
