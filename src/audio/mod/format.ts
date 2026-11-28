/**
 * Le format de module ProTracker (« .mod ») de l'Amiga : 4 voies, 31 échantillons 8 bits,
 * des motifs de 64 lignes. Les morceaux du jeu sont écrits dans ce format :
 * on peut les ouvrir et les retoucher dans OpenMPT ou MilkyTracker.
 *
 * Ce fichier ne contient que de la syntaxe TypeScript effaçable : Node peut l'exécuter tel quel.
 */

export const ROWS = 64;
export const CHANNELS = 4;
/** Horloge de la puce son Paula (Amiga PAL), divisée par deux : fréquence = PAULA / période. */
export const PAULA = 3546894.6;

/** Périodes ProTracker, de C-1 à B-3 (sans accord fin). */
export const PERIODS = [
  856, 808, 762, 720, 678, 640, 604, 570, 538, 508, 480, 453, 428, 404, 381, 360, 339, 320, 302, 285, 269, 254, 240, 226, 214, 202, 190,
  180, 170, 160, 151, 143, 135, 127, 120, 113,
];
const NAMES = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];

/** « D-2 » → période. Lève une erreur si la note sort de la tessiture ProTracker. */
export function noteToPeriod(note: string): number {
  const name = note.slice(0, 2).toUpperCase();
  const octave = Number(note.slice(2));
  const idx = NAMES.indexOf(name);
  const i = (octave - 1) * 12 + idx;
  if (idx < 0 || !Number.isInteger(octave) || i < 0 || i >= PERIODS.length) throw new Error(`Note hors tessiture : ${note}`);
  return PERIODS[i];
}

export function periodToNote(period: number): string {
  const i = PERIODS.indexOf(period);
  return i < 0 ? '???' : `${NAMES[i % 12]}${Math.floor(i / 12) + 1}`;
}

/** Décale une note de n demi-tons : transpose('D-2', 7) → 'A-2'. */
export function transpose(note: string, semitones: number): string {
  const i = PERIODS.indexOf(noteToPeriod(note)) + semitones;
  if (i < 0 || i >= PERIODS.length) throw new Error(`Transposition hors tessiture : ${note} ${semitones}`);
  return `${NAMES[i % 12]}${Math.floor(i / 12) + 1}`;
}

export interface ModSample {
  name: string;
  /** Données 8 bits signées. */
  data: Int8Array;
  /** Volume par défaut, de 0 à 64. */
  volume: number;
  finetune: number;
  /** Début et longueur de la boucle, en octets (pairs). Longueur 0 : pas de boucle. */
  loopStart: number;
  loopLength: number;
}

export interface ModCell {
  period: number;
  sample: number;
  effect: number;
  param: number;
}

export type ModPattern = ModCell[][];

export interface ModSong {
  title: string;
  samples: ModSample[];
  patterns: ModPattern[];
  order: number[];
  restart: number;
}

export function emptyPattern(): ModPattern {
  return Array.from({ length: ROWS }, () => Array.from({ length: CHANNELS }, () => ({ period: 0, sample: 0, effect: 0, param: 0 })));
}

function ascii(text: string, length: number): Uint8Array {
  const out = new Uint8Array(length);
  const clean = text.normalize('NFD').replace(/[^\x20-\x7e]/g, '');
  for (let i = 0; i < Math.min(length, clean.length); i++) out[i] = clean.charCodeAt(i);
  return out;
}

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  let s = '';
  for (let i = start; i < start + length && bytes[i] !== 0; i++) s += String.fromCharCode(bytes[i]);
  return s;
}

/** Les 4 octets d'une case de motif, comme dans le fichier. */
export function encodeCell(c: ModCell, out: Uint8Array, at: number): void {
  out[at] = (c.sample & 0xf0) | ((c.period >> 8) & 0x0f);
  out[at + 1] = c.period & 0xff;
  out[at + 2] = ((c.sample & 0x0f) << 4) | (c.effect & 0x0f);
  out[at + 3] = c.param & 0xff;
}

/** Tous les motifs du morceau, à la suite, au format du fichier (1024 octets par motif). */
export function encodePatterns(song: ModSong): Uint8Array {
  const count = Math.max(...song.order) + 1;
  const out = new Uint8Array(count * 1024);
  for (let p = 0; p < count; p++) {
    const pat = song.patterns[p] ?? emptyPattern();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < CHANNELS; c++) encodeCell(pat[r][c], out, p * 1024 + r * 16 + c * 4);
  }
  return out;
}

