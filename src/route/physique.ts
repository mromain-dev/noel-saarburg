/**
 * Le moteur physique de la route : boîte à cinq rapports, courbe de couple et turbo, inertie latérale et dérive
 * contrôlable au contre-braquage, freinage lié à l'adhérence, relief vertical avec délestage et sauts sur crêtes,
 * suspension et vibreur de bord de route. Sans Phaser, par pas fixes de 1/50 s.
 *
 * Toutes les constantes sont nommées en tête, avec leur unité.
 */

import type { Conduite } from '../input/conduite';
import { DEMI_VOITURE } from './circulation';
import { type EtatDeLaRoute, PAS_PAR_SECONDE } from './etat';
import { RALENTI } from './musique';
import { type Trace, altitudeA, courbureA, penteA } from './trace';

/** La durée d'un pas, en secondes. */
export const DT = 1 / PAS_PAR_SECONDE;

/** La vitesse de pointe sur route sèche, en m/s (165 km/h). */
export const POINTE = 46;
/** L'accélération à l'arrêt, en m/s² ; elle baisse avec la vitesse (`ESSOUFFLEMENT`). */
export const ACCELERATION = 10;
/** La part de l'accélération perdue à la vitesse de pointe. */
export const ESSOUFFLEMENT = 0.75;
/** Le ralentissement sans gaz, en m/s². */
export const FROTTEMENT = 2;
/** Le freinage maximal sur route sèche, en m/s². */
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
/** Dans le tunnel et sur le pont, les parois : la voiture les frotte et ralentit. */
export const PAROI = 1.05;
/** Le frottement contre une paroi, en m/s². */
export const FREIN_PAROI = 10;
/** La poussée du vent à pleine rafale, en demi-largeurs de route par seconde (lancée ; à l'arrêt, rien). */
export const POUSSEE_DU_VENT = 0.35;

/** La boîte à cinq rapports : part de la pointe atteinte au régime maximal de chaque rapport. */
export const V_MAX_RAPPORT = [0.22, 0.42, 0.63, 0.83, 1.0] as const;
/** Seuils de montée de rapport, en part de la pointe en cours. */
export const V_MONTEE = [0.205, 0.395, 0.595, 0.79] as const;
/** Seuils de rétrogradage, avec hystérésis pour éviter tout pompage. */
export const V_DESCENTE = [0.15, 0.32, 0.51, 0.71] as const;
/** Démultiplication de la poussée moteur selon le rapport engagé. */
export const MULTIPLICATEUR_RAPPORT = [2.2, 1.58, 1.22, 0.94, 0.74] as const;
/** Coupure brève à l'embrayage lors du passage de rapport, en pas fixes. */
export const DUREE_MONTEE = 4;
export const DUREE_DESCENTE = 2;

/** Le couple de base en m/s², le gain du turbo en pleine charge, et sa vitesse de réponse (par seconde). */
export const COUPLE_BASE = 7.6;
export const BONUS_TURBO = 0.24;
export const TURBO_MONTEE = 1.6;
export const TURBO_DESCENTE = 2.8;

/** L'adhérence motrice maximale sur route sèche (m/s²), traînée aérodynamique (m/s² à POINTE), roulement et frein moteur. */
export const TRACTION_MAX = 17.5;
export const TRAINEE_AERO = 2.6;
export const ROULEMENT = 0.7;
export const FREIN_MOTEUR = 1.1;
/** Freinage dû à la dérive, au bourrelet du bord et à la neige épaisse hors piste (m/s²). */
export const FREIN_DERAPAGE = 3.8;
export const FREIN_BORD = 1.6;
export const FREIN_HORS_NEIGE = 22;

/** La dynamique latérale : raideur de maintien du cap, rappel, seuil de dérive et contre-braquage. */
export const RAIDEUR = 9.0;
export const RAIDEUR_MIN = 0.8;
export const RAPPEL_VOLANT = 1.25;
export const SEUIL_GLISSE = 1.25;
export const DERIVE_MONTEE = 4.2;
export const DERIVE_RETOUR = 3.2;
export const CONTRE_BRAQUAGE = 2.2;
export const EXPOSANT_VITESSE = 0.72;
export const GAIN_VITESSE = 1.06;
/** Demi-largeur au-delà de laquelle les roues extérieures mordent le bourrelet du bord. */
export const BORD_VIBRE = 0.92;

