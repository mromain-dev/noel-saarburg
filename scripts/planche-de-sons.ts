// Une planche de sons à faire écouter (par Gemini) : chaque son joue seul, 32 lignes (4,6 s), dans le lecteur du jeu.
// Usage :
//   npm run planche -- st-01/HallBrass:melodie st-02/ElecGuitar:accord st-02/Snare7:frappe:A#2 cc0/choeur:tenue:A-2
// Chaque son : <source>:<jeu>[:<note>], où la source est « st-0x/Nom » (disquettes ST) ou « cc0/nom » (assets/sons/),
// et le jeu :
//   melodie  le motif du thème (fa, do, si, do, sol), puis un fa tenu avec vibrato : la boucle de tenue s'entend-elle ?
//   accord   le son en accord de puissance échantillonné (note, quinte, octave), frappé en croches, puis tenu ;
//   frappe   quatre coups sur les temps, puis quatre en croches (percussions) ;
//   tenue    une note tenue (nappe, chœur).
// Écrit ecoute/planche-de-sons.wav et .mp3, et affiche la liste avec les minutages, prête à coller dans le prompt
// (docs/composer.md).
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { SongBuilder, type PatternWriter } from '../src/audio/mod/builder.ts';
import { packSong } from '../src/audio/mod/format.ts';
import { defineReplayer } from '../src/audio/mod/replayer.ts';
import { disquette } from '../src/audio/mod/disquettes.ts';
import { echantillon } from '../src/audio/mod/echantillons.ts';
import type { Instrument } from '../src/audio/mod/instruments.ts';
import { accordDePuissance } from '../src/music/studio.ts';

const LIGNE = 15 / 105;
const LIGNES = 32;
type Jeu = (p: PatternWriter, i: number, note: string) => void;

const JEUX: Record<string, Jeu> = {
  melodie: (p, i) => {
    for (const [l, n] of [[0, 'F-2'], [4, 'C-3'], [8, 'B-2'], [10, 'C-3'], [12, 'G-3']] as const) p.put(l, 0, n, i);
    p.put(16, 0, 'F-3', i);
    for (let l = 19; l < 28; l++) p.put(l, 0, null, 0, 0x4, l === 19 ? 0x35 : 0);
    p.put(28, 0, null, 0, 0xc, 0);
  },
  accord: (p, i, note) => {
    for (let l = 0; l < 16; l += 2) {
      p.put(l, 0, note, i);
      p.put(l + 1, 0, null, 0, 0xc, 0);
    }
    p.put(16, 0, note, i);
    p.put(28, 0, null, 0, 0xc, 0);
  },
  frappe: (p, i, note) => [0, 4, 8, 12, 16, 18, 20, 22].forEach((l) => p.put(l, 0, note, i)),
  tenue: (p, i, note) => {
    p.put(0, 0, note, i);
    p.put(28, 0, null, 0, 0xc, 0);
  },
};
const NOTE_PAR_DEFAUT: Record<string, string> = { melodie: 'F-2', accord: 'F-2', frappe: 'C-3', tenue: 'F-2' };

const PAR_DEFAUT = [
  'st-01/HallBrass:melodie',
  'st-01/SynBrass:melodie',
  'st-02/ElecGuitar:accord',
  'st-02/BassDrum5:frappe:A#2',
  'st-02/Snare7:frappe:A#2',
  'st-02/HiHat3:frappe:A#2',
  'st-02/Cymbal1:frappe:A#2',
  'cc0/choeur:tenue:A-2',
];

function son(source: string, jeu: string): Instrument {
  const [dossier, nom] = source.split('/');
  const brut = dossier === 'cc0' ? echantillon(nom, 48) : disquette(source, 48, jeu === 'frappe' ? {} : { boucle: true });
  return jeu === 'accord' ? accordDePuissance(brut, `accord ${nom}`, 40) : brut;
}

const sr = 22050;
const parBloc = Math.round(LIGNES * LIGNE * sr);
const demandes = process.argv.slice(2).length ? process.argv.slice(2) : PAR_DEFAUT;
const total = new Float32Array(parBloc * demandes.length);
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const liste: string[] = [];
demandes.forEach((demande, k) => {
  const [source, jeu = 'melodie', note] = demande.split(':');
  if (!JEUX[jeu]) throw new Error(`Jeu inconnu : ${jeu} (melodie, accord, frappe, tenue)`);
  const s = new SongBuilder('planche');
  const i = s.add(son(source, jeu));
  s.sequence([s.pattern((p) => JEUX[jeu](p, i, note ?? NOTE_PAR_DEFAUT[jeu]))], 0, 105);
  const Replayer = defineReplayer();
  const r = new Replayer(sr);
  r.command({ type: 'load', song: packSong(s.build()) });
  r.command({ type: 'play' });
  const g = new Float32Array(parBloc);
  const d = new Float32Array(parBloc);
  r.render(g, d, parBloc);
  for (let x = 0; x < parBloc; x++) total[k * parBloc + x] = (g[x] + d[x]) / 2;
  liste.push(`${String(k + 1).padStart(2)}. ${mmss((k * parBloc) / sr)} — ${source} (${jeu}${note ? `, ${note}` : ''})`);
});

let pic = 1e-9;
for (const v of total) pic = Math.max(pic, Math.abs(v));
const wav = Buffer.alloc(44 + total.length * 2);
wav.write('RIFF', 0);
wav.writeUInt32LE(36 + total.length * 2, 4);
wav.write('WAVE', 8);
wav.write('fmt ', 12);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(sr, 24);
wav.writeUInt32LE(sr * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(total.length * 2, 40);
for (let x = 0; x < total.length; x++) wav.writeInt16LE(Math.round((total[x] / pic) * 0.9 * 32767), 44 + x * 2);
mkdirSync('ecoute', { recursive: true });
writeFileSync('ecoute/planche-de-sons.wav', wav);
try {
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', 'ecoute/planche-de-sons.wav', '-codec:a', 'libmp3lame', '-b:a', '160k', 'ecoute/planche-de-sons.mp3']);
} catch {
  console.log('(pas de ffmpeg : seulement le .wav)');
}
console.log(liste.join('\n'));
console.log(`Durée : ${mmss(total.length / sr)} ; fichier : ecoute/planche-de-sons.mp3`);
