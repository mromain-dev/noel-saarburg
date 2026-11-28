// Prépare les échantillons de la musique à partir d'enregistrements libres (domaine public, CC0).
// Usage : npm run sons
//
// 1. Télécharge chaque enregistrement d'origine dans assets/sources/sons/ (non suivi par git : trop lourd ;
//    les adresses sont figées sur une version précise, le résultat est donc toujours le même).
// 2. Le décode avec ffmpeg (à installer à part, sert seulement ici).
// 3. L'accorde, le coupe, le met en boucle, le passe en 8 bits, comme un échantillon Amiga.
// 4. Écrit assets/sons/<nom>.wav (8 bits, mono, s'ouvre dans un tracker) et assets/sons/sons.json.
//
// Chaque échantillon est accordé pour une note de la partition (`note` doit sonner `hauteur`) :
// sa fréquence d'enregistrement est celle de cette note sur l'Amiga, corrigée par la justesse de l'enregistrement.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const PAULA = 3546894.6;
const PERIODES = { 'C-2': 428, 'F-2': 320, 'C-3': 214 };
const frequenceAmiga = (note) => PAULA / PERIODES[note];
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** « A4 » → 440 Hz (le la du diapason). */
function hz(nom) {
  const m = /^([A-G]#?)(-?\d)$/.exec(nom);
  if (!m) throw new Error(`Note inconnue : ${nom}`);
  return 440 * 2 ** ((NOTES.indexOf(m[1]) + 12 * (Number(m[2]) + 1) - 69) / 12);
}

const VSCO = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/';
const VCSL = 'https://raw.githubusercontent.com/sgossner/VCSL/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/';

/**
 * Les enregistrements. `note` : la note jouée (hauteur réelle, do 4 = do du milieu du piano).
 * Attention : les noms de fichiers de VSCO comptent les octaves à partir de 0 pour le do grave du violoncelle
 * (« C3 » y désigne le do 4), sauf ceux de la harpe.
 */
const SOURCES = {
  flute: { url: `${VSCO}Woodwinds/Flute/susNV/LDFlute_susNV_A3_v1_1.wav`, note: 'A4', origine: 'VSCO 2 CE, flûte, son tenu sans vibrato' },
  harpe: { url: `${VSCO}Strings/Harp/KSHarp_D4_mf.wav`, note: 'D4', origine: 'VSCO 2 CE, harpe de concert' },
  cloche: {
    url: `${VCSL}Idiophones/Struck%20Idiophones/Tubular%20Bells%201/chimes_C4_p_rr1.wav`,
    // Cloche tubulaire : partiels inharmoniques. On entend do 5, la moitié du partiel le plus fort (1 050 Hz).
    hauteur: 525,
    origine: 'VCSL, cloches tubulaires',
  },
  choeur: {
    url: 'https://cdn.freesound.org/previews/763/763910_11744683-hq.mp3',
    note: 'F3',
    origine: 'Freesound n° 763910, ShangusBurger (Shane Vincent), GameSoundCon 2024 : un groupe chante « ah » sur un fa',
    page: 'https://freesound.org/people/ShangusBurger/sounds/763910/',
  },
};
const CORDES = {
  violoncelles: ['E2', 'G2', 'B2', 'D3', 'F3', 'A3'],
  altos: ['C3', 'D3', 'E3', 'G3', 'B3', 'D4', 'F4', 'A4'],
  violons: ['G3', 'A3', 'B3', 'D4', 'F#4', 'A4', 'C5', 'E5', 'G5'],
};
/** Nom de fichier VSCO : une octave de moins que la hauteur réelle. */
const nomVsco = (note) => note.replace(/\d$/, (o) => String(Number(o) - 1));
for (const n of CORDES.violoncelles) SOURCES[`violoncelles-${n}`] = { url: `${VSCO}Strings/Cello%20Section/susvib/susvib_${nomVsco(n)}_v1_1.wav`, note: n, origine: 'VSCO 2 CE, violoncelles' };
for (const n of CORDES.altos) SOURCES[`altos-${n}`] = { url: `${VSCO}Strings/Viola%20Section/susvib/ViolaEns_susvib_${nomVsco(n)}_v1_1.wav`, note: n, origine: 'VSCO 2 CE, altos' };
for (const n of CORDES.violons)
  SOURCES[`violons-${n}`] = { url: `${VSCO}Strings/Violin%20Section/susVib/VlnEns_susVib_${encodeURIComponent(nomVsco(n))}_v1.wav`, note: n, origine: 'VSCO 2 CE, violons' };

/** Les accords de cordes : les notes réelles (comme `CHORDS` de instruments.ts). */
const ACCORDS = {
  F: ['C3', 'F3', 'A3', 'C4', 'A4'],
  Dm: ['D3', 'F3', 'A3', 'D4', 'A4'],
  C: ['C3', 'E3', 'G3', 'C4', 'G4'],
  Bb: ['A#2', 'D3', 'F3', 'A#3', 'F4'],
  Gm: ['G2', 'A#2', 'D3', 'G3', 'D4'],
};

const ICI = new URL('..', import.meta.url);
const CACHE = new URL('assets/sources/sons/', ICI);
const SORTIE = new URL('assets/sons/', ICI);
const SR = 44100;

/* ------------------------------------------------------------------ */

function telecharger(nom, src) {
  const ext = src.url.endsWith('.mp3') ? 'mp3' : 'wav';
  const fichier = new URL(`${nom}.${ext}`, CACHE);
  if (!existsSync(fichier)) {
    console.log(`téléchargement : ${nom}`);
    execFileSync('curl', ['-sfL', '--retry', '3', '-o', fichier.pathname, src.url]);
  }
  return fichier.pathname;
}

/** Décode en mono, flottant, 44,1 kHz. */
function decoder(chemin) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', chemin, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
}

