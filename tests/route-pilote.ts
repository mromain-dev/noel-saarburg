/**
 * Les pilotes de test de la route : ils conduisent seuls, pour vérifier qu'une course se finit (ou non).
 */

import type { Conduite } from '../src/input/conduite';
import { DEMI_VOITURE, LONGUEUR_VOITURE, sensDe, tailleDe } from '../src/route/circulation';
import { CENTRIFUGE, DIRECTION, FREIN, POINTE, adherence, avancer, pointe, traceEnCours, type Evenement } from '../src/route/conduite';
import { PASSAGE, barrieresBaissees, entreLesBarrieres, passageANiveau, railsDe } from '../src/route/dangers';
import type { EtatDeLaRoute } from '../src/route/etat';
import { courbureA, premierApres } from '../src/route/trace';

/** La marge que le pilote garde de côté avec un véhicule, en demi-largeurs de route. */
const MARGE = 0.1;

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

/**
 * Ce que le pilote fait de la circulation et du passage à niveau : la place où il veut être, et la vitesse
 * qu'il ne veut pas dépasser. Il double à gauche si rien ne vient en face, sinon à droite s'il y a la place,
 * sinon il suit ; il s'écarte de ce qui vient en face ; il s'arrête au passage à niveau s'il ne peut pas passer à temps.
 */
/** La place x est libre de ce qui ne bouge pas (un tronc, une congère, un objet dur du bord) sur `jusqua` mètres. */
function libreDuDecor(e: EtatDeLaRoute, x: number, jusqua: number): boolean {
  if (Math.abs(x) > 1.08) return false;
  const t = traceEnCours(e);
  for (let i = premierApres(t.dangers, e.z - 5); i < t.dangers.length && t.dangers[i].z < e.z + jusqua; i++) {
    const d = t.dangers[i];
    if ((d.type === 'tronc' || d.type === 'congere') && d.z + d.longueur > e.z && Math.abs(d.x - x) < d.largeur / 2 + DEMI_VOITURE + MARGE) return false;
  }
  for (let i = premierApres(t.bord, e.z); i < t.bord.length && t.bord[i].z < e.z + jusqua; i++) {
    const o = t.bord[i];
    if (o.dur && Math.abs(o.x - x) < o.largeur / 2 + DEMI_VOITURE + MARGE) return false;
  }
  return true;
}

/** Rien ne vient en face à la place x pendant `secondes`. */
function libreEnFace(e: EtatDeLaRoute, x: number, secondes: number, vitesse: number): boolean {
  return !e.vehicules.some(
    (w) =>
      sensDe(w) < 0 &&
      w.z > e.z - 10 &&
      w.z - e.z < (vitesse + Math.abs(w.v)) * secondes + 15 &&
      Math.abs(w.x - x) < tailleDe(w).largeur / 2 + DEMI_VOITURE + MARGE,
  );
}

/** Le pilote suit la voiture noire à tant de mètres au moins. */
const SUIVRE_LA_NOIRE = 20;

