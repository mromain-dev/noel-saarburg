/**
 * La circulation de la route (docs/route.md, « Ce qu'on fait ») : les voitures qu'on double, celles qu'on croise,
 * le chasse-neige. On court contre la montre au milieu d'elles, pas contre elles.
 *
 * Les voitures naissent toujours hors de la vue : au-delà de la route dessinée (600 mètres), devant. Elles roulent
 * à leur vitesse, freinent derrière plus lent qu'elles, s'arrêtent au passage à niveau fermé. Leur modèle est celui
 * de l'année de l'étape ; au changement d'année, sous l'éclat blanc, elles disparaissent toutes.
 * La toucher coûte de la vitesse, jamais la partie : par l'arrière, on reste derrière elle, à sa vitesse ;
 * de côté, on est poussé ; de face, on perd plus de la moitié de sa vitesse et on est rejeté dans sa voie.
 *
 * Le hasard est à graine (`hasardCirculation`, repris à chaque étape) : la même course, conduite pareil, donne la même
 * circulation.
 */

import { PAS_PAR_SECONDE } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import { CHASSE_NEIGE, LONGUEUR_VOITURE, conduireLeChasseNeige, ligneDArret } from './dangers';
import type { EtatDeLaRoute, Vehicule } from './etat';
import { PARAMETRES_CONDUITE } from './physique';
import { PROFONDEUR } from './projection';
import { type Danger, ETAPES, TRONCON, type Trace } from './trace';

const DT = 1 / PAS_PAR_SECONDE;

/** La demi-largeur de la voiture de Peter, en demi-largeurs de route (0,9 m). */
export const DEMI_VOITURE = 0.22;
/** La longueur d'une voiture, celle de Peter comprise, en mètres (posée avec le passage à niveau, qui en a besoin). */
export { LONGUEUR_VOITURE };
/** La largeur d'une autre voiture, en demi-largeurs de route (1,8 m). */
export const LARGEUR_VOITURE = 0.45;

/** Les voitures naissent au-delà de la route dessinée, devant, à tant de mètres de Peter (plus un peu, au hasard). */
export const NAISSANCE = PROFONDEUR * TRONCON + 20;
const NAISSANCE_EN_PLUS = 60;
/** Elles s'en vont quand elles sont à tant de mètres derrière Peter, ou trop loin devant. */
const ADIEU_DERRIERE = 40;
const ADIEU_DEVANT = NAISSANCE + 300;
/** Le plus de véhicules à la fois. */
export const VEHICULES_MAX = 14;
/** Les vitesses de croisière, en m/s : dans notre sens (de 47 à 79 km/h), en face (de 54 à 86 km/h). */
export const VITESSE_MEME = [13, 22] as const;
export const VITESSE_FACE = [15, 24] as const;
/** La vitesse moyenne de celles d'en face : elles viennent même quand Peter est arrêté. */
const FACE_MOYENNE = (VITESSE_FACE[0] + VITESSE_FACE[1]) / 2;
/** Leur place dans leur voie, en demi-largeurs de route : un peu vers le milieu, sur une route enneigée. */
export const VOIE_MEME = [0.36, 0.58] as const;
export const VOIE_FACE = [-0.58, -0.36] as const;
/**
 * Le flot : la part des voitures par kilomètre des réglages de l'étape (`circulation`) qu'on rencontre vraiment,
 * par kilomètre fait. Réglé à l'œil et au pilote de test.
 */
export const FLOT = 0.55;
/** Par temps de neige, moins de monde sur la route : la neige au sol retire jusqu'à tant du flot. */
export const MOINS_PAR_LA_NEIGE = 0.4;
/** Deux voitures d'une même voie ne naissent pas à moins de tant de mètres. */
const ECART_A_LA_NAISSANCE = 40;
/** Une voiture suit celle de devant à partir de tant de mètres. */
const SUIVI = 22;
/** L'accélération et le freinage des autres, en m/s². */
const ACCELERATION = 3;
const FREIN = 7;
/** Après un contact, tant de pas avant qu'un autre compte. */
const CONTACT = 30;
/** À la fin, les voitures devant Peter se rangent à cette place (le bas-côté). */
const RANGEE = 1.45;

/** Le tirage de la circulation, de 0 à 1. */
function tirage(e: EtatDeLaRoute): number {
  e.hasardCirculation = pasDuHasard(e.hasardCirculation);
  return e.hasardCirculation / 4294967296;
}

