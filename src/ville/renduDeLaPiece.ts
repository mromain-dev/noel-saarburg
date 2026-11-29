/**
 * L'écran de la pièce de l'enfant, sans Phaser : l'image fixe de la pièce (sa palette à elle), la cascade qui tombe
 * derrière les barreaux (un cycle de couleurs, comme sur l'Amiga), le chat en peluche sur le lit (un lutin),
 * le curseur du clavier et de la manette, le journal en bas ; à la fin, l'éclat autour du chat, le blanc, puis le noir.
 */

import { H, W } from '../config';
import { generateur } from '../core/hasard';
import type { Rgb } from '../gfx/copper';
import { type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { glyphPixels } from '../gfx/glyphs';
import { bayer, rgb } from '../gfx/palette';
import type { EtatDeLaVille } from './etat';
import { registreProche } from './facades';
import { BANDE_DU_JOURNAL, IMAGE_DE_LA_PIECE, ZONES_DE_LA_PIECE } from './interface';
import { FIN } from './piece';
import { auFormat } from './rendu';

/** Le chat se pose par le milieu du bas de son image, ici, sur le lit. */
export const PLACE_DU_CHAT = { x: 168, y: 146 } as const;

/** La cascade derrière les barreaux : ses couleurs changent de place tous les quatre pas fixes. */
export const CASCADE = { pas: 4 } as const;

/** Un pixel est-il de l'eau (bleu ou blanc bleuté) ? */
function estDeLEau(hex: string): boolean {
  const [r, g, b] = rgb(hex);
  return b > r + 25 && b > 120 && g > 60;
}

/** Une pièce dessinée par code, si son image manque (320 × 224) : les murs, la fenêtre à barreaux et sa cascade, le lit. */
export function pieceDessinee(palette: readonly string[]): ImageIndexee {
  const reg = (hex: string) => registreProche(palette, hex);
  const [mur, murSombre, bois, edredon, edredon2, eau, eauClaire, eauSombre, nuit, fer, oreiller] = ['#5a4a7a', '#3a2c55', '#5a3418', '#cc2233', '#2a8a44', '#5a7acc', '#99aadd', '#3355cc', '#141a4a', '#111122', '#ccccee'].map(reg);
  const { largeur, hauteur } = IMAGE_DE_LA_PIECE;
  const registres = new Uint8Array(largeur * hauteur);
  const fenetre = ZONES_DE_LA_PIECE[0].rect;
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      let r = y > 170 ? (y % 12 === 0 || x % 40 === 0 ? murSombre : bois) : bayer(x, y) < 0.3 ? murSombre : mur;
      if (x >= fenetre.x && x < fenetre.x + fenetre.largeur && y >= fenetre.y && y < fenetre.y + fenetre.hauteur) {
        const dansLaCascade = Math.abs(x - (fenetre.x + fenetre.largeur / 2)) < 14;
        r = (x - fenetre.x) % 14 < 3 ? fer : dansLaCascade ? [eauClaire, eau, eauSombre][(x + 2 * y) % 3] : nuit;
      }
      if (y >= 140 && y < 190 && x >= 100 && x < 236) r = y < 146 || x < 104 || x >= 232 ? bois : (Math.floor(x / 10) + Math.floor(y / 10)) % 2 ? edredon : edredon2;
      if (y >= 128 && y < 140 && x >= 104 && x < 140) r = oreiller;
      registres[y * largeur + x] = r;
    }
  }
  return { largeur, hauteur, registres, palette };
}

