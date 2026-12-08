/**
 * Le moteur physique de la route : modèle vélo sur essieu arrière avec découplage orientation (`cap`) / vecteur
 * vitesse (`vx`, `vitesse`), projection sur les axes avant et latéral, grip latéral réglable, boîte à cinq rapports,
 * courbe de couple et turbo, freinage lié à l'adhérence, relief vertical avec sauts sur crêtes, suspension et vibreur
 * de bord de route. Sans Phaser, par pas fixes de 1/50 s.
 *
 * Toutes les constantes clés de maniabilité et de grip sont regroupées en tête dans `PARAMETRES_CONDUITE`.
 */

import type { Conduite } from '../input/conduite';
import { DEMI_VOITURE } from './circulation';
import { type EtatDeLaRoute, PAS_PAR_SECONDE } from './etat';
import { RALENTI } from './musique';
import { DEMI_ROUTE, type Trace, altitudeA, courbureA, penteA } from './trace';

/** La durée d'un pas, en secondes. */
export const DT = 1 / PAS_PAR_SECONDE;

/**
 * Paramètres clés de la dynamique du véhicule, regroupés pour être ajustés facilement.
 * Tous s'expriment en unités physiques (m, s, rad).
 */
export const PARAMETRES_CONDUITE = {
  /** L'accélération de référence à l'arrêt, en m/s². */
  acceleration: 10,
  /** La vitesse de pointe sur route sèche, en m/s (165 km/h). */
  vitesseMax: 46,
  /** La vitesse de braquage du volant (en unités de volant par seconde). */
  vitesseBraquage: 15,
  /** L'angle maximal des roues avant à basse vitesse, en radians (~19°). */
  braquageMax: 0.33,
  /** La vitesse de référence qui adoucit l'angle de braquage à haute vitesse, en m/s. */
  vitesseSensibilite: 13.5,
  /** L'empattement entre l'essieu arrière (pivot) et l'essieu avant, en mètres. */
  empattement: 2.6,
  /** L'angle maximal de cap par rapport à la route, en radians (~24°). */
  capMax: 0.42,
  /** Le rappel de chasse du cap vers l'axe de la route (s⁻¹, nul à l'arrêt). */
  rappelCap: 2.5,
  /** La stabilité directionnelle qui ramène le cap vers le vecteur vitesse en dérive (s⁻¹). */
  stabiliteDerive: 0.85,
  /** Le facteur de grip latéral sur route sèche (amortissement de la vitesse latérale, s⁻¹). */
  gripLateral: 5.2,
  /** Le grip latéral minimal conservé sur verglas ou forte glisse (s⁻¹). */
  gripMinimum: 0.28,
  /** La saturation du grip latéral quand la vitesse de glisse monte (permet un léger drift). */
  saturationLat: 0.09,
  /** La force centrifuge dans le virage le plus serré à pleine vitesse (demi-largeurs/s). */
  forceCentrifuge: 1.8,
  /** La courbure géométrique de la route pour `courbure = 1`, en rad/m. */
  courbureRoute: 0.0062,
  /** La vitesse de rappel latéral de la caméra derrière la voiture (s⁻¹). */
  rappelCamera: 9.0,
  /** Le décalage latéral maximal entre la voiture et la caméra, en demi-largeurs de route. */
  decalageCameraMax: 0.16,
  /** La part de la pointe conservée hors de la route (bas-côté enneigé). */
  partPointeHorsPiste: 0.3,
  /** La friction progressive hors de la route (décélération maximale dans la neige épaisse, en m/s²). */
  frictionHorsPiste: 22,
  /** La traînée aérodynamique à vitesse maximale, en m/s². */
  traineeAero: 2.6,
  /** La résistance au roulement, en m/s². */
  roulement: 0.7,
} as const;

/** La vitesse de pointe sur route sèche, en m/s (165 km/h). */
export const POINTE = PARAMETRES_CONDUITE.vitesseMax;
/** L'accélération à l'arrêt, en m/s² ; elle baisse avec la vitesse (`ESSOUFFLEMENT`). */
export const ACCELERATION = PARAMETRES_CONDUITE.acceleration;
/** La part de l'accélération perdue à la vitesse de pointe. */
export const ESSOUFFLEMENT = 0.75;
/** Le ralentissement sans gaz, en m/s². */
export const FROTTEMENT = 2;
/** Le freinage maximal sur route sèche, en m/s². */
export const FREIN = 16;
/** Hors de la route, la vitesse ne dépasse pas cette part de la pointe… */
export const POINTE_HORS = PARAMETRES_CONDUITE.partPointeHorsPiste;
/** … et tombe vers elle à ce rythme, en m/s². */
export const FREIN_HORS = 14;
/** La pente freine ou pousse : la part de la gravité qui compte (9,8 m/s² par unité de pente). */
export const PENTE = 0.5 * 9.8;