/** Les mètres jusqu'à la prochaine voiture, pour `parKm` voitures par kilomètre (moins quand la neige tient). */
function intervalle(e: EtatDeLaRoute, parKm: number): number {
  if (parKm <= 0) return Number.POSITIVE_INFINITY;
  return (1000 / (parKm * FLOT * (1 - MOINS_PAR_LA_NEIGE * e.neigeAuSol))) * (0.5 + tirage(e));
}

/** Le sens d'un véhicule : 1 dans notre sens, −1 en face. */
export function sensDe(v: Vehicule): 1 | -1 {
  return v.croisiere >= 0 ? 1 : -1;
}

/** La largeur (en demi-largeurs de route) et la longueur (en mètres) d'un véhicule. */
export function tailleDe(v: Vehicule): { readonly largeur: number; readonly longueur: number } {
  return v.sorte === 'chasse-neige' ? TAILLE_DU_CHASSE_NEIGE : TAILLE_D_UNE_VOITURE;
}

/** Les deux tailles, faites une fois : `tailleDe` sert plusieurs fois par véhicule à chaque pas. */
const TAILLE_DU_CHASSE_NEIGE = { largeur: CHASSE_NEIGE.largeur, longueur: CHASSE_NEIGE.longueur } as const;
const TAILLE_D_UNE_VOITURE = { largeur: LARGEUR_VOITURE, longueur: LONGUEUR_VOITURE } as const;

/** Les chasse-neige du tracé, dans l'ordre, cherchés une fois par tracé (pas à chaque pas). */
const charruesDuTrace = new WeakMap<Trace, readonly Danger[]>();
function charruesDe(t: Trace): readonly Danger[] {
  let c = charruesDuTrace.get(t);
  if (!c) {
    c = t.dangers.filter((d) => d.type === 'chasse-neige');
    charruesDuTrace.set(t, c);
  }
  return c;
}

/** Le début d'une étape : la route est vide, la circulation reprend sa suite. */
export function entrerDansLaCirculation(e: EtatDeLaRoute): void {
  const r = ETAPES[e.etape];
  e.vehicules = [];
  e.hasardCirculation = melange(e.graine, e.etape, 8);
  e.avantMeme = intervalle(e, r.circulation.meme) * 0.5;
  e.avantFace = intervalle(e, r.circulation.face) * 0.5;
  e.chasseNeige = 0;
  e.passage = 'loin';
  e.passagePas = 0;
}

/** Après une défaite : la route se vide ; les chasse-neige déjà passés ne reviennent pas. */
export function reprendreLaCirculation(e: EtatDeLaRoute, t: Trace): void {
  const r = ETAPES[e.etape];
  e.vehicules = [];
  e.avantMeme = intervalle(e, r.circulation.meme) * 0.5;
  e.avantFace = intervalle(e, r.circulation.face) * 0.5;
  e.chasseNeige = t.dangers.filter((d) => d.type === 'chasse-neige' && d.z < e.z).length;
}

/** Fait naître une voiture au loin, dans un sens ; rend faux s'il n'y a pas la place. */
function naitre(e: EtatDeLaRoute, t: Trace, sens: 1 | -1): boolean {
  if (e.vehicules.length >= VEHICULES_MAX) return false;
  const z = e.z + NAISSANCE + NAISSANCE_EN_PLUS * tirage(e);
  if (z > t.longueur - 30) return false;
  if (e.vehicules.some((v) => sensDe(v) === sens && Math.abs(v.z - z) < ECART_A_LA_NAISSANCE)) return false;
  const voie = sens > 0 ? VOIE_MEME : VOIE_FACE;
  const vitesse = sens > 0 ? VITESSE_MEME : VITESSE_FACE;
  const croisiere = sens * (vitesse[0] + (vitesse[1] - vitesse[0]) * tirage(e));
  e.vehicules.push({
    sorte: 'voiture',
    z,
    x: voie[0] + (voie[1] - voie[0]) * tirage(e),
    v: croisiere,
    croisiere,
    // Une couleur d'une autre époque que celle de Peter.
    couleur: (e.etape + 1 + Math.floor(tirage(e) * 4)) % 5,
    annee: e.annee,
    contact: 0,
    suivi: 0,
    range: false,
  });
  return true;
}

