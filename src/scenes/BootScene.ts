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
import { STUDIO_COURT, premierEcran } from '../core/depart';
import { titreEnPixels } from '../titre3d/dansLeJeu';
import { registerPixelFont } from '../gfx/font';
import { defaiteDeLaPlaine } from './defaiteDeLaPlaine';
import { noticeDeLAdresse } from './NoticeScene';
import { NOMS_D_IMAGES } from '../marche/rue';
import { NOMS_DE_PETER, NOMS_DES_OBJETS } from '../bouteille/images';

/** Les images de la marche (maisons, plans lointains, sapin, poses du porteur), toutes celles de assets/marche/. */
const IMAGES_DE_LA_MARCHE = import.meta.glob<string>('../../assets/marche/*.png', { eager: true, import: 'default' });
/** Les images de la séquence de la bouteille : la rivière, la bouteille, les mains, Peter et son sapin. */
/** Les images de la ville : les faces qui ne viennent pas de la marche (mur de ruelle, portes, garde-corps, sol). */
const IMAGES_DE_LA_VILLE = import.meta.glob<string>('../../assets/ville/*.png', { eager: true, import: 'default' });
/** Les cartes de relief dessinées des faces de la ville et des maisons (en gris : clair = qui avance), pour la lumière de la nuit. */
const RELIEFS = import.meta.glob<string>(['../../assets/ville/relief/*.png', '../../assets/marche/relief/*.png'], { eager: true, import: 'default' });
const IMAGES_DE_LA_BOUTEILLE = import.meta.glob<string>('../../assets/bouteille/*.png', { eager: true, import: 'default' });
/** Les images de la route, converties des planches de Gemini, et leurs cartes de relief (src/route/images.ts). */
const IMAGES_DE_LA_ROUTE = import.meta.glob<string>('../../assets/route/*.png', { eager: true, import: 'default' });
/** Le dinosaure de la plaine, en neuf poses (src/plaine/images.ts). */
const IMAGES_DE_LA_PLAINE = import.meta.glob<string>('../../assets/plaine/*.png', { eager: true, import: 'default' });
/** La navette du vol, en douze poses (src/evasion/vol/images.ts). */
const IMAGES_DU_VOL = import.meta.glob<string>('../../assets/evasion/*.png', { eager: true, import: 'default' });
/** Les images des étangs : l'enfant, les bords, Peter sur la rive (src/etangs/images.ts). */
const IMAGES_DES_ETANGS = import.meta.glob<string>('../../assets/etangs/*.png', { eager: true, import: 'default' });
const RELIEFS_DE_LA_ROUTE = import.meta.glob<string>('../../assets/route/relief/*.png', { eager: true, import: 'default' });
// Les captures des jeux de l'époque et les photos du générique (assets/generique/README.md).
const IMAGES_DU_GENERIQUE = import.meta.glob<string>('../../assets/generique/*.png', { eager: true, import: 'default' });
// La chambre en image fixe, pour le regard du passage (src/passage/regard.ts) : l'image à chaque heure et la carte des choses.
const IMAGES_DE_LA_CHAMBRE = import.meta.glob<string>('../../assets/chambre/*.png', { eager: true, import: 'default' });

/** Le logo du studio : ses dix-sept lettres. */
const LETTRES_DU_STUDIO = import.meta.glob<string>('../../assets/titre/lettre-*.png', { eager: true, import: 'default' });
/** Le nouvel écran titre : l'image peinte et les douze lettres du logo THIS OLD DREAM. */
const IMAGES_DE_L_ECRAN_TITRE = import.meta.glob<string>('../../assets/ecran-titre/*.png', { eager: true, import: 'default' });
/** Les images peintes et les poses du chat des séquences (assets/sequences/). */
const IMAGES_DES_SEQUENCES = import.meta.glob<string>(['../../assets/sequences/**/*.png', '!../../assets/sequences/chat/planche.png'], { eager: true, import: 'default' });

