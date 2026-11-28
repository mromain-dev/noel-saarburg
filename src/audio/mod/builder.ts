import { CHANNELS, ROWS, emptyPattern, noteToPeriod } from './format.ts';
import type { ModCell, ModPattern, ModSample, ModSong } from './format.ts';
import type { Instrument } from './instruments.ts';

/**
 * Petit langage pour écrire les motifs comme dans un tracker.
 *
 * Une piste est une suite de jetons séparés par des espaces, un jeton par pas :
 *   D-2        note (de C-1 à B-3) ;
 *   D-2a37     note + arpège 0-3-7 (accord mineur), entretenu sur les « - » qui suivent ;
 *   A-2~34     note + vibrato (vitesse 3, profondeur 4), entretenu sur les « - » ;
 *   D-2v20     note + volume (hexadécimal, de 00 à 40) ;
 *   D-2@3      note jouée par l'instrument n° 3 ;
 *   -          on tient la note (et son effet) ;
 *   ^          on coupe la note ;
 *   xA02       effet seul (ici : le volume baisse de 2) ;
 *   .          rien.
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier.
 */

export class PatternWriter {
  cells: ModPattern;

  constructor() {
    this.cells = emptyPattern();
  }

  put(row: number, ch: number, note: string | null, inst: number, effect = 0, param = 0): this {
    if (row < 0 || row >= ROWS || ch < 0 || ch >= CHANNELS) throw new Error(`Case hors motif : ligne ${row}, voie ${ch}`);
    const c: ModCell = this.cells[row][ch];
    if (note) {
      c.period = noteToPeriod(note);
      c.sample = inst;
    }
    if (effect || param) {
      c.effect = effect;
      c.param = param;
    }
    return this;
  }

  /** Une piste mélodique. Chaque jeton occupe `step` lignes, à partir de la ligne `from`. */
  track(ch: number, inst: number, text: string, step = 1, from = 0): this {
    const tokens = text.trim().split(/\s+/).filter(Boolean);
    let carry: [number, number] | null = null;
    tokens.forEach((tok, i) => {
      const row = from + i * step;
      let fx: [number, number] | null = null;
      if (tok === '.') {
        carry = null;
        return;
      }
      if (tok === '-') {
        fx = carry;
      } else if (tok === '^') {
        carry = null;
        this.put(row, ch, null, 0, 0xc, 0);
        return;
      } else if (tok[0] === 'x') {
        const e = parseInt(tok.slice(1, 2), 16);
        const p = parseInt(tok.slice(2, 4), 16);
        fx = [e, p];
        carry = fx;
      } else {
        const m = /^([A-G][-#][1-3])((?:[@va~][0-9A-Fa-f]+)*)$/.exec(tok);
        if (!m) throw new Error(`Jeton inconnu : ${tok}`);
        let instrument = inst;
        let volume: number | null = null;
        let effect: [number, number] | null = null;
        let cont: [number, number] | null = null;
        for (const [, kind, value] of m[2].matchAll(/([@va~])([0-9A-Fa-f]+)/g)) {
          if (kind === '@') instrument = Number(value);
          if (kind === 'v') volume = parseInt(value, 16);
          if (kind === 'a') {
            effect = [0x0, parseInt(value, 16)];
            cont = effect;
          }
          if (kind === '~') {
            effect = [0x4, parseInt(value, 16)];
            cont = [0x4, 0x00];
          }
        }
        if (!effect && volume !== null) effect = [0xc, volume];
        this.put(row, ch, m[1], instrument, effect?.[0] ?? 0, effect?.[1] ?? 0);
        carry = cont;
        fx = null;
      }
      if (fx) this.put(row, ch, null, 0, fx[0], fx[1]);
      // Les lignes intermédiaires entretiennent l'arpège ou le vibrato.
      if (carry) for (let k = 1; k < step; k++) this.put(row + k, ch, null, 0, carry[0], carry[1]);
    });
    return this;
  }

  /** Une piste de percussions : un caractère par ligne, « . » pour rien. */
  drums(ch: number, text: string, kit: Record<string, { inst: number; note?: string; volume?: number }>, from = 0): this {
    [...text.replace(/\s+/g, '')].forEach((char, i) => {
      if (char === '.') return;
      const k = kit[char];
      if (!k) throw new Error(`Percussion inconnue : ${char}`);
      this.put(from + i, ch, k.note ?? 'C-3', k.inst, k.volume !== undefined ? 0xc : 0, k.volume ?? 0);
    });
    return this;
  }
}

export class SongBuilder {
  title: string;
  samples: ModSample[];
  patterns: ModPattern[];
  order: number[];
  restart: number;
  ids: Map<string, number>;

  constructor(title: string) {
    this.title = title;
    this.samples = [];
    this.patterns = [];
    this.order = [];
    this.restart = 0;
    this.ids = new Map();
  }

  /** Ajoute un instrument et renvoie son numéro (à partir de 1). */
  add(inst: Instrument): number {
    const known = this.ids.get(inst.name);
    if (known) return known;
    this.samples.push({ name: inst.name, data: inst.data, volume: inst.volume, finetune: 0, loopStart: inst.loopStart, loopLength: inst.loopLength });
    this.ids.set(inst.name, this.samples.length);
    return this.samples.length;
  }

  pattern(write: (p: PatternWriter) => void): number {
    const p = new PatternWriter();
    write(p);
    this.patterns.push(p.cells);
    return this.patterns.length - 1;
  }

  /** Ordre des motifs ; la boucle reprend à `restart`. Le tempo est écrit au tout début. */
  sequence(order: number[], restart: number, bpm: number): this {
    this.order = order;
    this.restart = restart;
    const first = this.patterns[order[0]];
    const free = first[0].findIndex((c) => !c.effect && !c.param);
    if (free < 0) throw new Error('Aucune voie libre pour le tempo à la première ligne');
    first[0][free].effect = 0xf;
    first[0][free].param = bpm;
    return this;
  }

  build(): ModSong {
    return { title: this.title, samples: this.samples, patterns: this.patterns, order: this.order, restart: this.restart };
  }
}
