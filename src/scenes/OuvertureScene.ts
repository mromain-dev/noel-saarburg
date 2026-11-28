import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { H, PAS, W } from '../config';
import { PasFixe } from '../core/pasFixe';
import { rgb } from '../gfx/palette';
import { pollPads } from '../input/gamepad';
import { CARREAUX, ORDRE_MAX } from '../ouverture/carreaux';
import { BORD, SANS, bruit, clair, distanceAuCoin, etatGivre, niveauGivre } from '../ouverture/givre';
import { Neige, pixelLibre } from '../ouverture/neige';

/**
 * Séquence d'ouverture, premiers temps (voir docs/ouverture.md) :
 *   1. tous les carreaux sont givrés ; le givre recule, carreau par carreau, et découvre Saarburg ;
 *   2. la neige tombe derrière la vitre ;
 *   puis une cloche sonne au loin (si le son est débloqué).
 * Les temps suivants (l'adulte sur le pont, le garçon qui apparaît, l'empreinte de la main)
 * attendent le décor sans l'enfant et les personnages dessinés à part.
 *
 * Un appui (touche, toucher, bouton de manette) saute à la fin du dégivrage, puis relance la séquence.
 */

const BLANC = rgb('#eeeeff');
const LILAS = rgb('#9988dd');
const BLEU = rgb('#7788cc');

export const FIN_DEGIVRAGE = 1 + ORDRE_MAX * 0.9 + 2.4;
const CLOCHE_A = FIN_DEGIVRAGE + 1;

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

  constructor() {
    super('ouverture');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.neige = new Neige();
    this.t = 0;
    this.clocheSonnee = false;

    this.add.image(0, 0, 'saarburg').setOrigin(0);

    // Givre et neige sont dessinés pixel par pixel sur une image transparente posée par-dessus le décor.
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d')!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('surcouche')) this.textures.remove('surcouche');
    this.surcouche = this.textures.addCanvas('surcouche', canvas)!;
    this.add.image(0, 0, 'surcouche').setOrigin(0);

    this.input.on('pointerdown', () => this.geste());
    this.input.keyboard?.on('keydown', () => this.geste());
    this.dessiner();
  }

  private geste(): void {
    if (this.t < FIN_DEGIVRAGE) {
      this.t = FIN_DEGIVRAGE;
    } else {
      this.t = 0;
      this.clocheSonnee = false;
    }
  }

  update(_time: number, delta: number): void {
    this.horloge.avancer(delta / 1000, () => this.pas());
    this.dessiner();
  }

  /** Un pas de logique, 50 fois par seconde. */
  private pas(): void {
    this.t += PAS;
    this.neige.pas();
    const pad = pollPads();
    const appui = pad.south || pad.east || pad.start;
    if (appui && !this.padAvant) this.geste();
    this.padAvant = appui;
    if (!this.clocheSonnee && this.t >= CLOCHE_A) {
      this.clocheSonnee = true;
      audio.cloche();
    }
  }

  private dessiner(): void {
    const d = this.pixels.data;
    d.fill(0);
    const poser = (x: number, y: number, c: [number, number, number]) => {
      const i = (y * W + x) * 4;
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = 255;
    };

    if (this.t < FIN_DEGIVRAGE) {
      for (const c of CARREAUX) {
        const niveau = niveauGivre(c.ordre, this.t);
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
    }

    for (const f of this.neige.flocons) {
      const { x, y } = this.neige.position(f);
      if (x < 0 || x >= W || y < 0 || y >= H || !pixelLibre(x, y)) continue;
      if (d[(y * W + x) * 4 + 3]) continue; // derrière le givre, on ne voit pas la neige
      poser(x, y, f.plan ? BLANC : LILAS);
    }

    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
