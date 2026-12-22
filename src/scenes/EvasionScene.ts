import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, preparation } from '../core/preparation';
import {
  type ConsigneDuVol,
  type EtatMusiqueDuVol,
  type EvenementsEcoutes,
  LOOPING,
  MORCEAU,
  avancerLaMusique,
  demarrerLaMusique,
  musiqueNeuve,
  reprendreLaMusique,
} from '../evasion/musique';
import { commandesVides, type DoigtDuVol, lireLesCommandes } from '../evasion/vol/commandes';
import { type EtatDuVol, aSignale, volNeuf } from '../evasion/vol/etat';
import {
  type ImageEnCouleurs,
  type ImagesDuVol,
  NOMS_DE_LA_NAVETTE,
  NOMS_DE_LA_GRANDE,
  NOMS_DES_LUTINS,
  NOMS_DEVANT,
  NOMS_ETRANGES,
  NOMS_DU_DECOR,
  type NavetteEnImages,
  type NomDeLaNavette,
  navetteEnImages,
} from '../evasion/vol/images';
import { RenduDuVol, dessinsDuVol } from '../evasion/vol/rendu';
import { RECIT_DE_LA_DEFAITE } from '../evasion/vol/textes';
import { DUREE, LES_TEMPS, type Temps } from '../evasion/vol/vagues';
import { APRES_LA_FIN, avancer, envolee, reprendre } from '../evasion/vol/vol';
import { capturePourLaSuite, soleilVisible } from '../gpu/vol/cadre';
import type { SoleilDuVol } from '../gpu/vol/soleil';
import { pollPads, rumble } from '../input/gamepad';
import { DISPOSITIONS } from '../input/manetteAEcran';
import { montrerLaManetteAEcran } from '../input/manetteAEcranPage';
import type { DonneesDuGuru } from './GuruScene';
import { Devant3D } from './devant3d';
import { soleilDuVol } from './effets3d';
import { halteFinie } from './fil';
import { brancherLaPause } from './pause';

/** Fait ce que la musique du vol demande à ce pas (src/evasion/musique.ts). */
function appliquer(c: ConsigneDuVol | null): void {
  if (!c) return;
  if (c.genre === 'jouer') musique.jouer(MORCEAU, c.fondu, true, c.ordre, c.temps);
  else if (c.genre === 'sauter') musique.sauterA(c.ordre, c.temps, c.fondu);
  else musique.arreter(c.fondu);
}

/**
 * L'évasion, le vol (docs/evasion.md, partie B) : l'écran. C'est l'enfant qui pilote la navette :
 * il sort par la fenêtre aux barreaux, survole la Sarre et les toits de Saarburg, puis la forêt, jusqu'au ciel du matin.
 * La musique du vol le suit temps par temps (src/evasion/musique.ts) ; le looping a son bruitage.
 * Toute la logique et toute l'image viennent de src/evasion/vol/ (testé) ; cet écran lit les commandes et avance par pas fixes.
 * On y entre par l'adresse terminée par « #evasion » (ou « #vol ») ; « ?graine=42 » donne un autre vol ;
 * « ?temps=sarre » (sapins, ciel) commence plus loin ; « ?dessins » garde la navette calculée même si sa planche est là.
 * Échap ramène à l'écran titre.
 * La défaite : l'écran « Guru Meditation » passe devant, puis le temps en cours reprend.
 * La fin : la navette s'en va vers le soleil, l'image devient lumière, puis le fil passe à la halte suivante
 * (`halteFinie(this, 'evasion')`).
 * Dans le ciel, si l'appareil a une puce graphique assez rapide, elle ajoute la lumière du matin à l'image peinte
 * (src/gpu/vol/, docs/evasion.md, « Le soleil ») ; sinon, rien ne change. « ?3d=non » la coupe, « ?3d=oui » la force.
 */
