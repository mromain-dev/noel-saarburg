/**
 * L'état des étangs gelés : la carte des trois étangs, l'enfant qui glisse, les traits de ses patins,
 * les treize étoiles, l'aide discrète, la neige qui vole, la fin.
 * Sans Phaser. Le hasard passe par la graine (`melange`, `pasDuHasard`) : la même graine et les mêmes commandes
 * donnent le même trajet, la même neige, les mêmes traits.
 *
 * Étape 2 réduite (PLAN_NOEL.md, partie 0, session N5) : trois étangs (petit, grand avec île, lune), 13 étoiles,
 * pas de défaite.
 */

import { H, W } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import { ARRIVEE_CHENAL, type Etang, carteDesEtangs, chenalFranchi } from './carte';
import { DELAI_AIDE, type Etoile, RAYON_ETOILE, choisirEtoileAidee, estFini, placerLesEtoiles } from './etoiles';
import { type CommandeDeGlisse, type EvenementDeGlisse, type FormeDeLEtang, type Patineur, type ReglagesDeLaGlisse, glisser, profondeur, reglagesDuJeu } from './glisse';

/** La graine du jeu pour les étangs. */
export const GRAINE_DES_ETANGS = 1986;

/** Les flocons de la congère : autant au plus à la fois. */
export const FLOCONS = 48;

/** Ce qui peut arriver à un pas des étangs. */
export type EvenementDesEtangs = EvenementDeGlisse | 'etoile' | 'changement-etang' | 'fini';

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

