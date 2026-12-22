/**
 * Les effets de la météo sur la route : la neige qui file vers nous.
 *
 * Les flocons vivent devant la caméra, en mètres (X de côté, Y en hauteur depuis la route, Z devant) : la voiture avance,
 * ils viennent vers nous ; ils tombent ; le vent les pousse de travers. Ils naissent au loin, du côté du point de fuite,
 * et meurent en passant la caméra ou en touchant la route. La grosse neige tombe en traits : chaque flocon laisse
 * derrière lui le chemin qu'il vient de faire.
 *
 * L'effet suit le contrat de src/gfx/effets.ts (un pas de 1/50 s, deux couches, le hasard à graine). Sur la route,
 * il se dessine plutôt en profondeur (`dessinerEnProfondeur`) : chaque pixel de la route sait sa profondeur, ce qui est
 * devant un flocon le cache (la voiture, un sapin, une côte) ; les deux couches n'en font qu'une, plus juste.
 */

import { PAS_PAR_SECONDE, W } from '../config.ts';
import { generateur } from '../core/hasard.ts';
import type { Rgb } from '../gfx/copper.ts';
import { type Couche, type Effet, bruit } from '../gfx/effets.ts';
import type { Poser } from '../gfx/lutin.ts';
import { CAMERA_H, FOCALE, HORIZON, RECUL, VUE_H } from './camera.ts';

/** Le plus de flocons à la fois. */
export const FLOCONS_MAX = 1000;
/** Les flocons d'une neige ordinaire (densité 1). */
export const FLOCONS_PAR_NEIGE = 340;
/** Les flocons naissent jusqu'à cette distance, en mètres. */
const LOIN = 70;
/** Plus près, un flocon a passé la caméra. */
const PRES = 0.7;
/** La vitesse de côté d'un flocon par vent plein, en m/s. */
const DE_TRAVERS = 7;

/** La façon des flocons : ce que les brouillons comparent (`npm run brouillons -- route-neige`). */
export interface FaconDesFlocons {
  /** La vitesse de chute, en m/s : d'une neige légère à la grosse neige. */
  chute: readonly [number, number];
  /** Le trait : le chemin des `duree[0] + duree[1] × traits` dernières secondes. */
  duree: readonly [number, number];
  /** Un trait ne dépasse pas tant de pixels. */
  traitMax: number;
  /** Plus près que tant de mètres, un flocon fait deux pixels sur deux. */
  gros: number;
  /** La danse d'un flocon, en m/s. */
  danse: number;
}

/** La façon du jeu. */
export const FLOCONS_DU_JEU: FaconDesFlocons = { chute: [0.9, 2.4], duree: [0.01, 0.032], traitMax: 14, gros: 3, danse: 0.6 };

const DT = 1 / PAS_PAR_SECONDE;

/** Le temps qu'il fait, pour les flocons. */
export interface CielDesFlocons {
  /** La vitesse de la voiture, en m/s. */
  vitesse: number;
  /** En part d'une neige ordinaire. */
  densite: number;
  /** De 0 (des points) à 1 (des traits). */
  traits: number;
  /** Le souffle du vent, de −1 à 1. */
  vent: number;
}

/**
 * Pose un flocon en profondeur : le pixel (x, y), sa profondeur (en mètres), sa présence (de 0 à 1),
 * et sa place dans le monde (X, Y, en mètres) pour la lumière qu'il reçoit.
 */
export type PoserEnProfondeur = (x: number, y: number, profondeur: number, presence: number, X: number, Y: number) => void;

/**
 * Les points d'une image de neige (`poserLesPoints`), gardés d'une image à l'autre : rien de jeté. Le point k est le
 * pixel (x[k], y[k]), de présence presence[k] (de 0 à 1), posé par le flocon flocon[k] (sa place : `X`, `Y`, `Z`).
 */
export interface PointsDesFlocons {
  n: number;
  readonly x: Int16Array;
  readonly y: Int16Array;
  readonly presence: Float64Array;
  readonly flocon: Int16Array;
}

export class NeigeQuiFile implements Effet {
  /** La place de chaque flocon, en mètres : de côté, en hauteur depuis la route, devant la caméra. */
  readonly X = new Float32Array(FLOCONS_MAX);
  readonly Y = new Float32Array(FLOCONS_MAX);
  readonly Z = new Float32Array(FLOCONS_MAX);
  /** Chaque flocon a sa façon de danser. */
  private readonly phase = new Float32Array(FLOCONS_MAX);
  /** Le flocon est en l'air. */
  private readonly vivant = new Uint8Array(FLOCONS_MAX);
  private readonly hasard: () => number;
  private ciel: CielDesFlocons = { vitesse: 0, densite: 0, traits: 0, vent: 0 };
  private voulus = 0;
  private arrete = false;
  private temps = 0;
  private readonly facon: FaconDesFlocons;
  private lesPoints: PointsDesFlocons | null = null;

