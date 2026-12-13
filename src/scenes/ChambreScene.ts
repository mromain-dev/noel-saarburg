import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { type ActionDeLaChambre, CHOSES, type EtatDeLaChambre, avancer, choseEn, etatDeLaChambre } from '../hub/etat';
import { RenduDeLaChambre, vueDeLaChambre } from '../hub/rendu';
import { pollPads } from '../input/gamepad';
import { FIL, type Halte, halteEnCours, sauter } from '../jeu/progression';
import { garder, reprendre } from '../jeu/sauvegarde';
import { existe, partirDeLaChambre } from './fil';
import { imagesDeLaChambre } from './imagesDeLaChambre';

/** Le clavier, par place de touche : les flèches (ou Q et D, A et E) choisissent, Espace et Entrée touchent. */
const TOUCHES: Readonly<Record<string, ActionDeLaChambre>> = {
  ArrowLeft: 'gauche',
  KeyA: 'gauche',
  KeyQ: 'gauche',
  ArrowRight: 'droite',
  KeyD: 'droite',
  KeyE: 'droite',
  Space: 'agir',
  Enter: 'agir',
  NumpadEnter: 'agir',
  ...Object.fromEntries(CHOSES.flatMap((chose, k) => [[`Digit${k + 1}`, { toucher: chose }], [`Numpad${k + 1}`, { toucher: chose }]])),
};

/**
 * La chambre d'enfant (docs/hub.md), d'où partent les niveaux : une vue fixe, neuf choses à toucher, en images (assets/hub/).
 * Toute la logique et toute l'image viennent de src/hub/ (testé). Pendant le jeu, le poste fait partir ; le chat ramène
 * à l'écran titre. Le jeu fini, chaque jouet mène à sa halte.
 * On y entre par le fil, ou par l'adresse terminée par « #chambre » ; « ?halte=route-3#chambre » l'ouvre comme si l'on
 * en était à cette halte (« halte=fin » : le jeu fini) ; « ?dessins » la montre dessinée par code, sans ses images. Échap ramène à l'écran titre.
 */
export class ChambreScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  etat!: EtatDeLaChambre;
  private rendu!: RenduDeLaChambre;
  private readonly attente: ActionDeLaChambre[] = [];
  private padAvant = { gauche: true, droite: true, agir: true };
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;

  constructor() {
    super('chambre');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.attente.length = 0;
    this.padAvant = { gauche: true, droite: true, agir: true };
    // Pour les essais : la halte où l'on en est, donnée par l'adresse.
    const voulue = new URLSearchParams(window.location.search).get('halte');
    const rang = voulue ? (FIL as readonly string[]).indexOf(voulue) : -1;
    const progression = sauter(rang >= 0 ? { rang } : reprendre(), existe);
    // La halte de l'adresse devient la partie gardée : le poste repart bien de là.
    if (rang >= 0) garder(progression);
    // On arrive de la ville : la chambre sort du blanc. Sinon, on y revient : elle est là.
    const halte: Halte = halteEnCours(progression);
    this.etat = etatDeLaChambre(progression, existe, halte === 'chambre' || halte === 'ville');
    audio.precharger();
    musique.arreter(0.6);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('chambre')) this.textures.remove('chambre');
    this.surcouche = this.textures.addCanvas('chambre', canvas)!;
    this.add.image(0, 0, 'chambre').setOrigin(0);
    this.rendu = new RenduDeLaChambre(imagesDeLaChambre(this));

    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (ev.code === 'Escape') {
        this.scene.start('menu');
        return;
      }
      const action = TOUCHES[ev.code];
      if (action) this.attente.push(action);
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const chose = choseEn(Math.floor(p.x), Math.floor(p.y), this.rendu.plan(this.etat.progression).rects);
      if (chose) this.attente.push({ toucher: chose });
    });
    this.dessiner();
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    // La manette : la croix ou le stick choisit, le bouton du bas touche. Un appui, une action.
    const pad = pollPads();
    const tenu = { gauche: pad.x < -0.5, droite: pad.x > 0.5, agir: pad.south };
    for (const a of ['gauche', 'droite', 'agir'] as const) if (tenu[a] && !this.padAvant[a]) this.attente.push(a);
    this.padAvant = tenu;

    for (const ev of avancer(this.etat, this.attente.shift() ?? null)) {
      if (ev === 'cloche') audio.son('cloche');
      else if (ev === 'voix') audio.gresillement(0.07);
      else if (ev === 'curseur') audio.tic(0.05);
      else if (ev === 'regarde') audio.tic(0.04);
      else if (ev === 'parti' && this.etat.depart) partirDeLaChambre(this, this.etat.depart.halte);
      else if (ev === 'quitte') this.scene.start('menu');
    }
    // Le poste grésille tout bas, de loin en loin : il appelle.
    if (this.etat.mode === 'chambre' && this.etat.pas % 220 === 60) audio.gresillement(0.02);
  }

  private dessiner(): void {
    this.rendu.dessiner(vueDeLaChambre(this.etat), this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
