import * as Phaser from 'phaser';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, dUnTrait, preparation } from '../core/preparation';
import { ouvrirLeBancDesEtangs } from '../etangs/banc';
import { type Doigt, lireLaGlisse, memoireDeGlisse } from '../etangs/commandes';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { FONDUS, MORCEAU, NOTES_DES_ETOILES, NOTE_DE_LA_FIN, type EtatDeLaValse, suivreLaValse, valseNeuve } from '../etangs/musique';
import { DUREE_DE_LA_FIN, type EtatDesEtangs, GRAINE_DES_ETANGS, avancer, etatDeDepart, ouvrirLEtang, vitesse } from '../etangs/etat';
import { ecranX, ecranY } from '../etangs/iso';
import { type CommandeDeGlisse, reglagesDuJeu } from '../etangs/glisse';
import { type ImageEnCouleurs, type ImagesDesEtangs, NOMS_IMAGES_ETANGS, NOMS_MATIERES, type NomDeMatiere, imagesDesEtangs } from '../etangs/images';
import { MATIERES_CHOISIES, RenduDesEtangs } from '../etangs/rendu';
import { pollPads, rumble } from '../input/gamepad';
import { DISPOSITIONS } from '../input/manetteAEcran';
import { montrerLaManetteAEcran } from '../input/manetteAEcranPage';
import { halteFinie } from './fil';
import { brancherLaPause } from './pause';

/**
 * Les étangs gelés (docs/etangs.md), en isométrique : trois tableaux de cases en losange, les treize étoiles.
 * On y joue l'enfant. On ne peut pas perdre. La sensation se règle à la main : « ?banc#etangs » ouvre le banc.
 * Toute la logique et toute l'image viennent de src/etangs/ (testé) ; cet écran lit les commandes et avance par pas fixes.
 * On y entre par l'adresse terminée par « #etangs » ; « ?graine=42 » donne un autre étang ; « ?etang=0|1|2 » choisit l'étang ;
 * « ?dessins » garde les dessins faits par code. Échap ramène à l'écran titre.
 */