/** Les deux véhicules se gênent de côté (avec un peu de marge). */
function seGenent(a: { x: number; largeur: number }, b: { x: number; largeur: number }, marge = 0.05): boolean {
  return Math.abs(a.x - b.x) < (a.largeur + b.largeur) / 2 + marge;
}

/**
 * Un pas de la circulation : les naissances (selon les mètres faits, `dz`), le chasse-neige qui sort,
 * chaque véhicule qui avance, suit, s'arrête au passage à niveau ; ceux qui sont loin s'en vont.
 */
export function avancerLaCirculation(e: EtatDeLaRoute, t: Trace, dz: number): void {
  const r = ETAPES[e.etape];
  // Les naissances.
  e.avantMeme -= dz;
  e.avantFace -= dz + FACE_MOYENNE * DT;
  // Derrière la voiture noire, plus personne ne naît dans notre sens : la route devant elle est à elle.
  if (e.avantMeme <= 0) e.avantMeme = !e.noire && naitre(e, t, 1) ? intervalle(e, r.circulation.meme) : 10;
  if (e.avantFace <= 0) e.avantFace = naitre(e, t, -1) ? intervalle(e, r.circulation.face) : 10;
  // Le chasse-neige sort de sa place quand Peter approche, jamais dans la vue.
  const charrues = charruesDe(t);
  while (e.chasseNeige < charrues.length && e.z >= charrues[e.chasseNeige].z - NAISSANCE) {
    const d = charrues[e.chasseNeige++];
    e.vehicules.push({
      sorte: 'chasse-neige',
      z: Math.max(d.z, e.z + NAISSANCE),
      x: CHASSE_NEIGE.x,
      v: CHASSE_NEIGE.vitesse,
      croisiere: CHASSE_NEIGE.vitesse,
      couleur: 0,
      annee: e.annee,
      contact: 0,
      suivi: 0,
      range: false,
    });
  }

  const peter = { x: e.x, largeur: 2 * DEMI_VOITURE };
  for (const v of e.vehicules) {
    const sens = sensDe(v);
    const moi = { x: v.x, largeur: tailleDe(v).largeur };
    let voulue = Math.abs(v.croisiere);
    let suiviDePres = false;
    // Celui de devant, dans le même sens et la même voie : on le suit.
    for (const w of e.vehicules) {
      if (w === v || sensDe(w) !== sens) continue;
      const ecart = sens * (w.z - v.z) - (sens > 0 ? tailleDe(v).longueur : tailleDe(w).longueur);
      if (ecart < -1 || !seGenent(moi, { x: w.x, largeur: tailleDe(w).largeur })) continue;
      if (ecart < SUIVI) voulue = Math.min(voulue, ecart < 4 ? Math.abs(w.v) * 0.5 : Math.abs(w.v));
    }
    // Peter devant une voiture de notre sens : elle reste derrière lui ; la voiture noire aussi.
    if (sens > 0) {
      const ecart = e.z - v.z - tailleDe(v).longueur;
      if (ecart > -1 && ecart < SUIVI && seGenent(moi, peter)) voulue = Math.min(voulue, ecart < 4 ? e.vitesse * 0.5 : e.vitesse);
      const n = e.noire;
      const ecartNoire = n ? n.z - v.z - tailleDe(v).longueur : -2;
      if (n && ecartNoire > -1 && ecartNoire < SUIVI && seGenent(moi, { x: n.x, largeur: LARGEUR_VOITURE }))
        voulue = Math.min(voulue, ecartNoire < 4 ? n.v * 0.5 : n.v);
      // La fin : ceux qui sont devant Peter se rangent sur le bas-côté et ralentissent, pour le laisser passer.
      if (e.mode === 'arrivee' && v.z > e.z - 2) {
        v.x = Math.min(RANGEE, v.x + 0.8 * DT);
        voulue = Math.min(voulue, 8);
      }
    }
    // Le chasse-neige : suivi de près par Peter ou par une voiture, il finit par se ranger.
    if (v.sorte === 'chasse-neige') {
      const derriere = (z: number, x: number, largeur: number) => {
        const ecart = v.z - z - LONGUEUR_VOITURE;
        return ecart > -2 && ecart < CHASSE_NEIGE.pres && seGenent(moi, { x, largeur }, 0.1);
      };
      suiviDePres = derriere(e.z, e.x, peter.largeur) || e.vehicules.some((w) => w !== v && sensDe(w) > 0 && derriere(w.z, w.x, LARGEUR_VOITURE));
      conduireLeChasseNeige(v, suiviDePres);
      voulue = Math.min(voulue, Math.abs(v.croisiere));
    }
    // Le passage à niveau fermé : on s'arrête avant la barrière.
    const ligne = ligneDArret(e, t, v.z, sens);
    if (ligne !== null) {
      const reste = Math.max(0, sens * (ligne - v.z));
      voulue = Math.min(voulue, Math.sqrt(2 * FREIN * reste));
      if (reste < 0.3) {
        voulue = 0;
        v.v = 0;
      }
    }
    // Accélérer ou freiner vers la vitesse voulue.
    const actuelle = Math.abs(v.v);
    const nouvelle = voulue > actuelle ? Math.min(voulue, actuelle + ACCELERATION * DT) : Math.max(voulue, actuelle - FREIN * DT);
    v.v = sens * nouvelle;
    v.z += v.v * DT;
    if (ligne !== null && sens * (v.z - ligne) > 0) v.z = ligne;
    if (v.contact > 0) v.contact--;
  }
  // Ceux qui sont loin s'en vont : la liste se resserre sur place, dans le même ordre.
  const vs = e.vehicules;
  let garde = 0;
  for (let i = 0; i < vs.length; i++) {
    const v = vs[i];
    if (v.z > e.z - ADIEU_DERRIERE && v.z < e.z + ADIEU_DEVANT && v.z < t.longueur + 60) vs[garde++] = v;
  }
  vs.length = garde;
}

