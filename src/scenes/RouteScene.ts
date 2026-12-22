import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, preparation } from '../core/preparation';
import { type Doigt, lireLaConduite, memoireDeConduite } from '../input/conduite';
import { pollPads, rumble } from '../input/gamepad';
import { DISPOSITIONS } from '../input/manetteAEcran';
import { montrerLaManetteAEcran } from '../input/manetteAEcranPage';
import { GRAINE_DU_JEU, graineDuCode, recitDeLaDefaite } from '../route/code';
import { adherence, avancer, reprendre, traceEnCours } from '../route/conduite';
import { feuxDuPassage, passageANiveau, railsDe } from '../route/dangers';
import { type EtatDeLaRoute, etatDeDepart } from '../route/etat';
import { METEOS, type Meteo, effetsDuMoment, souffle } from '../route/meteo';
import { type Dessins, PALETTE, dessins } from '../route/dessins';
import { type ImageDeLaRoute, dessinsParMorceaux } from '../route/images';
import { FONDUS, MOTEUR, MOTEUR_SEUL, type Radio, avancerLaRadio, hauteurDuMoteur, ordreA, radioEteinte, tempsDeLOrdre } from '../route/musique';
import { partDuNoir } from '../route/poursuite';
import { RenduDeLaRoute } from '../route/rendu';
import type { DonneesDuGuru } from './GuruScene';
import type { Halte } from '../jeu/progression';
import { halteFinie } from './fil';
import { brancherLaPause } from './pause';
import { ouvrirLeBancDeLaRoute } from './bancDeLaRoute';
import { Devant3D } from './devant3d';
import { effetDeLaRoute } from '../gpu/route';
import type { EffetDeLaRoute } from '../gpu/route/effet';
import { EnvoiDeLaRoute } from '../gpu/route/envoi';

/**
 * Le deuxième niveau : la route, une course contre la montre d'après Magnetic Fields (docs/route.md).
 * Toute la logique et toute l'image viennent de src/route/ (testé) ; cet écran lit les commandes tenues
 * (clavier, manette, doigts), avance la course par pas fixes et joue les sons : la radio (src/route/musique.ts),
 * le moteur, le vent, les bruitages.
 * On y entre par le fil (src/scenes/fil.ts : après la ville, entre deux épreuves, ou CONTINUER), une étape à la fois :
 * à son bout, l'éclat blanc se tient, puis le fil reprend la main (`halteFinie`, la halte route-N).
 * Par l'adresse terminée par « #route », les cinq étapes d'affilée, puis le fil (la halte route-5) ;
 * « ?code=XXXXXXXX » court une autre route, « ?etape=3 » commence plus loin, « ?banc » ouvre le banc de la lumière.
 */
/** La palette des images de la route (assets/route/palette.json), si elles ont été converties. */
const PALETTE_DES_IMAGES = import.meta.glob<{ palette: string[] }>('../../assets/route/palette.json', { eager: true, import: 'default' });

/** Les dessins de la route avec ses images, faits une fois pour tout le jeu. */
let dessinsDuJeu: { dessins: Dessins; palette: string[] } | null = null;

/** La halte de chaque étape de la route, dans le fil (src/jeu/progression.ts). */
const haltesDeLaRoute: readonly Halte[] = ['route-1', 'route-2', 'route-3', 'route-4', 'route-5'];

/** La station de la radio choisie dans le fil, gardée d'une étape à l'autre (la musique, l'autre, le moteur seul). */
let stationDuFil = 0;

