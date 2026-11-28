import * as Phaser from 'phaser';
import garcon from '../../assets/ouverture/garcon.png';
import reflet1 from '../../assets/ouverture/reflet-1.png';
import reflet2 from '../../assets/ouverture/reflet-2.png';
import reflet3 from '../../assets/ouverture/reflet-3.png';
import reflet4 from '../../assets/ouverture/reflet-4.png';
import saarburgVide from '../../assets/ouverture/saarburg-vide.png';
import marcheChateau from '../../assets/marche/chateau.png';
import marcheFonderie from '../../assets/marche/fonderie.png';
import marchePont from '../../assets/marche/pont.png';
import marcheSarre from '../../assets/marche/sarre.png';
import marcheToits from '../../assets/marche/toits.png';
import monteeFacade from '../../assets/montee/facade.png';
import { registerPixelFont } from '../gfx/font';

/** Charge les images, prépare la police en pixels, puis affiche « Insère la disquette 1 ». */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    this.load.image('saarburg-vide', saarburgVide);
    this.load.image('garcon', garcon);
    [reflet1, reflet2, reflet3, reflet4].forEach((url, i) => this.load.image(`reflet-${i}`, url));
    // Les couches de la marche du porteur.
    this.load.image('marche-chateau', marcheChateau);
    this.load.image('marche-toits', marcheToits);
    this.load.image('marche-pont', marchePont);
    this.load.image('marche-sarre', marcheSarre);
    this.load.image('marche-fonderie', marcheFonderie);
    // La façade de la montée.
    this.load.image('montee-facade', monteeFacade);
  }

  create(): void {
    registerPixelFont(this);
    // Pour les essais automatiques (?test), on passe l'écran de la disquette.
    const essai = new URLSearchParams(window.location.search).has('test');
    this.scene.start(essai ? 'studio' : 'disquette');
  }
}
