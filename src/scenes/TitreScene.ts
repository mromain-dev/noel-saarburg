import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { musique } from '../audio/music';
import { H, PAS, W } from '../config';
import { bayer, rgb } from '../gfx/palette';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { partir } from './partir';
import { annoncerLEcran } from './preparer';
import { indexer } from '../gfx/cycle';
import { glyphPixels } from '../gfx/glyphs';
import { pollPads } from '../input/gamepad';
import { tempsDImpact } from '../titre/lettres';
import { ECLAT, IMPACTS, LIGNES_DU_JINGLE, tempsDeLaLigne } from '../titre/minutage';
import { PRESENTE } from '../titre/neige';
import { DEBUT_DE_LA_NEIGE, NeigeQuiTient, pixelsDePresente } from '../titre/neige';
import { type TitreEnPixels, titreEnPixels } from '../titre3d/dansLeJeu';
import { DECOR } from '../titre/decorDuJeu';
import { type LettreDuLogo, RenduDuTitre } from '../titre/rendu';
import lettres from '../../assets/titre/lettres.json';
import paletteLogo from '../../assets/titre/logo.palette.json';
import paletteNebuleuse from '../../assets/titre/nebuleuse.palette.json';

/** Le morceau de la séquence titre : le jingle, puis le thème en version longue, en boucle. */
export const MORCEAU_DU_TITRE = 'infinite-mega-stars.mod';
/** Dans un jeu : le jingle seul, qui se tait à la fin. Un jeu peut donner le sien, arrangé avec un rappel de son thème. */
export const JINGLE_DU_TITRE = 'infinite-mega-stars-jingle.mod';

/** Ce qu'un jeu donne à la séquence. */
export interface DonneesDuTitre {
  /** L'écran qui suit. */
  suite?: string;
  /** Le jingle du jeu, et sa durée en lignes de partition (le jingle du studio, sans cela). */
  jingle?: string;
  lignes?: number;
  /** La ligne où « PRÉSENTE » commence à s'écrire. */
  presente?: number;
}
/** À la fin du jingle, dans un jeu, l'image s'efface en tramage vers le fond. */
const EFFACEMENT = 0.9;
const FOND = rgb('#02030c');
/** La séquence en gros pixels : son logo est plus grand, « PRÉSENTE » s'écrit plus bas. */
const PRESENTE_PLUS_BAS = 15;
/** Un appui avant qu'elle soit prête : on l'attend au plus ce temps, en secondes, puis la séquence peinte part. */
const PATIENCE = 3;
/** Quand elle arrive pendant l'attente, elle apparaît par-dessus les étoiles en ce temps. */
const APPARITION = 0.8;
/** La séquence en pixels attend un appui : ce temps après la fin du jingle, l'invite prend la place de « PRÉSENTE ». */
const AVANT_L_INVITE = 3;
const INVITE_A_CONTINUER = 'APPUIE POUR CONTINUER';
/** Dans le thème entier, le motif qui suit la fanfare : l'image y passe quand le rappel de Noël se termine. */
const APRES_LA_FANFARE = 2;

/** Les bruits du décor se posent ce temps d'avance, en secondes : ils tombent sur la musique, pas sur l'image. */
const AVANCE_DES_BRUITS = 0.12;

/** L'invite à continuer, à la place de « PRÉSENTE » : elle respire doucement, comme une veilleuse. */
function pixelsDeLInvite(t: number): { x: number; y: number; presence: number }[] {
  const x0 = Math.round((W - INVITE_A_CONTINUER.length * 6) / 2);
  const presence = 0.6 + 0.4 * Math.sin(t * 2.2);
  return [...INVITE_A_CONTINUER].flatMap((ch, i) => glyphPixels(ch).map(([gx, gy]) => ({ x: x0 + i * 6 + gx, y: PRESENTE.y + gy - 3, presence })));
}

/**
 * La séquence titre du studio (docs/titre.md) : le logo « Infinite Mega Stars » arrive lettre à lettre du fond
 * des étoiles et se cogne sur une barrière invisible, au rythme du thème du studio.
 * Une fois le logo complet, la neige tombe et tient sur les lettres ; dans un jeu, « PRÉSENTE » s'écrit dessous.
 * Avant le lancement, les étoiles dérivent et une invite clignote : il faut un geste pour avoir le son.
 * Un appui lance la séquence, un autre la relance.
 *
 * Deux images pour la même séquence, au même minutage. Dans un jeu, celle en gros pixels calculée en 3D
 * (src/titre3d/dansLeJeu.ts), si l'appareil a WebGPU et une puce assez rapide. Sinon, et sur la page à part,
 * l'image peinte de src/titre/ (testé).
 *
 * Dans un jeu, on lui donne l'écran qui suit (`suite`) : la séquence joue le jingle, s'efface à sa fin et passe la main.
 * Celle en gros pixels ne finit pas d'elle-même : le logo tourne sous la neige, sur le thème entier, jusqu'à un appui.
 * Si le son est déjà débloqué (l'intro qui repasse), elle part toute seule ; sinon, au premier appui, comme sur la page.
 * Une fois partie, un appui passe tout de suite à la suite.
 *
 * Le temps avance par pas fixes, mais se recale sur l'horloge de la musique quand elle joue :
 * les lettres doivent tomber sur les temps du morceau.
 */
