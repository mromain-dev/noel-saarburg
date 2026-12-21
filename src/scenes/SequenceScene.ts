import * as Phaser from 'phaser';
import paletteObjets from '../../assets/bouteille/objets.palette.json';
import paletteMarche from '../../assets/marche/marche.palette.json';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { lutinsDeLaBouteille } from '../bouteille/images';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, preparation } from '../core/preparation';
import { indexer } from '../gfx/cycle';
import { type Lutin, lutin } from '../gfx/lutin';
import { lireLesActions, memoireNeuve } from '../input/actions';
import { pollPads } from '../input/gamepad';
import type { Halte } from '../jeu/progression';
import { sequenceParNom } from '../sequence/catalogue';
import { type EtatDeSequence, avancer, etatDeSequence } from '../sequence/moteur';
import { type BanqueDeSequence, RenduDeSequence } from '../sequence/rendu';
import { SCENES, halteFinie, lancer } from './fil';
import { annoncerLEcran } from './preparer';

/**
 * Les palettes des images de séquences, chargées avec Vite.
 * `chat/chat.palette.json` vaut pour toutes les poses de `assets/sequences/chat/`.
 */
const PALETTES_DES_SEQUENCES = import.meta.glob<{ palette: string[] }>('../../assets/sequences/**/*.palette.json', {
  eager: true,
  import: 'default',
});

export interface DonneesDeSequence {
  nom?: string;
  halte?: Halte;
  vers?: Halte;
  suite?: string;
  capture?: Uint8ClampedArray;
  musiqueContinue?: boolean;
}

/** Les images et les poses du chat des séquences, indexées une fois (elles servent à toutes les séquences). */
let banqueDuJeu: ImagesDesSequences | null = null;

interface ImagesDesSequences {
  images: Record<string, ReturnType<typeof indexer>>;
  lutins: Record<string, Lutin>;
}

/**
 * Écran mince qui joue une séquence narrative (src/sequence/, testé).
 * Lit les commandes via `src/input/actions.ts` (clavier, manette, doigt),
 * avance par pas fixes (1/50 s), joue la musique et les bruitages, puis rend la main.
 * S'ouvre seul par `#sequence` ou `?nom=arrivee#sequence`.
 */
