// Écrit les musiques composées par code dans music/, au format ProTracker (.mod).
// Usage : npm run musique
// Les fichiers peuvent ensuite être ouverts et retouchés dans OpenMPT ou MilkyTracker.

import { writeFileSync } from 'node:fs';
import { writeMod } from '../src/audio/mod/format.ts';
import { meditation } from '../src/music/meditation.ts';
import { sapinDeSaarburg } from '../src/music/noel.ts';
import { jingleDeNoel, jingleDuStudio, themeDuStudio } from '../src/music/studio.ts';
import { villeDanger, villeLaNuit } from '../src/music/ville.ts';
import { plaineAube, plaineNuit } from '../src/music/plaine.ts';
import { RADIOS } from '../src/music/route.ts';
import { MORCEAUX as PLAINE } from '../src/plaine/musique.ts';
import { MORCEAUX as RADIO } from '../src/route/musique.ts';

const MORCEAUX: [string, () => ReturnType<typeof sapinDeSaarburg>][] = [
  ['sapin-de-saarburg.mod', sapinDeSaarburg],
  ['infinite-mega-stars.mod', themeDuStudio],
  ['infinite-mega-stars-jingle.mod', jingleDuStudio],
  ['infinite-mega-stars-noel.mod', jingleDeNoel],
  ['meditation.mod', meditation],
  ['ville-la-nuit.mod', villeLaNuit],
  ['ville-danger.mod', villeDanger],
  [PLAINE.nuit, plaineNuit],
  [PLAINE.aube, plaineAube],
  ...RADIOS.map((construire, e) => [RADIO[e], construire] as [string, () => ReturnType<typeof sapinDeSaarburg>]),
];

for (const [fichier, construire] of MORCEAUX) {
  const octets = writeMod(construire());
  writeFileSync(new URL(`../music/${fichier}`, import.meta.url), octets);
  console.log(`music/${fichier} : ${octets.length} octets`);
}
