/**
 * Les images des faces de la ville : quelle image pour quelle face de case. Sans Phaser.
 * Toutes partagent la palette de la marche (assets/marche/marche.palette.json) : les maisons de la marche
 * servent de façades, les images propres à la ville (assets/ville/) ont été converties avec la même palette.
 *
 * Une image qui manque (pas encore faite, ou refusée) est remplacée par un dessin fait ici, par code,
 * avec les couleurs de la même palette. Le tableau des faces de toute la carte est fait une fois, au chargement.
 */

import { type Travail, dUnTrait } from '../core/preparation';
import { type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { type CarteDeRelief, type Normales, colonnesDuRelief, normalesDuRelief } from '../gfx/lumiere';
import { bayer, rgb } from '../gfx/palette';
import { DIRECTIONS, type Direction, HAUTEUR, LARGEUR, type Lieu, PAS_DE, caseEn, lieuEn } from './carte';
import { faceEntre } from './vue';

/** Les maisons de la marche qui bordent les rues de la ville. */
export const MAISONS = ['maison-colombages', 'maison-ocre', 'maison-bleue', 'boulangerie', 'maison-colombages-miroir', 'maison-ocre-miroir', 'boulangerie-miroir'] as const;
/** Le lointain, pris à la marche : les collines et le château, les toits de la vieille ville. */
export const LOINTAINS = ['collines', 'toits', 'toits-miroir'] as const;
/**
 * Les images de la marche que la ville reprend : les maisons, la fonderie au bout de sa rue,
 * le lointain au fond du ciel, et le grand sapin décoré, debout sur la place.
 */
export const IMAGES_DE_LA_MARCHE = [...MAISONS, 'fonderie', ...LOINTAINS, 'sapin'] as const;
/**
 * Les images propres à la ville, dans assets/ville/ : faites avec Canva pour la ville, sauf la grande maison,
 * reconvertie avec la palette de la marche depuis la façade de la montée (la maison à la grande fenêtre de l'intro),
 * et le tas de neige et le nid (avec sa pièce, puis vide), faits avec Gemini.
 */
export const IMAGES_DE_LA_VILLE = ['mur-ruelle', 'porte-cour', 'porte-condamnee', 'garde-corps', 'sol', 'grande-maison', 'tas-de-neige', 'nid', 'nid-vide'] as const;
/** Dessinées par code, en attendant leur image : aucune pour l'instant. */
export const DESSINS: readonly never[] = [];

export type NomDeMaison = (typeof MAISONS)[number];
export type NomDImage = (typeof IMAGES_DE_LA_MARCHE)[number] | (typeof IMAGES_DE_LA_VILLE)[number] | (typeof DESSINS)[number];

/** Le bout de la rue de la fonderie : la façade de la fonderie de cloches. */
export const CASE_DE_LA_FONDERIE = { x: 5, y: 0 } as const;

/** Les murs de la grande maison, autour de sa porte condamnée : la façade à la grande fenêtre. */
export const CASES_DE_LA_GRANDE_MAISON: readonly { x: number; y: number }[] = [
  { x: 3, y: 5 },
  { x: 5, y: 5 },
  { x: 3, y: 6 },
  { x: 4, y: 6 },
  { x: 5, y: 6 },
];

/**
 * Le grand sapin de la place, au coin de quatre cases de la place (un point de la carte, pas une case) :
 * on passe à côté sans le traverser, et il ne ferme aucun chemin. Sa hauteur, en cases.
 */
export const SAPIN_DE_LA_PLACE = { x: 9, y: 6, hauteur: 2.4 } as const;

/** Les lieux où les murs sont ceux d'une ruelle, sans maison. */
const LIEUX_DE_RUELLE: ReadonlySet<Lieu> = new Set<Lieu>(['ruelle', 'chien', 'cour']);

/** Un petit mélange des coordonnées : chaque face garde toujours la même maison. */
function melange(x: number, y: number, k: number): number {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** L'image de la face `cote` de la case (x, y) : la porte, la porte condamnée, le garde-corps, un mur de ruelle, la fonderie ou une maison. */
export function imageDeLaFace(x: number, y: number, cote: Direction): NomDImage {
  const type = caseEn(x, y);
  if (type === 'porte') return 'porte-cour';
  if (type === 'porte-condamnee') return 'porte-condamnee';
  if (type === 'eau') return 'garde-corps';
  if (x === CASE_DE_LA_FONDERIE.x && y === CASE_DE_LA_FONDERIE.y) return 'fonderie';
  const p = PAS_DE[cote];
  const devant = lieuEn(x + p.dx, y + p.dy);
  if (devant && LIEUX_DE_RUELLE.has(devant)) return 'mur-ruelle';
  if (CASES_DE_LA_GRANDE_MAISON.some((c) => c.x === x && c.y === y)) return 'grande-maison';
  return MAISONS[Math.floor(melange(x, y, DIRECTIONS.indexOf(cote)) * MAISONS.length)];
}

/** La couleur de la palette la plus proche d'une teinte. */
export function registreProche(palette: readonly string[], hex: string): number {
  const [r, g, b] = rgb(hex);
  let meilleur = 0;
  let d = Infinity;
  palette.forEach((c, i) => {
    const [r2, g2, b2] = rgb(c);
    const e = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
    if (e < d) {
      d = e;
      meilleur = i;
    }
  });
  return meilleur;
}

// ---------- Les remplacements dessinés par code ----------

type Dessin = (x: number, y: number) => string | null;

function dessiner(largeur: number, hauteur: number, palette: readonly string[], dessin: Dessin): ImageIndexee {
  const cache = new Map<string, number>();
  const registres = new Uint8Array(largeur * hauteur);
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const c = dessin(x, y);
      if (c === null) {
        registres[y * largeur + x] = TRANSPARENT;
        continue;
      }
      if (!cache.has(c)) cache.set(c, registreProche(palette, c));
      registres[y * largeur + x] = cache.get(c)!;
    }
  }
  return { largeur, hauteur, registres, palette };
}

