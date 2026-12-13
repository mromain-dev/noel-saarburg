/**
 * L'état des étangs gelés : les étangs, l'enfant qui glisse, les traits de ses patins, la neige qui vole,
 * les étoiles tombées sur la glace, Peter sur la rive, et la vue d'ensemble de la fin.
 * Sans Phaser. Le hasard passe par la graine (`melange`, `pasDuHasard`) : la même graine et les mêmes commandes
 * donnent le même trajet, la même neige, les mêmes traits, les mêmes étoiles.
 *
 * Version courte des étapes 2 et 3 (docs/etangs.md) : trois étangs à la suite, treize étoiles. La table `ETANGS`
 * reste ouverte : un étang de plus est une ligne de plus. On ne peut pas perdre. Rien ne punit.
 */

import { H, W } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import {
  type CommandeDeGlisse,
  type EvenementDeGlisse,
  type FormeDeLEtang,
  type Patineur,
  type ReglagesDeLaGlisse,
  glisser,
  profondeur,
  reglagesDuJeu,
} from './glisse';

/** La graine du jeu pour les étangs. */
export const GRAINE_DES_ETANGS = 1986;

/** Les flocons de la congère : autant au plus à la fois. */
export const FLOCONS = 48;

/** Un étang de la suite : sa taille, ses étoiles, comment elles sont posées. */
export interface PlanDUnEtang {
  nom: string;
  /** Les demi-axes, en pixels. */
  a: number;
  b: number;
  /** Combien les bords sont bosselés (1 : comme le petit étang ; 0 : un ovale lisse). */
  bosses: number;
  etoiles: number;
  /** Les étoiles sont posées en cercle, autour du milieu. */
  enCercle: boolean;
}

/** Les étangs, dans l'ordre. Un écran chacun ; le haut de l'écran reste libre (les étoiles ramassées). */
export const ETANGS: readonly PlanDUnEtang[] = [
  { nom: 'le petit étang', a: 138, b: 98, bosses: 1, etoiles: 3, enCercle: false },
  { nom: 'le grand étang', a: 148, b: 104, bosses: 1.2, etoiles: 5, enCercle: false },
  { nom: 'l’étang de la lune', a: 112, b: 100, bosses: 0.25, etoiles: 5, enCercle: true },
];

/** Toutes les étoiles du jeu. */
export const ETOILES = ETANGS.reduce((n, p) => n + p.etoiles, 0);

/** Les réglages des étoiles, du passage d'un étang à l'autre et de la fin. En pas de 1/50 de seconde. */
export const REGLES = {
  /** On ramasse une étoile en passant à moins de tant de pixels. */
  rayon: 9,
  /** Une étoile ramassée met tant de pas à monter se ranger en haut. */
  montee: 45,
  /** Après la dernière étoile d'un étang, on glisse encore tant de pas avant l'étang suivant (ou la vue d'ensemble). */
  attente: 70,
  /** Le noir qui ferme et rouvre un étang : tant de pas chacun. */
  fondu: 18,
  /** Sans étoile nouvelle depuis tant de pas, une étoile qui reste brille plus fort. Le jeu aide sans rien dire. */
  aide: 60 * 50,
  /** La vue d'ensemble : elle s'ouvre, */
  vueOuverture: 30,
  /** le dessin se trace, */
  vueTrace: 300,
  /** une étoile met tant de pas à remonter au ciel, */
  vueMontee: 90,
  /** on regarde, */
  vueRepos: 160,
  /** puis le noir. */
  vueFermeture: 45,
} as const;

/** La durée de la vue d'ensemble, en pas. */
export const DUREE_DE_LA_VUE = REGLES.vueOuverture + REGLES.vueTrace + REGLES.vueMontee + REGLES.vueRepos + REGLES.vueFermeture;

/** Les points gardés du trajet, pour la vue d'ensemble : autant au plus (plus de dix minutes de glisse). */
export const POINTS_DU_TRAJET = 32768;

/** « glisse » : on joue. « vue » : la vue d'ensemble, on regarde. « fini » : l'écran rend la main. */
export type ModeDesEtangs = 'glisse' | 'vue' | 'fini';

/** Ce qui arrive à un pas : la glisse, une étoile ramassée, un nouvel étang, la vue d'ensemble, la fin. */
export type EvenementDesEtangs = EvenementDeGlisse | 'etoile' | 'etang' | 'vue' | 'fini';

