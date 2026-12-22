/**
 * Le vol de l'évasion, pas à pas : `avancer(etat, commandes)`, une fois par pas fixe de 1/50 s.
 * Sans Phaser, sans horloge, sans `Math.random`. Un pas ne crée rien : il ne jette aucune mémoire.
 *
 * C'est l'enfant qui pilote. Voler dans huit directions, tirer des boules de lumière.
 * - Un bonbon touché éclate en paillettes, en sucre et en bolduc. Une ombre touchée trois fois perd son chapeau et se défait en neige.
 *   La grande ombre, portée par deux corbeaux, plus lente, en prend six.
 * - Un choc fait pencher la navette un instant (une aile en panne), jamais d'explosion.
 *   Au troisième, la défaite : on reprend au début du temps en cours (`reprendre`).
 * - Dans le ciel, plus rien ne touche la navette, plus de tir. Si l'on ne touche à rien pendant deux secondes,
 *   elle fait un looping, toute seule.
 */

import { H, W } from '../../config';
import { pasDuHasard } from '../../core/hasard';
import {
  AILES,
  DEPART_X,
  DEPART_Y,
  type Ennemi,
  type EtatDuVol,
  type Evenement,
  NAVETTE_X_MAX,
  NAVETTE_X_MIN,
  NAVETTE_Y_MAX,
  NAVETTE_Y_MIN,
  entrerDansLeTemps,
} from './etat';
import { BAS_DES_ENNEMIS, DUREE, HAUT_DES_ENNEMIS, LES_TEMPS, type SorteEnnemi, type Vague } from './vagues';

/** Ce que le joueur tient à ce pas : clavier, manette ou doigt, ramenés à un même geste. */
export interface CommandesDuVol {
  /** De −1 (à gauche) à 1 (à droite) : les flèches, la croix, le stick. */
  x: number;
  /** De −1 (en haut) à 1 (en bas). */
  y: number;
  /** Le bouton de tir est tenu. */
  tir: boolean;
  /** Le doigt posé, en pixels du jeu : la navette le suit, un peu en avant de lui, et tire toute seule. */
  doigt: { x: number; y: number } | null;
}

/** Les mains lâchées. */
export const LACHE: Readonly<CommandesDuVol> = { x: 0, y: 0, tir: false, doigt: null };

/**
 * La vitesse de la navette, en pixels par pas, et ce qu'elle gagne ou perd à chaque pas : vive, comme dans les jeux
 * de tir de l'époque (deux pas pour partir, deux pour s'arrêter). 3,5 pixels par pas : la hauteur de l'écran en
 * une seconde et demie (le 20 décembre 2026, Mathieu : « un déplacement fluide et réactif »).
 */
export const VITESSE = 3.5;
export const ELAN = 1.75;
/** Le roulis gagné ou perdu à chaque pas : un dixième de seconde d'une pose à l'autre. */
export const ROULIS_PAR_PAS = 0.2;
/** Le doigt : la part du chemin faite à chaque pas. */
const SUIVI_DU_DOIGT = 0.4;
/** Le doigt : la navette se tient devant lui (à droite) et un peu au-dessus, pour qu'il ne la cache pas. */
export const DEVANT_LE_DOIGT_X = 28;
export const DEVANT_LE_DOIGT_Y = -6;

/** Le défilement du décor, en pixels par pas, dans chaque temps. */
export const DEFILEMENT: Readonly<Record<string, number>> = { sortie: 1, sarre: 1.5, sapins: 1.5, ciel: 1 };

/** Un tir toutes les 8 pas (six par seconde), à 5 pixels par pas. */
export const CADENCE = 8;
export const VITESSE_DU_TIR = 5;

/** Après un choc : la panne dure une seconde, la garde deux. */
export const PANNE = 50;
export const GARDE = 100;

/**
 * Au milieu de la Sarre (quarante secondes), les ailes perdues reviennent, une à une : on souffle, et on repart à neuf.
 * Une aile rendue brille un instant, en haut à gauche.
 */
export const RETOUR_DES_AILES = DUREE.sarre / 2;
export const ENTRE_DEUX_AILES = 25;
export const ECLAT_DE_L_AILE = 40;