/** Charge les images, prépare la police en pixels, puis lance le logo du studio. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    // La séquence titre du studio, en gros pixels calculés en 3D : ses shaders se préparent pendant le chargement.
    if (premierEcran(window.location.hash) === 'titre') void titreEnPixels();
    // La même, peinte, pour les appareils qui ne savent pas : la nébuleuse et les lettres du logo.
    this.load.image('titre-nebuleuse', nebuleuse);
    for (const [chemin, url] of Object.entries(LETTRES_DU_STUDIO)) this.load.image(`titre-${chemin.split('/').pop()}`, url);
    for (const [chemin, url] of Object.entries(IMAGES_DE_L_ECRAN_TITRE)) {
      this.load.image(`ecran-titre-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    }
    this.load.image('saarburg-vide', saarburgVide);
    this.load.image('garcon', garcon);
    [reflet1, reflet2, reflet3, reflet4].forEach((url, i) => this.load.image(`reflet-${i}`, url));
    // Les images de la marche du porteur.
    for (const nom of NOMS_D_IMAGES) this.load.image(`marche-${nom}`, IMAGES_DE_LA_MARCHE[`../../assets/marche/${nom}.png`]);
    // La façade de la montée.
    this.load.image('montee-facade', monteeFacade);
    // La Sarre en gros plan, où flotte la bouteille ; puis ce qui bouge dans la séquence.
    this.load.image('bouteille-riviere', riviere);
    // Les faces de la ville (celles qui manquent sont dessinées par code).
    for (const [chemin, url] of Object.entries(IMAGES_DE_LA_VILLE)) this.load.image(`ville-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    for (const [chemin, url] of Object.entries(RELIEFS)) this.load.image(`relief-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    for (const [chemin, url] of Object.entries(IMAGES_DE_LA_ROUTE)) this.load.image(`route-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    for (const [chemin, url] of Object.entries(IMAGES_DE_LA_PLAINE)) this.load.image(`plaine-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    for (const [chemin, url] of Object.entries(IMAGES_DU_VOL)) this.load.image(`evasion-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    for (const [chemin, url] of Object.entries(IMAGES_DES_ETANGS)) this.load.image(`etangs-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    for (const [chemin, url] of Object.entries(RELIEFS_DE_LA_ROUTE)) this.load.image(`route-relief-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    for (const [chemin, url] of Object.entries(IMAGES_DE_LA_CHAMBRE)) this.load.image(`chambre-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    for (const [chemin, url] of Object.entries(IMAGES_DU_GENERIQUE)) this.load.image(`generique-${chemin.replace(/^.*\/(.*)\.png$/, '$1')}`, url);
    for (const [chemin, url] of Object.entries(IMAGES_DES_SEQUENCES)) {
      const cle = chemin.replace(/^.*assets\/sequences\/(.*)\.png$/, '$1');
      this.load.image(`sequence-${cle}`, url);
    }
    for (const nom of [...NOMS_DES_OBJETS, ...NOMS_DE_PETER]) this.load.image(`bouteille-${nom}`, IMAGES_DE_LA_BOUTEILLE[`../../assets/bouteille/${nom}.png`]);
  }

  create(): void {
    registerPixelFont(this);
    // D'ordinaire, on commence au studio ; une adresse terminée par « #titre » ouvre directement cet écran.
    // Le premier niveau s'ouvre par « #ville », ou par « ?ville » (en attendant qu'il suive la lettre, étape 6).
    const premier = new URLSearchParams(window.location.search).has('ville') ? 'ville' : premierEcran(window.location.hash);
    // « ?plaine#guru » : l'écran de défaite de la plaine, seul.
    const defaite = premier === 'guru' && new URLSearchParams(window.location.search).has('plaine') ? defaiteDeLaPlaine() : undefined;
    const estFin = premier === 'sequence' && window.location.hash.replace(/^#/, '').toLowerCase() === 'fin';
    // « ?de=plaine#notice » : la notice d'une épreuve, seule.
    const notice = premier === 'notice' ? noticeDeLAdresse(window.location.search) : undefined;
    this.scene.start(premier, premier === 'titre' ? STUDIO_COURT : estFin ? { nom: 'fin', suite: 'generique' } : (notice ?? defaite));
  }
}
