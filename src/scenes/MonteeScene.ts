import * as Phaser from 'phaser';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { EcranAnime, indexer } from '../gfx/cycle';
import { pollPads } from '../input/gamepad';
import { DUREE_MONTEE, RenduDeLaMontee } from '../montee/montee';
import palette from '../../assets/montee/montee.palette.json';

/**
 * La caméra monte (storyboard, plan 3) : le long de la façade, jusqu'à la fenêtre givrée, qui emplit l'écran.
 * Toute l'image vient de src/montee/ (testé). Un appui passe à la fenêtre.
 */
export class MonteeScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Temps de la montée, en secondes, compté en pas fixes. */
  t = 0;
  private padAvant = true;
  private rendu!: RenduDeLaMontee;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;

  constructor() {
    super('montee');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.t = 0;
    this.padAvant = true;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('montee')) this.textures.remove('montee');
    this.surcouche = this.textures.addCanvas('montee', canvas)!;
    this.add.image(0, 0, 'montee').setOrigin(0);

    const source = this.textures.get('montee-facade').getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = source.width;
    tampon.height = source.height;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    const rgba = tctx.getImageData(0, 0, source.width, source.height).data;
    this.rendu = new RenduDeLaMontee(new EcranAnime(indexer(rgba, source.width, source.height, palette.palette, false), []));

    this.input.on('pointerdown', () => this.suite());
    this.input.keyboard?.on('keydown', () => this.suite());
    this.dessiner();
  }

  private suite(): void {
    this.scene.start('ouverture');
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    this.t += PAS;
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.suite();
    this.padAvant = appui;
    if (this.t >= DUREE_MONTEE) this.suite();
  }

  private dessiner(): void {
    this.rendu.dessiner(this.t, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
