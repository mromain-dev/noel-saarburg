import { readFileSync } from 'node:fs';
import type { Instrument } from './instruments.ts';

/**
 * Sons des disquettes ST-xx, celles que tous les musiciens de l'Amiga ont utilisées (assets/disquettes/,
 * voir le README du dossier). Fichiers d'origine, intacts : 8 bits bruts, ou IFF 8SVX.
 * La plupart sont accordés pour sonner do 5 sur C-2, une octave au-dessus des autres instruments du jeu.
 * Les enregistrements de Mathieu (`mes-sons/`) sont des WAV : passés en mono, en 8 bits, et ramenés à
 * 16 574 Hz, pour sonner à leur hauteur d'origine sur la note C-3.
 * Lus seulement au moment d'écrire les .mod (Node) : le jeu, lui, charge le .mod tout fait.
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

const DOSSIER = new URL('../../../assets/disquettes/', import.meta.url);

export interface OptionsDisquette {
  /** `true` : une boucle trouvée par le calcul ; ou [début, longueur] en octets ; rien : pas de boucle. */
  boucle?: true | [number, number];
  /** Avec `boucle: true` : la boucle se cherche avant cet octet (par exemple avant un vibrato enregistré). */
  avant?: number;
}

/** Le son `chemin` (par exemple « st-01/PanFlute » ou « mes-sons/DXBass »), au volume donné (0 à 64). */
export function disquette(chemin: string, volume: number, options: OptionsDisquette = {}): Instrument {
  const fichier = chemin.startsWith('mes-sons/') && !/\.wav$/i.test(chemin) ? `${chemin}.wav` : chemin;
  const octets = new Uint8Array(readFileSync(new URL(fichier, DOSSIER)));
  const lu: { data: Int8Array; boucle: [number, number] | null } = estWav(octets) ? { data: lireWav(octets), boucle: null } : lire(octets);
  let data = lu.data;
  let boucle = options.boucle === true ? trouverBoucle(data.subarray(0, options.avant ?? data.length)) : (options.boucle ?? lu.boucle);
  if (boucle) {
    const [debut, longueur] = boucle;
    if (debut % 2 || longueur % 2 || debut + longueur > data.length) throw new Error(`Boucle impossible pour ${chemin}`);
    // Ce qui suit la boucle ne s'entend jamais : on le retire.
    data = data.subarray(0, debut + longueur);
  } else {
    boucle = [0, 0];
    data = data.subarray(0, data.length - (data.length % 2));
  }
  return { name: (chemin.split('/').pop() ?? chemin).replace(/\.wav$/i, ''), data, volume, loopStart: boucle[0], loopLength: boucle[1] };
}

/** La fréquence où un son joue à sa hauteur d'origine sur C-3 (période 214 de ProTracker). */
export const FREQUENCE_C3 = 16574;

function estWav(o: Uint8Array): boolean {
  const t = (i: number) => String.fromCharCode(o[i], o[i + 1], o[i + 2], o[i + 3]);
  return o.length >= 12 && t(0) === 'RIFF' && t(8) === 'WAVE';
}

