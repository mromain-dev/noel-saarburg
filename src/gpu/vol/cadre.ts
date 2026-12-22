/**
 * Le soleil, à la fin du vol : tout ce que l'effet de la puce graphique (soleil.ts) reçoit, calculé ici. Sans Phaser, sans puce, testé.
 *
 * La logique du vol ne change pas (src/evasion/vol/vol.ts) : la navette y file vers la droite, à la hauteur du soleil. Ici, la même course se
 * voit en perspective : le soleil est au bout du chemin, et la navette s'en va vers lui, de plus en plus petite. Le blanc arrive
 * au même pas qu'avant (`FIN_EN_BLANC`).
 */

import { PAS } from '../../config';
import type { EtatDuVol, Mode, Navette, Temps } from '../../evasion/vol/etat';
import { SOLEIL, hauteurDuSoleil } from '../../evasion/vol/rendu';
import { DUREE } from '../../evasion/vol/vagues';
import { DEFILEMENT, FIN_EN_BLANC } from '../../evasion/vol/vol';
import { bayer } from '../../gfx/palette';

/** L'effet entre quand la dernière neige a fini de tomber, sans qu'on le voie : sa lumière part de rien. */
export const ENTREE = 250;
/** S'il n'est prêt qu'en route, il entre en ce temps, en pas. */
export const ENTREE_EN_ROUTE = 100;

/** L'effet a-t-il quelque chose à montrer ? Une fois l'image toute blanche, l'image peinte suffit : c'est le même blanc. */
export function soleilVisible(temps: Temps, pasDuTemps: number, mode: Mode): boolean {
  return temps === 'ciel' && mode !== 'defaite' && pasDuTemps >= ENTREE && pasDuTemps < DUREE.ciel + FIN_EN_BLANC;
}

/** Une montée douce, de 0 à 1. */
export function doux(x: number): number {
  const v = Math.max(0, Math.min(1, x));
  return v * v * (3 - 2 * v);
}

/** La lumière du matin, de 0 à 1, au pas `p` du ciel : elle monte avec le soleil, jusqu'au bout. */
export const lumiereDuMatin = (p: number): number => doux((p - ENTREE) / (DUREE.ciel - ENTREE));

/** L'élan de la fin, de 0 (on pilote encore) à 1 (tout est blanc). */
export const elanDeLaFin = (p: number): number => Math.max(0, Math.min(1, (p - DUREE.ciel) / FIN_EN_BLANC));

/**
 * Le blanc de la fin : une part pour toute l'image (`partout`), et une autour du soleil, qui s'élargit (`rayon`, en pixels).
 * Il naît du soleil et gagne tout, sans éclair : la part de blanc d'un point ne fait que monter, et finit à 1 partout.
 */
export function blancDeLaFin(elan: number, sortie: { partout: number; rayon: number }): void {
  sortie.partout = doux((elan - 0.35) / 0.65) ** 1.2;
  sortie.rayon = 330 * elan ** 2.4;
}

/** La part de blanc à `d` pixels du soleil : le même calcul que dans soleil.wgsl. */
export function partDeBlanc(d: number, b: { partout: number; rayon: number }): number {
  const autour = b.rayon > 0 ? Math.exp(-((d / b.rayon) ** 2)) : 0;
  return b.partout + (1 - b.partout) * autour * autour * Math.min(1, b.rayon / 40);
}

/** Où et comment la navette se voit. */
export interface NavetteVue {
  x: number;
  y: number;
  /** Sa taille : 1 quand on pilote, puis de plus en plus petite. */
  echelle: number;
  /** Sa largeur de trois quarts : elle tourne le nez vers le soleil. */
  largeur: number;
  /** L'angle de son nez, en radians (négatif : vers le haut de l'écran). */
  angle: number;
  /** Combien elle est devenue lumière, de 0 à 1. */
  eclat: number;
}

/** La navette ne dépasse pas le soleil de plus que cela, en pixels de son plan : elle va vers lui, elle ne le double pas. */
const AU_DELA = 60;