/** Des pierres en rangées décalées, avec leurs joints. */
function pierre(x: number, y: number, clair: string, sombre: string, joint: string): string {
  const rang = Math.floor(y / 10);
  const xx = x + (rang % 2) * 9;
  if (y % 10 === 0 || xx % 18 === 0) return joint;
  return bayer(x, y) < 0.25 + 0.3 * melange(Math.floor(xx / 18), rang, 7) ? sombre : clair;
}

const NEIGE = '#eeeeff';
const NEIGE_OMBRE = '#99aadd';

/** Un dessin de remplacement pour chaque image propre à la ville. */
export function remplacement(nom: (typeof IMAGES_DE_LA_VILLE)[number] | (typeof DESSINS)[number], palette: readonly string[]): ImageIndexee {
  switch (nom) {
    case 'mur-ruelle':
      return dessiner(96, 128, palette, (x, y) => {
        if (y < 6) return bayer(x, y) < 0.3 ? NEIGE_OMBRE : NEIGE;
        if (y > 121) return y > 124 || bayer(x, y) < 0.5 ? NEIGE : NEIGE_OMBRE;
        return pierre(x, y, '#5a4a7a', '#3a2c55', '#1c1430');
      });
    case 'porte-cour':
      return dessiner(96, 128, palette, (x, y) => {
        if (y < 6) return NEIGE;
        const dansLaPorte = x >= 26 && x < 70 && y >= 40 && (y >= 62 || (x - 48) ** 2 + ((y - 62) * 1.0) ** 2 < 22 * 22);
        if (dansLaPorte) {
          if (x === 47 || x === 48) return '#2a1408';
          if ((y === 70 || y === 100) && x > 28 && x < 68) return '#222233';
          if (x >= 52 && x < 56 && y >= 82 && y < 90) return '#111122';
          return (x - 26) % 7 === 0 ? '#3a1c0c' : bayer(x, y) < 0.2 ? '#5a2c14' : '#7a3c1c';
        }
        if (y > 121) return NEIGE;
        return pierre(x, y, '#6a6a80', '#4a4a60', '#24243a');
      });
    case 'porte-condamnee':
    case 'grande-maison':
      return dessiner(96, 170, palette, (x, y) => {
        // Un toit pointu, une haute façade sombre à colombages, des volets clos, la porte barrée de planches.
        const toit = 52 - Math.abs(x - 48);
        if (y < 48 - toit) return null;
        if (y < 52) return y < 54 - toit + 3 ? NEIGE : '#4a2030';
        if (x % 24 < 2 || y % 30 < 2) return '#2a1410';
        const fenetre = (x % 24) - 7;
        const etage = (y - 52) % 30;
        if (y < 128 && fenetre >= 0 && fenetre < 10 && etage >= 8 && etage < 22) return fenetre === 4 || fenetre === 5 ? '#1a0c08' : '#5a3418';
        if (x >= 34 && x < 62 && y >= 130) {
          const planche1 = Math.abs(x - 34 - (y - 130) * 0.7) < 2.5;
          const planche2 = Math.abs(62 - x - (y - 130) * 0.7) < 2.5;
          if (planche1 || planche2) return '#a07040';
          return '#1a0c08';
        }
        return bayer(x, y) < 0.3 ? '#3a2c55' : '#4a3c6a';
      });
    case 'garde-corps':
      return dessiner(96, 40, palette, (x, y) => {
        if (y < 3) return NEIGE;
        if (y < 6) return '#111122';
        if (y >= 26) return y < 29 ? NEIGE : pierre(x, y, '#5a5a70', '#3a3a50', '#1c1c30');
        return x % 12 < 2 ? '#111122' : null;
      });
    case 'sol':
      return dessiner(64, 64, palette, (x, y) => {
        const v = melange(Math.floor(x / 16), Math.floor(y / 12), 3);
        const bord = x % 16 === 0 || y % 12 === 0;
        if (v < 0.35 && !bord) return bayer(x, y) < 0.4 ? '#4a4060' : '#5a5070';
        return bayer(x, y) < 0.15 ? NEIGE_OMBRE : NEIGE;
      });
    case 'nid':
    case 'nid-vide':
      // Un nid de brindilles posé au-dessus d'une porte ; tant qu'il garde la pièce, un éclat doré au milieu.
      return dessiner(40, 20, palette, (x, y) => {
        const dx = (x - 19.5) / 20;
        const dy = (y - 6) / 14;
        if (y < 6 || dx * dx + dy * dy > 1) return null;
        if (nom === 'nid' && y >= 6 && y < 10 && Math.abs(x - 20) < 3) return y === 6 || x === 18 ? '#ffee99' : '#ffcc44';
        if (y < 8) return '#1a1008';
        const brin = (x * 3 + y * 5) % 7 < 2 || (x * 5 - y * 3 + 70) % 9 < 2;
        if (y < 9 && bayer(x, y) < 0.5) return NEIGE;
        return brin ? '#a07040' : bayer(x, y) < 0.5 ? '#5a3418' : '#3a2010';
      });
    case 'tas-de-neige':
      return dessiner(32, 14, palette, (x, y) => {
        const dx = (x - 15.5) / 16;
        const haut = 14 * (1 - dx * dx) - 1;
        if (14 - y > haut) return null;
        return bayer(x, y) < (y / 14) * 0.6 ? NEIGE_OMBRE : NEIGE;
      });
  }
}

