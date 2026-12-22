/**
 * Instruments du jeu, fabriqués par calcul : aucun enregistrement extérieur.
 * Chaque instrument devient un échantillon 8 bits, comme sur Amiga.
 *
 * Deux fréquences d'enregistrement :
 * - HI (16 574 Hz) : rejoué tel quel sur la note C-3 ;
 * - LO (8 287 Hz) : rejoué tel quel sur la note C-2.
 * Les instruments mélodiques sont accordés pour que C-2 sonne do 4 (do du milieu du piano).
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier pour exporter les .mod.
 */

export const HI = 16574;
export const LO = 8287;

export interface Instrument {
  name: string;
  data: Int8Array;
  volume: number;
  loopStart: number;
  loopLength: number;
}

const TAU = Math.PI * 2;
const C4 = 261.63;
const C5 = 523.25;

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const even = (n: number) => n + (n % 2);

/** Ramène le son à pleine échelle, puis en 8 bits signés. */
function toInt8(f: Float32Array): Int8Array {
  let peak = 1e-9;
  for (const v of f) peak = Math.max(peak, Math.abs(v));
  const out = new Int8Array(even(f.length));
  for (let i = 0; i < f.length; i++) out[i] = Math.max(-128, Math.min(127, Math.round((f[i] / peak) * 124)));
  return out;
}

/** Fond la fin de la boucle dans son début : la boucle tourne sans clic. */
function crossfadeLoop(f: Float32Array, loopStart: number, fade: number): void {
  const end = f.length;
  for (let i = 0; i < fade; i++) {
    const a = i / fade;
    f[end - fade + i] = f[end - fade + i] * (1 - a) + f[loopStart - fade + i] * a;
  }
}

/** `loopStart` positif : l'échantillon boucle de ce point jusqu'à la fin. */
function make(name: string, f: Float32Array, volume: number, loopStart = -1): Instrument {
  const data = toInt8(f);
  if (loopStart < 0) return { name, data, volume, loopStart: 0, loopLength: 0 };
  const start = loopStart - (loopStart % 2);
  return { name, data, volume, loopStart: start, loopLength: data.length - start };
}

/** Une période de dent de scie à bande limitée, en table de 2048 points. */
function sawTable(freq: number, sr: number, rolloff = 1): Float32Array {
  const table = new Float32Array(2048);
  const harmonics = Math.max(1, Math.floor(sr / 2 / freq) - 1);
  for (let h = 1; h <= harmonics; h++) {
    const amp = 1 / Math.pow(h, rolloff);
    for (let i = 0; i < 2048; i++) table[i] += amp * Math.sin((TAU * h * i) / 2048);
  }
  return table;
}

function readTable(table: Float32Array, phase: number): number {
  const p = (phase - Math.floor(phase)) * 2048;
  const i = p | 0;
  const f = p - i;
  return table[i] * (1 - f) + table[(i + 1) & 2047] * f;
}

/** Filtre passe-bande (recette RBJ), pour les voix. */
function bandpass(input: Float32Array, sr: number, freq: number, q: number): Float32Array {
  const w = (TAU * freq) / sr;
  const alpha = Math.sin(w) / (2 * q);
  const b0 = alpha;
  const b2 = -alpha;
  const a0 = 1 + alpha;
  const a1 = -2 * Math.cos(w);
  const a2 = 1 - alpha;
  const out = new Float32Array(input.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    out[i] = y;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Percussions (rejouées sur C-3, ou C-2 pour la timbale)              */
/* ------------------------------------------------------------------ */

export function kick(): Instrument {
  const n = Math.floor(0.3 * HI);
  const f = new Float32Array(n);
  const r = rng(1);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    phase += (TAU * (44 + 115 * Math.exp(-t * 28))) / HI;
    let s = Math.sin(phase) * Math.exp(-t * 7.5);
    if (t < 0.004) s += (r() * 2 - 1) * 0.6 * (1 - t / 0.004);
    f[i] = Math.tanh(s * 1.7);
  }
  return make('kick', f, 64);
}

export function snare(): Instrument {
  const n = Math.floor(0.24 * HI);
  const f = new Float32Array(n);
  const r = rng(2);
  let prev = 0;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    const white = r() * 2 - 1;
    const hp = white - prev;
    prev = white;
    lp += 0.5 * (hp - lp);
    f[i] = lp * 1.4 * Math.exp(-t * 15) + Math.sin(TAU * 185 * t) * 0.8 * Math.exp(-t * 32);
  }
  return make('snare', f, 56);
}