/** Elle s'élance un peu vers le haut, de tant de pixels, puis redescend droit dans le soleil. */
const ELAN_VERS_LE_HAUT = 20;
const DUREE_DE_L_ARC = 110;

/** La navette, `t` pas après la fin du ciel (0 avant). `x`, `y` : sa place dans la logique. */
export function navetteVue(x: number, y: number, t: number, sortie: NavetteVue): void {
  const u = Math.max(0, t);
  // Une fuite à la poussée constante, vue de derrière : elle s'éloigne lentement, puis file.
  const echelle = 1 / (1 + (u / 62) ** 2.2);
  const dx = x - SOLEIL.x;
  const vers = dx > 0 ? dx / (1 + (dx / AU_DELA) * doux(u / 50)) : dx;
  sortie.x = SOLEIL.x + vers * echelle;
  const arc = Math.PI * 2 * Math.min(1, u / DUREE_DE_L_ARC);
  sortie.y = SOLEIL.arrivee + (y - SOLEIL.arrivee - ELAN_VERS_LE_HAUT * (1 - Math.cos(arc)) * 0.5) * echelle;
  // Le nez suit l'arc, et se tourne un peu vers le soleil quand elle part de plus haut ou de plus bas que lui.
  const versLui = Math.max(-1, Math.min(1, (SOLEIL.arrivee - y) / 90));
  sortie.angle = -0.24 * Math.sin(arc) + 0.4 * versLui * Math.sin(arc / 2);
  sortie.echelle = echelle;
  sortie.largeur = 1 - 0.34 * doux(u / 70);
  sortie.eclat = doux(u / 95);
}

/** Les points du fil de lumière : un par pas de l'envolée, et celui de la navette. */
export const POINTS_DU_FIL = FIN_EN_BLANC + 2;

/**
 * Le fil de lumière que la navette laisse derrière elle quand elle s'en va : ses places passées, rangées par pas.
 * Chaque point : x, y, la taille de la navette, l'instant, en pas après la fin du ciel.
 */
export class FilDeLumiere {
  readonly points = new Float32Array(POINTS_DU_FIL * 4);
  /** Il se voit du point `premier` au point `dernier` + 1, où se tient la navette (−1 : pas encore de fil). */
  premier = 0;
  dernier = -1;

  /** La navette est en (x, y) à l'instant `t`. Les pas passés depuis la dernière image se posent sur le chemin entre les deux. */
  suivre(t: number, x: number, y: number, taille: number): void {
    const rang = Math.max(0, Math.min(POINTS_DU_FIL - 2, Math.floor(t)));
    if (this.dernier < 0 || rang < this.dernier) {
      this.premier = this.dernier = rang;
      this.poser(rang, x, y, taille, t);
    }
    const p = this.points;
    const o = this.dernier * 4;
    const t0 = p[o + 3];
    for (let k = this.dernier + 1; k <= rang; k++) {
      const f = (k - t0) / Math.max(1e-6, t - t0);
      this.poser(k, p[o] + (x - p[o]) * f, p[o + 1] + (y - p[o + 1]) * f, p[o + 2] + (taille - p[o + 2]) * f, k);
    }
    this.dernier = rang;
    this.poser(rang + 1, x, y, taille, t);
  }

  oublier(): void {
    this.dernier = -1;
  }

  private poser(k: number, x: number, y: number, taille: number, t: number): void {
    const o = k * 4;
    this.points[o] = x;
    this.points[o + 1] = y;
    this.points[o + 2] = taille;
    this.points[o + 3] = t;
  }
}

/** La demi-longueur de la navette : le fil part de sa tuyère. */
const JUSQU_A_LA_TUYERE = 21;

/** Ce que les shaders lisent à chaque image : cinq fois quatre nombres (la structure `Cadre` de soleil.wgsl). */
export const TAILLE_DU_CADRE = 20;

/** La scène du soleil : elle suit le vol d'une image à l'autre, et remplit le cadre des shaders. Rien ne s'y crée pendant le jeu. */
export class SceneDuSoleil {
  readonly cadre = new Float32Array(TAILLE_DU_CADRE);
  readonly fil = new FilDeLumiere();
  readonly navette: NavetteVue = { x: 0, y: 0, echelle: 1, largeur: 1, angle: 0, eclat: 0 };
  private readonly blanc = { partout: 0, rayon: 0 };
  private vol: EtatDuVol | null = null;
  /** Le pas du ciel où l'effet s'est montré pour la première fois. */
  private entree = 0;
  private avant = 0;

