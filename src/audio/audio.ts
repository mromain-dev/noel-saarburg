import cloche from '../../assets/bruitages/cloche.wav';
import looping from '../../assets/bruitages/looping.wav';
import { FREQUENCE_DES_GRELOTS, SECOUSSES, VOLUME_DES_GRELOTS, coupureDesGrelots, secousse } from './grelots';

/**
 * Les bruitages enregistrés, en 8 bits comme à l'époque : la cloche, un vrai son libre de droits
 * (voir assets/bruitages/bruitages.json et `npm run bruitages`) ; le looping du vol, rendu depuis les sons
 * de sa musique (`loopingDuVol`, src/music/evasion.ts, écrit par `npm run musique`).
 */
const BRUITAGES = { cloche, looping } as const;

/** La durée du bruit du lecteur de disquettes, en secondes (le passage attend la fin de la lecture). */
export const DUREE_DU_LECTEUR = 3.2;
export type NomDeBruitage = keyof typeof BRUITAGES;

/** Une rampe exponentielle refuse 0 et le négatif (le navigateur lève une erreur) : un son muet vise un presque-rien. */
function positif(v: number): number {
  return v > 0.0001 ? v : 0.0001;
}

/**
 * Sortie audio commune à la musique et aux sons.
 * Les navigateurs bloquent le son tant que le joueur n'a pas fait un geste : `debloquer()` est
 * appelé à chaque toucher, clic ou touche (voir main.ts).
 */
