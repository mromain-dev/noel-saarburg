import * as Phaser from 'phaser';
import paletteEcran from '../../assets/ecran-titre/ecran.palette.json';
import lettresLogo from '../../assets/ecran-titre/lettres.json';
import paletteLogo from '../../assets/ecran-titre/logo.palette.json';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { STUDIO } from '../core/depart';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, dUnTrait, preparation } from '../core/preparation';
import { EcranAnime, indexer } from '../gfx/cycle';
import { fullscreenSupported, isFullscreen, needsHomeScreen, toggleFullscreen } from '../input/fullscreen';
import { padActive, padButton, pollPads } from '../input/gamepad';
import { effacer, partieCommencee } from '../jeu/sauvegarde';
import { type Choix, type Commande, DUREES, QUESTION, REPONSE_SURE, deplacer, invite, optionSous, optionsDuMenu, pied, reponsesALaQuestion, suiteDuChoix } from '../menu/menu';
import { cyclesDeLEcranTitre } from '../menu/places';
import { type LettreDuMenu, type LogoDuMenu, RenduDuMenu } from '../menu/rendu';
import { DEBUT_DU_MENU, DEBUT_DU_MENU_COURT, MORCEAU_COURT, MORCEAU_DE_L_INTRO, ORDRE_DU_MENU, ORDRE_DU_MENU_COURT } from '../ouverture/musique';
import { construireLaFenetre, reprendreLaFenetre } from './fenetre';
import { annoncerLEcran } from './preparer';
import { continuer } from './fil';

/**
 * L'écran titre (docs/ecran-titre.md) : la chambre chaude et la fenêtre peinte sur Saarburg,
 * le logo « THIS OLD DREAM » et le menu dans la plaque bleu nuit de l'appui.
 * CONTINUER (avec une partie gardée) reprend le fil (src/scenes/fil.ts) ; JOUER lance la séquence de la bouteille. Avec une
 * partie gardée, il s'appelle NOUVELLE PARTIE et demande d'abord s'il faut l'effacer ; REVOIR L'INTRO la relance depuis le studio ; PLEIN ÉCRAN là où c'est possible.
 * Clavier : flèches (gauche/droite ou haut/bas) et Entrée. Manette : croix ou stick, puis le bouton du bas.
 * Tactile et souris : on touche un cartouche. Sans un geste pendant une minute, l'intro repasse.
 * Toute l'image vient de src/menu/ (testé).
 */
