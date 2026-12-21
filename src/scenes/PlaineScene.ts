import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, preparation } from '../core/preparation';
import { type ImageIndexee, indexer } from '../gfx/cycle';
import { pollPads, rumble } from '../input/gamepad';
import { DISPOSITIONS } from '../input/manetteAEcran';
import { montrerLaManetteAEcran } from '../input/manetteAEcranPage';
import { type DoigtDeLaPlaine, commandesVides, lireLesCommandes, memoireDesCommandes } from '../plaine/commandes';
import { type EtatDeLaPlaine, etatDeDepart } from '../plaine/etat';
import {
  type DecorEnImages,
  type ImageEnCouleurs,
  NOMS_DE_PETER,
  NOMS_DU_DECOR,
  NOMS_DU_DINO,
  NOMS_DES_OMBRES,
  type NomDOmbre,
  type NomDePeter,
  type NomDuDecor,
  type NomDuDino,
  type PeterEnImages,
  type PosesEnImages,
  bonhommeEnImages,
  decorEnImages,
  ombresEnImages,
  peterEnImages,
  posesEnImages,
} from '../plaine/images';
import { DINO, PETER } from '../plaine/etat';
import {
  type ConsigneDeLaPlaine,
  type EtatMusiqueDeLaPlaine,
  CONSIGNE_ENTREE,
  FONDUS,
  MORCEAUX,
  avancerLaMusique,
  musiqueNeuve,
  ordreA,
  reprendreLaMusique,
  tempsDeLOrdre,
} from '../plaine/musique';
import { avancer, reprendre } from '../plaine/plaine';
import { CENTRE, RenduDeLaPlaine, xDuDinoAuDebut } from '../plaine/rendu';
import { AUBE, MOMENTS } from '../plaine/veilles';
import { defaiteDeLaPlaine } from './defaiteDeLaPlaine';
import palette from '../../assets/marche/marche.palette.json';
import { halteFinie } from './fil';
import { brancherLaPause } from './pause';
import type { DonneesDuGuru } from './GuruScene';

/**
 * La plaine (docs/plaine.md), étape 2 : l'écran dessiné par code. Peter marche à côté du dinosaure, qui porte l'enfant
 * endormi dans sa bulle ; il repousse les ombres à coups de boules de neige, jusqu'à l'aube.
 * Toute la logique et toute l'image viennent de src/plaine/ (testé) ; cet écran lit les commandes et avance par pas fixes.
 * On y entre par l'adresse terminée par « #plaine » ; « ?graine=42 » donne une autre nuit. Échap ramène à l'écran titre.
 * La défaite : l'écran « Guru Meditation » passe devant, puis la veille reprend. La fin : le fil mène à la suite.
 */
