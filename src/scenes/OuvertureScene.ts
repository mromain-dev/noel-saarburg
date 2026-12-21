import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, preparation } from '../core/preparation';
import { partir } from './partir';
import { pollPads } from '../input/gamepad';
import type { RenduDeLaFenetre } from '../ouverture/rendu';
import { CLOCHES, COUPS_COURTS, DEBUTS, MESURE, MORCEAU_COURT, MORCEAU_DE_L_INTRO, tempsDeLIntro } from '../ouverture/musique';
import { COUPS, FIN_INTRO, coupsSonnes, ecritureDuTitre, instantDuCoup } from '../ouverture/sequence';
import { debutsDesLettres } from '../ouverture/titre';
import { construireLaFenetre, laisserLaFenetre } from './fenetre';
import { annoncerLEcran } from './preparer';

const LETTRES = debutsDesLettres();

/**
 * L'écran de la fenêtre (storyboard, plans 4 à 6 ; minutage dans src/ouverture/sequence.ts) :
 *   la fenêtre vue du dehors laisse place à la pièce ; le givre recule, les fenêtres s'allument, le porteur traverse le pont ;
 *   le garçon apparaît, une étoile filante passe, il ferme les yeux ;
 *   les douze coups de minuit : il sourit et s'efface, la ville ondule, le givre repousse et s'illumine ;
 *   le titre s'écrit au doigt dans le givre. L'écran titre (MenuScene) prend alors la suite, sur la même image.
 * Toute l'image vient de src/ouverture/rendu.ts (testé). Un appui passe l'intro : on arrive à l'écran titre.
 * La musique mène : le temps se recale sur son horloge (src/ouverture/musique.ts) ; les coups tombent sur ses temps forts.
 */
export class OuvertureScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  /** Temps de la séquence, en secondes, compté en pas fixes. */
  t = 0;
  private coups = 0;
  private lettres = 0;
  /** L'intro courte du premier lancement : trois coups de minuit, les deux premiers et le douzième. */
  private courte = true;
  private padAvant = true;
  private rendu!: RenduDeLaFenetre;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;

  constructor() {
    super('ouverture');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.courte = this.registry.get('introEntiere') !== true;
    this.t = 0;
    this.coups = 0;
    this.lettres = 0;
    this.padAvant = true;
    audio.precharger();

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('surcouche')) this.textures.remove('surcouche');
    this.surcouche = this.textures.addCanvas('surcouche', canvas)!;
    this.add.image(0, 0, 'surcouche').setOrigin(0);

    // La fenêtre demande du calcul : faite d'avance pendant la montée, ou maintenant (src/core/preparation.ts).
    this.rendu = preparation.recolter('ouverture', () => this.preparer());
    annoncerLEcran(this, 'menu');

    this.input.on('pointerdown', () => this.geste());
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (!ev.repeat) this.geste();
    });
    this.dessiner();
  }

  /** Ce que la fenêtre calcule avant de s'ouvrir, par morceaux. */
  preparer(): Travail<RenduDeLaFenetre> {
    return construireLaFenetre(this);
  }

  /** Un appui passe l'intro. */
  private geste(): void {
    partir(this, this.horloge, 'menu');
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    this.t = tempsDeLIntro(this.t + PAS, musique.positionDe(this.courte ? MORCEAU_COURT : MORCEAU_DE_L_INTRO), DEBUTS.fenetre, this.courte);
    this.rendu.pas();
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.geste();
    this.padAvant = appui;
    if (this.horloge.arretee) return;
    // Les douze coups de minuit, une vraie cloche d'église, une mesure de la musique entre deux ; le dernier plus fort.
    // La musique baisse sous les coups. Si l'image a sauté loin en avant, les coups passés ne sonnent plus.
    const c = CLOCHES.minuit;
    while (this.coups < coupsSonnes(this.t)) {
      this.coups++;
      if (this.t - instantDuCoup(this.coups) > 0.5) continue;
      if (this.coups === 1) musique.attenuer(c.attenuation, this.courte ? COUPS_COURTS * MESURE + 1.5 : c.duree);
      audio.son('cloche', c.vitesse, this.coups === COUPS ? c.dernier : c.volume);
    }
    // Un petit crissement de doigt sur la vitre à chaque lettre du titre.
    const ecrit = ecritureDuTitre(this.t);
    while (this.lettres < LETTRES.length && ecrit > LETTRES[this.lettres]) {
      this.lettres++;
      if (ecrit - LETTRES[this.lettres - 1] < 0.1) audio.doigt();
    }
    // Le titre est écrit : l'écran titre garde cette image et y pose son menu.
    if (this.t >= FIN_INTRO) {
      laisserLaFenetre(this.rendu);
      partir(this, this.horloge, 'menu', { depuis: 'ouverture' });
    }
  }

  private dessiner(): void {
    this.rendu.dessiner(this.t, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
