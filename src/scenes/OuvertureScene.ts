import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { EcranAnime, indexer } from '../gfx/cycle';
import { pollPads } from '../input/gamepad';
import { cyclesDeLaFenetre, fenetresDeLaVille } from '../ouverture/cycles';
import { type Calque, RenduDeLaFenetre } from '../ouverture/rendu';
import { COUPS, FIN_SEQUENCE, MESURE, coupsSonnes, ecritureDuTitre } from '../ouverture/sequence';
import { debutsDesLettres } from '../ouverture/titre';
import garcon from '../../assets/ouverture/garcon.json';
import reflet1 from '../../assets/ouverture/reflet-1.json';
import reflet2 from '../../assets/ouverture/reflet-2.json';
import reflet3 from '../../assets/ouverture/reflet-3.json';
import reflet4 from '../../assets/ouverture/reflet-4.json';
import palette from '../../assets/ouverture/saarburg.palette.json';

const REFLETS = [reflet1, reflet2, reflet3, reflet4];
const LETTRES = debutsDesLettres();

/**
 * L'écran de la fenêtre (storyboard, plans 4 à 6 ; minutage dans src/ouverture/sequence.ts) :
 *   la fenêtre vue du dehors laisse place à la pièce ; le givre recule, les fenêtres s'allument, le porteur traverse le pont ;
 *   le garçon apparaît, une étoile filante passe, il ferme les yeux ;
 *   les douze coups de minuit : il sourit et s'efface, la ville ondule, le givre repousse et s'illumine ;
 *   le titre s'écrit au doigt dans le givre, puis le givre recouvre tout.
 * Toute l'image vient de src/ouverture/rendu.ts (testé). Un appui saute à la fin ; un appui à la fin lance le jeu
 * (la séquence de la bouteille). Sans appui, l'intro reprend au studio.
 */
export class OuvertureScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Temps de la séquence, en secondes, compté en pas fixes. */
  t = 0;
  private coups = 0;
  private lettres = 0;
  private padAvant = false;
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
    audio.precharger();

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('surcouche')) this.textures.remove('surcouche');
    this.surcouche = this.textures.addCanvas('surcouche', canvas)!;
    this.add.image(0, 0, 'surcouche').setOrigin(0);

    // Le décor, lu une fois et indexé sur la palette de l'écran ; le garçon et ses reflets, lus une fois.
    const fond = this.calque('saarburg-vide', { x: 0, y: 0, largeur: W, hauteur: H });
    const image = indexer(fond.pixels, W, H, palette.palette, false);
    this.rendu = new RenduDeLaFenetre(
      new EcranAnime(image, cyclesDeLaFenetre(image)),
      palette.palette,
      this.calque('garcon', garcon),
      REFLETS.map((r, i) => this.calque(`reflet-${i}`, r)),
      fenetresDeLaVille(image),
    );

    this.input.on('pointerdown', () => this.geste());
    this.input.keyboard?.on('keydown', () => this.geste());
    this.dessiner();
  }

  private calque(cle: string, place: { x: number; y: number; largeur: number; hauteur: number }): Calque {
    const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = place.largeur;
    tampon.height = place.hauteur;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    return { ...place, pixels: tctx.getImageData(0, 0, place.largeur, place.hauteur).data };
  }

  private geste(): void {
    if (this.t < FIN_SEQUENCE) {
      this.t = FIN_SEQUENCE;
      this.coups = COUPS;
      this.lettres = LETTRES.length;
    } else {
      this.scene.start('bouteille');
    }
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
    // L'intro tourne en boucle, comme celles des jeux de l'époque.
    if (this.t >= FIN_SEQUENCE + 2) this.scene.start('studio');
  }

  private dessiner(): void {
    this.rendu.dessiner(this.t, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
