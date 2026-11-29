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

class Musique {
  private lecteur: ModPlayer | null = null;
  courant: string | null = null;

  /** Le moment (horloge du son) où le morceau en cours a vraiment commencé. */
  private debut: number | null = null;

  /**
   * Lance un module de music/ (par exemple « ouverture.mod »), en fondu. Sans effet s'il joue déjà,
   * sauf avec `depuisLeDebut` : il reprend alors à zéro (le logo du studio qu'on relance).
   * `ordre` : il commence à cette place de l'ordre des motifs, qui tombe à `temps` secondes du début du morceau
   * (la boucle de l'écran titre, sans l'intro).
   */
  jouer(nom: string, fondu = 1.5, depuisLeDebut = false, ordre = 0, temps = 0): void {
    const s = audio.sortie;
    if (!s || (this.courant === nom && !depuisLeDebut)) return;
    const morceau = lire(nom);
    if (!morceau) {
      console.info(`Musique absente : music/${nom}`);
      return;
    }
    if (!this.lecteur) this.lecteur = new ModPlayer(s.ctx, s.out);
    const lecteur = this.lecteur;
    this.courant = nom;
    this.debut = null;
    void lecteur.init().then(() => {
      if (this.courant !== nom) return;
      lecteur.send({ type: 'load', song: morceau });
      lecteur.send({ type: 'play', order: ordre });
      const g = lecteur.output.gain;
      const t = s.ctx.currentTime;
      this.debut = t - temps;
      g.cancelScheduledValues(t);
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(VOLUME, t + fondu);
    });
  }

  /**
   * Saute, en fondu, à une autre place du morceau en cours : l'ordre `ordre`, qui tombe à `temps` secondes du début.
   * Quand on passe l'intro, la musique quitte l'intro pour la boucle de l'écran titre.
   */
  sauterA(ordre: number, temps: number, fondu = 0.5): void {
    const s = audio.sortie;
    const lecteur = this.lecteur;
    const nom = this.courant;
    if (!s || !lecteur || !nom) return;
    const g = lecteur.output.gain;
    const t = s.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + fondu);
    window.setTimeout(() => {
      if (this.courant !== nom) return;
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

  arreter(fondu = 1.5): void {
    const s = audio.sortie;
    const lecteur = this.lecteur;
    this.courant = null;
    this.debut = null;
    if (!s || !lecteur) return;
    const g = lecteur.output.gain;
    const t = s.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + fondu);
    window.setTimeout(() => {
      if (this.courant === null) lecteur.send({ type: 'stop' });
    }, fondu * 1000 + 50);
  }
}

export const musique = new Musique();