export function plan(e: EtatDeLaRoute, x0: number): { x: number; limite: number; arret: number | null } {
  let x = x0;
  let limite = Number.POSITIVE_INFINITY;
  let arret: number | null = null;
  // Devant : plus d'à moitié devant lui (celles d'à côté, il les sent au contact).
  const devant = e.vehicules.filter((v) => sensDe(v) > 0 && v.z > e.z + 2).sort((a, b) => a.z - b.z);
  for (const v of devant) {
    const { largeur, longueur } = tailleDe(v);
    const ecart = v.z - (e.z + LONGUEUR_VOITURE);
    if (ecart > Math.max(25, (e.vitesse - v.v) * 2.5 + 15)) break;
    // Le contact, et la place visée pour passer : un peu plus loin, pour ne pas hésiter sur le bord.
    const contact = largeur / 2 + DEMI_VOITURE;
    const lx = contact + MARGE;
    if (Math.abs(x - v.x) >= contact + MARGE / 2) continue;
    // Le temps d'être passé devant lui : il accélère pour doubler.
    const vitesse = Math.max(e.vitesse, 30);
    const rel = Math.max(6, vitesse - v.v);
    const passe = (Math.max(0, ecart) + longueur + LONGUEUR_VOITURE + 4) / rel;
    const chemin = Math.max(0, ecart) + longueur + vitesse * 1.5;
    const gauche = v.x - lx;
    const droite = v.x + lx;
    const gaucheLibre = libreDuDecor(e, gauche, chemin) && libreEnFace(e, gauche, passe + 1, vitesse);
    // À droite seulement s'il reste sur la chaussée : sur l'accotement, il ne passerait pas.
    const droiteLibre = droite <= 1 - DEMI_VOITURE && libreDuDecor(e, droite, chemin);
    // Déjà d'un côté : il y reste tant que c'est libre (il ne change pas d'idée en plein dépassement).
    const dejaAGauche = e.x < v.x - contact * 0.5;
    const dejaADroite = e.x > v.x + contact * 0.5;
    if (dejaADroite && droiteLibre) x = droite;
    else if (dejaAGauche && gaucheLibre) x = gauche;
    else if (gaucheLibre) x = gauche;
    else if (droiteLibre) x = droite;
    else {
      limite = Math.min(limite, ecart < 8 ? v.v * 0.8 : v.v + ecart * 0.4);
      continue;
    }
    // Encore dans sa voie : il ne s'approche pas plus vite qu'il ne pourrait freiner derrière lui.
    if (Math.abs(e.x - v.x) < contact + 0.01) limite = Math.min(limite, v.v + Math.sqrt(2 * 10 * Math.max(0, ecart - 1.5)));
  }
  // Ce qui vient en face, sur son chemin : il s'écarte vers sa droite.
  for (const w of e.vehicules) {
    if (sensDe(w) > 0 || w.z < e.z - 2 || w.z - e.z > (e.vitesse + Math.abs(w.v)) * 2 + 15) continue;
    const lx = tailleDe(w).largeur / 2 + DEMI_VOITURE + MARGE;
    // Un peu plus loin que le bord : le vent le pousse.
    if (Math.abs(x - w.x) < lx) x = w.x + lx + 0.05;
  }
  // Le passage à niveau : il passe si son nez entre sous la première barrière avant qu'elle tombe, sinon il s'arrête.
  const p = passageANiveau(traceEnCours(e));
  if (p) {
    const rails = railsDe(p);
    const barriere = rails - PASSAGE.barriere;
    const nez = e.z + LONGUEUR_VOITURE;
    if (nez < barriere && !entreLesBarrieres(e.z, rails)) {
      let arreter = barrieresBaissees(e) || e.passage === 'fermee' || e.passage === 'train';
      if (e.passage === 'alerte') {
        // La barrière attend la voiture qui arrive sous elle pendant la moitié de sa descente.
        const reste = Math.max(0, PASSAGE.alerte - e.passagePas) / 50 + PASSAGE.baisse / 2 / 50;
        const entrer = (barriere + 0.2 - nez) / Math.max(1, e.vitesse);
        // Il passe s'il entre à temps ; sinon il s'arrête s'il le peut ; trop près pour s'arrêter, il passe, à fond.
        const freinage = (e.vitesse * e.vitesse) / (2 * FREIN * 0.8);
        arreter = entrer > reste - 0.3 && freinage < barriere - 1 - nez;
      }
      if (arreter) arret = Math.max(0, barriere - 0.8 - nez);
    }
  }
  // La voiture noire : il la suit sans la coller (elle accélère quand on la serre), sans chercher à la doubler.
  if (e.noire) {
    const ecart = e.noire.z - e.z - LONGUEUR_VOITURE;
    limite = Math.min(limite, e.noire.v + Math.sqrt(2 * 8 * Math.max(0, ecart - SUIVRE_LA_NOIRE)));
  }
  return { x, limite, arret };
}

/** Le pilote simple : il vise le milieu de la route, compense le virage qui vient, lève le pied quand il ne tient plus. */
export function pilote(e: EtatDeLaRoute): Conduite {
  const t = traceEnCours(e);
  const allure = e.vitesse / POINTE;
  const adh = adherence(e);
  // Il regarde un peu devant : le virage qui arrive.
  const devant = courbureA(t, e.z + e.vitesse * 0.3);
  const ici = courbureA(t, e.z);
  const c = Math.abs(devant) > Math.abs(ici) ? devant : ici;
  const besoin = allure > 0.05 ? (c * allure * CENTRIFUGE) / (DIRECTION * adh) : 0;
  const { x, limite, arret } = plan(e, cible(e));
  const volant = Math.max(-1, Math.min(1, besoin + (x - e.x) * 1.6 - e.vx * 0.45 - e.cap * 1.4));
  // Il lève le pied s'il n'a plus de volant pour tenir, ou derrière plus lent que lui.
  const tropVite = Math.abs(besoin) > 0.92 && e.vitesse > pointe(e) * 0.5;
  const retenu = e.vitesse > limite;
  let freine = Math.abs(besoin) > 1.1 ? 0.5 : e.vitesse > limite + 2 ? Math.min(1, (e.vitesse - limite) / 6) : 0;
  // Une ligne d'arrêt : il freine juste ce qu'il faut pour s'arrêter dessus.
  let arrete = false;
  if (arret !== null) {
    const ralentir = (e.vitesse * e.vitesse) / (2 * Math.max(0.3, arret));
    arrete = ralentir > 2 || arret < 2;
    if (ralentir > 2) freine = Math.max(freine, Math.min(1, (ralentir / FREIN) * 1.2));
  }
  return { volant, gaz: tropVite || retenu || arrete ? 0 : 1, frein: freine, radio: false };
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
