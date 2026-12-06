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

export class NeigeQuiFile implements Effet {
  private readonly X = new Float32Array(FLOCONS_MAX);
  private readonly Y = new Float32Array(FLOCONS_MAX);
  private readonly Z = new Float32Array(FLOCONS_MAX);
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

  /** Le pixel d'un point du monde, ou null hors de la vue. */
  private static projeter(X: number, Y: number, Z: number): [number, number] {
    return [W / 2 + (X * FOCALE) / Z, HORIZON + ((CAMERA_H - Y) * FOCALE) / Z];
  }

  /**
   * Dessine les flocons en profondeur. Chacun est un point (plus gros tout près), ou un trait : le chemin qu'il vient
   * de faire, d'autant plus long qu'on va vite et que la neige est grosse.
   */
  dessinerEnProfondeur(poser: PoserEnProfondeur): void {
    const { vitesse, traits, vent } = this.ciel;
    const { chute: c, duree: dd, traitMax: TRAIT_MAX, gros: GROS } = this.facon;
    const chute = c[0] + (c[1] - c[0]) * traits;
    // Le trait : le chemin des `duree` dernières secondes.
    const duree = dd[0] + dd[1] * traits;
    for (let i = 0; i < FLOCONS_MAX; i++) {
      if (!this.vivant[i]) continue;
      const X = this.X[i];
      const Y = this.Y[i];
      const Z = this.Z[i];
      const [x1, y1] = NeigeQuiFile.projeter(X, Y, Z);
      if (y1 < -2 || y1 >= VUE_H + 2 || x1 < -2 || x1 >= W + 2) continue;
      // Au loin, un flocon se fond ; tout près, il est plein.
      const presence = Math.min(1, 1.25 - Z / LOIN) * 0.9;
      const [x0, y0] = NeigeQuiFile.projeter(X - vent * DE_TRAVERS * duree, Y + chute * duree, Z + vitesse * duree);
      let dx = x1 - x0;
      let dy = y1 - y0;
      const long = Math.hypot(dx, dy);
      if (long > TRAIT_MAX) {
        dx *= TRAIT_MAX / long;
        dy *= TRAIT_MAX / long;
      }
      const pas = Math.max(1, Math.ceil(Math.min(TRAIT_MAX, long)));
      const gros = Z < GROS ? 2 : 1;
      for (let k = 0; k < pas; k++) {
        const u = pas === 1 ? 1 : k / (pas - 1);
        const px = Math.floor(x1 - dx * (1 - u));
        const py = Math.floor(y1 - dy * (1 - u));
        // La queue du trait s'efface.
        const p = presence * (0.35 + 0.65 * u);
        poser(px, py, Z, p, X, Y);
        if (gros === 2 && u === 1) {
          poser(px + 1, py, Z, p, X, Y);
          poser(px, py + 1, Z, p, X, Y);
          poser(px + 1, py + 1, Z, p * 0.7, X, Y);
        }
      }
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
