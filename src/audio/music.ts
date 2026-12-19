import { packSong, readMod, type PackedSong } from './mod/format.ts';
import { ModPlayer } from './mod/player.ts';
import { audio } from './audio.ts';

/**
 * Musique du jeu : des modules ProTracker (.mod, 4 voies, échantillons 8 bits) rangés dans music/.
 * Ils sont composés pour le jeu, par code (src/audio/mod/builder.ts) ou dans un tracker (OpenMPT, MilkyTracker).
 */

const FICHIERS = import.meta.glob('../../music/*.mod', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;

function lire(nom: string): PackedSong | null {
  const entree = Object.entries(FICHIERS).find(([chemin]) => chemin.endsWith(`/${nom}`));
  if (!entree) return null;
  try {
    const base64 = entree[1].slice(entree[1].indexOf(',') + 1);
    const bin = atob(base64);
    const octets = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i);
    return packSong(readMod(octets));
  } catch {
    return null;
  }
}

const VOLUME = 0.9;

/**
 * Une platine : un lecteur de modules, et le jeton du dernier ordre qu'il a reçu. Un départ encore en attente
 * ou un arrêt prévu ne s'applique que si le jeton n'a pas changé entre-temps.
 */
interface Platine {
  lecteur: ModPlayer;
  jeton: number;
}

class Musique {
  /**
   * Deux platines, comme un disc-jockey : l'une joue le morceau en cours, l'autre s'éteint en fondu
   * (`enchainer`, `arreter`). Le morceau suivant part sur la platine libre, sans couper la fin du précédent.
   */
  private readonly platines: Platine[] = [];
  private active = 0;
  courant: string | null = null;

  /** Le moment (horloge du son) où le morceau en cours a vraiment commencé. */
  private debut: number | null = null;

  /** La platine `i`, créée à la première demande. */
  private platine(i: number, s: { ctx: AudioContext; out: AudioNode }): Platine {
    this.platines[i] ??= { lecteur: new ModPlayer(s.ctx, s.out), jeton: 0 };
    return this.platines[i];
  }

  /** Le lecteur du morceau en cours (null avant le premier). */
  private get lecteur(): ModPlayer | null {
    return this.platines[this.active]?.lecteur ?? null;
  }

  /**
   * Lance un module de music/ (par exemple « ouverture.mod »), en fondu. Sans effet s'il joue déjà,
   * sauf avec `depuisLeDebut` : il reprend alors à zéro (le logo du studio qu'on relance).
   * `ordre` : il commence à cette place de l'ordre des motifs, qui tombe à `temps` secondes du début du morceau
   * (la boucle de l'écran titre, sans l'intro).
   * Le morceau d'avant, s'il joue sur la même platine, s'arrête net ; pour un fondu enchaîné : `enchainer`.
   */
  jouer(nom: string, fondu = 1.5, depuisLeDebut = false, ordre = 0, temps = 0): void {
    const s = audio.sortie;
    if (!s || (this.courant === nom && !depuisLeDebut)) return;
    const morceau = lire(nom);
    if (!morceau) {
      console.info(`Musique absente : music/${nom}`);
      return;
    }
    this.lancer(this.platine(this.active, s), s.ctx, nom, morceau, fondu, ordre, temps);
  }

  /**
   * Passe en fondu enchaîné au module `nom` : le morceau en cours s'éteint en `fondu` secondes pendant que le nouveau
   * monte, sur l'autre platine. Sans effet s'il joue déjà. `ordre` et `temps` : comme pour `jouer`.
   * La ville passe ainsi de la nuit au danger, au début du même motif, sur le même accord (src/ville/musique.ts).
   */
  enchainer(nom: string, fondu: number, ordre = 0, temps = 0): void {
    const s = audio.sortie;
    if (!s || this.courant === nom) return;
    const morceau = lire(nom);
    if (!morceau) {
      console.info(`Musique absente : music/${nom}`);
      return;
    }
    // Si un morceau joue, il s'éteint sur sa platine ; le nouveau part sur l'autre. (Après `arreter`, la platine active est déjà libre.)
    if (this.courant !== null) {
      this.eteindre(this.active, s.ctx, fondu);
      this.active = 1 - this.active;
    }
    this.lancer(this.platine(this.active, s), s.ctx, nom, morceau, fondu, ordre, temps);
  }

