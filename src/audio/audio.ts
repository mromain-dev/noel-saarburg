import cloche from '../../assets/bruitages/cloche.wav';

/**
 * Les bruitages enregistrés (voir assets/bruitages/bruitages.json et `npm run bruitages`) :
 * de vrais sons libres de droits, passés en 8 bits comme à l'époque.
 */
const BRUITAGES = { cloche } as const;
export type NomDeBruitage = keyof typeof BRUITAGES;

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
      if (this.ctx.state !== 'running') {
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
      g.gain.exponentialRampToValueAtTime(volume * vol, t + 0.01);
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
    g.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(filtre).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}

export const audio = new Audio();
