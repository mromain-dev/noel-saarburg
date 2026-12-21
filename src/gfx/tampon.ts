import type { Rgb } from './copper';

/**
 * Écrire vite dans l'image : un pixel en une fois (32 bits) au lieu de quatre octets, à l'image près.
 * L'image du jeu est un tampon RGBA ; vue par mots de 32 bits, un pixel s'écrit d'un seul coup.
 * Les octets d'un mot sont rangés du plus faible au plus fort (rouge, vert, bleu, opacité), comme sur tous les
 * processeurs où le jeu tourne (x86, ARM) ; la route écrit déjà ainsi (src/route/rendu.ts).
 *
 * Les mots sont lus comme des entiers avec signe (`Int32Array`) : un pixel opaque (opacité 255) est alors un petit nombre
 * négatif, que le navigateur garde tel quel. Lu sans signe, il dépasse deux milliards : tant que la fonction n'est pas tout à
 * fait compilée, le navigateur l'emballe à chaque lecture, puis le jette (50 Mo par seconde sur le fond du logo du studio).
 */

const vues = new WeakMap<object, Int32Array | null>();

/** La même image, vue par pixels de 32 bits ; null si le tampon ne s'y prête pas (il ne commence pas sur un mot). */
export function vue32(sortie: Uint8ClampedArray | Uint8Array): Int32Array | null {
  let v = vues.get(sortie);
  if (v === undefined) {
    v = sortie.byteOffset % 4 === 0 && sortie.byteLength % 4 === 0 ? new Int32Array(sortie.buffer, sortie.byteOffset, sortie.byteLength >> 2) : null;
    vues.set(sortie, v);
  }
  return v;
}

// Une teinte s'arrondit comme le ferait le tampon lui-même : une image du navigateur (`Uint8ClampedArray`) arrondit et borne,
// un tableau d'octets simple (`Uint8Array`, les tests) tronque. Les deux brouillons ci-dessous font le travail à l'identique.
const BORNE = new Uint8ClampedArray(4 * 256);
const BORNE32 = new Int32Array(BORNE.buffer);
const SIMPLE = new Uint8Array(4 * 256);
const SIMPLE32 = new Int32Array(SIMPLE.buffer);

/**
 * Les teintes d'une palette (256 au plus), emballées en pixels opaques de 32 bits, prêts à écrire dans `sortie`.
 * La table rendue est la même d'un appel à l'autre : s'en servir tout de suite, sans la garder.
 */
export function emballerLesTeintes(teintes: readonly Rgb[] | readonly (readonly number[])[], sortie: Uint8ClampedArray | Uint8Array): Int32Array {
  const octets = sortie instanceof Uint8ClampedArray ? BORNE : SIMPLE;
  const n = Math.min(256, teintes.length);
  for (let i = 0; i < n; i++) {
    const c = teintes[i];
    const o = i * 4;
    octets[o] = c[0];
    octets[o + 1] = c[1];
    octets[o + 2] = c[2];
    octets[o + 3] = 255;
  }
  return octets === BORNE ? BORNE32 : SIMPLE32;
}

const UN_BORNE = new Uint8ClampedArray(4);
const UN_BORNE32 = new Int32Array(UN_BORNE.buffer);
const UN_SIMPLE = new Uint8Array(4);
const UN_SIMPLE32 = new Int32Array(UN_SIMPLE.buffer);

/** Une teinte emballée en pixel opaque de 32 bits, arrondie comme `sortie` l'arrondirait. */
export function emballer(c: readonly number[], sortie: Uint8ClampedArray | Uint8Array): number {
  if (sortie instanceof Uint8ClampedArray) {
    UN_BORNE[0] = c[0];
    UN_BORNE[1] = c[1];
    UN_BORNE[2] = c[2];
    UN_BORNE[3] = 255;
    return UN_BORNE32[0];
  }
  UN_SIMPLE[0] = c[0];
  UN_SIMPLE[1] = c[1];
  UN_SIMPLE[2] = c[2];
  UN_SIMPLE[3] = 255;
  return UN_SIMPLE32[0];
}
