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

/** Le chat se pose par le milieu du bas de son image, ici, au milieu de l'édredon (pièce 456 × 224). */
export const PLACE_DU_CHAT = { x: 270, y: 168 } as const;

/**
 * Les yeux du chat, dans son image (22 × 33) : on les prend dans l'image aux yeux ouverts, et tout le reste dans celle aux yeux fermés,
 * plus propre (Gemini a peint une ombre floue sous les pattes de la première).
 */
export const YEUX_DU_CHAT = { x: 2, y: 5, largeur: 13, hauteur: 6 } as const;

/** Le chat aux yeux ouverts : l'image aux yeux fermés, avec les yeux de l'autre. */
export function chatAuxYeuxOuverts(ouverts: ImageIndexee, fermes: ImageIndexee): ImageIndexee {
  const registres = Uint8Array.from(fermes.registres);
  const y = YEUX_DU_CHAT;
  for (let j = y.y; j < y.y + y.hauteur; j++) for (let i = y.x; i < y.x + y.largeur; i++) registres[j * fermes.largeur + i] = ouverts.registres[j * ouverts.largeur + i];
  return { ...fermes, registres };
}

/**
 * La cascade derrière les barreaux, relevée sur l'image de la pièce (456 × 224). Son eau est presque d'un seul blanc : la faire glisser ne se voyait pas.
 * Des traînées d'un bleu plus soutenu, prises dans ses propres couleurs, y descendent d'un pixel tous les deux pas fixes,
 * chaque colonne à son rythme. Le ciel, les maisons et la neige autour ne bougent pas, ni les barreaux devant elle.
 */
export const CASCADE = { pas: 2, periode: 9, rect: { x: 82, y: 60, largeur: 34, hauteur: 86 } } as const;

/**
 * La bougie sur la table de chevet : sa flamme ondule (chaque ligne se décale d'un pixel, le haut plus que le bas, et la pointe
 * s'éteint parfois un instant), et son halo vacille : une partie de ses pixels passe à la teinte chaude voisine, plus claire ou plus sombre.
 * Tout change tous les quatre pas fixes, tiré au hasard à graine.
 */
export const BOUGIE = { pas: 4, flamme: { x: 373, y: 125, largeur: 12, hauteur: 20 }, halo: { x: 345, y: 95, largeur: 68, hauteur: 68 } } as const;

/** Un tirage du hasard, de 0 à 1, pour un pas d'animation et une ligne : toujours le même pour les mêmes nombres. */
function tirage(k: number, y = 0): number {
  return generateur(((k + 1) * 7919 + y * 104729) >>> 0)();
}

/** Dans le rectangle ? */
const dansLe = (r: { x: number; y: number; largeur: number; hauteur: number }, x: number, y: number) => x >= r.x && y >= r.y && x < r.x + r.largeur && y < r.y + r.hauteur;

