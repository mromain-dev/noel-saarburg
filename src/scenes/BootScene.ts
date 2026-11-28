import * as Phaser from 'phaser';
import saarburg from '../../assets/ouverture/saarburg.png';
import { registerPixelFont } from '../gfx/font';

/** Charge les images, prépare la police en pixels, puis lance l'ouverture. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    this.load.image('saarburg', saarburg);
  }

  create(): void {
    registerPixelFont(this);
    this.scene.start('ouverture');
  }
}
