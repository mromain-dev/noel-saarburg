import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import type { DisquetteEn3D } from '../gpu/passage/disquette';
import { disquetteVisible, lumiereSurLaNeige } from '../gpu/passage/lumiere';
import { effetDuPassage } from '../gpu/passage/ouvrir';
import { padActive, padButton, pollPads, rumble } from '../input/gamepad';
import { FIL, type Halte } from '../jeu/progression';
import { type EtatDuPassage, avancer, etatDuPassage, inviteDuPassage, placeDeLaMain, planDuPassage } from '../passage/passage';
import { aUnRegard, imageDeLaChambre, planDuRegard } from '../passage/regard';
import { POINTE_DU_CRAYON, RenduDuPassage } from '../passage/rendu';
import { SEQUENCE_DE_RETOUR } from '../sequence/sequences/retours';
import { Devant3D } from './devant3d';
import { SCENES, existe, lancer } from './fil';
import { annoncerLEcran } from './preparer';

/**
 * Le passage d'une halte à la suivante (src/passage/, testé) : le poste, la voix, la cloche, la disquette, le noir.
 * Reçoit `{ de, vers }` de `halteFinie` (src/scenes/fil.ts) ; à la fin, lance la halte `vers`.
 * S'ouvre seul par l'adresse terminée par « #passage » : de la route, étape 1, vers le relais.
 * Clavier : Entrée ou Espace. Manette : le bouton du bas. Tactile et souris : on touche l'écran.
 */
export class PassageScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  etat!: EtatDuPassage;
  private appui = false;
  private padAvant = true;
  private commande: 'clavier' | 'tactile' | 'manette' = 'clavier';
  private rendu!: RenduDuPassage;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private vers: Halte = 'relais';
  private capture?: Uint8ClampedArray;
  /** La disquette dessinée par la puce graphique (src/gpu/passage/), devant l'image peinte. */
  private devant!: Devant3D<DisquetteEn3D>;
  /** La puce dessine-t-elle ce rituel ? Décidé quand la disquette apparaît, et plus après : elle ne change pas sous les yeux. */
  private enRelief: boolean | null = null;
  /** La main de l'enfant, devant la disquette de la puce : une image par crayon, qui se déplace. */
  private main!: Phaser.GameObjects.Image;
  private crayon = '';

  constructor() {
    super('passage');
  }

  private de: Halte = 'route-1';

  init(data: { de?: Halte; vers?: Halte; capture?: Uint8ClampedArray }): void {
    // Seul (adresse terminée par #passage) : de la route vers le relais ; `?de=etangs#passage` part d'une autre halte, vers la suivante du fil.
    const voulue = new URLSearchParams(location.search).get('de') as Halte | null;
    const de = data?.de ?? (voulue && FIL.includes(voulue) && voulue !== 'fin' ? voulue : 'route-1');
    this.de = de;
    this.vers = data?.vers ?? (data?.de ? 'relais' : FIL[FIL.indexOf(de) + 1]);
    this.capture = data?.capture;
    // Pour Noël, la chambre se voit en image fixe (assets/chambre/) : le regard a lieu dès que ses images sont là.
    const chambreEnImage = this.textures.exists('chambre-choses');
    this.etat = etatDuPassage(planDuPassage(this.de, this.vers, { existe, chambreEnImage }));
  }

  /** L'image de la chambre à l'heure du regard, lue dans les images chargées par BootScene ; null si elle manque. */
  private chambreAuRegard(heure: number) {
    const lire = (cle: string) => {
      if (!this.textures.exists(cle)) return null;
      const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
      const tampon = document.createElement('canvas');
      tampon.width = source.width;
      tampon.height = source.height;
      const c = tampon.getContext('2d', { willReadFrequently: true })!;
      c.drawImage(source, 0, 0);
      return c.getImageData(0, 0, source.width, source.height);
    };
    const couleurs = lire(`chambre-regard-${heure}`);
    const carte = lire('chambre-choses');
    if (!couleurs || !carte || couleurs.width !== carte.width || couleurs.height !== carte.height) return null;
    return imageDeLaChambre(couleurs.width, couleurs.height, couleurs.data, carte.data);
  }

  create(): void {
    const retour = SEQUENCE_DE_RETOUR[this.de];
    if (retour && !new URLSearchParams(location.search).has('regard')) {
      this.scene.start('sequence', { nom: retour, vers: this.vers, capture: this.capture, musiqueContinue: true });
      return;
    }
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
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
    // Les premiers temps du passage laissent le temps d'ouvrir l'effet ; sans disquette, il ne sert pas.
    this.devant = new Devant3D(this, 'passage', this.etat.plan.disquette === null ? Promise.resolve(null) : effetDuPassage());
    this.enRelief = null;
    this.crayon = '';
    if (this.textures.exists('passage-main')) this.textures.remove('passage-main');
    this.main = this.add.image(0, 0, this.textures.createCanvas('passage-main', W, H)!).setOrigin(0).setVisible(false);
    if (this.etat.plan.temps.some((t) => t.nom === 'regard') && aUnRegard(this.de, this.vers)) {
      const plan = planDuRegard(this.de, existe);
      const image = this.chambreAuRegard(plan.heure);
      if (image) this.rendu.regard = { image, plan };
    }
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
    // La halte qui suit se prépare déjà ; sa notice, s'il y en a une, continue le même travail (src/core/preparation.ts).
    annoncerLEcran(this, SCENES[this.vers]);
    this.dessiner();
  }

  update(_time: number, delta: number): void {
    if (this.devant?.surveiller(delta)) this.cadence.forcer();
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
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
      else if (ev === 'fini') {
        // Une seule fois : les pas qui restent dans cette image ne relancent pas la halte.
        this.horloge.arreter();
        lancer(this, this.vers);
        return;
      }
    }
  }

  private dessiner(): void {
    const commande = this.commande === 'manette' && !padActive() ? 'clavier' : this.commande;
    const effet = this.disquetteEnRelief();
    this.rendu.dessiner(this.etat, this.pixels.data, inviteDuPassage(commande, padButton('confirm')), effet && lumiereSurLaNeige(this.etat));
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
    if (!effet) this.devant.cacher();
    else if (!this.devant.poser(effet, () => effet.dessiner(this.etat))) return this.dessiner();
    this.placerLaMain(effet !== null);
  }

  /** L'effet, si c'est lui qui dessine la disquette ; `null` : l'image peinte. */
  private disquetteEnRelief(): DisquetteEn3D | null {
    if (!disquetteVisible(this.etat)) return null;
    this.enRelief ??= this.devant.effet !== null;
    return this.enRelief ? this.devant.effet : null;
  }

  /** La main par-dessus la disquette de la puce ; l'image peinte, elle, a déjà la sienne. */
  private placerLaMain(enRelief: boolean): void {
    const main = enRelief ? placeDeLaMain(this.etat) : null;
    this.main.setVisible(main !== null);
    if (!main) return;
    if (main.couleur !== this.crayon) {
      this.crayon = main.couleur;
      const toile = this.main.texture as Phaser.Textures.CanvasTexture;
      const pixels = toile.context.createImageData(W, H);
      this.rendu.dessinerLaMain(pixels.data, main.couleur);
      toile.context.putImageData(pixels, 0, 0);
      toile.refresh();
    }
    this.main.setPosition(main.x - POINTE_DU_CRAYON.x, main.y - POINTE_DU_CRAYON.y);
  }
}