/** Le relief vertical, les sauts sur crêtes et la suspension ressort-amortisseur. */
export const GRAVITE_SAUT = 4.5;
export const VITESSE_SAUT_MIN = 24;
export const HAUTEUR_SAUT_MAX = 1.2;
export const FENETRE_PENTE = 6;
export const RESSORT_K = 90;
export const RESSORT_C = 14;

/** Événements émis par le moteur physique. */
export type EvenementPhysique = 'derape' | 'sort' | 'frole' | 'rapport' | 'saut' | 'atterrit';

/** Résultat d'un pas de physique horizontale et mécanique (avant le test d'impact et la suspension). */
export interface ResultatPhysique {
  v: number;
  accel: number;
  chargeSol: number;
  ev: EvenementPhysique[];
}

const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Courbe de couple moteur selon le régime (de RALENTI à 1) : plus pleine à mi-régime. */
export function courbeCouple(r: number): number {
  const u = borne((r - 0.15) / 0.85, 0, 1);
  return 0.72 + 0.28 * Math.sin(Math.PI * u);
}

/** Régime des roues ramené au rapport engagé (de RALENTI à 1). */
export function regimeDeRoues(v: number, p: number, rapport: number): number {
  const r = borne(rapport, 1, 5);
  const cible = p * V_MAX_RAPPORT[r - 1];
  return borne(RALENTI + (1 - RALENTI) * (Math.abs(v) / Math.max(1, cible)), RALENTI, 1);
}

/** Courbure verticale lissée du tracé en `z` (m⁻¹ : négative sur une crête, positive dans un creux). */
export function courbureVerticaleA(t: Trace, z: number): number {
  const z0 = Math.max(0, z - FENETRE_PENTE);
  const z1 = Math.min(t.longueur, z + FENETRE_PENTE);
  const d0 = Math.max(0.5, z - z0);
  const d1 = Math.max(0.5, z1 - z);
  const pAvant = (altitudeA(t, z) - altitudeA(t, z0)) / d0;
  const pApres = (altitudeA(t, z1) - altitudeA(t, z)) / d1;
  return (pApres - pAvant) / ((d0 + d1) / 2);
}

/** Remet à zéro les états dynamiques après un choc ou une reprise. */
export function reinitialiserLaPhysique(e: EtatDeLaRoute): void {
  e.volant = 0;
  e.penche = 0;
  e.glisse = 0;
  e.derape = false;
  e.hors = false;
  e.vx = 0;
  e.derive = 0;
  e.rapport = 1;
  e.regime = RALENTI;
  e.passageRapport = 0;
  e.turbo = 0;
  e.patinage = 0;
  e.freine = 0;
  e.hauteur = 0;
  e.vy = 0;
  e.tassement = 0;
  e.vTassement = 0;
  e.vibre = false;
}

/**
 * Un pas de physique mécanique et latérale en course : boîte à cinq rapports, turbo, patinage, vitesse longitudinale,
 * inertie latérale, dérive contrôlable et contact avec les parois. Rend la vitesse et la charge verticale du pas.
 */
