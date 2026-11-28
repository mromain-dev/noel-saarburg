import { readFileSync } from 'node:fs';
import type { Instrument } from './instruments.ts';

/**
 * Sons des disquettes ST-xx, celles que tous les musiciens de l'Amiga ont utilisées (assets/disquettes/,
 * voir le README du dossier). Fichiers d'origine, intacts : 8 bits bruts, ou IFF 8SVX.
 * La plupart sont accordés pour sonner do 5 sur C-2, une octave au-dessus des autres instruments du jeu.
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

/** Le son `chemin` (par exemple « st-01/PanFlute »), au volume donné (0 à 64). */
export function disquette(chemin: string, volume: number, options: OptionsDisquette = {}): Instrument {
  const lu = lire(new Uint8Array(readFileSync(new URL(chemin, DOSSIER))));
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
  return { name: chemin.split('/').pop() ?? chemin, data, volume, loopStart: boucle[0], loopLength: boucle[1] };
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
