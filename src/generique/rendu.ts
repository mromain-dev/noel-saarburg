import { H, W } from '../config.ts';
import type { Rgb } from '../gfx/copper.ts';
import { type Neige, neige } from '../gfx/neige.ts';
import { type EtatDuGenerique, hautDeLaBande, lumiere } from './generique.ts';
import { type Bande, type Teinte, bande, ecrireGrand, ecrirePetit } from './lettres.ts';
import type { MiseEnPage, Ton } from './mise.ts';

/**
 * L'image du générique. La bande (les images et les lettres) est faite une fois ; à chaque pas, l'écran en recopie
 * la partie visible sur la nuit (un dégradé du copper) et la neige qui tombe derrière, puis passe le reflet sur les noms
 * et éteint l'image à la fin. Sans Phaser, testé.
 */

/** Une image chargée : ses pixels RGBA. */
export interface ImageDuGenerique {
  readonly l: number;
  readonly h: number;
  readonly rgba: Uint8ClampedArray;
}

export type LireImage = (cle: string) => ImageDuGenerique | null;

/** Les teintes des petites lettres. */
export const TONS: Readonly<Record<Ton, Teinte>> = {
  /** Le rôle : l'or des lettres du jeu. */
  role: [255, 204, 68],
  /** La précision : le bleu pâle de la neige dans la nuit. */
  precision: [159, 177, 230],
  /** Le titre d'un jeu : le blanc de la neige. */
  titre: [238, 238, 255],
  /** Le studio et l'année, le photographe : un gris bleuté. */
  credit: [130, 134, 172],
};
const OMBRE: Teinte = [7, 5, 15];
/** Le bord d'un cadre vide, quand une image manque. */
const CADRE_VIDE: Teinte = [58, 62, 104];

/** La bande entière : les images à leur place, les lettres par-dessus. */
export function bandeDuGenerique(mise: MiseEnPage, lire: LireImage): Bande {
  const b = bande(W, mise.hauteur);
  for (const el of mise.elements) {
    if (el.sorte === 'image') {
      const img = el.vide ? null : lire(el.cle);
      if (img) {
        for (let y = 0; y < el.h; y++)
          for (let x = 0; x < el.l; x++) {
            const s = (y * img.l + x) * 4;
            if (img.rgba[s + 3] === 0) continue;
            const d = ((el.y + y) * b.largeur + el.x + x) * 4;
            b.rgba[d] = img.rgba[s];
            b.rgba[d + 1] = img.rgba[s + 1];
            b.rgba[d + 2] = img.rgba[s + 2];
            b.rgba[d + 3] = 255;
          }
      } else {
        // Un cadre vide : le générique défile quand même.
        for (let x = 0; x < el.l; x++)
          for (const y of [el.y, el.y + el.h - 1]) {
            const d = (y * b.largeur + el.x + x) * 4;
            b.rgba.set([CADRE_VIDE[0], CADRE_VIDE[1], CADRE_VIDE[2], 255], d);
          }
        for (let y = el.y; y < el.y + el.h; y++)
          for (const x of [el.x, el.x + el.l - 1]) {
            const d = (y * b.largeur + x) * 4;
            b.rgba.set([CADRE_VIDE[0], CADRE_VIDE[1], CADRE_VIDE[2], 255], d);
          }
      }
    }
  }
  for (const el of mise.elements) {
    if (el.sorte === 'petit') ecrirePetit(b, el.texte, el.x, el.y, TONS[el.ton], OMBRE);
    else if (el.sorte === 'grand') ecrireGrand(b, el.texte, el.x, el.y);
  }
  return b;
}

/** La nuit derrière, une teinte par ligne (le copper) : du bleu nuit en haut au violet doux en bas. */
const NUIT_HAUT: Teinte = [6, 4, 20];
const NUIT_BAS: Teinte = [24, 14, 46];

/** Le reflet qui passe sur les noms : une bande en biais, une fois toutes les cinq secondes. */
export const PERIODE_DU_REFLET = 250;
const LARGEUR_DU_REFLET = 3;

export class RenduDuGenerique {
  private readonly nuit = new Uint8Array(H * 3);
  private readonly neige: Neige;
  private sortie: Uint8ClampedArray | null = null;
  private readonly poser = (x: number, y: number, c: Rgb) => {
    const s = this.sortie;
    if (!s || x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    s[o] = c[0];
    s[o + 1] = c[1];
    s[o + 2] = c[2];
  };

  constructor(
    readonly bande: Bande,
    readonly milieuDuStudio: number,
    graine = 25121986,
  ) {
    for (let y = 0; y < H; y++) {
      const u = y / (H - 1);
      for (let c = 0; c < 3; c++) this.nuit[y * 3 + c] = Math.round(NUIT_HAUT[c] + (NUIT_BAS[c] - NUIT_HAUT[c]) * u);
    }
    this.neige = neige({ densite: 0.7, vent: 4, souffle: 6, tient: false, graine });
  }

  /** Un pas des effets (la neige). */
  pas(): void {
    this.neige.pas();
  }

  dessiner(e: EtatDuGenerique, sortie: Uint8ClampedArray): void {
    this.sortie = sortie;
    // La nuit.
    for (let y = 0; y < H; y++) {
      const r = this.nuit[y * 3];
      const g = this.nuit[y * 3 + 1];
      const b = this.nuit[y * 3 + 2];
      for (let x = 0, o = y * W * 4; x < W; x++, o += 4) {
        sortie[o] = r;
        sortie[o + 1] = g;
        sortie[o + 2] = b;
        sortie[o + 3] = 255;
      }
    }
    // La neige qui tombe derrière.
    this.neige.dessiner(this.poser, 'derriere');
    // La bande.
    const haut = hautDeLaBande(e, this.milieuDuStudio);
    const bd = this.bande;
    const reflet = (e.pas % PERIODE_DU_REFLET) * 4 - 80;
    for (let y = 0; y < H; y++) {
      const ligne = haut + y;
      if (ligne < 0 || ligne >= bd.hauteur) continue;
      for (let x = 0; x < W; x++) {
        const s = (ligne * W + x) * 4;
        if (bd.rgba[s + 3] === 0) continue;
        const o = (y * W + x) * 4;
        let r = bd.rgba[s];
        let g = bd.rgba[s + 1];
        let b = bd.rgba[s + 2];
        // Le reflet, seulement sur le corps des grandes lettres.
        if (bd.chrome[ligne * W + x] === 1) {
          const d = x + y - reflet;
          if (d >= 0 && d < LARGEUR_DU_REFLET) {
            r += (255 - r) * 0.7;
            g += (255 - g) * 0.7;
            b += (255 - b) * 0.7;
          }
        }
        sortie[o] = r;
        sortie[o + 1] = g;
        sortie[o + 2] = b;
      }
    }
    // Quelques flocons devant.
    this.neige.dessiner(this.poser, 'devant');
    // Le noir de la fin.
    const l = lumiere(e);
    if (l < 1) for (let i = 0; i < W * H * 4; i += 4) {
      sortie[i] *= l;
      sortie[i + 1] *= l;
      sortie[i + 2] *= l;
    }
    this.sortie = null;
  }
}
