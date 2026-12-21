import * as Phaser from 'phaser';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, preparation } from '../core/preparation';
import { partir } from './partir';
import { annoncerLEcran } from './preparer';
import { EcranAnime, indexer } from '../gfx/cycle';
import { pollPads } from '../input/gamepad';
import { vitreParMorceaux } from '../ouverture/vitreDehors';
import { musique } from '../audio/music';
import { DUREE_MONTEE, RenduDeLaMontee } from '../montee/montee';
import { DEBUTS, MORCEAU_COURT, MORCEAU_DE_L_INTRO, sauterLesCoupes, tempsDeLIntro } from '../ouverture/musique';
import palette from '../../assets/montee/montee.palette.json';

/**
 * La caméra monte (storyboard, plan 3) : le long de la façade, jusqu'à la fenêtre givrée, qui emplit l'écran.
 * Toute l'image vient de src/montee/ (testé). Puis vient la fenêtre. Un appui passe l'intro : on arrive à l'écran titre.
 * La musique mène : le temps se recale sur son horloge (src/ouverture/musique.ts).
 */
export class MonteeScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  /** Temps de la montée, en secondes, compté en pas fixes. */
  t = 0;
  /** L'intro courte du premier lancement. */
  private courte = true;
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
    this.cadence = new Cadence();
    this.courte = this.registry.get('introEntiere') !== true;
    this.t = this.courte ? sauterLesCoupes(DEBUTS.montee) - DEBUTS.montee : 0;
    this.padAvant = true;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('montee')) this.textures.remove('montee');
    this.surcouche = this.textures.addCanvas('montee', canvas)!;
    this.add.image(0, 0, 'montee').setOrigin(0);

    this.rendu = preparation.recolter('montee', () => this.preparer());
    // La fenêtre qui suit demande du calcul : elle se prépare pendant que la caméra monte (src/core/preparation.ts).
    annoncerLEcran(this, 'ouverture');

    this.input.on('pointerdown', () => this.passer());
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (!ev.repeat) this.passer();
    });
    this.dessiner();
  }

  /** Ce que la montée calcule avant de s'ouvrir, par morceaux : la façade, puis la vitre vue du dehors. */
  *preparer(): Travail<RenduDeLaMontee> {
    const source = this.textures.get('montee-facade').getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = source.width;
    tampon.height = source.height;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    const rgba = tctx.getImageData(0, 0, source.width, source.height).data;
    yield;
    const ecran = new EcranAnime(indexer(rgba, source.width, source.height, palette.palette, false), []);
    yield;
    yield* vitreParMorceaux();
    return new RenduDeLaMontee(ecran);
  }

  /** Un appui passe l'intro. */
  private passer(): void {
    partir(this, this.horloge, 'menu');
  }

  private suite(): void {
    partir(this, this.horloge, 'ouverture');
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    this.t = tempsDeLIntro(this.t + PAS, musique.positionDe(this.courte ? MORCEAU_COURT : MORCEAU_DE_L_INTRO), DEBUTS.montee, this.courte);
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.passer();
    this.padAvant = appui;
    if (this.t >= DUREE_MONTEE) this.suite();
  }

  private dessiner(): void {
    this.rendu.dessiner(this.t, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
