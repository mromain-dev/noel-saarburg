/**
 * L'état des étangs gelés en isométrique : les trois tableaux, l'enfant qui glisse, les traits de ses patins,
 * les treize étoiles, Peter qui suit l'enfant le long de la berge, l'aide discrète, la neige qui vole, la fin.
 * Sans Phaser. Le hasard passe par la graine (`melange`, `pasDuHasard`) : la même graine et les mêmes commandes
 * donnent le même trajet, la même neige, les mêmes traits.
 *
 * On ne perd pas : pas de chronomètre, pas de vie, pas de chute dans le vide.
 */

import { melange, pasDuHasard } from '../core/hasard';
import { DEPART, type Porte, type Tableau, carteDesEtangs, portesDes, sol, tableauEn } from './carte';
import { DELAI_AIDE, type Etoile, HAUTEUR_ETOILE, RAYON_ETOILE, choisirEtoileAidee, estFini, placerLesEtoiles } from './etoiles';
import { type CommandeDeGlisse, type EvenementDeGlisse, type Patineur, type ReglagesDeLaGlisse, glisser, patineurEn, reglagesDuJeu } from './glisse';
import { COLONNES, RANGEES } from './iso';

/** La graine du jeu pour les étangs. */
export const GRAINE_DES_ETANGS = 1986;

/** Les flocons de la congère : autant au plus à la fois. */
export const FLOCONS = 48;

/** Les traits des patins se notent sur une grille fine : autant de points par case, de chaque côté. */
export const FINESSE = 16;
/** La largeur et la hauteur de la grille des traits d'un tableau. */
export const TRAITS_L = COLONNES * FINESSE;
export const TRAITS_H = RANGEES * FINESSE;

/** Au plus autant de points de trait neufs entre deux images. */
export const TRAITS_NEUFS = 4096;

/** La fin : la vue s'élève, on voit les trois étangs ensemble ; l'écran rend la main après ce nombre de pas. */
export const DUREE_DE_LA_FIN = 9 * 50;

/** Ce qui peut arriver à un pas des étangs. */
export type EvenementDesEtangs = EvenementDeGlisse | 'etoile' | 'changement-etang' | 'fini';

/** La neige qui vole quand l'enfant tombe dans la neige : un tableau par grandeur, fait une fois (aucune mémoire jetée). */
export interface NeigeQuiVole {
  /** Dans le monde, en cases ; z en niveaux. */
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  /** Les pas qui restent à vivre (0 : le flocon est libre). */
  vie: Uint8Array;
}

/** Peter, sur la berge, sa lanterne à la main : il suit l'enfant le long de son chemin. */
export interface PeterSurLaRive {
  /** Où il en est sur le chemin du tableau, de 0 (le premier point) à 1 (le dernier). */
  s: number;
  x: number;
  y: number;
  z: number;
  /** Il marche, ce pas-ci. */
  marche: boolean;
  /** Ses pas, pour l'image (le balancement de la lanterne). */
  pas: number;
}

export interface EtatDesEtangs {
  graine: number;
  /** Le hasard, gardé dans un nombre. */
  hasard: number;
  /** Les pas joués depuis le début. */
  pas: number;
  /** Les trois tableaux, posés dans un seul monde. */
  etangs: readonly Tableau[];
  /** Les passages entre les tableaux. */
  portes: readonly Porte[];
  /** Le tableau où se trouve l'enfant (0, 1 ou 2). */
  etangIndex: number;
  enfant: Patineur;
  reglages: ReglagesDeLaGlisse;
  /** Les traits des patins, une grille par tableau (TRAITS_L × TRAITS_H) : tout le trajet reste dessiné. */
  traitsParEtang: Uint8Array[];
  /** Les points de trait neufs depuis la dernière lecture : tableau × 65536 + indice dans la grille. */
  neufs: Uint32Array;
  /** Leur nombre. */
  traitsNeufs: number;
  /** Trop de points neufs depuis la dernière lecture : l'image doit relire tous les traits. */
  toutRelire: boolean;
  /** Où étaient les patins au pas d'avant (dans le monde), pour tracer sans trou ; NaN : pas de trait. */
  patinAvant: Float64Array;
  /** Les treize étoiles réparties sur les trois étangs. */
  etoiles: Etoile[];
  /** Le nombre d'étoiles ramassées. */
  etoilesRamassees: number;
  /** La note de la dernière étoile ramassée (0 à 7, ou -1 avant la première). */
  derniereNote: number;
  /** Les étangs déjà visités. */
  etangsVisites: boolean[];
  /** Les pas écoulés sans nouvelle étoile (pour l'aide discrète). */
  pasSansEtoile: number;
  /** L'identifiant de l'étoile qui brille plus fort (-1 : aucune). */
  etoileAidee: number;
  /** Vrai une fois la condition de fin atteinte. */
  fini: boolean;
  /** Les pas depuis la fin (la vue d'ensemble). */
  pasDeLaFin: number;
  peter: PeterSurLaRive;
  /** La neige qui vole. */
  flocons: NeigeQuiVole;
  /** Ce qui est arrivé au dernier pas. */
  evenements: EvenementDesEtangs[];
}

