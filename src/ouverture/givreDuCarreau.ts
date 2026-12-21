import type { Rgb } from '../gfx/copper';
import { bayer, rgb } from '../gfx/palette';
import { emballer } from '../gfx/tampon';
import type { Carreau } from './carreaux';
import { GIVRE_BLANC, GIVRE_BLEU, GIVRE_CLAIR, bruit, clair, distanceAuCoin } from './givre';

/**
 * Le givre d'un carreau, posé dans l'image à chaque instant : il fond, repousse aux coups de minuit, et s'illumine de couleurs qui
 * tournent en spirale. Comme les plasmas de l'Amiga : la distance, l'angle et le grain de chaque pixel ne changent jamais, ils se
 * calculent une fois ; à chaque image, il ne reste que des lectures dans ces tables et quelques comparaisons.
 * La règle du givre elle-même est dans givre.ts (`etatGivre`) ; un essai compare les deux.
 */

const EN_OCTETS = new Uint8Array(0);
/** Une teinte en un pixel de 32 bits, prêt à écrire. */
export const enUnMot = (c: Rgb): number => emballer(c, EN_OCTETS);

const BLANC = enUnMot(rgb(GIVRE_BLANC));
const LILAS = enUnMot(rgb(GIVRE_CLAIR));
const BLEU = enUnMot(rgb(GIVRE_BLEU));
/** Les couleurs qui tournent dans le givre illuminé : or, ambre, rose, rouge, turquoise, bleu pâle. */
const ILLUMINE = Int32Array.from(['#ee9922', '#dd9944', '#aa4455', '#991133', '#33aadd', '#99bbee'], (c) => enUnMot(rgb(c)));

/** Les seize seuils de la trame, à plat. */
export const TRAME = Float64Array.from({ length: 16 }, (_, i) => bayer(i & 3, i >> 2));

/** Ce que l'instant décide pour tout le givre. */
export interface InstantDuGivre {
  t: number;
  /** La force des couleurs qui tournent, de 0 à 1. */
  force: number;
}

export class GivreDuCarreau {
  readonly carreau: Carreau;
  /** La distance au coin (0 à 1) et le grain (0 à 1) de chaque pixel. */
  private readonly distance: Float64Array;
  private readonly grain: Float64Array;
  /** La teinte du givre translucide, et celle de sa frange. */
  private readonly teinte: Int32Array;
  private readonly frange: Int32Array;
  /** Illuminé, le pixel est un éclat blanc. */
  private readonly eclat: Uint8Array;
  /** Où est le pixel sur la spirale, en tours, à l'instant zéro ; et son anneau de couleur. */
  private readonly tour: Float64Array;
  private readonly anneau: Uint8Array;

  constructor(c: Carreau) {
    this.carreau = c;
    const n = c.w * c.h;
    this.distance = new Float64Array(n);
    this.grain = new Float64Array(n);
    this.teinte = new Int32Array(n);
    this.frange = new Int32Array(n);
    this.eclat = new Uint8Array(n);
    this.tour = new Float64Array(n);
    this.anneau = new Uint8Array(n);
    for (let y = c.y, k = 0; y < c.y + c.h; y++)
      for (let x = c.x; x < c.x + c.w; x++, k++) {
        const grain = bruit(x, y);
        this.distance[k] = distanceAuCoin(c, x, y);
        this.grain[k] = grain;
        this.frange[k] = clair(x, y, 0.5) ? BLANC : LILAS;
        const v = bruit(x * 3 + 1, y * 7 + 2);
        this.teinte[k] = v < 0.12 ? BLANC : v < 0.62 ? LILAS : BLEU;
        this.eclat[k] = bruit(x * 7, y * 3) > 0.9 ? 1 : 0;
        const dx = x - (c.x + c.w / 2);
        const dy = (y - (c.y + c.h / 2)) * 0.8;
        const rayon = Math.hypot(dx, dy);
        this.tour[k] = rayon * 0.045 + (Math.atan2(dy, dx) / (2 * Math.PI)) * 2;
        this.anneau[k] = Math.floor(rayon * 0.12 + grain * 1.5);
      }
  }

  /**
   * Pose le givre dans l'image `s32`, large de `largeur` pixels. `niveau` : de 1 (couvert) à 0 (dégagé).
   * `libres` : les pixels (1) où le givre n'a pas le droit d'être, l'empreinte de la main et les lettres déjà écrites.
   */
  poser(s32: Int32Array, largeur: number, niveau: number, instant: InstantDuGivre, libres: Uint8Array | null): void {
    if (niveau <= 0) return;
    const c = this.carreau;
    for (let j = 0; j < c.h; j++) this.poserLaLigne(s32, (c.y + j) * largeur + c.x, j, niveau, instant.t, instant.force, libres);
  }

  /** Une ligne du carreau, à partir du pixel `o` de l'image. */
  private poserLaLigne(s32: Int32Array, o: number, j: number, niveau: number, t: number, force: number, libres: Uint8Array | null): void {
    const { distance, grain, teinte, frange, eclat, tour, anneau, carreau } = this;
    const plein = niveau >= 1;
    const seuil = 1.25 * (1 - niveau);
    const densite = 0.35 + 0.5 * niveau;
    const eclaire = force * 0.95;
    const tours = t * 0.9;
    const pas = Math.floor(t * 4);
    const trame = ((carreau.y + j) & 3) << 2;
    let k = j * carreau.w;
    for (let x = carreau.x; x < carreau.x + carreau.w; x++, k++, o++) {
      if (libres !== null && libres[o] !== 0) continue;
      const b = TRAME[trame | (x & 3)];
      const loin = 1 - distance[k];
      const tenue = loin + 0.25 * grain[k];
      if (!plein && tenue <= seuil) continue;
      let c = 0;
      if (!plein && tenue - seuil < 0.07) c = frange[k];
      else {
        // Givre translucide : un pixel sur deux ou trois laisse voir la ville, davantage quand il fond.
        if (densite + 0.3 * loin + 0.15 * (grain[k] - 0.5) <= b) continue;
        c = teinte[k];
      }
      if (force > 0) {
        if (eclat[k] !== 0) c = BLANC;
        else if (b < eclaire) {
          // Les deux bras de la spirale : la partie après la virgule, ramenée entre 0 et 1.
          const v = tour[k] - tours;
          const bras = v - Math.trunc(v) + 1;
          if (bras - Math.trunc(bras) < 0.55) c = ILLUMINE[(((anneau[k] - pas) % 6) + 6) % 6];
        }
      }
      s32[o] = c;
    }
  }
}
