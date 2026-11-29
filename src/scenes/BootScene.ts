import * as Phaser from 'phaser';
import garcon from '../../assets/ouverture/garcon.png';
import reflet1 from '../../assets/ouverture/reflet-1.png';
import reflet2 from '../../assets/ouverture/reflet-2.png';
import reflet3 from '../../assets/ouverture/reflet-3.png';
import reflet4 from '../../assets/ouverture/reflet-4.png';
import saarburgVide from '../../assets/ouverture/saarburg-vide.png';
import monteeFacade from '../../assets/montee/facade.png';
import nebuleuse from '../../assets/titre/nebuleuse.png';
import riviere from '../../assets/bouteille/riviere.png';
import { type Ecran, premierEcran } from '../core/depart';
import { registerPixelFont } from '../gfx/font';
import { NOMS_D_IMAGES } from '../marche/rue';
import { NOMS_DE_PETER, NOMS_DES_OBJETS } from '../bouteille/images';

/** Les images de la marche (maisons, plans lointains, sapin, poses du porteur), toutes celles de assets/marche/. */
const IMAGES_DE_LA_MARCHE = import.meta.glob<string>('../../assets/marche/*.png', { eager: true, import: 'default' });
/** Les images de la séquence de la bouteille : la rivière, la bouteille, les mains, Peter et son sapin. */
const IMAGES_DE_LA_BOUTEILLE = import.meta.glob<string>('../../assets/bouteille/*.png', { eager: true, import: 'default' });

/** Ce qu'un écran doit savoir en commençant : le logo du studio, quel écran le suit. */
const SUITES: Partial<Record<Ecran, object>> = { titre: { suite: 'marche' } };

/** Le logo du studio : ses dix-sept lettres. */
const LETTRES_DU_STUDIO = import.meta.glob<string>('../../assets/titre/lettre-*.png', { eager: true, import: 'default' });

/** Charge les images, prépare la police en pixels, puis affiche « Insère la disquette 1 ». */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    // La séquence titre du studio : la nébuleuse et les lettres du logo.
    this.load.image('titre-nebuleuse', nebuleuse);
    for (const [chemin, url] of Object.entries(LETTRES_DU_STUDIO)) this.load.image(`titre-${chemin.split('/').pop()}`, url);
    this.load.image('saarburg-vide', saarburgVide);
    this.load.image('garcon', garcon);
    [reflet1, reflet2, reflet3, reflet4].forEach((url, i) => this.load.image(`reflet-${i}`, url));
    // Les images de la marche du porteur.
    for (const nom of NOMS_D_IMAGES) this.load.image(`marche-${nom}`, IMAGES_DE_LA_MARCHE[`../../assets/marche/${nom}.png`]);
    // La façade de la montée.
    this.load.image('montee-facade', monteeFacade);
    // La Sarre en gros plan, où flotte la bouteille ; puis ce qui bouge dans la séquence.
    this.load.image('bouteille-riviere', riviere);
    for (const nom of [...NOMS_DES_OBJETS, ...NOMS_DE_PETER]) this.load.image(`bouteille-${nom}`, IMAGES_DE_LA_BOUTEILLE[`../../assets/bouteille/${nom}.png`]);
  }

  create(): void {
    registerPixelFont(this);
    // Pour les essais automatiques (?test), on passe l'écran de la disquette.
    const essai = new URLSearchParams(window.location.search).has('test');
    // D'ordinaire, on commence au studio ; une adresse terminée par « #titre » ouvre directement cet écran.
    const premier = premierEcran(window.location.hash);
    this.scene.start(essai ? premier : 'disquette', { premier, ...SUITES[premier] });
  }
}