/**
 * La voiture de Peter touche-t-elle un véhicule ? Si oui, on la sépare de lui : par l'arrière, elle reste derrière,
 * à sa vitesse ; de côté, elle est poussée ; de face, elle perd plus de la moitié de sa vitesse et est rejetée vers
 * sa voie. Rend vrai pour un nouveau contact (le bruit, la manette qui tremble).
 */
export function toucherLesVehicules(e: EtatDeLaRoute): boolean {
  let nouveau = false;
  const longueurContact = 3.2;
  for (const v of e.vehicules) {
    const { largeur, longueur } = tailleDe(v);
    const lx = (largeur / 2 + DEMI_VOITURE) * 0.82;
    const lenV = Math.min(longueur, v.sorte === 'chasse-neige' ? longueur * 0.85 : longueurContact);
    // Peter occupe [z, z + longueurContact] ; un véhicule, [z, z + lenV] (tolérance arcade de frôlement).
    if (!(e.z < v.z + lenV && v.z < e.z + longueurContact) || Math.abs(e.x - v.x) >= lx) continue;
    if (sensDe(v) > 0) {
      if (e.z < v.z) {
        // Par l'arrière : derrière lui, à sa vitesse (un peu moins).
        e.z = v.z - LONGUEUR_VOITURE;
        e.vitesse = Math.min(e.vitesse, Math.max(0, v.v * 0.8));
        e.tassement = Math.min(1, e.tassement + 0.55);
        if (Math.abs(e.x - v.x) > 0.15) e.vx += Math.sign(e.x - v.x) * 1.4;
      } else {
        // De côté : poussé hors de lui avec rebond latéral.
        const cote = e.x >= v.x ? 1 : -1;
        e.x = v.x + cote * (lx + 0.01);
        e.vitesse *= 0.92;
        e.vx = cote * Math.max(Math.abs(e.vx) * 0.6, 1.5);
        e.cap = Math.max(-PARAMETRES_CONDUITE.capMax, Math.min(PARAMETRES_CONDUITE.capMax, e.cap + cote * 0.12));
        e.derive = Math.max(-1, Math.min(1, e.derive - cote * 0.35));
        e.tassement = Math.min(1, e.tassement + 0.4);
      }
    } else {
      // De face : la vitesse tombe, Peter est rejeté vers sa voie, l'autre vers son bas-côté.
      e.vitesse *= 0.4;
      e.x = v.x + lx + 0.02;
      v.x = Math.max(-1.3, v.x - 0.3);
      e.vx = Math.max(e.vx, 2.0);
      e.cap = Math.min(PARAMETRES_CONDUITE.capMax, e.cap + 0.16);
      e.derive = Math.min(1, e.derive + 0.5);
      e.tassement = Math.min(1, e.tassement + 0.85);
    }
    if (v.contact === 0) nouveau = true;
    v.contact = CONTACT;
  }
  return nouveau;
}
