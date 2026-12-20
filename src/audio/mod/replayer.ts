/**
 * Lecteur de modules ProTracker : lit les motifs ligne par ligne, applique les effets
 * à chaque « tick » et mélange les 4 voies, comme la puce Paula de l'Amiga.
 *
 * IMPORTANT : `defineReplayer` doit rester autonome (aucune variable extérieure,
 * aucun champ de classe initialisé hors du constructeur). Son code source est
 * recopié tel quel dans l'AudioWorklet, qui tourne à part du jeu.
 */

export interface ReplayerSample {
  data: Float32Array;
  volume: number;
  loopStart: number;
  loopLength: number;
}

export interface ReplayerSong {
  samples: (ReplayerSample | null)[];
  patterns: Uint8Array;
  order: number[];
  restart: number;
}

export type ReplayerCommand =
  | { type: 'load'; song: ReplayerSong }
  | { type: 'play'; order?: number }
  | { type: 'stop' }
  | { type: 'pause'; value: boolean }
  | { type: 'gain'; channel: number; value: number }
  /**
   * Section : le lecteur tourne en boucle sur `length` positions à partir de `start`.
   * Une nouvelle section prend le relais à la prochaine barre de mesure (toutes les `bar` lignes, 16 par défaut),
   * à la même place dans la section : les sections sont écrites en parallèle. `length` à 0 : plus de section.
   */
  | { type: 'section'; start: number; length: number; bar?: number };

export interface ReplayerApi {
  command(msg: ReplayerCommand): void;
  render(left: Float32Array, right: Float32Array, frames: number): void;
  readonly orderPos: number;
  readonly row: number;
  readonly speed: number;
  readonly bpm: number;
}