export class TitreScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  /** Temps de la séquence, en secondes depuis le début de la musique. */
  t = 0;
  /** Avant le lancement. */
  attente = true;
  private tAttente = 0;
  private impactsJoues = 0;
  /** Les bruits du décor sont posés jusqu'à cet instant de la musique. */
  private bruitsPoses = 0;
  private padAvant = true;
  /** L'écran qui suit, dans un jeu ; null sur la page à part, où la séquence tourne sans fin. */
  private suite: string | null = null;
  private jingle = JINGLE_DU_TITRE;
  /** La fin de la séquence dans un jeu, en secondes ; la ligne de « PRÉSENTE ». */
  private fin = tempsDeLaLigne(LIGNES_DU_JINGLE);
  private presente: number = PRESENTE.ligne;
  private rendu!: RenduDuTitre;
  /** La neige de la fin : elle commence quand le logo est complet. */
  private neige: NeigeQuiTient | null = null;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  /** La séquence en gros pixels ; null tant qu'elle n'est pas là, ou pour toujours si l'appareil ne sait pas la jouer. */
  private enPixels: TitreEnPixels | null = null;
  /** On ne sait pas encore laquelle des deux images jouera. */
  private indecis = false;
  /** L'appui est venu pendant qu'on ne savait pas : la séquence part dès qu'on sait. Le temps déjà attendu, en secondes. */
  private presse = false;
  private tPresse = 0;
  /** La toile où se recopie l'image en pixels, posée par-dessus l'image peinte, et le temps depuis sa dernière image. */
  private toile!: Phaser.Textures.CanvasTexture;
  private devant!: Phaser.GameObjects.Image;
  private depuis = 0;
  private carreau!: HTMLCanvasElement;
  /** La séquence attend un appui pour passer à la suite (`fin` est alors posée par lui) ; la fin de son jingle, en secondes. */
  private tenue = false;
  private finDuJingle = 0;

  constructor() {
    super('titre');
  }

  init(data: DonneesDuTitre): void {
    this.suite = data?.suite ?? null;
    this.jingle = data?.jingle ?? JINGLE_DU_TITRE;
    this.fin = tempsDeLaLigne(data?.lignes ?? LIGNES_DU_JINGLE);
    this.finDuJingle = this.fin;
    this.tenue = false;
    this.presente = data?.presente ?? PRESENTE.ligne;
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.attente = true;
    this.t = 0;
    this.neige = null;
    this.tAttente = 0;
    this.padAvant = true;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('titre')) this.textures.remove('titre');
    this.surcouche = this.textures.addCanvas('titre', canvas)!;
    this.add.image(0, 0, 'titre').setOrigin(0);

    const lire = (cle: string, palette: readonly string[]) => {
      const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
      const tampon = document.createElement('canvas');
      tampon.width = source.width;
      tampon.height = source.height;
      const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(source, 0, 0);
      return indexer(tctx.getImageData(0, 0, source.width, source.height).data, source.width, source.height, palette, false);
    };
    const logo: LettreDuLogo[] = lettres.lettres.map((place) => ({ place, image: lire(`titre-${place.fichier}`, paletteLogo.palette) }));
    this.rendu = new RenduDuTitre(lire('titre-nebuleuse', paletteNebuleuse.palette), logo, this.suite ? DECOR : null);

    if (this.textures.exists('titre-pixels')) this.textures.remove('titre-pixels');
    const toile = document.createElement('canvas');
    toile.width = W;
    toile.height = H;
    // Personne ne relit cette toile : elle peut rester sur la puce graphique.
    toile.getContext('2d', { willReadFrequently: false });
    this.toile = this.textures.addCanvas('titre-pixels', toile)!;
    this.devant = this.add.image(0, 0, 'titre-pixels').setOrigin(0).setAlpha(0);
    this.carreau = document.createElement('canvas');
    this.carreau.width = this.carreau.height = 4;
    this.enPixels = null;
    this.presse = false;
    this.tPresse = 0;
    this.depuis = 0;
    this.indecis = this.suite !== null;
    if (this.indecis) {
      // L'écran a pu passer la main, ou recommencer, avant la réponse.
      const horloge = this.horloge;
      void titreEnPixels().then((titre) => {
        if (this.horloge === horloge && !horloge.arretee) this.choisir(titre);
      });
    }

    this.input.on('pointerdown', () => this.appui());
    // Une touche tenue ne compte qu'une fois : elle relancerait le logo en boucle.
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (!ev.repeat) this.appui();
    });
    // Dans un jeu : si le son tourne déjà (l'intro qui repasse), ou pour les essais automatiques, on part tout de suite.
    const essai = new URLSearchParams(window.location.search).has('test');
    if (this.suite && (essai || audio.sortie?.ctx.state === 'running')) this.lancer();
    // Dans un jeu, l'écran qui suit se prépare pendant le logo (src/core/preparation.ts).
    annoncerLEcran(this, this.suite);
    this.dessiner();
  }

  /** Un appui : sur la page à part, il lance ou relance la séquence ; dans un jeu, il passe à la suite. */
  private appui(): void {
    if (this.horloge.arretee) return;
    if (!this.suite || this.attente) this.lancer();
    else if (this.tenue && this.fin === Infinity && this.t >= tempsDeLaLigne(ECLAT)) {
      // Le logo est complet : il s'efface avec sa musique, puis la suite. Un second appui n'attend pas.
      this.fin = this.t + EFFACEMENT;
      musique.arreter(EFFACEMENT);
    } else partir(this, this.horloge, this.suite);
  }

  /** On sait enfin quelle image jouera. Un appui déjà venu lance la séquence. */
  private choisir(titre: TitreEnPixels | null): void {
    if (!this.indecis) return;
    this.indecis = false;
    this.enPixels = titre;
    if (titre) {
      titre.recommencer(-1);
      // Celle-ci glisse entre deux pas : elle se redessine à chaque image de l'écran.
      this.cadence = new Cadence(true);
      // Prête dès l'ouverture, elle est là tout de suite ; sinon, elle apparaît par-dessus les étoiles.
      this.devant.setAlpha(this.presse || this.tAttente < 0.1 ? 1 : 0);
    }
    if (this.presse) this.lancer();
  }

  /** Lance la séquence (ou la relance), avec la musique depuis le début. */
  lancer(): void {
    audio.debloquer();
    if (this.indecis) {
      this.presse = true;
      return;
    }
    this.enPixels?.recommencer(0);
    this.attente = false;
    this.t = 0;
    this.neige = null;
    this.impactsJoues = 0;
    this.bruitsPoses = 0;
    // Les bruitages enregistrés (les cloches) se chargent pendant le logo : ils seront prêts pour la fonderie et minuit.
    if (this.suite) {
      audio.precharger();
      if (DECOR.bruits) audio.preparerLesGrelots();
    }
    if (this.suite && this.enPixels) {
      this.tenue = true;
      this.fin = Infinity;
    }
    // Le jingle seul finit par un silence. Quand le logo reste, le thème entier : la même fanfare, puis la suite, en boucle.
    const entier = !this.suite || (this.tenue && this.jingle === JINGLE_DU_TITRE);
    musique.jouer(entier ? MORCEAU_DU_TITRE : this.jingle, 0.02, true);
  }

  /** Pour les essais : va au temps t de la séquence. */
  allerA(t: number): void {
    this.attente = false;
    this.indecis = false;
    this.t = t;
    this.impactsJoues = IMPACTS.filter((_, i) => tempsDImpact(i) <= t).length;
    // La neige tombée jusque-là.
    this.neige = null;
    for (let u = DEBUT_DE_LA_NEIGE; u < t; u += PAS) this.neiger();
  }

  /** Les bruits du décor (les grelots du traîneau), posés un peu d'avance sur l'horloge de la musique. */
  private sonnerLeDecor(): void {
    if (!this.suite || !DECOR.bruits) return;
    const maintenant = musique.position() ?? this.t;
    // L'image a sauté (onglet caché, essai) : on reprend d'ici, sans rattraper ce qui est passé.
    if (Math.abs(this.bruitsPoses - AVANCE_DES_BRUITS - maintenant) > 0.3) this.bruitsPoses = maintenant;
    const jusqua = maintenant + AVANCE_DES_BRUITS;
    if (jusqua <= this.bruitsPoses) return;
    // Pendant l'effacement de la fin, ils s'éteignent avec la musique.
    const reste = Math.min(1, Math.max(0, (this.fin - this.t) / EFFACEMENT));
    for (const b of DECOR.bruits(this.bruitsPoses, jusqua)) audio.grelots(b.rang, b.force * reste, b.clarte, b.cote, b.t - maintenant);
    this.bruitsPoses = jusqua;
  }

  private neiger(): void {
    this.neige ??= new NeigeQuiTient(W, H, (x, y) => this.rendu.estLettre(x, y));
    this.neige.pas();
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => this.pas());
    this.depuis += delta / 1000;
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private pas(): void {
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.appui();
    this.padAvant = appui;
    if (this.horloge.arretee) return;
    if (this.enPixels && this.devant.alpha < 1) this.devant.setAlpha(Math.min(1, this.devant.alpha + PAS / APPARITION));
    if (this.attente) {
      this.tAttente += PAS;
      if (this.presse && (this.tPresse += PAS) > PATIENCE) this.choisir(null);
      return;
    }
    this.t += PAS;
    // La musique mène : si son horloge s'écarte, l'image la rejoint.
    const position = musique.position();
    if (position !== null && Math.abs(position - this.t) > 0.06) this.t = position;
    // Après le rappel de Noël, le thème du studio reprend là où la fanfare l'avait laissé.
    if (this.tenue && this.fin === Infinity && this.t >= this.finDuJingle && musique.courant === this.jingle) musique.enchainer(MORCEAU_DU_TITRE, 0.3, APRES_LA_FANFARE, this.t);
    if (this.t >= DEBUT_DE_LA_NEIGE && !this.enPixels) this.neiger();
    // Le bruit de chaque choc sur la barrière. Si l'image a sauté loin en avant (onglet caché), les chocs passés ne sonnent plus.
    while (this.impactsJoues < IMPACTS.length && this.t >= tempsDImpact(this.impactsJoues)) {
      if (this.t - tempsDImpact(this.impactsJoues) <= 0.5) audio.barriere(this.impactsJoues === IMPACTS.length - 1 ? 1 : this.impactsJoues >= 8 ? 0.35 : 0.5);
      this.impactsJoues++;
    }
    this.sonnerLeDecor();
    if (this.suite && this.t >= this.fin) partir(this, this.horloge, this.suite);
  }

  private dessiner(): void {
    // Le navigateur a repris la puce graphique : la séquence peinte continue, au même instant.
    if (this.enPixels?.perdu) {
      this.enPixels = null;
      this.devant.setAlpha(0);
    }
    // Dans un jeu, la fin du jingle : tout s'efface, pixel par pixel.
    const reste = this.suite && !this.attente ? Math.min(1, Math.max(0, (this.fin - this.t) / EFFACEMENT)) : 1;
    if (this.enPixels) {
      this.dessinerEnPixels(this.enPixels, reste);
      if (this.devant.alpha === 1) return;
    }
    const d = this.pixels.data;
    this.rendu.dessiner(this.attente ? this.tAttente : this.t, d, this.attente, this.attente ? null : this.neige, this.suite ? this.presente : null, !this.presse && !this.enPixels);
    if (reste < 1) {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (bayer(x, y) < reste) continue;
          const i = (y * W + x) * 4;
          d[i] = FOND[0];
          d[i + 1] = FOND[1];
          d[i + 2] = FOND[2];
        }
      }
    }
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }

  /** L'image calculée en 3D, recopiée telle quelle, puis « PRÉSENTE » et l'effacement de la fin. */
  private dessinerEnPixels(titre: TitreEnPixels, reste: number): void {
    // Le déroulé avance par pas fixes ; l'image, elle, glisse entre deux pas.
    const t = this.attente ? -1 : this.t + this.horloge.fraction * PAS;
    titre.dessiner(t, this.depuis);
    this.depuis = 0;
    const ctx = this.toile.context;
    ctx.globalAlpha = 1;
    ctx.drawImage(titre.image, 0, 0);
    if (!this.attente) {
      const invite = this.tenue && t > this.finDuJingle + AVANT_L_INVITE;
      const mot = invite ? pixelsDeLInvite(t) : pixelsDePresente(t, this.presente);
      // L'ombre d'un pixel d'abord, puis les lettres.
      for (const [teinte, d] of [['#02030c', 1], ['#eeeeff', 0]] as const) {
        ctx.fillStyle = teinte;
        for (const p of mot) {
          ctx.globalAlpha = p.presence;
          ctx.fillRect(p.x + d, p.y + PRESENTE_PLUS_BAS + d, 1, 1);
        }
      }
    }
    if (reste < 1) {
      ctx.globalAlpha = 1;
      // La trame de l'effacement, un carreau de 4 × 4 répété sur toute l'image.
      const carreau = this.carreau.getContext('2d')!;
      carreau.clearRect(0, 0, 4, 4);
      carreau.fillStyle = '#02030c';
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (bayer(x, y) >= reste) carreau.fillRect(x, y, 1, 1);
      ctx.fillStyle = ctx.createPattern(this.carreau, 'repeat')!;
      ctx.fillRect(0, 0, W, H);
    }
    this.toile.refresh();
  }
}
