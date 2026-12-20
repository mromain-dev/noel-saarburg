import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { BLOCS } from '../generique/credits';
import { IMAGES_DU_DEFILE } from '../generique/defile';
import {
  DEBUT_DE_LA_MUSIQUE_DU_MUR,
  type EtatDuGenerique,
  appuyer,
  avancerLeGenerique,
  etatDuGenerique,
  fini,
  positionDuGenerique,
  recaler,
} from '../generique/generique';
import { miseEnPage } from '../generique/mise';
import { FONDU_VERS_LE_MUR, MORCEAU_DU_MUR } from '../generique/musique';
import { type ImageDuGenerique, RenduDuGenerique, bandeDuGenerique } from '../generique/rendu';
import { pollPads } from '../input/gamepad';
import { DEBUT_DU_MUR_EN_SECONDES } from '../generique/mur';
import { LIGNE, MORCEAU_DE_L_INTRO } from '../ouverture/musique';

/**
 * `?mur#generique` : le générique commence au début du motif de la musique où le mur se monte (84 s), pour le voir
 * sans attendre. La musique de l'intro part de ce motif, l'image avec elle.
 */
const ORDRE_DU_MUR = Math.floor(DEBUT_DU_MUR_EN_SECONDES / (64 * LIGNE));
const TEMPS_DU_MUR = ORDRE_DU_MUR * 64 * LIGNE;
import { partir } from './partir';

/**
 * Le générique (assets/generique/README.md) : la bande monte sur la musique de l'intro, « O Tannenbaum », jouée depuis le début ;
 * le mur des jeux se monte ; le nom du studio s'arrête au milieu de l'écran, et la musique du mur prend le relais en fondu.
 * Puis le défilé passe en bas, sans fin, sur la musique du mur qui tourne. Un appui éteint tout et ramène à l'écran titre.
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
  /** La musique du mur est partie (une fois). */
  private murParti = false;
  private appui = false;
  private padAvant = true;
  /** Commencer au mur (`?mur`). */
  private auMur = false;

  constructor() {
    super('generique');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.etat = etatDuGenerique();
    this.auMur = new URLSearchParams(window.location.search).has('mur');
    if (this.auMur) this.etat.pas = Math.round(TEMPS_DU_MUR * 50);
    this.sonParti = false;
    this.murParti = false;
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
    // Les images du défilé, chargées avec le reste du jeu (src/generique/defile.ts).
    const defile = new Map<string, ImageDuGenerique>();
    for (const cle of IMAGES_DU_DEFILE) {
      const image = this.lire(cle);
      if (image) defile.set(cle, image);
    }
    this.rendu = new RenduDuGenerique(
      bandeDuGenerique(mise, (cle) => images.get(cle) ?? null),
      mise.milieuDuStudio,
      planche,
      (cle) => defile.get(cle) ?? null,
    );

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
    if (this.auMur) musique.jouer(MORCEAU_DE_L_INTRO, 1.5, true, ORDRE_DU_MUR, TEMPS_DU_MUR);
    else musique.jouer(MORCEAU_DE_L_INTRO, 1.5, true);
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    avancerLeGenerique(this.etat);
    // Sur l'accord du calme, la musique du mur prend le relais, en fondu enchaîné ; elle tourne ensuite sans fin.
    if (this.sonParti && !this.murParti && this.etat.quitte < 0 && this.etat.pas >= DEBUT_DE_LA_MUSIQUE_DU_MUR) {
      this.murParti = true;
      musique.enchainer(MORCEAU_DU_MUR, FONDU_VERS_LE_MUR);
    }
    recaler(this.etat, positionDuGenerique(musique.positionDe(MORCEAU_DE_L_INTRO), musique.positionDe(MORCEAU_DU_MUR)));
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
    // Après l'appui et le noir : l'écran titre, qui relance sa musique (MenuScene).
    if (fini(this.etat)) partir(this, this.horloge, 'menu');
  }

  private dessiner(): void {
    this.rendu.dessiner(this.etat, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