/** Le chat en peluche dessiné par code, si son image manque : gris anthracite, plastron clair, grands yeux jaunes, queue dressée. */
export function chatDessine(palette: readonly string[]): ImageIndexee {
  const reg = (hex: string) => registreProche(palette, hex);
  const [gris, clair, jaune, noir] = ['#3a3a44', '#9a9aaa', '#ffcc44', '#06040c'].map(reg);
  const largeur = 30;
  const hauteur = 34;
  const registres = new Uint8Array(largeur * hauteur).fill(TRANSPARENT);
  const dans = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      let r = TRANSPARENT;
      if (dans(x, y, 13, 24, 9, 10)) r = dans(x, y, 13, 25, 4, 7) ? clair : gris;
      if (dans(x, y, 13, 11, 8, 7)) r = (x === 10 || x === 16) && (y === 10 || y === 11) ? jaune : dans(x, y, 13, 14, 3, 2) ? clair : gris;
      if (y < 6 && (Math.abs(x - 7 - y * 0.3) < 2 || Math.abs(x - 19 + y * 0.3) < 2) && y > 1) r = gris;
      if (x >= 24 && x <= 26 && y >= 8 && y < 30) r = gris;
      if ((x === 10 || x === 16) && y === 9) r = noir;
      registres[y * largeur + x] = r;
    }
  }
  return { largeur, hauteur, registres, palette };
}

export class RenduDeLaPiece {
  readonly piece: ImageIndexee;
  readonly chat: ImageIndexee;
  /** Ce qui a été dessiné par code, faute d'image. */
  readonly remplaces: ('piece' | 'chat')[] = [];
  private readonly teintes: Rgb[];
  private readonly teintesDuChat: Rgb[];
  /** Les couleurs de la cascade, de la plus sombre à la plus claire, et le rang de chacune. */
  private readonly eau: number[];
  private readonly rangDeLEau = new Map<number, number>();
  private readonly c: Record<'sombre' | 'texte' | 'pale' | 'or' | 'blanc', Rgb>;

  /**
   * `images.piece` : la pièce (320 × 224, sa palette) ; `images.chat` : le chat, sur la palette de la pièce.
   * Ce qui manque est dessiné par code, avec `palette` (celle de la marche).
   */
  constructor(images: { piece?: ImageIndexee; chat?: ImageIndexee }, palette: readonly string[]) {
    this.piece = images.piece ?? pieceDessinee(palette);
    if (!images.piece) this.remplaces.push('piece');
    this.chat = images.chat ?? chatDessine(this.piece.palette);
    if (!images.chat) this.remplaces.push('chat');
    this.teintes = this.piece.palette.map(rgb);
    this.teintesDuChat = this.chat.palette.map(rgb);
    const p = this.piece.palette;
    const pris = (hex: string) => this.teintes[registreProche(p, hex)];
    this.c = { sombre: pris('#06040c'), texte: pris('#eeeeff'), pale: pris('#8a86b6'), or: pris('#ffcc44'), blanc: pris('#ffffff') };
    // Les couleurs d'eau qu'on trouve dans la fenêtre : la cascade.
    const f = ZONES_DE_LA_PIECE[0].rect;
    const vues = new Set<number>();
    for (let y = f.y; y < f.y + f.hauteur; y++) for (let x = f.x; x < f.x + f.largeur; x++) vues.add(this.piece.registres[y * this.piece.largeur + x]);
    const clarte = (r: number) => this.teintes[r][0] + this.teintes[r][1] + this.teintes[r][2];
    this.eau = [...vues].filter((r) => estDeLEau(p[r])).sort((a, b) => clarte(a) - clarte(b) || a - b);
    this.eau.forEach((r, i) => this.rangDeLEau.set(r, i));
  }

  /** Dessine l'écran de la pièce dans `sortie` (RGBA, 320 × 256). */
  dessiner(etat: EtatDeLaVille, sortie: Uint8ClampedArray | Uint8Array): void {
    const poser = (x: number, y: number, c: Rgb) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const o = (y * W + x) * 4;
      sortie[o] = c[0];
      sortie[o + 1] = c[1];
      sortie[o + 2] = c[2];
      sortie[o + 3] = 255;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) poser(x, y, this.c.sombre);
    const piece = etat.piece;