class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly tampons = new Map<string, AudioBuffer>();
  private readonly chargements = new Map<string, Promise<void>>();
  muet = false;
  /** Le jeu est en pause : le son est figé, et un geste du joueur ne le relance pas (voir `mettreEnPause`). */
  private enPause = false;
  /** Le vent qui souffle en continu (la ville), ou null. */
  private souffleDuVent: { source: AudioBufferSourceNode; grave: BiquadFilterNode; sifflet: BiquadFilterNode; gainDuSifflet: GainNode; gain: GainNode } | null = null;
  /** Le moteur de la voiture, en continu (la route), ou null. */
  private bruitDuMoteur: { dents: OscillatorNode; sous: OscillatorNode; filtre: BiquadFilterNode; gain: GainNode } | null = null;
  /** Le crissement des pneus, en continu (la route), ou null. */
  private bruitDuDerapage: { source: AudioBufferSourceNode; filtre: BiquadFilterNode; sifflet: BiquadFilterNode; gainDuSifflet: GainNode; gain: GainNode } | null = null;

  debloquer(): void {
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        // Sur iPhone, le son du jeu passe même quand le téléphone est en mode silencieux.
        const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
        if (session) session.type = 'playback';
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muet ? 0 : 0.5;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state !== 'running' && !this.enPause) {
        void this.ctx.resume();
        // Astuce iOS : jouer un son vide pendant le geste achève de débloquer l'audio.
        const silence = this.ctx.createBufferSource();
        silence.buffer = this.ctx.createBuffer(1, 1, 22050);
        silence.connect(this.ctx.destination);
        silence.start(0);
      }
    } catch {
      this.ctx = null;
    }
  }

  /**
   * Contexte audio et sortie principale. Nuls tant que le joueur n'a fait aucun geste.
   * Juste après le geste, le contexte peut encore être en train de démarrer : les sons partent dès qu'il tourne.
   */
  get sortie(): { ctx: AudioContext; out: AudioNode } | null {
    return this.ctx && this.master ? { ctx: this.ctx, out: this.master } : null;
  }

  /**
   * Fige tout le son (la musique, le vent, le moteur, les bruitages), ou le relance là où il s'était arrêté.
   * Pendant la pause, l'horloge du son s'arrête aussi : la musique reprend au même endroit, calée sur l'image.
   */
  mettreEnPause(oui: boolean): void {
    this.enPause = oui;
    if (!this.ctx) return;
    try {
      if (oui && this.ctx.state === 'running') void this.ctx.suspend();
      else if (!oui && this.ctx.state !== 'running') void this.ctx.resume();
    } catch {
      /* un navigateur qui refuse : le son continue */
    }
  }

  /** Arrête les sons qui tournent en continu (le vent, le moteur, les pneus) : on quitte l'écran qui les jouait. */
  arreterLesBoucles(fondu = 0.3): void {
    this.arreterLeVent(fondu);
    this.arreterLeMoteur(fondu);
    this.arreterLeDerapage(fondu);
  }

  basculerMuet(): boolean {
    this.muet = !this.muet;
    if (this.master) this.master.gain.value = this.muet ? 0 : 0.5;
    return this.muet;
  }

  /**
   * Une cloche au loin, fabriquée par calcul : des partiels non harmoniques qui s'éteignent
   * chacun à leur rythme, comme une cloche de bronze (la note « bourdon » tient le plus longtemps).
   */
  cloche(frequence = 196, volume = 0.35): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const t = ctx.currentTime;
    const partiels: [number, number, number][] = [
      // [rapport de fréquence, volume, durée en secondes]
      [0.5, 0.5, 6],
      [1, 1, 4.5],
      [1.19, 0.45, 3.5],
      [1.5, 0.35, 2.8],
      [2, 0.4, 2.2],
      [2.52, 0.2, 1.6],
      [3, 0.15, 1.2],
    ];
    const lointain = ctx.createBiquadFilter();
    lointain.type = 'lowpass';
    lointain.frequency.value = 2400;
    lointain.connect(out);
    for (const [rapport, vol, duree] of partiels) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequence * rapport;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(positif(volume * vol), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      osc.connect(g).connect(lointain);
      osc.start(t);
      osc.stop(t + duree + 0.05);
    }
  }

  /** Charge les bruitages enregistrés, dès que le son est débloqué. Sans effet pour ceux qui sont déjà là. */
  precharger(): void {
    const s = this.sortie;
    if (!s) return;
    for (const [nom, url] of Object.entries(BRUITAGES)) {
      if (this.chargements.has(nom)) continue;
      const chargement = fetch(url)
        .then((r) => r.arrayBuffer())
        .then((octets) => s.ctx.decodeAudioData(octets))
        .then((tampon) => {
          this.tampons.set(nom, tampon);
        })
        .catch(() => {
          this.chargements.delete(nom);
        });
      this.chargements.set(nom, chargement);
    }
  }

  /**
   * Joue un bruitage enregistré. `vitesse` le rend plus grave (moins de 1) ou plus aigu ; `volume` de 0 à 1 et plus.
   * Tant qu'il n'est pas chargé, la cloche retombe sur la cloche calculée.
   */
  son(nom: NomDeBruitage, vitesse = 1, volume = 1): void {
    const s = this.sortie;
    if (!s) return;
    const tampon = this.tampons.get(nom);
    if (!tampon) {
      this.precharger();
      if (nom === 'cloche') this.cloche(147 * vitesse, 0.5 * volume);
      return;
    }
    const source = s.ctx.createBufferSource();
    source.buffer = tampon;
    source.playbackRate.value = vitesse;
    const g = s.ctx.createGain();
    g.gain.value = volume;
    source.connect(g).connect(s.out);
    source.start();
  }

  /** Les secousses de grelots, calculées une fois pour cette sortie. */
  private secousses: AudioBuffer[] = [];

  /** Calcule les grelots d'avance, pour qu'ils sonnent à l'heure. Sans effet s'ils sont déjà là. */
  preparerLesGrelots(): void {
    const s = this.sortie;
    if (!s || this.secousses.length) return;
    this.secousses = Array.from({ length: SECOUSSES }, (_, k) => {
      const son = secousse(k);
      const tampon = s.ctx.createBuffer(1, son.length, FREQUENCE_DES_GRELOTS);
      tampon.copyToChannel(son, 0);
      return tampon;
    });
  }

  /**
   * Une secousse de grelots, dans `delai` secondes (la musique ne les attend pas : on les pose un peu d'avance).
   * `force` et `clarte` de 0 à 1 (au loin, sourd), `cote` de -1 (à gauche) à 1 (à droite), `rang` choisit laquelle des quatre.
   */
  grelots(rang: number, force: number, clarte: number, cote: number, delai = 0): void {
    const s = this.sortie;
    if (!s || force < 0.01) return;
    this.preparerLesGrelots();
    const { ctx, out } = s;
    const source = ctx.createBufferSource();
    source.buffer = this.secousses[rang % SECOUSSES];
    // Un rien plus haut ou plus bas, d'une secousse à l'autre.
    source.playbackRate.value = 1 + 0.02 * ((rang % 3) - 1);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = coupureDesGrelots(clarte);
    const g = ctx.createGain();
    g.gain.value = VOLUME_DES_GRELOTS * force;
    source.connect(filtre).connect(g);
    // Un vieux navigateur peut ne pas savoir placer un son à gauche ou à droite : il sonne alors au milieu.
    const place = ctx.createStereoPanner?.();
    if (place) {
      place.pan.value = cote;
      g.connect(place).connect(out);
    } else g.connect(out);
    source.start(ctx.currentTime + Math.max(0, delai));
  }

  /** Un doigt qui frotte la vitre givrée : un petit crissement aigu qui glisse, très court. */
  doigt(volume = 0.05): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filtre = ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1700, t);
    osc.frequency.exponentialRampToValueAtTime(2500, t + 0.14);
    filtre.type = 'bandpass';
    filtre.frequency.value = 2200;
    filtre.Q.value = 3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(positif(volume), t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(filtre).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  /** Les tampons de bruit déjà faits, par longueur : toujours le même bruit, fait une fois, rejoué autant qu'on veut. */
  private readonly bruits = new Map<number, AudioBuffer>();

  /** Un tampon de `longueur` échantillons de bruit en 8 bits, fait une fois pour cette sortie, puis gardé. */
  private bruitDe(ctx: BaseAudioContext, longueur: number): AudioBuffer {
    let tampon = this.bruits.get(longueur);
    if (tampon && tampon.sampleRate === ctx.sampleRate) return tampon;
    tampon = ctx.createBuffer(1, longueur, ctx.sampleRate);
    const d = tampon.getChannelData(0);
    // Du bruit en 8 bits, comme un échantillon de l'Amiga (générateur à graine : pas de Math.random dans le jeu).
    let graine = 0x2545f491;
    for (let i = 0; i < d.length; i++) {
      graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0;
      d[i] = ((graine >>> 24) - 128) / 128;
    }
    this.bruits.set(longueur, tampon);
    return tampon;
  }

  /**
   * Un souffle de bruit blanc passé dans un filtre : la base des bruitages d'eau et de papier.
   * `freq` et `q` règlent le filtre ; le volume monte en `attaque` secondes et s'éteint en `duree`.
   */
  private souffle(duree: number, freq: number, q: number, volume: number, type: BiquadFilterType = 'bandpass', attaque = 0.01, freqFin = freq): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const t = ctx.currentTime;
    const tampon = this.bruitDe(ctx, Math.ceil(ctx.sampleRate * duree));
    const source = ctx.createBufferSource();
    source.buffer = tampon;
    const filtre = ctx.createBiquadFilter();
    filtre.type = type;
    filtre.frequency.setValueAtTime(freq, t);
    filtre.frequency.exponentialRampToValueAtTime(positif(freqFin), t + duree);
    filtre.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(positif(volume), t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    source.connect(filtre).connect(g).connect(out);
    source.start(t);
    source.stop(t + duree + 0.05);
  }

  /**
   * Le vent, en continu : du bruit en boucle dans deux filtres, un grondement grave et un sifflement qui monte dans les rafales.
   * À appeler à chaque image avec la force du vent (0 : l'air immobile ; 1 : la rafale) : le son la suit en douceur.
   * `volume` : 1 dehors, moins derrière une fenêtre.
   */
  vent(force: number, volume = 1): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    if (!this.souffleDuVent) {
      const tampon = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const d = tampon.getChannelData(0);
      // Du bruit en 8 bits, à graine, comme les autres souffles.
      let graine = 0x1986cafe;
      for (let i = 0; i < d.length; i++) {
        graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0;
        d[i] = ((graine >>> 24) - 128) / 128;
      }
      const source = ctx.createBufferSource();
      source.buffer = tampon;
      source.loop = true;
      const grave = ctx.createBiquadFilter();
      grave.type = 'lowpass';
      grave.Q.value = 0.8;
      const sifflet = ctx.createBiquadFilter();
      sifflet.type = 'bandpass';
      sifflet.Q.value = 7;
      const gainDuSifflet = ctx.createGain();
      gainDuSifflet.gain.value = 0;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(grave).connect(gain);
      source.connect(sifflet).connect(gainDuSifflet).connect(gain);
      gain.connect(out);
      source.start();
      this.souffleDuVent = { source, grave, sifflet, gainDuSifflet, gain };
    }
    const f = Math.min(1, Math.max(0, force));
    const t = ctx.currentTime;
    const v = this.souffleDuVent;
    // Chaque réglage glisse vers sa valeur en un quart de seconde : aucune marche dans le son.
    v.grave.frequency.setTargetAtTime(160 + 620 * f, t, 0.25);
    v.sifflet.frequency.setTargetAtTime(520 + 780 * f * f, t, 0.25);
    v.gainDuSifflet.gain.setTargetAtTime(0.9 * f * f, t, 0.25);
    v.gain.gain.setTargetAtTime((0.025 + 0.13 * f) * volume, t, 0.25);
  }

  /** Le vent se tait, en fondu. */
  arreterLeVent(fondu = 0.5): void {
    const v = this.souffleDuVent;
    const s = this.sortie;
    this.souffleDuVent = null;
    if (!v || !s) return;
    const t = s.ctx.currentTime;
    v.gain.gain.cancelScheduledValues(t);
    v.gain.gain.setTargetAtTime(0, t, fondu / 4);
    v.source.stop(t + fondu);
  }

  /**
   * Le moteur, en continu : une dent de scie et une onde carrée une octave plus bas, dans un filtre qui s'ouvre
   * quand on accélère. À appeler à chaque pas avec sa hauteur (Hz, src/route/musique.ts), la charge (0 : on lâche,
   * 1 : on accélère) et le volume (0 : muet) : le son les suit en douceur.
   */
  moteur(hauteur: number, charge: number, volume: number): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    if (!this.bruitDuMoteur) {
      const dents = ctx.createOscillator();
      dents.type = 'sawtooth';
      const sous = ctx.createOscillator();
      sous.type = 'square';
      const gainDuSous = ctx.createGain();
      gainDuSous.gain.value = 0.6;
      const filtre = ctx.createBiquadFilter();
      filtre.type = 'lowpass';
      filtre.Q.value = 2;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      dents.connect(filtre);
      sous.connect(gainDuSous).connect(filtre);
      filtre.connect(gain).connect(out);
      dents.start();
      sous.start();
      this.bruitDuMoteur = { dents, sous, filtre, gain };
    }
    const m = this.bruitDuMoteur;
    const t = ctx.currentTime;
    const c = Math.min(1, Math.max(0, charge));
    // Les rapports passent vite (un dixième de seconde) ; le filtre et le volume glissent plus lentement.
    m.dents.frequency.setTargetAtTime(hauteur, t, 0.05);
    m.sous.frequency.setTargetAtTime(hauteur / 2, t, 0.05);
    m.filtre.frequency.setTargetAtTime(hauteur * (3 + 5 * c), t, 0.15);
    m.gain.gain.setTargetAtTime(Math.max(0, volume) * (0.07 + 0.05 * c), t, 0.15);
  }

  /** Le moteur se tait, en fondu. */
  arreterLeMoteur(fondu = 0.5): void {
    const m = this.bruitDuMoteur;
    const s = this.sortie;
    this.bruitDuMoteur = null;
    if (!m || !s) return;
    const t = s.ctx.currentTime;
    m.gain.gain.cancelScheduledValues(t);
    m.gain.gain.setTargetAtTime(0, t, fondu / 4);
    m.dents.stop(t + fondu);
    m.sous.stop(t + fondu);
  }

  /**
   * Le crissement des pneus en continu : filtré selon la surface (sec, neige ou glace).
   * À appeler à chaque pas avec l'intensité (0 à 1) et le volume.
   */
  derapage(intensite: number, surface: 'sec' | 'neige' | 'glace', volume = 0.22): void {
    const s = this.sortie;
    if (!s) return;
    const f = Math.min(1, Math.max(0, intensite));
    if (!this.bruitDuDerapage && f <= 0.01) return;
    const { ctx, out } = s;
    if (!this.bruitDuDerapage) {
      const tampon = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = tampon.getChannelData(0);
      let graine = 0x2026cafe;
      for (let i = 0; i < d.length; i++) {
        graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0;
        d[i] = ((graine >>> 24) - 128) / 128;
      }
      const source = ctx.createBufferSource();
      source.buffer = tampon;
      source.loop = true;
      const filtre = ctx.createBiquadFilter();
      filtre.type = 'bandpass';
      const sifflet = ctx.createBiquadFilter();
      sifflet.type = 'bandpass';
      const gainDuSifflet = ctx.createGain();
      gainDuSifflet.gain.value = 0;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(filtre).connect(gain);
      source.connect(sifflet).connect(gainDuSifflet).connect(gain);
      gain.connect(out);
      source.start();
      this.bruitDuDerapage = { source, filtre, sifflet, gainDuSifflet, gain };
    }
    const d = this.bruitDuDerapage;
    const t = ctx.currentTime;
    if (surface === 'sec') {
      d.filtre.frequency.setTargetAtTime(1150 + 400 * f, t, 0.06);
      d.filtre.Q.setTargetAtTime(4.5, t, 0.06);
      d.sifflet.frequency.setTargetAtTime(1550 + 300 * f, t, 0.06);
      d.sifflet.Q.setTargetAtTime(9, t, 0.06);
      d.gainDuSifflet.gain.setTargetAtTime(0.55 * f, t, 0.06);
    } else if (surface === 'neige') {
      d.filtre.frequency.setTargetAtTime(550 + 300 * f, t, 0.06);
      d.filtre.Q.setTargetAtTime(1.1, t, 0.06);
      d.sifflet.frequency.setTargetAtTime(950, t, 0.06);
      d.sifflet.Q.setTargetAtTime(2, t, 0.06);
      d.gainDuSifflet.gain.setTargetAtTime(0.15 * f, t, 0.06);
    } else {
      d.filtre.frequency.setTargetAtTime(2400, t, 0.06);
      d.filtre.Q.setTargetAtTime(3, t, 0.06);
      d.sifflet.frequency.setTargetAtTime(3100, t, 0.06);
      d.sifflet.Q.setTargetAtTime(6, t, 0.06);
      d.gainDuSifflet.gain.setTargetAtTime(0.3 * f, t, 0.06);
    }
    d.gain.gain.setTargetAtTime(f <= 0.01 ? 0 : Math.max(0, volume) * f * 0.45, t, 0.06);
  }

  /** Les pneus se taisent, en fondu. */
  arreterLeDerapage(fondu = 0.2): void {
    const d = this.bruitDuDerapage;
    const s = this.sortie;
    this.bruitDuDerapage = null;
    if (!d || !s) return;
    const t = s.ctx.currentTime;
    d.gain.gain.cancelScheduledValues(t);
    d.gain.gain.setTargetAtTime(0, t, fondu / 4);
    d.source.stop(t + fondu);
  }

  /** L'atterrissage après un saut sur crête : un coup sourd de suspension qui touche le sol. */
  atterrissage(force = 0.5): void {
    const s = this.sortie;
    if (!s) return;
    const f = Math.max(0.1, Math.min(1, force));
    const { ctx, out } = s;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(82, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(positif(0.28 * f), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.2);
    this.souffle(0.14, 380, 0.8, 0.22 * f, 'lowpass', 0.004, 140);
  }

  /** L'eau qui clapote contre le quai : une vague douce de bruit grave. */
  clapotis(volume = 0.12): void {
    this.souffle(1.4, 520, 0.7, volume, 'lowpass', 0.5, 380);
  }

  /** Une main qui plonge dans l'eau : un plouf, puis un petit bloup qui descend. */
  plouf(volume = 0.35): void {
    this.souffle(0.45, 1400, 1.2, volume, 'bandpass', 0.005, 500);
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.18);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(positif(volume * 0.5), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  /** Une feuille qu'on déroule : un froissement aigu et bref. */
  papier(volume = 0.12): void {
    this.souffle(0.55, 3800, 0.6, volume, 'highpass', 0.04, 2600);
  }

  /**
   * Une lettre du logo se cogne sur la barrière invisible : un coup sourd qui descend, un claquement bref,
   * et le tintement de la barrière, comme une vitre de force. `force` : de 0 à 1 (le dernier S frappe le plus fort).
   */
  barriere(force = 0.5): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const t = ctx.currentTime;
    const volume = 0.12 + 0.2 * force;
    const coup = ctx.createOscillator();
    const gc = ctx.createGain();
    coup.type = 'sine';
    coup.frequency.setValueAtTime(150, t);
    coup.frequency.exponentialRampToValueAtTime(45, t + 0.22);
    gc.gain.setValueAtTime(0.0001, t);
    gc.gain.exponentialRampToValueAtTime(positif(volume), t + 0.005);
    gc.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    coup.connect(gc).connect(out);
    coup.start(t);
    coup.stop(t + 0.3);
    this.souffle(0.06, 3000, 0.7, volume * 0.6, 'highpass', 0.002, 2000);
    for (const [f, d] of [
      [1760, 0.25],
      [2637, 0.18],
    ]) {
      const tinte = ctx.createOscillator();
      const gt = ctx.createGain();
      tinte.type = 'triangle';
      tinte.frequency.value = f;
      gt.gain.setValueAtTime(0.0001, t);
      gt.gain.exponentialRampToValueAtTime(positif(volume * 0.12), t + 0.004);
      gt.gain.exponentialRampToValueAtTime(0.0001, t + d);
      tinte.connect(gt).connect(out);
      tinte.start(t);
      tinte.stop(t + d + 0.02);
    }
  }

  /** Un coup de la sonnerie du passage à niveau : une clochette électrique, brève et métallique. */
  sonnerie(volume = 0.08): void {
    this.note('triangle', 1480, 0.14, volume);
    this.note('sine', 2230, 0.09, volume * 0.5);
    this.note('square', 740, 0.05, volume * 0.12);
  }

  /** Le poste de radio grésille, avant que la voix parle : un souffle étroit qui crépite, quelques clics. */
  gresillement(volume = 0.07): void {
    this.souffle(0.28, 2400, 2.2, volume, 'bandpass', 0.01, 1500);
    for (const [delai, f] of [
      [0.03, 1900],
      [0.09, 1300],
      [0.16, 2600],
    ] as const)
      this.note('square', f, 0.018, volume * 0.35, delai);
  }

  /** La corne du train : deux notes ensemble, rauques, qui baissent un peu en passant ; et le roulement des roues. */
  corneDuTrain(volume = 0.16): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const t = ctx.currentTime;
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 1400;
    filtre.connect(out);
    for (const f of [370, 466]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.setValueAtTime(f, t + 0.7);
      osc.frequency.exponentialRampToValueAtTime(positif(f * 0.94), t + 1.3);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(positif(volume * 0.5), t + 0.06);
      g.gain.setValueAtTime(volume * 0.5, t + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      osc.connect(g).connect(filtre);
      osc.start(t);
      osc.stop(t + 1.45);
    }
    this.souffle(3.2, 160, 0.7, volume * 0.6, 'lowpass', 0.6, 90);
  }

  private piedGauche = false;

  /** Un pas dans la neige tassée : un crissement sourd et bref, un peu différent pour chaque pied. */
  pasDansLaNeige(volume = 0.16): void {
    this.piedGauche = !this.piedGauche;
    const f = this.piedGauche ? 1300 : 1050;
    this.souffle(0.13, f, 0.9, volume, 'bandpass', 0.012, f * 0.45);
    this.souffle(0.07, 420, 0.7, volume * 0.6, 'lowpass', 0.004, 200);
  }

  /** Peter se cogne à un mur : un coup sourd qui descend, et un peu de neige qui tombe. */
  choc(volume = 0.3): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(positif(volume), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.22);
    this.souffle(0.3, 2600, 0.6, volume * 0.12, 'highpass', 0.05, 1800);
  }

  /** Une note courte, sans clic : une onde qui monte en `attaque` et s'éteint en `duree`, `delai` secondes plus tard. */
  private note(type: OscillatorType, frequence: number, duree: number, volume: number, delai = 0, frequenceFin = frequence): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const t = ctx.currentTime + delai;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequence, t);
    if (frequenceFin !== frequence) osc.frequency.exponentialRampToValueAtTime(positif(frequenceFin), t + duree);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(positif(volume), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + duree + 0.02);
  }

  /** Un objet rejoint l'inventaire : deux notes claires qui montent, et un froissement de poche. */
  prendre(volume = 0.1): void {
    this.note('square', 784, 0.07, volume * 0.6);
    this.note('square', 1175, 0.12, volume * 0.6, 0.06);
    this.souffle(0.12, 1800, 0.8, volume * 0.5, 'bandpass', 0.01, 1200);
  }

  /** Rien à faire : un petit bruit sourd, deux notes qui descendent. */
  refus(volume = 0.08): void {
    this.note('triangle', 220, 0.08, volume);
    this.note('triangle', 165, 0.14, volume, 0.07);
  }

  /**
   * Le lecteur de disquettes de l'Amiga, fabriqué par calcul : la disquette qui entre et se cale (« tchac »),
   * le moteur qui tourne (un souffle grave qui bat à 5 coups par seconde, 300 tours par minute), la tête
   * qui file d'un trait au début de la disquette (« brrrt »), puis qui avance d'une piste à la fois en lisant
   * (« clic… clic… »). En 8 bits, sans hasard : un générateur à graine. Dure `DUREE_DU_LECTEUR` secondes.
   */
  lecteurDeDisquette(volume = 0.5): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const taux = ctx.sampleRate;
    const n = Math.ceil(taux * DUREE_DU_LECTEUR);
    const tampon = ctx.createBuffer(1, n, taux);
    const d = tampon.getChannelData(0);
    let graine = 0x1986c0de;
    const bruit = () => {
      graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0;
      return ((graine >>> 24) - 128) / 128;
    };
    // Le moteur : un bruit grave (filtré à la main), deux sons purs, et le battement de la rotation.
    let filtre = 0;
    const a = 1 - Math.exp((-2 * Math.PI * 380) / taux);
    for (let i = 0; i < n; i++) {
      const t = i / taux;
      filtre += a * (bruit() - filtre);
      const monte = Math.min(1, Math.max(0, (t - 0.28) / 0.3));
      const baisse = Math.min(1, Math.max(0, (DUREE_DU_LECTEUR - t) / 0.25));
      const battement = 0.8 + 0.2 * Math.sin(2 * Math.PI * 5 * t);
      d[i] = monte * baisse * battement * (filtre * 0.55 + Math.sin(2 * Math.PI * 47 * t) * 0.07 + Math.sin(2 * Math.PI * 94 * t) * 0.04);
    }
    /** Ajoute un son court à l'instant `t0` : `forme(t)` pour t de 0 à `duree`. */
    const ajouter = (t0: number, duree: number, forme: (t: number) => number) => {
      const i0 = Math.floor(t0 * taux);
      const fin = Math.min(n, i0 + Math.ceil(duree * taux));
      for (let i = Math.max(0, i0); i < fin; i++) d[i] += forme((i - i0) / taux);
    };
    // Un pas de la tête : un claquement sec qui sonne dans le boîtier.
    const pas = (t: number, force = 1) =>
      ajouter(t, 0.03, (u) => force * (Math.sin(2 * Math.PI * 1150 * u) * Math.exp(-u / 0.004) * 0.5 + Math.sin(2 * Math.PI * 360 * u) * Math.exp(-u / 0.01) * 0.35 + bruit() * Math.exp(-u / 0.0015) * 0.5));
    // La disquette entre (un frottement, un choc sourd), puis le loquet se ferme.
    ajouter(0, 0.06, (u) => bruit() * Math.exp(-u / 0.012) * 0.45);
    ajouter(0.02, 0.18, (u) => Math.sin(2 * Math.PI * (75 - 120 * u) * u) * Math.exp(-u / 0.04) * 0.9);
    ajouter(0.13, 0.04, (u) => (Math.sin(2 * Math.PI * 2100 * u) * 0.6 + bruit() * 0.4) * Math.exp(-u / 0.005) * 0.8);
    // La tête file au début de la disquette : quarante pas serrés.
    for (let k = 0; k < 40; k++) pas(0.5 + k * 0.0062, 0.7);
    // Puis elle lit, piste après piste ; de temps en temps, deux pas d'affilée.
    let t = 0.95;
    let k = 0;
    while (t < DUREE_DU_LECTEUR - 0.3) {
      pas(t);
      if (k % 5 === 3) pas(t + 0.012, 0.8);
      t += 0.17 + ((k * 37) % 7) * 0.006;
      k++;
    }
    // En 8 bits, comme un échantillon de l'Amiga.
    for (let i = 0; i < n; i++) d[i] = Math.round(Math.max(-1, Math.min(1, d[i])) * 127) / 127;
    const source = ctx.createBufferSource();
    source.buffer = tampon;
    const g = ctx.createGain();
    g.gain.value = volume;
    source.connect(g).connect(out);
    source.start();
  }

  /** Un objet passe en main, ou le curseur des objets bouge : un tic sec. */
  tic(volume = 0.05): void {
    this.note('square', 1320, 0.03, volume);
  }

  /** La clé dans la serrure : le fer qui frotte, puis deux déclics métalliques. */
  cleDansLaSerrure(volume = 0.18): void {
    this.souffle(0.18, 3200, 3, volume * 0.5, 'bandpass', 0.02, 2400);
    this.note('square', 2100, 0.03, volume * 0.5, 0.2, 1500);
    this.souffle(0.04, 4200, 2, volume, 'highpass', 0.002, 3500);
    this.note('square', 1700, 0.04, volume * 0.6, 0.34, 1100);
  }

  /** La vieille porte de bois qui s'ouvre : un long grincement qui monte, puis le battant qui cogne le mur. */
  porte(volume = 0.12): void {
    this.note('sawtooth', 180, 0.7, volume * 0.5, 0.45, 340);
    this.note('sawtooth', 183, 0.7, volume * 0.3, 0.45, 352);
    this.note('sine', 90, 0.25, volume * 2, 1.15, 40);
  }

  /** Un corbeau qui plonge : deux « crâ » rauques, une onde en dents de scie qui descend, passée dans un filtre nasillard. */
  croassement(volume = 0.14): void {
    for (const [delai, f] of [
      [0, 620],
      [0.16, 560],
    ] as const) {
      this.note('sawtooth', f, 0.12, volume, delai, f * 0.62);
      this.souffleA(delai, 0.1, 1500, 3, volume * 0.5);
    }
  }

  /** Un battement d'ailes qui s'éloigne : quatre souffles de plus en plus faibles. */
  battementDAiles(volume = 0.16): void {
    for (let k = 0; k < 4; k++) this.souffleA(k * 0.09, 0.07, 700, 0.8, volume * (1 - k * 0.2));
  }

  /** Le chien qui grogne : un ronflement grave qui tremble. */
  grognement(volume = 0.2): void {
    const s = this.sortie;
    if (!s) return;
    const { ctx, out } = s;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const profondeur = ctx.createGain();
    const g = ctx.createGain();
    const filtre = ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.value = 85;
    lfo.frequency.value = 23;
    profondeur.gain.value = 18;
    lfo.connect(profondeur).connect(osc.frequency);
    filtre.type = 'lowpass';
    filtre.frequency.value = 420;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(positif(volume), t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.connect(filtre).connect(g).connect(out);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 0.95);
    lfo.stop(t + 0.95);
  }

  /** Le chien qui aboie et mord : un « ouaf » sec, une onde qui monte puis tombe, et un claquement de mâchoires. */
  aboiement(volume = 0.22): void {
    this.note('square', 260, 0.05, volume * 0.6, 0, 420);
    this.note('sawtooth', 420, 0.14, volume, 0.04, 180);
    this.souffleA(0.02, 0.12, 900, 1.2, volume * 0.4);
    this.souffleA(0.18, 0.03, 3500, 2, volume * 0.5);
  }

  /** Peter lance une boule de neige : un souffle bref qui file. */
  lancer(volume = 0.1): void {
    this.souffleA(0, 0.18, 1800, 1.5, volume, 900);
  }

  /** La boule de neige qui s'écrase : un « pouf » mou de neige tassée. */
  bouleQuiSEcrase(volume = 0.18): void {
    this.souffleA(0, 0.16, 1200, 0.7, volume, 300);
    this.note('sine', 160, 0.08, volume * 0.6, 0, 70);
  }

  /** Un souffle qui part `delai` secondes plus tard. */
  private souffleA(delai: number, duree: number, freq: number, q: number, volume: number, freqFin = freq): void {
    if (delai <= 0) return this.souffle(duree, freq, q, volume, 'bandpass', 0.01, freqFin);
    setTimeout(() => this.souffle(duree, freq, q, volume, 'bandpass', 0.01, freqFin), delai * 1000);
  }

  /** La pointe d'un crayon de couleur sur le papier : un grattement très court. */
  crayon(volume = 0.04): void {
    this.souffle(0.09, 4200, 2.5, volume, 'bandpass', 0.01, 3000);
  }

  /** Un tout petit ronflement de dinosaure endormi : un souffle grave et doux qui monte puis s'éteint. */
  ronflement(volume = 0.08): void {
    this.souffle(0.85, 240, 1.4, volume, 'lowpass', 0.25, 160);
    this.note('sine', 96, 0.75, volume * 0.45, 0.05, 72);
  }
}

export const audio = new Audio();
