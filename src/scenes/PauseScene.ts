import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { pollPads } from '../input/gamepad';
import { type EtatDeLaPause, type GesteDeLaPause, avancerLaPause, choixSous, pauseFinie, pauseNeuve } from '../pause/pause';
import { RenduDeLaPause } from '../pause/rendu';

/** Ce qu'une épreuve donne à la pause : la clé de son écran, mis en pause derrière. */
export interface DonneesDeLaPause {
  reprendre: string;
}

/** Les touches qui ferment la pause, comme elles l'ont ouverte. */
export const TOUCHES_DE_LA_PAUSE: readonly string[] = ['Escape', 'KeyP'];

/**
 * La pause (src/pause/, testée) : par-dessus l'épreuve figée, un voile de nuit, la neige qui tombe, et deux choix.
 * CONTINUER rend la main au jeu, là où on l'avait laissé ; ÉCRAN TITRE éteint l'image et ramène à l'écran titre.
 * Le son est figé pendant la pause (`audio.mettreEnPause`) : la musique reprend au même endroit.
 * Clavier : les flèches, Entrée, Échap ou P pour refermer ; manette : la croix, A, Start ou B ; doigt et souris : sur un choix.
 */
export class PauseScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  etat: EtatDeLaPause = pauseNeuve();
  private donnees: DonneesDeLaPause = { reprendre: '' };
  private readonly rendu = new RenduDeLaPause();
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  /** Le geste du joueur, gardé jusqu'au pas suivant. */
  private geste: GesteDeLaPause | null = null;
  /** Les touches tenues : on ne rend la main au jeu que les mains libres. */
  private readonly touches = new Set<string>();
  private padAvant = { haut: true, bas: true, valider: true, retour: true };

  constructor() {
    super('pause');
  }

  init(data: DonneesDeLaPause): void {
    this.donnees = data;
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.etat = pauseNeuve();
    this.geste = null;
    this.touches.clear();
    // Ce qui est tenu en arrivant (le bouton qui a ouvert la pause) ne compte qu'une fois relâché.
    this.padAvant = { haut: true, bas: true, valider: true, retour: true };

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('pause')) this.textures.remove('pause');
    this.surcouche = this.textures.addCanvas('pause', canvas)!;
    this.add.image(0, 0, 'pause').setOrigin(0);

    const bas = (e: KeyboardEvent) => {
      this.touches.add(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(e.code)) this.geste = 'precedent';
      else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(e.code)) this.geste = 'suivant';
      else if (['Enter', 'NumpadEnter', 'Space'].includes(e.code)) this.geste = 'valider';
      else if (TOUCHES_DE_LA_PAUSE.includes(e.code) || e.code === 'Backspace') this.geste = 'retour';
    };
    const haut = (e: KeyboardEvent) => this.touches.delete(e.code);
    const perdu = () => this.touches.clear();
    window.addEventListener('keydown', bas);
    window.addEventListener('keyup', haut);
    window.addEventListener('blur', perdu);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', bas);
      window.removeEventListener('keyup', haut);
      window.removeEventListener('blur', perdu);
    });
    // La souris montre un choix ; un doigt ou un clic le prend.
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.wasTouch) return;
      const i = choixSous(p.x, p.y);
      if (i >= 0) this.geste = { montre: i };
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const i = choixSous(p.x, p.y);
      if (i >= 0) this.geste = { prend: i };
    });
    this.dessiner();
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    const pad = pollPads();
    const maintenant = {
      haut: pad.up || pad.y < -0.5,
      bas: pad.down || pad.y > 0.5,
      valider: pad.south,
      retour: pad.start || pad.east,
    };
    const avant = this.padAvant;
    this.padAvant = maintenant;
    if (maintenant.haut && !avant.haut) this.geste = 'precedent';
    else if (maintenant.bas && !avant.bas) this.geste = 'suivant';
    else if (maintenant.valider && !avant.valider) this.geste = 'valider';
    else if (maintenant.retour && !avant.retour) this.geste = 'retour';

    const doigt = this.input.manager.pointers.some((p) => p?.isDown);
    const lache = this.touches.size === 0 && !doigt && !maintenant.haut && !maintenant.bas && !maintenant.valider && !maintenant.retour;
    const geste = this.geste;
    this.geste = null;
    const ev = avancerLaPause(this.etat, geste, lache);
    if (ev === 'pris' && this.etat.sortie === 'titre') {
      // Vers l'écran titre : le son repart pour s'éteindre avec l'image.
      audio.mettreEnPause(false);
      audio.arreterLesBoucles(0.6);
      musique.arreter(0.7);
    }
    if (pauseFinie(this.etat)) this.finir();
  }

  private finir(): void {
    // Une seule fois : les pas qui restent dans cette image ne relancent pas la suite.
    this.horloge.arreter();
    const { reprendre } = this.donnees;
    if (this.etat.sortie === 'continuer') {
      audio.mettreEnPause(false);
      this.scene.resume(reprendre, { apresLaPause: true });
      this.scene.stop();
    } else {
      this.scene.stop(reprendre);
      this.scene.start('menu');
    }
  }

  private dessiner(): void {
    this.rendu.dessiner(this.etat, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