/** La neige qui vole quand l'enfant tombe dans la congère : un tableau par grandeur, fait une fois (aucune mémoire jetée). */
export interface NeigeQuiVole {
  x: Float32Array;
  y: Float32Array;
  /** La hauteur au-dessus de la glace. */
  z: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  /** Les pas qui restent à vivre (0 : le flocon est libre). */
  vie: Uint8Array;
}

/** Un étang de la partie : sa forme, sa graine (les sapins, les fêlures), ses traits. */
export interface Etang {
  plan: PlanDUnEtang;
  graine: number;
  forme: FormeDeLEtang;
  /** Les traits des patins sur cet étang (voir `EtatDesEtangs.traits`). */
  traits: Uint8Array;
  /** Où l'enfant arrive. */
  departX: number;
  departY: number;
}

/** Les étoiles tombées sur la glace : un tableau par grandeur, fait une fois. */
export interface Etoiles {
  x: Float32Array;
  y: Float32Array;
  /** Le rang de son étang. */
  etang: Uint8Array;
  /** Le pas où elle a été ramassée (−1 : elle est encore sur la glace). */
  priseAu: Int32Array;
  /** Sa place en haut de l'écran : la combientième elle a été ramassée. */
  place: Uint8Array;
  /** Le point du trajet où elle a été ramassée : la vue d'ensemble la fait remonter de là. */
  auPoint: Int32Array;
  /** Sa note, de 0 à 7 : elle tintera sur la gamme de la musique. */
  note: Uint8Array;
}

/** Le trajet de l'enfant, point par point, pour la vue d'ensemble. Fait une fois. */
export interface Trajet {
  x: Float32Array;
  y: Float32Array;
  etang: Uint8Array;
  /** Les points gardés. */
  n: number;
}

export interface EtatDesEtangs {
  graine: number;
  /** Le hasard, gardé dans un nombre. */
  hasard: number;
  /** Les pas joués depuis le début. */
  pas: number;
  mode: ModeDesEtangs;
  /** Tous les étangs de la partie. */
  etangs: Etang[];
  /** Le rang de l'étang où l'on est. */
  rang: number;
  /** La forme de l'étang où l'on est. */
  forme: FormeDeLEtang;
  enfant: Patineur;
  reglages: ReglagesDeLaGlisse;
  /**
   * Les traits des patins sur l'étang où l'on est, sur tout l'écran : combien de fois chaque pixel a été rayé (au plus 255).
   * Tout le trajet reste dessiné ; c'est le dessin que le joueur fait sans le savoir.
   */
  traits: Uint8Array;
  /** Le nombre de pixels rayés depuis la dernière lecture (l'image ne se refait qu'à cet endroit). */
  traitsNeufs: number;
  /** Les pixels rayés depuis la dernière lecture, leurs indices (au plus `TRAITS_NEUFS`). */
  neufs: Uint32Array;
  /** Trop de pixels rayés depuis la dernière lecture : l'image doit relire tous les traits. */
  toutRelire: boolean;
  /** La neige qui vole. */
  flocons: NeigeQuiVole;
  etoiles: Etoiles;
  /** Les étoiles ramassées. */
  prises: number;
  /** Le pas de la dernière étoile ramassée (ou de l'arrivée sur l'étang). */
  derniereEtoile: number;
  /** Les pas qui restent avant l'étang suivant ou la vue d'ensemble (0 : on joue). */
  attente: number;
  /** Le pas où l'on est arrivé sur cet étang. */
  arrivee: number;
  /** Peter sur la rive, sa lanterne à la main : l'angle où il se tient autour de l'étang, et sa place. */
  peter: { angle: number; x: number; y: number };
  trajet: Trajet;
  /** Les pas passés dans la vue d'ensemble. */
  vue: number;
  /** Ce qui est arrivé au dernier pas. */
  evenements: EvenementDesEtangs[];
}

/** Au plus autant de pixels rayés entre deux images. */
export const TRAITS_NEUFS = 4096;

/** Un nombre de 0 à 1, tiré de l'état. */
function tirer(e: EtatDesEtangs): number {
  e.hasard = pasDuHasard(e.hasard);
  return e.hasard / 4294967296;
}