function hatNoise(seconds: number, decay: number, seed: number): Float32Array {
  const n = Math.floor(seconds * HI);
  const f = new Float32Array(n);
  const r = rng(seed);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const white = r() * 2 - 1;
    f[i] = (white - prev) * Math.exp((-i / HI) * decay);
    prev = white;
  }
  return f;
}

export function hat(): Instrument {
  return make('hihat', hatNoise(0.07, 70, 3), 34);
}

export function openHat(): Instrument {
  return make('open hihat', hatNoise(0.32, 10, 4), 36);
}

export function crash(): Instrument {
  const f = hatNoise(1.0, 2.8, 5);
  const r = rng(6);
  for (let i = 0; i < f.length; i++) f[i] = f[i] * 0.8 + (r() * 2 - 1) * 0.25 * Math.exp((-i / HI) * 3);
  return make('crash', f, 44);
}

/** Timbale accordée en ré 2 quand elle est jouée sur C-2. */
export function timpani(): Instrument {
  const n = Math.floor(1.4 * LO);
  const f = new Float32Array(n);
  const r = rng(7);
  const partials: [number, number, number][] = [
    [1, 1, 3],
    [1.5, 0.45, 4.5],
    [1.99, 0.3, 6],
    [2.44, 0.18, 8],
  ];
  const phases = partials.map(() => 0);
  for (let i = 0; i < n; i++) {
    const t = i / LO;
    const bend = 1 + 0.06 * Math.exp(-t * 20);
    let s = 0;
    partials.forEach(([ratio, amp, decay], k) => {
      phases[k] += (TAU * 73.42 * ratio * bend) / LO;
      s += Math.sin(phases[k]) * amp * Math.exp(-t * decay);
    });
    if (t < 0.02) s += (r() * 2 - 1) * 0.5 * (1 - t / 0.02);
    f[i] = s;
  }
  return make('timpani', f, 52);
}

/* ------------------------------------------------------------------ */
/* Instruments mélodiques                                              */
/* ------------------------------------------------------------------ */

/** Basse pincée, dont le filtre se referme : do 3 sur C-2. */
export function bass(): Instrument {
  const n = Math.floor(0.5 * HI);
  const f = new Float32Array(n);
  const harmonics = Math.floor(HI / 2 / C4) - 1;
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    let s = Math.sin(TAU * (C4 / 2) * t) * 0.6 * Math.exp(-t * 3);
    for (let h = 1; h <= harmonics; h++) s += (Math.sin(TAU * C4 * h * t) / h) * Math.exp(-t * (2.5 + h * 1.3));
    f[i] = Math.tanh(s * 1.3);
  }
  return make('bass', f, 40);
}

/** Onde carrée à 25 %, la puce des arpèges : do 4 sur C-2. */
export function chip(): Instrument {
  const period = HI / C5;
  let best = 1;
  let err = 1;
  for (let k = 1; k <= 64; k++) {
    const len = k * period;
    const e = Math.abs(len - 2 * Math.round(len / 2));
    if (e < err) {
      err = e;
      best = k;
    }
  }
  const len = 2 * Math.round((best * period) / 2);
  const f = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const phase = (i * best) / len;
    f[i] = phase - Math.floor(phase) < 0.25 ? 0.8 : -0.8;
  }
  return make('chip pulse', f, 30, 0);
}