  constructor(graine: number, facon: Partial<FaconDesFlocons> = {}) {
    this.facon = { ...FLOCONS_DU_JEU, ...facon };
    this.hasard = generateur(graine);
    for (let i = 0; i < FLOCONS_MAX; i++) this.phase[i] = this.hasard() * 100;
  }

  /** Le temps qu'il fait : à appeler avant chaque pas. */
  regler(ciel: CielDesFlocons): void {
    this.ciel = ciel;
    this.voulus = this.arrete ? 0 : Math.min(FLOCONS_MAX, Math.round(ciel.densite * FLOCONS_PAR_NEIGE));
  }

  /** Les flocons en l'air. */
  get combien(): number {
    let n = 0;
    for (let i = 0; i < FLOCONS_MAX; i++) n += this.vivant[i];
    return n;
  }

  /** Fait naître le flocon i : au loin (`loin`), ou n'importe où dans la vue (quand la neige commence). */
  private naitre(i: number, loin: boolean): void {
    const h = this.hasard;
    const z = loin ? LOIN * (0.45 + 0.55 * h()) : PRES + (LOIN - PRES) * h() ** 0.7;
    // Dans la vue à cette distance : de la route au haut de l'écran, d'un bord à l'autre (un peu au-delà, pour le vent).
    const haut = CAMERA_H + (HORIZON * z) / FOCALE;
    const demi = ((W / 2) * z) / FOCALE + 1;
    this.Z[i] = z;
    this.Y[i] = haut * h();
    this.X[i] = (h() * 2 - 1) * demi - this.ciel.vent * 3;
    this.vivant[i] = 1;
  }

  pas(): void {
    this.temps += DT;
    const { vitesse, traits, vent } = this.ciel;
    const { chute: c, danse: d } = this.facon;
    const chute = c[0] + (c[1] - c[0]) * traits;
    for (let i = 0; i < FLOCONS_MAX; i++) {
      if (!this.vivant[i]) {
        // Un flocon de plus quand il en faut : au loin si la voiture roule, n'importe où sinon (la neige commence partout).
        if (i < this.voulus && this.hasard() < 0.08) this.naitre(i, vitesse > 8);
        continue;
      }
      const danse = bruit(this.temps * 0.8 + this.phase[i], 3) * d;
      this.Z[i] -= vitesse * DT;
      this.Y[i] -= chute * DT;
      this.X[i] += (vent * DE_TRAVERS + danse) * DT;
      const z = this.Z[i];
      const sorti = z < PRES || this.Y[i] < 0 || Math.abs(this.X[i]) > ((W / 2) * z) / FOCALE + 3;
      if (sorti) {
        this.vivant[i] = 0;
        if (i < this.voulus) this.naitre(i, vitesse > 8);
      }
    }
  }

