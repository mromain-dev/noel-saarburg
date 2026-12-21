import * as Phaser from 'phaser';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { padActive, pollPads } from '../input/gamepad';
import { joueAuDoigt } from '../input/manetteAEcranPage';
import { FIL, type Halte } from '../jeu/progression';
import { type EtatDeLaNotice, type Notice, type Page, avancerLaNotice, faconDe, miseEnPage, noticeDe, noticeFinie, noticeNeuve } from '../notice/notice';
import { type ImageDeNotice, RenduDeLaNotice } from '../notice/rendu';
import type { Facon } from '../notice/textes';
import { SCENES, lancerLEpreuve } from './fil';
import { annoncerLEcran } from './preparer';

/** Ce que le fil donne à la notice : la halte qui va se jouer. `facon` : pour voir une notice seule (« ?facon=manette »). */
export interface DonneesDeLaNotice {
  halte: Halte;
  facon?: Facon;
}

/** Les touches qui lancent l'épreuve. */
const TOUCHES_DE_L_APPUI: readonly string[] = ['Enter', 'NumpadEnter', 'Space'];

/**
 * La notice (src/notice/, testée ; docs/notice.md) : avant chaque épreuve du fil, un écran qui dit où en est l'histoire,
 * le but, et les touches de ce que le joueur tient. Un appui (Entrée, Espace, un bouton de la manette, un doigt)
 * lance l'épreuve, par `lancerLEpreuve` (src/scenes/fil.ts). Elle ne touche pas à la musique : ce qui joue continue.
 * Seule : adresse terminée par « ?de=plaine#notice » (« &facon=manette » ou « doigt » pour voir ces touches-là).
 */
export class NoticeScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  etat: EtatDeLaNotice = noticeNeuve();
  halte: Halte = 'ville';
  facon: Facon = 'clavier';
  private notice: Notice | null = null;
  private page!: Page;
  private readonly rendu = new RenduDeLaNotice();
  private readonly images = new Map<string, ImageDeNotice>();
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  /** Un appui du joueur, gardé jusqu'au pas suivant. */
  private appui = false;
  private padAvant = true;

  constructor() {
    super('notice');
  }

  init(data: DonneesDeLaNotice): void {
    this.halte = data?.halte ?? 'ville';
    this.facon = data?.facon ?? faconDe(joueAuDoigt(), padActive());
  }

  create(): void {
    const notice = noticeDe(this.halte);
    this.notice = notice;
    if (!notice) {
      // Une halte sans notice : l'épreuve tout de suite.
      lancerLEpreuve(this, this.halte);
      return;
    }
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.etat = noticeNeuve();
    this.appui = false;
    // Un bouton encore tenu en arrivant ne compte qu'une fois relâché.
    this.padAvant = true;
    this.page = miseEnPage(notice, this.facon);
    this.images.clear();
    for (const v of this.page.vignettes) {
      const image = this.imageDe(v.cle);
      if (image) this.images.set(v.cle, image);
    }

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('notice')) this.textures.remove('notice');
    this.surcouche = this.textures.addCanvas('notice', canvas)!;
    this.add.image(0, 0, 'notice').setOrigin(0);

    const bas = (e: KeyboardEvent) => {
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      this.tenir('clavier');
      if (TOUCHES_DE_L_APPUI.includes(e.code)) this.appui = true;
    };
    // Le doigt (ou la souris) compte partout sur la page : sur un téléphone tenu droit, l'image n'en couvre qu'une part.
    const pointe = (e: PointerEvent) => {
      if (e.pointerType === 'touch') this.tenir('doigt');
      this.appui = true;
    };
    window.addEventListener('keydown', bas);
    window.addEventListener('pointerdown', pointe);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', bas);
      window.removeEventListener('pointerdown', pointe);
    });
    // Pendant que le joueur lit, l'épreuve se prépare : elle s'ouvre sans attendre.
    annoncerLEcran(this, SCENES[this.halte]);
    this.dessiner();
  }

  update(_time: number, delta: number): void {
    if (!this.notice) return;
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  /** Le joueur change de main : les touches montrées suivent. */
  private tenir(facon: Facon): void {
    if (facon === this.facon || !this.notice) return;
    this.facon = facon;
    this.page = miseEnPage(this.notice, facon);
  }

  private pas(): void {
    const pad = pollPads();
    const bouton = pad.south || pad.start;
    if (bouton || pad.east || pad.west || pad.north || pad.up || pad.down || pad.left || pad.right || pad.x !== 0 || pad.y !== 0) this.tenir('manette');
    if (bouton && !this.padAvant) this.appui = true;
    this.padAvant = bouton;
    const appui = this.appui;
    this.appui = false;
    avancerLaNotice(this.etat, appui);
    if (noticeFinie(this.etat)) {
      // Une seule fois : les pas qui restent dans cette image ne relancent pas l'épreuve.
      this.horloge.arreter();
      lancerLEpreuve(this, this.halte);
    }
  }

  /** Les pixels d'une image du jeu, chargée par BootScene. */
  private imageDe(cle: string): ImageDeNotice | null {
    if (!this.textures.exists(cle)) return null;
    const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
    const toile = document.createElement('canvas');
    toile.width = source.width;
    toile.height = source.height;
    const tctx = toile.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    return { l: source.width, h: source.height, rgba: tctx.getImageData(0, 0, source.width, source.height).data };
  }

  private dessiner(): void {
    this.rendu.dessiner(this.etat, this.page, this.images, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}

/** Ce que l'adresse demande, pour voir une notice seule : « ?de=plaine#notice », « ?de=route-3&facon=doigt#notice ». */
export function noticeDeLAdresse(recherche: string): DonneesDeLaNotice {
  const params = new URLSearchParams(recherche);
  const de = params.get('de') ?? 'ville';
  const halte = (FIL as readonly string[]).includes(de) ? (de as Halte) : de === 'route' ? 'route-1' : de === 'vol' ? 'evasion' : 'ville';
  const facon = params.get('facon');
  return { halte, facon: facon === 'clavier' || facon === 'manette' || facon === 'doigt' ? facon : undefined };
}