// ---------- Des façades sans fente ----------

/** Les images posées sur des cases opaques : rien ne doit se voir à travers leur mur. */
const PLEINES: ReadonlySet<NomDImage> = new Set<NomDImage>([...MAISONS, 'fonderie', 'porte-condamnee', 'mur-ruelle', 'porte-cour', 'grande-maison']);

/** La première ligne du mur : la première, depuis le haut, opaque sur 90 % de sa largeur au moins. Au-dessus : le toit, découpé sur le ciel. */
export function hautDuMur(image: ImageIndexee): number {
  const { largeur, hauteur, registres } = image;
  for (let y = 0; y < hauteur; y++) {
    let n = 0;
    for (let x = 0; x < largeur; x++) if (registres[y * largeur + x] !== TRANSPARENT) n++;
    if (n >= 0.9 * largeur) return y;
  }
  return hauteur;
}

/** Les colonnes du mur d'une façade : la première, et leur nombre (les colonnes pleines dans le bas de l'image). */
export function colonnesDuMur(image: ImageIndexee): [number, number] {
  const { largeur, hauteur, registres } = image;
  const bas = Math.floor(hauteur * 0.6);
  const pleine = (x: number) => {
    let n = 0;
    for (let y = bas; y < hauteur; y++) if (registres[y * largeur + x] !== TRANSPARENT) n++;
    return n >= 0.95 * (hauteur - bas);
  };
  let gauche = 0;
  while (gauche < largeur - 1 && !pleine(gauche)) gauche++;
  let droite = largeur - 1;
  while (droite > gauche && !pleine(droite)) droite--;
  if (droite - gauche < largeur / 2) [gauche, droite] = [0, largeur - 1];
  return [gauche, droite - gauche + 1];
}

