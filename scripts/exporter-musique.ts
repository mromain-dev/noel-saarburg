// Écrit les musiques composées par code dans music/, au format ProTracker (.mod).
// Usage : npm run musique
// Les fichiers peuvent ensuite être ouverts et retouchés dans OpenMPT ou MilkyTracker.
// Écrit aussi le bruitage du looping (assets/bruitages/looping.wav), rendu une fois depuis son petit module.

import { writeFileSync } from 'node:fs';
import { packSong, writeMod } from '../src/audio/mod/format.ts';
import { defineReplayer } from '../src/audio/mod/replayer.ts';
import { meditation } from '../src/music/meditation.ts';
import { sapinDeSaarburg, sapinDeSaarburgCourt } from '../src/music/noel.ts';
import { jingleDeNoel, jingleDuStudio, themeDuStudio } from '../src/music/studio.ts';
import { villeDanger, villeLaNuit } from '../src/music/ville.ts';
import { plaineAube, plaineNuit } from '../src/music/plaine.ts';
import { DUREE_DU_LOOPING, evasionVol, loopingDuVol } from '../src/music/evasion.ts';
import { RADIOS } from '../src/music/route.ts';
import { valseDesEtangs } from '../src/music/etangs.ts';
import { musiqueDuGenerique } from '../src/music/generique.ts';
import { MORCEAU_DU_GENERIQUE } from '../src/generique/musique.ts';
import { MORCEAU as ETANGS } from '../src/etangs/musique.ts';
import { MORCEAUX as PLAINE } from '../src/plaine/musique.ts';
import { MORCEAU as VOL } from '../src/evasion/musique.ts';
import { MORCEAUX as RADIO } from '../src/route/musique.ts';

const MORCEAUX: [string, () => ReturnType<typeof sapinDeSaarburg>][] = [
  ['sapin-de-saarburg.mod', () => sapinDeSaarburg()],
  ['sapin-de-saarburg-court.mod', sapinDeSaarburgCourt],
  ['infinite-mega-stars.mod', themeDuStudio],
  ['infinite-mega-stars-jingle.mod', jingleDuStudio],
  ['infinite-mega-stars-noel.mod', jingleDeNoel],
  ['meditation.mod', meditation],
  ['ville-la-nuit.mod', villeLaNuit],
  ['ville-danger.mod', villeDanger],
  [PLAINE.nuit, () => plaineNuit()],
  [PLAINE.aube, plaineAube],
  [VOL, evasionVol],
  [ETANGS, valseDesEtangs],
  [MORCEAU_DU_GENERIQUE, musiqueDuGenerique],
  ...RADIOS.map((construire, e) => [RADIO[e], construire] as [string, () => ReturnType<typeof sapinDeSaarburg>]),
];

for (const [fichier, construire] of MORCEAUX) {
  const octets = writeMod(construire());
  writeFileSync(new URL(`../music/${fichier}`, import.meta.url), octets);
  console.log(`music/${fichier} : ${octets.length} octets`);
}

// Le looping : le petit module rendu par le lecteur du jeu, en mono, puis en 8 bits à 22 050 Hz, comme la cloche.
{
  const sr = 22050;
  const Lecteur = defineReplayer();
  const r = new Lecteur(sr);
  r.command({ type: 'load', song: packSong(loopingDuVol()) });
  r.command({ type: 'play', order: 0 });
  const n = Math.round(DUREE_DU_LOOPING * sr);
  const g = new Float32Array(n);
  const d = new Float32Array(n);
  r.render(g, d, n);
  const mono = Float32Array.from(g, (v, i) => v + d[i]);
  // La fin s'éteint sur 0,4 s : pas de clic.
  const fondu = Math.round(0.4 * sr);
  for (let k = 0; k < fondu; k++) mono[n - 1 - k] *= k / fondu;
  let pic = 1e-9;
  for (const v of mono) pic = Math.max(pic, Math.abs(v));
  const wav = Buffer.alloc(44 + n);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + n, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sr, 24);
  wav.writeUInt32LE(sr, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(n, 40);
  // Le plus fort à 95 % : 8 bits non signés, le silence à 128.
  for (let i = 0; i < n; i++) wav[44 + i] = 128 + Math.round((mono[i] / pic) * 0.95 * 127);
  writeFileSync(new URL('../assets/bruitages/looping.wav', import.meta.url), wav);
  console.log(`assets/bruitages/looping.wav : ${wav.length} octets (crête du rendu : ${pic.toFixed(2)})`);
}