/** La forme d'un étang : un ovale bosselé, tiré de sa graine. */
function formeDe(graine: number, plan: PlanDUnEtang): FormeDeLEtang {
  let h = melange(graine, 1);
  const t = () => (h = pasDuHasard(h)) / 4294967296;
  const m = plan.bosses;
  return {
    cx: 160,
    cy: 140,
    a: plan.a,
    b: plan.b,
    bosses: [
      { k: 2, ampleur: (0.03 + t() * 0.03) * m, phase: t() * Math.PI * 2 },
      { k: 3, ampleur: (0.02 + t() * 0.03) * m, phase: t() * Math.PI * 2 },
      { k: 5, ampleur: (0.01 + t() * 0.015) * m, phase: t() * Math.PI * 2 },
    ],
  };
}

/** Le petit étang (le premier) : un ovale bosselé, tiré de la graine. Le haut de l'écran reste libre (les étoiles ramassées). */
export function formeDuPetitEtang(graine: number): FormeDeLEtang {
  return formeDe(graine, ETANGS[0]);
}

/** La graine d'un étang : le premier garde celle de la partie. */
function graineDeLEtang(graine: number, rang: number): number {
  return rang === 0 ? graine : melange(graine, 100 + rang);
}

/**
 * Pose les étoiles d'un étang, tirées de sa graine : sur la glace, loin de la congère, loin les unes des autres,
 * loin du départ. En cercle autour du milieu si le plan le demande.
 */
function poserLesEtoiles(s: Etoiles, premiere: number, rang: number, g: Etang, neige: number): void {
  let h = melange(g.graine, 11);
  const t = () => (h = pasDuHasard(h)) / 4294967296;
  const f = g.forme;
  const n = g.plan.etoiles;
  if (g.plan.enCercle) {
    // Le départ, en bas, tombe entre deux étoiles : aucune sous les patins à l'arrivée.
    const phase = Math.PI / 2 + Math.PI / n + (t() - 0.5) * 0.3;
    const r = Math.min(f.a, f.b) * 0.56;
    for (let k = 0; k < n; k++) {
      const a = phase + (k / n) * Math.PI * 2;
      s.x[premiere + k] = f.cx + Math.cos(a) * r;
      s.y[premiere + k] = f.cy + Math.sin(a) * r;
    }
  } else {
    // L'écart voulu se relâche si la glace manque de place : chaque étoile finit toujours par se poser.
    let ecart = 56;
    let k = 0;
    for (let essai = 0; k < n; essai++) {
      if (essai > 0 && essai % 200 === 0) ecart *= 0.8;
      const x = f.cx + (t() * 2 - 1) * f.a;
      const y = f.cy + (t() * 2 - 1) * f.b;
      if (profondeur(f, x, y) < neige + 16) continue;
      if (Math.hypot(x - g.departX, y - g.departY) < ecart) continue;
      let libre = true;
      for (let j = 0; j < k; j++) if (Math.hypot(x - s.x[premiere + j], y - s.y[premiere + j]) < ecart) libre = false;
      if (!libre) continue;
      s.x[premiere + k] = x;
      s.y[premiere + k] = y;
      k++;
    }
  }
  for (let k = 0; k < n; k++) {
    s.etang[premiere + k] = rang;
    s.priseAu[premiere + k] = -1;
    s.auPoint[premiere + k] = -1;
    s.note[premiere + k] = Math.floor(t() * 8);
  }
}

/** Le pied de Peter sur la rive, juste derrière la congère, à cet angle autour de l'étang. */
function placerPeter(e: EtatDesEtangs): void {
  const f = e.forme;
  const c = Math.cos(e.peter.angle);
  const s = Math.sin(e.peter.angle);
  // On cherche le bord le long du rayon, en coupant en deux.
  let dedans = 0.5;
  let dehors = 1.6;
  for (let k = 0; k < 12; k++) {
    const m = (dedans + dehors) / 2;
    if (profondeur(f, f.cx + c * f.a * m, f.cy + s * f.b * m) > -6) dedans = m;
    else dehors = m;
  }
  e.peter.x = f.cx + c * f.a * dedans;
  e.peter.y = f.cy + s * f.b * dedans;
}

