import { type Instrument, accordDePuissance, basseGalop, chip, nappe, souffle } from '../audio/mod/instruments';
import { type ReplayerApi, type ReplayerSample, defineReplayer } from '../audio/mod/replayer';
import { desserrer, desserrerLesMotifs } from './compacte';
import { CHOCS, T_ECLAT, VOL, forceDuChoc } from './choregraphie';
import { PLACES } from './glyphes';
import partition from './partition.json';

/**
 * Le son : le thème du studio, note pour note (src/music/studio.ts), joué par le lecteur du jeu, puis posé dans une
 * grande salle ; et les bruits de l'image, fabriqués par calcul, à la place de chaque lettre entre la gauche et la droite.
 * La musique se calcule par petits morceaux, un peu en avance : jamais plus d'une milliseconde ou deux d'un coup.
 */

/** La durée d'un morceau de musique calculé d'un coup, et l'avance gardée, en secondes. */
const MORCEAU = 0.2;
const AVANCE = 1.4;

const octets = (texte: string) => Uint8Array.from(atob(texte), (c) => c.charCodeAt(0));

interface SonRange {
  nom: string;
  volume: number;
  n?: number;
  boucle?: number[];
  saut?: number;
  data?: string;
}

function lireLeSon(s: SonRange): ReplayerSample {
  const calcul: Record<string, () => Instrument> = { 'basse galop': basseGalop, nappe, souffle, arpege: chip };
  let i: { data: ArrayLike<number>; loopStart: number; loopLength: number };
  if (!s.data) i = calcul[s.nom]();
  else {
    const brut = octets(s.data);
    const [loopStart, loopLength] = s.boucle!;
    if (s.saut === 0) i = { data: new Int8Array(brut.buffer), loopStart, loopLength };
    else {
      const d = desserrer(brut, s.n!);
      const k = s.saut!;
      // Le chœur est rangé une valeur sur deux : on retrouve l'autre entre ses voisines.
      i = { data: k === 1 ? d : Float32Array.from({ length: d.length * k }, (_, x) => (d[x >> 1] + d[Math.min(d.length - 1, (x + 1) >> 1)]) / 2), loopStart, loopLength };
    }
    if (s.nom.startsWith('accord')) i = accordDePuissance({ ...(i as Instrument), name: '', volume: 0 }, '', 0);
  }
  return { data: Float32Array.from(i.data, (v) => v / 128), volume: s.volume, loopStart: i.loopStart, loopLength: i.loopLength };
}

