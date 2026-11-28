import { CARREAUX, GARCON, dansRect } from './carreaux';

/**
 * Flocons derrière la vitre : ils ne tombent que dans les carreaux (jamais sur les montants),
 * et pas devant le garçon. Le hasard vient d'un générateur à graine, pour que la séquence
 * soit toujours la même et se teste.
 */

export interface Flocon {
  x: number;
  y: number;
  vy: number;
  phase: number;
  /** 0 : petit flocon lointain, 1 : flocon plus proche, plus rapide. */
  plan: 0 | 1;
}

export function generateur(graine: number): () => number {
  let s = graine >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

export function pixelLibre(x: number, y: number): boolean {
  if (dansRect(GARCON, x, y)) return false;
  return CARREAUX.some((c) => dansRect(c, x, y));
}

export class Neige {
  readonly flocons: Flocon[] = [];
  private readonly hasard: () => number;
  private temps = 0;

  constructor(nombre = 90, graine = 1225) {
    this.hasard = generateur(graine);
    for (let i = 0; i < nombre; i++) this.flocons.push(this.nouveau(true));
  }

  private nouveau(partout: boolean): Flocon {
    const plan = this.hasard() < 0.3 ? 1 : 0;
    return {
      x: this.hasard() * 320,
      y: partout ? this.hasard() * 256 : -2 - this.hasard() * 20,
      vy: plan ? 0.55 + this.hasard() * 0.25 : 0.25 + this.hasard() * 0.2,
      phase: this.hasard() * Math.PI * 2,
      plan,
    };
  }

  /** Un pas de 1/50 de seconde. */
  pas(): void {
    this.temps += 1 / 50;
    this.flocons.forEach((f, i) => {
      f.y += f.vy;
      if (f.y > 256) this.flocons[i] = this.nouveau(false);
    });
  }

  /** Position affichée d'un flocon : il oscille un peu de gauche à droite en tombant. */
  position(f: Flocon): { x: number; y: number } {
    const x = Math.round(f.x + Math.sin(this.temps * 1.3 + f.phase) * (f.plan ? 2.5 : 1.5));
    return { x, y: Math.round(f.y) };
  }
}