/**
 * Une façade bouchée : deux maisons voisines se touchent, sans fente où l'on verrait le décor derrière elles.
 * Les maisons de la marche ne sont pleines qu'au bord du toit ; leurs murs sont plus étroits.
 * On recadre donc l'image sur la largeur du mur (les colonnes pleines dans le bas de l'image),
 * puis chaque pixel vide sous le haut du mur prend la couleur du pixel plein le plus proche sur sa ligne.
 * Le toit, au-dessus, garde sa découpe sur le ciel.
 */
export function boucher(image: ImageIndexee): ImageIndexee {
  const { largeur, hauteur, registres } = image;
  const [gauche, l] = colonnesDuMur(image);
  const droite = gauche + l - 1;
  const sortie = new Uint8Array(l * hauteur);
  for (let y = 0; y < hauteur; y++) sortie.set(registres.subarray(y * largeur + gauche, y * largeur + droite + 1), y * l);
  const recadree: ImageIndexee = { largeur: l, hauteur, registres: sortie, palette: image.palette };
  for (let y = hautDuMur(recadree); y < hauteur; y++) {
    const ligne = sortie.subarray(y * l, (y + 1) * l);
    if (ligne.every((r) => r === TRANSPARENT)) {
      if (y > 0) ligne.set(sortie.subarray((y - 1) * l, y * l));
      continue;
    }
    const avant = Uint8Array.from(ligne);
    for (let x = 0; x < l; x++) {
      if (avant[x] !== TRANSPARENT) continue;
      for (let d = 1; d < l; d++) {
        if (x - d >= 0 && avant[x - d] !== TRANSPARENT) {
          ligne[x] = avant[x - d];
          break;
        }
        if (x + d < l && avant[x + d] !== TRANSPARENT) {
          ligne[x] = avant[x + d];
          break;
        }
      }
    }
  }
  return recadree;
}

// ---------- Les faces de toute la carte, au chargement ----------

/** Une image de face prête à projeter : ses registres, et sa hauteur en cases (sa largeur fait une case). */
export interface Texture {
  readonly image: ImageIndexee;
  readonly hauteurEnCases: number;
  /** Les normales de son relief dessiné (assets/ville/relief/), s'il y en a un ; sinon la lumière les tire de la clarté. */
  readonly normales?: Normales;
  /** La carte de relief elle-même, recadrée comme l'image : le sol en tire ses normales avec son propre relief, plus doux. */
  readonly relief?: CarteDeRelief;
}

