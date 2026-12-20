/**
 * Les images des étangs gelés (docs/etangs.md, « Les images ») :
 * - l'enfant en patins : huit directions, quatre poses de pirouette et le « pouf » dans la congère (T3) ;
 * - les bords : sapins, bouleau, congères, buisson, rocher (Y2) ;
 * - Peter sur la rive tenant sa lanterne, en quatre directions (Y2).
 *
 * Sans Phaser : l'écran (ou un test Node) lit les PNG et les passe en mots de 32 bits RGBA.
 * Chaque groupe est facultatif : une image manquante laisse le dessin fait par code prendre le relais.
 */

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

export const NOMS_IMAGES_ETANGS = [...NOMS_ENFANT, ...NOMS_BORDS, ...NOMS_PETER, ...Object.values(NOMS_MATIERES)] as const;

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

export type BordsEnImages = Partial<Record<NomDeBord, LutinEnImage>>;

export type MatieresEnImages = Partial<Record<NomDeMatiere, LutinEnImage>>;

export interface ImagesDesEtangs {
  enfant?: EnfantEnImages;
  peter?: PeterEnImages;
  bords?: BordsEnImages;
  matieres?: MatieresEnImages;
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

  const bords: BordsEnImages = {};
  let aDesBords = false;
  for (const nom of NOMS_BORDS) {
    const img = sources[nom];
    if (img) {
      bords[nom] = lutinEnImage(img);
      aDesBords = true;
    }
  }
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