export function pasPhysique(
  e: EtatDeLaRoute,
  t: Trace,
  c: Conduite,
  p: number,
  adh: number,
  ventSouffle: number,
  surParoi: boolean,
): ResultatPhysique {
  const ev: EvenementPhysique[] = [];
  const hors = Math.abs(e.x) > 1 + DEMI_VOITURE * 0.5;
  const vibre = !hors && Math.abs(e.x) > BORD_VIBRE;
  e.vibre = vibre;
  e.freine = c.frein;

  const vAvant = e.vitesse;
  const enLAir = e.hauteur > 0;
  const adhEff = enLAir ? 0 : adh * (hors ? 0.75 : 1);
  const chargeSol = enLAir ? 0 : borne(1 + (courbureVerticaleA(t, e.z) * vAvant * vAvant) / GRAVITE_SAUT, 0, 1.45);

  // Boîte automatique à cinq rapports avec hystérésis et coupure courte à l'embrayage.
  if (e.passageRapport > 0) e.passageRapport--;
  if (!enLAir && e.passageRapport === 0) {
    if (e.rapport < 5 && c.gaz > 0.2 && ((e.patinage < 0.35 && vAvant >= p * V_MONTEE[e.rapport - 1]) || vAvant >= p * V_MAX_RAPPORT[e.rapport - 1])) {
      e.rapport++;
      e.passageRapport = DUREE_MONTEE;
      ev.push('rapport');
    } else if (e.rapport > 1 && vAvant <= p * (V_DESCENTE[e.rapport - 2] + (c.gaz > 0.8 ? 0.04 : 0))) {
      e.rapport--;
      e.passageRapport = DUREE_DESCENTE;
      ev.push('rapport');
    }
  }

  // Turbo : charge progressive sous les gaz et à haut régime, retenue au changement de rapport.
  if (e.passageRapport > 0) {
    e.turbo = Math.max(e.turbo * 0.92, e.turbo - (0.15 * e.turbo) / DUREE_MONTEE);
  } else if (c.gaz > 0.2 && e.regime > 0.42) {
    e.turbo = Math.min(1, e.turbo + TURBO_MONTEE * c.gaz * DT);
  } else {
    e.turbo = Math.max(0, e.turbo - TURBO_DESCENTE * (1 + c.frein) * DT);
  }

  // Direction : le volant de la voiture suit le joueur, avec rappel plus vif au relâcher et au contre-braquage.
  let reaction = REACTION * adh + REACTION_GLACE * (1 - adh);
  if (c.volant === 0 || c.volant * e.volant < 0) reaction = Math.min(1, reaction * RAPPEL_VOLANT);
  e.volant += (c.volant - e.volant) * reaction;
  e.penche += borne(e.volant - e.penche, -PENCHE_PAR_PAS, PENCHE_PAR_PAS);

  // Poussée moteur et patinage des roues motrices.
  const mult = MULTIPLICATEUR_RAPPORT[e.rapport - 1];
  const couple = COUPLE_BASE * mult * courbeCouple(e.regime) * (1 + BONUS_TURBO * e.turbo);
  const gazEff = c.gaz > 0 && c.gaz < 1 && vAvant >= p * c.gaz ? 0 : c.gaz;
  const forceDemandee = couple * gazEff * (e.passageRapport > 0 ? 0.15 : 1);
  const traction = TRACTION_MAX * adhEff;
  let force = forceDemandee;
  let patinageCible = 0;
  if (!enLAir && forceDemandee > traction && traction >= 0) {
    force = traction;
    patinageCible = borne((forceDemandee - traction) / Math.max(2, forceDemandee), 0, 1);
  }
  e.patinage += (patinageCible - e.patinage) * 0.35;

  // Régime moteur : libre dans les airs, lié aux roues et au patinage au sol.
  if (enLAir) {
    if (c.gaz > 0.1) e.regime = Math.min(1, e.regime + 1.8 * c.gaz * DT);
    else e.regime = Math.max(RALENTI, e.regime - 1.2 * DT);
  } else {
    const cibleRegime = Math.min(1, regimeDeRoues(vAvant, p, e.rapport) + 0.22 * e.patinage);
    e.regime += (cibleRegime - e.regime) * (e.passageRapport > 0 ? 0.25 : 0.38);
  }

  // Dynamique latérale, dérive de l'arrière et contre-braquage.
  const allure = vAvant / POINTE;
  const courbure = courbureA(t, e.z);
  const facteurVitesse = vAvant <= 0.1 ? 0 : Math.min(1, Math.pow(allure, EXPOSANT_VITESSE) * GAIN_VITESSE);

  if (enLAir) {
    // En vol, les pneus ne guident plus mais la route continue de tourner sous la voiture.
    e.vx = borne(e.vx - courbure * allure * allure * CENTRIFUGE * 2.2 * DT, -4.5, 4.5);
  } else {
    const adhLat = adh * (hors ? 0.75 : 1) * borne(chargeSol, 0.25, 1.2);
    const transfert = 1 + 0.12 * c.frein * Math.min(1, adhLat);
    const aDirection = e.volant * DIRECTION * facteurVitesse * adhLat * transfert * RAIDEUR;
    const aCentrifuge = -courbure * allure * allure * CENTRIFUGE * RAIDEUR;
    const aVent = ventSouffle * POUSSEE_DU_VENT * Math.min(1, vAvant / 10) * RAIDEUR;
    const amorti = (RAIDEUR_MIN + (RAIDEUR - RAIDEUR_MIN) * adhLat) * (1 - 0.32 * Math.abs(e.derive));
    e.vx += (aDirection + aCentrifuge + aVent - e.vx * amorti) * DT;
    e.vx = borne(e.vx, -4.5, 4.5);
  }
  e.x += e.vx * DT;

  const pousse = courbure * allure * allure * CENTRIFUGE;
  if (!enLAir && vAvant > 8) {
    const contreBraque = c.volant * e.derive < -0.05;
    const vitesseLat = e.volant * DIRECTION * facteurVitesse;
    const demande =
      Math.abs(vitesseLat - e.vx) +
      Math.abs(vitesseLat) * 0.75 +
      Math.abs(pousse) * 0.55 +
      c.frein * Math.abs(e.volant) * 0.85 * allure +
      e.patinage * Math.abs(e.volant) * 0.6;
    const limite = SEUIL_GLISSE * adh * (1 - 0.15 * c.frein);
    if (!contreBraque && demande > limite) {
      const moment =
        Math.abs(e.volant) > 0.1
          ? vitesseLat - e.vx * 0.5
          : -pousse - e.vx * 0.5;
      const dir = moment !== 0 ? Math.sign(moment) : Math.sign(e.volant || -pousse);
      const cibleDerive = borne(dir * Math.min(1, (demande - limite) / 1.0), -1, 1);
      e.derive += borne(cibleDerive - e.derive, -DERIVE_MONTEE * DT, DERIVE_MONTEE * DT);
    } else {
      const rappel = DERIVE_RETOUR * (contreBraque ? CONTRE_BRAQUAGE : 1) * DT;
      e.derive += borne(-e.derive, -rappel, rappel);
    }
  } else if (!enLAir) {
    const rappel = DERIVE_RETOUR * DT;
    e.derive += borne(-e.derive, -rappel, rappel);
  }

  e.glisse = Math.min(
    1,
    Math.max(Math.abs(e.derive), Math.abs(c.volant - e.volant) * (1 - adh) * 2 + Math.max(0, Math.abs(pousse) - DIRECTION * allure * adh * 0.8)),
  );
  const derape = e.glisse > 0.3 && !hors && !enLAir;
  if (derape && !e.derape) ev.push('derape');
  e.derape = derape;

  // Vitesse longitudinale.
  let v = vAvant;
  const trainee = TRAINEE_AERO * allure * allure;
  if (enLAir) {
    v -= trainee * DT;
  } else {
    const freinMoteur = c.gaz < 0.1 ? FREIN_MOTEUR : 0;
    const freinage = FREIN * c.frein * (0.45 + 0.55 * adh);
    const freinDerive = FREIN_DERAPAGE * e.glisse * allure;
    const freinBord = vibre ? FREIN_BORD : 0;
    const gravite = PENTE * penteA(t, e.z);
    if (hors && v > p * POINTE_HORS) {
      v -= (trainee + freinage + gravite) * DT;
      const freinNeige = FREIN_HORS_NEIGE * (1 + 0.35 * Math.min(1, Math.abs(e.x) - 1.1));
      v = Math.max(p * POINTE_HORS, v - freinNeige * DT);
    } else {
      v += (force - trainee - ROULEMENT - freinMoteur - freinage - freinDerive - freinBord - gravite) * DT;
    }
  }

  // Parois du tunnel et du pont : frottement et rebond vers l'intérieur.
  if (surParoi && Math.abs(e.x) > PAROI - DEMI_VOITURE) {
    const cote = Math.sign(e.x);
    e.x = cote * (PAROI - DEMI_VOITURE);
    e.vx = -cote * Math.max(0.5, Math.abs(e.vx) * 0.45);
    e.tassement = Math.min(1, e.tassement + 0.35);
    v = Math.max(0, v - FREIN_PAROI * DT);
    if (e.pas % 10 === 0) ev.push('frole');
  }
  if (Math.abs(e.x) >= X_MAX) {
    const cote = Math.sign(e.x);
    e.x = cote * X_MAX;
    if (e.vx * cote > 0) e.vx = 0;
  }

  v = borne(v, 0, p);
  const horsApres = Math.abs(e.x) > 1 + DEMI_VOITURE * 0.5;
  e.vibre = !horsApres && Math.abs(e.x) > BORD_VIBRE;
  if (horsApres && !e.hors) ev.push('sort');
  e.hors = horsApres;

  return { v, accel: (v - vAvant) / DT, chargeSol, ev };
}

