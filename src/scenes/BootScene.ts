import * as Phaser from 'phaser';
import garcon from '../../assets/ouverture/garcon.png';
import reflet1 from '../../assets/ouverture/reflet-1.png';
import reflet2 from '../../assets/ouverture/reflet-2.png';
import reflet3 from '../../assets/ouverture/reflet-3.png';
import reflet4 from '../../assets/ouverture/reflet-4.png';
import saarburgVide from '../../assets/ouverture/saarburg-vide.png';
import monteeFacade from '../../assets/montee/facade.png';
import riviere from '../../assets/bouteille/riviere.png';
import { registerPixelFont } from '../gfx/font';
import { NOMS_D_IMAGES } from '../marche/rue';

/** Les images de la marche (maisons, plans lointains, sapin, poses du porteur), toutes celles de assets/marche/. */
const IMAGES_DE_LA_MARCHE = import.meta.glob<string>('../../assets/marche/*.png', { eager: true, import: 'default' });

/** Charge les images, prépare la police en pixels, puis affiche « Insère la disquette 1 ». */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    this.load.image('saarburg-vide', saarburgVide);
    this.load.image('garcon', garcon);
    [reflet1, reflet2, reflet3, reflet4].forEach((url, i) => this.load.image(`reflet-${i}`, url));
    // Les images de la marche du porteur.
    for (const nom of NOMS_D_IMAGES) this.load.image(`marche-${nom}`, IMAGES_DE_LA_MARCHE[`../../assets/marche/${nom}.png`]);
    // La façade de la montée.
    this.load.image('montee-facade', monteeFacade);
    // La Sarre en gros plan, où flotte la bouteille.
    this.load.image('bouteille-riviere', riviere);
  }

  create(): void {
    registerPixelFont(this);
    // Pour les essais automatiques (?test), on passe l'écran de la disquette.
    const essai = new URLSearchParams(window.location.search).has('test');
    this.scene.start(essai ? 'studio' : 'disquette');
  }
}
