import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { pollPads } from '../input/gamepad';
import type { RenduDeLaFenetre } from '../ouverture/rendu';
import { COUPS, FIN_INTRO, MESURE, coupsSonnes, ecritureDuTitre } from '../ouverture/sequence';
import { debutsDesLettres } from '../ouverture/titre';
import { construireLaFenetre } from './fenetre';

const LETTRES = debutsDesLettres();

/**
 * L'écran de la fenêtre (storyboard, plans 4 à 6 ; minutage dans src/ouverture/sequence.ts) :
 *   la fenêtre vue du dehors laisse place à la pièce ; le givre recule, les fenêtres s'allument, le porteur traverse le pont ;
 *   le garçon apparaît, une étoile filante passe, il ferme les yeux ;
 *   les douze coups de minuit : il sourit et s'efface, la ville ondule, le givre repousse et s'illumine ;
 *   le titre s'écrit au doigt dans le givre. L'écran titre (MenuScene) prend alors la suite, sur la même image.
 * Toute l'image vient de src/ouverture/rendu.ts (testé). Un appui passe l'intro : on arrive à l'écran titre.
 */
export class OuvertureScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Temps de la séquence, en secondes, compté en pas fixes. */
  t = 0;
  private coups = 0;
  private lettres = 0;
  private padAvant = true;
  private rendu!: RenduDeLaFenetre;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;

  constructor() {
    super('ouverture');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.t = 0;
    this.coups = 0;
    this.lettres = 0;
    this.padAvant = true;
    audio.precharger();

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('surcouche')) this.textures.remove('surcouche');
    this.surcouche = this.textures.addCanvas('surcouche', canvas)!;
    this.add.image(0, 0, 'surcouche').setOrigin(0);

    this.rendu = construireLaFenetre(this);

    this.input.on('pointerdown', () => this.geste());
    this.input.keyboard?.on('keydown', () => this.geste());
    this.dessiner();
  }

  /** Un appui passe l'intro. */
  private geste(): void {
    this.scene.start('menu');
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    this.t += PAS;
    this.rendu.pas();
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.geste();
    this.padAvant = appui;
    // Les douze coups de minuit, une vraie cloche d'église, une mesure de la musique entre deux ; le dernier plus fort.
    // La musique s'efface sous les coups.
    while (this.coups < coupsSonnes(this.t)) {
      this.coups++;
      if (this.coups === 1) musique.attenuer(0.3, COUPS * MESURE + 1.5);
      audio.son('cloche', 1, this.coups === COUPS ? 1.2 : 0.95);
    }
    // Un petit crissement de doigt sur la vitre à chaque lettre du titre.
    const ecrit = ecritureDuTitre(this.t);
    while (this.lettres < LETTRES.length && ecrit > LETTRES[this.lettres]) {
      this.lettres++;
      audio.doigt();
    }
    // Le titre est écrit : l'écran titre garde cette image et y pose son menu.
    if (this.t >= FIN_INTRO) this.scene.start('menu', { depuis: 'ouverture' });
  }

  private dessiner(): void {
    this.rendu.dessiner(this.t, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