/** Un pixel est-il de l'eau claire de la cascade (blanc bleuté, bleu clair) ? */
function estDeLEau(hex: string): boolean {
  const [r, g, b] = rgb(hex);
  return b >= r && b > 150 && r + g + b > 380;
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
  /** Le chat qui regarde Peter, puis qui ferme les yeux quand Peter le prend. */
  readonly chat: ImageIndexee;
  readonly chatContent: ImageIndexee;
  /** Ce qui a été dessiné par code, faute d'image. */
  readonly remplaces: ('piece' | 'chat')[] = [];
  private readonly teintes: Rgb[];
  private readonly teintesDuChat: Rgb[];
  /** Les couleurs de l'eau claire de la cascade, et celles de ses traînées (un bleu soutenu, puis le plus clair). */
  private readonly eau = new Set<number>();
  private trainee = 0;
  private ecume = 0;
  /** Les pixels de la flamme (vrai : flamme), et les teintes chaudes du halo, de la plus sombre à la plus claire. */
  private readonly flamme: boolean[] = [];
  private readonly chaudes: number[] = [];
  private readonly rangChaud = new Map<number, number>();
  private readonly c: Record<'sombre' | 'texte' | 'pale' | 'or' | 'blanc', Rgb>;

  /**
   * `images.piece` : la pièce (320 × 224, sa palette) ; `images.chat` et `images.chatYeuxFermes` : le chat, sur la palette de la pièce.
   * Ce qui manque est dessiné par code, avec `palette` (celle de la marche).
   */
  constructor(images: { piece?: ImageIndexee; chat?: ImageIndexee; chatYeuxFermes?: ImageIndexee }, palette: readonly string[]) {
    this.piece = images.piece ?? pieceDessinee(palette);
    if (!images.piece) this.remplaces.push('piece');
    const { chat, chatYeuxFermes } = images;
    this.chat = chat && chatYeuxFermes ? chatAuxYeuxOuverts(chat, chatYeuxFermes) : (chat ?? chatDessine(this.piece.palette));
    this.chatContent = chatYeuxFermes ?? this.chat;
    if (!chat) this.remplaces.push('chat');
    this.teintes = this.piece.palette.map(rgb);
    this.teintesDuChat = this.chat.palette.map(rgb);
    const p = this.piece.palette;
    const pris = (hex: string) => this.teintes[registreProche(p, hex)];
    this.c = { sombre: pris('#06040c'), texte: pris('#eeeeff'), pale: pris('#8a86b6'), or: pris('#ffcc44'), blanc: pris('#ffffff') };
    // Les couleurs d'eau qu'on trouve dans la cascade.
    const f = CASCADE.rect;
    for (let y = f.y; y < f.y + f.hauteur; y++) {
      for (let x = f.x; x < f.x + f.largeur; x++) {
        const r = this.piece.registres[y * this.piece.largeur + x];
        if (estDeLEau(p[r])) this.eau.add(r);
      }
    }
    const clarte = (r: number) => this.teintes[r][0] + this.teintes[r][1] + this.teintes[r][2];
    const eau = [...this.eau].sort((a, b) => clarte(a) - clarte(b) || a - b);
    this.trainee = eau[Math.floor(eau.length * 0.3)] ?? 0;
    this.ecume = eau[eau.length - 1] ?? 0;
    // La flamme : les pixels chauds et très clairs de son rectangle.
    const fl = BOUGIE.flamme;
    for (let y = 0; y < fl.hauteur; y++) {
      for (let x = 0; x < fl.largeur; x++) {
        const [r, g, b] = this.teintes[this.piece.registres[(fl.y + y) * this.piece.largeur + fl.x + x]];
        this.flamme.push(r > 200 && g > 100 && r > b + 50);
      }
    }
    // Le halo : ses teintes chaudes (le rouge nettement au-dessus du bleu).
    const ha = BOUGIE.halo;
    const vues = new Set<number>();
    for (let y = ha.y; y < ha.y + ha.hauteur; y++) {
      for (let x = ha.x; x < ha.x + ha.largeur; x++) {
        const reg = this.piece.registres[y * this.piece.largeur + x];
        const [r, , b] = this.teintes[reg];
        if (r > b + 30) vues.add(reg);
      }
    }
    this.chaudes.push(...[...vues].sort((a, b) => clarte(a) - clarte(b) || a - b));
    this.chaudes.forEach((reg, i) => this.rangChaud.set(reg, i));
  }

  /** Le registre d'un pixel de la pièce à ce pas : la cascade qui tombe, la flamme qui ondule, le halo qui vacille. */
  private registreAnime(x: number, y: number, pas: number): number {
    const { largeur, registres } = this.piece;
    let r = registres[y * largeur + x];
    const f = CASCADE.rect;
    if (dansLe(f, x, y) && this.eau.has(r)) {
      // Une traînée par colonne, chacune décalée : elle descend d'un pixel tous les deux pas fixes.
      const decalage = Math.floor(pas / CASCADE.pas) + ((x * 5) % CASCADE.periode);
      const phase = (((y - decalage) % CASCADE.periode) + CASCADE.periode) % CASCADE.periode;
      if (phase < 2) return this.trainee;
      if (phase === 2) return this.ecume;
      return r;
    }
    const k = Math.floor(pas / BOUGIE.pas);
    const fl = BOUGIE.flamme;
    if (dansLe(fl, x, y)) {
      const ligne = y - fl.y;
      // Le haut de la flamme bouge plus que le bas ; la pointe s'éteint parfois.
      const ecart = ligne < fl.hauteur * 0.6 ? Math.floor(tirage(k, y) * 3) - 1 : 0;
      const pointeEteinte = tirage(k) < 0.25 && ligne < 3;
      const sx = x - ecart - fl.x;
      const estFlamme = !pointeEteinte && sx >= 0 && sx < fl.largeur && this.flamme[ligne * fl.largeur + sx];
      if (estFlamme) return registres[y * largeur + fl.x + sx];
      if (this.flamme[ligne * fl.largeur + (x - fl.x)]) return registres[y * largeur + fl.x - 1];
      return r;
    }
    if (dansLe(BOUGIE.halo, x, y)) {
      const rang = this.rangChaud.get(r);
      if (rang !== undefined && bayer(x, y) < 0.5) {
        const t = tirage(k + 1000);
        const pas2 = t < 0.3 ? -1 : t > 0.75 ? 1 : 0;
        r = this.chaudes[Math.max(0, Math.min(this.chaudes.length - 1, rang + pas2))];
      }
    }
    return r;
  }

  /** Décalage horizontal : 0 quand la pièce fait `W` (456), sinon centrage d'une pièce 320px dans `W`. */
  get decalageX(): number {
    return this.piece.largeur === W ? 0 : Math.floor((W - this.piece.largeur) / 2);
  }

  /** Dessine l'écran de la pièce dans `sortie` (RGBA, `W` × `H`). */
  dessiner(etat: EtatDeLaVille, sortie: Uint8ClampedArray | Uint8Array): void {
    const ox = this.decalageX;
    const journalOx = Math.floor((W - 320) / 2);
    const poserEcran = (x: number, y: number, c: Rgb) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const o = (y * W + x) * 4;
      sortie[o] = c[0];
      sortie[o + 1] = c[1];
      sortie[o + 2] = c[2];
      sortie[o + 3] = 255;
    };
    const poser = (x: number, y: number, c: Rgb) => poserEcran(ox + x, y, c);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) poserEcran(x, y, this.c.sombre);
    const piece = etat.piece;

    // La pièce : la cascade qui tombe derrière les barreaux, la bougie qui vacille.
    const { largeur, hauteur } = this.piece;
    const imgOx = Math.floor((W - largeur) / 2);
    for (let y = 0; y < hauteur; y++) for (let x = 0; x < largeur; x++) poserEcran(imgOx + x, IMAGE_DE_LA_PIECE.y + y, this.teintes[this.registreAnime(x, y, etat.pas)]);

    // Le chat, assis sur le lit ; il ferme les yeux quand Peter le prend.
    const chat = piece && piece.fin !== null ? this.chatContent : this.chat;
    const cx = PLACE_DU_CHAT.x - Math.floor(chat.largeur / 2);
    const cy = PLACE_DU_CHAT.y - chat.hauteur;
    for (let y = 0; y < chat.hauteur; y++) {
      for (let x = 0; x < chat.largeur; x++) {
        const r = chat.registres[y * chat.largeur + x];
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
        for (const [gx, gy] of glyphPixels(ch)) poserEcran(journalOx + BANDE_DU_JOURNAL.x + 1 + i * 6 + gx, BANDE_DU_JOURNAL.y + 2 + k * 13 + gy, recente ? this.c.texte : this.c.pale);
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
        for (let y = 0; y < IMAGE_DE_LA_PIECE.hauteur; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < blanc) poserEcran(x, y, this.c.blanc);
      } else {
        const noir = (t - FIN.eclat) / FIN.fondu;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) poserEcran(x, y, bayer(x, y) < noir ? this.c.sombre : this.c.blanc);
      }
    }
  }
}