    // La pièce, et la cascade qui tombe derrière les barreaux.
    const f = ZONES_DE_LA_PIECE[0].rect;
    const decalage = Math.floor(etat.pas / CASCADE.pas);
    const { largeur, hauteur, registres } = this.piece;
    for (let y = 0; y < hauteur; y++) {
      for (let x = 0; x < largeur; x++) {
        let r = registres[y * largeur + x];
        const rang = this.rangDeLEau.get(r);
        if (rang !== undefined && x >= f.x && x < f.x + f.largeur && y >= f.y && y < f.y + f.hauteur) r = this.eau[(rang + decalage) % this.eau.length];
        poser(IMAGE_DE_LA_PIECE.x + x, IMAGE_DE_LA_PIECE.y + y, this.teintes[r]);
      }
    }

    // Le chat, assis sur le lit.
    const cx = PLACE_DU_CHAT.x - Math.floor(this.chat.largeur / 2);
    const cy = PLACE_DU_CHAT.y - this.chat.hauteur;
    for (let y = 0; y < this.chat.hauteur; y++) {
      for (let x = 0; x < this.chat.largeur; x++) {
        const r = this.chat.registres[y * this.chat.largeur + x];
        if (r !== TRANSPARENT) poser(cx + x, cy + y, this.teintesDuChat[r]);
      }
    }

    // Le curseur (clavier, manette) : quatre coins dorés autour de la chose choisie, qui clignotent.
    if (piece && piece.fin === null && Math.floor(etat.pas / 15) % 2 === 0) {
      const r = ZONES_DE_LA_PIECE[piece.curseur].rect;
      for (let k = 0; k < 6; k++) {
        for (const [x, y] of [
          [r.x + k, r.y],
          [r.x, r.y + k],
          [r.x + r.largeur - 1 - k, r.y],
          [r.x + r.largeur - 1, r.y + k],
          [r.x + k, r.y + r.hauteur - 1],
          [r.x, r.y + r.hauteur - 1 - k],
          [r.x + r.largeur - 1 - k, r.y + r.hauteur - 1],
          [r.x + r.largeur - 1, r.y + r.hauteur - 1 - k],
        ])
          poser(x, y, this.c.or);
      }
    }

    // Le journal : ses deux dernières lignes, la plus récente en blanc.
    const lignes = etat.journal.slice(-2);
    lignes.forEach((ligne, k) => {
      const recente = k === lignes.length - 1;
      [...auFormat(ligne)].forEach((ch, i) => {
        for (const [gx, gy] of glyphPixels(ch)) poser(BANDE_DU_JOURNAL.x + 1 + i * 6 + gx, BANDE_DU_JOURNAL.y + 2 + k * 13 + gy, recente ? this.c.texte : this.c.pale);
      });
    });

    // La fin : des éclats autour du chat, de plus en plus nombreux, puis le blanc ; puis le noir.
    if (piece && piece.fin !== null) {
      const t = piece.fin;
      if (t < FIN.eclat) {
        const part = t / FIN.eclat;
        const hasard = generateur(1986 + t);
        const n = Math.floor(10 + 140 * part);
        for (let i = 0; i < n; i++) {
          const angle = hasard() * Math.PI * 2;
          const rayon = (6 + hasard() * 60) * (0.3 + part);
          const x = Math.round(PLACE_DU_CHAT.x + Math.cos(angle) * rayon);
          const y = Math.round(PLACE_DU_CHAT.y - this.chat.hauteur / 2 + Math.sin(angle) * rayon * 0.8);
          const c = hasard() < 0.5 ? this.c.blanc : this.c.or;
          poser(x, y, c);
          if (hasard() < 0.4) {
            poser(x + 1, y, c);
            poser(x - 1, y, c);
            poser(x, y + 1, c);
            poser(x, y - 1, c);
          }
        }
        const blanc = Math.max(0, (part - 0.5) * 2);
        for (let y = 0; y < IMAGE_DE_LA_PIECE.hauteur; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < blanc) poser(x, y, this.c.blanc);
      } else {
        const noir = (t - FIN.eclat) / FIN.fondu;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) poser(x, y, bayer(x, y) < noir ? this.c.sombre : this.c.blanc);
      }
    }
  }
}