  /**
   * Les points des flocons de cette image : chacun est un point (plus gros tout près), ou un trait, le chemin qu'il
   * vient de faire, d'autant plus long qu'on va vite et que la neige est grosse. Ils s'écrivent dans des tableaux
   * gardés, sans tableau ni fonction créés en route : la neige se dessine cinquante fois par seconde.
   */
  poserLesPoints(): PointsDesFlocons {
    const { vitesse, traits, vent } = this.ciel;
    const { chute: c, duree: dd, traitMax: TRAIT_MAX, gros: GROS } = this.facon;
    // Un flocon pose au plus son trait, et trois points de plus tout près.
    const place = FLOCONS_MAX * (Math.ceil(TRAIT_MAX) + 3);
    if (!this.lesPoints) this.lesPoints = { n: 0, x: new Int16Array(place), y: new Int16Array(place), presence: new Float64Array(place), flocon: new Int16Array(place) };
    const pts = this.lesPoints;
    const { x: px, y: py, presence: pp, flocon: pf } = pts;
    let n = 0;
    const chute = c[0] + (c[1] - c[0]) * traits;
    // Le trait : le chemin des `duree` dernières secondes.
    const duree = dd[0] + dd[1] * traits;
    for (let i = 0; i < FLOCONS_MAX; i++) {
      if (!this.vivant[i]) continue;
      const X = this.X[i];
      const Y = this.Y[i];
      const Z = this.Z[i];
      // Le pixel du flocon, et celui d'où il vient (la projection de la caméra, écrite sur place).
      const x1 = W / 2 + (X * FOCALE) / Z;
      const y1 = HORIZON + ((CAMERA_H - Y) * FOCALE) / Z;
      if (y1 < -2 || y1 >= VUE_H + 2 || x1 < -2 || x1 >= W + 2) continue;
      // Au loin, un flocon se fond ; tout près, il est plein.
      const presence = Math.min(1, 1.25 - Z / LOIN) * 0.9;
      const Zd = Z + vitesse * duree;
      const x0 = W / 2 + ((X - vent * DE_TRAVERS * duree) * FOCALE) / Zd;
      const y0 = HORIZON + ((CAMERA_H - (Y + chute * duree)) * FOCALE) / Zd;
      let dx = x1 - x0;
      let dy = y1 - y0;
      // La longueur du trait (Math.hypot ferait un tableau à chaque appel).
      const long = Math.sqrt(dx * dx + dy * dy);
      if (long > TRAIT_MAX) {
        dx *= TRAIT_MAX / long;
        dy *= TRAIT_MAX / long;
      }
      const pas = Math.max(1, Math.ceil(Math.min(TRAIT_MAX, long)));
      const gros = Z < GROS;
      for (let k = 0; k < pas; k++) {
        const u = pas === 1 ? 1 : k / (pas - 1);
        const x = Math.floor(x1 - dx * (1 - u));
        const y = Math.floor(y1 - dy * (1 - u));
        // La queue du trait s'efface.
        const p = presence * (0.35 + 0.65 * u);
        px[n] = x;
        py[n] = y;
        pp[n] = p;
        pf[n++] = i;
        if (gros && u === 1) {
          px[n] = x + 1;
          py[n] = y;
          pp[n] = p;
          pf[n++] = i;
          px[n] = x;
          py[n] = y + 1;
          pp[n] = p;
          pf[n++] = i;
          px[n] = x + 1;
          py[n] = y + 1;
          pp[n] = p * 0.7;
          pf[n++] = i;
        }
      }
    }
    pts.n = n;
    return pts;
  }

  /**
   * Range les flocons en l'air pour la puce graphique, qui les dessine alors à la place du processeur (src/gpu/route/) :
   * quatre nombres chacun, sa place (X, Y, Z) et sa présence, la même que dans `poserLesPoints`. Rend leur nombre.
   */
  ranger(sortie: Float32Array): number {
    let n = 0;
    for (let i = 0; i < FLOCONS_MAX; i++) {
      if (!this.vivant[i]) continue;
      const o = 4 * n++;
      sortie[o] = this.X[i];
      sortie[o + 1] = this.Y[i];
      sortie[o + 2] = this.Z[i];
      sortie[o + 3] = Math.min(1, 1.25 - this.Z[i] / LOIN) * 0.9;
    }
    return n;
  }

  /** Comment les flocons vont en ce moment, vus de la caméra (en m/s), et la durée de leur trait, en secondes. */
  get allure(): { x: number; y: number; z: number; duree: number } {
    const { vitesse, traits, vent } = this.ciel;
    const { chute: c, duree: d } = this.facon;
    return { x: vent * DE_TRAVERS, y: -(c[0] + (c[1] - c[0]) * traits), z: -vitesse, duree: d[0] + d[1] * traits };
  }

  /**
   * Dessine les flocons en profondeur, point par point (ceux de `poserLesPoints`) : le pixel, la profondeur du flocon,
   * la présence, et sa place dans le monde.
   */
  dessinerEnProfondeur(poser: PoserEnProfondeur): void {
    const { n, x, y, presence, flocon } = this.poserLesPoints();
    for (let k = 0; k < n; k++) {
      const i = flocon[k];
      poser(x[k], y[k], this.Z[i], presence[k], this.X[i], this.Y[i]);
    }
  }

  /** Le contrat des effets : derrière la voiture, les flocons plus loin qu'elle ; devant, les autres. Sans tampon de profondeur. */
  dessiner(poser: Poser, couche: Couche): void {
    const blanc: Rgb = [238, 238, 255];
    this.dessinerEnProfondeur((x, y, z, presence) => {
      if ((couche === 'derriere') !== z > RECUL) return;
      if (presence > 0.5) poser(x, y, blanc);
    });
  }

  arreter(): void {
    this.arrete = true;
    this.voulus = 0;
  }

  get fini(): boolean {
    return this.arrete && this.combien === 0;
  }
}