/** La vitesse de côté de référence (utilisée aussi pour l'estimation du pilote automatique), en demi-largeurs/s. */
export const DIRECTION = 2.2;
/** La poussée du virage le plus serré à la vitesse de pointe, en demi-largeurs de route par seconde. */
export const CENTRIFUGE = PARAMETRES_CONDUITE.forceCentrifuge;
/** La part du volant rattrapée à chaque pas sur route sèche (le clavier tout ou rien s'en trouve adouci). */
export const REACTION = 0.24;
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
export const TRAINEE_AERO = PARAMETRES_CONDUITE.traineeAero;
export const ROULEMENT = PARAMETRES_CONDUITE.roulement;
export const FREIN_MOTEUR = 1.1;
/** Freinage dû à la dérive, au bourrelet du bord et à la neige épaisse hors piste (m/s²). */
export const FREIN_DERAPAGE = 3.8;
export const FREIN_BORD = 1.6;
export const FREIN_HORS_NEIGE = PARAMETRES_CONDUITE.frictionHorsPiste;

/** Rappel du volant et angle de glisse correspondant à une dérive pleine (rad). */
export const RAPPEL_VOLANT = 1.2;
export const ECHELLE_DERIVE = 0.22;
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

/**
 * Projette un vecteur vitesse 2D `(vxM, vz)` (m/s dans le repère de la route) sur l'axe avant `(sin cap, cos cap)`
 * et l'axe latéral `(cos cap, -sin cap)` de la voiture.
 */
export function projeterVitesse(vxM: number, vz: number, cap: number): { vAvant: number; vLat: number } {
  const s = Math.sin(cap);
  const c = Math.cos(cap);
  return {
    vAvant: vxM * s + vz * c,
    vLat: vxM * c - vz * s,
  };
}

/**
 * Vitesse angulaire de lacet (rad/s) issue du modèle vélo autour de l'essieu arrière : proportionnelle à `vAvant / empattement`
 * et strictement nulle à l'arrêt (aucun pivotement sur place).
 */
