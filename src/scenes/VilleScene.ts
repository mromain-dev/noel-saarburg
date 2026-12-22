import type { Mode } from '../ville/etat';
import { forceDuVent } from '../ville/neige';
import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { type Travail, preparation } from '../core/preparation';
import { type ImageIndexee, indexer } from '../gfx/cycle';
import { type CarteDeRelief, carteDeRelief } from '../gfx/lumiere';
import { ACTIONS, type Action, lireLesActions, memoireNeuve } from '../input/actions';
import { pollPads, rumble } from '../input/gamepad';
import { DISPOSITIONS } from '../input/manetteAEcran';
import { montrerLaManetteAEcran } from '../input/manetteAEcranPage';
import { avancer } from '../ville/deplacement';
import { reprendre } from '../ville/combat';
import { type EtatDeLaVille, etatDeDepart } from '../ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../ville/facades';
import { FLECHES, VUE, actionDuToucher } from '../ville/interface';
import { CartesDeLumiere } from '../ville/lumiere';
import { OBJETS, type ObjetDeLaVille, imageDeLIcone } from '../ville/objets';
import { RenduDeLaVille, habillageDe } from '../ville/rendu';
import { ouvrirLeBancDuRelief } from './bancDuRelief';
import type { EffetDeLaVille } from '../gpu/ville/effet';
import { effetDeLaVille, fondu } from '../gpu/ville/ouvrir';
import { Devant3D } from './devant3d';
import { RenduDuDialogue } from '../ville/renduDuDialogue';
import { RenduDeLaPiece } from '../ville/renduDeLaPiece';
import { POSES, type Pose } from '../ville/lutins';
import { HABITANTS, type Habitant } from '../ville/carte';
import { type Bascule, type Consigne, FONDUS, MORCEAUX, avancerLaBascule, basculeNeuve, ordreA, reprendreLaBascule, tempsDeLOrdre } from '../ville/musique';
import palette from '../../assets/marche/marche.palette.json';
import type { DonneesDuGuru } from './GuruScene';
import { halteFinie } from './fil';
import { brancherLaPause } from './pause';

/** La palette de la pièce de l'enfant, si son image existe. */
const PALETTE_DE_LA_PIECE = import.meta.glob<{ palette: string[] }>('../../assets/ville/piece.palette.json', { eager: true, import: 'default' });

/** Les palettes des gros plans des habitants : chacun a la sienne. */
const PALETTES_DES_GROS_PLANS = import.meta.glob<{ palette: string[] }>('../../assets/ville/gros-plan-*.palette.json', { eager: true, import: 'default' });

/** Le volume du vent selon ce que montre l'écran : dehors, en gros plan, derrière la fenêtre de la pièce. */
const VOLUME_DU_VENT: Partial<Record<Mode, number>> = { marche: 1, lettre: 1, dialogue: 0.6, piece: 0.25 };

/**
 * Le premier niveau : la ville, la nuit (docs/ville.md). Pour l'instant, on s'y promène, case par case.
 * Toute la logique et toute l'image viennent de src/ville/ (testé) ; cet écran lit les commandes
 * (clavier, manette, doigt ou souris), avance la partie par pas fixes et joue les sons.
 * La musique : « La ville, la nuit », et « La ville, danger » quand un ennemi attaque (src/ville/musique.ts, testé).
 */
