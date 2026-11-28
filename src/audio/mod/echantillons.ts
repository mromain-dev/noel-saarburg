import { readFileSync } from 'node:fs';
import type { Instrument } from './instruments.ts';

/**
 * Échantillons tirés d'enregistrements libres (CC0), préparés par `npm run sons` dans assets/sons/ :
 * 8 bits, accordés, bouclés, comme sur Amiga. Lus seulement au moment d'écrire les .mod (Node) :
 * le jeu, lui, charge le .mod tout fait.
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

interface Son {
  boucle: [number, number] | null;
}

const DOSSIER = new URL('../../../assets/sons/', import.meta.url);
let catalogue: Record<string, Son> | null = null;

/** L'échantillon `nom` (assets/sons/<nom>.wav), au volume donné (0 à 64). */
export function echantillon(nom: string, volume: number): Instrument {
  catalogue ??= (JSON.parse(readFileSync(new URL('sons.json', DOSSIER), 'utf8')) as { sons: Record<string, Son> }).sons;
  const son = catalogue[nom];
  if (!son) throw new Error(`Échantillon inconnu : ${nom} (npm run sons)`);
  const wav = readFileSync(new URL(`${nom}.wav`, DOSSIER));
  const debut = wav.indexOf('data') + 8;
  const longueur = wav.readUInt32LE(debut - 4);
  // WAV 8 bits : octets non signés, centrés sur 128.
  const data = new Int8Array(longueur);
  for (let i = 0; i < longueur; i++) data[i] = wav[debut + i] - 128;
  const [loopStart, loopLength] = son.boucle ?? [0, 0];
  return { name: nom, data, volume, loopStart, loopLength };
}
