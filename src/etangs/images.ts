/**
 * Les images des étangs gelés (docs/etangs.md, « Les images ») :
 * - l'enfant en patins : huit directions, quatre poses de pirouette et le « pouf » dans la congère (T3) ;
 * - les bords : sapins, bouleau, congères, buisson, rocher (Y2) ;
 * - le décor en losange : sapins, bouleau, rocher, souche, bonhomme de neige, luge, poteau-lanterne, congère, bûches,
 *   buisson (Z2), qui prend la place des bords quand il est là ;
 * - Peter sur la rive tenant sa lanterne, en quatre directions (Y2) ;
 * - en losange (Z3) : Peter dans les quatre diagonales, debout et marchant ; l'enfant qui saute de joie (de face, de dos)
 *   et qui file, accroupi (vers le bas à droite, vers le bas à gauche).
 *
 * Sans Phaser : l'écran (ou un test Node) lit les PNG et les passe en mots de 32 bits RGBA.
 * Chaque groupe est facultatif : une image manquante laisse le dessin fait par code prendre le relais.
 */

import type { NomDeDecor } from './carte';

/** Une image brute en couleurs : des mots de 32 bits RGBA (petit-boutiste). */
export interface ImageEnCouleurs {
  l: number;
  h: number;
  px: Uint32Array;
}

/** Un lutin prêt à poser : 0 pour le vide, couleur opaque (alpha 255) sinon. */
export interface LutinEnImage {
  l: number;
  h: number;
  px: Uint32Array;
}

/** Les huit directions dans l'ordre trigonométrique à l'écran (0 = est, π/4 = sud-est, π/2 = sud…). */
export const NOMS_ENFANT_DIRECTIONS = [
  'enfant-e',
  'enfant-se',
  'enfant-s',
  'enfant-so',
  'enfant-o',
  'enfant-no',
  'enfant-n',
  'enfant-ne',
] as const;

export const NOMS_ENFANT_PIROUETTE = [
  'enfant-pirouette-1',
  'enfant-pirouette-2',
  'enfant-pirouette-3',
  'enfant-pirouette-4',
] as const;

export const NOMS_ENFANT = [...NOMS_ENFANT_DIRECTIONS, ...NOMS_ENFANT_PIROUETTE, 'enfant-pouf'] as const;

export const NOMS_BORDS = [
  'sapin-petit',
  'sapin-grand',
  'bouleau',
  'sapins-duo',
  'congere-ronde',
  'congere-longue',
  'buisson',
  'rocher',
] as const;
export type NomDeBord = (typeof NOMS_BORDS)[number];

export const NOMS_PETER = ['peter-s', 'peter-n', 'peter-e', 'peter-o'] as const;

/**
 * Le décor en losange (docs/prompts-gemini.md, partie Z, Z2) : l'image de chaque objet du décor.
 * Les deux sapins serrés se composent des deux sapins ; la longue congère reprend la congère.
 * Les roseaux de la planche ne sont pas posés : à cette taille, ils se lisaient comme un petit feu.
 */
export const NOMS_DECOR_ISO = {
  'sapin-petit': 'iso-sapin-petit',
  'sapin-grand': 'iso-sapin-grand',
  bouleau: 'iso-bouleau',
  'congere-ronde': 'iso-congere',
  'congere-longue': 'iso-congere',
  buisson: 'iso-buisson',
  rocher: 'iso-rocher',
  souche: 'iso-souche',
  bonhomme: 'iso-bonhomme',
  luge: 'iso-luge',
  lanterne: 'iso-lanterne',
  buches: 'iso-buches',
} as const satisfies Partial<Record<NomDeDecor, string>>;

/**
 * Les matières des cases en isométrique, en carrés de 32 × 32 (docs/prompts-gemini.md, partie Z, Z1) :
 * quatre dessus et quatre tranches. Le jeu les pose sur ses cases en losange ; chacune est facultative.
 */
