/**
 * Les noyaux : les boucles les plus chaudes du jeu, écrites en C et compilées en WebAssembly (`npm run noyaux`), quatre nombres
 * à la fois (SIMD). L'assembleur d'aujourd'hui : on écrit le jeu en TypeScript, et seulement la boucle qui compte au plus près du processeur.
 *
 * La règle : un noyau n'est qu'un raccourci. Le même calcul existe en TypeScript, c'est la référence et le secours : si le navigateur
 * ne sait pas ouvrir le noyau, le jeu tourne quand même, à la même image. Voir docs/moteur.md, « Les noyaux ».
 */

/** Où un calcul range ses tableaux : bout à bout dans la mémoire d'un noyau, ou, sans noyau, dans des tableaux ordinaires. */
export class Memoire {
  private readonly tampon: ArrayBuffer | null;
  private place: number;

  /** `tampon` : la mémoire où ranger, à partir de `place` ; sans elle, des tableaux ordinaires. */
  constructor(tampon: ArrayBuffer | null = null, place = 0) {
    this.tampon = tampon;
    this.place = place;
  }

  /** `octets` de plus, à une adresse multiple de 16 (quatre nombres se lisent alors d'un coup). */
  private prendre(octets: number): number {
    const ou = (this.place + 15) & ~15;
    this.place = ou + octets;
    if (this.tampon && this.place > this.tampon.byteLength) throw new RangeError('La mémoire du noyau est trop petite.');
    return ou;
  }

  octets(n: number): Uint8Array {
    return this.tampon ? new Uint8Array(this.tampon, this.prendre(n), n) : new Uint8Array(n);
  }
  signes(n: number): Int8Array {
    return this.tampon ? new Int8Array(this.tampon, this.prendre(n), n) : new Int8Array(n);
  }
  courts(n: number): Int16Array {
    return this.tampon ? new Int16Array(this.tampon, this.prendre(2 * n), n) : new Int16Array(n);
  }
  entiers(n: number): Int32Array {
    return this.tampon ? new Int32Array(this.tampon, this.prendre(4 * n), n) : new Int32Array(n);
  }
  virgules(n: number): Float32Array {
    return this.tampon ? new Float32Array(this.tampon, this.prendre(4 * n), n) : new Float32Array(n);
  }
  /** Des nombres à virgule de 64 bits, ceux de JavaScript. */
  doubles(n: number): Float64Array {
    return this.tampon ? new Float64Array(this.tampon, this.prendre(8 * n), n) : new Float64Array(n);
  }
}

export interface Noyau {
  /** La mémoire du noyau, où ranger ses tableaux : leur `byteOffset` est leur adresse. Elle ne grandit jamais. */
  readonly memoire: Memoire;
  readonly tampon: ArrayBuffer;
  /** Les fonctions du noyau, par leur nom. */
  readonly appeler: Readonly<Record<string, (...n: number[]) => number>>;
}

/** `actifs` à faux : tout se calcule en TypeScript (l'adresse terminée par « ?sansnoyau », les essais, pour comparer). */
export const NOYAUX = { actifs: true };

const PAGE = 65536;
/** Les noyaux déjà compilés ; null : ce navigateur ne sait pas. */
const modules = new Map<string, WebAssembly.Module | null>();

function compiler(code: string): WebAssembly.Module | null {
  let m = modules.get(code);
  if (m === undefined) {
    try {
      m = new WebAssembly.Module(Uint8Array.from(atob(code), (c) => c.charCodeAt(0)));
    } catch {
      m = null;
    }
    modules.set(code, m);
  }
  return m;
}

/** Ouvre un noyau avec `octets` de mémoire pour ses tableaux ; null si le navigateur ne sait pas : l'appelant calcule alors en TypeScript. */
export function ouvrirLeNoyau(code: string, octets: number): Noyau | null {
  if (!NOYAUX.actifs || typeof WebAssembly === 'undefined') return null;
  const module = compiler(code);
  if (!module) return null;
  try {
    const pages = Math.ceil(octets / PAGE) + 2;
    const memory = new WebAssembly.Memory({ initial: pages, maximum: pages });
    const appeler = new WebAssembly.Instance(module, { env: { memory } }).exports as unknown as Noyau['appeler'];
    return { memoire: new Memoire(memory.buffer, appeler.libre()), tampon: memory.buffer, appeler };
  } catch {
    return null;
  }
}
