import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { EcranAnime, indexer } from '../gfx/cycle';
import { pollPads } from '../input/gamepad';
import { CYCLES_DES_IMAGES } from '../marche/decor';
import { type Images, RenduDeLaMarche } from '../marche/rendu';
import { NOMS_D_IMAGES } from '../marche/rue';
import { DUREE_MARCHE, TEMPS_MARCHE } from '../marche/trajet';
import palette from '../../assets/marche/marche.palette.json';

/**
 * La marche du porteur (storyboard, plan 2) : il traverse Saarburg au crépuscule, le long de la rivière, sous un ciel copper,
 * s'arrête devant la fonderie de cloches et s'arrête sur le pont quand la nuit est tombée. Six plans en parallaxe.
 * Toute l'image vient de src/marche/ (testé) ; cet écran lit les images, avance le temps et passe la main.
 * À la fin, la caméra monte le long de la façade. Un appui passe l'intro : on arrive à l'écran titre.
 */
export class MarcheScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Temps de la marche, en secondes, compté en pas fixes. */
  t = 0;
  private clocheSonnee = false;
  private padAvant = true;
  private rendu!: RenduDeLaMarche;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;

  constructor() {
    super('marche');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.t = 0;
    this.clocheSonnee = false;
    this.padAvant = true;
    audio.precharger();
    // La musique de l'intro commence ici, après le jingle du studio ; depuis le début, même quand l'intro repasse.
    musique.jouer('sapin-de-saarburg.mod', 2, true);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('marche')) this.textures.remove('marche');
    this.surcouche = this.textures.addCanvas('marche', canvas)!;
    this.add.image(0, 0, 'marche').setOrigin(0);

    // Chaque image (maison, plan lointain, sapin, pose du porteur), lue une fois et indexée sur la palette de la marche.
    const images = {} as Images;
    for (const nom of NOMS_D_IMAGES) {
      const source = this.textures.get(`marche-${nom}`).getSourceImage() as HTMLImageElement;
      const tampon = document.createElement('canvas');
      tampon.width = source.width;
      tampon.height = source.height;
      const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(source, 0, 0);
      const rgba = tctx.getImageData(0, 0, source.width, source.height).data;
      images[nom] = new EcranAnime(indexer(rgba, source.width, source.height, palette.palette, false), CYCLES_DES_IMAGES[nom] ?? []);
    }
    this.rendu = new RenduDeLaMarche(images, palette.palette);

    this.input.on('pointerdown', () => this.passer());
    this.input.keyboard?.on('keydown', () => this.passer());
    this.dessiner();
  }

  /** Un appui passe l'intro. */
  private passer(): void {
    this.scene.start('menu');
  }

  private suite(): void {
    this.scene.start('montee');
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    this.t += PAS;
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.passer();
    this.padAvant = appui;
    // Devant la fonderie, une cloche grave sonne une fois : elle annonce celle de minuit.
    if (!this.clocheSonnee && this.t >= TEMPS_MARCHE.cloche) {
      this.clocheSonnee = true;
      musique.attenuer(0.5, 4);
      audio.son('cloche', 0.8, 0.85);
    }
    if (this.t >= DUREE_MARCHE) this.suite();
  }

  private dessiner(): void {
    this.rendu.dessiner(this.t, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