/** Deux secondes sans toucher aux commandes, dans le ciel : le looping. Il dure deux secondes, sur un cercle de 30 pixels. */
export const AVANT_LE_LOOPING = 100;
export const DUREE_DU_LOOPING = 100;
export const RAYON_DU_LOOPING = 30;
/** Pendant le looping, la navette tourne : on garde son milieu loin des bords de sa demi-diagonale (27 pixels). */
const MARGE_DU_LOOPING = 27;

/** Les boîtes de choc, en demi-tailles. La navette pardonne : sa boîte est plus petite que son image. */
const NAVETTE_DX = 16;
const NAVETTE_DY = 7;
const TIR_DX = 3;
const TIR_DY = 2;

/** Les coups que prend chaque sorte, et la demi-taille de sa boîte. */
export const VIE: Readonly<Record<SorteEnnemi, number>> = { papillote: 1, sucette: 2, ombre: 3, grande: 6 };
/** L'éclat d'un bonbon dure un peu moins d'une seconde et demie. */
export const DUREE_DE_L_ECLAT = 70;
/** La grande ombre fait 51 × 54 pixels : sa boîte pardonne, comme les autres. */
export const BOITE_X: Readonly<Record<SorteEnnemi, number>> = { papillote: 7, sucette: 8, ombre: 11, grande: 17 };
export const BOITE_Y: Readonly<Record<SorteEnnemi, number>> = { papillote: 6, sucette: 8, ombre: 13, grande: 21 };

/** Une ombre reste au plus 24 secondes, puis s'en va (30 avant le 21 décembre 2026 : il en vient bien plus). Elle fond à 2,6 pixels par pas. */
const PRESENCE_DE_L_OMBRE = 1200;
const VITESSE_DE_L_OMBRE = 2.6;
/** La grande ombre : 22 secondes au plus, et elle fond bien plus lentement (on la voit venir). */
const PRESENCE_DE_LA_GRANDE = 1100;
export const VITESSE_DE_LA_GRANDE = 1.7;
/** Une ombre défaite reste ce temps à l'image (la neige, le chapeau, les corbeaux qui s'en vont). */
const DEFAITE_DE_LA_GRANDE = 130;

// Borner un nombre s'écrit ici `Math.max(a, Math.min(b, v))`, sur place : une petite fonction qui rend
// un nombre à virgule le met en boîte quand le moteur JavaScript ne l'intègre pas, et jette de la mémoire à chaque pas.

function signaler(e: EtatDuVol, ev: Evenement): void {
  if (e.nbEvenements < e.evenements.length) e.evenements[e.nbEvenements++] = ev;
}

/** Un nombre de 0 à 1, tiré du hasard de l'état. */
function hasard(e: EtatDuVol): number {
  e.hasard = pasDuHasard(e.hasard);
  return e.hasard / 4294967296;
}

/** Les commandes sont-elles touchées ? */
function touchees(c: CommandesDuVol): boolean {
  return c.x !== 0 || c.y !== 0 || c.tir || c.doigt !== null;
}

/** Le cercle du looping, partant de la place de la navette, tient dans l'écran. */
function boucleTient(x: number, y: number): boolean {
  const cy = y - RAYON_DU_LOOPING;
  return (
    x - RAYON_DU_LOOPING >= MARGE_DU_LOOPING &&
    x + RAYON_DU_LOOPING <= W - MARGE_DU_LOOPING &&
    cy - RAYON_DU_LOOPING >= MARGE_DU_LOOPING &&
    cy + RAYON_DU_LOOPING <= H - MARGE_DU_LOOPING
  );
}

/** Un pas de vol. Les événements du pas sont dans `e.evenements` (les `e.nbEvenements` premiers). */
export function avancer(e: EtatDuVol, c: CommandesDuVol): void {
  e.nbEvenements = 0;
  if (e.mode !== 'vol') return;
  e.pas++;
  e.pasDuTemps++;
  e.distance += DEFILEMENT[e.temps];
  if (e.temps === 'sortie' && e.pasDuTemps === 25) signaler(e, 'barreaux');

  piloter(e, c);
  if (e.temps !== 'ciel') tirer(e, c);
  faireEntrer(e);
  for (const en of e.ennemis) if (en.actif) bouger(e, en);
  for (const t of e.tirs) if (t.actif) avancerLeTir(e, t);
  if (e.temps !== 'ciel') heurter(e);
  rendreLesAiles(e);

  if (e.mode === 'vol' && e.pasDuTemps >= DUREE[e.temps]) {
    const rang = LES_TEMPS.indexOf(e.temps);
    if (rang === LES_TEMPS.length - 1) {
      e.mode = 'fini';
      signaler(e, 'fin');
    } else {
      entrerDansLeTemps(e, LES_TEMPS[rang + 1]);
      if (e.temps === 'ciel') e.navette.garde = 0;
      signaler(e, 'temps');
    }
  }
}