export class SequenceScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  etat!: EtatDeSequence;
  private rendu!: RenduDeSequence;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private memoire = memoireNeuve();
  private readonly touches = new Set<string>();
  private toucheEnAttente = false;
  private padStartAvant = true;
  private padEstAvant = true;
  private halte?: Halte;
  private vers?: Halte;
  private suite?: string;
  private capture?: Uint8ClampedArray;
  private musiqueContinue = false;
  private nomDemande = '';

  constructor() {
    super('sequence');
  }

  init(data?: DonneesDeSequence): void {
    const params = new URLSearchParams(window.location.search);
    this.nomDemande = data?.nom ?? params.get('nom') ?? '';
    this.halte = data?.halte;
    this.vers = data?.vers;
    this.suite = data?.suite;
    this.capture = data?.capture;
    this.musiqueContinue = data?.musiqueContinue ?? false;
  }

  create(): void {
    const sequence = sequenceParNom(this.nomDemande);
    this.etat = etatDeSequence(sequence);
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.memoire = memoireNeuve();
    this.touches.clear();
    this.toucheEnAttente = false;
    this.padStartAvant = true;
    this.padEstAvant = true;

    audio.precharger();
    if (sequence.musique) {
      const m = sequence.musique;
      musique.jouer(m.fichier, m.fondu ?? 1.5, true, m.ordre ?? 0, m.temps ?? 0);
      if (m.volume !== undefined) {
        const totalSecondes = sequence.plans.reduce((s, p) => s + (Number.isFinite(p.duree) ? p.duree * PAS : 60), 0);
        musique.attenuer(m.volume, totalSecondes);
      }
    } else if (this.musiqueContinue || sequence.musiqueContinue) {
      musique.arreter(10);
    } else {
      musique.arreter(0.8);
    }

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('sequence')) this.textures.remove('sequence');
    this.surcouche = this.textures.addCanvas('sequence', canvas)!;
    this.add.image(0, 0, 'sequence').setOrigin(0);

    // Les images : lues d'avance pendant le passage, ou maintenant (src/core/preparation.ts).
    banqueDuJeu = preparation.recolter('sequence', () => this.preparer());
    const banque = this.construireBanque(banqueDuJeu, sequence.plans.some((p) => p.secondeLettre));
    this.rendu = new RenduDeSequence(banque);
    // Et l'écran qui suit la séquence se prépare à son tour.
    if (this.vers) annoncerLEcran(this, SCENES[this.vers]);
    else if (this.suite) annoncerLEcran(this, this.suite);

    const bas = (ev: KeyboardEvent) => {
      if (ev.repeat) return;
      this.touches.add(ev.code);
      if (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'NumpadEnter') {
        audio.debloquer();
        ev.preventDefault();
      }
    };
    const haut = (ev: KeyboardEvent) => this.touches.delete(ev.code);
    const perdu = () => this.touches.clear();
    const toucher = () => {
      audio.debloquer();
      this.toucheEnAttente = true;
    };
    window.addEventListener('keydown', bas);
    window.addEventListener('keyup', haut);
    window.addEventListener('blur', perdu);
    this.input.on('pointerdown', toucher);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', bas);
      window.removeEventListener('keyup', haut);
      window.removeEventListener('blur', perdu);
      this.input.off('pointerdown', toucher);
    });

    this.dessiner();
  }

  /** Pour les captures automatiques (`?test`). */
  allerA(rang: number, pas = 0): void {
    const maxRang = Math.max(0, this.etat.sequence.plans.length - 1);
    this.etat.rang = Math.max(0, Math.min(maxRang, rang));
    this.etat.pas = Math.max(0, pas);
    this.etat.commence = true;
    this.etat.fini = false;
    this.dessiner();
  }

  private lireTexture(cle: string): { data: Uint8ClampedArray; largeur: number; hauteur: number } | null {
    if (!this.textures.exists(cle)) return null;
    const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = source.width;
    tampon.height = source.height;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    const img = tctx.getImageData(0, 0, source.width, source.height);
    return { data: img.data, largeur: img.width, hauteur: img.height };
  }

  /**
   * Les images des séquences, par morceaux, lues et indexées une seule fois pour tout le jeu : elles ne changent pas,
   * et les relire à chaque séquence gelait l'image à son entrée.
   */
  *preparer(): Travail<ImagesDesSequences> {
    if (banqueDuJeu) return banqueDuJeu;
    const images: Record<string, ReturnType<typeof indexer>> = {};
    const lutins: Record<string, Lutin> = {};
    const paletteChat = PALETTES_DES_SEQUENCES['../../assets/sequences/chat/chat.palette.json']?.palette;
    for (const cle of this.textures.getTextureKeys()) {
      if (!cle.startsWith('sequence-')) continue;
      const nom = cle.slice('sequence-'.length);
      const tex = this.lireTexture(cle);
      if (!tex) continue;
      if (nom.startsWith('chat/')) {
        if (!paletteChat) continue;
        const img = indexer(tex.data, tex.largeur, tex.hauteur, paletteChat, false);
        lutins[nom] = lutin(img, {
          pieds: [Math.round(tex.largeur / 2), tex.hauteur],
          centre: [Math.round(tex.largeur / 2), Math.round(tex.hauteur / 2)],
          coeur: [Math.round(tex.largeur / 2), Math.round(tex.hauteur * 0.56)],
        });
      } else {
        const pal = PALETTES_DES_SEQUENCES[`../../assets/sequences/${nom}.palette.json`]?.palette;
        if (!pal) continue;
        images[nom] = indexer(tex.data, tex.largeur, tex.hauteur, pal, false);
      }
      yield;
    }
    return { images, lutins };
  }

  private construireBanque({ images, lutins }: ImagesDesSequences, avecLettre: boolean): BanqueDeSequence {
    let mainsLettre: BanqueDeSequence['mainsLettre'] = null;
    if (avecLettre && this.textures.exists('bouteille-main-lettre') && this.textures.exists('bouteille-main-lettre-droite')) {
      const l = lutinsDeLaBouteille(
        (n) => {
          const tex = this.lireTexture(`bouteille-${n}`);
          if (!tex) throw new Error(`Texture manquante : bouteille-${n}`);
          return { rgba: tex.data, largeur: tex.largeur, hauteur: tex.hauteur };
        },
        paletteObjets.palette,
        paletteMarche.palette,
      );
      mainsLettre = { gauche: l['main-lettre'], droite: l['main-lettre-droite'] };
    }

    return {
      images,
      lutins,
      capture: this.capture ? { rgba: this.capture, largeur: W, hauteur: H } : undefined,
      mainsLettre,
    };
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    const pad = pollPads();
    const toucher = this.toucheEnAttente ? 'agir' : null;
    this.toucheEnAttente = false;
    const actions = lireLesActions(this.memoire, this.touches, pad, toucher);
    const startFront = pad.start && !this.padStartAvant;
    const estFront = pad.east && !this.padEstAvant;
    this.padStartAvant = pad.start;
    this.padEstAvant = pad.east;

    const appui = actions.includes('agir') || startFront || estFront;
    const evenements = avancer(this.etat, appui);
    for (let i = 0; i < evenements.length; i++) {
      const ev = evenements[i];
      if (ev.type === 'son') {
        if (ev.son === 'cloche') {
          if (ev.frequence !== undefined) audio.cloche(ev.frequence, ev.volume ?? 0.25);
          else audio.son('cloche');
        } else if (ev.son === 'gresille') {
          audio.gresillement(0.06);
        } else if (ev.son === 'papier') {
          audio.papier();
        } else if (ev.son === 'crayon') {
          audio.crayon();
        } else if (ev.son === 'etoile') {
          audio.cloche(ev.frequence ?? 1318, ev.volume ?? 0.16);
        }
      } else if (ev.type === 'fini') {
        this.horloge.arreter();
        if (this.etat.sequence.musique) musique.arreter(0.8);
        if (this.halte) halteFinie(this, this.halte);
        else if (this.vers) lancer(this, this.vers);
        else if (this.suite) this.scene.start(this.suite);
        else this.scene.start('menu');
        return;
      }
    }
  }

  private dessiner(): void {
    this.rendu.dessiner(this.etat, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
