import * as Phaser from 'phaser';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { ouvrirLeBancDesEtangs } from '../etangs/banc';
import { type Doigt, lireLaGlisse, memoireDeGlisse } from '../etangs/commandes';
import { type EtatDesEtangs, GRAINE_DES_ETANGS, avancer, etatDeDepart, vitesse } from '../etangs/etat';
import { type CommandeDeGlisse, reglagesDuJeu } from '../etangs/glisse';
import { RenduDesEtangs } from '../etangs/rendu';
import { pollPads, rumble } from '../input/gamepad';
import { halteFinie } from './fil';
import { DISPOSITIONS } from '../input/manetteAEcran';
import { montrerLaManetteAEcran } from '../input/manetteAEcranPage';

/**
 * Les étangs gelés (docs/etangs.md), dessinés par code : trois étangs à la suite, des étoiles tombées sur la glace,
 * puis la vue d'ensemble, le dessin que les patins ont tracé. Après elle, le fil reprend la main (`halteFinie`).
 * On y joue l'enfant. On ne peut pas perdre. La sensation se règle à la main : « ?banc#etangs » ouvre le banc.
 * Toute la logique et toute l'image viennent de src/etangs/ (testé) ; cet écran lit les commandes et avance par pas fixes.
 * On y entre par l'adresse terminée par « #etangs » ; « ?graine=42 » donne un autre étang. Échap ramène à l'écran titre.
 */
export class EtangsScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  etat!: EtatDesEtangs;
  private rendu!: RenduDesEtangs;
  private memoire = memoireDeGlisse();
  private readonly commande: CommandeDeGlisse = { x: 0, y: 0, pirouette: false };
  private readonly touches = new Set<string>();
  private readonly doigtsPoses: Doigt[] = [];
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private mots!: Uint32Array;
  /** Le temps moyen de calcul d'une image, en millisecondes. */
  tempsDeLImage = 0;
  /** Le plus long, depuis le début. */
  tempsLePlusLong = 0;
  /** La halte est rendue au fil : une seule fois. */
  private finie = false;

  constructor() {
    super('etangs');
  }

  create(): void {
    // Au doigt, sans clavier ni manette : la croix et les boutons dans les bandes noires.
    montrerLaManetteAEcran(this, DISPOSITIONS.etangs);
    const params = new URLSearchParams(window.location.search);
    const graine = Number(params.get('graine')) || GRAINE_DES_ETANGS;
    const reglages = reglagesDuJeu();
    this.horloge = new PasFixe(PAS);
    this.memoire = memoireDeGlisse();
    this.touches.clear();
    this.finie = false;
    this.etat = etatDeDepart(graine, reglages);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    this.mots = new Uint32Array(this.pixels.data.buffer);
    if (this.textures.exists('etangs')) this.textures.remove('etangs');
    this.surcouche = this.textures.addCanvas('etangs', canvas)!;
    this.add.image(0, 0, 'etangs').setOrigin(0);
    this.rendu = new RenduDesEtangs(this.etat);

    if (params.has('banc')) {
      const fermer = ouvrirLeBancDesEtangs(
        reglages,
        () => this.tempsDeLImage,
        () => vitesse(this.etat),
        () => this.recommencer(),
      );
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, fermer);
    }

    // Le clavier se lit par place de touche (AZERTY et QWERTY jouent pareil).
    const bas = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'Escape') {
        this.scene.start('menu');
        return;
      }
      this.touches.add(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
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
    this.dessiner();
  }

  /** L'enfant revient au départ ; les traits restent sur la glace. */
  private recommencer(): void {
    const g = this.etat.etangs[this.etat.rang];
    Object.assign(this.etat.enfant, { x: g.departX, y: g.departY, vx: 0, vy: 0, cap: -Math.PI / 2, pirouette: 0, dansLaNeige: false, penche: 0 });
  }

  /** Les doigts posés (ou la souris enfoncée), en pixels du jeu. Le tableau est gardé d'un pas à l'autre. */
  private doigts(): Doigt[] {
    this.doigtsPoses.length = 0;
    for (const p of this.input.manager.pointers) if (p?.isDown) this.doigtsPoses.push({ x: p.x, y: p.y });
    return this.doigtsPoses;
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    const c = lireLaGlisse(this.memoire, this.touches, pollPads(), this.doigts(), this.etat.enfant, this.commande);
    for (const ev of avancer(this.etat, c)) {
      // La congère : un petit « pouf » doux dans la manette, jamais un choc.
      if (ev === 'pouf') rumble(0.05, 0.25, 120);
      else if (ev === 'pirouette') rumble(0, 0.15, 80);
      else if (ev === 'etoile') rumble(0, 0.2, 60);
    }
    // La vue d'ensemble est passée : la halte est finie, le passage mène à la suite.
    if (this.etat.mode === 'fini' && !this.finie) {
      this.finie = true;
      halteFinie(this, 'etangs');
    }
  }

  private dessiner(): void {
    const t0 = performance.now();
    this.rendu.dessiner(this.mots, this.horloge.fraction);
    const t = performance.now() - t0;
    this.tempsDeLImage = this.tempsDeLImage * 0.95 + t * 0.05;
    if (t > this.tempsLePlusLong && this.etat.pas > 10) this.tempsLePlusLong = t;
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