/** Un nombre de 0 à 1, tiré de l'état. */
function tirer(e: EtatDesEtangs): number {
  e.hasard = pasDuHasard(e.hasard);
  return e.hasard / 4294967296;
}

/** Le départ : l'enfant en bas du petit étang, immobile, qui regarde vers le haut de l'écran. */
export function etatDeDepart(graine = GRAINE_DES_ETANGS, reglages: ReglagesDeLaGlisse = reglagesDuJeu()): EtatDesEtangs {
  const etangs = carteDesEtangs();
  const e: EtatDesEtangs = {
    graine,
    hasard: melange(graine, 2),
    pas: 0,
    etangs,
    portes: portesDes(etangs),
    etangIndex: 0,
    enfant: patineurEn(etangs, DEPART[0], DEPART[1]),
    reglages,
    traitsParEtang: etangs.map(() => new Uint8Array(TRAITS_L * TRAITS_H)),
    neufs: new Uint32Array(TRAITS_NEUFS),
    traitsNeufs: 0,
    toutRelire: false,
    patinAvant: new Float64Array([NaN, NaN, NaN, NaN]),
    etoiles: placerLesEtoiles(etangs),
    etoilesRamassees: 0,
    derniereNote: -1,
    etangsVisites: etangs.map((_, i) => i === 0),
    pasSansEtoile: 0,
    etoileAidee: -1,
    fini: false,
    pasDeLaFin: 0,
    peter: { s: 0, x: 0, y: 0, z: 0, marche: false, pas: 0 },
    flocons: {
      x: new Float32Array(FLOCONS),
      y: new Float32Array(FLOCONS),
      z: new Float32Array(FLOCONS),
      vx: new Float32Array(FLOCONS),
      vy: new Float32Array(FLOCONS),
      vz: new Float32Array(FLOCONS),
      vie: new Uint8Array(FLOCONS),
    },
    evenements: [],
  };
  placerPeter(e, true);
  return e;
}

/** Met l'enfant ailleurs, immobile (pour ouvrir un étang directement, ou pour les tests). */
export function poserLEnfant(e: EtatDesEtangs, x: number, y: number): void {
  e.enfant = patineurEn(e.etangs, x, y);
  e.etangIndex = Math.max(0, tableauEn(e.etangs, x, y));
  e.etangsVisites[e.etangIndex] = true;
  e.patinAvant.fill(NaN);
  e.toutRelire = true;
  placerPeter(e, true);
}

/** L'étang qui s'ouvre au départ : l'enfant à l'entrée de cet étang (0, 1 ou 2). */
export function ouvrirLEtang(e: EtatDesEtangs, index: number): void {
  const t = e.etangs[index];
  const entree: readonly [number, number] = index === 0 ? [DEPART[0] - t.ox, DEPART[1] - t.oy] : index === 1 ? [1.5, 4.5] : [8.5, 7.5];
  poserLEnfant(e, t.ox + entree[0], t.oy + entree[1]);
}

/** La vitesse de l'enfant, en cases par seconde. */
export function vitesse(e: EtatDesEtangs): number {
  return Math.sqrt(e.enfant.vx * e.enfant.vx + e.enfant.vy * e.enfant.vy);
}

/** Le point du chemin de Peter le plus proche de l'enfant (de 0 à 1), sur le tableau de l'enfant. */
function cibleDePeter(e: EtatDesEtangs): number {
  const t = e.etangs[e.etangIndex];
  const a = t.chemin[0];
  const b = t.chemin[t.chemin.length - 1];
  const ax = a[0];
  const ay = a[1];
  const bx = b[0];
  const by = b[1];
  const px = e.enfant.x - t.ox;
  const py = e.enfant.y - t.oy;
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  return Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
}

