import type { Copper, Rgb } from './copper';
import { bayer, rgb } from './palette';
import { emballer, emballerLesTeintes, vue32 } from './tampon';

/**
 * Le cycle de couleurs, la vieille astuce de l'Amiga : on fait tourner quelques couleurs de la palette,
 * et l'eau coule, les lumières clignotent, sans redessiner l'image.
 *
 * Sur l'Amiga, le dessinateur réservait des registres à la cascade. Nos images viennent de Gemini : la cascade partage
 * ses couleurs avec la neige. Le cycle ne s'applique donc qu'aux pixels d'une zone, et ne prend que des couleurs
 * de la palette de l'écran : l'écran ne gagne aucune couleur.
 */

/** Une image d'écran en couleurs indexées : chaque pixel est un numéro de registre de la palette, comme sur l'Amiga. */
export interface ImageIndexee {
  largeur: number;
  hauteur: number;
  /** Numéro de registre de chaque pixel, ligne par ligne. */
  registres: Uint8Array;
  /** La palette de l'écran, en #rrggbb. */
  palette: readonly string[];
}

/** Le registre des pixels transparents (une couche de décor laisse voir ce qu'il y a derrière). */
export const TRANSPARENT = 255;

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/**
 * Indexe une image RGBA sur la palette de l'écran. En mode strict (les tests), une couleur hors palette est une erreur ;
 * sinon (le jeu, où un navigateur peut décaler une teinte en lisant l'image), elle prend le registre le plus proche.
 * Un pixel transparent prend le registre TRANSPARENT.
 */
