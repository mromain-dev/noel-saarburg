import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import type { Copper } from '../gfx/copper';
import { EcranAnime, indexer } from '../gfx/cycle';
import { bayer, rgb } from '../gfx/palette';
import { pollPads } from '../input/gamepad';
import { CARREAUX, CARREAU_CENTRAL, dansRect } from '../ouverture/carreaux';
import { copperDeLaFenetre, cyclesDeLaFenetre } from '../ouverture/cycles';
import { BORD, GIVRE_BLANC, GIVRE_BLEU, GIVRE_CLAIR, SANS, bruit, clair, distanceAuCoin, etatGivre } from '../ouverture/givre';
import { Neige, pixelLibre } from '../ouverture/neige';
import { HAUTEUR_PORTEUR, TRAJET, etatDuPorteur, pixelsDuPorteur } from '../ouverture/porteur';
import {
  EMPREINTE,
  FIN_SEQUENCE,
  TEMPS,
  empreinteVisible,
  givreAuTemps,
  imageDuReflet,
  presenceDuGarcon,
  presenceDuReflet,
} from '../ouverture/sequence';
import garcon from '../../assets/ouverture/garcon.json';
import palette from '../../assets/ouverture/saarburg.palette.json';
import reflet1 from '../../assets/ouverture/reflet-1.json';
import reflet2 from '../../assets/ouverture/reflet-2.json';
import reflet3 from '../../assets/ouverture/reflet-3.json';
import reflet4 from '../../assets/ouverture/reflet-4.json';

const REFLETS = [reflet1, reflet2, reflet3, reflet4];

/** Une image posée à l'écran (garçon, reflet), lue une fois pour être tramée pixel par pixel. */
interface Calque {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
  pixels: Uint8ClampedArray;
}

type Poser = (x: number, y: number, c: readonly [number, number, number]) => void;

/** Opacité d'un pixel de reflet selon sa clarté : le clair se reflète, le sombre laisse voir à travers. */
function opaciteDuReflet(r: number, g: number, b: number): number {
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  if (l < 110) return 0.15;
  if (l < 155) return 0.45;
  if (l < 200) return 0.9;
  return 1;
}

/**
 * Séquence d'ouverture (voir docs/ouverture.md) :
 *   1. le givre recule, carreau par carreau, et découvre Saarburg ; la neige tombe ;
 *   2. le porteur de sapin sort de derrière le montant et traverse le pont ;
 *   3. le garçon apparaît devant la fenêtre, la main sur la vitre ;
 *   4. le porteur lève la tête, une cloche sonne au loin ; dans la vitre, le reflet du garçon ferme les yeux,
 *      puis les rouvre avec un léger sourire ;
 *   5. le garçon s'efface, l'empreinte de sa main reste dans la buée ;
 *   6. le givre revient et recouvre tout.
 * Un appui saute à la fin ; un appui à la fin relance l'intro depuis l'écran du studio.
 */

const BLANC = rgb(GIVRE_BLANC);
const LILAS = rgb(GIVRE_CLAIR);
const BLEU = rgb(GIVRE_BLEU);

/** Le grand carreau du centre, où est le pont. Le porteur n'en sort pas (les montants le cachent). */
const CARREAU_DU_PONT = CARREAU_CENTRAL;