  /** Charge et lance un morceau sur une platine, avec une montée de `fondu` secondes. */
  private lancer(p: Platine, ctx: AudioContext, nom: string, morceau: PackedSong, fondu: number, ordre: number, temps: number): void {
    const jeton = ++p.jeton;
    this.courant = nom;
    this.debut = null;
    void p.lecteur.init().then(() => {
      if (p.jeton !== jeton) return;
      p.lecteur.send({ type: 'load', song: morceau });
      p.lecteur.send({ type: 'play', order: ordre });
      const g = p.lecteur.output.gain;
      const t = ctx.currentTime;
      this.debut = t - temps;
      g.cancelScheduledValues(t);
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(VOLUME, t + fondu);
    });
  }

  /** Éteint la platine `i` en `fondu` secondes, puis l'arrête, sauf si un autre morceau y est parti entre-temps. */
  private eteindre(i: number, ctx: AudioContext, fondu: number): void {
    const p = this.platines[i];
    if (!p) return;
    // Un départ encore en attente sur cette platine n'aura pas lieu.
    const jeton = ++p.jeton;
    const g = p.lecteur.output.gain;
    const t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + fondu);
    window.setTimeout(() => {
      if (p.jeton === jeton) p.lecteur.send({ type: 'stop' });
    }, fondu * 1000 + 50);
  }

  /**
   * Saute, en fondu, à une autre place du morceau en cours : l'ordre `ordre`, qui tombe à `temps` secondes du début.
   * Quand on passe l'intro, la musique quitte l'intro pour la boucle de l'écran titre.
   */
  sauterA(ordre: number, temps: number, fondu = 0.5): void {
    const s = audio.sortie;
    const p = this.platines[this.active];
    const nom = this.courant;
    if (!s || !p || !nom) return;
    const lecteur = p.lecteur;
    // Si la platine reçoit un autre ordre pendant le fondu (arrêt, autre départ), le saut n'a plus lieu.
    const jeton = p.jeton;
    const g = lecteur.output.gain;
    const t = s.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + fondu);
    window.setTimeout(() => {
      if (p.jeton !== jeton || this.platines[this.active] !== p || this.courant !== nom) return;
      lecteur.send({ type: 'play', order: ordre });
      const t2 = s.ctx.currentTime;
      this.debut = t2 - temps;
      g.cancelScheduledValues(t2);
      g.setValueAtTime(0, t2);
      g.linearRampToValueAtTime(VOLUME, t2 + fondu);
    }, fondu * 1000);
  }

  /**
   * Baisse la musique à `niveau` (0 à 1) pendant `duree` secondes, puis la remonte : on entend mieux un bruitage
   * (les douze coups de minuit, la cloche de la fonderie).
   */
  attenuer(niveau: number, duree: number, transition = 0.4): void {
    const s = audio.sortie;
    const lecteur = this.lecteur;
    if (!s || !lecteur || !this.courant) return;
    const g = lecteur.output.gain;
    const t = s.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(VOLUME * niveau, t + transition);
    g.setValueAtTime(VOLUME * niveau, t + transition + duree);
    g.linearRampToValueAtTime(VOLUME, t + 2 * transition + duree);
  }

  /**
   * Depuis combien de secondes le morceau en cours joue, d'après l'horloge du son ; null s'il n'a pas encore démarré.
   * La séquence titre du studio s'y recale : ses lettres tombent sur les temps de la musique.
   */
  position(): number | null {
    const s = audio.sortie;
    if (!s || this.debut === null || !this.courant || s.ctx.state !== 'running') return null;
    return s.ctx.currentTime - this.debut;
  }

  /** La position du morceau `nom` s'il est celui qui joue ; null sinon. Les écrans de l'intro s'y recalent. */
  positionDe(nom: string): number | null {
    return this.courant === nom ? this.position() : null;
  }

  /**
   * Éteint le morceau en cours en `fondu` secondes. Sa platine se libère : le morceau suivant partira sur l'autre,
   * sans couper ce fondu (la ville s'efface sous le piano de l'écran « Guru Meditation »).
   */
  arreter(fondu = 1.5): void {
    const s = audio.sortie;
    const enCours = this.courant !== null;
    this.courant = null;
    this.debut = null;
    if (!s || !this.platines[this.active]) return;
    this.eteindre(this.active, s.ctx, fondu);
    if (enCours) this.active = 1 - this.active;
  }
}

export const musique = new Musique();