/** Après la défaite : on reprend au début du temps en cours, trois ailes, la navette à sa place de départ. */
export function reprendre(e: EtatDuVol): void {
  e.reprises++;
  e.mode = 'vol';
  for (const en of e.ennemis) en.actif = false;
  const n = e.navette;
  n.x = DEPART_X;
  n.y = DEPART_Y;
  n.vx = 0;
  n.vy = 0;
  n.ailes = AILES;
  n.rendue = 0;
  n.panne = 0;
  n.garde = 0;
  n.cadence = 0;
  n.immobile = 0;
  n.looping = -1;
  n.angle = 0;
  n.roulis = 0;
  n.avantX = n.x;
  n.avantY = n.y;
  entrerDansLeTemps(e, e.temps);
}

/** Après la fin du ciel, l'image blanchit en 2,5 s (la musique s'éteint en même temps), puis reste blanche une demi-seconde. */
export const FIN_EN_BLANC = 125;
export const APRES_LA_FIN = FIN_EN_BLANC + 25;
/** La hauteur où le soleil finit de monter, dans « Le ciel » : la navette s'en va vers lui. */
export const HAUTEUR_DU_SOLEIL = 124;

/**
 * Un pas après la fin du ciel, pendant que l'image blanchit : la navette s'en va toute seule vers le soleil levant,
 * le décor continue de défiler. Un looping commencé finit sa boucle. Les pas du temps comptent au-delà de sa durée.
 */
export function envolee(e: EtatDuVol): void {
  if (e.mode !== 'fini') return;
  e.nbEvenements = 0;
  e.pas++;
  e.pasDuTemps++;
  e.distance += DEFILEMENT[e.temps];
  const n = e.navette;
  n.avantX = n.x;
  n.avantY = n.y;
  if (n.looping >= 0) {
    boucler(e);
    return;
  }
  n.vx += Math.max(-0.1, Math.min(0.1, 4 - n.vx));
  n.vy += Math.max(-0.1, Math.min(0.1, (HAUTEUR_DU_SOLEIL - n.y) * 0.02 - n.vy));
  n.x += n.vx;
  n.y += n.vy;
  n.roulis += Math.max(-ROULIS_PAR_PAS, Math.min(ROULIS_PAR_PAS, -n.roulis));
}