/** Pose Peter à son point du chemin ; `sauter` : d'un coup, près de l'enfant (il l'a suivi par le chenal). */
function placerPeter(e: EtatDesEtangs, sauter: boolean): void {
  const p = e.peter;
  if (sauter) p.s = cibleDePeter(e);
  const t = e.etangs[e.etangIndex];
  const a = t.chemin[0];
  const b = t.chemin[t.chemin.length - 1];
  p.x = t.ox + a[0] + (b[0] - a[0]) * p.s;
  p.y = t.oy + a[1] + (b[1] - a[1]) * p.s;
  p.z = sol(e.etangs, p.x, p.y);
}

/** Peter marche vers le point de la berge le plus proche de l'enfant, sans se presser. */
function avancerPeter(e: EtatDesEtangs): void {
  const p = e.peter;
  const t = e.etangs[e.etangIndex];
  const a = t.chemin[0];
  const b = t.chemin[t.chemin.length - 1];
  const lx = b[0] - a[0];
  const ly = b[1] - a[1];
  const longueur = Math.sqrt(lx * lx + ly * ly) || 1;
  const cible = cibleDePeter(e);
  // 1,2 case par seconde ; il ne bouge pas pour un rien.
  const pas = (1.2 * 0.02) / longueur;
  const ecart = cible - p.s;
  p.marche = Math.abs(ecart) * longueur > 0.6;
  if (p.marche) {
    p.s += Math.sign(ecart) * Math.min(pas, Math.abs(ecart));
    p.pas++;
  }
  placerPeter(e, false);
}

/** Lance des flocons de neige de la congère, autour de l'enfant (élan de 0 à 1). */
function fairePouf(e: EtatDesEtangs, elan: number): void {
  const f = e.flocons;
  const n = Math.round(10 + elan * 22);
  let lances = 0;
  for (let i = 0; i < FLOCONS && lances < n; i++) {
    if (f.vie[i] > 0) continue;
    const a = tirer(e) * Math.PI * 2;
    const v = (0.6 + tirer(e) * 1.6) * (0.5 + elan);
    f.x[i] = e.enfant.x;
    f.y[i] = e.enfant.y;
    f.z[i] = e.enfant.z + 0.2;
    f.vx[i] = Math.cos(a) * v + e.enfant.vx * 0.2;
    f.vy[i] = Math.sin(a) * v + e.enfant.vy * 0.2;
    f.vz[i] = 3 + tirer(e) * 5 * (0.4 + elan);
    f.vie[i] = 20 + Math.floor(tirer(e) * 25);
    lances++;
  }
}

function avancerFlocons(e: EtatDesEtangs): void {
  const f = e.flocons;
  for (let i = 0; i < FLOCONS; i++) {
    if (f.vie[i] === 0) continue;
    f.vie[i]--;
    f.vx[i] *= 0.95;
    f.vy[i] *= 0.95;
    f.vz[i] -= 0.5;
    f.x[i] += f.vx[i] * 0.02;
    f.y[i] += f.vy[i] * 0.02;
    f.z[i] += f.vz[i] * 0.02;
    const s = sol(e.etangs, f.x[i], f.y[i]);
    if (f.z[i] < s && s < 100) f.vie[i] = 0;
  }
}

/** Note un point de trait de la grille du tableau, et le garde comme neuf pour l'image. */
function marquer(e: EtatDesEtangs, etang: number, gx: number, gy: number): void {
  if (gx < 0 || gy < 0 || gx >= TRAITS_L || gy >= TRAITS_H) return;
  const i = gy * TRAITS_L + gx;
  const grille = e.traitsParEtang[etang];
  if (grille[i]) return;
  grille[i] = 1;
  if (e.traitsNeufs < TRAITS_NEUFS) e.neufs[e.traitsNeufs++] = etang * 65536 + i;
  else e.toutRelire = true;
}