export function indexer(rgba: ArrayLike<number>, largeur: number, hauteur: number, palette: readonly string[], strict = true): ImageIndexee {
  if (palette.length >= TRANSPARENT) throw new Error('Palette trop longue.');
  // Le registre de chaque teinte, la teinte en nombre (0xrrggbb) : une chaîne « #rrggbb » fabriquée pour chaque pixel
  // coûtait une demi-seconde à l'entrée de la ville. Une teinte de la palette écrite autrement qu'en minuscules
  // (« #RRGGBB ») ne se retrouvait pas par son nom : elle ne s'inscrit pas ici non plus, et se cherche au plus proche, comme avant.
  const numero = new Map<number, number>();
  palette.forEach((c, i) => {
    if (/^#[0-9a-f]{6}$/.test(c)) numero.set(Number.parseInt(c.slice(1), 16), i);
  });
  const teintes = palette.map(rgb);
  const registres = new Uint8Array(largeur * hauteur);
  /** Le registre de la teinte `cle`, celle du pixel i ; hors de la palette, le plus proche, retenu pour les suivants. */
  const registreDe = (cle: number, i: number): number => {
    let n = numero.get(cle);
    if (n !== undefined) return n;
    const r = cle >> 16;
    const g = (cle >> 8) & 255;
    const b = cle & 255;
    if (strict) throw new Error(`Couleur hors palette : ${hex(r, g, b)} (pixel ${i % largeur}, ${Math.floor(i / largeur)}).`);
    let meilleur = Infinity;
    teintes.forEach((t, k) => {
      const d = (t[0] - r) ** 2 + (t[1] - g) ** 2 + (t[2] - b) ** 2;
      if (d < meilleur) {
        meilleur = d;
        n = k;
      }
    });
    numero.set(cle, n!);
    return n!;
  };
  const mots = rgba instanceof Uint8ClampedArray || rgba instanceof Uint8Array ? vue32(rgba) : null;
  if (mots) {
    // Un pixel lu d'un mot, et une petite table à accès direct devant le dictionnaire : une image n'a que quelques centaines de
    // teintes, presque toutes y ont leur case à elles. La case 0 ne trompe personne : un mot nul est transparent, déjà écarté.
    const cles = new Int32Array(4096);
    const trouves = new Uint8Array(4096);
    for (let i = 0; i < registres.length; i++) {
      const mot = mots[i];
      // L'opacité est dans l'octet du haut : à partir de 128, le mot est négatif.
      if (mot >= 0) {
        registres[i] = TRANSPARENT;
        continue;
      }
      const place = Math.imul(mot, 0x9e3779b1) >>> 20;
      if (cles[place] !== mot) {
        trouves[place] = registreDe(((mot & 255) << 16) | (mot & 0xff00) | ((mot >> 16) & 255), i);
        cles[place] = mot;
      }
      registres[i] = trouves[place];
    }
    return { largeur, hauteur, registres, palette };
  }
  for (let i = 0; i < registres.length; i++)
    registres[i] = rgba[i * 4 + 3] < 128 ? TRANSPARENT : registreDe((rgba[i * 4] << 16) | (rgba[i * 4 + 1] << 8) | rgba[i * 4 + 2], i);
  return { largeur, hauteur, registres, palette };
}

export interface Cycle {
  /**
   * Les couleurs qui tournent, dans l'ordre. Celles qui manquent à la palette de l'image deviennent des registres
   * en plus, à la suite (l'AGA en a 256 : un décor en garde 200, le reste sert à cela).
   */
  rampe: readonly string[];
  /**
   * Les couleurs de l'image que le cycle reprend, avec leur place de départ dans la rampe : une table de teintes
   * exactes, ou une fonction qui reconnaît une famille de teintes (un bleu clair, un or vif) et rend la place, ou undefined.
   * La fonction résiste aux reconversions d'images, qui changent les teintes exactes.
   */
  couleurs: Readonly<Record<string, number>> | ((r: number, g: number, b: number) => number | undefined);
  /** Places de rampe parcourues par seconde. */
  vitesse: number;
  /** Le cycle ne touche que les pixels de cette zone. */
  zone: (x: number, y: number) => boolean;
  /** Décalage propre à chaque pixel : des bandes qui coulent, des lumières qui scintillent chacune à son heure. */
  decalage?: (x: number, y: number) => number;
}

const modulo = (a: number, n: number) => ((a % n) + n) % n;
const NOIR = [0, 0, 0] as const;

/** Un écran indexé, avec ses cycles de couleurs et, au besoin, son copper. */
export class EcranAnime {
  /** Numéro du cycle de chaque pixel, ou -1. */
  readonly cycleDuPixel: Int8Array;
  /**
   * La place de chaque pixel dans la table des couleurs : son registre s'il ne bouge pas, sinon une case à lui après les
   * 256 registres, celle de son cycle et de son départ dans la rampe. C'est la table qui tourne, pas l'image, comme sur
   * l'Amiga : un pixel se lit en une fois, sans demander s'il appartient à un cycle.
   */
  private readonly places: Uint8Array | Uint16Array;
  /** La première case de chaque cycle dans la table des couleurs. */
  private readonly debuts: number[];
  /** Les rampes, en numéros de registre : le copper les touche aussi, comme sur l'Amiga. */
  private readonly rampes: number[][];
  private readonly teintes: Rgb[];
  /** Le registre que montre chaque place en ce moment : les 256 premières ne bougent pas, les autres tournent (rien de jeté). */
  private readonly registresDesPlaces: Uint8Array;
  /** La couleur de chaque place en pixels de 32 bits (le registre transparent : noir), et celle d'une ligne sous le copper. */
  private readonly paletteEmballee: Int32Array;
  private readonly paletteDeLaLigne: Int32Array;

  /** La palette de l'image, suivie des couleurs de rampe qui y manquaient. */
  readonly paletteEtendue: readonly string[];

  constructor(
    readonly image: ImageIndexee,
    readonly cycles: readonly Cycle[],
  ) {
    if (cycles.length > 127) throw new Error('Trop de cycles.');
    const { largeur, hauteur, registres, palette } = image;
    const etendue = [...palette];
    const numero = new Map(palette.map((c, i) => [c, i]));
    this.rampes = cycles.map((c) =>
      c.rampe.map((couleur) => {
        let n = numero.get(couleur);
        if (n === undefined) {
          n = etendue.length;
          etendue.push(couleur);
          numero.set(couleur, n);
        }
        return n;
      }),
    );
    if (etendue.length >= TRANSPARENT) throw new Error(`Trop de registres : ${etendue.length}.`);
    this.paletteEtendue = etendue;
    let taille = 256;
    this.debuts = this.rampes.map((r) => (taille += r.length) - r.length);
    this.registresDesPlaces = new Uint8Array(taille);
    for (let i = 0; i < 256; i++) this.registresDesPlaces[i] = i;
    this.paletteEmballee = new Int32Array(taille);
    this.paletteDeLaLigne = new Int32Array(taille);
    this.teintes = etendue.map(rgb);
    // Pour chaque registre, les cycles qui reprennent sa teinte et sa place de départ dans chacun, cherchés une fois, à son
    // premier pixel. Presque aucune teinte ne tourne : la plupart des pixels n'ont rien à demander à personne.
    const candidats: ({ k: number; depart: number }[] | undefined)[] = [];
    const chercher = (reg: number) => {
      const liste: { k: number; depart: number }[] = [];
      cycles.forEach(({ couleurs: f }, k) => {
        const depart = typeof f !== 'function' ? f[palette[reg]] : f(...this.teintes[reg]);
        if (depart !== undefined) liste.push({ k, depart });
      });
      return (candidats[reg] = liste);
    };
    this.cycleDuPixel = new Int8Array(largeur * hauteur).fill(-1);
    this.places = registres;
    if (cycles.length === 0) return;
    const places = (this.places = Uint16Array.from(registres));
    for (let y = 0; y < hauteur; y++) {
      for (let x = 0; x < largeur; x++) {
        const i = y * largeur + x;
        const reg = registres[i];
        if (reg === TRANSPARENT) continue;
        const liste = candidats[reg] ?? chercher(reg);
        // Le premier cycle qui reprend le pixel l'emporte.
        for (let n = 0; n < liste.length; n++) {
          const { k, depart } = liste[n];
          const c = cycles[k];
          if (!c.zone(x, y)) continue;
          this.cycleDuPixel[i] = k;
          places[i] = this.debuts[k] + modulo(depart + Math.round(c.decalage?.(x, y) ?? 0), this.rampes[k].length);
          break;
        }
      }
    }
  }

  /** Le registre que montre un pixel au temps t (avant le copper). */
  registre(x: number, y: number, t: number): number {
    const i = y * this.image.largeur + x;
    const k = this.cycleDuPixel[i];
    if (k < 0) return this.image.registres[i];
    const r = this.rampes[k];
    return r[modulo(this.places[i] - this.debuts[k] + Math.floor(t * this.cycles[k].vitesse), r.length)];
  }

  /** Tourne les cycles jusqu'au temps t : le registre que montre chaque case, après les 256 qui ne bougent pas. */
  private tourner(t: number): void {
    const { rampes, debuts, registresDesPlaces } = this;
    for (let k = 0; k < rampes.length; k++) {
      const r = rampes[k];
      let j = modulo(Math.floor(t * this.cycles[k].vitesse), r.length);
      for (let i = 0, place = debuts[k]; i < r.length; i++, place++) {
        registresDesPlaces[place] = r[j];
        if (++j === r.length) j = 0;
      }
    }
  }

  /** Donne aux cases qui tournent la couleur de leur registre, dans une table dont les 256 premières couleurs sont posées. */
  private suivre(couleurs: Int32Array): void {
    const { registresDesPlaces } = this;
    for (let place = 256; place < registresDesPlaces.length; place++) couleurs[place] = couleurs[registresDesPlaces[place]];
  }

  /**
   * La couleur de chaque place au temps t, d'après la palette `t32` (256 pixels de 32 bits) : un pixel de l'image se lit
   * ensuite `couleurs[placesDeLImage[i]]`. La table rendue est la même d'un appel à l'autre.
   */
  couleursDesPlaces(t: number, t32: Int32Array): Int32Array {
    this.tourner(t);
    this.paletteEmballee.set(t32);
    this.suivre(this.paletteEmballee);
    return this.paletteEmballee;
  }

  /** La place de chaque pixel, à lire avec `couleursDesPlaces`. */
  get placesDeLImage(): Uint8Array | Uint16Array {
    return this.places;
  }

  /**
   * Les registres que montre la ligne `y` au temps t (avant le copper), écrits dans `vers` (au moins la largeur de l'image) :
   * la même chose que `registre` pour chaque pixel de la ligne, d'un seul appel.
   */
  registresDeLaLigne(y: number, t: number, vers: Uint8Array): void {
    const { largeur, registres } = this.image;
    const debut = y * largeur;
    if (this.cycles.length === 0) {
      vers.set(registres.subarray(debut, debut + largeur));
      return;
    }
    this.tourner(t);
    const { places, registresDesPlaces } = this;
    for (let x = 0, i = debut; x < largeur; x++, i++) vers[x] = registresDesPlaces[places[i]];
  }

  /** La palette de l'image, en teintes : de quoi la modifier image par image (fondus) avant de la passer à `poser`. */
  get teintesDeBase(): readonly Rgb[] {
    return this.teintes;
  }

  /**
   * Pose l'image (une couche de décor) dans un tampon plus grand, en (dx, dy) : ses pixels transparents laissent voir dessous.
   * `teintes` remplace la palette pour cette image (le soir qui tombe, les fenêtres qui s'allument) ;
   * `prolonger` répète sa dernière ligne jusqu'en bas du tampon (une rue qui continue sous le bord de l'image) ;
   * `fonduGauche` fait apparaître ses premières colonnes en tramage, pour se raccorder sans bord net à l'image d'à côté.
   */
  poser(
    t: number,
    sortie: Uint8ClampedArray | Uint8Array,
    largeurSortie: number,
    hauteurSortie: number,
    dx: number,
    dy: number,
    teintes: readonly Rgb[] = this.teintes,
    prolonger = false,
    fonduGauche = 0,
  ): void {
    const { largeur, hauteur, registres } = this.image;
    const yFin = prolonger ? hauteurSortie : Math.min(hauteurSortie, dy + hauteur);
    const x0 = Math.max(0, dx);
    const x1 = Math.min(largeurSortie, dx + largeur);
    const s32 = vue32(sortie);
    if (s32) {
      // Le chemin rapide : un pixel écrit d'un coup (src/gfx/tampon.ts), à l'image près.
      const t32 = emballerLesTeintes(teintes, sortie);
      const sansCycle = this.cycles.length === 0;
      const places = this.places;
      const couleurs = sansCycle ? t32 : this.couleursDesPlaces(t, t32);
      for (let y = Math.max(0, dy); y < yFin; y++) {
        const sy = Math.min(hauteur - 1, y - dy);
        const ligne = sy * largeur - dx;
        const o = y * largeurSortie;
        let x = x0;
        // Le fondu du bord gauche, sur ses seules colonnes.
        const finDuFondu = Math.min(x1, dx + fonduGauche);
        for (; x < finDuFondu; x++) {
          const place = places[ligne + x];
          if (place === TRANSPARENT) continue;
          if (bayer(x, y) >= (x - dx + 0.5) / fonduGauche) continue;
          s32[o + x] = couleurs[place];
        }
        if (sansCycle) {
          for (; x < x1; x++) {
            const reg = registres[ligne + x];
            if (reg !== TRANSPARENT) s32[o + x] = t32[reg];
          }
        } else {
          for (; x < x1; x++) {
            const place = places[ligne + x];
            if (place !== TRANSPARENT) s32[o + x] = couleurs[place];
          }
        }
      }
      return;
    }
    const pas = this.cycles.map((c) => Math.floor(t * c.vitesse));
    for (let y = Math.max(0, dy); y < yFin; y++) {
      const sy = Math.min(hauteur - 1, y - dy);
      for (let x = x0; x < x1; x++) {
        const i = sy * largeur + (x - dx);
        let reg = registres[i];
        if (reg === TRANSPARENT) continue;
        if (x - dx < fonduGauche && bayer(x, y) >= (x - dx + 0.5) / fonduGauche) continue;
        const k = this.cycleDuPixel[i];
        if (k >= 0) {
          const r = this.rampes[k];
          reg = r[modulo(this.places[i] - this.debuts[k] + pas[k], r.length)];
        }
        const c = teintes[reg];
        const o = (y * largeurSortie + x) * 4;
        sortie[o] = c[0];
        sortie[o + 1] = c[1];
        sortie[o + 2] = c[2];
        sortie[o + 3] = 255;
      }
    }
  }

  /** Écrit l'écran au temps t dans un tampon RGBA opaque : registres, cycles, puis copper. */
  rendre(t: number, sortie: Uint8ClampedArray | Uint8Array, copper?: Copper): void {
    const { largeur, hauteur, registres } = this.image;
    const s32 = vue32(sortie);
    if (s32) {
      // Le chemin rapide : la palette de la ligne (celle de l'image, puis ce que le copper y change) emballée une fois,
      // et un pixel écrit d'un coup (src/gfx/tampon.ts), à l'image près.
      const noir = emballer(NOIR, sortie);
      const t32 = emballerLesTeintes(this.teintes, sortie);
      // La table rendue sert à tout le monde : la palette de l'image en est recopiée, pour y poser les teintes du copper.
      const base = this.paletteEmballee;
      base.set(t32.subarray(0, this.teintes.length));
      base[TRANSPARENT] = noir;
      this.tourner(t);
      this.suivre(base);
      const ligne = this.paletteDeLaLigne;
      const places = this.places;
      const sansCycle = this.cycles.length === 0;
      for (let y = 0; y < hauteur; y++) {
        const changes = copper?.(y);
        let p32 = base;
        if (changes && changes.size > 0) {
          ligne.set(base);
          for (const [reg, c] of changes) if (reg >= 0 && reg < TRANSPARENT) ligne[reg] = emballer(c, sortie);
          this.suivre(ligne);
          p32 = ligne;
        }
        const debut = y * largeur;
        if (sansCycle) {
          for (let i = debut; i < debut + largeur; i++) s32[i] = p32[registres[i]];
          continue;
        }
        for (let i = debut; i < debut + largeur; i++) s32[i] = p32[places[i]];
      }
      return;
    }
    const pas = this.cycles.map((c) => Math.floor(t * c.vitesse));
    for (let y = 0; y < hauteur; y++) {
      const changes = copper?.(y);
      for (let x = 0; x < largeur; x++) {
        const i = y * largeur + x;
        const k = this.cycleDuPixel[i];
        let reg = registres[i];
        if (k >= 0) {
          const r = this.rampes[k];
          reg = r[modulo(this.places[i] - this.debuts[k] + pas[k], r.length)];
        }
        const o = i * 4;
        // Un pixel transparent n'a pas de teinte : il reste noir (l'écran est opaque).
        if (reg === TRANSPARENT) {
          sortie[o] = sortie[o + 1] = sortie[o + 2] = 0;
          sortie[o + 3] = 255;
          continue;
        }
        const c = changes?.get(reg) ?? this.teintes[reg];
        sortie[o] = c[0];
        sortie[o + 1] = c[1];
        sortie[o + 2] = c[2];
        sortie[o + 3] = 255;
      }
    }
  }
}

/**
 * Numérote les taches : les groupes de pixels voisins (en comptant les diagonales) qui vérifient `dans`.
 * Renvoie le numéro de tache de chaque pixel (0 : hors tache), pour faire clignoter chaque lumière d'un bloc.
 */
export function numeroterTaches(largeur: number, hauteur: number, dans: (x: number, y: number) => boolean): Int32Array {
  const numeros = new Int32Array(largeur * hauteur);
  let prochain = 1;
  const pile: number[] = [];
  for (let y0 = 0; y0 < hauteur; y0++) {
    for (let x0 = 0; x0 < largeur; x0++) {
      if (numeros[y0 * largeur + x0] || !dans(x0, y0)) continue;
      numeros[y0 * largeur + x0] = prochain;
      pile.push(y0 * largeur + x0);
      while (pile.length) {
        const i = pile.pop()!;
        const x = i % largeur;
        const y = (i - x) / largeur;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= largeur || ny >= hauteur) continue;
            const j = ny * largeur + nx;
            if (numeros[j] || !dans(nx, ny)) continue;
            numeros[j] = prochain;
            pile.push(j);
          }
        }
      }
      prochain++;
    }
  }
  return numeros;
}
