import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { STUDIO } from '../core/depart';
import { PasFixe } from '../core/pasFixe';
import { fullscreenSupported, isFullscreen, needsHomeScreen, toggleFullscreen } from '../input/fullscreen';
import { padActive, padButton, pollPads } from '../input/gamepad';
import { type Choix, type Commande, DUREES, deplacer, invite, optionSous, optionsDuMenu, pied } from '../menu/menu';
import { RenduDuMenu } from '../menu/rendu';
import { DEBUT_DU_MENU, MORCEAU_DE_L_INTRO, ORDRE_DU_MENU } from '../ouverture/musique';
import { effacer, partieCommencee } from '../jeu/sauvegarde';
import { construireLaFenetre } from './fenetre';
import { continuer } from './fil';

/**
 * L'écran titre (docs/ecran-titre.md) : la fenêtre givrée où le titre vient de s'écrire, et le menu dans le grand carreau.
 * CONTINUER (avec une partie gardée) reprend le fil (src/scenes/fil.ts) ; JOUER efface la partie gardée et lance la séquence
 * de la bouteille ; REVOIR L'INTRO la relance depuis le studio ; PLEIN ÉCRAN là où c'est possible.
 * Clavier : flèches et Entrée. Manette : croix ou stick, puis le bouton du bas. Tactile et souris : on touche un choix.
 * Sans un geste pendant une minute, l'intro repasse, comme sur les jeux de l'époque.
 * Toute l'image vient de src/menu/ (testé).
 */