export const NOMS_MATIERES = {
  glace: 'iso-glace',
  neige: 'iso-neige',
  bois: 'iso-bois',
  pierre: 'iso-pierre',
  trancheBerge: 'iso-tranche-berge',
  trancheGlace: 'iso-tranche-glace',
  trancheBois: 'iso-tranche-bois',
  tranchePierre: 'iso-tranche-pierre',
} as const;
export type NomDeMatiere = keyof typeof NOMS_MATIERES;

/** Les quatre diagonales de l'écran : vers le bas à droite, le bas à gauche, le haut à droite, le haut à gauche. */
export const DIAGONALES = ['se', 'so', 'ne', 'no'] as const;
export type Diagonale = (typeof DIAGONALES)[number];

/** Peter en losange (Z3) : debout, puis une jambe en avant, dans chaque diagonale. */
export const NOMS_PETER_ISO = DIAGONALES.flatMap((d) => [`iso-peter-${d}`, `iso-peter-${d}-pas`] as const);

/** L'enfant en losange (Z3) : le saut de joie et la glisse rapide. */
export const NOMS_ENFANT_ISO = {
  sautFace: 'iso-enfant-saut-face',
  sautDos: 'iso-enfant-saut-dos',
  fileSe: 'iso-enfant-file-se',
  fileSo: 'iso-enfant-file-so',
} as const;

export const NOMS_IMAGES_ETANGS = [
  ...NOMS_ENFANT,
  ...NOMS_BORDS,
  ...NOMS_PETER,
  ...Object.values(NOMS_MATIERES),
  ...new Set(Object.values(NOMS_DECOR_ISO)),
  ...NOMS_PETER_ISO,
  ...Object.values(NOMS_ENFANT_ISO),
] as const;

export interface EnfantEnImages {
  /** Huit directions : est, sud-est, sud, sud-ouest, ouest, nord-ouest, nord, nord-est. */
  directions: LutinEnImage[];
  /** Quatre poses de pirouette. */
  pirouette: LutinEnImage[];
  /** Assis hilare dans un tas de neige. */
  pouf: LutinEnImage;
}

export interface PeterEnImages {
  s: LutinEnImage;
  n: LutinEnImage;
  e: LutinEnImage;
  o: LutinEnImage;
}

/** L'image de chaque objet du décor : celle du décor en losange (Z2), sinon celle des bords (Y2). */
/** Peter en losange : pour chaque diagonale, debout et en marche. */
export type PeterEnDiagonales = Record<Diagonale, { debout: LutinEnImage; pas: LutinEnImage }>;

/** L'enfant en losange : le saut de joie (de face, de dos) et la glisse rapide (vers le bas à droite, à gauche). */
export type EnfantEnLosange = Record<keyof typeof NOMS_ENFANT_ISO, LutinEnImage>;

export type BordsEnImages = Partial<Record<NomDeDecor, LutinEnImage>>;

export type MatieresEnImages = Partial<Record<NomDeMatiere, LutinEnImage>>;

export interface ImagesDesEtangs {
  enfant?: EnfantEnImages;
  peter?: PeterEnImages;
  bords?: BordsEnImages;
  matieres?: MatieresEnImages;
  /** Peter en losange (Z3), à la place des quatre directions de Y2 quand les huit images sont là. */
  peterEnDiagonales?: PeterEnDiagonales;
  /** Les poses de l'enfant en losange (Z3), en plus des siennes, quand les quatre sont là. */
  enfantEnLosange?: EnfantEnLosange;
}

/** Prépare un lutin : les pixels opaques (alpha >= 128) gardent leur couleur avec alpha 255, les autres valent 0. */
export function lutinEnImage(img: ImageEnCouleurs): LutinEnImage {
  const n = img.l * img.h;
  const px = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const c = img.px[i];
    if (c >>> 24 < 128) continue;
    px[i] = (c | 0xff000000) >>> 0;
  }
  return { l: img.l, h: img.h, px };
}

