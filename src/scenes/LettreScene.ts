import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { lutinsDeLaBouteille } from '../bouteille/images';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { DUREE_DE_LA_LETTRE, TEMPS_DE_LA_FIN, apresUnAppui, dessinEnCours, ecritureEnCours } from '../fin/lettre';
import { RenduDeLaSecondeLettre } from '../fin/rendu';
import { pollPads } from '../input/gamepad';
import { DEBUT_DU_MENU, MORCEAU_DE_L_INTRO, ORDRE_DU_MENU } from '../ouverture/musique';
import paletteMarche from '../../assets/marche/marche.palette.json';
import paletteObjets from '../../assets/bouteille/objets.palette.json';

/**
 * La seconde lettre (docs/sequences.md, « S8 », plan 3) : la fin du jeu, avant le générique.
 * Les mains de l'homme tiennent la même feuille ; les vieux mots s'effacent, une autre histoire s'écrit.
 * Toute l'image vient de src/fin/ (testé). Sous elle, la boîte à musique de l'écran titre, « O Tannenbaum », doucement.
 * Un appui finit ce qui s'écrit, puis passe à l'arrêt suivant. À la fin, tout devient lumière : le générique.
 * Seule par l'adresse terminée par `#lettre`.
 */
export class LettreScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  /** Temps de la lettre, en secondes, compté en pas fixes. */
  t = 0;
  private padAvant = true;
  private rendu!: RenduDeLaSecondeLettre;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private prochainCrayon = 0;
  private musiqueEteinte = false;

  constructor() {
    super('lettre');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.t = 0;
    this.padAvant = true;
    this.prochainCrayon = 0;
    this.musiqueEteinte = false;
    audio.precharger();
    musique.jouer(MORCEAU_DE_L_INTRO, 2, true, ORDRE_DU_MENU, DEBUT_DU_MENU);
    musique.attenuer(0.5, DUREE_DE_LA_LETTRE);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('lettre')) this.textures.remove('lettre');
    this.surcouche = this.textures.addCanvas('lettre', canvas)!;
    this.add.image(0, 0, 'lettre').setOrigin(0);

    // Les mains qui tiennent la feuille : les images de la bouteille.
    const lire = (cle: string) => {
      const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
      const tampon = document.createElement('canvas');
      tampon.width = source.width;
      tampon.height = source.height;
      const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(source, 0, 0);
      return { rgba: tctx.getImageData(0, 0, source.width, source.height).data, largeur: source.width, hauteur: source.height };
    };
    const lutins = lutinsDeLaBouteille((nom) => lire(`bouteille-${nom}`), paletteObjets.palette, paletteMarche.palette);
    this.rendu = new RenduDeLaSecondeLettre({ gauche: lutins['main-lettre'], droite: lutins['main-lettre-droite'] });

    this.input.on('pointerdown', () => this.appui());
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (!ev.repeat) this.appui();
    });
    this.dessiner();
  }

  /** Pour les essais : va au temps t de la lettre. */
  allerA(t: number): void {
    this.t = t;
  }

  private appui(): void {
    if (this.horloge.arretee) return;
    // Sans geste du joueur, le navigateur bloque le son : le premier appui le débloque.
    audio.debloquer();
    this.t = apresUnAppui(this.t);
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    this.t += PAS;
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.appui();
    this.padAvant = appui;
    if (this.horloge.arretee) return;
    // La plume, puis le crayon de couleur.
    if ((ecritureEnCours(this.t) || dessinEnCours(this.t)) && this.t >= this.prochainCrayon) {
      audio.crayon();
      this.prochainCrayon = this.t + (dessinEnCours(this.t) ? 0.13 : 0.19);
    }
    // La musique s'éteint quand la lumière monte : le générique a la sienne.
    if (!this.musiqueEteinte && this.t >= TEMPS_DE_LA_FIN.lumiere) {
      this.musiqueEteinte = true;
      musique.arreter(TEMPS_DE_LA_FIN.fin - TEMPS_DE_LA_FIN.lumiere);
    }
    if (this.t >= DUREE_DE_LA_LETTRE) {
      this.horloge.arreter();
      this.scene.start('generique');
    }
  }

  private dessiner(): void {
    this.rendu.dessiner(Math.min(this.t, DUREE_DE_LA_LETTRE), this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