/** Hauteur mesurée (méthode YIN), sur la partie la plus forte du son. */
function mesurer(x) {
  const w = 2048;
  let fort = 0;
  let max = 0;
  for (let i = 0; i + w < x.length; i += 512) {
    let e = 0;
    for (let k = 0; k < w; k++) e += x[i + k] * x[i + k];
    if (e > max) [max, fort] = [e, i];
  }
  const seg = x.subarray(fort, fort + 2 * w + SR / 50);
  const maxT = Math.floor(SR / 50);
  const d = new Float64Array(maxT);
  for (let t = 1; t < maxT; t++) for (let k = 0; k < 2 * w; k++) d[t] += (seg[k] - seg[k + t]) ** 2;
  const cm = new Float64Array(maxT);
  let somme = 0;
  for (let t = 1; t < maxT; t++) {
    somme += d[t];
    cm[t] = (d[t] * t) / somme;
  }
  let t = 20;
  while (t < maxT - 1 && !(cm[t] < 0.15 && cm[t] <= cm[t + 1])) t++;
  if (t >= maxT - 1) for (let u = 20, m = Infinity; u < maxT; u++) if (cm[u] < m) [m, t] = [cm[u], u];
  const [a, b, c] = [cm[t - 1], cm[t], cm[t + 1]];
  const decalage = a - 2 * b + c ? (0.5 * (a - c)) / (a - 2 * b + c) : 0;
  return SR / (t + decalage);
}

/**
 * Hauteur de l'enregistrement : mesurée, et vérifiée contre la note annoncée (à moins d'un quart de ton).
 * La mesure se trompe parfois d'une octave (un harmonique fort) : la note annoncée fixe l'octave.
 */
function hauteurDe(nom, src, x) {
  if (src.hauteur) return src.hauteur;
  const mesure = mesurer(x);
  const f = mesure / 2 ** Math.round(Math.log2(mesure / hz(src.note)));
  const ecart = 1200 * Math.log2(f / hz(src.note));
  if (Math.abs(ecart) > 50) throw new Error(`${nom} : ${f.toFixed(1)} Hz mesuré, loin de ${src.note}`);
  return f;
}

