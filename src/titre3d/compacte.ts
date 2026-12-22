import { CHANNELS, ROWS } from '../audio/mod/format';

/**
 * La musique du studio, assez petite pour voyager dans la page (scripts/titre-3d-musique.ts l'écrit, son.ts la relit).
 * Les sons : quatre bits par échantillon au lieu de huit, l'écart avec le précédent, à un pas qui s'adapte (ADPCM).
 * Les motifs : les cases écrites seulement, et le nombre de cases vides entre elles.
 */

/** De combien le pas grandit ou rétrécit après un écart petit ou grand. */
const ADAPTE = [0.87, 0.87, 0.9, 0.95, 1.15, 1.5, 1.9, 2.4];

class Suivi {
  valeur = 0;
  pas = 4;
  lire(n: number): number {
    const m = n & 7;
    this.valeur = Math.max(-128, Math.min(127, this.valeur * 0.998 + (n & 8 ? -1 : 1) * (m + 0.5) * this.pas));
    this.pas = Math.max(0.12, Math.min(32, this.pas * ADAPTE[m]));
    return this.valeur;
  }
}

export function serrer(son: ArrayLike<number>): Uint8Array {
  const s = new Suivi();
  const sortie = new Uint8Array(Math.ceil(son.length / 2));
  for (let i = 0; i < son.length; i++) {
    const e = son[i] - s.valeur * 0.998;
    const n = Math.min(7, Math.floor(Math.abs(e) / s.pas)) | (e < 0 ? 8 : 0);
    s.lire(n);
    sortie[i >> 1] |= n << ((i & 1) * 4);
  }
  return sortie;
}

export function desserrer(octets: Uint8Array, longueur: number): Float32Array {
  const s = new Suivi();
  return Float32Array.from({ length: longueur }, (_, i) => s.lire((octets[i >> 1] >> ((i & 1) * 4)) & 15));
}

/** Les motifs du format MOD (quatre octets par case), en sautant les cases vides. */
export function serrerLesMotifs(motifs: Uint8Array): Uint8Array {
  const sortie: number[] = [];
  let vides = 0;
  for (let i = 0; i < motifs.length; i += 4) {
    if (motifs[i] | motifs[i + 1] | motifs[i + 2] | motifs[i + 3]) {
      // Le quartet de poids fort du premier octet ne sert qu'au-delà de quinze instruments : il compte les vides.
      if (motifs[i] & 0xf0) throw new Error('Quinze instruments au plus');
      while (vides >= 15) {
        sortie.push(0xf0);
        vides -= 15;
      }
      sortie.push((vides << 4) | motifs[i], motifs[i + 1], motifs[i + 2], motifs[i + 3]);
      vides = 0;
    } else vides++;
  }
  return new Uint8Array(sortie);
}

export function desserrerLesMotifs(octets: Uint8Array, nombre: number): Uint8Array {
  const sortie = new Uint8Array(nombre * ROWS * CHANNELS * 4);
  let o = 0;
  for (let i = 0; i < octets.length; ) {
    o += (octets[i] >> 4) * 4;
    if (octets[i] >> 4 === 15) {
      i++;
      continue;
    }
    sortie[o++] = octets[i++] & 15;
    for (let k = 0; k < 3; k++) sortie[o++] = octets[i++];
  }
  return sortie;
}