/** Trace un trait de patin, du point d'avant au point de maintenant, dans la grille du tableau. */
function tracer(e: EtatDesEtangs, etang: number, x0: number, y0: number, x1: number, y1: number): void {
  const t = e.etangs[etang];
  const ax = (x0 - t.ox) * FINESSE;
  const ay = (y0 - t.oy) * FINESSE;
  const bx = (x1 - t.ox) * FINESSE;
  const by = (y1 - t.oy) * FINESSE;
  const n = Math.min(64, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
  for (let k = 0; k <= n; k++) {
    const u = n === 0 ? 1 : k / n;
    marquer(e, etang, Math.floor(ax + (bx - ax) * u), Math.floor(ay + (by - ay) * u));
  }
}

/** Les deux patins, un peu de chaque côté de la marche ; ils rayent la glace quand l'enfant y glisse. */
function rayer(e: EtatDesEtangs): void {
  const p = e.enfant;
  const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
  const avant = e.patinAvant;
  if (!p.surLaGlace || v < 0.25) {
    avant.fill(NaN);
    return;
  }
  const ux = p.vx / v;
  const uy = p.vy / v;
  const ecart = 0.07;
  const gx = p.x - uy * ecart;
  const gy = p.y + ux * ecart;
  const dx = p.x + uy * ecart;
  const dy = p.y - ux * ecart;
  if (!Number.isNaN(avant[0])) {
    tracer(e, e.etangIndex, avant[0], avant[1], gx, gy);
    tracer(e, e.etangIndex, avant[2], avant[3], dx, dy);
  }
  avant[0] = gx;
  avant[1] = gy;
  avant[2] = dx;
  avant[3] = dy;
}

/** Ramasse les étoiles que l'enfant touche, rend vrai s'il en a pris une. */
function ramasser(e: EtatDesEtangs): boolean {
  const p = e.enfant;
  let prise = false;
  for (let i = 0; i < e.etoiles.length; i++) {
    const s = e.etoiles[i];
    if (s.ramassee || s.etang !== e.etangIndex) continue;
    const dx = s.x - p.x;
    const dy = s.y - p.y;
    if (dx * dx + dy * dy > RAYON_ETOILE * RAYON_ETOILE) continue;
    if (Math.abs(p.z - s.z) > HAUTEUR_ETOILE) continue;
    s.ramassee = true;
    e.etoilesRamassees++;
    e.derniereNote = s.note;
    prise = true;
  }
  return prise;
}

const evenementsDeGlisse: EvenementDeGlisse[] = [];

/** Avance les étangs d'un pas. Rend ce qui est arrivé (le même tableau à chaque pas, vidé d'abord). */
export function avancer(e: EtatDesEtangs, c: CommandeDeGlisse): EvenementDesEtangs[] {
  const evs = e.evenements;
  evs.length = 0;
  e.pas++;

  if (e.fini) {
    // La fin : l'enfant ralentit, les étoiles remontent ; la vue s'élève (l'image s'en charge).
    e.pasDeLaFin++;
    e.enfant.vx *= 0.96;
    e.enfant.vy *= 0.96;
    avancerFlocons(e);
    return evs;
  }

  const pouf = glisser(e.enfant, c, e.etangs, e.reglages, evenementsDeGlisse);
  for (let i = 0; i < evenementsDeGlisse.length; i++) evs.push(evenementsDeGlisse[i]);
  if (pouf > 0) fairePouf(e, pouf);
  avancerFlocons(e);

  // Le passage d'un tableau à l'autre : l'écran change d'un coup.
  const ici = tableauEn(e.etangs, e.enfant.x, e.enfant.y);
  if (ici >= 0 && ici !== e.etangIndex) {
    e.etangIndex = ici;
    e.etangsVisites[ici] = true;
    e.patinAvant.fill(NaN);
    e.toutRelire = true;
    // Les flocons de l'autre tableau s'arrêtent.
    e.flocons.vie.fill(0);
    placerPeter(e, true);
    evs.push('changement-etang');
  }

  rayer(e);
  avancerPeter(e);

  if (ramasser(e)) {
    e.pasSansEtoile = 0;
    e.etoileAidee = -1;
    evs.push('etoile');
  } else {
    e.pasSansEtoile++;
    if (e.pasSansEtoile >= DELAI_AIDE && e.etoileAidee < 0) e.etoileAidee = choisirEtoileAidee(e.etoiles, e.etangIndex);
  }
  // L'étoile aidée ramassée entre-temps : une autre prendra sa place au prochain délai.
  if (e.etoileAidee >= 0 && e.etoiles[e.etoileAidee].ramassee) e.etoileAidee = -1;

  if (!e.fini && estFini(e.etoiles, e.etoilesRamassees)) {
    e.fini = true;
    e.pasDeLaFin = 0;
    evs.push('fini');
  }
  return evs;
}

/** Lit et vide les points de trait neufs (pour l'image). Rend leur nombre ; −1 s'il faut tout relire. */
export function lireLesTraitsNeufs(e: EtatDesEtangs): number {
  if (e.toutRelire) {
    e.toutRelire = false;
    e.traitsNeufs = 0;
    return -1;
  }
  const n = e.traitsNeufs;
  e.traitsNeufs = 0;
  return n;
}