/** Rééchantillonne : `pas` échantillons d'origine par échantillon produit (sinus cardinal fenêtré). */
function reechantillonner(x, pas, longueur) {
  const coupure = Math.min(1, 1 / pas);
  const demi = Math.ceil(16 / coupure);
  const y = new Float32Array(longueur);
  for (let i = 0; i < longueur; i++) {
    const centre = i * pas;
    const i0 = Math.floor(centre);
    let s = 0;
    for (let k = i0 - demi + 1; k <= i0 + demi; k++) {
      if (k < 0 || k >= x.length) continue;
      const u = centre - k;
      const fen = 0.5 + 0.5 * Math.cos((Math.PI * u) / demi);
      const v = u === 0 ? 1 : Math.sin(Math.PI * u * coupure) / (Math.PI * u * coupure);
      s += x[k] * coupure * v * fen;
    }
    y[i] = s;
  }
  return y;
}

/** Retire le silence du début (jusqu'à 2 % du maximum), en gardant 5 ms. */
function debut(x) {
  let pic = 0;
  for (const v of x) pic = Math.max(pic, Math.abs(v));
  let i = 0;
  while (i < x.length && Math.abs(x[i]) < 0.02 * pic) i++;
  return x.subarray(Math.max(0, i - Math.floor(0.005 * SR)));
}

/** Fond la fin de la boucle dans ce qui précède son début : la boucle tourne sans clic. */
function fondreBoucle(f, debutBoucle, fondu) {
  const fin = f.length;
  for (let i = 0; i < fondu; i++) {
    const a = i / fondu;
    const g = Math.sqrt(a);
    const h = Math.sqrt(1 - a);
    f[fin - fondu + i] = f[fin - fondu + i] * h + f[debutBoucle - fondu + i] * g;
  }
}

function eteindre(f, duree) {
  for (let i = 0; i < duree; i++) f[f.length - 1 - i] *= i / duree;
}

const pair = (n) => n - (n % 2);

/** En 8 bits signés, à pleine échelle : le son garde le grain de l'Amiga. */
function huitBits(f) {
  let pic = 1e-9;
  for (const v of f) pic = Math.max(pic, Math.abs(v));
  const out = new Int8Array(pair(f.length));
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-128, Math.min(127, Math.round((f[i] / pic) * 126)));
  return out;
}