/** Le même hasard à chaque fois, pour les bruits. */
function graine(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Son {
  private readonly ctx: AudioContext;
  private readonly sortie: AudioNode;
  private readonly salle: AudioNode;
  private lecteur: ReplayerApi | null = null;
  private readonly morceau: Promise<Parameters<ReplayerApi['command']>[0]>;
  private charge: Parameters<ReplayerApi['command']>[0] | null = null;
  private prise: GainNode | null = null;
  private debut = 0;
  private prochain = 0;
  private bruits: Record<string, AudioBuffer> = {};

  /** `contexte` : un contexte hors ligne, pour mesurer la bande sans l'écouter. */
  constructor(contexte?: AudioContext) {
    const ctx = (this.ctx = contexte ?? new AudioContext());
    // Sur iPhone, le bouton silencieux coupe sinon le son des pages.
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    const limite = ctx.createDynamicsCompressor();
    limite.threshold.value = -9;
    limite.knee.value = 6;
    limite.ratio.value = 8;
    limite.attack.value = 0.004;
    limite.release.value = 0.16;
    const fin = ctx.createGain();
    fin.gain.value = 0.9;
    limite.connect(fin).connect(ctx.destination);
    this.sortie = limite;

    // La salle : un écho de bruit qui s'éteint en deux secondes et demie, sans les graves.
    const r = graine(5);
    const n = Math.floor(ctx.sampleRate * 2.6);
    const echo = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = echo.getChannelData(c);
      let grave = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n;
        grave += (r() * 2 - 1 - grave) * (0.75 - 0.6 * u);
        d[i] = grave * Math.exp(-u * 6.5) * Math.min(1, i / 500);
      }
    }
    const convolution = ctx.createConvolver();
    convolution.buffer = echo;
    const coupe = ctx.createBiquadFilter();
    coupe.type = 'highpass';
    coupe.frequency.value = 220;
    coupe.connect(convolution).connect(limite);
    this.salle = coupe;
    this.fabriquer(r);
    this.morceau = this.preparer();
    void this.morceau.then((m) => (this.charge = m));
  }

  private async preparer(): Promise<Parameters<ReplayerApi['command']>[0]> {
    const flux = new Blob([octets(partition.motifs)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const motifs = desserrerLesMotifs(new Uint8Array(await new Response(flux).arrayBuffer()), partition.nombre);
    return { type: 'load', song: { samples: (partition.sons as SonRange[]).map(lireLeSon), patterns: motifs, order: partition.ordre, restart: partition.reprise } };
  }

  /** Les bruits, calculés une fois : le choc du métal, le verre qui éclate, le souffle du passage. */
  private fabriquer(r: () => number): void {
    const sr = this.ctx.sampleRate;
    const faire = (nom: string, duree: number, f: (d: Float32Array) => void) => {
      const b = this.ctx.createBuffer(1, Math.floor(duree * sr), sr);
      f(b.getChannelData(0));
      this.bruits[nom] = b;
    };
    /** Ajoute un son pur qui s'éteint : son départ, sa hauteur, sa force, sa durée. */
    const tinter = (d: Float32Array, depart: number, hz: number, force: number, tenue: number) => {
      const o = Math.floor(depart * sr);
      const fin = Math.min(d.length - o, Math.floor(tenue * 6 * sr));
      for (let i = 0; i < fin; i++) d[o + i] += Math.sin((i * hz * 6.28318) / sr) * force * Math.exp(-i / sr / tenue) * Math.min(1, i / 40);
    };
    /** Un coup sourd, dont la hauteur tombe. */
    const tomber = (d: Float32Array, haut: number, bas: number, chute: number, tenue: number, force: number) => {
      let p = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        p += (bas + (haut - bas) * Math.exp(-t / chute)) / sr;
        d[i] += Math.sin(p * 6.28318) * force * Math.exp(-t / tenue) * Math.min(1, i / 60);
      }
    };
    const crepiter = (d: Float32Array, force: number, tenue: number, passe: number) => {
      let y = 0;
      for (let i = 0; i < d.length; i++) {
        const x = r() * 2 - 1;
        y += (x - y) * passe;
        d[i] += (x - y) * force * Math.exp(-i / sr / tenue);
      }
    };
    faire('choc', 1.2, (d) => {
      tomber(d, 165, 42, 0.045, 0.13, 0.8);
      crepiter(d, 0.35, 0.02, 0.3);
      // Une plaque de chrome : des sons qui ne s'accordent pas tout à fait.
      [523, 1433, 2217, 3490, 4870].forEach((f, i) => tinter(d, 0, f * (1 + r() * 0.01), 0.09 / (1 + i * 0.5), 0.24 / (1 + i * 0.6)));
    });
    faire('eclat', 4, (d) => {
      tomber(d, 110, 27, 0.12, 0.75, 0.95);
      crepiter(d, 0.6, 0.09, 0.35);
      // Trois cents éclats de verre, serrés d'abord, puis de plus en plus rares.
      for (let i = 0; i < 300; i++) {
        const u = r();
        tinter(d, 0.01 + u * u * u * 2.6, 1900 + r() * r() * 7200, 0.075 * (1 - u * 0.7) * (0.3 + r()), 0.02 + r() * 0.09);
      }
    });
    faire('passage', VOL, (d) => {
      let a = 0;
      let b = 0;
      for (let i = 0; i < d.length; i++) {
        const u = i / d.length;
        const f = 0.012 + 0.22 * u ** 4;
        a += (r() * 2 - 1 - a) * f;
        b += (a - b) * f;
        d[i] = (a - b) * 3.2 * u ** 3 * Math.min(1, (1 - u) * 60);
      }
    });
  }

  private bruit(nom: string, quand: number, volume: number, place: number, vitesse = 1, salle = 0.35): void {
    const { ctx } = this;
    const s = ctx.createBufferSource();
    s.buffer = this.bruits[nom];
    s.playbackRate.value = vitesse;
    const g = ctx.createGain();
    g.gain.value = volume;
    const p = ctx.createStereoPanner();
    p.pan.value = place;
    const e = ctx.createGain();
    e.gain.value = salle;
    s.connect(g).connect(p).connect(this.prise!);
    p.connect(e).connect(this.salle);
    s.start(quand);
  }

  /** Lance la musique depuis le début, avec tous les bruits de l'image à leur heure. À appeler dans un geste. */
  async lancer(): Promise<void> {
    const { ctx } = this;
    void ctx.resume?.();
    this.charge ??= await this.morceau;
    this.prise?.disconnect();
    const prise = (this.prise = ctx.createGain());
    prise.connect(this.sortie);
    this.lecteur = new (defineReplayer())(ctx.sampleRate);
    this.lecteur.command(this.charge);
    this.lecteur.command({ type: 'play' });
    this.debut = this.prochain = ctx.currentTime + 0.12;
    const t0 = this.debut;
    this.bruit('passage', t0, 0.7, 0, 0.55, 0.6);
    CHOCS.forEach((c, i) => {
      const x = PLACES[i].x / 3.4;
      this.bruit('passage', t0 + c - VOL, i < 8 ? 0.34 : 0.22, x * 0.8);
      this.bruit('choc', t0 + c, 0.30 * forceDuChoc(i) ** 0.5, x * 0.7, 0.92 + ((i * 5) % 7) * 0.03);
    });
    this.bruit('eclat', t0 + T_ECLAT, 0.55, 0.1, 1, 0.5);
    this.nourrir(AVANCE, 9);
  }

  /** Calcule la musique qui manque, un peu en avance. À appeler à chaque image. */
  nourrir(avance = AVANCE, morceaux = 3): void {
    const { ctx, lecteur, prise } = this;
    if (!lecteur || !prise) return;
    while (this.prochain < ctx.currentTime + avance && morceaux-- > 0) {
      const n = Math.round(MORCEAU * ctx.sampleRate);
      const b = ctx.createBuffer(2, n, ctx.sampleRate);
      lecteur.render(b.getChannelData(0), b.getChannelData(1), n);
      const s = ctx.createBufferSource();
      s.buffer = b;
      const envoi = ctx.createGain();
      envoi.gain.value = 0.16;
      s.connect(prise);
      s.connect(envoi).connect(this.salle);
      s.start(this.prochain);
      this.prochain += n / ctx.sampleRate;
    }
  }

  /** Le temps de la musique, tel qu'on l'entend ; null tant qu'elle n'est pas partie. */
  position(): number | null {
    if (!this.lecteur || this.ctx.state !== 'running') return null;
    return this.ctx.currentTime - (this.ctx.outputLatency || 0) - this.debut;
  }

  pause(oui: boolean): void {
    if (this.lecteur) void (oui ? this.ctx.suspend() : this.ctx.resume());
  }
}