export function defineReplayer(): new (sampleRate: number) => ReplayerApi {
  const PAULA = 3546894.6;
  const SINE = [0, 24, 49, 74, 97, 120, 141, 161, 180, 197, 212, 224, 235, 244, 250, 253, 255, 253, 250, 244, 235, 224, 212, 197, 180, 161, 141, 120, 97, 74, 49, 24];
  // Stéréo de l'Amiga : voies 1 et 4 à gauche, 2 et 3 à droite, adoucie pour le casque.
  const PAN_L = [0.68, 0.32, 0.32, 0.68];
  const PAN_R = [0.32, 0.68, 0.68, 0.32];

  interface Voice {
    sample: ReplayerSample | null;
    sampleIndex: number;
    active: boolean;
    pos: number;
    period: number;
    outPeriod: number;
    volume: number;
    effect: number;
    param: number;
    portaTarget: number;
    portaSpeed: number;
    vibPos: number;
    vibPhase: number;
    vibTime: number;
    vibSpeed: number;
    vibDepth: number;
    delayPeriod: number;
    gain: number;
    gainTarget: number;
  }

  const voice = (): Voice => ({
    sample: null,
    sampleIndex: -1,
    active: false,
    pos: 0,
    period: 428,
    outPeriod: 428,
    volume: 0,
    effect: 0,
    param: 0,
    portaTarget: 0,
    portaSpeed: 0,
    vibPos: 0,
    vibPhase: 0,
    vibTime: 0,
    vibSpeed: 0,
    vibDepth: 0,
    delayPeriod: 0,
    gain: 1,
    gainTarget: 1,
  });

  class Replayer implements ReplayerApi {
    rate: number;
    song: ReplayerSong | null;
    voices: Voice[];
    playing: boolean;
    paused: boolean;
    speed: number;
    bpm: number;
    tick: number;
    row: number;
    orderPos: number;
    samplesPerTick: number;
    tickLeft: number;
    breakRow: number;
    jumpOrder: number;
    alpha: number;
    fl: number;
    fr: number;
    /** Le filtre « LED » de l'Amiga (effet E00 : allumé, E01 : éteint) : un passe-bas de 12 dB par octave vers 3,3 kHz. */
    led: boolean;
    ledB: [number, number, number];
    ledA: [number, number];
    ledL: [number, number, number, number];
    ledR: [number, number, number, number];
    secStart: number;
    secLen: number;
    wantStart: number;
    wantLen: number;
    secBar: number;

    constructor(sampleRate: number) {
      this.rate = sampleRate;
      this.song = null;
      this.voices = [voice(), voice(), voice(), voice()];
      this.playing = false;
      this.paused = false;
      this.speed = 6;
      this.bpm = 125;
      this.tick = 0;
      this.row = 0;
      this.orderPos = 0;
      this.samplesPerTick = (sampleRate * 2.5) / 125;
      this.tickLeft = 0;
      this.breakRow = -1;
      this.jumpOrder = -1;
      // Filtre passe-bas doux, comme la sortie d'un Amiga 500.
      this.alpha = 1 - Math.exp((-2 * Math.PI * 5200) / sampleRate);
      this.fl = 0;
      this.fr = 0;
      // Le filtre LED : un Butterworth du second ordre, recette RBJ.
      this.led = false;
      const w = (2 * Math.PI * 3275) / sampleRate;
      const al = Math.sin(w) / Math.SQRT2;
      const a0 = 1 + al;
      const c = Math.cos(w);
      this.ledB = [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0];
      this.ledA = [(-2 * c) / a0, (1 - al) / a0];
      this.ledL = [0, 0, 0, 0];
      this.ledR = [0, 0, 0, 0];
      // Section en cours et section demandée (aucune : le morceau se joue d'un bout à l'autre).
      this.secStart = 0;
      this.secLen = 0;
      this.wantStart = 0;
      this.wantLen = 0;
      this.secBar = 16;
    }

    command(msg: ReplayerCommand): void {
      if (msg.type === 'load') {
        this.song = msg.song;
        this.playing = false;
        this.led = false;
        this.secLen = 0;
        this.wantLen = 0;
        this.voices.forEach((v) => {
          const g = v.gainTarget;
          Object.assign(v, voice());
          v.gain = g;
          v.gainTarget = g;
        });
      } else if (msg.type === 'play') {
        if (!this.song) return;
        this.speed = 6;
        this.setBpm(125);
        this.tick = 0;
        this.row = 0;
        this.orderPos = msg.order ?? 0;
        // Partir au milieu du morceau : le tempo et la vitesse écrits dans les motifs d'avant valent encore.
        this.reprendreLeTempo(this.orderPos);
        this.tickLeft = 0;
        this.playing = true;
        this.paused = false;
      } else if (msg.type === 'stop') {
        this.playing = false;
        this.voices.forEach((v) => (v.active = false));
      } else if (msg.type === 'pause') {
        this.paused = msg.value;
      } else if (msg.type === 'gain') {
        const v = this.voices[msg.channel];
        if (v) v.gainTarget = Math.max(0, Math.min(1, msg.value));
      } else if (msg.type === 'section') {
        this.wantStart = msg.start;
        this.wantLen = Math.max(0, msg.length);
        this.secBar = msg.bar && msg.bar > 0 ? msg.bar : 16;
        // La première section, ou la fin des sections, s'applique tout de suite.
        if (this.secLen === 0 || this.wantLen === 0 || !this.playing) {
          this.secStart = this.wantStart;
          this.secLen = this.wantLen;
        }
      }
    }

    /** Lit les commandes F des motifs joués avant `ordre`, dans l'ordre, pour en garder la vitesse et le tempo. */
    reprendreLeTempo(ordre: number): void {
      const song = this.song!;
      const p = song.patterns;
      for (let k = 0; k < Math.min(ordre, song.order.length); k++) {
        const base = song.order[k] * 1024;
        for (let o = base; o < base + 1024; o += 4) {
          if ((p[o + 2] & 0x0f) !== 0xf) continue;
          const param = p[o + 3];
          if (param > 0 && param < 32) this.speed = param;
          else if (param >= 32) this.setBpm(param);
        }
      }
    }

    setBpm(bpm: number): void {
      this.bpm = bpm;
      this.samplesPerTick = (this.rate * 2.5) / bpm;
    }

    trigger(v: Voice, period: number, offset: number): void {
      const song = this.song!;
      v.period = period;
      v.outPeriod = period;
      v.sample = song.samples[v.sampleIndex] ?? null;
      if (!v.sample) return;
      v.pos = offset < v.sample.data.length ? offset : 0;
      v.active = true;
      v.vibPos = 0;
      v.vibPhase = 0;
      v.vibTime = 0;
    }

    processRow(): void {
      const song = this.song!;
      const pat = song.order[this.orderPos];
      const base = pat * 1024 + this.row * 16;
      const p = song.patterns;
      this.breakRow = -1;
      this.jumpOrder = -1;
      for (let ch = 0; ch < 4; ch++) {
        const v = this.voices[ch];
        const o = base + ch * 4;
        const sample = (p[o] & 0xf0) | (p[o + 2] >> 4);
        const period = ((p[o] & 0x0f) << 8) | p[o + 1];
        const effect = p[o + 2] & 0x0f;
        const param = p[o + 3];
        v.effect = effect;
        v.param = param;
        v.delayPeriod = 0;
        if (sample > 0 && song.samples[sample - 1]) {
          v.sampleIndex = sample - 1;
          v.volume = song.samples[sample - 1]!.volume;
        }
        if (period) {
          if (effect === 3 || effect === 5) {
            v.portaTarget = period;
          } else if (effect === 0xe && param >> 4 === 0xd && (param & 15) > 0) {
            v.delayPeriod = period;
          } else {
            this.trigger(v, period, effect === 9 ? param * 256 : 0);
          }
        }
        const x = param >> 4;
        const y = param & 15;
        switch (effect) {
          case 0x3:
            if (param) v.portaSpeed = param;
            break;
          case 0x4:
            if (x) v.vibSpeed = x;
            if (y) v.vibDepth = y;
            break;
          case 0xb:
            this.jumpOrder = param;
            break;
          case 0xc:
            v.volume = Math.min(64, param);
            break;
          case 0xd:
            this.breakRow = x * 10 + y;
            break;
          case 0xe:
            if (x === 1) v.period = Math.max(113, v.period - y);
            else if (x === 2) v.period = Math.min(856, v.period + y);
            else if (x === 0xa) v.volume = Math.min(64, v.volume + y);
            else if (x === 0xb) v.volume = Math.max(0, v.volume - y);
            else if (x === 0xc && y === 0) v.volume = 0;
            else if (x === 0) this.led = y === 0;
            break;
          case 0xf:
            if (param > 0 && param < 32) this.speed = param;
            else if (param >= 32) this.setBpm(param);
            break;
        }
        v.outPeriod = v.period;
      }
    }

    volSlide(v: Voice): void {
      const x = v.param >> 4;
      const y = v.param & 15;
      v.volume = x ? Math.min(64, v.volume + x) : Math.max(0, v.volume - y);
    }

    porta(v: Voice): void {
      if (!v.portaTarget) return;
      if (v.period < v.portaTarget) v.period = Math.min(v.portaTarget, v.period + v.portaSpeed);
      else v.period = Math.max(v.portaTarget, v.period - v.portaSpeed);
      v.outPeriod = v.period;
    }

    /**
     * Vibrato juste. Celui du ProTracker ajoute à la « période » un écart fixe : presque rien sur une note grave,
     * près d'un demi-ton sur une note aiguë, et d'autant plus lent que le morceau est lent ; la note sonnait fausse.
     * Ici l'écart se compte en centièmes de demi-ton, le même à toute hauteur (7 par cran de profondeur),
     * de part et d'autre de la note ; l'ondulation bat à une cadence d'instrument (5 à 6,5 fois par seconde)
     * quel que soit le tempo, et ne s'installe qu'après l'attaque : la note commence juste.
     */
    vibrato(v: Voice): void {
      const dt = this.samplesPerTick / this.rate;
      const sine = (SINE[v.vibPos & 31] / 255) * (v.vibPos & 32 ? -1 : 1);
      const cents = v.vibDepth * 7 * Math.min(1, v.vibTime / 0.3) * sine;
      v.outPeriod = v.period * Math.pow(2, -cents / 1200);
      v.vibTime += dt;
      v.vibPhase += dt * (4 + 0.4 * v.vibSpeed) * 64;
      v.vibPos = Math.floor(v.vibPhase) & 63;
    }

    processEffects(): void {
      const t = this.tick;
      for (const v of this.voices) {
        v.outPeriod = v.period;
        const x = v.param >> 4;
        const y = v.param & 15;
        switch (v.effect) {
          case 0x0:
            if (v.param) {
              const semi = t % 3 === 0 ? 0 : t % 3 === 1 ? x : y;
              v.outPeriod = v.period / Math.pow(2, semi / 12);
            }
            break;
          case 0x1:
            v.period = Math.max(113, v.period - v.param);
            v.outPeriod = v.period;
            break;
          case 0x2:
            v.period = Math.min(856, v.period + v.param);
            v.outPeriod = v.period;
            break;
          case 0x3:
            this.porta(v);
            break;
          case 0x4:
            this.vibrato(v);
            break;
          case 0x5:
            this.porta(v);
            this.volSlide(v);
            break;
          case 0x6:
            this.vibrato(v);
            this.volSlide(v);
            break;
          case 0xa:
            this.volSlide(v);
            break;
          case 0xe:
            if (x === 9 && y > 0 && t % y === 0) v.pos = 0;
            else if (x === 0xc && t === y) v.volume = 0;
            else if (x === 0xd && t === y && v.delayPeriod) {
              this.trigger(v, v.delayPeriod, 0);
              v.delayPeriod = 0;
            }
            break;
        }
      }
    }

    advanceRow(): void {
      const song = this.song!;
      if (this.jumpOrder >= 0 || this.breakRow >= 0) {
        this.orderPos = this.jumpOrder >= 0 ? this.jumpOrder : this.orderPos + 1;
        this.row = this.breakRow >= 0 ? Math.min(63, this.breakRow) : 0;
      } else if (++this.row >= 64) {
        this.row = 0;
        this.orderPos += 1;
      }
      if (this.secLen > 0) {
        // La section tourne en boucle sur elle-même.
        if (this.row === 0 && (this.orderPos < this.secStart || this.orderPos >= this.secStart + this.secLen)) this.orderPos = this.secStart;
        // La section demandée prend le relais à la barre de mesure, à la même place.
        if ((this.wantStart !== this.secStart || this.wantLen !== this.secLen) && this.row % this.secBar === 0) {
          const offset = Math.max(0, this.orderPos - this.secStart) % this.wantLen;
          this.secStart = this.wantStart;
          this.secLen = this.wantLen;
          this.orderPos = this.secStart + offset;
        }
      }
      if (this.orderPos >= song.order.length) this.orderPos = song.restart;
    }

    step(): void {
      if (this.tick === 0) this.processRow();
      else this.processEffects();
      if (++this.tick >= this.speed) {
        this.tick = 0;
        this.advanceRow();
      }
    }

    render(left: Float32Array, right: Float32Array, frames: number): void {
      const voices = this.voices;
      for (let i = 0; i < frames; i++) {
        if (this.paused || !this.song) {
          left[i] = 0;
          right[i] = 0;
          continue;
        }
        if (this.playing) {
          if (this.tickLeft <= 0) {
            this.step();
            this.tickLeft += this.samplesPerTick;
          }
          this.tickLeft -= 1;
        }
        let l = 0;
        let r = 0;
        for (let ch = 0; ch < 4; ch++) {
          const v = voices[ch];
          v.gain += (v.gainTarget - v.gain) * 0.0004;
          const s = v.sample;
          if (!v.active || !s) continue;
          let idx = v.pos | 0;
          if (s.loopLength > 2) {
            const end = s.loopStart + s.loopLength;
            if (idx >= end) {
              v.pos = s.loopStart + ((v.pos - s.loopStart) % s.loopLength);
              idx = v.pos | 0;
            }
          } else if (idx >= s.data.length) {
            v.active = false;
            continue;
          }
          const out = s.data[idx] * (v.volume / 64) * v.gain;
          l += out * PAN_L[ch];
          r += out * PAN_R[ch];
          v.pos += PAULA / v.outPeriod / this.rate;
        }
        this.fl += this.alpha * (l * 0.6 - this.fl);
        this.fr += this.alpha * (r * 0.6 - this.fr);
        if (this.led) {
          // Le filtre LED, écrit en ligne : rien n'est créé à chaque échantillon (le fil du son n'a pas le temps de ramasser).
          const b = this.ledB;
          const a = this.ledA;
          const eL = this.ledL;
          const yL = b[0] * this.fl + b[1] * eL[0] + b[2] * eL[1] - a[0] * eL[2] - a[1] * eL[3];
          eL[1] = eL[0];
          eL[0] = this.fl;
          eL[3] = eL[2];
          eL[2] = yL;
          left[i] = yL;
          const eR = this.ledR;
          const yR = b[0] * this.fr + b[1] * eR[0] + b[2] * eR[1] - a[0] * eR[2] - a[1] * eR[3];
          eR[1] = eR[0];
          eR[0] = this.fr;
          eR[3] = eR[2];
          eR[2] = yR;
          right[i] = yR;
        } else {
          left[i] = this.fl;
          right[i] = this.fr;
        }
      }
    }
  }

  return Replayer;
}