/** Lead : deux dents de scie désaccordées, tenues en boucle : do 4 sur C-2. */
export function lead(): Instrument {
  const n = even(Math.floor(0.7 * HI));
  const f = new Float32Array(n);
  const table = sawTable(C5 * 1.01, HI, 1.25);
  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    p1 += (C5 * Math.pow(2, 6 / 1200)) / HI;
    p2 += (C5 * Math.pow(2, -6 / 1200)) / HI;
    const attack = Math.min(1, t / 0.015);
    f[i] = (readTable(table, p1) + readTable(table, p2)) * 0.5 * attack;
  }
  const loopStart = even(Math.floor(0.2 * HI));
  crossfadeLoop(f, loopStart, Math.floor(0.15 * HI));
  return make('lead saw', f, 54, loopStart);
}

/** Flûte de Pan : un son presque pur, un peu de souffle à l'attaque. Do 5 sur C-3. */
export function panflute(): Instrument {
  const n = even(Math.floor(0.8 * HI));
  const f = new Float32Array(n);
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x3fffffff - 1;
  };
  let breath = 0;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    // Le souffle : un bruit adouci, fort au début, qui reste en filigrane.
    breath += (rnd() - breath) * 0.35;
    const air = breath * (0.5 * Math.exp(-t * 28) + 0.05);
    // Pas de vibrato dans l'échantillon : il se briserait à chaque tour de boucle et changerait de vitesse
    // avec la note. Le lecteur l'ajoute là où la partition le demande (« ~ »), juste à toute hauteur.
    phase += (TAU * C5) / HI;
    const tone = Math.sin(phase) + 0.22 * Math.sin(2 * phase) + 0.06 * Math.sin(3 * phase);
    f[i] = (tone * Math.min(1, t / 0.035) + air) * 0.8;
  }
  // La boucle dure un nombre entier de périodes de la note : la fin se raccorde au début sans battement ni fausse note.
  const loopLength = even(Math.round((Math.round(C5 * 0.5) * HI) / C5));
  const loopStart = n - loopLength;
  crossfadeLoop(f, loopStart, Math.floor(0.2 * HI));
  return make('pan flute', f, 50, loopStart);
}

/** Harpe : partiels qui s'éteignent, les aigus d'abord : do 4 sur C-2. */
export function harp(): Instrument {
  const n = Math.floor(1.0 * HI);
  const f = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    let s = 0;
    for (let h = 1; h <= 10; h++) {
      if (C5 * h > HI / 2) break;
      s += (Math.sin(TAU * C5 * h * t) / Math.pow(h, 1.4)) * Math.exp(-t * (1.6 + h * 0.9));
    }
    f[i] = s * Math.min(1, t / 0.002);
  }
  return make('harp', f, 22);
}

/** Cloche lointaine, aux partiels inharmoniques : do 4 sur C-2. */
export function bell(): Instrument {
  const n = Math.floor(1.1 * HI);
  const f = new Float32Array(n);
  const parts: [number, number, number][] = [
    [1, 1, 1.6],
    [2, 0.55, 2.2],
    [2.4, 0.4, 3],
    [3, 0.28, 3.5],
    [4.5, 0.2, 5],
    [5.33, 0.14, 6],
  ];
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    let s = 0;
    for (const [ratio, amp, decay] of parts) if (C5 * ratio < HI / 2) s += Math.sin(TAU * C5 * ratio * t) * amp * Math.exp(-t * decay);
    f[i] = s * Math.min(1, t / 0.003);
  }
  return make('bell', f, 30);
}

