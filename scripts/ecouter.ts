// Rend un module de music/ comme le jeu le joue, pour l'écouter et le mesurer (docs/composer.md).
// Usage :
//   npm run ecoute -- music/infinite-mega-stars.mod [secondes] [tranche]
//   npm run ecoute -- music/sapin-de-saarburg.mod --intro : l'intro comme le jeu la joue, avec la cloche de la fonderie,
//   les douze coups de minuit et la musique qui baisse sous eux (src/ouverture/musique.ts) ; écrit ecoute/<nom>-intro.mp3.
//   npm run ecoute -- music/meditation.mod --guru : l'écran « Guru Meditation », avec le lecteur de disquette en boucle,
//   à son volume du jeu (src/guru/sons.ts) ; écrit ecoute/<nom>-guru.mp3.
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
import { DISQUETTE } from '../src/guru/sons.ts';
import { CLOCHES, MESURE, tempsDeLaMesure } from '../src/ouverture/musique.ts';

const intro = process.argv.includes('--intro');
const guru = process.argv.includes('--guru');
const [chemin, secondesTexte, trancheTexte] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!chemin) {
  console.error('Usage : npm run ecoute -- music/x.mod [secondes] [tranche en secondes]');
  process.exit(1);
}
const sr = 22050;
const secondes = Number(secondesTexte ?? (intro ? 4 + 48 * MESURE : 150));
const tranche = Math.round(Number(trancheTexte ?? (intro ? 4 * MESURE : (64 * 15) / 105)) * sr);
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

/** Un bruitage de assets/bruitages/ (WAV 8 bits), en flottants, et sa fréquence. */
function bruitage(nom: string): { son: Float32Array; frequence: number } {
  const o = readFileSync(new URL(`../assets/bruitages/${nom}.wav`, import.meta.url));
  let data = o.subarray(0, 0);
  let frequence = 22050;
  for (let i = 12; i + 8 <= o.length; ) {
    const id = o.toString('ascii', i, i + 4);
    const taille = o.readUInt32LE(i + 4);
    if (id === 'fmt ') frequence = o.readUInt32LE(i + 12);
    if (id === 'data') data = o.subarray(i + 8, i + 8 + taille);
    i += 8 + taille + (taille % 2);
  }
  return { son: Float32Array.from(data, (v) => (v - 128) / 128), frequence };
}

if (guru) {
  // Comme dans le jeu : le lecteur de disquette tourne en boucle sous la musique, monte en fondu ; son volume est compté
  // par rapport aux 0,9 de la musique.
  const { son, frequence } = bruitage('disquette');
  const pas = frequence / sr;
  let e = 0;
  for (let i = 0; i < n; i++) {
    const p = (i * pas) % son.length;
    const j = Math.floor(p);
    const v = (son[j] * (1 - (p - j)) + son[(j + 1) % son.length] * (p - j)) * (DISQUETTE.volume / 0.9) * Math.min(1, i / sr / DISQUETTE.fondu);
    gauche[i] += v;
    droite[i] += v;
    e += v * v;
  }
  console.log(`Avec le lecteur de disquette en boucle, comme dans le jeu (niveau seul : ${(10 * Math.log10(e / n)).toFixed(1)} dB).`);
}

if (intro) {
  // Comme dans le jeu : la musique sort à 0,9 et monte en 2 s ; elle baisse sous les cloches (rampes de 0,4 s).
  const gain = new Float32Array(n);
  for (let i = 0; i < n; i++) gain[i] = Math.min(1, i / sr / 2);
  const baisser = (debut: number, niveau: number, duree: number) => {
    for (let i = Math.floor(debut * sr); i < n; i++) {
      const t = i / sr - debut;
      if (t > duree + 0.8) break;
      const g = t < 0.4 ? 1 - (1 - niveau) * (t / 0.4) : t < 0.4 + duree ? niveau : niveau + (1 - niveau) * ((t - 0.4 - duree) / 0.4);
      gain[i] *= g;
    }
  };
  const { fonderie, minuit } = CLOCHES;
  baisser(tempsDeLaMesure(fonderie.mesure), fonderie.attenuation, fonderie.duree);
  baisser(tempsDeLaMesure(minuit.mesure), minuit.attenuation, minuit.duree);
  for (let i = 0; i < n; i++) {
    gauche[i] *= gain[i];
    droite[i] *= gain[i];
  }
  // La cloche enregistrée (WAV 8 bits), à la vitesse de lecture du jeu ; son volume compté par rapport aux 0,9 de la musique.
  const { son: cloche, frequence } = bruitage('cloche');
  const sonner = (debut: number, vitesse: number, volume: number) => {
    const pas = (vitesse * frequence) / sr;
    for (let k = 0; ; k++) {
      const p = k * pas;
      const j = Math.floor(p);
      const i = Math.floor(debut * sr) + k;
      if (j + 1 >= cloche.length || i >= n) break;
      const v = (cloche[j] * (1 - (p - j)) + cloche[j + 1] * (p - j)) * (volume / 0.9);
      gauche[i] += v;
      droite[i] += v;
    }
  };
  sonner(tempsDeLaMesure(fonderie.mesure), fonderie.vitesse, fonderie.volume);
  for (let k = 0; k < minuit.coups; k++) sonner(tempsDeLaMesure(minuit.mesure + k), minuit.vitesse, k === minuit.coups - 1 ? minuit.dernier : minuit.volume);
  console.log('Avec les cloches et la musique qui baisse sous elles, comme dans le jeu.');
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
if (intro || guru) console.log(`Crête du mélange, bruitages compris : ${creteMax.toFixed(2)} (le jeu sort l'ensemble à 0,45 : ${(creteMax * 0.45).toFixed(2)}).`);
else if (creteMax > 1) console.log(`Attention : crête à ${creteMax.toFixed(2)} (le jeu sort à 0,9 : au-dessus de 1,1, ça sature).`);

// Le fichier à écouter, ramené à 0,95 de crête.
mkdirSync('ecoute', { recursive: true });
const nom = basename(chemin).replace(/\.mod$/, '') + (intro ? '-intro' : guru ? '-guru' : '');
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