export class MenuScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  /** Temps passé sur l'écran, en secondes, compté en pas fixes. */
  t = 0;
  selection = 0;
  /** Temps depuis qu'on quitte l'écran ; négatif tant qu'on y reste. */
  sortie = -1;
  private suite = 'bouteille';
  /** Une partie est gardée : CONTINUER est proposé. Lu une fois, à l'arrivée sur l'écran. */
  private partieGardee = false;
  /** La question est posée : faut-il effacer la partie gardée ? Les deux réponses remplacent les choix. */
  question = false;
  /** L'instant où les choix ont changé (l'écran s'ouvre, la question vient ou s'en va) : la garde repart de là. */
  private debutDesChoix = 0;
  private duNoir = false;
  private dernierGeste = 0;
  private commande: Commande = 'clavier';
  private padAvant = { precedent: true, suivant: true, valider: true, retour: true };
  private rendu!: RenduDuMenu;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;

  constructor() {
    super('menu');
  }

  /** `depuis` : l'écran d'où l'on vient. De la fenêtre de l'intro, un fondu mène au nouvel écran ; sinon, il sort du noir. */
  init(data: { depuis?: string }): void {
    this.duNoir = data?.depuis !== 'ouverture';
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.t = 0;
    this.selection = 0;
    this.sortie = -1;
    this.dernierGeste = 0;
    this.partieGardee = partieCommencee();
    this.question = false;
    this.debutDesChoix = 0;
    this.padAvant = { precedent: true, suivant: true, valider: true, retour: true };
    this.commande = window.matchMedia?.('(pointer: coarse)').matches ? 'tactile' : 'clavier';
    audio.precharger();
    // La musique de l'intro continue. Si on a passé l'intro, elle saute (en fondu) à la boucle de l'écran titre ;
    // si on arrive sans elle (adresse directe), elle démarre à cette boucle.
    // L'intro courte a son morceau : la même boucle, plus tôt dans l'ordre des motifs.
    const courte = musique.positionDe(MORCEAU_COURT);
    const position = musique.positionDe(MORCEAU_DE_L_INTRO);
    if (courte !== null) {
      if (courte < DEBUT_DU_MENU_COURT - 0.5) musique.sauterA(ORDRE_DU_MENU_COURT, DEBUT_DU_MENU_COURT);
    } else if (position === null) musique.jouer(MORCEAU_DE_L_INTRO, 1.5, true, ORDRE_DU_MENU, DEBUT_DU_MENU);
    else if (position < DEBUT_DU_MENU - 0.5) musique.sauterA(ORDRE_DU_MENU, DEBUT_DU_MENU);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('menu')) this.textures.remove('menu');
    this.surcouche = this.textures.addCanvas('menu', canvas)!;
    this.add.image(0, 0, 'menu').setOrigin(0);
    // La fenêtre de l'intro, quand on en vient : l'écran titre la prolonge.
    const laissee = reprendreLaFenetre();
    const fenetre = this.duNoir ? undefined : (laissee ?? dUnTrait(construireLaFenetre(this)));
    const { ecran, logo } = preparation.recolter('menu', () => this.preparer());
    this.rendu = new RenduDuMenu(ecran, logo, fenetre);
    // Une nouvelle partie commence par la bouteille : elle se prépare pendant que le joueur regarde l'écran titre.
    annoncerLEcran(this, 'bouteille');

    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => this.touche(ev));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.survol(p));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.pointe(p));
    this.dessiner();
  }

  /** Ce que l'écran titre calcule avant de s'ouvrir, par morceaux : l'image et ses couleurs qui tournent, les lettres du logo. */
  *preparer(): Travail<{ ecran: EcranAnime; logo: LogoDuMenu }> {
    const lirePixels = (cle: string, l: number, h: number): Uint8ClampedArray => {
      const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
      const tampon = document.createElement('canvas');
      tampon.width = l;
      tampon.height = h;
      const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(source, 0, 0);
      return tctx.getImageData(0, 0, l, h).data;
    };
    const fond = indexer(lirePixels('ecran-titre-ecran', W, H), W, H, paletteEcran.palette, false);
    yield;
    const cycles = cyclesDeLEcranTitre(fond);
    yield;
    const ecran = new EcranAnime(fond, cycles);
    yield;
    const lettres: LettreDuMenu[] = lettresLogo.lettres.map((l) => {
      const cle = `ecran-titre-${l.fichier.replace(/\.png$/, '')}`;
      return {
        lettre: l.lettre,
        x: l.x,
        y: l.y,
        image: indexer(lirePixels(cle, l.largeur, l.hauteur), l.largeur, l.hauteur, paletteLogo.palette, false),
      };
    });
    return { ecran, logo: { largeur: lettresLogo.largeur, hauteur: lettresLogo.hauteur, palette: paletteLogo.palette, lettres } };
  }

  private options() {
    if (this.question) return reponsesALaQuestion();
    return optionsDuMenu(fullscreenSupported(), isFullscreen(), this.partieGardee);
  }

  private indexSous(x: number, y: number): number {
    return optionSous(x, y, this.options());
  }

  /** Vrai si les gestes comptent : pas dans les premiers instants de l'écran ou de la question, ni une fois l'écran quitté. */
  private geste(): boolean {
    if (this.sortie >= 0 || this.t - this.debutDesChoix < DUREES.garde) return false;
    this.dernierGeste = this.t;
    return true;
  }

  private touche(ev: KeyboardEvent): void {
    if (ev.repeat || !this.geste()) return;
    this.commande = 'clavier';
    if (['ArrowLeft', 'KeyA', 'KeyQ', 'ArrowUp', 'KeyW', 'KeyZ'].includes(ev.code)) this.bouger(-1);
    else if (['ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'].includes(ev.code)) this.bouger(1);
    else if (['Enter', 'NumpadEnter', 'Space'].includes(ev.code)) this.choisir(this.selection);
    else if (ev.code === 'KeyF') this.lancer('plein-ecran');
    else if (ev.code === 'Escape' && this.question) this.lancer('garder');
  }

  private survol(p: Phaser.Input.Pointer): void {
    if (this.sortie >= 0 || p.wasTouch) return;
    const i = this.indexSous(p.x, p.y);
    if (i >= 0 && i !== this.selection) {
      this.selection = i;
      this.dernierGeste = this.t;
    }
  }

  /** Un doigt ou un clic : sur un choix, on le prend ; ailleurs, on prend le choix en cours. */
  private pointe(p: Phaser.Input.Pointer): void {
    if (!this.geste()) return;
    if (p.wasTouch) this.commande = 'tactile';
    const i = this.indexSous(p.x, p.y);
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
    // JOUER repart de la bouteille, avec une partie neuve ; CONTINUER reprend la partie gardée (src/menu/menu.ts).
    const suite = suiteDuChoix(choix, this.partieGardee);
    if (suite.type === 'plein-ecran') toggleFullscreen();
    else if (suite.type === 'question') this.poserLaQuestion(true);
    else if (suite.type === 'menu') this.poserLaQuestion(false);
    else {
      if (suite.efface) effacer();
      this.quitter(suite.vers);
    }
  }

  /** La question vient (la réponse en cours garde la partie), ou s'en va (CONTINUER redevient le choix en cours). */
  private poserLaQuestion(oui: boolean): void {
    this.question = oui;
    this.selection = oui ? REPONSE_SURE : 0;
    this.debutDesChoix = this.t;
  }

  /** Quitte l'écran : le menu s'efface, tout glisse au noir, puis l'écran suivant commence. */
  private quitter(suite: string): void {
    this.suite = suite;
    this.sortie = 0;
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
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
        else {
          // « REVOIR L'INTRO » (ou personne ne touche à rien) : l'intro repasse en entier.
          if (this.suite === 'titre') this.registry.set('introEntiere', true);
          this.scene.start(this.suite, this.suite === 'titre' ? STUDIO : undefined);
        }
      }
      return;
    }
    // Arrivé sans son (adresse directe) : la musique part dès que le son est débloqué.
    if (musique.courant === null && audio.sortie) musique.jouer(MORCEAU_DE_L_INTRO, 1.5, true, ORDRE_DU_MENU, DEBUT_DU_MENU);
    const pad = pollPads();
    const maintenant = {
      precedent: pad.left || pad.x < -0.5 || pad.up || pad.y < -0.5,
      suivant: pad.right || pad.x > 0.5 || pad.down || pad.y > 0.5,
      valider: pad.south || pad.start,
      retour: pad.east,
    };
    const avant = this.padAvant;
    this.padAvant = maintenant;
    const retour = this.question && maintenant.retour && !avant.retour;
    if (retour || (maintenant.precedent && !avant.precedent) || (maintenant.suivant && !avant.suivant) || (maintenant.valider && !avant.valider)) {
      if (this.geste()) {
        this.commande = 'manette';
        if (retour) this.lancer('garder');
        else if (maintenant.precedent && !avant.precedent) this.bouger(-1);
        else if (maintenant.suivant && !avant.suivant) this.bouger(1);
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
        invite: this.question ? QUESTION : invite(commande, padButton('confirm')),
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
