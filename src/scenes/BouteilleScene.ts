import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, preparation } from '../core/preparation';
import { EcranAnime, indexer } from '../gfx/cycle';
import { pollPads } from '../input/gamepad';
import { lancer } from './fil';
import { CYCLES_DES_IMAGES } from '../marche/decor';
import { type Images, RenduDeLaMarche } from '../marche/rendu';
import { NOMS_D_IMAGES } from '../marche/rue';
import { cyclesDeLaRiviere } from '../bouteille/cycles';
import { RenduDeLaBouteille } from '../bouteille/rendu';
import { lutinsDeLaBouteille } from '../bouteille/images';
import { DEBUTS, DUREE_BOUTEILLE, DEBUTS_DES_ARRETS, LECTURE, MISE_EN_PAGE, TEMPS_MAIN, apresUnAppui, arretDeLaLecture, plan, traceDuDessin } from '../bouteille/sequence';
import paletteMarche from '../../assets/marche/marche.palette.json';
import paletteRiviere from '../../assets/bouteille/riviere.palette.json';
import paletteObjets from '../../assets/bouteille/objets.palette.json';

/**
 * La séquence de la bouteille (docs/bouteille.md), la première du jeu une fois lancé :
 * la bouteille flotte sur la Sarre, Peter pose son sapin et s'accroupit au bord des marches, sa main saisit la bouteille,
 * puis on lit la lettre de l'enfant, tenue entre ses mains. Toute l'image vient de src/bouteille/ (testé).
 * Un appui passe au plan suivant ; pendant la lettre, à l'arrêt suivant.
 * À la fin, après le noir, Peter part dans la ville : le premier niveau (docs/ville.md).
 */
export class BouteilleScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  /** Temps de la séquence, en secondes, compté en pas fixes. */
  t = 0;
  private padAvant = true;
  private rendu!: RenduDeLaBouteille;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  /** Les bruitages déjà joués, pour ne les jouer qu'une fois. */
  private joues = new Set<string>();
  private prochainClapotis = 0;
  private prochainCrayon = 0;

  constructor() {
    super('bouteille');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.t = 0;
    this.padAvant = true;
    this.joues = new Set();
    this.prochainClapotis = 0;
    this.prochainCrayon = 0;
    audio.precharger();

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('bouteille')) this.textures.remove('bouteille');
    this.surcouche = this.textures.addCanvas('bouteille', canvas)!;
    this.add.image(0, 0, 'bouteille').setOrigin(0);

    // Ses images demandent du calcul : lues d'avance pendant l'écran titre, ou maintenant (src/core/preparation.ts).
    this.rendu = preparation.recolter('bouteille', () => this.preparer());

    this.input.on('pointerdown', () => this.appui());
    // Une touche tenue ne compte qu'une fois : sinon elle ferait défiler toute la lettre.
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (!ev.repeat) this.appui();
    });
    this.dessiner();
  }

  /** Ce que la bouteille calcule avant de s'ouvrir, par morceaux : les images de la rivière, de Peter et de la rue. */
  *preparer(): Travail<RenduDeLaBouteille> {
    const lire = (cle: string) => {
      const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
      const tampon = document.createElement('canvas');
      tampon.width = source.width;
      tampon.height = source.height;
      const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(source, 0, 0);
      return { rgba: tctx.getImageData(0, 0, source.width, source.height).data, largeur: source.width, hauteur: source.height };
    };
    // Ce qui bouge : la bouteille et les mains (palette des objets), Peter et son sapin (palette de la marche).
    const lutins = lutinsDeLaBouteille((nom) => lire(`bouteille-${nom}`), paletteObjets.palette, paletteMarche.palette);
    yield;
    // La rue de la marche, reprise pour le plan large et pour la cascade à la fin de la lettre.
    const images = {} as Images;
    for (const nom of NOMS_D_IMAGES) {
      const { rgba, largeur, hauteur } = lire(`marche-${nom}`);
      images[nom] = new EcranAnime(indexer(rgba, largeur, hauteur, paletteMarche.palette, false), CYCLES_DES_IMAGES[nom] ?? []);
      yield;
    }
    const riviere = lire('bouteille-riviere');
    const image = indexer(riviere.rgba, riviere.largeur, riviere.hauteur, paletteRiviere.palette, false);
    yield;
    const ecran = new EcranAnime(image, cyclesDeLaRiviere(image));
    yield;
    const marche = new RenduDeLaMarche(images, paletteMarche.palette);
    yield;
    return new RenduDeLaBouteille(ecran, marche, lutins);
  }

  /** Pour les essais : va au temps t de la séquence. */
  allerA(t: number): void {
    this.t = t;
    this.joues = new Set(['plouf', 'papier', ...DEBUTS_DES_ARRETS.map((_, i) => `glisse-${i}`), 'musique']);
  }

  private appui(): void {
    if (this.horloge.arretee) return;
    if (this.t >= DUREE_BOUTEILLE - 0.05) {
      this.versLaVille();
      return;
    }
    this.t = apresUnAppui(this.t);
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private une(nom: string, jouer: () => void): void {
    if (this.joues.has(nom)) return;
    this.joues.add(nom);
    jouer();
  }

  private pas(): void {
    this.t += PAS;
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.appui();
    this.padAvant = appui;
    if (this.horloge.arretee) return;
    if (this.t >= DUREE_BOUTEILLE) {
      this.versLaVille();
      return;
    }
    this.bruitages();
  }

  /** La séquence finie : la ville commence, une seule fois. */
  private versLaVille(): void {
    this.horloge.arreter();
    // Par le fil : la notice de la ville d'abord (src/notice/).
    lancer(this, 'ville');
  }

  /** Les bruitages, calés sur l'image : l'eau des gros plans, le plouf de la main, le papier, le crayon des dessins. */
  private bruitages(): void {
    const p = plan(this.t);
    if ((p.nom === 'riviere' || p.nom === 'main') && this.t >= this.prochainClapotis) {
      audio.clapotis();
      this.prochainClapotis = this.t + 1.7;
    }
    if (p.nom === 'main' && p.t >= TEMPS_MAIN.touche) this.une('plouf', () => audio.plouf());
    if (p.nom !== 'lettre') return;
    // La musique se fait discrète pendant la lecture.
    this.une('musique', () => musique.attenuer(0.45, DUREE_BOUTEILLE - DEBUTS.lettre));
    this.une('papier', () => audio.papier());
    const { arret, t } = arretDeLaLecture(p.t);
    if (arret > 0 && t < LECTURE.glisse) this.une(`glisse-${arret}`, () => audio.papier(0.06));
    const enTrain = MISE_EN_PAGE.dessins.some((d) => {
      const part = traceDuDessin(p.t, d.arret);
      return part > 0 && part < 1;
    });
    if (enTrain && this.t >= this.prochainCrayon) {
      audio.crayon();
      this.prochainCrayon = this.t + 0.13;
    }
  }

  private dessiner(): void {
    this.rendu.dessiner(this.t, this.pixels.data);
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