export interface EtatDesEtangs {
  graine: number;
  /** Le hasard, gardé dans un nombre. */
  hasard: number;
  /** Les pas joués depuis le début. */
  pas: number;
  /** Les trois étangs reliés par des chenaux. */
  etangs: readonly Etang[];
  /** L'étang où se trouve l'enfant (0, 1 ou 2). */
  etangIndex: number;
  /** La forme de l'étang courant (toujours `etangs[etangIndex].forme`). */
  forme: FormeDeLEtang;
  enfant: Patineur;
  reglages: ReglagesDeLaGlisse;
  /** Les traits des patins, un tampon par étang. */
  traitsParEtang: Uint8Array[];
  /**
   * Les traits des patins de l'étang courant (toujours `traitsParEtang[etangIndex]`).
   * Tout le trajet reste dessiné ; c'est le dessin que le joueur fait sans le savoir.
   */
  traits: Uint8Array;
  /** Le nombre de pixels rayés depuis la dernière lecture (l'image ne se refait qu'à cet endroit). */
  traitsNeufs: number;
  /** Les pixels rayés depuis la dernière lecture, leurs indices (au plus `TRAITS_NEUFS`). */
  neufs: Uint32Array;
  /** Trop de pixels rayés depuis la dernière lecture (ou changement d'étang) : l'image doit relire tous les traits. */
  toutRelire: boolean;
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
  /** La neige qui vole. */
  flocons: NeigeQuiVole;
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

/** Le petit étang (le premier) : un ovale bosselé avec son chenal est, tiré de la graine. */
export function formeDuPetitEtang(graine: number): FormeDeLEtang {
  return carteDesEtangs(graine)[0].forme;
}

/** Le départ : l'enfant au bas du petit étang, immobile, qui regarde vers le haut. */
export function etatDeDepart(graine = GRAINE_DES_ETANGS, reglages: ReglagesDeLaGlisse = reglagesDuJeu()): EtatDesEtangs {
  const etangs = carteDesEtangs(graine);
  const forme = etangs[0].forme;
  const traitsParEtang = etangs.map(() => new Uint8Array(W * H));
  return {
    graine,
    hasard: melange(graine, 2),
    pas: 0,
    etangs,
    etangIndex: 0,
    forme,
    enfant: { x: forme.cx, y: forme.cy + forme.b * 0.55, vx: 0, vy: 0, cap: -Math.PI / 2, pirouette: 0, dansLaNeige: false, penche: 0 },
    reglages,
    traitsParEtang,
    traits: traitsParEtang[0],
    traitsNeufs: 0,
    neufs: new Uint32Array(TRAITS_NEUFS),
    toutRelire: false,
    etoiles: placerLesEtoiles(etangs),
    etoilesRamassees: 0,
    derniereNote: -1,
    etangsVisites: etangs.map((_, i) => i === 0),
    pasSansEtoile: 0,
    etoileAidee: -1,
    fini: false,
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

/** Avance d'un pas : la glisse, les traits, la neige, les chenaux, les étoiles, l'aide et la fin. */
export function avancer(e: EtatDesEtangs, c: CommandeDeGlisse): readonly EvenementDesEtangs[] {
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
  }
  if (pouf > 0) {
    // La neige vole vers le dehors et vers le haut, du côté de la congère (rive ou île).
    profondeur(e.forme, p.x, p.y, normale);
    lancerLesFlocons(e, pouf, normale.x, normale.y);
  }
  avancerLesFlocons(e);

  // Traversée d'un chenal vers l'étang voisin.
  const ch = chenalFranchi(e.etangs[e.etangIndex], p.x, p.y);
  if (ch) {
    e.etangIndex = ch.vers;
    e.forme = e.etangs[ch.vers].forme;
    e.traits = e.traitsParEtang[ch.vers];
    e.traitsNeufs = 0;
    e.toutRelire = true;
    e.etangsVisites[ch.vers] = true;
    e.flocons.vie.fill(0);
    const marge = Math.max(2, ch.demiLargeur - e.reglages.neige - 2);
    if (ch.coteArrivee === 'ouest') {
      const dec = Math.max(-marge, Math.min(marge, p.y - ch.position));
      p.x = ARRIVEE_CHENAL;
      p.y = ch.positionArrivee + dec;
      if (p.vx < 24) p.vx = 24;
    } else if (ch.coteArrivee === 'est') {
      const dec = Math.max(-marge, Math.min(marge, p.y - ch.position));
      p.x = W - ARRIVEE_CHENAL;
      p.y = ch.positionArrivee + dec;
      if (p.vx > -24) p.vx = -24;
    } else if (ch.coteArrivee === 'nord') {
      const dec = Math.max(-marge, Math.min(marge, p.x - ch.position));
      p.x = ch.positionArrivee + dec;
      p.y = ARRIVEE_CHENAL;
      if (p.vy < 24) p.vy = 24;
    } else {
      const dec = Math.max(-marge, Math.min(marge, p.x - ch.position));
      p.x = ch.positionArrivee + dec;
      p.y = H - ARRIVEE_CHENAL;
      if (p.vy > -24) p.vy = -24;
    }
    p.dansLaNeige = false;
    e.evenements.push('changement-etang');
  }

  // Ramassage des étoiles de l'étang courant.
  let ramasseeCePas = false;
  const r2 = RAYON_ETOILE * RAYON_ETOILE;
  for (let i = 0; i < e.etoiles.length; i++) {
    const s = e.etoiles[i];
    if (s.ramassee || s.etang !== e.etangIndex) continue;
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    if (dx * dx + dy * dy <= r2) {
      s.ramassee = true;
      e.etoilesRamassees++;
      e.derniereNote = s.note;
      e.pasSansEtoile = 0;
      e.etoileAidee = -1;
      ramasseeCePas = true;
      e.evenements.push('etoile');
    }
  }

  // Aide discrète après deux minutes sans nouvelle étoile, puis vérification de la fin.
  if (!e.fini) {
    if (!ramasseeCePas) e.pasSansEtoile++;
    if (e.pasSansEtoile >= DELAI_AIDE) {
      if (e.etoileAidee < 0 || e.etoiles[e.etoileAidee].ramassee || e.etoiles[e.etoileAidee].etang !== e.etangIndex) {
        e.etoileAidee = choisirEtoileAidee(e.etoiles, e.etangIndex);
      }
    }
    if (estFini(e.etoiles, e.etoilesRamassees)) {
      e.fini = true;
      e.etoileAidee = -1;
      e.evenements.push('fini');
    }
  }

  e.pas++;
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