/**
 * Avance le relief vertical (délestage, saut sur crête et atterrissage) et la suspension ressort-amortisseur
 * une fois le déplacement `z0 -> z1` validé.
 */
export function avancerLaSuspension(
  e: EtatDeLaRoute,
  t: Trace,
  z0: number,
  z1: number,
  v: number,
  accel: number,
  chargeSol: number,
  ev: EvenementPhysique[],
): void {
  const alt0 = altitudeA(t, z0);
  const alt1 = altitudeA(t, z1);

  if (e.hauteur <= 0) {
    const aVert = courbureVerticaleA(t, z0) * v * v;
    if (v > VITESSE_SAUT_MIN && aVert < -GRAVITE_SAUT * 1.05) {
      const zPrec = Math.max(0, z0 - FENETRE_PENTE);
      const penteAvant = (alt0 - altitudeA(t, zPrec)) / Math.max(0.5, z0 - zPrec);
      e.vy = penteAvant * v - GRAVITE_SAUT * DT;
      const h = alt0 + e.vy * DT - alt1;
      if (h > 0.002) {
        e.hauteur = Math.min(HAUTEUR_SAUT_MAX, h);
        ev.push('saut');
      } else {
        e.vy = (alt1 - alt0) / DT;
      }
    } else {
      e.vy = (alt1 - alt0) / DT;
    }
  } else {
    e.vy -= GRAVITE_SAUT * DT;
    const h = alt0 + e.hauteur + e.vy * DT - alt1;
    if (h <= 0) {
      const penteSol = (alt1 - alt0) / DT;
      const chocSol = Math.max(0, penteSol - e.vy);
      e.hauteur = 0;
      e.vy = penteSol;
      e.tassement = Math.min(1, e.tassement + Math.min(0.95, chocSol * 0.28));
      ev.push('atterrit');
    } else {
      if (h > HAUTEUR_SAUT_MAX) {
        e.hauteur = HAUTEUR_SAUT_MAX;
        if (e.vy > 0) e.vy = 0;
      } else {
        e.hauteur = h;
      }
    }
  }

  // Ressort-amortisseur de caisse.
  let cible = -0.35;
  if (e.hauteur <= 0) {
    const compressionCreux = Math.max(0, chargeSol - 1) * 0.45;
    const detenteCrete = -Math.max(0, 1 - chargeSol) * 0.25;
    const transfert = e.freine * 0.2 - Math.max(0, accel) * 0.015;
    const cahots = Math.sin(z1 * 1.9) * (e.hors ? 0.35 : e.vibre ? 0.18 : 0) * Math.min(1, v / 12);
    cible = compressionCreux + detenteCrete + transfert + cahots;
  }
  e.vTassement += ((cible - e.tassement) * RESSORT_K - e.vTassement * RESSORT_C) * DT;
  e.tassement = borne(e.tassement + e.vTassement * DT, -0.5, 1);
}
