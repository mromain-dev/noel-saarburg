// Prépare les bruitages enregistrés : télécharge chaque enregistrement libre (CC0) dans assets/sources/sons/
// (hors du dépôt), puis écrit assets/bruitages/<nom>.wav en 8 bits, mono, 22 050 Hz, comme les sons de l'Amiga.
// Demande ffmpeg.
//
// Usage : npm run bruitages

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const BRUITAGES = {
  cloche: {
    url: 'https://cdn.freesound.org/previews/857/857912_15636277-hq.mp3',
    page: 'https://freesound.org/people/bassimat/sounds/857912/',
    titre: 'Church Bell — D3',
    auteur: 'bassimat',
    licence: 'CC0 1.0 (domaine public)',
    description: "Une cloche d'église frappée une fois, ré 3, qui s'éteint d'elle-même.",
    // On garde les premières secondes, puis le son s'éteint en douceur.
    duree: 7,
    fondu: 2.5,
  },
};

const SOURCES = 'assets/sources/sons';
const SORTIE = 'assets/bruitages';
mkdirSync(SOURCES, { recursive: true });
mkdirSync(SORTIE, { recursive: true });

const catalogue = {};
for (const [nom, b] of Object.entries(BRUITAGES)) {
  const source = `${SOURCES}/bruitage-${nom}.mp3`;
  if (!existsSync(source)) {
    console.log(`Téléchargement : ${b.page}`);
    execFileSync('curl', ['-sSfL', '-o', source, b.url]);
  }
  const sortie = `${SORTIE}/${nom}.wav`;
  // Mono, niveau poussé jusqu'au maximum sans saturer, coupé et éteint en fondu, puis 8 bits non signés à 22 050 Hz.
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-i', source,
    '-ac', '1', '-t', String(b.duree),
    '-af', `afade=t=out:st=${b.duree - b.fondu}:d=${b.fondu},loudnorm=I=-12:TP=-1:LRA=11,volume=3dB`,
    '-ar', '22050', '-acodec', 'pcm_u8', sortie,
  ]);
  const { url, ...infos } = b;
  catalogue[nom] = { ...infos, source: url, fichier: `${nom}.wav` };
  console.log(`${sortie} : écrit.`);
}
writeFileSync(`${SORTIE}/bruitages.json`, `${JSON.stringify(catalogue, null, 2)}\n`);