/** Cuivres, attaque brillante qui s'adoucit : do 3 sur C-2. */
export function brass(): Instrument {
  const n = Math.floor(0.45 * HI);
  const f = new Float32Array(n);
  const bright = sawTable(C4, HI, 1);
  const dull = sawTable(C4, HI, 2.2);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    p += C4 / HI;
    const b = Math.exp(-t * 9);
    const amp = Math.min(1, t / 0.012) * (0.65 + 0.35 * Math.exp(-t * 6)) * (t > 0.33 ? Math.max(0, 1 - (t - 0.33) / 0.12) : 1);
    f[i] = (readTable(bright, p) * b + readTable(dull, p) * (1 - b)) * amp;
  }
  return make('brass stab', f, 54);
}

/**
 * Chœur « ah » : cinq voix légèrement désaccordées et un souffle, filtrés comme une voyelle sombre.
 * Les formants sont ceux d'une vraie voix quand l'échantillon est rejoué sur C-3 (do 5) :
 * la mélodie reste à moins d'une octave de ce point, la voix garde donc sa couleur.
 * Pas de vibrato commun : chaque voix ondule à peine, à son propre rythme, comme dans un vrai chœur.
 */
export function choir(): Instrument {
  const n = even(Math.floor(1.0 * HI));
  const src = new Float32Array(n);
  const table = sawTable(C5, HI, 1.2);
  const detunes = [-11, -5, 0, 4, 10];
  const rates = [4.9, 5.4, 5.1, 5.7, 5.2];
  const phases = detunes.map((_, k) => (k * 0.21) % 1);
  const r = rng(11);
  let breath = 0;
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    let s = 0;
    detunes.forEach((cents, k) => {
      const wobble = 1 + 0.0025 * Math.sin(TAU * rates[k] * t + k);
      phases[k] += (C5 * Math.pow(2, cents / 1200) * wobble) / HI;
      s += readTable(table, phases[k]);
    });
    breath += 0.2 * (r() * 2 - 1 - breath);
    src[i] = (s / detunes.length + breath * 0.25) * Math.min(1, t / 0.18);
  }
  const f1 = bandpass(src, HI, 700, 5);
  const f2 = bandpass(src, HI, 1100, 6);
  const f3 = bandpass(src, HI, 2600, 7);
  const f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = f1[i] + f2[i] * 0.5 + f3[i] * 0.15;
  const loopStart = even(Math.floor(0.4 * HI));
  crossfadeLoop(f, loopStart, Math.floor(0.25 * HI));
  return make('choir aah', f, 48, loopStart);
}

/** Accords de cordes, comme les accords échantillonnés de l'époque. Jouer sur C-2. */
export const CHORDS: Record<string, number[]> = {
  Dm: [146.83, 174.61, 220.0, 293.66, 440.0],
  Bb: [116.54, 146.83, 174.61, 233.08, 349.23],
  F: [130.81, 174.61, 220.0, 261.63, 440.0],
  C: [130.81, 164.81, 196.0, 261.63, 392.0],
  Gm: [98.0, 116.54, 146.83, 196.0, 293.66],
  A: [110.0, 138.59, 164.81, 220.0, 329.63],
  Eb: [155.56, 196.0, 233.08, 311.13, 466.16],
};

const chordCache = new Map<string, Instrument>();

export function strings(chord: string): Instrument {
  const hit = chordCache.get(chord);
  if (hit) return hit;
  const notes = CHORDS[chord];
  const n = even(Math.floor(1.8 * LO));
  const f = new Float32Array(n);
  const voices = notes.flatMap((freq, k) =>
    [-7, 7].map((cents, j) => ({ table: sawTable(freq, LO, 1.15), step: (freq * Math.pow(2, cents / 1200)) / LO, phase: (k * 0.37 + j * 0.5) % 1 })),
  );
  for (let i = 0; i < n; i++) {
    const t = i / LO;
    let s = 0;
    for (const v of voices) {
      v.phase += v.step;
      s += readTable(v.table, v.phase);
    }
    const attack = t < 0.35 ? Math.sin(((t / 0.35) * Math.PI) / 2) : 1;
    f[i] = s * attack;
  }
  const loopStart = even(Math.floor(0.6 * LO));
  crossfadeLoop(f, loopStart, Math.floor(0.3 * LO));
  const inst = make(`strings ${chord}`, f, 40, loopStart);
  chordCache.set(chord, inst);
  return inst;
}