export class EvasionScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué ; l'écran glisse entre deux pas : aussi entre eux, s'il en a le temps (src/core/cadence.ts). */
  private cadence = new Cadence(true);
  etat!: EtatDuVol;
  private rendu!: RenduDuVol;
  private readonly commandes = commandesVides();
  private readonly touches = new Set<string>();
  private readonly doigtsPoses: DoigtDuVol[] = [{ x: 0, y: 0 }];
  private readonly doigtsDuPas: DoigtDuVol[] = [];
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private mots!: Uint32Array;
  /** Le soleil du matin, calculé par la puce graphique, par-dessus l'image peinte. */
  private soleil!: Devant3D<SoleilDuVol>;
  /** L'écran « Guru Meditation » est devant : le vol ne le relance pas. */
  private guruLance = false;
  private finie = false;
  private captureFin?: Uint8ClampedArray;
  /** Où en est la musique du vol, et ce que la musique entend des événements du pas (gardés : un pas ne crée rien). */
  private son: EtatMusiqueDuVol = musiqueNeuve();
  private readonly ecoute: EvenementsEcoutes = { contient: (ev) => aSignale(this.etat, ev) };
  /** Le temps moyen de calcul d'une image, en millisecondes, et le plus long depuis le début. */
  tempsDeLImage = 0;
  tempsLePlusLong = 0;

  constructor() {
    super('evasion');
  }

  create(): void {
    // Au doigt, sans clavier ni manette : la croix à huit directions et le bouton de tir dans les bandes noires.
    montrerLaManetteAEcran(this, DISPOSITIONS.evasion);
    audio.precharger();
    // Les dessins du vol demandent du calcul : faits d'avance pendant la notice, ou maintenant (src/core/preparation.ts).
    ({ etat: this.etat, rendu: this.rendu } = preparation.recolter('evasion', () => this.preparer()));
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
    this.touches.clear();
    this.guruLance = false;
    this.finie = false;
    this.captureFin = undefined;
    this.tempsDeLImage = 0;
    this.tempsLePlusLong = 0;
    // La grande musique du jeu part au début du temps où commence le vol.
    this.son = musiqueNeuve();
    appliquer(demarrerLaMusique(this.son, this.etat));

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    this.mots = new Uint32Array(this.pixels.data.buffer);
    if (this.textures.exists('evasion')) this.textures.remove('evasion');
    this.surcouche = this.textures.addCanvas('evasion', canvas)!;
    this.add.image(0, 0, 'evasion').setOrigin(0);
    this.soleil = new Devant3D(this, 'vol', soleilDuVol());

    // Le clavier se lit par place de touche (AZERTY et QWERTY jouent pareil).
    const bas = (e: KeyboardEvent) => {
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
    // Après l'écran « Guru Meditation » : on reprend au début du temps en cours, trois ailes.
    const reprise = () => {
      this.touches.clear();
      this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
      if (this.etat.mode === 'defaite') {
        reprendre(this.etat);
        appliquer(reprendreLaMusique(this.son, this.etat));
      }
      this.guruLance = false;
    };
    this.events.on(Phaser.Scenes.Events.RESUME, reprise);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, reprise));
    // Échap, P, Start ou le bouton pause : le menu de la pause passe devant (src/scenes/pause.ts).
    brancherLaPause(this, () => !this.guruLance && this.etat.mode === 'vol');
    this.dessiner();
  }

  /** Ce que le vol calcule avant de s'ouvrir, par morceaux : l'état de départ, les images lues, les dessins. */
  *preparer(): Travail<{ etat: EtatDuVol; rendu: RenduDuVol }> {
    const params = new URLSearchParams(window.location.search);
    const temps = params.get('temps');
    const etat = volNeuf(Number(params.get('graine')) || 1, (LES_TEMPS as readonly string[]).includes(temps ?? '') ? (temps as Temps) : 'sortie');
    const enImages = !params.has('dessins');
    const navette = enImages ? yield* this.navetteEnImages() : null;
    const autres = enImages ? yield* this.imagesDuVol() : null;
    const dessins = yield* dessinsDuVol(navette, autres);
    return { etat, rendu: new RenduDuVol(etat, navette, autres, dessins) };
  }

  /** Les quatorze poses de la navette, si sa planche est convertie (sinon le rendu prend la navette calculée). */
  private *navetteEnImages(): Travail<NavetteEnImages | null> {
    const images: Partial<Record<NomDeLaNavette, ImageEnCouleurs>> = {};
    for (const nom of NOMS_DE_LA_NAVETTE) {
      const img = this.lireLImage(`evasion-navette-${nom}`);
      if (!img) return null;
      images[nom] = img;
      yield;
    }
    return navetteEnImages(images);
  }

  /** Les images converties du décor et des lutins (ce qui manque reste dessiné par code). */
  private *imagesDuVol(): Travail<ImagesDuVol> {
    const lireLImage = (cle: string) => this.lireLImage(cle);
    const lire = function* <N extends string>(noms: readonly N[], prefixe: string): Travail<Partial<Record<N, ImageEnCouleurs>>> {
      const images: Partial<Record<N, ImageEnCouleurs>> = {};
      for (const nom of noms) {
        const img = lireLImage(`evasion-${prefixe}${nom}`);
        if (img) images[nom] = img;
        yield;
      }
      return images;
    };
    // La grande ombre reprend les images du grand de la plaine : toutes ses poses, ou son dessin.
    const grande: ImageEnCouleurs[] = [];
    for (const nom of NOMS_DE_LA_GRANDE) {
      const img = this.lireLImage(`plaine-${nom}`);
      if (img) grande.push(img);
    }
    return {
      grande: grande.length === NOMS_DE_LA_GRANDE.length ? grande : undefined,
      decor: yield* lire(NOMS_DU_DECOR, 'decor-'),
      lutins: yield* lire(NOMS_DES_LUTINS, 'vol-'),
      devant: yield* lire(NOMS_DEVANT, 'devant-'),
      etranges: yield* lire(NOMS_ETRANGES, 'etrange-'),
    };
  }

  /** Une image chargée, en mots de couleur ; rien si elle n'est pas là. */
  private lireLImage(cle: string): ImageEnCouleurs | null {
    if (!this.textures.exists(cle)) return null;
    const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = source.width;
    tampon.height = source.height;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    const p = tctx.getImageData(0, 0, source.width, source.height);
    return { l: p.width, h: p.height, px: new Uint32Array(p.data.buffer) };
  }

  /** Le doigt posé (ou la souris enfoncée), en pixels du jeu. Les tableaux sont gardés d'un pas à l'autre. */
  private doigts(): DoigtDuVol[] {
    this.doigtsDuPas.length = 0;
    const pointeurs = this.input.manager.pointers;
    for (let i = 0; i < pointeurs.length && this.doigtsDuPas.length < this.doigtsPoses.length; i++) {
      const p = pointeurs[i];
      if (!p?.isDown) continue;
      const d = this.doigtsPoses[this.doigtsDuPas.length];
      d.x = p.x;
      d.y = p.y;
      this.doigtsDuPas.push(d);
    }
    return this.doigtsDuPas;
  }

  update(_time: number, delta: number): void {
    const avant = this.soleil.image.visible;
    this.soleil.surveiller(delta);
    // L'effet vient de s'éteindre : l'image peinte reprend tout de suite.
    if (avant && !this.soleil.image.visible) this.cadence.forcer();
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
      // La navette s'en va vers le soleil, l'image blanchit avec la musique qui s'éteint ; puis la halte suivante.
      envolee(e);
      if (!this.finie && e.pasDuTemps - DUREE.ciel >= APRES_LA_FIN) {
        this.finie = true;
        halteFinie(this, 'evasion', this.captureFin);
      }
      return;
    }
    avancer(e, lireLesCommandes(this.touches, pollPads(), this.doigts(), this.commandes));
    appliquer(avancerLaMusique(this.son, e, this.ecoute, musique.positionDe(MORCEAU)));
    for (let i = 0; i < e.nbEvenements; i++) {
      const ev = e.evenements[i];
      // Les bruitages, calculés : des sons doux, de boîte à musique ; le looping, une volée de harpe faite des sons de la musique.
      if (ev === 'tir') audio.tic(0.03);
      else if (ev === 'touche') audio.cloche(1760, 0.04);
      else if (ev === 'eclat') {
        audio.cloche(2093, 0.05);
        audio.cloche(2637, 0.04);
      } else if (ev === 'chapeau') audio.cloche(1568, 0.07);
      else if (ev === 'grande') {
        // La grande ombre se défait : trois cloches, plus graves et plus pleines.
        audio.cloche(784, 0.09);
        audio.cloche(1175, 0.07);
        audio.cloche(1568, 0.06);
      }
      else if (ev === 'choc') {
        audio.choc(0.18);
        rumble(0.3, 0.2, 160);
      } else if (ev === 'aile') {
        // Une aile revient : deux notes qui montent, de l'accord de la.
        audio.cloche(880, 0.08);
        audio.cloche(1319, 0.07);
      } else if (ev === 'barreaux') audio.barriere(0.4);
      else if (ev === 'looping') audio.son(LOOPING.nom, 1, LOOPING.volume);
      // Le troisième choc : un glas doux, comme dans la ville.
      else if (ev === 'defaite') audio.cloche(73.4, 0.4);
    }
  }

  /** La défaite : l'écran « Guru Meditation » passe devant, le vol attend derrière, en pause. Une seule fois par défaite. */
  private defaite(): void {
    if (this.guruLance) return;
    this.guruLance = true;
    const donnees: DonneesDuGuru = { defaites: this.etat.reprises + 1, recit: RECIT_DE_LA_DEFAITE, reprendre: 'evasion' };
    this.scene.launch('guru', donnees);
    this.scene.pause();
  }

  private dessiner(): void {
    const t0 = performance.now();
    const e = this.etat;
    const { fraction } = this.horloge;
    const soleil = soleilVisible(e.temps, e.pasDuTemps, e.mode) ? this.soleil.effet : null;
    const aRetenir = e.mode === 'fini' && e.pasDuTemps - DUREE.ciel >= 45 && !this.captureFin;
    if (!soleil || aRetenir) this.rendu.dessiner(this.mots, fraction);
    if (aRetenir) this.captureFin = soleil ? capturePourLaSuite(this.pixels.data, W) : new Uint8ClampedArray(this.pixels.data);
    if (soleil) {
      this.rendu.dessiner(this.mots, fraction, true);
      soleil.dessiner(this.pixels.data, e, fraction, this.rendu.poseEnCours());
      this.soleil.montrer(soleil.atelier.toile);
    } else this.soleil.cacher();
    const t = performance.now() - t0;
    this.tempsDeLImage = this.tempsDeLImage * 0.95 + t * 0.05;
    if (t > this.tempsLePlusLong && this.etat.pas > 10) this.tempsLePlusLong = t;
    // L'effet couvre tout : l'image peinte, dessous, n'a pas à partir à l'écran.
    if (soleil) return;
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
