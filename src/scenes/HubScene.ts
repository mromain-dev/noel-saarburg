import * as Phaser from 'phaser';
import { H, PAS, W } from '../config';
import { generateur } from '../core/hasard';
import { Cadence } from '../core/cadence';
import { PasFixe } from '../core/pasFixe';
import { partir } from './partir';
import { glyphPixels } from '../gfx/glyphs';
import { pollPads } from '../input/gamepad';

/** Le texte de l'écran d'attente. */
export const A_SUIVRE = 'À SUIVRE';

/** Un appui ne compte qu'après trois secondes : on ne quitte pas l'écran sans l'avoir vu. */
const ATTENTE = 150;

/**
 * L'écran « À suivre » : un écran noir, « À suivre », la neige qui tombe. Depuis le 20 décembre 2026, la halte « fin » joue
 * le générique (src/scenes/fil.ts) ; cet écran reste celui d'une halte sans écran, par sécurité. Un appui ramène à l'écran titre,
 * où CONTINUER reprend la partie gardée.
 */
export class HubScene extends Phaser.Scene {
  private horloge = new PasFixe(PAS);
  /** Ne redessine que si un pas a été joué (src/core/cadence.ts). */
  private cadence = new Cadence();
  private pas = 0;
  private padAvant = false;
  private ctx!: CanvasRenderingContext2D;
  private pixels!: ImageData;
  private surcouche!: Phaser.Textures.CanvasTexture;
  private readonly flocons = (() => {
    const hasard = generateur(25121986);
    return Array.from({ length: 80 }, () => ({ x: hasard() * W, y: hasard() * H, vitesse: 10 + hasard() * 20, gros: hasard() < 0.2 }));
  })();

  constructor() {
    super('hub');
  }

  create(): void {
    this.horloge = new PasFixe(PAS);
    this.cadence = new Cadence();
    this.pas = 0;
    this.padAvant = false;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    this.pixels = this.ctx.createImageData(W, H);
    if (this.textures.exists('hub')) this.textures.remove('hub');
    this.surcouche = this.textures.addCanvas('hub', canvas)!;
    this.add.image(0, 0, 'hub').setOrigin(0);
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (!ev.repeat) this.appui();
    });
    this.input.on('pointerdown', () => this.appui());
  }

  private appui(): void {
    if (this.pas >= ATTENTE) partir(this, this.horloge, 'menu');
  }

  update(_time: number, delta: number): void {
    const pas = this.horloge.avancer(delta / 1000, () => {
      this.pas++;
      const pad = pollPads();
      const appui = pad.south || pad.east || pad.start;
      if (appui && !this.padAvant) this.appui();
      this.padAvant = appui;
    });
    this.cadence.image(pas, delta, () => this.dessiner());
  }

  private dessiner(): void {
    const d = this.pixels.data;
    const poser = (x: number, y: number, r: number, g: number, b: number) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const o = (y * W + x) * 4;
      d[o] = r;
      d[o + 1] = g;
      d[o + 2] = b;
      d[o + 3] = 255;
    };
    for (let i = 0; i < W * H; i++) {
      d[i * 4] = 6;
      d[i * 4 + 1] = 4;
      d[i * 4 + 2] = 12;
      d[i * 4 + 3] = 255;
    }
    const t = this.pas / 50;
    for (const f of this.flocons) {
      const x = Math.floor((f.x + Math.sin(t + f.y) * 4 + W) % W);
      const y = Math.floor((f.y + t * f.vitesse) % H);
      poser(x, y, 238, 238, 255);
      if (f.gros) poser(x + 1, y, 238, 238, 255);
    }
    // « À suivre », en or, deux fois plus grand que la police, qui apparaît doucement.
    const x0 = Math.floor((W - A_SUIVRE.length * 12) / 2);
    const y0 = Math.floor(H / 2) - 12;
    const part = Math.min(1, this.pas / 100);
    [...A_SUIVRE].forEach((ch, i) => {
      for (const [gx, gy] of glyphPixels(ch)) {
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          const x = x0 + i * 12 + gx * 2 + dx;
          const y = y0 + gy * 2 + dy;
          if (((x * 7 + y * 13) % 16) / 16 < part) poser(x, y, 255, 204, 68);
        }
      }
    });
    this.ctx.putImageData(this.pixels, 0, 0);
    this.surcouche.refresh();
  }
}
