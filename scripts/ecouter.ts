// Rend un module de music/ comme le jeu le joue, pour l'écouter et le mesurer (docs/composer.md).
// Usage :
//   npm run ecoute -- music/infinite-mega-stars.mod [secondes] [tranche]
// Écrit ecoute/<nom>.wav (stéréo, 22 050 Hz) et, si ffmpeg est là, ecoute/<nom>.mp3 : le fichier à faire écouter à Gemini.
// Affiche, par tranche de temps (par défaut un motif de 64 lignes à 105 BPM), le niveau, la crête
// et la part de l'énergie par bande de fréquences, à comparer aux musiques de Shadow of the Beast :
//   sous 150 Hz 10 à 27 %, 150 à 500 Hz 32 à 47 %, 500 Hz à 2 kHz 22 à 48 %, au-dessus de 2 kHz 5 à 12 %.
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { packSong, readMod } from '../src/audio/mod/format.ts';
import { defineReplayer } from '../src/audio/mod/replayer.ts';

const [chemin, secondesTexte, trancheTexte] = process.argv.slice(2);
if (!chemin) {
  console.error('Usage : npm run ecoute -- music/x.mod [secondes] [tranche en secondes]');
  process.exit(1);
}
const sr = 22050;
const secondes = Number(secondesTexte ?? 150);
const tranche = Math.round(Number(trancheTexte ?? (64 * 15) / 105) * sr);
const n = Math.floor(sr * secondes);

const Replayer = defineReplayer();
const lecteur = new Replayer(sr);
lecteur.command({ type: 'load', song: packSong(readMod(new Uint8Array(readFileSync(chemin)))) });
lecteur.command({ type: 'play' });
const gauche = new Float32Array(n);
const droite = new Float32Array(n);
for (let i = 0; i < n; i += 4096) {
  const k = Math.min(4096, n - i);
  const g = new Float32Array(k);
  const d = new Float32Array(k);
  lecteur.render(g, d, k);
  gauche.set(g, i);
  droite.set(d, i);
}

// Les bandes : passe-bas du second ordre en cascade, comme le test des graves.
const mono = new Float32Array(n);
for (let i = 0; i < n; i++) mono[i] = (gauche[i] + droite[i]) / 2;
const passeBas = (x: Float32Array, fc: number) => {
  const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
  const y = new Float32Array(x.length);
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    y1 += a * (x[i] - y1);
    y2 += a * (y1 - y2);
    y[i] = y2;
  }
  return y;
};
const b150 = passeBas(mono, 150);
const b500 = passeBas(mono, 500);
const b2k = passeBas(mono, 2000);
const pc = (v: number, e: number) => `${String(Math.round((v / e) * 100)).padStart(3)} %`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let creteMax = 0;
console.log('temps    niveau   crête   <150 Hz  150-500  500-2k   >2 kHz');
for (let debut = 0; debut < n; debut += tranche) {
  const fin = Math.min(n, debut + tranche);
  let a = 0;
  let b = 0;
  let c = 0;
  let e = 0;
  let crete = 0;
  for (let i = debut; i < fin; i++) {
    a += b150[i] ** 2;
    b += (b500[i] - b150[i]) ** 2;
    c += (b2k[i] - b500[i]) ** 2;
    e += mono[i] ** 2;
    crete = Math.max(crete, Math.abs(gauche[i]), Math.abs(droite[i]));
  }
  creteMax = Math.max(creteMax, crete);
  if (e === 0 || 10 * Math.log10(e / (fin - debut)) < -45) {
    console.log(`${mmss(debut / sr).padStart(5)}  silence`);
    continue;
  }
  const h = Math.max(0, e - a - b - c);
  console.log(`${mmss(debut / sr).padStart(5)}  ${(10 * Math.log10(e / (fin - debut))).toFixed(1).padStart(6)} dB  ${crete.toFixed(2)}  ${pc(a, e)}   ${pc(b, e)}   ${pc(c, e)}   ${pc(h, e)}`);
}
if (creteMax > 1) console.log(`Attention : crête à ${creteMax.toFixed(2)} (le jeu sort à 0,9 : au-dessus de 1,1, ça sature).`);

// Le fichier à écouter, ramené à 0,95 de crête.
mkdirSync('ecoute', { recursive: true });
const nom = basename(chemin).replace(/\.mod$/, '');
const wav = Buffer.alloc(44 + n * 4);
wav.write('RIFF', 0);
wav.writeUInt32LE(36 + n * 4, 4);
wav.write('WAVE', 8);
wav.write('fmt ', 12);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(sr, 24);
wav.writeUInt32LE(sr * 4, 28);
wav.writeUInt16LE(4, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(n * 4, 40);
const k = 0.95 / Math.max(creteMax, 1e-9);
for (let i = 0; i < n; i++) {
  wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, gauche[i] * k)) * 32767), 44 + i * 4);
  wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, droite[i] * k)) * 32767), 46 + i * 4);
}
writeFileSync(`ecoute/${nom}.wav`, wav);
try {
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', `ecoute/${nom}.wav`, '-codec:a', 'libmp3lame', '-b:a', '192k', `ecoute/${nom}.mp3`]);
  console.log(`ecoute/${nom}.wav et ecoute/${nom}.mp3`);
} catch {
  console.log(`ecoute/${nom}.wav (pas de ffmpeg : pas de MP3)`);
}