export class EtangsScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué ; l'écran glisse entre deux pas : aussi entre eux, s'il en a le temps (src/core/cadence.ts). */
  private cadence = new Cadence(true);
  etat!: EtatDesEtangs;
  private rendu!: RenduDesEtangs;
  /** Les matières prises dans les images (`?matieres=`). */
  private matieres: readonly NomDeMatiere[] = MATIERES_CHOISIES;
  private images?: ImagesDesEtangs;
  private memoire = memoireDeGlisse();
  private readonly commande: CommandeDeGlisse = { x: 0, y: 0, pirouette: false };
  private readonly touches = new Set<string>();
  private readonly doigtsPoses: Doigt[] = [];
  private readonly enfantALEcran: Doigt = { x: 0, y: 0 };
  private finie = false;
  private captureFin?: Uint8ClampedArray;
  /** La valse des étangs (src/etangs/musique.ts) : lancée au premier pas, éteinte à la fin. */
  private valse: EtatDeLaValse = valseNeuve();
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private mots!: Uint32Array;
  /** Le temps moyen de calcul d'une image, en millisecondes. */
  tempsDeLImage = 0;
  /** Le plus long, depuis le début. */
  tempsLePlusLong = 0;

  constructor() {
    super('etangs');
  }

  create(): void {
    // Au doigt, sans clavier ni manette : la croix et les boutons dans les bandes noires.
    montrerLaManetteAEcran(this, DISPOSITIONS.etangs);
    audio.precharger();
    const params = new URLSearchParams(window.location.search);
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
    this.memoire = memoireDeGlisse();
    this.touches.clear();
    this.finie = false;
    this.captureFin = undefined;
    this.valse = valseNeuve();
    // Les trois fonds demandent du calcul : faits d'avance pendant la notice, ou maintenant (src/core/preparation.ts).
    ({ etat: this.etat, images: this.images, matieres: this.matieres, rendu: this.rendu } = preparation.recolter('etangs', () => this.preparer()));
    const etangDemande = Number(params.get('etang'));
    if (params.has('etang') && Number.isInteger(etangDemande) && etangDemande >= 0 && etangDemande < this.etat.etangs.length) {
      ouvrirLEtang(this.etat, etangDemande);
    }

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    this.mots = new Uint32Array(this.pixels.data.buffer);
    if (this.textures.exists('etangs')) this.textures.remove('etangs');
    this.surcouche = this.textures.addCanvas('etangs', canvas)!;
    this.add.image(0, 0, 'etangs').setOrigin(0);

    if (params.has('banc')) {
      const fermer = ouvrirLeBancDesEtangs(
        this.etat.reglages,
        () => this.tempsDeLImage,
        () => vitesse(this.etat),
        () => this.recommencer(),
      );
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, fermer);
    }

    // Le clavier se lit par place de touche (AZERTY et QWERTY jouent pareil).
    const bas = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      this.touches.add(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    };
    const haut = (e: KeyboardEvent) => this.touches.delete(e.code);
    const perdu = () => this.touches.clear();
    window.addEventListener('keydown', bas);
    window.addEventListener('keyup', haut);
    window.addEventListener('blur', perdu);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audio.arreterLeDerapage();
      window.removeEventListener('keydown', bas);
      window.removeEventListener('keyup', haut);
      window.removeEventListener('blur', perdu);
    });
    // Après la pause (ou le réglage de la manette) : les touches tenues pendant ce temps sont oubliées.
    const reprise = () => {
      this.touches.clear();
      this.memoire = memoireDeGlisse();
      this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
    };
    this.events.on(Phaser.Scenes.Events.RESUME, reprise);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, reprise));
    // Échap, P, Start ou le bouton pause : le menu de la pause passe devant (src/scenes/pause.ts).
    brancherLaPause(this, () => !this.etat.fini);
    this.dessiner();
  }

  /** Ce que les étangs calculent avant de s'ouvrir, par morceaux : l'état de départ, les images, les fonds des trois tableaux. */
  *preparer(): Travail<{ etat: EtatDesEtangs; images: ImagesDesEtangs | undefined; matieres: readonly NomDeMatiere[]; rendu: RenduDesEtangs }> {
    const params = new URLSearchParams(window.location.search);
    const etat = etatDeDepart(Number(params.get('graine')) || GRAINE_DES_ETANGS, reglagesDuJeu());
    const images = params.has('dessins') ? undefined : yield* this.lireLesImages();
    const matieres = matieresDemandees(params.get('matieres'));
    yield;
    const rendu = new RenduDesEtangs(etat, images, { matieres });
    yield* rendu.preparerLesFonds();
    return { etat, images, matieres, rendu };
  }

  /** Lit les PNG des étangs chargés par BootScene (tous facultatifs). */
  private *lireLesImages(): Travail<ImagesDesEtangs> {
    const sources: Partial<Record<string, ImageEnCouleurs>> = {};
    for (const nom of NOMS_IMAGES_ETANGS) {
      const cle = `etangs-${nom}`;
      if (!this.textures.exists(cle)) continue;
      const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
      const tampon = document.createElement('canvas');
      tampon.width = source.width;
      tampon.height = source.height;
      const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(source, 0, 0);
      const p = tctx.getImageData(0, 0, source.width, source.height);
      sources[nom] = { l: p.width, h: p.height, px: new Uint32Array(p.data.buffer) };
      yield;
    }
    return imagesDesEtangs(sources);
  }

  /** Repart du début sur le petit étang, avec toutes les étoiles. */
  private recommencer(): void {
    this.etat = etatDeDepart(this.etat.graine, this.etat.reglages);
    this.valse = valseNeuve();
    this.rendu = new RenduDesEtangs(this.etat, this.images, { matieres: this.matieres });
    dUnTrait(this.rendu.preparerLesFonds());
  }

  /** Les doigts posés (ou la souris enfoncée), en pixels du jeu. Le tableau est gardé d'un pas à l'autre. */
  private doigts(): Doigt[] {
    this.doigtsPoses.length = 0;
    for (const p of this.input.manager.pointers) if (p?.isDown) this.doigtsPoses.push({ x: p.x, y: p.y });
    return this.doigtsPoses;
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    const e = this.etat;
    // La valse : elle part dès que le son le permet, et s'efface pendant la vue d'ensemble de la fin.
    const valse = suivreLaValse(this.valse, e.fini, musique.courant);
    if (valse === 'jouer') musique.enchainer(MORCEAU, FONDUS.entree);
    else if (valse === 'eteindre') musique.arreter(FONDUS.fin);
    if (e.fini && e.pasDeLaFin >= DUREE_DE_LA_FIN) {
      if (!this.finie) {
        this.finie = true;
        audio.arreterLeDerapage();
        halteFinie(this, 'etangs', this.captureFin);
      }
      return;
    }
    // Où est l'enfant à l'écran : le doigt le pousse vers lui.
    const t = e.etangs[e.etangIndex];
    this.enfantALEcran.x = ecranX(e.enfant.x - t.ox, e.enfant.y - t.oy);
    this.enfantALEcran.y = ecranY(e.enfant.x - t.ox, e.enfant.y - t.oy, e.enfant.z) - 8;
    const c = lireLaGlisse(this.memoire, this.touches, pollPads(), this.doigts(), this.enfantALEcran, this.commande);
    const evs = avancer(e, c);
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i];
      // La neige : un petit « pouf » doux dans la manette, jamais un choc.
      if (ev === 'pouf') {
        rumble(0.05, 0.25, 120);
        audio.pasDansLaNeige(0.22);
      } else if (ev === 'pirouette') rumble(0, 0.15, 80);
      else if (ev === 'choc') audio.choc(0.06);
      else if (ev === 'atterrit') audio.atterrissage(0.25);
      else if (ev === 'etoile') {
        rumble(0, 0.12, 60);
        // L'étoile tinte sur une note de la valse : en les ramassant, on joue par-dessus la musique.
        audio.cloche(NOTES_DES_ETOILES[Math.max(0, e.derniereNote)], 0.16);
      } else if (ev === 'fini') audio.cloche(NOTE_DE_LA_FIN, 0.3);
    }
    // La lame sur la glace : plus vite, plus fort.
    const v = vitesse(e);
    audio.derapage(e.enfant.surLaGlace && !e.fini ? Math.min(1, v / 5) * 0.7 : 0, 'glace', 0.1);
  }

  private dessiner(): void {
    const t0 = performance.now();
    this.rendu.dessiner(this.mots, this.horloge.fraction);
    if (this.etat.fini && this.etat.pasDeLaFin >= DUREE_DE_LA_FIN - 62 && !this.captureFin) {
      this.captureFin = new Uint8ClampedArray(this.pixels.data);
    }
    const t = performance.now() - t0;
    this.tempsDeLImage = this.tempsDeLImage * 0.95 + t * 0.05;
    if (t > this.tempsLePlusLong && this.etat.pas > 10) this.tempsLePlusLong = t;
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}

/**
 * Les matières en images demandées par l'adresse, pour comparer à l'œil : `?matieres=toutes`, `?matieres=aucune`,
 * ou une liste (`?matieres=neige,glace`). Sans rien : celles retenues (MATIERES_CHOISIES).
 */
function matieresDemandees(valeur: string | null): readonly NomDeMatiere[] {
  if (valeur === null) return MATIERES_CHOISIES;
  const toutes = Object.keys(NOMS_MATIERES) as NomDeMatiere[];
  if (valeur === 'toutes') return toutes;
  if (valeur === 'aucune') return [];
  return valeur.split(',').filter((n): n is NomDeMatiere => (toutes as string[]).includes(n));
}
