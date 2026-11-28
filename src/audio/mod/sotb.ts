import { readFileSync } from 'node:fs';
import type { Instrument } from './instruments.ts';

/**
 * Sons tirés des musiques de Shadow of the Beast I (David Whittaker) et II (Tim Wright), utilisés avec l'autorisation
 * obtenue par le porteur du projet : voir assets/sotb/README.md. Octets bruts d'origine, intacts ;
 * leurs boucles sont dans assets/sotb/sotb.json. Les instruments seulement, jamais les mélodies.
 * Lus seulement au moment d'écrire les .mod (Node) : le jeu, lui, charge le .mod tout fait.
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

const DOSSIER = new URL('../../../assets/sotb/', import.meta.url);

/** Le son `nom` (assets/sotb/<nom>.raw), au volume donné (0 à 64). */
export function sotb(nom: string, volume: number): Instrument {
  const catalogue = JSON.parse(readFileSync(new URL('sotb.json', DOSSIER), 'utf8')) as Record<string, { boucle: [number, number] | null }>;
  const son = catalogue[nom];
  if (!son) throw new Error(`Son inconnu : ${nom}`);
  const o = readFileSync(new URL(`${nom}.raw`, DOSSIER));
  const [loopStart, loopLength] = son.boucle ?? [0, 0];
  const fin = loopLength ? loopStart + loopLength : o.length - (o.length % 2);
  const data = new Int8Array(o.buffer, o.byteOffset, fin).slice();
  return { name: nom, data, volume, loopStart, loopLength };
}
