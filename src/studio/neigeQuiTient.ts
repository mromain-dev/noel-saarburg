import { generateur } from '../ouverture/neige';

/**
 * Neige qui tient : les flocons tombent sur l'écran du studio et s'arrêtent sur le dessus des lettres,
 * où ils s'accumulent en petits tas (trois pixels au plus au-dessus d'une lettre).
 */

interface Flocon {
  x: number;
  y: number;
  vy: number;
  phase: number;
}

export const TAS_MAX = 3;

export class NeigeQuiTient {
  readonly flocons: Flocon[] = [];
  /** Pixels de neige posée (1) sur l'écran, ligne par ligne. */
  readonly posee: Uint8Array;
  private readonly hasard: () => number;
  private temps = 0;

  constructor(
    private readonly w: number,
    private readonly h: number,
    private readonly obstacle: (x: number, y: number) => boolean,
    nombre = 140,
    graine = 1979,
  ) {
    this.posee = new Uint8Array(w * h);
    this.hasard = generateur(graine);
    for (let i = 0; i < nombre; i++) this.flocons.push(this.nouveau(true));
  }

  private nouveau(partout: boolean): Flocon {
    return {
      x: this.hasard() * this.w,
      y: partout ? this.hasard() * this.h : -1 - this.hasard() * 30,
      vy: 0.3 + this.hasard() * 0.4,
      phase: this.hasard() * Math.PI * 2,
    };
  }

  private plein(x: number, y: number): boolean {
    if (x < 0 || x >= this.w || y >= this.h) return true;
    if (y < 0) return false;
    return this.obstacle(x, y) || this.posee[y * this.w + x] === 1;
  }

  /** Un tas ne monte pas à plus de TAS_MAX pixels au-dessus de la lettre qu'il recouvre. */
  private peutPoser(x: number, y: number): boolean {
    for (let k = 1; k <= TAS_MAX; k++) if (this.obstacle(x, y + k)) return true;
    return false;
  }

  /** Un pas de 1/50 de seconde. */
  pas(): void {
    this.temps += 1 / 50;
    this.flocons.forEach((f, i) => {
      const { x, y } = this.position(f);
      const ny = Math.round(f.y + f.vy);
      if (ny > y && this.plein(x, ny)) {
        if (y >= 0 && x >= 0 && x < this.w && this.peutPoser(x, y) && !this.plein(x, y)) this.posee[y * this.w + x] = 1;
        this.flocons[i] = this.nouveau(false);
        return;
      }
      f.y += f.vy;
      if (f.y >= this.h) this.flocons[i] = this.nouveau(false);
    });
  }

  position(f: Flocon): { x: number; y: number } {
    return { x: Math.round(f.x + Math.sin(this.temps * 1.1 + f.phase) * 1.5), y: Math.round(f.y) };
  }

  /** Nombre de pixels de neige posée. */
  get total(): number {
    let n = 0;
    for (const v of this.posee) n += v;
    return n;
  }
}
