import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { indexer } from '../gfx/cycle';
import { pollPads } from '../input/gamepad';
import { tempsDImpact } from '../titre/lettres';
import { IMPACTS } from '../titre/minutage';
import { type LettreDuLogo, RenduDuTitre } from '../titre/rendu';
import lettres from '../../assets/titre/lettres.json';
import paletteLogo from '../../assets/titre/logo.palette.json';
import paletteNebuleuse from '../../assets/titre/nebuleuse.palette.json';

/** Le morceau de la séquence titre : le jingle, puis le thème en version longue, en boucle. */
export const MORCEAU_DU_TITRE = 'infinite-mega-stars.mod';

/**
 * La séquence titre du studio (docs/titre.md) : le logo « Infinite Mega Stars » arrive lettre à lettre du fond
 * des étoiles et se cogne sur une barrière invisible, au rythme du thème du studio.
 * Avant le lancement, les étoiles dérivent et une invite clignote : il faut un geste pour avoir le son.
 * Toute l'image vient de src/titre/ (testé). Un appui lance la séquence, un autre la relance.
 *
 * Le temps avance par pas fixes, mais se recale sur l'horloge de la musique quand elle joue :
 * les lettres doivent tomber sur les temps du morceau.
 */
export class TitreScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Temps de la séquence, en secondes depuis le début de la musique. */
  t = 0;
  /** Avant le lancement. */
  attente = true;
  private tAttente = 0;
  private impactsJoues = 0;
  private padAvant = true;
  private rendu!: RenduDuTitre;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;

  constructor() {
    super('titre');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.attente = true;
    this.t = 0;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('titre')) this.textures.remove('titre');
    this.surcouche = this.textures.addCanvas('titre', canvas)!;
    this.add.image(0, 0, 'titre').setOrigin(0);

    const lire = (cle: string, palette: readonly string[]) => {
      const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
      const tampon = document.createElement('canvas');
      tampon.width = source.width;
      tampon.height = source.height;
      const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(source, 0, 0);
      return indexer(tctx.getImageData(0, 0, source.width, source.height).data, source.width, source.height, palette, false);
    };
    const logo: LettreDuLogo[] = lettres.lettres.map((place) => ({ place, image: lire(`titre-${place.fichier}`, paletteLogo.palette) }));
    this.rendu = new RenduDuTitre(lire('titre-nebuleuse', paletteNebuleuse.palette), logo);

    this.input.on('pointerdown', () => this.lancer());
    this.input.keyboard?.on('keydown', () => this.lancer());
    this.dessiner();
  }

  /** Lance la séquence (ou la relance), avec la musique depuis le début. */
  lancer(): void {
    audio.debloquer();
    this.attente = false;
    this.t = 0;
    this.impactsJoues = 0;
    musique.jouer(MORCEAU_DU_TITRE, 0.02, true);
  }

  /** Pour les essais : va au temps t de la séquence. */
  allerA(t: number): void {
    this.attente = false;
    this.t = t;
    this.impactsJoues = IMPACTS.filter((_, i) => tempsDImpact(i) <= t).length;
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.lancer();
    this.padAvant = appui;
    if (this.attente) {
      this.tAttente += PAS;
      return;
    }
    this.t += PAS;
    // La musique mène : si son horloge s'écarte, l'image la rejoint.
    const position = musique.position();
    if (position !== null && Math.abs(position - this.t) > 0.06) this.t = position;
    // Le bruit de chaque choc sur la barrière.
    while (this.impactsJoues < IMPACTS.length && this.t >= tempsDImpact(this.impactsJoues)) {
      audio.barriere(this.impactsJoues === IMPACTS.length - 1 ? 1 : this.impactsJoues >= 8 ? 0.35 : 0.5);
      this.impactsJoues++;
    }
  }

  private dessiner(): void {
    this.rendu.dessiner(this.attente ? this.tAttente : this.t, this.pixels.data, this.attente);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
