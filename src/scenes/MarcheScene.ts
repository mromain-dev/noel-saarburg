import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, preparation } from '../core/preparation';
import { partir } from './partir';
import { annoncerLEcran } from './preparer';
import { EcranAnime, indexer } from '../gfx/cycle';
import { pollPads } from '../input/gamepad';
import { CYCLES_DES_IMAGES } from '../marche/decor';
import { type Images, RenduDeLaMarche } from '../marche/rendu';
import { NOMS_D_IMAGES } from '../marche/rue';
import { DUREE_MARCHE, TEMPS_MARCHE } from '../marche/trajet';
import { CLOCHES, DEBUTS, MORCEAU_COURT, MORCEAU_DE_L_INTRO, sauterLesCoupes, tempsDeLIntro } from '../ouverture/musique';
import palette from '../../assets/marche/marche.palette.json';

/**
 * La marche du porteur (storyboard, plan 2) : il traverse Saarburg au crépuscule, le long de la rivière, sous un ciel copper,
 * s'arrête devant la fonderie de cloches et s'arrête sur le pont quand la nuit est tombée. Six plans en parallaxe.
 * Toute l'image vient de src/marche/ (testé) ; cet écran lit les images, avance le temps et passe la main.
 * À la fin, la caméra monte le long de la façade. Un appui passe l'intro : on arrive à l'écran titre.
 * La musique mène : le temps se recale sur son horloge (src/ouverture/musique.ts).
 */
export class MarcheScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  /** Temps de la marche, en secondes, compté en pas fixes. */
  t = 0;
  private clocheSonnee = false;
  /** L'intro courte du premier lancement (src/ouverture/musique.ts, `TRANCHES`) ; « REVOIR L'INTRO » la joue entière. */
  private courte = true;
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
    this.cadence = new Cadence();
    this.courte = this.registry.get('introEntiere') !== true;
    this.t = this.courte ? sauterLesCoupes(DEBUTS.marche) - DEBUTS.marche : 0;
    this.clocheSonnee = false;
    this.padAvant = true;
    audio.precharger();
    // La musique de l'intro commence ici, après le jingle du studio ; depuis le début, même quand l'intro repasse.
    musique.jouer(this.courte ? MORCEAU_COURT : MORCEAU_DE_L_INTRO, this.courte ? 0.6 : 2, true);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('marche')) this.textures.remove('marche');
    this.surcouche = this.textures.addCanvas('marche', canvas)!;
    this.add.image(0, 0, 'marche').setOrigin(0);

    // Les images de la rue : lues d'avance pendant le logo du studio, ou maintenant (src/core/preparation.ts).
    this.rendu = preparation.recolter('marche', () => this.preparer());
    annoncerLEcran(this, 'montee');

    this.input.on('pointerdown', () => this.passer());
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (!ev.repeat) this.passer();
    });
    this.dessiner();
  }

  /** Ce que la marche calcule avant de s'ouvrir, par morceaux : les images de la rue. */
  *preparer(): Travail<RenduDeLaMarche> {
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
      yield;
    }
    return new RenduDeLaMarche(images, palette.palette);
  }

  /** Un appui passe l'intro. */
  private passer(): void {
    partir(this, this.horloge, 'menu');
  }

  private suite(): void {
    partir(this, this.horloge, 'montee');
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    this.t = tempsDeLIntro(this.t + PAS, musique.positionDe(this.courte ? MORCEAU_COURT : MORCEAU_DE_L_INTRO), DEBUTS.marche, this.courte);
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.passer();
    this.padAvant = appui;
    if (this.horloge.arretee) return;
    // Devant la fonderie, une cloche grave sonne une fois, sur un temps fort : elle annonce celle de minuit.
    // (Si l'image a sauté loin en avant, la cloche passée ne sonne plus.)
    if (!this.clocheSonnee && this.t >= TEMPS_MARCHE.cloche) {
      this.clocheSonnee = true;
      const c = CLOCHES.fonderie;
      if (this.t < TEMPS_MARCHE.cloche + 0.5) {
        musique.attenuer(c.attenuation, c.duree);
        audio.son('cloche', c.vitesse, c.volume);
      }
    }
    if (this.t >= DUREE_MARCHE) this.suite();
  }

  private dessiner(): void {
    this.rendu.dessiner(this.t, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