/** L'enfant arrive sur un étang : au bas de la glace, il regarde vers le haut. */
function arriver(e: EtatDesEtangs, rang: number, elan: number): void {
  const g = e.etangs[rang];
  e.rang = rang;
  e.forme = g.forme;
  e.traits = g.traits;
  e.traitsNeufs = 0;
  e.toutRelire = true;
  e.arrivee = e.pas;
  e.derniereEtoile = e.pas;
  e.attente = 0;
  const p = e.enfant;
  p.x = g.departX;
  p.y = g.departY;
  p.vx = 0;
  p.vy = -elan;
  p.cap = -Math.PI / 2;
  p.pirouette = 0;
  p.dansLaNeige = false;
  p.penche = 0;
  e.flocons.vie.fill(0);
  // Peter attend en bas, à droite : là d'où l'on vient.
  e.peter.angle = Math.PI * 0.3;
  placerPeter(e);
}

/** Le départ : l'enfant au bas du premier étang, immobile, qui regarde vers le haut. */
export function etatDeDepart(graine = GRAINE_DES_ETANGS, reglages: ReglagesDeLaGlisse = reglagesDuJeu()): EtatDesEtangs {
  const etangs: Etang[] = ETANGS.map((plan, rang) => {
    const g = graineDeLEtang(graine, rang);
    const forme = formeDe(g, plan);
    return { plan, graine: g, forme, traits: new Uint8Array(W * H), departX: forme.cx, departY: forme.cy + forme.b * 0.55 };
  });
  const etoiles: Etoiles = {
    x: new Float32Array(ETOILES),
    y: new Float32Array(ETOILES),
    etang: new Uint8Array(ETOILES),
    priseAu: new Int32Array(ETOILES),
    place: new Uint8Array(ETOILES),
    auPoint: new Int32Array(ETOILES),
    note: new Uint8Array(ETOILES),
  };
  let premiere = 0;
  etangs.forEach((g, rang) => {
    poserLesEtoiles(etoiles, premiere, rang, g, reglages.neige);
    premiere += g.plan.etoiles;
  });
  const e: EtatDesEtangs = {
    graine,
    hasard: melange(graine, 2),
    pas: 0,
    mode: 'glisse',
    etangs,
    rang: 0,
    forme: etangs[0].forme,
    enfant: { x: 0, y: 0, vx: 0, vy: 0, cap: -Math.PI / 2, pirouette: 0, dansLaNeige: false, penche: 0 },
    reglages,
    traits: etangs[0].traits,
    traitsNeufs: 0,
    neufs: new Uint32Array(TRAITS_NEUFS),
    toutRelire: false,
    flocons: {
      x: new Float32Array(FLOCONS),
      y: new Float32Array(FLOCONS),
      z: new Float32Array(FLOCONS),
      vx: new Float32Array(FLOCONS),
      vy: new Float32Array(FLOCONS),
      vz: new Float32Array(FLOCONS),
      vie: new Uint8Array(FLOCONS),
    },
    etoiles,
    prises: 0,
    derniereEtoile: 0,
    attente: 0,
    arrivee: 0,
    peter: { angle: 0, x: 0, y: 0 },
    trajet: { x: new Float32Array(POINTS_DU_TRAJET), y: new Float32Array(POINTS_DU_TRAJET), etang: new Uint8Array(POINTS_DU_TRAJET), n: 0 },
    vue: 0,
    evenements: [],
  };
  arriver(e, 0, 0);
  e.toutRelire = false;
  return e;
}

/** Raye un pixel de la glace. */
function rayer(e: EtatDesEtangs, x: number, y: number): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = yi * W + xi;
  if (e.traits[i] < 255) e.traits[i]++;
  if (e.traitsNeufs < TRAITS_NEUFS) e.neufs[e.traitsNeufs++] = i;
  else e.toutRelire = true;
}