/** WAV PCM 8, 16 ou 24 bits, mono ou stéréo : mélangé en mono, ramené à 16 574 Hz, en 8 bits signés. */
export function lireWav(o: Uint8Array): Int8Array {
  const v = new DataView(o.buffer, o.byteOffset, o.length);
  const t = (i: number) => String.fromCharCode(o[i], o[i + 1], o[i + 2], o[i + 3]);
  let voies = 0, frequence = 0, bits = 0;
  for (let i = 12; i + 8 <= o.length; ) {
    const id = t(i);
    const n = v.getUint32(i + 4, true);
    if (id === 'fmt ') {
      if (v.getUint16(i + 8, true) !== 1) throw new Error('WAV : seul le PCM est lu');
      voies = v.getUint16(i + 10, true);
      frequence = v.getUint32(i + 12, true);
      bits = v.getUint16(i + 22, true);
    }
    if (id === 'data') {
      if (!voies) throw new Error('WAV sans en-tête fmt');
      const taille = bits / 8;
      const images = Math.floor(Math.min(n, o.length - i - 8) / (taille * voies));
      const lireUn = (k: number) => {
        const j = i + 8 + k * taille;
        if (bits === 8) return (o[j] - 128) / 128;
        if (bits === 16) return v.getInt16(j, true) / 32768;
        if (bits === 24) return ((o[j] | (o[j + 1] << 8) | (o[j + 2] << 16)) << 8 >> 8) / 8388608;
        throw new Error(`WAV en ${bits} bits`);
      };
      const mono = new Float32Array(images);
      for (let k = 0; k < images; k++) {
        let s = 0;
        for (let c = 0; c < voies; c++) s += lireUn(k * voies + c);
        mono[k] = s / voies;
      }
      // Rééchantillonnage : un filtre (moyenne sur le pas) contre le repliement, puis une lecture linéaire.
      const pas = frequence / FREQUENCE_C3;
      const largeur = Math.max(1, Math.round(pas));
      const lisse = new Float32Array(images);
      let somme = 0;
      for (let k = 0; k < images; k++) {
        somme += mono[k] - (k >= largeur ? mono[k - largeur] : 0);
        lisse[k] = somme / Math.min(k + 1, largeur);
      }
      const decalage = (largeur - 1) / 2;
      const sortie = new Int8Array(Math.floor((images - 1) / pas));
      for (let k = 0; k < sortie.length; k++) {
        const x = Math.min(images - 1, k * pas + decalage);
        const a = Math.floor(x);
        const y = lisse[a] + (lisse[Math.min(a + 1, images - 1)] - lisse[a]) * (x - a);
        sortie[k] = Math.max(-128, Math.min(127, Math.round(y * 127)));
      }
      return sortie;
    }
    i += 8 + n + (n % 2);
  }
  throw new Error('WAV sans données');
}

/** Fichier brut (octets signés) ou IFF 8SVX (en-tête VHDR, données BODY, boucle éventuelle). */
function lire(o: Uint8Array): { data: Int8Array; boucle: [number, number] | null } {
  const texte = (i: number) => String.fromCharCode(o[i], o[i + 1], o[i + 2], o[i + 3]);
  const mot = (i: number) => ((o[i] << 24) | (o[i + 1] << 16) | (o[i + 2] << 8) | o[i + 3]) >>> 0;
  if (o.length < 12 || texte(0) !== 'FORM' || texte(8) !== '8SVX') return { data: new Int8Array(o.buffer, o.byteOffset, o.length), boucle: null };
  let unCoup = 0;
  let repetition = 0;
  for (let i = 12; i + 8 <= o.length; ) {
    const id = texte(i);
    const n = mot(i + 4);
    if (id === 'VHDR') [unCoup, repetition] = [mot(i + 8), mot(i + 12)];
    if (id === 'BODY') {
      const data = new Int8Array(o.buffer, o.byteOffset + i + 8, Math.min(n, o.length - i - 8));
      const boucle: [number, number] | null = repetition >= 2 ? [unCoup - (unCoup % 2), repetition - (repetition % 2)] : null;
      return { data, boucle };
    }
    i += 8 + n + (n % 2);
  }
  throw new Error('IFF 8SVX sans données');
}

/**
 * Cherche une boucle comme on le faisait à la main dans un tracker : la fin rejoint le début
 * là où les deux ondes se ressemblent le plus, dans la partie où le son est encore plein.
 */
export function trouverBoucle(x: Int8Array): [number, number] {
  const fenetre = 256;
  const niveaux: number[] = [];
  for (let i = 0; i + fenetre <= x.length; i += fenetre) {
    let e = 0;
    for (let k = 0; k < fenetre; k++) e += x[i + k] * x[i + k];
    niveaux.push(Math.sqrt(e / fenetre));
  }
  const fort = Math.max(...niveaux);
  let plein = niveaux.length;
  while (plein > 1 && niveaux[plein - 1] < 0.6 * fort) plein--;
  const finMax = plein * fenetre;
  const contexte = 48;
  let meilleur: [number, number, number] = [Infinity, 0, 0];
  for (let fin = Math.floor(finMax * 0.8) & ~1; fin <= finMax - (finMax % 2); fin += 2) {
    for (let debut = Math.max(contexte, Math.floor(finMax * 0.3)) & ~1; debut < fin - finMax * 0.25; debut += 2) {
      let ecart = (x[fin - 1] + (x[fin - 1] - x[fin - 2]) - x[debut]) ** 2 * 4;
      for (let k = 1; k <= contexte && ecart < meilleur[0]; k++) ecart += (x[fin - k] - x[debut - k]) ** 2;
      if (ecart < meilleur[0]) meilleur = [ecart, debut, fin];
    }
  }
  return [meilleur[1], meilleur[2] - meilleur[1]];
}
