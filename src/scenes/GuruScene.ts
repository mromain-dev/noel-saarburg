import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type EtatDuGuru, type FondDuGuru, avancerLeGuru, continuer, etatDuGuru, fini } from '../guru/guru';
import { RenduDuGuru } from '../guru/rendu';
import { FONDUS, MORCEAU_DU_GURU } from '../guru/sons';
import { pollPads } from '../input/gamepad';

/** Ce qu'un écran demande à l'écran « Guru Meditation ». */
export interface DonneesDuGuru {
  /** Le nombre de défaites, écrit dans le numéro du message (1 par défaut). */
  defaites?: number;
  /** L'écran mis en pause derrière, qui reprend quand on repart (la ville). */
  reprendre?: string;
  /** Sinon, l'écran qui suit (l'écran titre par défaut, quand on arrive par l'adresse « #guru »). */
  suite?: string;
  /** Ce qui est arrivé, une ligne sous l'autre (par défaut, celui de la ville : src/guru/guru.ts, `RECIT`). */
  recit?: readonly string[];
  /** Le haut des lettres du récit, quand une image de fond demande de le placer ailleurs. */
  hautDuRecit?: number;
  /** Le nom d'une image chargée, `W` de large, à montrer sous le cadre à la place de la nuit (la plaine : l'enfant réveillé). */
  fond?: string;
  /** Sans la neige qui tombe et tient sur les lettres (`false`) : la plaine, pour que son image et ses lignes se lisent. */
  neige?: boolean;
  /**
   * Ce qui fait vivre cette image : reçoit ses pixels, sa largeur, sa hauteur, et de quoi lire d'autres images chargées (des poses) ;
   * rend la fonction appelée à chaque image (`FondDuGuru.vivre`).
   */
  vie?: (pixels: Uint8ClampedArray, largeur: number, hauteur: number, lire: (cle: string) => Uint8ClampedArray | null) => FondDuGuru['vivre'];
}

/**
 * La défaite (docs/defaite.md) : l'écran « Guru Meditation », comme le plantage de l'Amiga.
 * La neige tombe sur le message et l'étoile filante passe derrière ; le piano joue « Méditation ». N'importe quelle touche, n'importe quel bouton de la manette, un doigt
 * ou un clic font repartir (après une seconde de garde).
 * Toute l'image vient de src/guru/ (testé) ; cet écran lit les commandes et joue les sons.
 */
export class GuruScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  etat: EtatDuGuru = etatDuGuru();
  private donnees: DonneesDuGuru = {};
  private rendu = new RenduDuGuru();
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  /** La musique est partie. Sans geste du joueur, le navigateur bloque le son : le premier appui la lance. */
  private sonParti = false;
  private appui = false;
  private padAvant = true;
  private enleverLesEcouteurs: (() => void) | null = null;

  constructor() {
    super('guru');
  }

  init(data: DonneesDuGuru): void {
    this.donnees = data ?? {};
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.etat = etatDuGuru(this.donnees.defaites ?? 1, undefined, this.donnees.recit, this.donnees.hautDuRecit);
    this.rendu.fond = this.lireLeFond(this.donnees.fond);
    this.rendu.neige = this.donnees.neige ?? true;
    this.sonParti = false;
    this.appui = false;
    // Un bouton encore enfoncé en arrivant ne compte pas : il faut le relâcher.
    this.padAvant = true;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('guru')) this.textures.remove('guru');
    this.surcouche = this.textures.addCanvas('guru', canvas)!;
    this.add.image(0, 0, 'guru').setOrigin(0);

    // Toutes les touches comptent, sauf celles qui servent seules au navigateur (majuscule, Ctrl…).
    const touche = (e: KeyboardEvent) => {
      if (e.repeat || ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
      this.appui = true;
    };
    window.addEventListener('keydown', touche);
    this.enleverLesEcouteurs = () => window.removeEventListener('keydown', touche);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.enleverLesEcouteurs?.());
    this.input.on('pointerdown', () => {
      this.appui = true;
    });

    this.lancerLeSon();
    this.dessiner();
  }

  /** Les pixels de l'image de fond ; rien si elle manque ou dépasse la largeur de l'écran. */
  private lireLeFond(cle: string | undefined): FondDuGuru | null {
    const tailles = new Map<string, { largeur: number; hauteur: number }>();
    const lire = (nom: string): Uint8ClampedArray | null => {
      if (!this.textures.exists(nom)) return null;
      const source = this.textures.get(nom).getSourceImage() as HTMLImageElement;
      if (source.width > W) return null;
      const tampon = document.createElement('canvas');
      tampon.width = source.width;
      tampon.height = source.height;
      const ctx = tampon.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(source, 0, 0);
      tailles.set(nom, { largeur: source.width, hauteur: source.height });
      return ctx.getImageData(0, 0, source.width, source.height).data;
    };
    const pixels = cle ? lire(cle) : null;
    if (!cle || !pixels) return null;
    const { largeur, hauteur } = tailles.get(cle)!;
    return { pixels, largeur, hauteur, vivre: this.donnees.vie?.(pixels, largeur, hauteur, lire) };
  }

  /** La musique au piano. Sans effet tant que le son est bloqué. */
  private lancerLeSon(): void {
    if (this.sonParti || !audio.sortie) return;
    this.sonParti = true;
    musique.jouer(MORCEAU_DU_GURU, FONDUS.musique, true);
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    avancerLeGuru(this.etat);
    const pad = pollPads();
    const bouton = pad.south || pad.east || pad.west || pad.north || pad.start || pad.select || pad.l1 || pad.r1;
    if (bouton && !this.padAvant) this.appui = true;
    this.padAvant = bouton;

    if (this.appui) {
      this.appui = false;
      // Le premier geste débloque le son (main.ts) : s'il n'était pas encore parti, cet appui le lance seulement.
      if (!this.sonParti && audio.sortie) this.lancerLeSon();
      else if (continuer(this.etat)) this.repartir();
    }
    if (fini(this.etat)) this.suite();
  }

  /** On repart : la musique s'éteint pendant que l'image s'éteint. */
  private repartir(): void {
    audio.doigt(0.08);
    musique.arreter(FONDUS.sortie);
  }

  private suite(): void {
    // Une seule fois : les pas qui restent dans cette image ne relancent pas la suite.
    this.horloge.arreter();
    const { reprendre, suite } = this.donnees;
    if (reprendre) {
      this.scene.resume(reprendre, { apresLaDefaite: true });
      this.scene.stop();
    } else this.scene.start(suite ?? 'menu');
  }

  private dessiner(): void {
    this.rendu.dessiner(this.etat, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