export class Facades {
  private readonly textures = new Map<NomDImage, Texture>();
  private readonly faces = new Map<string, Texture>();
  /** Les images remplacées par un dessin (faute d'image). */
  readonly remplacees: NomDImage[] = [];
  /** Les cartes de relief laissées de côté : pas à la taille de leur image, ou l'image manque. */
  readonly reliefsIgnores: NomDImage[] = [];

  /**
   * `images` : les images lues (maisons de la marche, images de la ville), toutes sur `palette`.
   * Celles de la ville qui manquent sont dessinées par code. Les façades des cases opaques sont bouchées (`boucher`).
   * `reliefs` : les cartes de relief dessinées (assets/marche/relief/ et assets/ville/relief/), recadrées comme leur image ; une carte qui n'a pas
   * la taille de son image est laissée de côté (`reliefsIgnores`), la lumière tire alors le relief de la clarté.
   * `toutDeSuite` : faux pour `parMorceaux` seulement, qui fait le travail lui-même.
   */
  constructor(
    images: Partial<Record<NomDImage, ImageIndexee>>,
    readonly palette: readonly string[],
    reliefs: Partial<Record<NomDImage, CarteDeRelief>> = {},
    toutDeSuite = true,
  ) {
    if (toutDeSuite) dUnTrait(this.poserTout(images, reliefs));
  }

  /** Les façades, faites par morceaux (une image à la fois) : la ville se prépare pendant la notice (src/core/preparation.ts). */
  static *parMorceaux(images: Partial<Record<NomDImage, ImageIndexee>>, palette: readonly string[], reliefs: Partial<Record<NomDImage, CarteDeRelief>> = {}): Travail<Facades> {
    const facades = new Facades(images, palette, reliefs, false);
    yield* facades.poserTout(images, reliefs);
    return facades;
  }

  private *poserTout(images: Partial<Record<NomDImage, ImageIndexee>>, reliefs: Partial<Record<NomDImage, CarteDeRelief>>): Travail<void> {
    const poser = (nom: NomDImage, lue: ImageIndexee, dessinee: boolean) => {
      let image = lue;
      let carte = reliefs[nom];
      if (carte && (dessinee || carte.largeur !== image.largeur || carte.hauteur !== image.hauteur)) {
        this.reliefsIgnores.push(nom);
        carte = undefined;
      }
      if (PLEINES.has(nom)) {
        if (carte) carte = colonnesDuRelief(carte, ...colonnesDuMur(image));
        image = boucher(image);
      }
      this.textures.set(nom, { image, hauteurEnCases: image.hauteur / image.largeur, normales: carte ? normalesDuRelief(carte) : undefined, relief: carte });
    };
    for (const nom of IMAGES_DE_LA_MARCHE) {
      const lue = images[nom];
      if (!lue) throw new Error(`Image de la marche absente : ${nom}.`);
      yield;
      poser(nom, lue, false);
    }
    for (const nom of [...IMAGES_DE_LA_VILLE, ...DESSINS]) {
      const lue = images[nom];
      if (!lue) this.remplacees.push(nom);
      yield;
      poser(nom, lue ?? remplacement(nom, this.palette), !lue);
    }
    for (let y = 0; y < HAUTEUR; y++) {
      for (let x = 0; x < LARGEUR; x++) {
        const type = caseEn(x, y);
        for (const cote of DIRECTIONS) {
          const p = PAS_DE[cote];
          if (faceEntre(type, caseEn(x + p.dx, y + p.dy))) this.faces.set(`${x},${y},${cote}`, this.texture(imageDeLaFace(x, y, cote)));
        }
      }
    }
  }

  /** Toutes les images de la ville, chacune avec son relief. */
  toutes(): Iterable<Texture> {
    return this.textures.values();
  }

  texture(nom: NomDImage): Texture {
    return this.textures.get(nom)!;
  }

  /** L'image de la face `cote` de la case (x, y), mise en mémoire au chargement. Hors de la carte : une maison. */
  face(x: number, y: number, cote: Direction): Texture {
    return this.faces.get(`${x},${y},${cote}`) ?? this.texture(imageDeLaFace(x, y, cote));
  }
}