function piloter(e: EtatDuVol, c: CommandesDuVol): void {
  const n = e.navette;
  n.avantX = n.x;
  n.avantY = n.y;
  if (n.panne > 0) n.panne--;
  if (n.garde > 0) n.garde--;

  if (n.looping >= 0) n.roulis = 0;
  if (touchees(c)) {
    n.immobile = 0;
    if (n.looping >= 0) {
      // On reprend les commandes : le looping s'arrête là où il en est, le nez revient droit.
      n.looping = -1;
      n.vx = 0;
      n.vy = 0;
    }
  } else n.immobile++;

  if (n.looping >= 0) {
    boucler(e);
    return;
  }

  let vouluX: number;
  let vouluY: number;
  if (c.doigt) {
    const cx = Math.max(NAVETTE_X_MIN, Math.min(NAVETTE_X_MAX, c.doigt.x + DEVANT_LE_DOIGT_X));
    const cy = Math.max(NAVETTE_Y_MIN, Math.min(NAVETTE_Y_MAX, c.doigt.y + DEVANT_LE_DOIGT_Y));
    const dx = (cx - n.x) * SUIVI_DU_DOIGT;
    const dy = (cy - n.y) * SUIVI_DU_DOIGT;
    const d = Math.sqrt(dx * dx + dy * dy);
    // Sans `? :` qui mêlerait un entier et un nombre à virgule : le moteur mettrait le résultat en boîte.
    const k = Math.min(1, VITESSE / (d || 1));
    vouluX = dx * k;
    vouluY = dy * k;
  } else {
    const sx = Math.max(-1, Math.min(1, c.x));
    const sy = Math.max(-1, Math.min(1, c.y));
    const d = Math.sqrt(sx * sx + sy * sy);
    const k = VITESSE / Math.max(1, d);
    vouluX = sx * k;
    vouluY = sy * k;
  }

  if (e.temps === 'ciel' && n.immobile >= AVANT_LE_LOOPING) {
    if (boucleTient(n.x, n.y)) {
      n.looping = 0;
      n.boucleX = n.x;
      n.boucleY = n.y - RAYON_DU_LOOPING;
      n.vx = 0;
      n.vy = 0;
      signaler(e, 'looping');
      boucler(e);
      return;
    }
    // Trop près d'un bord pour boucler : elle glisse doucement vers le milieu.
    vouluX = Math.max(-0.8, Math.min(0.8, (W / 2 - n.x) * 0.05));
    vouluY = Math.max(-0.8, Math.min(0.8, (H / 2 - n.y) * 0.05));
  }

  if (n.panne > 0) {
    // Une aile en panne : la navette penche, plus lente, et s'enfonce un peu.
    vouluX *= 0.5;
    vouluY = vouluY * 0.5 + 0.6;
  }

  n.vx += Math.max(-ELAN, Math.min(ELAN, vouluX - n.vx));
  n.vy += Math.max(-ELAN, Math.min(ELAN, vouluY - n.vy));
  n.x += n.vx;
  n.y += n.vy;
  // Le roulis suit le geste (et non la vitesse) : elle roule dès qu'on pousse, et revient quand on lâche.
  // Comme vue d'en bas quand elle passe au-dessus de nous : en montant, son ventre ; en descendant, le dessus des ailes.
  const vise = Math.max(-2, Math.min(2, (2 * vouluY) / VITESSE));
  n.roulis += Math.max(-ROULIS_PAR_PAS, Math.min(ROULIS_PAR_PAS, vise - n.roulis));
  if (n.x < NAVETTE_X_MIN || n.x > NAVETTE_X_MAX) {
    n.x = Math.max(NAVETTE_X_MIN, Math.min(NAVETTE_X_MAX, n.x));
    n.vx = 0;
  }
  if (n.y < NAVETTE_Y_MIN || n.y > NAVETTE_Y_MAX) {
    n.y = Math.max(NAVETTE_Y_MIN, Math.min(NAVETTE_Y_MAX, n.y));
    n.vy = 0;
  }
  n.angle = 0;
}

/** Un pas du looping : vers l'avant, vers le haut, par-dessus, et retour à la place de départ. */
function boucler(e: EtatDuVol): void {
  const n = e.navette;
  n.looping++;
  const a = (n.looping / DUREE_DU_LOOPING) * Math.PI * 2;
  n.x = n.boucleX + RAYON_DU_LOOPING * Math.sin(a);
  n.y = n.boucleY + RAYON_DU_LOOPING * Math.cos(a);
  // L'angle du nez : 0 vers la droite, négatif quand il pointe vers le haut de l'écran.
  n.angle = -a;
  if (n.looping >= DUREE_DU_LOOPING) {
    n.looping = -1;
    n.immobile = 0;
    n.angle = 0;
  }
}

function tirer(e: EtatDuVol, c: CommandesDuVol): void {
  const n = e.navette;
  if (n.cadence > 0) n.cadence--;
  if (!(c.tir || c.doigt) || n.cadence > 0) return;
  for (const t of e.tirs) {
    if (t.actif) continue;
    t.actif = true;
    t.x = n.x + 22;
    t.y = n.y + 2;
    n.cadence = CADENCE;
    signaler(e, 'tir');
    return;
  }
}