/** Un trait droit d'un point à l'autre, pixel par pixel. */
function trait(e: EtatDesEtangs, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  // Le premier point a déjà été rayé au pas d'avant.
  for (let k = 1; k <= n; k++) rayer(e, x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
}

/** L'écart entre les deux patins, en pixels, de part et d'autre de la marche. */
const ECART = 1.5;

/** Les flocons : lancés par le « pouf », ils montent, retombent et fondent dans la neige. */
function lancerLesFlocons(e: EtatDesEtangs, force: number, nx: number, ny: number): void {
  const f = e.flocons;
  const combien = Math.round(10 + force * 26);
  let lances = 0;
  for (let i = 0; i < FLOCONS && lances < combien; i++) {
    if (f.vie[i] > 0) continue;
    const a = Math.atan2(ny, nx) + (tirer(e) - 0.5) * 2.6;
    const v = 15 + tirer(e) * 45 * (0.4 + force);
    f.x[i] = e.enfant.x + (tirer(e) - 0.5) * 6;
    f.y[i] = e.enfant.y + (tirer(e) - 0.5) * 4;
    f.z[i] = 1 + tirer(e) * 3;
    f.vx[i] = Math.cos(a) * v;
    f.vy[i] = Math.sin(a) * v * 0.7;
    f.vz[i] = 30 + tirer(e) * 50 * (0.5 + force);
    f.vie[i] = 25 + Math.floor(tirer(e) * 30);
    lances++;
  }
}

function avancerLesFlocons(e: EtatDesEtangs): void {
  const f = e.flocons;
  const dt = 1 / 50;
  for (let i = 0; i < FLOCONS; i++) {
    if (f.vie[i] === 0) continue;
    f.vz[i] -= 160 * dt;
    f.x[i] += f.vx[i] * dt;
    f.y[i] += f.vy[i] * dt;
    f.z[i] += f.vz[i] * dt;
    f.vx[i] *= 0.96;
    f.vy[i] *= 0.96;
    if (f.z[i] <= 0) {
      f.z[i] = 0;
      f.vx[i] = 0;
      f.vy[i] = 0;
      f.vz[i] = 0;
    }
    f.vie[i]--;
  }
}

const normale = { x: 0, y: 0 };

/** Garde un point du trajet, tous les deux pixels au moins. Quand la réserve est pleine, on n'en garde plus. */
function garderLeTrajet(e: EtatDesEtangs): void {
  const t = e.trajet;
  if (t.n >= POINTS_DU_TRAJET) return;
  const p = e.enfant;
  if (t.n > 0 && t.etang[t.n - 1] === e.rang && Math.hypot(p.x - t.x[t.n - 1], p.y - t.y[t.n - 1]) < 2) return;
  t.x[t.n] = p.x;
  t.y[t.n] = p.y;
  t.etang[t.n] = e.rang;
  t.n++;
}

/** Les étoiles qui restent sur l'étang où l'on est. */
export function etoilesQuiRestent(e: EtatDesEtangs): number {
  let n = 0;
  for (let i = 0; i < ETOILES; i++) if (e.etoiles.etang[i] === e.rang && e.etoiles.priseAu[i] < 0) n++;
  return n;
}

/**
 * L'étoile que le jeu fait briller plus fort quand on traîne : la plus proche de l'enfant parmi celles qui restent.
 * Rend −1 tant qu'on ne traîne pas.
 */
export function etoileAidee(e: EtatDesEtangs): number {
  if (e.mode !== 'glisse' || e.pas - e.derniereEtoile < REGLES.aide) return -1;
  let choix = -1;
  let pres = Infinity;
  for (let i = 0; i < ETOILES; i++) {
    if (e.etoiles.etang[i] !== e.rang || e.etoiles.priseAu[i] >= 0) continue;
    const d = Math.hypot(e.etoiles.x[i] - e.enfant.x, e.etoiles.y[i] - e.enfant.y);
    if (d < pres) {
      pres = d;
      choix = i;
    }
  }
  return choix;
}

/** L'enfant passe sur une étoile : elle est ramassée. La dernière de l'étang ouvre la suite. */
function ramasser(e: EtatDesEtangs): void {
  const s = e.etoiles;
  const p = e.enfant;
  for (let i = 0; i < ETOILES; i++) {
    if (s.etang[i] !== e.rang || s.priseAu[i] >= 0) continue;
    if (Math.hypot(s.x[i] - p.x, s.y[i] - p.y) > REGLES.rayon) continue;
    s.priseAu[i] = e.pas;
    s.place[i] = e.prises++;
    s.auPoint[i] = Math.max(0, e.trajet.n - 1);
    e.derniereEtoile = e.pas;
    e.evenements.push('etoile');
    if (etoilesQuiRestent(e) === 0) e.attente = REGLES.attente;
  }
}

/** Peter suit l'enfant le long de la rive, à son pas. */
function suivre(e: EtatDesEtangs): void {
  const f = e.forme;
  const vise = Math.atan2((e.enfant.y - f.cy) / f.b, (e.enfant.x - f.cx) / f.a);
  let ecart = vise - e.peter.angle;
  while (ecart > Math.PI) ecart -= Math.PI * 2;
  while (ecart < -Math.PI) ecart += Math.PI * 2;
  // Il ne court pas : il marche, et s'arrête quand l'enfant est près de lui.
  const pas = 0.0035;
  if (Math.abs(ecart) < 0.25) return;
  e.peter.angle += ecart > 0 ? pas : -pas;
  placerPeter(e);
}

/**
 * Avance d'un pas : la glisse, les traits des patins, la neige qui vole, les étoiles, la suite des étangs,
 * la vue d'ensemble. Rend ce qui est arrivé.
 */
export function avancer(e: EtatDesEtangs, c: CommandeDeGlisse): readonly EvenementDesEtangs[] {
  if (e.mode === 'fini') {
    e.evenements.length = 0;
    return e.evenements;
  }
  if (e.mode === 'vue') {
    // On regarde le dessin. Plus rien ne bouge sur la glace.
    e.evenements.length = 0;
    e.vue++;
    e.pas++;
    if (e.vue >= DUREE_DE_LA_VUE) {
      e.mode = 'fini';
      e.evenements.push('fini');
    }
    return e.evenements;
  }
  const p = e.enfant;
  const x0 = p.x;
  const y0 = p.y;
  const cap0 = Math.atan2(p.vy, p.vx);
  const pouf = glisser(p, c, e.forme, e.reglages, e.evenements as EvenementDeGlisse[]);
  // Les deux patins rayent la glace, de part et d'autre de la marche ; pas dans la neige, ni à l'arrêt.
  if (!p.dansLaNeige && Math.hypot(p.x - x0, p.y - y0) > 0.05) {
    const cap1 = Math.atan2(p.vy, p.vx);
    for (let cote = -1; cote <= 1; cote += 2) {
      const ox0 = -Math.sin(cap0) * ECART * cote;
      const oy0 = Math.cos(cap0) * ECART * cote;
      const ox1 = -Math.sin(cap1) * ECART * cote;
      const oy1 = Math.cos(cap1) * ECART * cote;
      trait(e, x0 + ox0, y0 + oy0, p.x + ox1, p.y + oy1);
    }
    garderLeTrajet(e);
  }
  if (pouf > 0) {
    // La neige vole vers le dehors et vers le haut, du côté de la congère.
    const u = e.forme;
    const dx = p.x - u.cx;
    const dy = p.y - u.cy;
    const l = Math.hypot(dx, dy) || 1;
    normale.x = dx / l;
    normale.y = dy / l;
    lancerLesFlocons(e, pouf, normale.x, normale.y);
  }
  avancerLesFlocons(e);
  ramasser(e);
  suivre(e);
  e.pas++;
  // La dernière étoile de l'étang est ramassée : on glisse encore un peu, puis la suite.
  if (e.attente > 0 && --e.attente === 0) {
    if (e.rang + 1 < e.etangs.length) {
      arriver(e, e.rang + 1, 45);
      e.evenements.push('etang');
    } else {
      e.mode = 'vue';
      e.vue = 0;
      p.vx = 0;
      p.vy = 0;
      e.evenements.push('vue');
    }
  }
  return e.evenements;
}

/**
 * Lit les pixels rayés depuis la dernière fois, et remet le compte à zéro.
 * S'il y en a eu trop, rend faux : il faut tout relire dans `traits`.
 */
export function lireLesTraitsNeufs(e: EtatDesEtangs, chaque: (i: number, fois: number) => void): boolean {
  const complet = !e.toutRelire;
  if (complet) for (let k = 0; k < e.traitsNeufs; k++) chaque(e.neufs[k], e.traits[e.neufs[k]]);
  e.traitsNeufs = 0;
  e.toutRelire = false;
  return complet;
}

/** La vitesse de l'enfant, en pixels par seconde. */
export function vitesse(e: EtatDesEtangs): number {
  return Math.hypot(e.enfant.vx, e.enfant.vy);
}