export class RouteScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué ; l'écran glisse entre deux pas : aussi entre eux, s'il en a le temps (src/core/cadence.ts). */
  private cadence = new Cadence(true);
  etat: EtatDeLaRoute = etatDeDepart(GRAINE_DU_JEU);
  private memoire = memoireDeConduite();
  private readonly touches = new Set<string>();
  private rendu!: RenduDeLaRoute;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  /** L'image peinte par le processeur, et par-dessus celle de la puce graphique, si l'appareil sait la faire (src/gpu/route/). */
  private peinte!: Phaser.GameObjects.Image;
  private devant!: Devant3D<EffetDeLaRoute>;
  private readonly envoi = new EnvoiDeLaRoute();
  /** La dernière image est venue de la puce graphique. */
  private parLaPuce = false;
  /** L'écran « Guru Meditation » est devant : la route ne le relance pas. */
  private guruLance = false;
  /** Le temps moyen de calcul d'une image, en millisecondes. */
  tempsDeLImage = 0;
  /** Un temps imposé (le banc, l'adresse « ?meteo=brouillard »), ou null : celui de la course. */
  meteoImposee: Meteo | null = null;
  /** Ce que joue la radio. */
  radio: Radio = radioEteinte();
  /** La commande d'accélérateur au dernier pas, pour la charge du moteur. */
  private gazAvant = 0;

  /** L'étape où commencer, donnée par le fil (src/scenes/fil.ts), ou null : celle de l'adresse. */
  private etapeDuFil: number | null = null;
  /** Le fil ne lance qu'une étape : elle s'arrête à son bout. */
  private uneSeule = false;

  constructor() {
    super('route');
  }

  /**
   * `etape` : l'étape où commencer (0 à 4), donnée par le fil. `uneSeule` : elle s'arrête à son bout et rend la main
   * au fil ; sans lui, la course va jusqu'au bout de la cinquième.
   */
  init(data: { etape?: number; uneSeule?: boolean }): void {
    this.etapeDuFil = typeof data?.etape === 'number' ? data.etape : null;
    this.uneSeule = data?.uneSeule === true;
  }

  /** Les pixels d'une image chargée (RGBA), ou rien. */
  private pixelsDe(cle: string): ImageData | undefined {
    if (!this.textures.exists(cle)) return undefined;
    const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = source.width;
    tampon.height = source.height;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    return tctx.getImageData(0, 0, source.width, source.height);
  }

  /** Les dessins de la route, avec les images reçues (`route-<nom>`) et leurs cartes de relief (`route-relief-<nom>`). */
  private *dessinsDesImages(): Travail<{ dessins: Dessins; palette: string[] }> {
    if (dessinsDuJeu) return dessinsDuJeu;
    const palette = PALETTE_DES_IMAGES['../../assets/route/palette.json']?.palette;
    if (!palette) return (dessinsDuJeu = { dessins: dessins(), palette: [...PALETTE] });
    const images: Record<string, ImageDeLaRoute> = {};
    for (const cle of this.textures.getTextureKeys()) {
      if (!cle.startsWith('route-') || cle.startsWith('route-relief-')) continue;
      const nom = cle.slice('route-'.length);
      const p = this.pixelsDe(cle);
      if (!p) continue;
      const r = this.pixelsDe(`route-relief-${nom}`);
      images[nom] = { largeur: p.width, hauteur: p.height, rgba: p.data, relief: r && r.width === p.width && r.height === p.height ? r.data : undefined };
      yield;
    }
    return (dessinsDuJeu = yield* dessinsParMorceaux(images, palette));
  }

  /** Ce que la route calcule avant de s'ouvrir, par morceaux : ses images lues, leur relief, l'image prête à peindre. */
  *preparer(): Travail<RenduDeLaRoute> {
    const { dessins: d, palette } = yield* this.dessinsDesImages();
    yield;
    return new RenduDeLaRoute(d, palette);
  }

  create(): void {
    // Au doigt, sans clavier ni manette : la croix et les boutons dans les bandes noires.
    montrerLaManetteAEcran(this, DISPOSITIONS.route);
    const params = new URLSearchParams(window.location.search);
    const graine = graineDuCode(params.get('code') ?? '') ?? GRAINE_DU_JEU;
    const etape = Math.max(0, Math.min(4, Math.trunc(this.etapeDuFil ?? (Number(params.get('etape') ?? 0) || 0))));
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
    this.etat = etatDeDepart(graine, etape, this.uneSeule);
    // Dans le fil, la radio reprend la station choisie à l'étape d'avant.
    if (this.uneSeule) this.etat.station = stationDuFil;
    const meteo = params.get('meteo') as Meteo | null;
    this.meteoImposee = meteo && METEOS.includes(meteo) ? meteo : null;
    this.memoire = memoireDeConduite();
    this.touches.clear();
    this.guruLance = false;
    this.radio = radioEteinte();
    this.gazAvant = 0;
    audio.precharger();
    musique.arreter(1);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('route')) this.textures.remove('route');
    this.surcouche = this.textures.addCanvas('route', canvas)!;
    this.peinte = this.add.image(0, 0, 'route').setOrigin(0);
    this.devant = new Devant3D(this, 'route', effetDeLaRoute());
    this.parLaPuce = false;
    this.rendu = preparation.recolter('route', () => this.preparer());
    // Le banc de la route, seulement avec l'adresse « ?banc » : la lumière et l'heure à régler (src/scenes/bancDeLaRoute.ts).
    if (params.has('banc')) {
      const fermer = ouvrirLeBancDeLaRoute(this.rendu.reglages, () => this.tempsDeLImage, () => this.etat.heure, window.location.search, {
        lire: () => this.meteoImposee,
        imposer: (m) => {
          this.meteoImposee = m;
        },
      });
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, fermer);
    }

    // Le clavier se lit par place de touche (AZERTY et QWERTY jouent pareil).
    const bas = (e: KeyboardEvent) => {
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
      audio.arreterLeVent();
      audio.arreterLeMoteur();
      audio.arreterLeDerapage();
    });
    // Après l'écran « Guru Meditation » : on reprend au dernier point de contrôle.
    const reprise = () => {
      this.touches.clear();
      this.memoire = memoireDeConduite();
      this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
      if (this.etat.mode === 'defaite') reprendre(this.etat);
      this.guruLance = false;
    };
    this.events.on(Phaser.Scenes.Events.RESUME, reprise);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, reprise));
    // Échap, P, Start ou le bouton pause : le menu de la pause passe devant (src/scenes/pause.ts).
    // Pas pendant la défaite, ni quand la fin se joue (l'éclat blanc, la grande maison).
    brancherLaPause(this, () => !this.guruLance && (this.etat.mode === 'depart' || this.etat.mode === 'course' || this.etat.mode === 'choc'));
    this.dessiner();
  }

  /** Les doigts posés (ou la souris enfoncée), en pixels du jeu. */
  private doigts(): Doigt[] {
    const out: Doigt[] = [];
    for (const p of this.input.manager.pointers) if (p?.isDown) out.push({ x: Math.floor(p.x), y: Math.floor(p.y) });
    return out;
  }

  update(_time: number, delta: number): void {
    this.devant.surveiller(delta);
    // L'effet vient de s'éteindre : l'image peinte reprend tout de suite, neige et lueurs comprises.
    if (this.parLaPuce && !this.devant.effet) this.cadence.forcer();
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    if (this.etat.mode === 'defaite') {
      this.defaite();
      return;
    }
    if (this.etat.mode === 'fini') {
      audio.arreterLeVent();
      audio.arreterLeMoteur();
      audio.arreterLeDerapage();
      musique.arreter(0.5);
      // Une seule fois : les pas qui restent dans cette image ne relancent pas la fin.
      this.horloge.arreter();
      if (this.uneSeule) stationDuFil = this.etat.station;
      // L'étape finie (courue seule), ou la course entière (la cinquième) : le fil reprend la main.
      halteFinie(this, haltesDeLaRoute[this.etat.etape]);
      return;
    }
    const conduite = lireLaConduite(this.memoire, this.touches, pollPads(), this.doigts());
    this.gazAvant = conduite.gaz;
    // Un temps imposé ne change plus.
    if (this.meteoImposee) {
      this.etat.meteo = this.meteoImposee;
      this.etat.suivante = null;
      this.etat.fondu = 0;
      this.etat.avantChangement = 1e9;
    }
    for (const ev of avancer(this.etat, conduite)) {
      if (ev === 'compte') audio.tic(0.12);
      else if (ev === 'partez') audio.cloche(587, 0.25);
      else if (ev === 'choc') {
        audio.choc(0.4);
        rumble(1, 0.8, 350);
      } else if (ev === 'atterrit') {
        audio.atterrissage(Math.min(1, 0.35 + this.etat.tassement * 0.65));
        rumble(0.35, 0.25, 100);
      } else if (ev === 'frole') audio.choc(0.08);
      else if (ev === 'sort') rumble(0.3, 0.3, 150);
      else if (ev === 'controle') audio.cloche(523, 0.3);
      else if (ev === 'annee' || ev === 'bout') audio.cloche(392, 0.5);
      else if (ev === 'station') {
        audio.tic(0.1);
        audio.gresillement(0.05);
      }
      else if (ev === 'defaite') audio.cloche(73.4, 0.4);
      else if (ev === 'arrivee') audio.cloche(523, 0.3);
      else if (ev === 'voix') audio.gresillement(0.07);
      else if (ev === 'noire-perdue') audio.tic(0.08);
      else if (ev === 'fenetre') audio.tic(0.05);
      // Dans le noir, le coup de cloche : celle de minuit, à Saarburg.
      else if (ev === 'cloche') audio.son('cloche', 1, 0.9);
      else if (ev === 'touche') {
        audio.choc(0.2);
        rumble(0.5, 0.4, 160);
      } else if (ev === 'train') {
        audio.corneDuTrain(0.16 * this.presDuPassage());
        rumble(0.4, 0.2, 900);
      }
    }
    if (this.etat.vibre && !this.etat.hors && this.etat.hauteur <= 0 && this.etat.vitesse > 8 && this.etat.pas % 8 === 0) {
      rumble(0.12, 0.15, 60);
    }
    // La sonnerie du passage à niveau, tant que ses feux clignotent : plus fort de près.
    if (feuxDuPassage(this.etat) !== 0 && this.etat.pas % 12 === 0) audio.sonnerie(0.09 * this.presDuPassage());
    this.rendu.pasDesEffets(this.etat);
    // Le vent qu'on entend est celui qui pousse la voiture et couche la neige ; la neige qui tombe souffle un peu aussi.
    const effets = effetsDuMoment(this.etat);
    // À la fin, il se tait avec l'image, dans le noir.
    const garde = 1 - partDuNoir(this.etat);
    if (this.etat.pas % 5 === 0) audio.vent(Math.min(1, Math.abs(souffle(this.etat)) * 0.9 + effets.flocons * 0.12) * garde, 0.8);
    this.ecouter(garde);
  }

  /**
   * La radio, le moteur et les pneus, à chaque pas. La radio se tait pendant le compte à rebours et dans le noir de la fin ;
   * le moteur tourne toujours, discret sous la musique, seul sur la dernière station.
   */
  private ecouter(garde: number): void {
    const e = this.etat;
    this.suivreLaRadio(e.mode === 'depart' || partDuNoir(e) > 0);
    if (e.pas % 2 === 0) {
      const volume = (e.station === MOTEUR_SEUL ? MOTEUR.seul : MOTEUR.sousLaMusique) * garde;
      const charge = e.passageRapport > 0 ? 0.15 : this.gazAvant > 0.1 ? 0.6 + 0.4 * e.turbo : 0.2;
      audio.moteur(hauteurDuMoteur(e.regime), charge, volume);
      const glisseSon =
        e.mode === 'course' && e.hauteur <= 0 && e.vitesse > 6
          ? Math.max(e.glisse > 0.18 ? e.glisse : 0, e.patinage > 0.35 ? e.patinage * 0.75 : 0)
          : 0;
      const adh = adherence(e);
      const surface = adh < 0.35 ? 'glace' : e.neigeAuSol > 0.35 || e.hors ? 'neige' : 'sec';
      audio.derapage(glisseSon, surface, 0.22 * garde);
    }
  }

  /** Demande à la radio ce qu'elle doit jouer, et le fait. */
  private suivreLaRadio(silence: boolean): void {
    const c = avancerLaRadio(this.radio, { station: this.etat.station, epoque: this.etat.etape, silence }, musique.position());
    if (!c) {
      // Le son n'a été débloqué qu'après le départ (adresse directe) : la station voulue part maintenant.
      const voulu = this.radio.morceau;
      if (voulu && musique.courant !== voulu && audio.sortie) {
        const ordre = ordreA(musique.position());
        musique.enchainer(voulu, FONDUS.entree, ordre, tempsDeLOrdre(ordre));
      }
      return;
    }
    if ('arreter' in c) musique.arreter(c.arreter);
    else musique.enchainer(c.jouer, c.fondu, c.ordre, tempsDeLOrdre(c.ordre));
  }

  /** Combien on est près du passage à niveau, pour son volume : de 0,15 (loin) à 1 (dessus). */
  private presDuPassage(): number {
    const p = passageANiveau(traceEnCours(this.etat));
    if (!p) return 0;
    return Math.max(0.15, 1 - Math.abs(railsDe(p) - this.etat.z) / 300);
  }

  /** La défaite : l'écran « Guru Meditation » passe devant, la route attend derrière, en pause. */
  private defaite(): void {
    if (this.guruLance) return;
    this.guruLance = true;
    const donnees: DonneesDuGuru = { defaites: this.etat.defaites, reprendre: 'route', recit: recitDeLaDefaite(this.etat.graine) };
    audio.arreterLeVent();
    audio.arreterLeMoteur();
    audio.arreterLeDerapage();
    // La radio s'efface sous le piano de l'écran « Guru Meditation ».
    this.suivreLaRadio(true);
    this.scene.launch('guru', donnees);
    this.scene.pause();
  }

  private dessiner(): void {
    const t0 = performance.now();
    const effet = this.devant.effet;
    // Prêt en pleine course, l'effet monte en une seconde, sans éclat ; prêt au départ, il est là tout de suite.
    if (effet && !this.parLaPuce) this.envoi.naitre(this.etat.pas);
    this.parLaPuce = !!effet;
    this.rendu.dessiner(this.etat, this.horloge.fraction, this.pixels.data, effet && this.envoi);
    // La puce rend l'image entière, éclairée et enneigée : l'image peinte, sans neige ni halos, ne se montre pas dessous.
    effet?.dessiner(this.envoi, { rgba: this.pixels.data, profondeurs: this.rendu.profondeurs, indices: this.rendu.indices });
    this.tempsDeLImage = this.tempsDeLImage * 0.95 + (performance.now() - t0) * 0.05;
    this.peinte.setVisible(!effet);
    if (effet) this.devant.montrer(effet.atelier.toile);
    else {
      this.devant.cacher();
      this.ctx.putImageData(this.pixels, 0, 0);
      this.surcouche.refresh();
    }
  }
}
