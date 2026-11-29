import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { GLYPH_TOP, glyphPixels } from '../gfx/glyphs';
import { bayer, rgb } from '../gfx/palette';
import { pollPads } from '../input/gamepad';
import { adoucir } from '../ouverture/givre';
import { NEIGE, NEIGE_LOIN, TEXTE, fondDesLignes } from '../studio/barres';
import { construireLogo, eclat, type Logo } from '../studio/logo';
import { NeigeQuiTient } from '../studio/neigeQuiTient';

/**
 * L'écran du studio : « Infinite Mega Stars présente ».
 * Le logo apparaît en tramage, un éclat de lumière le balaie deux fois, la neige tombe et tient sur les lettres.
 * Puis tout s'efface et la marche du porteur commence. Un appui y passe directement.
 */

export const DUREE_STUDIO = 9;
const ECLATS = [
  [1.6, 2.5],
  [5.2, 6.1],
] as const;


export class StudioScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  t = 0;
  private logo!: Logo;
  private neige!: NeigeQuiTient;
  private padAvant = true;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private couleurs = new Map<string, [number, number, number]>();

  constructor() {
    super('studio');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.t = 0;
    this.padAvant = true;
    this.logo = construireLogo(W);
    this.neige = new NeigeQuiTient(W, H, this.logo.estLettre);
    // Depuis le début, même si elle jouait déjà : l'intro qui repasse retrouve sa musique au même endroit.
    musique.jouer('sapin-de-saarburg.mod', 3, true);
    // Les bruitages enregistrés (les cloches) se chargent pendant le studio : ils seront prêts pour la fonderie et minuit.
    audio.precharger();

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d')!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('studio')) this.textures.remove('studio');
    this.surcouche = this.textures.addCanvas('studio', canvas)!;
    this.add.image(0, 0, 'studio').setOrigin(0);

    this.input.on('pointerdown', () => this.scene.start('marche'));
    this.input.keyboard?.on('keydown', () => this.scene.start('marche'));
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    this.t += PAS;
    this.neige.pas();
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.scene.start('marche');
    this.padAvant = appui;
    if (this.t >= DUREE_STUDIO) this.scene.start('marche');
  }

  private couleur(hex: string): [number, number, number] {
    let c = this.couleurs.get(hex);
    if (!c) {
      c = rgb(hex);
      this.couleurs.set(hex, c);
    }
    return c;
  }

  private dessiner(): void {
    const d = this.pixels.data;
    const t = this.t;
    // Apparition au début, effacement à la fin : le même tramage, dans un sens puis dans l'autre.
    const presence = adoucir(t / 1.2) * (1 - adoucir((t - (DUREE_STUDIO - 1)) / 0.9));
    // Le fond, ligne par ligne : le copper y fait passer trois barres de couleur, derrière le logo.
    const lignes = fondDesLignes(t, presence);
    for (let y = 0; y < H; y++) {
      const c = lignes[y];
      for (let i = y * W * 4; i < (y + 1) * W * 4; i += 4) {
        d[i] = c[0];
        d[i + 1] = c[1];
        d[i + 2] = c[2];
        d[i + 3] = 255;
      }
    }
    const poser = (x: number, y: number, c: readonly [number, number, number]) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const i = (y * W + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
    };
    const visible = (x: number, y: number) => bayer(x, y) < presence;

    for (const f of this.neige.flocons) {
      const { x, y } = this.neige.position(f);
      if (visible(x, y)) poser(x, y, f.vy > 0.5 ? this.couleur(NEIGE) : this.couleur(NEIGE_LOIN));
    }
    for (const p of this.logo.ombre) if (visible(p.x, p.y)) poser(p.x, p.y, this.couleur(p.couleur));
    const balayage = ECLATS.map(([a, b]) => (t - a) / (b - a)).find((v) => v > 0 && v < 1) ?? 0;
    for (const p of this.logo.lettres) {
      if (!visible(p.x, p.y)) continue;
      poser(p.x, p.y, this.couleur(eclat(p.x, p.y, balayage) ?? p.couleur));
    }
    const posee = this.neige.posee;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) if (posee[y * W + x] && visible(x, y)) poser(x, y, this.couleur(NEIGE));
    }

    // « PRÉSENTE », en petites lettres, sous le logo.
    const presente = adoucir((t - 3) / 0.8) * presence;
    if (presente > 0) {
      const texte = 'PRÉSENTE';
      const x0 = Math.floor((W - (texte.length * 6 - 1)) / 2);
      [...texte].forEach((ch, k) => {
        for (const [gx, gy] of glyphPixels(ch)) {
          const x = x0 + k * 6 + gx;
          const y = 150 + gy - GLYPH_TOP;
          if (bayer(x, y) < presente) poser(x, y, this.couleur(TEXTE));
        }
      });
    }

    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