/** Construit les groupes d'images prêts pour le rendu ; tout groupe incomplet est ignoré sans erreur. */
export function imagesDesEtangs(sources: Partial<Record<string, ImageEnCouleurs>>): ImagesDesEtangs {
  const out: ImagesDesEtangs = {};

  if (NOMS_ENFANT.every((nom) => sources[nom])) {
    out.enfant = {
      directions: NOMS_ENFANT_DIRECTIONS.map((nom) => lutinEnImage(sources[nom]!)),
      pirouette: NOMS_ENFANT_PIROUETTE.map((nom) => lutinEnImage(sources[nom]!)),
      pouf: lutinEnImage(sources['enfant-pouf']!),
    };
  }

  if (NOMS_PETER.every((nom) => sources[nom])) {
    out.peter = {
      s: lutinEnImage(sources['peter-s']!),
      n: lutinEnImage(sources['peter-n']!),
      e: lutinEnImage(sources['peter-e']!),
      o: lutinEnImage(sources['peter-o']!),
    };
  }

  if (NOMS_PETER_ISO.every((nom) => sources[nom])) {
    const diag = (d: Diagonale) => ({ debout: lutinEnImage(sources[`iso-peter-${d}`]!), pas: lutinEnImage(sources[`iso-peter-${d}-pas`]!) });
    out.peterEnDiagonales = { se: diag('se'), so: diag('so'), ne: diag('ne'), no: diag('no') };
  }

  if (Object.values(NOMS_ENFANT_ISO).every((nom) => sources[nom])) {
    out.enfantEnLosange = {
      sautFace: lutinEnImage(sources[NOMS_ENFANT_ISO.sautFace]!),
      sautDos: lutinEnImage(sources[NOMS_ENFANT_ISO.sautDos]!),
      fileSe: lutinEnImage(sources[NOMS_ENFANT_ISO.fileSe]!),
      fileSo: lutinEnImage(sources[NOMS_ENFANT_ISO.fileSo]!),
    };
  }

  const bords: BordsEnImages = {};
  let aDesBords = false;
  for (const nom of NOMS_BORDS) {
    const img = sources[nom];
    if (img) {
      bords[nom] = lutinEnImage(img);
      aDesBords = true;
    }
  }
  // Le décor en losange passe devant les bords d'avant.
  for (const nom of Object.keys(NOMS_DECOR_ISO) as (keyof typeof NOMS_DECOR_ISO)[]) {
    const img = sources[NOMS_DECOR_ISO[nom]];
    if (img) {
      bords[nom] = lutinEnImage(img);
      aDesBords = true;
    }
  }
  const petit = sources[NOMS_DECOR_ISO['sapin-petit']];
  const grand = sources[NOMS_DECOR_ISO['sapin-grand']];
  if (petit && grand) bords['sapins-duo'] = sapinsSerres(lutinEnImage(petit), lutinEnImage(grand));
  if (aDesBords) out.bords = bords;

  const matieres: MatieresEnImages = {};
  let aDesMatieres = false;
  for (const cle of Object.keys(NOMS_MATIERES) as NomDeMatiere[]) {
    const img = sources[NOMS_MATIERES[cle]];
    if (img) {
      matieres[cle] = lutinEnImage(img);
      aDesMatieres = true;
    }
  }
  if (aDesMatieres) out.matieres = matieres;

  return out;
}

/** Deux sapins serrés sur une case : le petit, derrière à gauche, un peu plus haut ; le grand devant, à droite. */
export function sapinsSerres(petit: LutinEnImage, grand: LutinEnImage): LutinEnImage {
  const recul = 3;
  const dx = Math.max(0, petit.l - 8);
  const l = Math.max(petit.l, dx + grand.l);
  const h = Math.max(petit.h + recul, grand.h);
  const px = new Uint32Array(l * h);
  const poser = (img: LutinEnImage, ox: number, bas: number): void => {
    for (let y = 0; y < img.h; y++)
      for (let x = 0; x < img.l; x++) {
        const k = img.px[y * img.l + x];
        if (k) px[(bas - img.h + y) * l + ox + x] = k;
      }
  };
  poser(petit, 0, h - recul);
  poser(grand, dx, h);
  return { l, h, px };
}