/* ------------------------------------------------------------------ */
/* Percussions martiales et cuivres graves (prologue de l'intro)       */
/* ------------------------------------------------------------------ */

/** Grand tambour de guerre, peau grave qui retombe : la 1 sur C-2. */
export function warDrum(): Instrument {
  const n = Math.floor(1.3 * LO);
  const f = new Float32Array(n);
  const r = rng(21);
  const parts: [number, number, number][] = [
    [1, 1, 4],
    [1.6, 0.35, 6],
    [2.3, 0.15, 9],
  ];
  const phases = parts.map(() => 0);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / LO;
    const bend = 1 + 0.5 * Math.exp(-t * 25);
    let s = 0;
    parts.forEach(([ratio, amp, decay], k) => {
      phases[k] += (TAU * 55 * ratio * bend) / LO;
      s += Math.sin(phases[k]) * amp * Math.exp(-t * decay);
    });
    lp += 0.3 * (r() * 2 - 1 - lp);
    if (t < 0.03) s += lp * 1.4 * (1 - t / 0.03);
    f[i] = Math.tanh(s * 1.5);
  }
  return make('war drum', f, 64);
}

/** Enclume : un choc métallique bref, aux partiels inharmoniques. Jouer sur C-3. */
export function anvil(): Instrument {
  const n = Math.floor(0.6 * HI);
  const f = new Float32Array(n);
  const r = rng(22);
  const parts: [number, number, number][] = [
    [1, 1, 6],
    [2.76, 0.6, 9],
    [5.4, 0.4, 12],
    [8.93, 0.25, 16],
  ];
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    let s = 0;
    for (const [ratio, amp, decay] of parts) if (620 * ratio < HI / 2) s += Math.sin(TAU * 620 * ratio * t) * amp * Math.exp(-t * decay);
    if (t < 0.005) s += (r() * 2 - 1) * (1 - t / 0.005);
    f[i] = s;
  }
  return make('anvil', f, 34);
}

/** Cor grave tenu, deux cuivres légèrement désaccordés : do 3 sur C-2. */
export function horn(): Instrument {
  const n = even(Math.floor(0.7 * HI));
  const f = new Float32Array(n);
  const table = sawTable(C4, HI, 1.8);
  let p1 = 0;
  let p2 = 0.4;
  for (let i = 0; i < n; i++) {
    const t = i / HI;
    p1 += (C4 * Math.pow(2, 5 / 1200)) / HI;
    p2 += (C4 * Math.pow(2, -5 / 1200)) / HI;
    f[i] = (readTable(table, p1) + readTable(table, p2)) * 0.5 * Math.min(1, t / 0.07);
  }
  const loopStart = even(Math.floor(0.25 * HI));
  crossfadeLoop(f, loopStart, Math.floor(0.15 * HI));
  return make('horn', f, 36, loopStart);
}

/** Même son, autre nom et autre volume : pour des nuances (caisse claire douce, forte…). */
export function variant(inst: Instrument, name: string, volume: number): Instrument {
  return { ...inst, name, volume };
}

/* ------------------------------------------------------------------ */
/* Synthèse du thème du studio (src/music/studio.ts)                   */
/* Basses, nappes et souffles calculés : peu de mémoire, accord parfait */
/* ------------------------------------------------------------------ */

