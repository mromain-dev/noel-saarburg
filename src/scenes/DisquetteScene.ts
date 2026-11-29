import * as Phaser from 'phaser';
import { H, W } from '../config';
import { GLYPH_TOP, glyphPixels } from '../gfx/glyphs';
import { pollPads } from '../input/gamepad';

/**
 * Premier écran : « Insère la disquette 1 ». Un clin d'œil aux démarrages de l'Amiga,
 * et surtout le geste qu'exigent les navigateurs avant de jouer du son.
 */
export class DisquetteScene extends Phaser.Scene {
  private texte!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private temps = 0;
  private padAvant = true;
  private premier = 'titre';
  private donnees: object = {};

  constructor() {
    super('disquette');
  }

  /** `premier` : l'écran qui suit (le studio, sauf adresse directe). */
  init(data: { premier?: string }): void {
    this.premier = data?.premier ?? 'titre';
    this.donnees = data ?? {};
  }

  create(): void {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d')!;
    if (this.textures.exists('disquette')) this.textures.remove('disquette');
    this.texte = this.textures.addCanvas('disquette', canvas)!;
    this.add.image(0, 0, 'disquette').setOrigin(0);
    this.temps = 0;
    this.input.once('pointerup', () => this.scene.start(this.premier, this.donnees));
    this.input.keyboard?.once('keyup', () => this.scene.start(this.premier, this.donnees));
  }

  private ecrire(texte: string, y: number, couleur: string): void {
    const x0 = Math.floor((W - (texte.length * 6 - 1)) / 2);
    this.ctx.fillStyle = couleur;
    [...texte].forEach((ch, k) => {
      for (const [gx, gy] of glyphPixels(ch)) this.ctx.fillRect(x0 + k * 6 + gx, y + gy - GLYPH_TOP, 1, 1);
    });
  }

  update(_time: number, delta: number): void {
    this.temps += delta / 1000;
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.scene.start(this.premier, this.donnees);
    this.padAvant = appui;

    const ctx = this.ctx;
    ctx.fillStyle = '#000022';
    ctx.fillRect(0, 0, W, H);
    this.ecrire('INSÈRE LA DISQUETTE 1', 112, '#9988dd');
    // Le message clignote, une demi-seconde sur deux.
    if (Math.floor(this.temps * 2) % 2 === 0) this.ecrire('APPUIE SUR UNE TOUCHE', 132, '#6677cc');
    this.texte.refresh();
  }
}