export class OuvertureScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  private neige = new Neige();
  /** Temps de la séquence, en secondes, compté en pas fixes. */
  t = 0;
  private clocheSonnee = false;
  private padAvant = false;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  /** Le décor, en couleurs indexées : la cascade coule, les lumières clignotent (cycle de couleurs, copper). */
  private decor!: EcranAnime;
  private copper!: Copper;
  private garcon!: Calque;
  private reflets: Calque[] = [];
  private couleursPorteur = new Map<string, [number, number, number]>();

  constructor() {
    super('ouverture');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.neige = new Neige();
    this.t = 0;
    this.clocheSonnee = false;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('surcouche')) this.textures.remove('surcouche');
    this.surcouche = this.textures.addCanvas('surcouche', canvas)!;
    this.add.image(0, 0, 'surcouche').setOrigin(0);

    // Le décor, lu une fois et indexé sur la palette de l'écran : il est redessiné à chaque image.
    const fond = this.calque('saarburg-vide', { x: 0, y: 0, largeur: W, hauteur: H });
    const image = indexer(fond.pixels, W, H, palette.palette, false);
    this.decor = new EcranAnime(image, cyclesDeLaFenetre(image));
    this.copper = copperDeLaFenetre(palette.palette);

    // Les pixels du garçon et de ses reflets, lus une fois, pour les faire apparaître par tramage.
    this.garcon = this.calque('garcon', garcon);
    this.reflets = REFLETS.map((r, i) => this.calque(`reflet-${i}`, r));

    this.input.on('pointerdown', () => this.geste());
    this.input.keyboard?.on('keydown', () => this.geste());
    this.dessiner();
  }

  private calque(cle: string, place: { x: number; y: number; largeur: number; hauteur: number }): Calque {
    const source = this.textures.get(cle).getSourceImage() as HTMLImageElement;
    const tampon = document.createElement('canvas');
    tampon.width = place.largeur;
    tampon.height = place.hauteur;
    const tctx = tampon.getContext('2d', { willReadFrequently: true })!;
    tctx.drawImage(source, 0, 0);
    return { ...place, pixels: tctx.getImageData(0, 0, place.largeur, place.hauteur).data };
  }

  /**
   * Pose un calque pixel par pixel : un pixel n'apparaît que si son seuil de tramage est sous `part`,
   * multiplié par son opacité propre (1 par défaut).
   */
  private poserCalque(
    c: Calque,
    part: number,
    dans: (x: number, y: number) => boolean,
    poser: Poser,
    opacite: (r: number, g: number, b: number) => number = () => 1,
  ): void {
    const g = c.pixels;
    for (let j = 0; j < c.hauteur; j++) {
      const y = c.y + j;
      if (y >= H) break;
      for (let i = 0; i < c.largeur; i++) {
        const k = (j * c.largeur + i) * 4;
        if (!g[k + 3]) continue;
        const x = c.x + i;
        if (bayer(x, y) >= part * opacite(g[k], g[k + 1], g[k + 2]) || !dans(x, y)) continue;
        poser(x, y, [g[k], g[k + 1], g[k + 2]]);
      }
    }
  }

  private geste(): void {
    if (this.t < FIN_SEQUENCE) {
      this.t = FIN_SEQUENCE;
      this.clocheSonnee = true;
    } else {
      this.scene.start('studio');
    }
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  private pas(): void {
    this.t += PAS;
    this.neige.pas();
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.geste();
    this.padAvant = appui;
    if (!this.clocheSonnee && this.t >= TEMPS.cloche) {
      this.clocheSonnee = true;
      audio.cloche();
    }
    // L'intro tourne en boucle, comme celles des jeux de l'époque.
    if (this.t >= FIN_SEQUENCE + 3) this.scene.start('studio');
  }

  private couleur(hex: string): [number, number, number] {
    let c = this.couleursPorteur.get(hex);
    if (!c) {
      c = rgb(hex);
      this.couleursPorteur.set(hex, c);
    }
    return c;
  }

  private dessiner(): void {
    const d = this.pixels.data;
    const t = this.t;
    // Le décor d'abord, avec ses couleurs qui tournent ; le reste se pose par-dessus.
    this.decor.rendre(t, d, this.copper);
    const poser = (x: number, y: number, c: readonly [number, number, number]) => {
      const i = (y * W + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = 255;
    };

    // Le porteur de sapin, sur le pont, caché par les montants hors du carreau.
    const porteur = etatDuPorteur(t, TEMPS.porteur, TEMPS.regard);
    if (t >= TEMPS.porteur) {
      const haut = TRAJET.sol - (HAUTEUR_PORTEUR - 1);
      for (const p of pixelsDuPorteur(porteur.pose, porteur.image)) {
        const x = porteur.x + p.x;
        const y = haut + p.y;
        if (dansRect(CARREAU_DU_PONT, x, y)) poser(x, y, this.couleur(p.couleur));
      }
    }

    // La neige, derrière la vitre.
    for (const f of this.neige.flocons) {
      const { x, y } = this.neige.position(f);
      if (x < 0 || x >= W || y < 0 || y >= H || !pixelLibre(x, y)) continue;
      poser(x, y, f.plan ? BLANC : LILAS);
    }

    // L'empreinte de la main, en buée sur la vitre.
    if (empreinteVisible(t)) {
      EMPREINTE.forme.forEach((ligne, j) => {
        [...ligne].forEach((k, i) => {
          if (k !== 'x') return;
          const x = EMPREINTE.x + i;
          const y = EMPREINTE.y + j;
          if (clair(x, y, 0.55)) poser(x, y, bruit(x, y) < 0.3 ? BLANC : LILAS);
        });
      });
    }

    // Le givre sur les carreaux.
    for (const c of CARREAUX) {
      const niveau = givreAuTemps(c.ordre, t);
      if (niveau <= 0) continue;
      for (let y = c.y; y < c.y + c.h; y++) {
        for (let x = c.x; x < c.x + c.w; x++) {
          const etat = etatGivre(c, x, y, niveau);
          if (etat === SANS) continue;
          if (etat === BORD) {
            poser(x, y, clair(x, y, 0.5) ? BLANC : LILAS);
            continue;
          }
          // Givre translucide : un pixel sur deux ou trois laisse voir la ville, davantage quand il fond.
          const dist = distanceAuCoin(c, x, y);
          const densite = 0.35 + 0.5 * niveau + 0.3 * (1 - dist) + 0.15 * (bruit(x, y) - 0.5);
          if (!clair(x, y, densite)) continue;
          const n = bruit(x * 3 + 1, y * 7 + 2);
          poser(x, y, n < 0.12 ? BLANC : n < 0.62 ? LILAS : BLEU);
        }
      }
    }

    // Le reflet de son visage dans la vitre, seulement sur le verre, jamais sur les montants.
    // Comme un vrai reflet, ce qui est clair se reflète fort (bonnet, peau) et ce qui est sombre presque pas :
    // les yeux et la bouche apparaissent en creux, et le visage se lit.
    const image = imageDuReflet(t);
    if (image >= 0) this.poserCalque(this.reflets[image], presenceDuReflet(t), pixelLibre, poser, opaciteDuReflet);

    // Le garçon, dans la pièce, devant la vitre : il apparaît et s'efface pixel par pixel.
    const presence = presenceDuGarcon(t);
    if (presence > 0) this.poserCalque(this.garcon, presence, () => true, poser);

    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