/** Basse du galop : un sinus grave et une dent de scie dont le filtre se referme. Do 2 sur C-2. */
export function basseGalop(): Instrument {
  const sr = LO;
  const f0 = 65.41;
  const n = even(Math.floor(0.45 * sr));
  const f = new Float32Array(n);
  const harmoniques = Math.floor(sr / 2 / f0) - 1;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    // Un filtre plus ouvert qu'une basse pincée : les harmoniques 2 à 5 restent, pour le corps (150 à 400 Hz).
    let s = Math.sin(TAU * f0 * t) * 0.8;
    for (let h = 2; h <= harmoniques; h++) s += (Math.sin(TAU * f0 * h * t) / Math.pow(h, 0.9)) * Math.exp(-t * (3 + h * 1.1));
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 2.4);
    f[i] = Math.tanh(s * 1.5) * env;
  }
  return make('basse galop', f, 64);
}

/** Nappe : trois dents de scie un peu désaccordées, attaque lente, tenue en boucle. Do 3 sur C-2. */
export function nappe(): Instrument {
  const sr = LO;
  const f0 = 130.81;
  const n = even(Math.floor(1.6 * sr));
  const f = new Float32Array(n);
  const table = sawTable(f0 * 1.01, sr, 1.5);
  const ecarts = [-9, 0, 8].map((c) => (f0 * Math.pow(2, c / 1200)) / sr);
  const phases = [0, 0.33, 0.66];
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let s = 0;
    for (let k = 0; k < 3; k++) {
      phases[k] += ecarts[k];
      s += readTable(table, phases[k]);
    }
    f[i] = (s / 3) * Math.min(1, t / 0.25);
  }
  const boucle = even(Math.floor(0.5 * sr));
  crossfadeLoop(f, boucle, Math.floor(0.3 * sr));
  return make('nappe', f, 48, boucle);
}

/** Souffle qui monte : un bruit filtré dont la bande grimpe de 250 à 3 000 Hz en une mesure, et qui enfle. Jouer sur C-2. */
export function souffle(): Instrument {
  const sr = LO;
  const n = even(Math.floor(2.3 * sr));
  const f = new Float32Array(n);
  const r = rng(7);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const w = (TAU * 250 * Math.pow(12, u)) / sr;
    const alpha = Math.sin(w) / (2 * 2.5);
    const a0 = 1 + alpha;
    const x = r() * 2 - 1;
    const y = (alpha * x - alpha * x2 + 2 * Math.cos(w) * y1 - (1 - alpha) * y2) / a0;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    f[i] = y * (0.12 + 0.88 * u * u);
  }
  return make('souffle', f, 48);
}

/**
 * Un accord de puissance échantillonné : la note, sa quinte et son octave mêlées en un seul son
 * (la quinte et l'octave lues plus vite dans le même échantillon), tenu par une boucle fondue sans clic.
 */
export function accordDePuissance(source: Instrument, nom: string, volume: number): Instrument {
  const sr = LO;
  const pair = (x: number) => Math.floor(x) - (Math.floor(x) % 2);
  const n = pair(1.3 * sr);
  const { data, loopStart, loopLength } = source;
  const lire = (position: number) => {
    let p = position;
    if (loopLength > 2 && p >= loopStart + loopLength) p = loopStart + ((p - loopStart) % loopLength);
    if (p >= data.length - 1) return 0;
    const i = Math.floor(p);
    const f = p - i;
    return data[i] * (1 - f) + data[i + 1] * f;
  };
  const quinte = Math.pow(2, 7 / 12);
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) mix[i] = lire(i) + 0.75 * lire(i * quinte) + 0.55 * lire(i * 2);
  const boucle = pair(0.45 * sr);
  const fondu = Math.floor(0.2 * sr);
  for (let k = 0; k < fondu; k++) {
    const a = k / fondu;
    mix[n - fondu + k] = mix[n - fondu + k] * (1 - a) + mix[boucle - fondu + k] * a;
  }
  let pic = 1e-9;
  for (const v of mix) pic = Math.max(pic, Math.abs(v));
  const sortie = new Int8Array(n);
  for (let i = 0; i < n; i++) sortie[i] = Math.round((mix[i] / pic) * 124);
  return { name: nom, data: sortie, volume, loopStart: boucle, loopLength: n - boucle };
}