export function writeMod(song: ModSong): Uint8Array {
  if (song.samples.length > 31) throw new Error('31 échantillons au plus');
  const patterns = encodePatterns(song);
  const sampleBytes = song.samples.reduce((n, s) => n + s.data.length + (s.data.length % 2), 0);
  const out = new Uint8Array(1084 + patterns.length + sampleBytes);
  const view = new DataView(out.buffer);
  out.set(ascii(song.title, 20), 0);
  for (let i = 0; i < 31; i++) {
    const s = song.samples[i];
    const at = 20 + i * 30;
    if (!s) {
      view.setUint16(at + 28, 1);
      continue;
    }
    out.set(ascii(s.name, 22), at);
    view.setUint16(at + 22, (s.data.length + (s.data.length % 2)) / 2);
    out[at + 24] = s.finetune & 0x0f;
    out[at + 25] = Math.max(0, Math.min(64, s.volume));
    view.setUint16(at + 26, s.loopLength > 2 ? s.loopStart / 2 : 0);
    view.setUint16(at + 28, s.loopLength > 2 ? s.loopLength / 2 : 1);
  }
  out[950] = song.order.length;
  out[951] = song.restart;
  song.order.forEach((p, i) => (out[952 + i] = p));
  out.set(ascii('M.K.', 4), 1080);
  out.set(patterns, 1084);
  let at = 1084 + patterns.length;
  for (const s of song.samples) {
    out.set(new Uint8Array(s.data.buffer, s.data.byteOffset, s.data.length), at);
    at += s.data.length + (s.data.length % 2);
  }
  return out;
}

export function readMod(bytes: Uint8Array): ModSong {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = readAscii(bytes, 1080, 4);
  if (!['M.K.', 'M!K!', '4CHN', 'FLT4'].includes(tag)) throw new Error(`Module non reconnu (${tag})`);
  const length = bytes[950];
  const order = Array.from(bytes.slice(952, 952 + length));
  const count = Math.max(...Array.from(bytes.slice(952, 1080))) + 1;
  const patterns: ModPattern[] = [];
  for (let p = 0; p < count; p++) {
    const pat = emptyPattern();
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < CHANNELS; c++) {
        const o = 1084 + p * 1024 + r * 16 + c * 4;
        pat[r][c] = {
          sample: (bytes[o] & 0xf0) | (bytes[o + 2] >> 4),
          period: ((bytes[o] & 0x0f) << 8) | bytes[o + 1],
          effect: bytes[o + 2] & 0x0f,
          param: bytes[o + 3],
        };
      }
    patterns.push(pat);
  }
  const samples: ModSample[] = [];
  let at = 1084 + count * 1024;
  for (let i = 0; i < 31; i++) {
    const h = 20 + i * 30;
    const len = view.getUint16(h + 22) * 2;
    const loopLength = view.getUint16(h + 28) * 2;
    const data = new Int8Array(bytes.buffer.slice(bytes.byteOffset + at, bytes.byteOffset + at + len));
    at += len;
    if (len === 0) continue;
    samples[i] = {
      name: readAscii(bytes, h, 22),
      data,
      volume: bytes[h + 25],
      finetune: bytes[h + 24] & 0x0f,
      loopStart: loopLength > 2 ? view.getUint16(h + 26) * 2 : 0,
      loopLength: loopLength > 2 ? loopLength : 0,
    };
  }
  return { title: readAscii(bytes, 0, 20), samples, patterns, order, restart: bytes[951] < length ? bytes[951] : 0 };
}

/** Morceau prêt pour le lecteur : échantillons en nombres flottants, motifs bruts. */
export interface PackedSong {
  samples: ({ data: Float32Array; volume: number; loopStart: number; loopLength: number } | null)[];
  patterns: Uint8Array;
  order: number[];
  restart: number;
}

export function packSong(song: ModSong): PackedSong {
  return {
    samples: Array.from({ length: 31 }, (_, i) => {
      const s = song.samples[i];
      if (!s) return null;
      const data = new Float32Array(s.data.length);
      for (let k = 0; k < data.length; k++) data[k] = s.data[k] / 128;
      return { data, volume: s.volume, loopStart: s.loopStart, loopLength: s.loopLength };
    }),
    patterns: encodePatterns(song),
    order: song.order.slice(),
    restart: song.restart,
  };
}
