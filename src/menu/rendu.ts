import { H, W } from '../config';
import type { Rgb } from '../gfx/copper';
import { CELL_W, GLYPH_TOP, glyphPixels } from '../gfx/glyphs';
import { bayer, rgb } from '../gfx/palette';
import { CARREAU_CENTRAL } from '../ouverture/carreaux';
import { adoucir, bruit } from '../ouverture/givre';
import type { RenduDeLaFenetre } from '../ouverture/rendu';
import { TEMPS } from '../ouverture/sequence';
import { DUREES, MISE_EN_PAGE, type Option } from './menu';

/**
 * L'image de l'écran titre, sans Phaser (les tests la dessinent aussi) : la fenêtre de l'intro, arrêtée au moment
 * où le titre est écrit dans le givre, et le menu par-dessus, dans le grand carreau.
 * La ville vit toujours derrière la vitre : la neige tombe, la cascade coule, le sapin clignote à travers les lettres.
 * Quand on quitte l'écran, le menu s'efface et le givre recouvre le titre (la fin de la séquence de la fenêtre).
 * Toutes les couleurs du menu sont prises dans la palette de la fenêtre : pas une teinte de plus à l'écran.
 */

export interface EtatDuMenu {
  /** Temps passé sur l'écran titre, en secondes. */
  t: number;
  options: readonly Option[];
  selection: number;
  invite: string;
  pied: readonly string[];
  /** Temps écoulé depuis qu'on quitte l'écran, en secondes ; négatif tant qu'on y reste. */
  sortie: number;
  /** Vrai si l'écran sort du noir (on ne vient pas de la fenêtre de l'intro). */
  duNoir: boolean;
}

/** Les teintes voulues ; chacune est remplacée par la couleur la plus proche de la palette de la fenêtre. */
const VOULUES = {
  /** Un choix : bleu nuit, comme la nuit qu'on voit à travers les lettres du titre. */
  choix: '#0e104c',
  /** Le choix en cours : rouge de Noël, qui bat entre deux tons. */
  vif: '#aa2f54',
  sombre: '#621202',
  /** L'invite et le pied : plus discrets. */
  invite: '#2a3bd1',
  pied: '#635ee5',
  /** Le givre épais sous les lettres. */
  givre: ['#eeeeff', '#bbccff'],
  noir: '#000011',
} as const;

/** La couleur de la palette la plus proche d'une teinte. */
export function plusProche(palette: readonly string[], hex: string): Rgb {
  const [r, g, b] = rgb(hex);
  let meilleure: Rgb = [r, g, b];
  let ecart = Infinity;
  for (const c of palette) {
    const p = rgb(c);
    const e = (p[0] - r) ** 2 * 0.3 + (p[1] - g) ** 2 * 0.59 + (p[2] - b) ** 2 * 0.11;
    if (e < ecart) {
      ecart = e;
      meilleure = p;
    }
  }
  return meilleure;
}

/** Les pixels d'une ligne de texte centrée dans le grand carreau ; y est le haut des lettres. */
export function pixelsDuTexte(texte: string, y: number): { x: number; y: number }[] {
  const largeur = texte.length * CELL_W - 1;
  const x0 = Math.round(CARREAU_CENTRAL.x + (CARREAU_CENTRAL.w - largeur) / 2);
  const out: { x: number; y: number }[] = [];
  [...texte].forEach((ch, k) => {
    for (const [gx, gy] of glyphPixels(ch)) out.push({ x: x0 + k * CELL_W + gx, y: y + gy - GLYPH_TOP });
  });
  return out;
}

export class RenduDuMenu {
  private readonly choix: Rgb;
  private readonly vif: Rgb;
  private readonly sombre: Rgb;
  private readonly invite: Rgb;
  private readonly pied: Rgb;
  private readonly givre: Rgb[];
  private readonly noir: Rgb;

  constructor(readonly fenetre: RenduDeLaFenetre) {
    const p = fenetre.palette;
    this.choix = plusProche(p, VOULUES.choix);
    this.vif = plusProche(p, VOULUES.vif);
    this.sombre = plusProche(p, VOULUES.sombre);
    this.invite = plusProche(p, VOULUES.invite);
    this.pied = plusProche(p, VOULUES.pied);
    this.givre = VOULUES.givre.map((c) => plusProche(p, c));
    this.noir = plusProche(p, VOULUES.noir);
  }

  /** La neige continue de tomber derrière la vitre. */
  pas(): void {
    this.fenetre.pas();
  }

  dessiner(e: EtatDuMenu, d: Uint8ClampedArray | Uint8Array): void {
    // La fenêtre : arrêtée sur le titre écrit ; à la sortie, le givre recouvre les lettres et l'empreinte.
    const tFenetre = e.sortie < 0 ? TEMPS.ecranTitre : Math.min(TEMPS.fin, TEMPS.regivrage + e.sortie);
    this.fenetre.dessiner(tFenetre, d, TEMPS.ecranTitre + e.t);

    const poser = (x: number, y: number, c: Rgb) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const i = (y * W + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = 255;
    };

    // Le menu apparaît en tramage, et s'efface de même quand on quitte l'écran.
    const ox = this.fenetre.decalageX;
    const presence = adoucir(e.t / DUREES.apparition) * (e.sortie < 0 ? 1 : 1 - adoucir(e.sortie / DUREES.effacement));
    if (presence > 0) {
      const ecrire = (texte: string, y: number, couleur: Rgb) => {
        const pixels = pixelsDuTexte(texte, y);
        if (!pixels.length) return;
        // Sous les lettres, un givre plus épais : on ne voit plus la ville au travers, le texte reste net.
        const gauche = Math.min(...pixels.map((p) => p.x)) - 3;
        const droite = Math.max(...pixels.map((p) => p.x)) + 3;
        for (let yy = y - 3; yy <= y + 9; yy++) {
          for (let x = gauche; x <= droite; x++) {
            // Des bords en tramage : le givre épais se fond dans l'autre.
            const bord = Math.min(x - gauche, droite - x, yy - (y - 3), y + 9 - yy);
            const densite = bord >= 2 ? 1 : bord === 1 ? 0.7 : 0.35;
            if (bayer(x, yy) < presence * densite) poser(ox + x, yy, this.givre[bruit(x, yy) < 0.35 ? 0 : 1]);
          }
        }
        for (const p of pixels) if (bayer(p.x, p.y) < presence) poser(ox + p.x, p.y, couleur);
      };

      e.options.forEach((o, i) => {
        const y = MISE_EN_PAGE.haut + i * MISE_EN_PAGE.pas;
        if (i !== e.selection) return ecrire(o.texte, y, this.choix);
        // Le choix en cours : entre deux marques, il bat entre deux rouges.
        ecrire(`> ${o.texte} <`, y, Math.floor(e.t * 5) % 2 ? this.sombre : this.vif);
      });
      // L'invite clignote, une demi-seconde sur deux : elle pâlit, mais reste lisible.
      ecrire(e.invite, MISE_EN_PAGE.invite, Math.floor(e.t * 2) % 2 ? this.pied : this.invite);
      e.pied.forEach((ligne, i) => ecrire(ligne, MISE_EN_PAGE.pied + i * MISE_EN_PAGE.pasDuPied, this.pied));
    }

    // Venu d'ailleurs que de la fenêtre : tout l'écran sort du noir, pixel par pixel.
    const entree = e.duNoir ? adoucir(e.t / DUREES.entree) : 1;
    if (entree < 1) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) >= entree) poser(x, y, this.noir);
    }
  }
}