function avancerLeTir(e: EtatDuVol, t: { actif: boolean; x: number; y: number }): void {
  t.x += VITESSE_DU_TIR;
  if (t.x > W + 8) {
    t.actif = false;
    return;
  }
  for (const en of e.ennemis) {
    if (!en.actif || !nuisible(en)) continue;
    if (Math.abs(t.x - en.x) > TIR_DX + BOITE_X[en.sorte] || Math.abs(t.y - en.y) > TIR_DY + BOITE_Y[en.sorte]) continue;
    t.actif = false;
    if (en.touche > 0 && (en.sorte === 'ombre' || en.sorte === 'grande')) return;
    en.vie--;
    en.touche = 12;
    if (en.vie > 0) {
      signaler(e, 'touche');
      return;
    }
    en.compte = 0;
    if (en.sorte === 'grande') {
      // Elle se défait en neige, ses deux corbeaux s'en vont. Pas de chapeau : elle n'en porte pas.
      en.phase = 'defaite';
      signaler(e, 'grande');
    } else if (en.sorte === 'ombre') {
      en.phase = 'defaite';
      en.chapeauX = en.x;
      en.chapeauY = en.y - 12;
      en.chapeauVy = -1.4;
      en.chapeauAngle = 0;
      signaler(e, 'chapeau');
    } else {
      en.phase = 'eclate';
      signaler(e, 'eclat');
    }
    return;
  }
}

/** Ce qui peut encore toucher, ou être touché. */
function nuisible(en: Ennemi): boolean {
  return en.phase !== 'eclate' && en.phase !== 'defaite' && en.phase !== 'fuite';
}

function faireEntrer(e: EtatDuVol): void {
  while (e.prochaine < e.vagues.length && e.vagues[e.prochaine].pas <= e.pasDuTemps) {
    const v = e.vagues[e.prochaine++];
    // Une place libre, cherchée sans rien créer ; s'il n'y en a pas, il ne vient pas.
    for (const en of e.ennemis) {
      if (en.actif) continue;
      placer(e, en, v);
      break;
    }
  }
}

function placer(e: EtatDuVol, en: Ennemi, v: Vague): void {
  en.actif = true;
  en.sorte = v.sorte;
  en.phase = v.sorte === 'ombre' || v.sorte === 'grande' ? 'arrive' : 'vole';
  en.x = W + 24;
  en.y0 = v.vise ? Math.max(HAUT_DES_ENNEMIS, Math.min(BAS_DES_ENNEMIS, e.navette.y)) : v.y;
  en.y = en.y0;
  en.vx = 0;
  en.vy = 0;
  en.ampleur = v.ampleur;
  en.periode = v.periode;
  en.phaseOnde = v.phase;
  en.vitesse = v.vitesse;
  en.vie = VIE[v.sorte];
  en.age = 0;
  en.compte = 0;
  en.attente = 0;
  en.touche = 0;
  en.guetX = v.guet;
  en.ecart = v.ecart;
}

function bouger(e: EtatDuVol, en: Ennemi): void {
  en.age++;
  en.compte++;
  if (en.touche > 0) en.touche--;
  switch (en.phase) {
    case 'vole':
      en.x -= en.vitesse;
      en.y = en.y0 + en.ampleur * Math.sin((en.age / en.periode + en.phaseOnde) * Math.PI * 2);
      if (en.x < -32) en.actif = false;
      return;
    case 'eclate':
      // L'éclat reste en l'air et dérive avec le vent ; l'image en tire les paillettes, le sucre, le bolduc.
      en.x -= 0.8;
      if (en.compte >= DUREE_DE_L_ECLAT) en.actif = false;
      return;
    case 'defaite':
      if (en.sorte === 'grande') {
        if (en.compte >= DEFAITE_DE_LA_GRANDE) en.actif = false;
        return;
      }
      // Le chapeau tombe en tournant ; l'ombre se défait en neige là où elle était.
      en.chapeauVy += 0.08;
      en.chapeauY += en.chapeauVy;
      en.chapeauX -= 0.6;
      en.chapeauAngle += 0.2;
      if (en.compte > 100 && en.chapeauY > H + 16) en.actif = false;
      return;
    case 'fuite':
      if (en.sorte === 'ombre' || en.sorte === 'grande') {
        en.x += 2;
        en.y -= 1.2;
      } else en.x -= en.vitesse + 1;
      if (en.x < -40 || en.x > W + 40 || en.y < -60) en.actif = false;
      return;
    default:
      bougerLOmbre(e, en);
  }
}

