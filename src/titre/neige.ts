import { generateur } from '../core/hasard';
import { W } from '../config';
import { glyphPixels } from '../gfx/glyphs';
import { ECLAT, tempsDeLaLigne } from './minutage';

/**
 * La fin de la séquence titre du studio : une fois le logo complet, la neige tombe et tient sur le dessus des lettres,
 * puis le mot « PRÉSENTE » s'écrit sous le logo, lettre par lettre, sur les croches de la musique.
 */

/** La neige commence un peu après l'éclat du dernier S. */
export const DEBUT_DE_LA_NEIGE = tempsDeLaLigne(ECLAT) + 0.7;

export const PRESENTE = {
  texte: 'PRÉSENTE',
  /** La ligne de partition de la première lettre (sans rappel), puis une lettre toutes les deux lignes (une croche). */
  ligne: 100,
  ecart: 2,
  /** Chaque lettre apparaît en tramage, en un instant. */
  apparition: 0.18,
  /** Le haut des lettres, sous le logo, et le pas d'une lettre à la suivante (des lettres espacées). */
  y: 229,
  pas: 10,
} as const;

/** Le moment où la lettre numéro i de « PRÉSENTE » commence à apparaître ; `ligne` : la ligne de la première lettre. */
export const tempsDeLaLettre = (i: number, ligne: number = PRESENTE.ligne) => tempsDeLaLigne(ligne + i * PRESENTE.ecart);

/**
 * Les pixels de « PRÉSENTE » au temps t : chaque lettre avec sa présence, de 0 à 1 (tramage).
 * `ligne` : la ligne de partition de la première lettre (un jeu qui ajoute un rappel de son thème l'écrit pendant le rappel).
 */
export function pixelsDePresente(t: number, ligne: number = PRESENTE.ligne): { x: number; y: number; presence: number }[] {
  const lettres = [...PRESENTE.texte];
  const x0 = Math.round((W - ((lettres.length - 1) * PRESENTE.pas + 5)) / 2);
  const out: { x: number; y: number; presence: number }[] = [];
  lettres.forEach((ch, i) => {
    const presence = Math.min(1, (t - tempsDeLaLettre(i, ligne)) / PRESENTE.apparition);
    if (presence <= 0) return;
    // La lettre commence trois lignes sous le haut de sa case (les accents sont au-dessus).
    for (const [gx, gy] of glyphPixels(ch)) out.push({ x: x0 + i * PRESENTE.pas + gx, y: PRESENTE.y + gy - 3, presence });
  });
  return out;
}

interface Flocon {
  x: number;
  y: number;
  vy: number;
  phase: number;
}

/** Un tas ne monte pas à plus de trois pixels au-dessus de la lettre qu'il recouvre. */
export const TAS_MAX = 3;

/**
 * Neige qui tient (reprise de l'ancien écran du studio) : les flocons tombent du haut de l'écran et s'arrêtent
 * sur le dessus des lettres, où ils s'accumulent en petits tas. Elle avance d'un pas à chaque appel de `pas()`.
 */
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
    nombre = 320,
    graine = 1979,
  ) {
    this.posee = new Uint8Array(w * h);
    this.hasard = generateur(graine);
    // Tous partent d'au-dessus de l'écran : la neige arrive, elle n'est pas déjà là.
    for (let i = 0; i < nombre; i++) this.flocons.push(this.nouveau(120));
  }

  private nouveau(marge: number): Flocon {
    return {
      x: this.hasard() * this.w,
      y: -1 - this.hasard() * marge,
      vy: 0.5 + this.hasard() * 0.7,
      phase: this.hasard() * Math.PI * 2,
    };
  }

  private plein(x: number, y: number): boolean {
    if (x < 0 || x >= this.w || y >= this.h) return true;
    if (y < 0) return false;
    return this.obstacle(x, y) || this.posee[y * this.w + x] === 1;
  }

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
        this.flocons[i] = this.nouveau(30);
        return;
      }
      f.y += f.vy;
      if (f.y >= this.h) this.flocons[i] = this.nouveau(30);
    });
  }

  position(f: Flocon): { x: number; y: number } {
    return { x: Math.round(f.x + Math.sin(this.temps * 1.1 + f.phase) * 1.5), y: Math.round(f.y) };
  }

  /** Vrai pour un flocon proche (rapide, blanc) ; les lents sont plus loin, plus pâles. */
  proche(f: Flocon): boolean {
    return f.vy > 0.85;
  }

  /** Nombre de pixels de neige posée. */
  get total(): number {
    let n = 0;
    for (const v of this.posee) n += v;
    return n;
  }
}
