/**
 * La projection de la route : une seule caméra, une seule projection pour tout ce qui est à l'écran, tout en mètres.
 * La caméra suit la voiture de Peter, un peu derrière et au-dessus ; la voiture reste au milieu de l'écran,
 * c'est la route qui bouge.
 *
 * Un point du monde (x de côté, y en hauteur, z devant), à la profondeur d = z − zCamera, tombe sur l'écran en
 *   x = W/2 + (x − xCamera) × FOCALE / d,   y = HORIZON + (yCamera − y) × FOCALE / d.
 * Les virages ne sont pas une rotation : chaque tronçon décale la route un peu plus de côté, de plus en plus
 * (la courbure s'ajoute deux fois), comme sur les jeux de course de l'Amiga.
 */

import { W } from '../config';
import { DEMI_ROUTE, TRONCON, type Trace, altitudeA } from './trace';

/** La hauteur de la vue : en dessous, la bande de la voix. */
export const VUE_H = 232;
/** La ligne de l'horizon dans la vue (la route à plat, à l'infini). */
export const HORIZON = 96;
/** La focale, en pixels : la taille à l'écran d'un mètre à un mètre de distance. */
export const FOCALE = 150;
/** La hauteur de la caméra au-dessus de la route, en mètres. */
export const CAMERA_H = 3;
/** La caméra est à cette distance derrière la voiture, en mètres : la voiture fait ainsi 64 pixels de large. */
export const RECUL = 4.2;
/** Les tronçons dessinés devant la caméra : 600 mètres. */
export const PROFONDEUR = 200;
/** Le décalage d'un virage : chaque tronçon d'un virage de courbure 1 courbe la route de tant de mètres de plus. */
export const VIRAGE_VU = 0.12;
/** La profondeur la plus proche qu'on projette, en mètres (devant, la route sort de l'écran). */
const D_MIN = 0.8;

/** La caméra, en mètres : z depuis le départ de l'étape, x de côté, y en hauteur. */
export interface Camera {
  z: number;
  x: number;
  y: number;
}

/** La caméra derrière une voiture à la distance zVoiture, à la place xVoiture (en demi-largeurs de route). */
export function cameraDerriere(t: Trace, zVoiture: number, xVoiture: number): Camera {
  return { z: zVoiture - RECUL, x: xVoiture * DEMI_ROUTE, y: altitudeA(t, zVoiture) + CAMERA_H };
}

/** La ligne d'écran d'un point posé sur une route à plat, à la profondeur d (en mètres). */
export function ligneAPlat(d: number): number {
  return HORIZON + (CAMERA_H * FOCALE) / d;
}

/** La taille à l'écran, en pixels, de `metres` à la profondeur d. */
export function taille(metres: number, d: number): number {
  return (metres * FOCALE) / d;
}

/**
 * La route projetée : un point par bord de tronçon, du plus proche au plus lointain.
 * Pour chacun : sa profondeur, son milieu et sa demi-largeur à l'écran, sa ligne, et le décalage du virage en mètres.
 * Gardée d'une image à l'autre (aucune allocation par image).
 */
export class RouteProjetee {
  readonly n = PROFONDEUR + 1;
  /** Le numéro du tronçon qui commence à chaque point. */
  readonly troncon = new Int32Array(this.n);
  /** La profondeur, en mètres. */
  readonly d = new Float32Array(this.n);
  /** Le milieu de la route à l'écran. */
  readonly x = new Float32Array(this.n);
  /** La ligne d'écran du sol. */
  readonly y = new Float32Array(this.n);
  /** La demi-largeur de la route à l'écran. */
  readonly demi = new Float32Array(this.n);
  /** Pixels par mètre à cette profondeur. */
  readonly echelle = new Float32Array(this.n);
  /** Le décalage du virage, en mètres, et l'altitude du sol, en mètres. */
  readonly xMonde = new Float32Array(this.n);
  readonly yMonde = new Float32Array(this.n);
  /** Combien de points sont valides. */
  combien = 0;

  /** Projette la route vue de la caméra `c`. */
  projeter(t: Trace, c: Camera): void {
    const premier = Math.floor(c.z / TRONCON) + 1;
    // Le virage du tronçon où est la caméra, entamé : on part de la part déjà faite, pour glisser sans à-coups.
    const i0 = Math.max(0, Math.min(t.troncons - 1, premier - 1));
    const entame = premier - c.z / TRONCON;
    let dx = t.courbure[i0] * VIRAGE_VU * entame;
    let xm = 0;
    let k = 0;
    for (let j = premier; k < this.n; j++) {
      const z = j * TRONCON;
      const d = z - c.z;
      if (j > premier) {
        const i = Math.max(0, Math.min(t.troncons - 1, j - 1));
        xm += dx;
        dx += t.courbure[i] * VIRAGE_VU;
      }
      if (d < D_MIN) continue;
      const ym = altitudeA(t, z);
      const e = FOCALE / d;
      this.troncon[k] = j;
      this.d[k] = d;
      this.echelle[k] = e;
      this.xMonde[k] = xm;
      this.yMonde[k] = ym;
      this.x[k] = W / 2 + (xm - c.x) * e;
      this.y[k] = HORIZON + (c.y - ym) * e;
      this.demi[k] = DEMI_ROUTE * e;
      k++;
    }
    this.combien = k;
  }

  /**
   * Où tombe à l'écran un point de la route à la distance z (dans la vue) et à la place x (en demi-largeurs de route) :
   * le milieu et la demi-largeur mêlés entre les deux bords de son tronçon. Rend null s'il est hors de la vue.
   */
  surLaRoute(z: number, x: number, hauteur = 0): { x: number; y: number; echelle: number; d: number; k: number } | null {
    const j = z / TRONCON;
    const k0 = Math.floor(j) - this.troncon[0];
    if (k0 < -1 || k0 + 1 >= this.combien) return null;
    const a = Math.max(0, k0);
    const b = Math.min(this.combien - 1, k0 + 1);
    const f = k0 < 0 ? 0 : j - Math.floor(j);
    const d = this.d[a] + (this.d[b] - this.d[a]) * f;
    if (d < D_MIN) return null;
    const cx = this.x[a] + (this.x[b] - this.x[a]) * f;
    const demi = this.demi[a] + (this.demi[b] - this.demi[a]) * f;
    const y = this.y[a] + (this.y[b] - this.y[a]) * f;
    const e = this.echelle[a] + (this.echelle[b] - this.echelle[a]) * f;
    return { x: cx + x * demi, y: y - hauteur * e, echelle: e, d, k: a };
  }
}
