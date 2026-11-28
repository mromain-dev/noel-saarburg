import * as Phaser from 'phaser';
import garcon from '../../assets/ouverture/garcon.png';
import saarburgVide from '../../assets/ouverture/saarburg-vide.png';
import { registerPixelFont } from '../gfx/font';

/** Charge les images, prépare la police en pixels, puis affiche « Insère la disquette 1 ». */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    this.load.image('saarburg-vide', saarburgVide);
    this.load.image('garcon', garcon);
  }

  create(): void {
    registerPixelFont(this);
    // Pour les essais automatiques (?test), on passe l'écran de la disquette.
    const essai = new URLSearchParams(window.location.search).has('test');
    this.scene.start(essai ? 'studio' : 'disquette');
  }
}