function ecrireWav(chemin, data, frequence) {
  const b = Buffer.alloc(44 + data.length);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + data.length, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(frequence, 24);
  b.writeUInt32LE(frequence, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write('data', 36);
  b.writeUInt32LE(data.length, 40);
  for (let i = 0; i < data.length; i++) b[44 + i] = (data[i] + 128) & 0xff;
  writeFileSync(chemin, b);
}

/* ------------------------------------------------------------------ */

mkdirSync(CACHE, { recursive: true });
mkdirSync(SORTIE, { recursive: true });
const sons = {};
const lus = {};
function lire(nom) {
  if (!lus[nom]) {
    const src = SOURCES[nom];
    const x = debut(decoder(telecharger(nom, src)));
    lus[nom] = { x, f0: hauteurDe(nom, src, x) };
  }
  return lus[nom];
}

/**
 * Un instrument à une seule note : rejoué sur `note`, il sonne `hauteur`.
 * `duree` en secondes ; `boucle` : [début, fondu] en secondes, ou rien pour un son qui s'éteint.
 */
function instrument(nom, { source, note, hauteur, duree, boucle, saut = 0 }) {
  const { x, f0 } = lire(source);
  const frequence = (frequenceAmiga(note) * f0) / hauteur;
  const pas = SR / frequence;
  let f = reechantillonner(x.subarray(Math.floor(saut * SR)), pas, Math.floor(duree * frequence));
  let debutBoucle = 0;
  let longueurBoucle = 0;
  if (boucle) {
    // Une boucle d'un nombre entier de périodes, de longueur paire, la plus juste possible.
    const periode = frequence / f0;
    const voulu = (duree - boucle[0]) * frequence;
    let meilleure = [Infinity, 0];
    for (let n = Math.floor((0.8 * voulu) / periode); n <= voulu / periode; n++) {
      const l = n * periode;
      const err = Math.abs(l - 2 * Math.round(l / 2));
      if (err < meilleure[0]) meilleure = [err, 2 * Math.round(l / 2)];
    }
    longueurBoucle = meilleure[1];
    debutBoucle = pair(f.length - longueurBoucle);
    f = f.subarray(0, debutBoucle + longueurBoucle);
    fondreBoucle(f, debutBoucle, Math.floor(boucle[1] * frequence));
  } else eteindre(f, Math.floor(0.15 * frequence));
  const data = huitBits(f);
  ecrireWav(new URL(`${nom}.wav`, SORTIE), data, Math.round(frequence));
  sons[nom] = { boucle: longueurBoucle ? [debutBoucle, longueurBoucle] : null, note, hauteur: Math.round(hauteur * 100) / 100, sources: [source] };
  console.log(`${nom} : ${data.length} octets, ${Math.round(frequence)} Hz, source à ${f0.toFixed(2)} Hz`);
}

/** Un accord de cordes, joué par les pupitres (violoncelles en bas, violons en haut) : rejoué sur C-3, il sonne tel quel. */
function accord(nom, notes, duree = 2.2, boucle = [0.9, 0.5]) {
  const frequence = frequenceAmiga('C-3');
  const n = Math.floor(duree * frequence);
  const f = new Float32Array(n);
  const sources = [];
  notes.forEach((note, k) => {
    const voulue = hz(note);
    const pupitre = voulue < 170 ? 'violoncelles' : voulue < 300 ? 'altos' : 'violons';
    const proche = CORDES[pupitre].reduce((a, b) => (Math.abs(Math.log(hz(b) / voulue)) < Math.abs(Math.log(hz(a) / voulue)) ? b : a));
    const source = `${pupitre}-${proche}`;
    sources.push(source);
    const { x, f0 } = lire(source);
    // Chaque note part un peu après la précédente : les pupitres ne sont jamais tout à fait ensemble.
    const y = reechantillonner(x.subarray(Math.floor(k * 0.012 * SR)), (SR / frequence) * (voulue / f0), n);
    let e = 0;
    for (let i = Math.floor(n / 2); i < n; i++) e += y[i] * y[i];
    const gain = 1 / Math.sqrt(e / (n / 2) + 1e-12);
    for (let i = 0; i < n; i++) f[i] += y[i] * gain;
  });
  const debutBoucle = pair(Math.floor(boucle[0] * frequence));
  fondreBoucle(f, debutBoucle, Math.floor(boucle[1] * frequence));
  const data = huitBits(f);
  ecrireWav(new URL(`${nom}.wav`, SORTIE), data, Math.round(frequence));
  sons[nom] = { boucle: [debutBoucle, data.length - debutBoucle], note: 'C-3', accord: notes, sources };
  console.log(`${nom} : ${data.length} octets, accord ${notes.join(' ')} (${sources.join(', ')})`);
}

instrument('flute', { source: 'flute', note: 'C-2', hauteur: hz('C4'), duree: 1.3, boucle: [0.55, 0.25] });
instrument('harpe', { source: 'harpe', note: 'C-3', hauteur: hz('C4'), duree: 1.7 });
instrument('cloche', { source: 'cloche', note: 'C-3', hauteur: hz('C5'), duree: 3.0 });
// Le chœur chante une octave plus bas que la note écrite : hommes et femmes ensemble, c'est plus doux.
instrument('choeur', { source: 'choeur', note: 'F-2', hauteur: hz('F3'), duree: 2.6, saut: 1.2, boucle: [1.0, 0.45] });
for (const [nom, notes] of Object.entries(ACCORDS)) accord(`cordes-${nom}`, notes);

const credits = Object.fromEntries(Object.entries(SOURCES).map(([nom, s]) => [nom, { origine: s.origine, adresse: s.page ?? s.url }]));
writeFileSync(new URL('sons.json', SORTIE), `${JSON.stringify({ licence: 'CC0 1.0 (domaine public)', sons, sources: credits }, null, 2)}\n`);
console.log('assets/sons/sons.json écrit');
