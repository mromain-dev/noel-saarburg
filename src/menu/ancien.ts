import { H, W } from '../config';
import type { Rgb } from '../gfx/copper';
import { CELL_W, GLYPH_TOP, glyphPixels } from '../gfx/glyphs';
import { bayer } from '../gfx/palette';
import { CARREAU_CENTRAL } from '../ouverture/carreaux';
import { adoucir, bruit } from '../ouverture/givre';
import type { RenduDeLaFenetre } from '../ouverture/rendu';
import { TEMPS } from '../ouverture/sequence';
import { DUREES, type Option, type Zone } from './menu';
import { plusProcheRgb } from './places';

/**
 * L'ancien écran titre (la fenêtre givrée de l'intro), gardé derrière ?ancien#titre
 * le temps que Mathieu compare l'ancien et le nouvel écran.
 */

export interface EtatAncienDuMenu {
  t: number;
  options: readonly Option[];
  selection: number;
  invite: string;
  pied: readonly string[];
  sortie: number;
  duNoir: boolean;
}

const ANCIEN_MISE_EN_PAGE = {
  haut: 98,
  pas: 16,
  invite: 164,
  pied: 224,
  pasDuPied: 11,
} as const;

const VOULUES = {
  choix: '#0e104c',
  vif: '#aa2f54',
  sombre: '#621202',
  invite: '#2a3bd1',
  pied: '#635ee5',
  givre: ['#eeeeff', '#bbccff'],
  noir: '#000011',
} as const;

export function zonesAnciennes(nombre: number): Zone[] {
  const ox = Math.floor((W - 320) / 2);
  return Array.from({ length: nombre }, (_, i) => ({
    x: ox + CARREAU_CENTRAL.x,
    y: ANCIEN_MISE_EN_PAGE.haut - 5 + i * ANCIEN_MISE_EN_PAGE.pas,
    w: CARREAU_CENTRAL.w,
    h: ANCIEN_MISE_EN_PAGE.pas,
  }));
}

export function optionSousAncienne(x: number, y: number, nombre: number): number {
  return zonesAnciennes(nombre).findIndex((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
}

function pixelsDuTexteAncien(texte: string, y: number): { x: number; y: number }[] {
  const largeur = texte.length * CELL_W - 1;
  const x0 = Math.round(CARREAU_CENTRAL.x + (CARREAU_CENTRAL.w - largeur) / 2);
  const out: { x: number; y: number }[] = [];
  [...texte].forEach((ch, k) => {
    for (const [gx, gy] of glyphPixels(ch)) out.push({ x: x0 + k * CELL_W + gx, y: y + gy - GLYPH_TOP });
  });
  return out;
}

export class RenduAncienDuMenu {
  private readonly choix: Rgb;
  private readonly vif: Rgb;
  private readonly sombre: Rgb;
  private readonly invite: Rgb;
  private readonly pied: Rgb;
  private readonly givre: Rgb[];
  private readonly noir: Rgb;

  constructor(readonly fenetre: RenduDeLaFenetre) {
    const p = fenetre.palette;
    this.choix = plusProcheRgb(p, VOULUES.choix);
    this.vif = plusProcheRgb(p, VOULUES.vif);
    this.sombre = plusProcheRgb(p, VOULUES.sombre);
    this.invite = plusProcheRgb(p, VOULUES.invite);
    this.pied = plusProcheRgb(p, VOULUES.pied);
    this.givre = VOULUES.givre.map((c) => plusProcheRgb(p, c));
    this.noir = plusProcheRgb(p, VOULUES.noir);
  }

  pas(): void {
    this.fenetre.pas();
  }

  dessiner(e: EtatAncienDuMenu, d: Uint8ClampedArray | Uint8Array): void {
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

    const ox = this.fenetre.decalageX;
    const presence = adoucir(e.t / DUREES.apparition) * (e.sortie < 0 ? 1 : 1 - adoucir(e.sortie / DUREES.effacement));
    if (presence > 0) {
      const ecrire = (texte: string, y: number, couleur: Rgb) => {
        const pixels = pixelsDuTexteAncien(texte, y);
        if (!pixels.length) return;
        const gauche = Math.min(...pixels.map((p) => p.x)) - 3;
        const droite = Math.max(...pixels.map((p) => p.x)) + 3;
        for (let yy = y - 3; yy <= y + 9; yy++) {
          for (let x = gauche; x <= droite; x++) {
            const bord = Math.min(x - gauche, droite - x, yy - (y - 3), y + 9 - yy);
            const densite = bord >= 2 ? 1 : bord === 1 ? 0.7 : 0.35;
            if (bayer(x, yy) < presence * densite) poser(ox + x, yy, this.givre[bruit(x, yy) < 0.35 ? 0 : 1]);
          }
        }
        for (const p of pixels) if (bayer(p.x, p.y) < presence) poser(ox + p.x, p.y, couleur);
      };

      e.options.forEach((o, i) => {
        const y = ANCIEN_MISE_EN_PAGE.haut + i * ANCIEN_MISE_EN_PAGE.pas;
        if (i !== e.selection) return ecrire(o.texte, y, this.choix);
        ecrire(`> ${o.texte} <`, y, Math.floor(e.t * 5) % 2 ? this.sombre : this.vif);
      });
      ecrire(e.invite, ANCIEN_MISE_EN_PAGE.invite, Math.floor(e.t * 2) % 2 ? this.pied : this.invite);
      e.pied.forEach((ligne, i) => ecrire(ligne, ANCIEN_MISE_EN_PAGE.pied + i * ANCIEN_MISE_EN_PAGE.pasDuPied, this.pied));
    }

    const entree = e.duNoir ? adoucir(e.t / DUREES.entree) : 1;
    if (entree < 1) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) >= entree) poser(x, y, this.noir);
    }
  }
}