export function vitesseAngulaireVelo(
  vAvant: number,
  volant: number,
  adh: number,
  empattement: number = PARAMETRES_CONDUITE.empattement,
): number {
  if (vAvant <= 0) return 0;
  const tanDelta =
    (volant * Math.tan(PARAMETRES_CONDUITE.braquageMax)) /
    (1 + Math.pow(vAvant / PARAMETRES_CONDUITE.vitesseSensibilite, 1.35));
  const adhDir = 0.22 + 0.78 * adh;
  return (vAvant / Math.max(0.5, empattement)) * tanDelta * adhDir;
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
  e.cap = 0;
  e.decalageCamera = 0;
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
 * Un pas de physique mécanique et latérale en course : orientation découplée sur l'essieu arrière, projection sur les
 * axes avant/latéral avec grip réglable, boîte à cinq rapports, turbo, patinage et contact avec les parois.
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

  const vInitial = e.vitesse;
  const enLAir = e.hauteur > 0;
  const adhEff = enLAir ? 0 : adh * (hors ? 0.75 : 1);
  const chargeSol = enLAir ? 0 : borne(1 + (courbureVerticaleA(t, e.z) * vInitial * vInitial) / GRAVITE_SAUT, 0, 1.45);

  // Boîte automatique à cinq rapports avec hystérésis et coupure courte à l'embrayage.
  if (e.passageRapport > 0) e.passageRapport--;
  if (!enLAir && e.passageRapport === 0) {
    if (
      e.rapport < 5 &&
      c.gaz > 0.2 &&
      ((e.patinage < 0.35 && vInitial >= p * V_MONTEE[e.rapport - 1]) || vInitial >= p * V_MAX_RAPPORT[e.rapport - 1])
    ) {
      e.rapport++;
      e.passageRapport = DUREE_MONTEE;
      ev.push('rapport');
    } else if (e.rapport > 1 && vInitial <= p * (V_DESCENTE[e.rapport - 2] + (c.gaz > 0.8 ? 0.04 : 0))) {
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

  // Braquage des roues avant (adoucissement du clavier tout ou rien selon l'adhérence).
  let reaction = REACTION * adh + REACTION_GLACE * (1 - adh);
  if (c.volant === 0 || c.volant * e.volant < 0) reaction = Math.min(1, reaction * RAPPEL_VOLANT);
  const maxPasVolant = PARAMETRES_CONDUITE.vitesseBraquage * DT;
  e.volant += borne((c.volant - e.volant) * reaction, -maxPasVolant, maxPasVolant);

  // Poussée moteur et patinage des roues motrices.
  const mult = MULTIPLICATEUR_RAPPORT[e.rapport - 1];
  const couple = COUPLE_BASE * mult * courbeCouple(e.regime) * (1 + BONUS_TURBO * e.turbo);
  const gazEff = c.gaz > 0 && c.gaz < 1 && vInitial >= p * c.gaz ? 0 : c.gaz;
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
    const cibleRegime = Math.min(1, regimeDeRoues(vInitial, p, e.rapport) + 0.22 * e.patinage);
    e.regime += (cibleRegime - e.regime) * (e.passageRapport > 0 ? 0.25 : 0.38);
  }

  // 1. Vélocité 2D dans le repère de la route et projection initiale sur le cap de la voiture.
  let vxM = e.vx * DEMI_ROUTE;
  let vz = vInitial;
  let { vAvant, vLat } = projeterVitesse(vxM, vz, e.cap);
  const courbure = courbureA(t, e.z);
  const adhLat = adh * (hors ? 0.75 : 1) * borne(chargeSol, 0.25, 1.2);
  const omegaRoute = courbure * PARAMETRES_CONDUITE.courbureRoute * vz;

  // 2. Rotation autour de l'essieu arrière (modèle vélo) : nulle à l'arrêt, dépendante de la vitesse.
  if (enLAir) {
    e.cap = borne(e.cap - omegaRoute * 0.25 * DT, -PARAMETRES_CONDUITE.capMax, PARAMETRES_CONDUITE.capMax);
  } else {
    const vPos = Math.max(0, vAvant);
    const transfert = 1 + 0.14 * c.frein * Math.min(1, adhLat);
    const omegaVelo = vitesseAngulaireVelo(vPos, e.volant, adhLat) * transfert;
    const facteurV = vPos / (vPos + 5);
    const psiV = vPos > 0.5 ? Math.atan2(vxM, Math.max(0.5, vz)) : 0;
    const slipAvant = vPos > 0.5 ? e.cap - psiV : 0;
    const omegaRappel = (PARAMETRES_CONDUITE.rappelCap * e.cap + PARAMETRES_CONDUITE.stabiliteDerive * slipAvant * adhLat) * facteurV;
    e.cap = borne(e.cap + (omegaVelo - omegaRappel) * DT, -PARAMETRES_CONDUITE.capMax, PARAMETRES_CONDUITE.capMax);
  }

  // 3. Reprojection de la vélocité sur le nouveau cap et forces sur les axes avant / latéral.
  ({ vAvant, vLat } = projeterVitesse(vxM, vz, e.cap));
  const allure = Math.max(0, vAvant) / POINTE;
  const trainee = TRAINEE_AERO * allure * allure;
  if (enLAir) {
    vAvant = Math.max(0, vAvant - trainee * DT);
  } else {
    const freinMoteur = c.gaz < 0.1 ? FREIN_MOTEUR : 0;
    const freinage = FREIN * c.frein * (0.45 + 0.55 * adh);
    const freinDerive = FREIN_DERAPAGE * e.glisse * allure;
    const freinBord = vibre ? FREIN_BORD : 0;
    const gravite = PENTE * penteA(t, e.z);
    if (hors) {
      // Friction progressive dans le bas-côté : la pointe baisse et la neige freine selon l'enfoncement.
      const profondeur = borne((Math.abs(e.x) - (1 + DEMI_VOITURE * 0.5)) / 0.18, 0.25, 1);
      const pointeCible = p * (1 - (1 - POINTE_HORS) * profondeur);
      if (vAvant > pointeCible) {
        vAvant -= (trainee + freinage + gravite) * DT;
        const freinNeige = FREIN_HORS_NEIGE * (0.65 + 0.35 * profondeur);
        vAvant = Math.max(pointeCible, vAvant - freinNeige * DT);
      } else {
        vAvant += (force * 0.65 - trainee - ROULEMENT - freinMoteur - freinage - gravite) * DT;
        vAvant = Math.min(pointeCible, vAvant);
      }
    } else {
      vAvant += (force - trainee - ROULEMENT - freinMoteur - freinage - freinDerive - freinBord - gravite) * DT;
    }
    vAvant = Math.max(0, vAvant);

    // Grip latéral réglable : amortit la glisse latérale tout en laissant décrocher en appui fort ou sur glace.
    const gripBase =
      (PARAMETRES_CONDUITE.gripMinimum + (PARAMETRES_CONDUITE.gripLateral - PARAMETRES_CONDUITE.gripMinimum) * adhLat) *
      (1 - 0.18 * c.frein) *
      (1 - 0.22 * e.patinage);
    const gripEff = gripBase / (1 + PARAMETRES_CONDUITE.saturationLat * Math.abs(vLat));
    vLat *= Math.exp(-gripEff * DT);
  }

  // 4. Reconstruction du vecteur vitesse 2D dans le repère de la route + force centrifuge et vent.
  const sinCap = Math.sin(e.cap);
  const cosCap = Math.cos(e.cap);
  vxM = vAvant * sinCap + vLat * cosCap;
  vz = Math.max(0, vAvant * cosCap - vLat * sinCap);

  const allureRoute = vz / POINTE;
  const forceCentrifuge = -courbure * allureRoute * allureRoute * PARAMETRES_CONDUITE.forceCentrifuge * DEMI_ROUTE * 1.9;
  vxM += forceCentrifuge * DT;
  if (!enLAir) {
    vxM += ventSouffle * POUSSEE_DU_VENT * DEMI_ROUTE * PARAMETRES_CONDUITE.gripLateral * Math.min(1, vz / 10) * DT;
  }

  e.vx = borne(vxM / DEMI_ROUTE, -4.5, 4.5);
  e.x += e.vx * DT;

  // Dérive et glissade issues de l'écart entre le cap visuel et la direction réelle du déplacement.
  const angleGlisse = vz > 1 ? e.cap - Math.atan2(vxM, Math.max(1, vz)) : 0;
  e.derive = borne(angleGlisse / ECHELLE_DERIVE, -1, 1);
  e.glisse = Math.min(1, Math.max(Math.abs(e.derive), Math.abs(c.volant - e.volant) * (1 - adh) * 1.5));
  const derape = e.glisse > 0.3 && !hors && !enLAir;
  if (derape && !e.derape) ev.push('derape');
  e.derape = derape;

  // Roulis et inclinaison visuelle liés à la force latérale subie (cap, dérive et charge centrifuge), nuls à l'arrêt.
  const forceLaterale = borne(e.cap / 0.28 + 0.3 * e.derive + 0.25 * courbure * allureRoute * allureRoute, -1, 1);
  const ciblePenche = vz <= 0.1 ? 0 : forceLaterale;
  e.penche += borne(ciblePenche - e.penche, -PENCHE_PAR_PAS, PENCHE_PAR_PAS);

  // Parois du tunnel et du pont : frottement et rebond vers l'intérieur.
  if (surParoi && Math.abs(e.x) > PAROI - DEMI_VOITURE) {
    const cote = Math.sign(e.x);
    e.x = cote * (PAROI - DEMI_VOITURE);
    e.vx = -cote * Math.max(0.5, Math.abs(e.vx) * 0.45);
    if (e.cap * cote > 0) e.cap = -cote * Math.min(0.12, Math.abs(e.cap) * 0.4);
    e.tassement = Math.min(1, e.tassement + 0.35);
    vz = Math.max(0, vz - FREIN_PAROI * DT);
    if (e.pas % 10 === 0) ev.push('frole');
  }
  if (Math.abs(e.x) >= X_MAX) {
    const cote = Math.sign(e.x);
    e.x = cote * X_MAX;
    if (e.vx * cote > 0) e.vx = 0;
    if (e.cap * cote > 0) e.cap *= 0.5;
  }

  // Retard latéral de la caméra derrière la voiture : elle glisse visiblement sur la route au lieu de pivoter fixe au centre.
  e.decalageCamera = borne(
    e.decalageCamera + (e.vx - PARAMETRES_CONDUITE.rappelCamera * e.decalageCamera) * DT,
    -PARAMETRES_CONDUITE.decalageCameraMax,
    PARAMETRES_CONDUITE.decalageCameraMax,
  );
  if (vz <= 0.1 && Math.abs(e.vx) < 1e-4 && Math.abs(e.decalageCamera) < 1e-4) {
    e.decalageCamera = 0;
  }

  const v = borne(vz, 0, p);
  const horsApres = Math.abs(e.x) > 1 + DEMI_VOITURE * 0.5;
  e.vibre = !horsApres && Math.abs(e.x) > BORD_VIBRE;
  if (horsApres && !e.hors) ev.push('sort');
  e.hors = horsApres;

  return { v, accel: (v - vInitial) / DT, chargeSol, ev };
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