function bougerLOmbre(e: EtatDuVol, en: Ennemi): void {
  const n = e.navette;
  const grande = en.sorte === 'grande';
  if (en.age > (grande ? PRESENCE_DE_LA_GRANDE : PRESENCE_DE_L_OMBRE) && (en.phase === 'guette' || en.phase === 'remonte')) {
    en.phase = 'fuite';
    en.compte = 0;
    return;
  }
  switch (en.phase) {
    case 'arrive':
      en.x -= en.vitesse;
      en.y = en.y0 + en.ampleur * Math.sin((en.age / en.periode + en.phaseOnde) * Math.PI * 2);
      if (en.x <= en.guetX) guetter(e, en);
      return;
    case 'guette':
      // Elle suit la navette des yeux, lentement, en planant, chacune à sa hauteur : elles ne se cachent pas l'une l'autre.
      en.y0 += Math.max(-0.6, Math.min(0.6, n.y + en.ecart - en.y0));
      en.y0 = Math.max(HAUT_DES_ENNEMIS, Math.min(BAS_DES_ENNEMIS, en.y0));
      en.y = en.y0 + en.ampleur * Math.sin((en.age / en.periode + en.phaseOnde) * Math.PI * 2);
      if (en.compte >= en.attente) {
        // Elle fond sur la navette pour l'attraper, là où elle la voit.
        const dx = n.x - en.x;
        const dy = n.y - en.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const v = grande ? VITESSE_DE_LA_GRANDE : VITESSE_DE_L_OMBRE;
        en.vx = (dx / d) * v;
        en.vy = (dy / d) * v;
        en.phase = 'fond';
        en.compte = 0;
      }
      return;
    case 'fond':
      en.x += en.vx;
      en.y += en.vy;
      if (en.compte > (grande ? 170 : 110) || en.x < 16 || en.y < HAUT_DES_ENNEMIS - 8 || en.y > BAS_DES_ENNEMIS + 8) {
        en.phase = 'remonte';
        en.compte = 0;
      }
      return;
    case 'remonte': {
      const dx = en.guetX - en.x;
      const dy = en.y0 - en.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 2) {
        en.y0 = en.y;
        guetter(e, en);
        return;
      }
      const k = Math.min(2, d) / d;
      en.x += dx * k;
      en.y += dy * k;
      return;
    }
  }
}

function guetter(e: EtatDuVol, en: Ennemi): void {
  en.phase = 'guette';
  en.compte = 0;
  // De une seconde et demie à trois secondes : le temps de la voir venir. La grande ombre attend une demi-seconde de plus.
  en.attente = 75 + Math.floor(hasard(e) * 75);
  if (en.sorte === 'grande') en.attente += 25;
  en.y0 = en.y;
}

/** Une aile rendue, s'il en manque, à chacun des rendez-vous : on n'en a jamais perdu plus de deux. */
function rendreLesAiles(e: EtatDuVol): void {
  const n = e.navette;
  if (n.rendue > 0) n.rendue--;
  if (e.mode !== 'vol' || e.temps !== 'sarre' || n.ailes >= AILES) return;
  const depuis = e.pasDuTemps - RETOUR_DES_AILES;
  if (depuis !== 0 && depuis !== ENTRE_DEUX_AILES) return;
  n.ailes++;
  n.rendue = ECLAT_DE_L_AILE;
  signaler(e, 'aile');
}

/** Les ennemis qui touchent la navette. Après un choc, la garde : rien ne la touche pendant deux secondes. */
function heurter(e: EtatDuVol): void {
  const n = e.navette;
  if (n.garde > 0 || e.mode !== 'vol') return;
  for (const en of e.ennemis) {
    if (!en.actif || !nuisible(en)) continue;
    if (Math.abs(n.x - en.x) > NAVETTE_DX + BOITE_X[en.sorte] || Math.abs(n.y - en.y) > NAVETTE_DY + BOITE_Y[en.sorte]) continue;
    n.ailes--;
    n.panne = PANNE;
    n.garde = GARDE;
    signaler(e, 'choc');
    if (en.sorte === 'ombre' || en.sorte === 'grande') {
      // Elle n'a rien attrapé : elle remonte guetter.
      en.phase = 'remonte';
      en.compte = 0;
    } else {
      // Le bonbon éclate contre elle.
      en.phase = 'eclate';
      en.compte = 0;
    }
    if (n.ailes <= 0) {
      n.ailes = 0;
      e.mode = 'defaite';
      signaler(e, 'defaite');
    }
    return;
  }
}