export class PlaineScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué ; l'écran glisse entre deux pas : aussi entre eux, s'il en a le temps (src/core/cadence.ts). */
  private cadence = new Cadence(true);
  etat!: EtatDeLaPlaine;
  private rendu!: RenduDeLaPlaine;
  private memoire = memoireDesCommandes();
  private readonly commandes = commandesVides();
  private readonly touches = new Set<string>();
  private readonly doigtsPoses: DoigtDeLaPlaine[] = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }];
  private readonly doigtsDuPas: DoigtDeLaPlaine[] = [];
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private mots!: Uint32Array;
  /** L'écran « Guru Meditation » est devant : la plaine ne le relance pas. */
  private guruLance = false;
  private finie = false;
  private captureFin?: Uint8ClampedArray;
  private etatMusique: EtatMusiqueDeLaPlaine = musiqueNeuve();
  private ordreDeReprise = 0;
  /** Le temps moyen de calcul d'une image, en millisecondes, et le plus long depuis le début. */
  tempsDeLImage = 0;
  tempsLePlusLong = 0;

  constructor() {
    super('plaine');
  }

  create(): void {
    // Au doigt, sans clavier ni manette : la croix et les boutons dans les bandes noires.
    montrerLaManetteAEcran(this, DISPOSITIONS.plaine);
    audio.precharger();
    const params = new URLSearchParams(window.location.search);
    // Les images demandent du calcul : lues d'avance pendant la notice, ou maintenant (src/core/preparation.ts).
    ({ etat: this.etat, rendu: this.rendu } = preparation.recolter('plaine', () => this.preparer()));
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
    this.memoire = memoireDesCommandes();
    this.touches.clear();
    this.guruLance = false;
    this.finie = false;
    this.captureFin = undefined;
    this.etatMusique = musiqueNeuve();
    this.ordreDeReprise = 0;
    this.tempsDeLImage = 0;
    this.tempsLePlusLong = 0;
    if (params.has('aube')) {
      this.etat.moment = AUBE - 1;
      this.etat.dansLeMoment = MOMENTS[AUBE - 1].duree - 250;
      this.etat.dino.pose = 'marche';
      this.etat.dino.x = xDuDinoAuDebut(AUBE) - 250 * DINO.vitesse;
      this.etat.peter.x = this.etat.dino.x + PETER.departX;
      this.etat.grandVenu = true;
      this.etat.prochaine = 9999;
    }

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    this.mots = new Uint32Array(this.pixels.data.buffer);
    if (this.textures.exists('plaine')) this.textures.remove('plaine');
    this.surcouche = this.textures.addCanvas('plaine', canvas)!;
    this.add.image(0, 0, 'plaine').setOrigin(0);

    // Le clavier se lit par place de touche (AZERTY et QWERTY jouent pareil).
    const bas = (e: KeyboardEvent) => {
      // Pendant l'écran « Guru Meditation », la plaine attend en pause : ses touches ne comptent pas.
      if (this.guruLance) return;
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
    // Après l'écran « Guru Meditation » : on reprend au début de la veille, les mains pleines.
    const reprise = () => {
      this.touches.clear();
      this.memoire = memoireDesCommandes();
      this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
      // Après la pause (ou le réglage de la manette), la plaine reprend telle quelle, sa musique aussi.
      if (this.etat.mode === 'defaite') {
        reprendre(this.etat);
        this.suivreLaMusique(reprendreLaMusique(this.etatMusique));
      }
      this.guruLance = false;
    };
    this.events.on(Phaser.Scenes.Events.RESUME, reprise);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, reprise));
    // Échap, P, Start ou le bouton pause : le menu de la pause passe devant (src/scenes/pause.ts).
    brancherLaPause(this, () => !this.guruLance && this.etat.mode === 'jeu');
    this.dessiner();
    this.suivreLaMusique(CONSIGNE_ENTREE);
  }

  /** Ce que la plaine calcule avant de s'ouvrir, par morceaux : l'état de départ, les images lues et leurs teintes. */
  *preparer(): Travail<{ etat: EtatDeLaPlaine; rendu: RenduDeLaPlaine }> {
    const params = new URLSearchParams(window.location.search);
    const etat = etatDeDepart(Number(params.get('graine')) || 1);
    const icone = this.iconeDeLaBoule();
    // « ?dessins » garde tout ce qui est dessiné par code (le décor, le dinosaure, Peter), pour comparer.
    if (params.has('dessins')) return { etat, rendu: new RenduDeLaPlaine(etat, icone) };
    const dino = yield* this.dinoEnImages();
    yield;
    const decor = yield* this.decorEnImages();
    yield;
    const peter = yield* this.peterEnImages();
    yield;
    const ombres = yield* this.ombresEnImages();
    yield;
    const bonhomme = bonhommeEnImages(this.imageDe('bonhomme'), this.imageDe('bonhomme-tas'));
    yield;
    return { etat, rendu: new RenduDeLaPlaine(etat, icone, dino, decor, peter, ombres, bonhomme) };
  }

  /** L'icône de la boule de neige de la ville, si elle est chargée (sinon le rendu la dessine). */
  private iconeDeLaBoule(): ImageIndexee | undefined {
    const cle = 'ville-icone-boule-de-neige';
    if (!this.textures.exists(cle)) return undefined;
    const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = source.width;
    tampon.height = source.height;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    const p = tctx.getImageData(0, 0, source.width, source.height);
    return indexer(p.data, p.width, p.height, palette.palette, false);
  }

  /** Les neuf poses du dinosaure, si elles sont chargées (sinon le rendu le dessine). */
  /** Une image chargée de la plaine (assets/plaine/<nom>.png), en mots de couleur ; rien si elle manque. */
  private imageDe(nom: string): ImageEnCouleurs | undefined {
    const cle = `plaine-${nom}`;
    if (!this.textures.exists(cle)) return undefined;
    const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = source.width;
    tampon.height = source.height;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    const p = tctx.getImageData(0, 0, source.width, source.height);
    return { l: p.width, h: p.height, px: new Uint32Array(p.data.buffer) };
  }

  private *dinoEnImages(): Travail<PosesEnImages | null> {
    const images: Partial<Record<NomDuDino, ImageEnCouleurs>> = {};
    for (const nom of NOMS_DU_DINO) {
      images[nom] = this.imageDe(`dinosaure-${nom}`);
      yield;
    }
    return posesEnImages(images);
  }

  private *decorEnImages(): Travail<DecorEnImages | null> {
    const images: Partial<Record<NomDuDecor, ImageEnCouleurs>> = {};
    for (const nom of NOMS_DU_DECOR) {
      images[nom] = this.imageDe(nom);
      yield;
    }
    return decorEnImages(images);
  }

  private *ombresEnImages(): Travail<ReturnType<typeof ombresEnImages>> {
    const images: Partial<Record<NomDOmbre, ImageEnCouleurs>> = {};
    for (const nom of NOMS_DES_OMBRES) {
      images[nom] = this.imageDe(`ombre-${nom}`);
      yield;
    }
    return ombresEnImages(images);
  }

  private *peterEnImages(): Travail<PeterEnImages | null> {
    const images: Partial<Record<NomDePeter, ImageEnCouleurs>> = {};
    for (const nom of NOMS_DE_PETER) {
      images[nom] = this.imageDe(`peter-${nom}`);
      yield;
    }
    return peterEnImages(images);
  }

  /** Les doigts posés (ou la souris enfoncée), en pixels du jeu. Les tableaux sont gardés d'un pas à l'autre. */
  private doigts(): DoigtDeLaPlaine[] {
    this.doigtsDuPas.length = 0;
    const pointeurs = this.input.manager.pointers;
    for (let i = 0; i < pointeurs.length && this.doigtsDuPas.length < this.doigtsPoses.length; i++) {
      const p = pointeurs[i];
      if (!p?.isDown) continue;
      const d = this.doigtsPoses[this.doigtsDuPas.length];
      d.x = p.x;
      d.y = p.y;
      d.pose = p.downTime;
      this.doigtsDuPas.push(d);
    }
    return this.doigtsDuPas;
  }

  update(_time: number, delta: number): void {
    const pas = this.guruLance ? 0 : this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    const e = this.etat;
    if (e.mode === 'defaite') {
      this.defaite();
      return;
    }
    if (e.mode === 'fini') {
      if (!this.finie) {
        this.finie = true;
        halteFinie(this, 'plaine', this.captureFin);
      }
      return;
    }
    const peterX = e.peter.x - e.dino.x + CENTRE;
    const c = lireLesCommandes(this.memoire, this.touches, pollPads(), this.doigts(), peterX, this.commandes);
    const evenements = avancer(e, c);
    this.suivreLaMusique(avancerLaMusique(this.etatMusique, evenements));
    for (let i = 0; i < evenements.n; i++) {
      const ev = evenements.a(i);
      if (ev === 'lance') audio.lancer();
      else if (ev === 'ecrase' || ev === 'touche') audio.bouleQuiSEcrase();
      else if (ev === 'ramasse') audio.prendre();
      // Le pas lourd du dinosaure : la manette tremble un peu.
      else if (ev === 'pas-du-dino') rumble(0.12, 0.04, 90);
      // Le frémissement : une note de verre.
      else if (ev === 'fremit') audio.cloche(1568, 0.08);
      else if (ev === 'repare') audio.cloche(1175, 0.05);
      // Le réveil : un glas doux en ré, comme dans la ville.
      else if (ev === 'defaite') audio.cloche(73.4, 0.4);
      // À l'aube, quand il dort en rond : un tout petit ronflement dans le poste.
      else if (ev === 'ronfle') audio.ronflement();
    }
  }

  /** Applique une consigne musicale, ou lance le morceau en cours si l'audio vient de se débloquer. */
  private suivreLaMusique(consigne: ConsigneDeLaPlaine): void {
    if (consigne && 'arreter' in consigne) {
      this.ordreDeReprise = this.ordreDeLaPlaine() ?? 0;
      musique.arreter(consigne.arreter);
      return;
    }
    if (this.etatMusique.silence) return;
    const cible = consigne && 'jouer' in consigne ? consigne.jouer : this.etatMusique.morceau;
    const nom = MORCEAUX[cible];
    if (musique.courant === nom) return;
    const fondu = consigne && 'jouer' in consigne ? consigne.fondu : FONDUS.entree;
    const ordre = cible === 'nuit' ? this.ordreDeReprise : 0;
    musique.enchainer(nom, fondu, ordre, tempsDeLOrdre(ordre));
  }

  private ordreDeLaPlaine(): number | null {
    if (musique.courant === MORCEAUX.nuit) return ordreA(musique.position());
    return null;
  }

  /** La défaite : l'écran « Guru Meditation » passe devant, la plaine attend derrière, en pause. Une seule fois par défaite. */
  private defaite(): void {
    if (this.guruLance) return;
    this.guruLance = true;
    if (!this.etatMusique.silence) {
      this.etatMusique.silence = true;
      this.ordreDeReprise = this.ordreDeLaPlaine() ?? 0;
      musique.arreter(FONDUS.defaite);
    }
    const donnees: DonneesDuGuru = { ...defaiteDeLaPlaine(this.etat.defaites), reprendre: 'plaine' };
    this.scene.launch('guru', donnees);
    this.scene.pause();
  }

  private dessiner(): void {
    const t0 = performance.now();
    this.rendu.dessiner(this.mots, this.horloge.fraction);
    if (this.etat.moment === AUBE && this.etat.dansLeMoment >= MOMENTS[AUBE].duree - 102 && !this.captureFin) {
      this.captureFin = new Uint8ClampedArray(this.pixels.data);
    }
    const t = performance.now() - t0;
    this.tempsDeLImage = this.tempsDeLImage * 0.95 + t * 0.05;
    if (t > this.tempsLePlusLong && this.etat.pas > 10) this.tempsLePlusLong = t;
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