  /** Le vol en est là. `pose` : l'image de la navette en ce moment. */
  suivre(e: EtatDuVol, fraction: number, pose: { l: number; h: number }, calme: boolean): void {
    const p = e.pasDuTemps + fraction;
    // Un autre vol, ou le même repris : on repart de zéro.
    if (e !== this.vol || p < this.avant - 1) {
      this.vol = e;
      this.entree = p;
      this.fil.oublier();
    }
    this.avant = p;
    const presence = this.entree <= ENTREE + 5 ? 1 : doux((p - this.entree) / ENTREE_EN_ROUTE);
    const elan = elanDeLaFin(p);
    const n = e.navette;
    const v = this.navette;
    const fini = e.mode === 'fini';
    const t = fini ? p - DUREE.ciel : 0;
    placerLaNavette(n, fraction, t, v);
    if (fini) {
      const recul = JUSQU_A_LA_TUYERE * v.echelle * v.largeur;
      const a = n.angle + v.angle;
      this.fil.suivre(t, v.x - Math.cos(a) * recul, v.y - Math.sin(a) * recul, v.echelle);
    }
    blancDeLaFin(elan, this.blanc);
    const c = this.cadre;
    c[0] = SOLEIL.x + 0.5;
    c[1] = hauteurDuSoleil(p / DUREE.ciel) + 0.5;
    c[2] = lumiereDuMatin(p) * presence;
    c[3] = elan;
    c[4] = (e.pas + fraction) * PAS;
    c[5] = e.distance + fraction * DEFILEMENT.ciel;
    c[6] = this.blanc.partout;
    c[7] = this.blanc.rayon;
    // Le milieu de l'image de la navette, comme le rendu la pose : (l >> 1, h >> 1) pixels après son coin.
    c[8] = v.x + (pose.l / 2 - (pose.l >> 1)) * v.echelle;
    c[9] = v.y + (pose.h / 2 - (pose.h >> 1)) * v.echelle;
    c[10] = v.echelle;
    c[11] = v.largeur;
    c[12] = pose.l;
    c[13] = pose.h;
    c[14] = v.eclat;
    c[15] = fini ? 1 : 0;
    c[16] = calme ? 1 : 0;
    c[17] = t;
    c[18] = this.fil.premier;
    c[19] = v.angle;
  }
}

/** La place de la navette entre deux pas, telle qu'on la voit. Au premier instant de l'envolée, elle est au pixel où le rendu la posait. */
function placerLaNavette(n: Navette, fraction: number, t: number, sortie: NavetteVue): void {
  const x = n.avantX + (n.x - n.avantX) * fraction;
  const y = n.avantY + (n.y - n.avantY) * fraction;
  const net = 1 - doux(t / 12);
  navetteVue(x - (x - Math.trunc(x)) * net, y - (y - Math.trunc(y)) * net, t, sortie);
}

/** L'écart entre deux teintes voisines du premier plan de la séquence qui suit : six rouges, six verts, cinq bleus. */
const ECARTS = [51, 51, 63.75] as const;

/**
 * L'image gardée pour la séquence qui suit (src/sequence/remplacement.ts, `imageDepuisCapture`), tramée d'avance : ce plan n'a que
 * 192 teintes, et de grands paliers sauteraient aux yeux juste après la lumière.
 */
export function capturePourLaSuite(rgba: Uint8ClampedArray, largeur: number): Uint8ClampedArray {
  const sortie = new Uint8ClampedArray(rgba.length);
  for (let i = 0; i < rgba.length; i++) {
    const pixel = i >> 2;
    const canal = i & 3;
    sortie[i] = canal === 3 ? 255 : rgba[i] + (bayer(pixel % largeur, (pixel / largeur) | 0) - 0.5) * ECARTS[canal];
  }
  return sortie;
}
