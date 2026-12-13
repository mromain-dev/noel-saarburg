import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { padActive, padButton, pollPads, rumble } from '../input/gamepad';
import { RenduDeLaChambre, vueDuRegard } from '../hub/rendu';
import type { Halte } from '../jeu/progression';
import { reprendre } from '../jeu/sauvegarde';
import { type EtatDuPassage, avancer, etatDuPassage, inviteDuPassage, planDuPassage } from '../passage/passage';
import { RenduDuPassage } from '../passage/rendu';
import { existe, lancer } from './fil';
import { imagesDeLaChambre } from './imagesDeLaChambre';

/**
 * Le passage d'une halte à la suivante (src/passage/, testé) : le poste, la voix, la cloche, la disquette, le noir.
 * Reçoit `{ de, vers }` de `halteFinie` (src/scenes/fil.ts) ; à la fin, lance la halte `vers`.
 * S'ouvre seul par l'adresse terminée par « #passage » : de la route, étape 1, vers le relais.
 * Clavier : Entrée ou Espace. Manette : le bouton du bas. Tactile et souris : on touche l'écran.
 */
export class PassageScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  etat!: EtatDuPassage;
  private appui = false;
  private padAvant = true;
  private commande: 'clavier' | 'tactile' | 'manette' = 'clavier';
  private rendu!: RenduDuPassage;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private de: Halte = 'route-1';
  private vers: Halte = 'relais';
  private chambre: RenduDeLaChambre | null = null;

  constructor() {
    super('passage');
  }

  init(data: { de?: Halte; vers?: Halte }): void {
    this.de = data?.de ?? 'route-1';
    this.vers = data?.vers ?? 'relais';
    this.etat = etatDuPassage(planDuPassage(this.de, this.vers, { existe }));
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.appui = false;
    this.padAvant = true;
    this.commande = window.matchMedia?.('(pointer: coarse)').matches ? 'tactile' : 'clavier';
    audio.precharger();
    musique.arreter(0.6);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('passage')) this.textures.remove('passage');
    this.surcouche = this.textures.addCanvas('passage', canvas)!;
    this.add.image(0, 0, 'passage').setOrigin(0);
    this.rendu = new RenduDuPassage();
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (ev.repeat) return;
      if (['Enter', 'NumpadEnter', 'Space'].includes(ev.code)) {
        this.commande = 'clavier';
        this.appui = true;
      }
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.wasTouch) this.commande = 'tactile';
      this.appui = true;
    });
    this.dessiner();
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    const pad = pollPads();
    const bouton = pad.south || pad.start;
    if (bouton && !this.padAvant) {
      this.commande = 'manette';
      this.appui = true;
    }
    this.padAvant = bouton;
    const evenements = avancer(this.etat, this.appui);
    this.appui = false;
    for (const ev of evenements) {
      if (ev === 'gresille') audio.gresillement(0.07);
      else if (ev === 'voix') audio.gresillement(0.05);
      else if (ev === 'cloche') audio.son('cloche');
      else if (ev === 'insere') {
        // Le lecteur de l'Amiga : la disquette qui se cale, le moteur, la tête qui lit.
        audio.lecteurDeDisquette();
        rumble(0.2, 0.4, 120);
      }
      else if (ev === 'fini') lancer(this, this.vers);
    }
  }

  private dessiner(): void {
    const commande = this.commande === 'manette' && !padActive() ? 'clavier' : this.commande;
    // Après une épreuve : le regard sur la chambre, où ce qui vient d'être rendu reprend ses couleurs.
    const regard = (pas: number, rgba: Uint8ClampedArray | Uint8Array) => {
      this.chambre ??= new RenduDeLaChambre(imagesDeLaChambre(this));
      this.chambre.dessiner(vueDuRegard(reprendre(), this.de, existe, pas), rgba);
    };
    this.rendu.dessiner(this.etat, this.pixels.data, inviteDuPassage(commande, padButton('confirm')), regard);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
