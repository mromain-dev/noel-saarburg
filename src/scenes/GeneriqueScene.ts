import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { BLOCS } from '../generique/credits';
import { type EtatDuGenerique, appuyer, avancerLeGenerique, etatDuGenerique, fini, recaler } from '../generique/generique';
import { miseEnPage } from '../generique/mise';
import { type ImageDuGenerique, RenduDuGenerique, bandeDuGenerique } from '../generique/rendu';
import { pollPads } from '../input/gamepad';
import { MORCEAU_DE_L_INTRO } from '../ouverture/musique';
import { partir } from './partir';

/**
 * Le générique (assets/generique/README.md) : la bande monte sur la musique de l'intro, « O Tannenbaum », jouée depuis le début ;
 * le nom du studio s'arrête au milieu de l'écran, l'image s'éteint, et le jeu revient à l'écran titre, où la musique continue.
 * Toute l'image vient de src/generique/ (testé) ; cet écran lit les images chargées et les commandes, et joue la musique.
 */
export class GeneriqueScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  etat: EtatDuGenerique = etatDuGenerique();
  private rendu!: RenduDuGenerique;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  /** La musique est partie. Sans geste du joueur, le navigateur bloque le son : le premier appui la lance (et le générique repart avec elle). */
  private sonParti = false;
  private appui = false;
  private padAvant = true;

  constructor() {
    super('generique');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.etat = etatDuGenerique();
    this.sonParti = false;
    this.appui = false;
    // Un bouton encore enfoncé en arrivant ne compte pas : il faut le relâcher.
    this.padAvant = true;

    // Les images, lues une fois.
    const images = new Map<string, ImageDuGenerique>();
    for (const cle of BLOCS.flatMap((b) => [b.capture, b.photo])) {
      const image = this.lire(`generique-${cle}`);
      if (image) images.set(cle, image);
    }
    const mise = miseEnPage((cle) => images.get(cle) ?? null);
    // La planche des vignettes du mur des jeux, à la fin (src/generique/mur.ts).
    const planche = this.lire('generique-mur');
    this.rendu = new RenduDuGenerique(bandeDuGenerique(mise, (cle) => images.get(cle) ?? null), mise.milieuDuStudio, planche);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('generique')) this.textures.remove('generique');
    this.surcouche = this.textures.addCanvas('generique', canvas)!;
    this.add.image(0, 0, 'generique').setOrigin(0);

    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (!e.repeat) this.appui = true;
    });
    this.input.on('pointerdown', () => {
      this.appui = true;
    });

    this.lancerLeSon();
    this.dessiner();
  }

  /** Les pixels d'une image chargée, ou rien si elle manque. */
  private lire(cle: string): ImageDuGenerique | null {
    if (!this.textures.exists(cle)) return null;
    const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = source.width;
    tampon.height = source.height;
    const ctx = tampon.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(source, 0, 0);
    return { l: source.width, h: source.height, rgba: ctx.getImageData(0, 0, source.width, source.height).data };
  }

  /** La musique de l'intro, depuis le début. Sans effet tant que le son est bloqué. */
  private lancerLeSon(): void {
    if (this.sonParti || !audio.sortie) return;
    this.sonParti = true;
    musique.jouer(MORCEAU_DE_L_INTRO, 1.5, true);
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    avancerLeGenerique(this.etat);
    recaler(this.etat, musique.positionDe(MORCEAU_DE_L_INTRO));
    this.rendu.pas();
    const pad = pollPads();
    const bouton = pad.south || pad.east || pad.start;
    if (bouton && !this.padAvant) this.appui = true;
    this.padAvant = bouton;

    if (this.appui) {
      this.appui = false;
      // Le premier geste débloque le son (main.ts) : s'il n'était pas encore parti, cet appui le lance seulement.
      if (!this.sonParti && audio.sortie) this.lancerLeSon();
      // Sinon, après la garde, l'image et la musique s'éteignent ensemble.
      else if (appuyer(this.etat)) musique.arreter(1);
    }
    // À la fin normale, la musique continue : l'écran titre reprend sa boucle (MenuScene).
    if (fini(this.etat)) partir(this, this.horloge, 'menu');
  }

  private dessiner(): void {
    this.rendu.dessiner(this.etat, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