export class VilleScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué ; l'écran glisse entre deux pas : aussi entre eux, s'il en a le temps (src/core/cadence.ts). */
  private cadence = new Cadence(true);
  etat: EtatDeLaVille = etatDeDepart();
  private memoire = memoireNeuve();
  private readonly touches = new Set<string>();
  private rendu!: RenduDeLaVille;
  private renduDuDialogue!: RenduDuDialogue;
  private renduDeLaPiece!: RenduDeLaPiece;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private enleverLesEcouteurs: (() => void) | null = null;
  /** Un toucher très bref (posé et relevé entre deux pas fixes) : gardé jusqu'au pas suivant. */
  private toucherBref: Action | null = null;
  /** Le temps moyen de calcul d'une image de la ville, en millisecondes. */
  private tempsDeLImage = 0;
  /** L'écran « Guru Meditation » est devant : la ville ne le relance pas. */
  private guruLance = false;
  /** La musique : la nuit ou le danger, ou le silence (la défaite, la fin). */
  private bascule: Bascule = basculeNeuve();
  /** Le motif où la musique de la ville reprendra après la défaite. */
  private ordreDeReprise = 0;
  /** L'air et la neige de la puce graphique, par-dessus la vue (src/gpu/ville/) ; sans eux, l'image peinte est entière. */
  private devant!: Devant3D<EffetDeLaVille>;
  /** Le pas de la première image de l'effet : il vient en fondu. */
  private debutDeLEffet: number | null = null;

  constructor() {
    super('ville');
  }

  create(): void {
    // Au doigt, sans clavier ni manette : la croix et les boutons dans les bandes noires.
    montrerLaManetteAEcran(this, DISPOSITIONS.ville);
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
    this.etat = etatDeDepart();
    this.memoire = memoireNeuve();
    this.touches.clear();
    this.guruLance = false;
    this.bascule = basculeNeuve();
    this.ordreDeReprise = 0;
    audio.precharger();

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('ville')) this.textures.remove('ville');
    this.surcouche = this.textures.addCanvas('ville', canvas)!;
    this.add.image(0, 0, 'ville').setOrigin(0);
    this.devant = new Devant3D(this, 'ville', effetDeLaVille());
    this.debutDeLEffet = null;

    // Tout ce qui demande du calcul : fait d'avance pendant la notice, ou maintenant (src/core/preparation.ts).
    ({ rendu: this.rendu, dialogue: this.renduDuDialogue, piece: this.renduDeLaPiece } = preparation.recolter('ville', () => this.preparer()));
    // La toile de l'effet a la taille de la vue : elle se pose dessus, l'habillage reste dehors.
    this.devant.image.setPosition(VUE.x + this.rendu.decalageX, VUE.y);
    // Le banc du relief, seulement avec l'adresse « ?banc » : des interrupteurs par-dessus la ville (src/scenes/bancDuRelief.ts).
    if (new URLSearchParams(window.location.search).has('banc')) {
      const fermer = ouvrirLeBancDuRelief(this.rendu.reglagesDuRelief, () => this.tempsDeLImage, window.location.search);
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
    this.enleverLesEcouteurs = () => {
      window.removeEventListener('keydown', bas);
      window.removeEventListener('keyup', haut);
      window.removeEventListener('blur', perdu);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.enleverLesEcouteurs?.();
      audio.arreterLeVent();
    });
    this.toucherBref = null;
    // Après l'écran « Guru Meditation » : Peter reprend sur la place ; les touches enfoncées pendant la défaite sont oubliées.
    // Après la pause (ou le réglage de la manette), la ville reprend telle quelle, sa musique aussi.
    const reprise = () => {
      this.touches.clear();
      this.memoire = memoireNeuve();
      this.flecheBreve = 0;
      this.rendu.flecheTenue = null;
      this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence(true);
      if (this.etat.mode === 'defaite') {
        reprendre(this.etat);
        // La nuit revient, au motif où la ville s'était tue.
        this.suivreLaMusique(reprendreLaBascule(this.bascule));
      }
      this.guruLance = false;
    };
    this.events.on(Phaser.Scenes.Events.RESUME, reprise);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, reprise));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.toucherBref = actionDuToucher(this.etat.mode, Math.floor(p.x) - this.decalageDuToucher(), Math.floor(p.y));
    });
    // Échap, P, Start ou le bouton pause : le menu de la pause passe devant (src/scenes/pause.ts).
    brancherLaPause(this, () => !this.guruLance && this.etat.mode !== 'defaite' && this.etat.mode !== 'fini');
    // La nuit, en fondu enchaîné avec la musique d'avant (celle de la bouteille).
    this.suivreLaMusique({ jouer: 'nuit', fondu: FONDUS.entree });
    this.dessiner();
  }

  /** Ce que la ville calcule avant de s'ouvrir, par morceaux : ses images lues, les ombres, les reliefs, les gros plans, la pièce de l'enfant. */
  *preparer(): Travail<{ rendu: RenduDeLaVille; dialogue: RenduDuDialogue; piece: RenduDeLaPiece }> {
    // Les maisons de la marche et les images de la ville, lues une fois et indexées sur la palette de la marche.
    const images: Partial<Record<NomDImage, ImageIndexee>> = {};
    const pixelsDe = (cle: string): ImageData | undefined => {
      if (!this.textures.exists(cle)) return undefined;
      const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
      const tampon = document.createElement('canvas');
      tampon.width = source.width;
      tampon.height = source.height;
      const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(source, 0, 0);
      return tctx.getImageData(0, 0, source.width, source.height);
    };
    const lire = (cle: string, sa: readonly string[] = palette.palette): ImageIndexee | undefined => {
      const p = pixelsDe(cle);
      return p && indexer(p.data, p.width, p.height, sa, false);
    };
    for (const nom of IMAGES_DE_LA_MARCHE) {
      images[nom] = lire(`marche-${nom}`);
      yield;
    }
    for (const nom of IMAGES_DE_LA_VILLE) {
      images[nom] = lire(`ville-${nom}`);
      yield;
    }
    // Les cartes de relief dessinées (assets/marche/relief/ et assets/ville/relief/), pour la lumière.
    const reliefs: Partial<Record<NomDImage, CarteDeRelief>> = {};
    for (const nom of [...IMAGES_DE_LA_MARCHE, ...IMAGES_DE_LA_VILLE]) {
      const p = pixelsDe(`relief-${nom}`);
      if (p) reliefs[nom] = carteDeRelief(p.data, p.width, p.height);
      yield;
    }
    // Les icônes des objets (celles qui manquent sont dessinées par code).
    const icones: Partial<Record<ObjetDeLaVille, ImageIndexee>> = {};
    for (const objet of OBJETS) icones[objet] = lire(`ville-${imageDeLIcone(objet)}`);
    // Les habitants : debout dans la rue (palette de la marche), et en gros plan (chacun sa palette).
    const enPied: Partial<Record<Habitant, ImageIndexee>> = {};
    const grosPlans: Partial<Record<Habitant, ImageIndexee>> = {};
    const yeuxFermes: Partial<Record<Habitant, ImageIndexee>> = {};
    for (const h of HABITANTS) {
      yield;
      enPied[h] = lire(`ville-en-pied-${h}`);
      yield;
      const sa = PALETTES_DES_GROS_PLANS[`../../assets/ville/gros-plan-${h}.palette.json`];
      if (sa) {
        grosPlans[h] = lire(`ville-gros-plan-${h}`, sa.palette);
        yield;
        yeuxFermes[h] = lire(`ville-yeux-fermes-${h}`, sa.palette);
      }
    }
    // Les poses du corbeau, du chien et de la boule de neige (celles qui manquent sont dessinées par code).
    const lutins: Partial<Record<Pose, ImageIndexee>> = {};
    yield;
    for (const pose of POSES) lutins[pose] = lire(`ville-${pose}`);
    // L'habillage de l'écran : le cadre de bois, les flèches de glace, la jauge (sans lui, l'écran est dessiné par code).
    yield;
    const habillage = habillageDe((nom) => lire(`ville-${nom}`));
    const facades = yield* Facades.parMorceaux(images, palette.palette, reliefs);
    const cartes = yield* CartesDeLumiere.parMorceaux(facades);
    yield;
    const rendu = new RenduDeLaVille(facades, palette.palette, { icones, enPied, lutins, habillage }, { cartes });
    yield* rendu.tirerLesReliefs();
    const dialogue = yield* RenduDuDialogue.parMorceaux(grosPlans, palette.palette, yeuxFermes);
    yield;
    // La pièce de l'enfant (sa palette à elle) et le chat en peluche (sur la palette de la pièce).
    const paletteDeLaPiece = PALETTE_DE_LA_PIECE['../../assets/ville/piece.palette.json']?.palette;
    const piece = new RenduDeLaPiece(paletteDeLaPiece ? { piece: lire('ville-piece', paletteDeLaPiece), chat: lire('ville-chat', paletteDeLaPiece), chatYeuxFermes: lire('ville-chat-yeux-fermes', paletteDeLaPiece) } : {}, palette.palette);
    return { rendu, dialogue, piece };
  }

  /**
   * Applique la consigne de musique du pas (src/ville/musique.ts). Sinon, vérifie que le morceau voulu joue :
   * sans geste du joueur, le navigateur bloque le son, et la musique ne part qu'au premier appui.
   * On passe d'un morceau à l'autre au début du motif où en est le premier : les deux ont les mêmes accords.
   */
  private suivreLaMusique(consigne: Consigne): void {
    if (consigne && 'arreter' in consigne) {
      this.ordreDeReprise = this.ordreDeLaVille() ?? this.ordreDeReprise;
      musique.arreter(consigne.arreter);
      return;
    }
    if (this.bascule.silence) return;
    const nom = MORCEAUX[this.bascule.morceau];
    if (musique.courant === nom) return;
    const ordre = this.ordreDeLaVille() ?? this.ordreDeReprise;
    musique.enchainer(nom, consigne?.fondu ?? FONDUS.entree, ordre, tempsDeLOrdre(ordre));
  }

  /** Le motif où en est la musique de la ville, si c'est elle qui joue ; null sinon. */
  private ordreDeLaVille(): number | null {
    const c = musique.courant;
    return c === MORCEAUX.nuit || c === MORCEAUX.danger ? ordreA(musique.position()) : null;
  }

  /** Le décalage horizontal de l'interface centrée selon le mode. */
  private decalageDuToucher(): number {
    if (this.etat.mode === 'piece') return this.renduDeLaPiece.decalageX;
    if (this.etat.mode === 'dialogue') return this.renduDuDialogue.decalageX;
    return this.rendu.decalageX;
  }

  /** L'action de la zone sous le premier doigt posé (ou la souris enfoncée), ou celle d'un toucher bref pas encore lu. */
  private toucher(): Action | null {
    const bref = this.toucherBref;
    this.toucherBref = null;
    const ox = this.decalageDuToucher();
    for (const p of this.input.manager.pointers) {
      if (p?.isDown) return actionDuToucher(this.etat.mode, Math.floor(p.x) - ox, Math.floor(p.y));
    }
    return bref;
  }

  update(_time: number, delta: number): void {
    if (this.devant.surveiller(delta)) this.cadence.forcer();
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.souffler();
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  /**
   * Le bruit du vent suit la rafale qui pousse la neige (src/ville/neige.ts) : dehors à plein, plus bas pendant qu'on parle,
   * étouffé dans la pièce de l'enfant, et rien quand la ville se tait (la défaite, la fin).
   */
  private souffler(): void {
    const volume = VOLUME_DU_VENT[this.etat.mode] ?? 0;
    if (volume === 0 || this.guruLance) audio.arreterLeVent();
    else audio.vent(forceDuVent((this.etat.pas + this.horloge.fraction) * PAS), volume);
  }

  /** Les pas pendant lesquels un bouton reste enfoncé après un appui bref : le temps de le voir. */
  private flecheBreve = 0;

  /** Dit à l'image quelle flèche le joueur tient : son bouton s'enfonce et s'éclaire. Rien d'autre n'en dépend. */
  private montrerLaFlecheTenue(parties: readonly Action[]): void {
    // Dans l'ordre des actions, celui de la logique : avec deux flèches tenues, le bouton montré est celui qui joue.
    const estFleche = (a: Action) => FLECHES.some((f) => f.action === a);
    const tenue = ACTIONS.find((a) => estFleche(a) && this.memoire.tenues.has(a)) ?? null;
    const partie = parties.find(estFleche) ?? null;
    if (partie) this.flecheBreve = 8;
    else if (this.flecheBreve > 0) this.flecheBreve--;
    if (tenue ?? partie) this.rendu.flecheTenue = tenue ?? partie;
    else if (this.flecheBreve === 0) this.rendu.flecheTenue = null;
  }

  private pas(): void {
    if (this.etat.mode === 'defaite') {
      this.defaite();
      return;
    }
    // Le chat touché, le noir venu : la halte est finie, le fil mène à la suivante (src/scenes/fil.ts).
    if (this.etat.mode === 'fini') {
      // Une seule fois : les pas qui restent dans cette image ne relancent pas la fin.
      this.horloge.arreter();
      halteFinie(this, 'ville');
      return;
    }
    const actions = lireLesActions(this.memoire, this.touches, pollPads(), this.toucher());
    this.montrerLaFlecheTenue(actions);
    const evenements = avancer(this.etat, actions[0] ?? null);
    for (const ev of evenements) {
      if (ev === 'pas-dans-la-neige') audio.pasDansLaNeige();
      else if (ev === 'choc') audio.choc();
      else if (ev === 'prendre') audio.prendre();
      else if (ev === 'refus') audio.refus();
      else if (ev === 'en-main') audio.tic();
      else if (ev === 'papier') audio.papier();
      else if (ev === 'cle') audio.cleDansLaSerrure();
      else if (ev === 'porte') audio.porte();
      else if (ev === 'parle' || ev === 'choisit') audio.tic();
      else if (ev === 'vie' || ev === 'chien-calme') audio.prendre();
      else if (ev === 'lance') audio.lancer();
      else if (ev === 'ecrase') audio.bouleQuiSEcrase();
      else if (ev === 'croasse' || ev === 'touche') audio.croassement();
      else if (ev === 'ailes') audio.battementDAiles();
      else if (ev === 'grogne' || ev === 'recule') audio.grognement();
      else if (ev === 'morsure') {
        audio.aboiement();
        rumble(1, 0.6, 300);
      } else if (ev === 'bec') {
        audio.choc(0.15);
        rumble(0.3, 0.8, 120);
      } else if (ev === 'defaite') audio.cloche(73.4, 0.4); // un glas en ré, la tonique de la musique de la défaite
      else if (ev === 'entre') audio.porte();
      else if (ev === 'curseur' || ev === 'regarde') audio.tic();
      else if (ev === 'chat') audio.cloche(392, 0.3);
    }
    // « danger » et « calme » : la bascule entre les deux musiques ; « defaite » et « chat » : la ville se tait.
    this.suivreLaMusique(avancerLaBascule(this.bascule, evenements));
  }

  /** La défaite : l'écran « Guru Meditation » passe devant, la ville attend derrière, en pause. Une seule fois par défaite. */
  private defaite(): void {
    if (this.guruLance) return;
    this.guruLance = true;
    const donnees: DonneesDuGuru = { defaites: this.etat.defaites, reprendre: 'ville' };
    audio.arreterLeVent();
    this.scene.launch('guru', donnees);
    this.scene.pause();
  }

  private dessiner(): void {
    // L'air et la neige de la puce : dans la rue seulement. Le processeur sait avant de peindre ce qu'il n'a plus à faire.
    const effet = this.etat.mode === 'marche' || this.etat.mode === 'defaite' ? this.devant.effet : null;
    if (effet) this.debutDeLEffet ??= this.etat.pas;
    const part = effet ? fondu(this.etat.pas - this.debutDeLEffet! + 1) : 0;
    this.rendu.partDeLaPuce = part;
    if (this.etat.mode === 'dialogue') this.renduDuDialogue.dessiner(this.etat, this.pixels.data);
    else if (this.etat.mode === 'piece' || this.etat.mode === 'fini') this.renduDeLaPiece.dessiner(this.etat, this.pixels.data);
    else {
      const t0 = performance.now();
      this.rendu.dessiner(this.etat, this.horloge.fraction, this.pixels.data);
      // Le temps de calcul de l'image, moyenné (le banc du relief l'affiche).
      this.tempsDeLImage = this.tempsDeLImage * 0.95 + (performance.now() - t0) * 0.05;
    }
    if (!effet) this.devant.cacher();
    else if (!this.devant.poser(effet, () => effet.dessiner(this.rendu, this.pixels.data, W, this.rendu.decalageX, part))) return this.dessiner();
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