export class MenuScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Temps passé sur l'écran, en secondes, compté en pas fixes. */
  t = 0;
  selection = 0;
  /** Temps depuis qu'on quitte l'écran ; négatif tant qu'on y reste. */
  sortie = -1;
  private suite = 'bouteille';
  /** Une partie est gardée : CONTINUER est proposé. Lu une fois, à l'arrivée sur l'écran. */
  private partieGardee = false;
  private duNoir = false;
  private dernierGeste = 0;
  private commande: Commande = 'clavier';
  private padAvant = { haut: true, bas: true, valider: true };
  private rendu!: RenduDuMenu;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;

  constructor() {
    super('menu');
  }

  /** `depuis` : l'écran d'où l'on vient. De la fenêtre de l'intro, l'image continue ; sinon, elle sort du noir. */
  init(data: { depuis?: string }): void {
    this.duNoir = data?.depuis !== 'ouverture';
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.t = 0;
    this.selection = 0;
    this.sortie = -1;
    this.dernierGeste = 0;
    this.partieGardee = partieCommencee();
    this.padAvant = { haut: true, bas: true, valider: true };
    this.commande = window.matchMedia?.('(pointer: coarse)').matches ? 'tactile' : 'clavier';
    audio.precharger();
    // La musique de l'intro continue. Si on a passé l'intro, elle saute (en fondu) à la boucle de l'écran titre ;
    // si on arrive sans elle (adresse directe), elle démarre à cette boucle.
    const position = musique.positionDe(MORCEAU_DE_L_INTRO);
    if (position === null) musique.jouer(MORCEAU_DE_L_INTRO, 1.5, true, ORDRE_DU_MENU, DEBUT_DU_MENU);
    else if (position < DEBUT_DU_MENU - 0.5) musique.sauterA(ORDRE_DU_MENU, DEBUT_DU_MENU);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('menu')) this.textures.remove('menu');
    this.surcouche = this.textures.addCanvas('menu', canvas)!;
    this.add.image(0, 0, 'menu').setOrigin(0);
    this.rendu = new RenduDuMenu(construireLaFenetre(this));

    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => this.touche(ev));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.survol(p));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.pointe(p));
    this.dessiner();
  }

  private options() {
    return optionsDuMenu(fullscreenSupported(), isFullscreen(), this.partieGardee);
  }

  /** Vrai si les gestes comptent : pas dans les premiers instants, ni une fois l'écran quitté. */
  private geste(): boolean {
    if (this.sortie >= 0 || this.t < DUREES.garde) return false;
    this.dernierGeste = this.t;
    return true;
  }

  private touche(ev: KeyboardEvent): void {
    if (ev.repeat || !this.geste()) return;
    this.commande = 'clavier';
    if (['ArrowUp', 'KeyW', 'KeyZ'].includes(ev.code)) this.bouger(-1);
    else if (['ArrowDown', 'KeyS'].includes(ev.code)) this.bouger(1);
    else if (['Enter', 'NumpadEnter', 'Space'].includes(ev.code)) this.choisir(this.selection);
    else if (ev.code === 'KeyF') this.lancer('plein-ecran');
  }

  private survol(p: Phaser.Input.Pointer): void {
    if (this.sortie >= 0 || p.wasTouch) return;
    const i = optionSous(p.x, p.y, this.options().length);
    if (i >= 0 && i !== this.selection) {
      this.selection = i;
      this.dernierGeste = this.t;
    }
  }

  /** Un doigt ou un clic : sur un choix, on le prend ; ailleurs, on prend le choix en cours. */
  private pointe(p: Phaser.Input.Pointer): void {
    if (!this.geste()) return;
    if (p.wasTouch) this.commande = 'tactile';
    const i = optionSous(p.x, p.y, this.options().length);
    this.choisir(i >= 0 ? i : this.selection);
  }

  private bouger(sens: -1 | 1): void {
    this.selection = deplacer(this.selection, this.options().length, sens);
    audio.doigt();
  }

  private choisir(i: number): void {
    const option = this.options()[i];
    if (!option) return;
    this.selection = i;
    this.lancer(option.choix);
  }

  private lancer(choix: Choix): void {
    audio.doigt(0.08);
    if (choix === 'plein-ecran') {
      toggleFullscreen();
      return;
    }
    // JOUER repart de la bouteille, avec une partie neuve ; CONTINUER reprend la partie gardée.
    if (choix === 'jouer') effacer();
    this.quitter(choix === 'jouer' ? 'bouteille' : choix === 'continuer' ? 'continuer' : 'titre');
  }

  /** Quitte l'écran : le menu s'efface, le givre recouvre le titre, puis l'écran suivant commence. */
  private quitter(suite: string): void {
    this.suite = suite;
    this.sortie = 0;
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    this.t += PAS;
    this.rendu.pas();
    if (this.sortie >= 0) {
      this.sortie += PAS;
      if (this.sortie >= DUREES.sortie) {
        // Une seule fois : les pas qui restent dans cette image ne relancent pas l'écran suivant.
        this.horloge.arreter();
        if (this.suite === 'continuer') continuer(this);
        else this.scene.start(this.suite, this.suite === 'titre' ? STUDIO : undefined);
      }
      return;
    }
    // Arrivé sans son (adresse directe) : la musique part dès que le son est débloqué.
    if (musique.courant === null && audio.sortie) musique.jouer(MORCEAU_DE_L_INTRO, 1.5, true, ORDRE_DU_MENU, DEBUT_DU_MENU);
    const pad = pollPads();
    const maintenant = { haut: pad.up || pad.y < -0.5, bas: pad.down || pad.y > 0.5, valider: pad.south || pad.start };
    const avant = this.padAvant;
    this.padAvant = maintenant;
    if ((maintenant.haut && !avant.haut) || (maintenant.bas && !avant.bas) || (maintenant.valider && !avant.valider)) {
      if (this.geste()) {
        this.commande = 'manette';
        if (maintenant.haut && !avant.haut) this.bouger(-1);
        else if (maintenant.bas && !avant.bas) this.bouger(1);
        else this.choisir(this.selection);
      }
    }
    // Le plein écran peut disparaître de la liste (touche Échap) : le choix en cours reste dans la liste.
    this.selection = Math.min(this.selection, this.options().length - 1);
    // Personne ne touche à rien : l'intro repasse.
    if (this.t - this.dernierGeste >= DUREES.veille) this.quitter('titre');
  }

  private dessiner(): void {
    const commande: Commande = this.commande === 'manette' && !padActive() ? 'clavier' : this.commande;
    this.rendu.dessiner(
      {
        t: this.t,
        options: this.options(),
        selection: this.selection,
        invite: invite(commande, padButton('confirm')),
        pied: pied(needsHomeScreen()),
        sortie: this.sortie,
        duNoir: this.duNoir,
      },
      this.pixels.data,
    );
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
