/**
 * L'image de la plaine, dessinée par code (docs/plaine.md, étape 2). Sans Phaser.
 *
 * Du fond vers l'avant : le ciel (une couleur par ligne, comme le copper) et ses étoiles, la lune ; les montagnes ;
 * les collines et les ruines ; les sapins lointains, la forêt, le chalet ; le sol où l'on marche, en perspective ;
 * les ombres portées ; le bonhomme de neige, le dinosaure et sa bulle, les ombres, Peter, les boules ;
 * le premier plan, qui passe devant tout ; les boules qui restent, en haut à gauche.
 *
 * L'écran suit le dinosaure : il reste au milieu. Chaque plan défile à sa vitesse.
 * L'heure (le ciel du moment) mêle les teintes de nuit et d'aube de chaque famille, une fois par image.
 *
 * La mémoire : tout est fait au départ (les dessins, les lignes du ciel, les tableaux de teintes).
 * Une image ne crée aucun objet : pas de petits gels.
 */

import { BULLE, type BonhommeEnImages, type DecorEnImages, type PeterEnImages, type PoseEnImage, type PosesEnImages, teinter } from './images';
import { H, W } from '../config';
import { melange, pasDuHasard } from '../core/hasard';
import { type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { RAMPE_DE_NEIGE } from '../gfx/neige';
import { bayer } from '../gfx/palette';
import { iconeDessinee } from '../ville/objets';
import palette from '../../assets/marche/marche.palette.json';
import {
  type Bande,
  DINO_TOILE,
  LANIERES,
  CRANS,
  type Nuages,
  PUITS_TOILE,
  FAMILLES,
  LIGNES,
  PARALLAXE,
  PETER_TOILE,
  type PoseDuDinoDessinee,
  type PosesDesOmbres,
  RAYON_DE_LA_BULLE,
  Teintes,
  type Toile,
  bonhomme,
  chalet,
  collines,
  DOSE,
  entre,
  entreDose,
  foret,
  hauteurDesCollines,
  montagnes,
  mot,
  nuages,
  posesDesOmbres,
  posesDePeter,
  posesDuDino,
  premierPlan,
  puits,
  ruines,
  sapinsLointains,
  sol,
  tasDeNeige,
} from './dessins';
import { BOULE, DEFAIRE, DINO, type EtatDeLaPlaine, type Ombre, SOMMEIL, periodeDuSouffle } from './etat';
import { AUBE, type Ciel, DEROULE_DE_L_AUBE, MOMENTS } from './veilles';

/** Le milieu de l'écran : le dinosaure y reste. */
export const CENTRE = W / 2;

/** Le passage d'un ciel au suivant, au début de chaque moment : huit secondes. */
export const TRANSITION = 400;

/** Le fondu vers le noir à la toute fin de l'aube : deux secondes. */
export const FONDU_FIN = 100;

/** Les deux fenêtres dorées du chalet (image et dessin par code). */
const FENETRES_CHALET_IMAGE: readonly (readonly [number, number])[] = [
  [33, 43],
  [90, 46],
];
const FENETRES_CHALET_DESSIN: readonly (readonly [number, number])[] = [
  [23, 38],
  [49, 38],
];

/** Le museau du dinosaure couché (d'où montent les petits « z » du ronflement). */
const MUSEAU_COUCHE_IMAGE = { x: 85, y: 37 } as const;
const MUSEAU_COUCHE_DESSIN = { x: 84, y: 58 } as const;

/** Les petits « z » en pixels (3 × 4 et 4 × 5) qui s'élèvent doucement quand le dinosaure dort. */
const PETIT_Z = ['###', '..#', '.#.', '###'] as const;
const GRAND_Z = ['####', '..#.', '.#..', '#...', '####'] as const;

/** La neige s'arrête doucement au début du premier calme : cinq secondes. */
export const TRANSITION_NEIGE = 250;

/** Les quatre teintes de la neige (les mêmes que src/gfx/neige.ts). */
const COULEURS_NEIGE = new Int32Array(RAMPE_DE_NEIGE.map(mot));

/** Les gros cristaux du premier plan (même dessin que src/gfx/neige.ts). */
const CRISTAUX_NEIGE = [
  ['..1..', '.121.', '12321', '.121.', '..1..'],
  ['1...1', '.121.', '.232.', '.121.', '1...1'],
  ['.2.', '232', '.2.'],
] as const;

/** Table de sinus entière (1024 pas, valeur de −1024 à 1024) : la neige et le vent sans aucune allocation. */
const SIN_TABLE = new Int16Array(1024);
for (let i = 0; i < 1024; i++) SIN_TABLE[i] = Math.round(Math.sin((i / 1024) * Math.PI * 2) * 1024);

/** Nombre de flocons par plan (proportionnel à W / 320), et parallaxe en 1024es de la caméra. */
const NEIGE_PLANS = [
  { nombre: Math.round((80 * W) / 320), vyMin: 58, vyMax: 84, amp: 5, derive: 22, parallaxe: 154 },
  { nombre: Math.round((42 * W) / 320), vyMin: 112, vyMax: 164, amp: 9, derive: 38, parallaxe: 460 },
  { nombre: Math.round((10 * W) / 320), vyMin: 194, vyMax: 256, amp: 14, derive: 56, parallaxe: 870 },
] as const;

/** Chaque ciel : ses trois teintes (le haut, le milieu, l'horizon), l'heure (0 : la nuit, 1 : l'aube), les étoiles et la lune. */
export const CIELS: Readonly<Record<Ciel, { haut: string; milieu: string; bas: string; jour: number; etoiles: number; lune: number }>> = {
  'nuit-bleu-roi': { haut: '#080a34', milieu: '#1c1c6a', bas: '#6a4a9c', jour: 0, etoiles: 0.6, lune: 0 },
  nuit: { haut: '#04061c', milieu: '#14144c', bas: '#4a3272', jour: 0, etoiles: 1, lune: 0 },
  lune: { haut: '#060a28', milieu: '#1a1e5c', bas: '#5a4084', jour: 0.08, etoiles: 0.9, lune: 1 },
  'nuit-claire': { haut: '#0a1240', milieu: '#242e78', bas: '#7a5c9e', jour: 0.15, etoiles: 0.8, lune: 1 },
  'nuit-pale': { haut: '#0c1440', milieu: '#303a82', bas: '#a070a8', jour: 0.3, etoiles: 0.5, lune: 0.8 },
  'violet-rose': { haut: '#1a1448', milieu: '#5a3c88', bas: '#d07a9a', jour: 0.65, etoiles: 0.2, lune: 0.4 },
  'rose-orange': { haut: '#3a4a98', milieu: '#d88aa0', bas: '#ffc078', jour: 1, etoiles: 0, lune: 0 },
};

/** La ligne du milieu du ciel (sa teinte du milieu). */
const MILIEU_DU_CIEL = 100;

/** Où est le dinosaure au début du moment `rang` (il se lève d'abord, puis avance à sa vitesse). */
export function xDuDinoAuDebut(rang: number): number {
  let pas = 0;
  for (let r = 0; r < rang && r < MOMENTS.length; r++) pas += MOMENTS[r].duree;
  return Math.max(0, pas - DINO.leve) * DINO.vitesse;
}

const rangDe = (nom: string) => MOMENTS.findIndex((m) => m.nom === nom);

/**
 * Ce qu'on voit au loin, posé dans son plan pour arriver au bon moment (docs/plaine.md, le tableau des moments) :
 * les ruines entrent par la droite au premier calme ; la forêt, au second ; le chalet est là à l'aube, à droite du dinosaure couché.
 * En pixels de leur plan : à l'écran, x = place − (caméra × vitesse du plan).
 */
export const LOINTAIN = {
  ruines: Math.round(W - 70 + xDuDinoAuDebut(rangDe('calme-1')) * PARALLAXE.collines),
  foret: Math.round(W - 130 + xDuDinoAuDebut(rangDe('calme-2')) * PARALLAXE.sapins),
  chalet: Math.round(CENTRE + 40 + (xDuDinoAuDebut(rangDe('aube')) + DEROULE_DE_L_AUBE.baille * DINO.vitesse) * PARALLAXE.sapins),
} as const;

/** La vitesse du sol à la ligne `y` : celle de sa lanière d'herbe. 1 sous les pieds du dinosaure, plus vite vers le bas. */
export function parallaxeDuSol(y: number): number {
  for (let i = LANIERES.length - 1; i > 0; i--) if (y >= LANIERES[i].haut) return LANIERES[i].vitesse;
  return LANIERES[0].vitesse;
}

/**
 * Les puits au bord du chemin, là où l'on marche (en pixels du monde) : un peu après le départ, un par moment calme,
 * et le dernier près du chalet, à gauche du dinosaure couché.
 */
export const PUITS: readonly number[] = [
  330,
  Math.round(xDuDinoAuDebut(rangDe('calme-1')) + 230),
  Math.round(xDuDinoAuDebut(rangDe('calme-2')) + 250),
  Math.round(xDuDinoAuDebut(rangDe('aube')) + DEROULE_DE_L_AUBE.baille * DINO.vitesse - 104),
];

/** Les vieux arbres à balançoire, au bord du chemin eux aussi, entre deux puits (avec les images seulement). */
export const ARBRES: readonly number[] = [PUITS[0] + 420, PUITS[1] + 560, PUITS[2] + 330];

/**
 * Où se posent les images du décor (docs/prompts-gemini.md, partie U).
 * `herbe` : la première ligne de chaque lanière ; elles se recouvrent, la frange de l'une sur le bas de l'autre.
 * `avant` : le premier plan, qui se répète tous les `l` pixels de son plan ; ses touffes et ses crayons, leurs pieds sous l'écran.
 */
export const IMAGES = {
  herbe: [190, 194, 198, 209, 221, 237],
  montagnes: LIGNES.montagnes,
  collines: 190,
  sapins: 196,
  ruines: 176,
  nuages: [-10, 34, 52],
  lune: 68,
  avant: { l: 1024, pied: 260, herbes: [40, 300, 560, 742, 968], crayons: [440, 880] },
} as const;

/** Les pieds des puits : un peu derrière le dinosaure. */
const PIED_DES_PUITS = 202;

/** La lune : un grand disque, son milieu à l'écran quand elle est levée. */
const LUNE = { cote: 41, x: Math.round(W * 0.74), y: 40, halo: 46 } as const;

/**
 * Une bande du décor qui se répète, posée à sa vitesse. `decalage` : la caméra (la place du dinosaure) fois la vitesse du plan,
 * en pixels entiers (decalage(camera, vitesse)).
 */
export function poserUneBande(pixels: Uint32Array, b: Bande, o: number, teintes: Int32Array): void {
  const t = b.toile;
  const px = t.px;
  const l = t.l;
  const depart = ((o % l) + l) % l;
  const premier = Math.min(W, l - depart);
  for (let y = 0; y < t.h; y++) {
    const yy = b.haut + y;
    if (yy < 0 || yy >= H) continue;
    const ligne = y * l;
    const base = yy * W;
    for (let x = 0; x < premier; x++) {
      const k = px[ligne + depart + x];
      if (k !== 0) pixels[base + x] = teintes[k];
    }
    let u = 0;
    for (let x = premier; x < W; x++) {
      const k = px[ligne + u];
      if (k !== 0) pixels[base + x] = teintes[k];
      if (++u === l) u = 0;
    }
  }
}

/**
 * La caméra en crans (CRANS par pixel du sol) : un entier, l'horloge commune de tous les plans.
 * Chaque plan tire son décalage de ce seul compte : quand plusieurs plans bougent, ils bougent à la même image.
 */
export function cameraFine(camera: number): number {
  return Math.round(camera * CRANS);
}

/**
 * Le décalage d'un plan (en pixels entiers) pour la caméra en crans `c` et la vitesse `vitesse`.
 * Pour une vitesse CRANS / n, c'est c / n arrondi en dessous : un pixel tous les n crans, exactement.
 */
export function decalage(c: number, vitesse: number): number {
  return Math.floor((c * vitesse) / CRANS + 1e-7);
}

/** Le sol : ses lanières d'herbe, du lointain jusqu'à nous, chacune à sa vitesse. `c` : la caméra en crans (cameraFine). */
export function poserLeSol(pixels: Uint32Array, lanieres: readonly Bande[], c: number, teintes: Int32Array): void {
  for (let i = 0; i < lanieres.length; i++) poserUneBande(pixels, lanieres[i], decalage(c, lanieres[i].parallaxe), teintes);
}

/** Les teintes qui ne changent pas avec l'heure : l'enfant dans la bulle, la neige qui vole. */
const FIXES = {
  peau: mot('#f2c6a0'),
  cheveux: mot('#b08850'),
  oreiller: mot('#eeeeff'),
  couverture: mot('#d23c3c'),
  couvertureOmbre: mot('#9a2a3a'),
  bouche: mot('#5a1a2a'),
  /** La bulle : rouge quand il va se réveiller, bleue quand il dort bien. */
  bulleRouge: mot('#e8506a'),
  bulleBleue: mot('#62b0ff'),
  verre: mot('#0e1638'),
  reflet: mot('#eeeeff'),
  flocon: mot('#eeeeff'),
  lune: mot('#f2f0e4'),
  luneOmbre: mot('#c4c6dc'),
  luneBord: mot('#dcdcea'),
  halo: mot('#a8b4ff'),
  lanterne: mot('#ffb040'),
  etoile: mot('#ffffff'),
  creme: mot('#fff4dc'),
  noir: mot('#000000'),
};

/** Un nombre de 0 à 255 tiré d'un entier, sans rien créer (pour la neige qui se défait). */
function hache(n: number): number {
  return (Math.imul(n ^ (n >>> 13), 0x5bd1e995) >>> 24) & 255;
}

/** L'icône d'une boule de neige, réduite de moitié (celle de la ville fait 24 pixels). */
interface Icone {
  l: number;
  h: number;
  px: Int32Array;
}

function iconeReduite(image: ImageIndexee): Icone {
  const l = Math.ceil(image.largeur / 2);
  const h = Math.ceil(image.hauteur / 2);
  const px = new Int32Array(l * h);
  const teintes = image.palette.map(mot);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      // Le pixel du milieu de chaque carré de quatre, ou un voisin s'il est transparent.
      let r = TRANSPARENT;
      for (const [dx, dy] of [
        [1, 1],
        [0, 0],
        [1, 0],
        [0, 1],
      ] as const) {
        const sx = Math.min(image.largeur - 1, x * 2 + dx);
        const sy = Math.min(image.hauteur - 1, y * 2 + dy);
        r = image.registres[sy * image.largeur + sx];
        if (r !== TRANSPARENT) break;
      }
      px[y * l + x] = r === TRANSPARENT ? 0 : teintes[r];
    }
  return { l, h, px };
}

/** Des valeurs calculées à leur première lecture, puis gardées. */
function tard<T extends Record<string, () => unknown>>(faire: T): { readonly [K in keyof T]: ReturnType<T[K]> } {
  const o = {} as { [K in keyof T]: ReturnType<T[K]> };
  for (const cle of Object.keys(faire) as (keyof T)[])
    Object.defineProperty(o, cle, {
      configurable: true,
      get: () => {
        const value = faire[cle]();
        Object.defineProperty(o, cle, { value });
        return value;
      },
    });
  return o;
}

export class RenduDeLaPlaine {
  /** Les dessins faits par code : ils ne se font que si l'image qui les remplace manque (ou avec `?dessins`). */
  private readonly dessins = tard({
    montagnes,
    collines,
    sapins: sapinsLointains,
    avant: premierPlan,
    sol,
    puits,
    ruines,
    foret,
    chalet,
    dino: posesDuDino,
    peter: posesDePeter,
    bonhomme,
    tas: tasDeNeige,
  });
  private nuages: Nuages[] = nuages();
  private readonly ombres: PosesDesOmbres;
  private readonly icone: Icone;

  private readonly teintes = {
    montagnes: new Teintes(FAMILLES.montagnes),
    collines: new Teintes(FAMILLES.collines),
    sapins: new Teintes(FAMILLES.sapins),
    sol: new Teintes(FAMILLES.sol),
    nuages: new Teintes(FAMILLES.nuages),
    puits: new Teintes(FAMILLES.puits),
    avant: new Teintes(FAMILLES.avant),
    dino: new Teintes(FAMILLES.dino),
    peter: new Teintes(FAMILLES.peter),
    ombres: new Teintes(FAMILLES.ombres),
    bonhomme: new Teintes(FAMILLES.bonhomme),
  };

  /** Les lignes de chaque ciel, faites une fois ; et celles de l'image en cours. */
  private readonly cielsFaits: Record<Ciel, Int32Array>;
  private readonly lignesDuCiel = new Int32Array(H);
  /** Les étoiles : leur place, leur éclat, leur scintillement. */
  private readonly etoiles: { x: Int16Array; y: Int16Array; eclat: Float32Array; phase: Float32Array };
  /** La lune : un grand disque (1 : clair, 2 : les mers, 3 : le bord, plus doux). */
  private readonly lune = new Uint8Array(LUNE.cote * LUNE.cote);
  /** Les flocons de la neige qui tombe (trois plans, tableaux fixes : aucune allocation par image). */
  private readonly neige: {
    n: number;
    x0: Int16Array;
    y0: Int16Array;
    vy: Int16Array;
    amp: Int8Array;
    freq: Uint8Array;
    phase: Uint16Array;
    plan: Uint8Array;
    teinte: Uint8Array;
    seuil: Uint16Array;
    sorte: Uint8Array;
  };

  /** Le pied des ruines, posées sur les collines. */
  private readonly piedDesRuines = Math.round(hauteurDesCollines(LOINTAIN.ruines + 48)) + 8;

  /** De combien décaler les collines en images : sous les ruines, leur morceau sans jouet (à 9/10 de leur largeur). */
  private caleDesCollines = 0;

  /** La caméra de la dernière image (la place du dinosaure), et son heure (0 : la nuit, 1 : l'aube). Pour les tests. */
  camera = 0;
  jour = 0;
  /**
   * La caméra en pixels entiers : le décalage de la lanière où l'on marche (vitesse 1). Tout ce qui est posé sur le sol
   * (puits, arbres, Peter, ombres, bonhomme, boules) se place avec elle : x à l'écran = x arrondi − caméra + CENTRE.
   * Arrondie autrement, la caméra ferait glisser ces images d'un pixel sur l'herbe, plusieurs fois par seconde.
   */
  private cameraPixel = 0;
  /** La part du pas entamée, pour placer les ombres et les boules entre deux pas. */
  private fraction = 0;

  constructor(
    private readonly etat: EtatDeLaPlaine,
    icone?: ImageIndexee,
    /** Le dinosaure en images (src/plaine/images.ts) ; sans elles, il est dessiné par code. */
    private readonly dinoEnImages: PosesEnImages | null = null,
    /** Le décor en images, et Peter à la lanterne ; sans eux, les dessins faits par code. */
    private readonly decor: DecorEnImages | null = null,
    private readonly peterEnImages: PeterEnImages | null = null,
    /** Les ombres et le bonhomme de neige en images ; sans eux, les dessins faits par code. */
    ombresEnImages: PosesDesOmbres | null = null,
    private readonly bonhommeEnImages: BonhommeEnImages | null = null,
  ) {
    this.ombres = ombresEnImages ?? posesDesOmbres();
    if (this.decor) {
      const l = this.decor.collines.l;
      this.caleDesCollines = (((Math.round(l * 0.9) - LOINTAIN.ruines) % l) + l) % l;
    }
    // Les nuages en images gardent la dérive et la vitesse de ceux du code.
    if (this.decor) this.nuages = this.decor.nuages.map((toile, i) => ({ toile, haut: IMAGES.nuages[i], parallaxe: this.nuages[i].parallaxe, derive: this.nuages[i].derive }));
    this.icone = iconeReduite(icone ?? iconeDessinee('boule-de-neige', palette.palette));
    this.cielsFaits = {} as Record<Ciel, Int32Array>;
    for (const nom of Object.keys(CIELS) as Ciel[]) {
      const c = CIELS[nom];
      const haut = mot(c.haut);
      const milieu = mot(c.milieu);
      const bas = mot(c.bas);
      const lignes = new Int32Array(H);
      for (let y = 0; y < H; y++) {
        lignes[y] = y < MILIEU_DU_CIEL ? entre(haut, milieu, y / MILIEU_DU_CIEL) : entre(milieu, bas, Math.min(1, (y - MILIEU_DU_CIEL) / (LIGNES.horizon - MILIEU_DU_CIEL)));
      }
      this.cielsFaits[nom] = lignes;
    }
    // Les étoiles, tirées d'une graine fixe : toujours le même ciel.
    const n = Math.round((70 * W) / 320);
    this.etoiles = { x: new Int16Array(n), y: new Int16Array(n), eclat: new Float32Array(n), phase: new Float32Array(n) };
    let h = melange(1986, 12, 25);
    const t = () => (h = pasDuHasard(h)) / 4294967296;
    for (let i = 0; i < n; i++) {
      this.etoiles.x[i] = Math.floor(t() * W);
      this.etoiles.y[i] = Math.floor(t() * t() * 150);
      this.etoiles.eclat[i] = 0.35 + t() * 0.65;
      this.etoiles.phase[i] = t() * Math.PI * 2;
    }
    // La neige qui tombe, tirée de la graine de l'état (trois plans, comme src/gfx/neige.ts).
    const total = NEIGE_PLANS[0].nombre + NEIGE_PLANS[1].nombre + NEIGE_PLANS[2].nombre;
    const neigeData = {
      n: total,
      x0: new Int16Array(total),
      y0: new Int16Array(total),
      vy: new Int16Array(total),
      amp: new Int8Array(total),
      freq: new Uint8Array(total),
      phase: new Uint16Array(total),
      plan: new Uint8Array(total),
      teinte: new Uint8Array(total),
      seuil: new Uint16Array(total),
      sorte: new Uint8Array(total),
    };
    let gn = melange(etat.graine, 1225);
    const tn = () => (gn = pasDuHasard(gn)) / 4294967296;
    let idx = 0;
    for (let plan = 0; plan < 3; plan++) {
      const cfg = NEIGE_PLANS[plan];
      for (let k = 0; k < cfg.nombre; k++, idx++) {
        neigeData.x0[idx] = Math.floor(tn() * W);
        neigeData.y0[idx] = Math.floor(tn() * H);
        neigeData.vy[idx] = Math.round(cfg.vyMin + tn() * (cfg.vyMax - cfg.vyMin));
        neigeData.amp[idx] = Math.max(1, Math.round(cfg.amp * (0.6 + tn() * 0.6)));
        neigeData.freq[idx] = 2 + Math.floor(tn() * 5);
        neigeData.phase[idx] = Math.floor(tn() * 1024);
        neigeData.plan[idx] = plan;
        neigeData.teinte[idx] = plan === 0 ? (tn() < 0.5 ? 0 : 1) : plan === 1 ? 3 : 2;
        neigeData.seuil[idx] = Math.floor(tn() * DOSE);
        neigeData.sorte[idx] = Math.floor(tn() * 3);
      }
    }
    this.neige = neigeData;
    const r = (LUNE.cote - 1) / 2;
    const mers = [
      [-7, -5, 6],
      [4, -8, 4],
      [6, 3, 7],
      [-4, 8, 4],
      [-10, 4, 3],
      [0, 0, 2],
    ] as const;
    for (let y = 0; y < LUNE.cote; y++)
      for (let x = 0; x < LUNE.cote; x++) {
        const dx = x - r;
        const dy = y - r;
        const d = dx * dx + dy * dy;
        if (d > r * r + 6) continue;
        let k = d > (r - 2) * (r - 2) && (x + y) % 2 === 0 ? 3 : 1;
        for (const [mx, my, mr] of mers) if ((dx - mx) * (dx - mx) + (dy - my) * (dy - my) < mr * mr + ((x ^ y) & 1)) k = 2;
        this.lune[y * LUNE.cote + x] = k;
      }
  }

  /**
   * Dessine l'image dans `pixels` (mots de 32 bits RGBA, 320 × 256).
   * `fraction` : la part du pas entamée, pour placer ce qui marche entre deux pas.
   *
   * La mémoire : les nombres à virgule de l'image (la caméra, l'heure) vivent dans des champs ou deviennent des entiers
   * avant d'être passés à une fonction ; le moteur JavaScript emballerait sinon chacun d'eux, à chaque image.
   */
  dessiner(pixels: Uint32Array, fraction = 0): void {
    const e = this.etat;
    const camera = e.dino.x + e.dino.avance * fraction;
    this.camera = camera;
    const c = cameraFine(camera);
    const cp = decalage(c, 1);
    this.cameraPixel = cp;
    this.fraction = fraction;

    // L'heure : le ciel du moment, mêlé à celui d'avant pendant la transition.
    const m = MOMENTS[e.moment];
    const avant = MOMENTS[Math.max(0, e.moment - 1)];
    const q = e.moment === 0 ? 1 : Math.min(1, e.dansLeMoment / TRANSITION);
    const ca = CIELS[avant.ciel];
    const cm = CIELS[m.ciel];
    this.jour = ca.jour + (cm.jour - ca.jour) * q;
    const heure = Math.round(this.jour * DOSE);
    this.peindreLeCiel(
      pixels,
      this.cielsFaits[avant.ciel],
      this.cielsFaits[m.ciel],
      Math.round(q * DOSE),
      Math.round((ca.etoiles + (cm.etoiles - ca.etoiles) * q) * DOSE),
      Math.round((ca.lune + (cm.lune - ca.lune) * q) * DOSE),
    );
    // Les nuages, du plus bas au plus haut : ils suivent à peine la caméra, et dérivent tout seuls.
    const pasFin = e.pas + fraction;
    const pas256 = Math.round(pasFin * 256);
    const tn = this.teintes.nuages.teinter(heure);
    for (let i = this.nuages.length - 1; i >= 0; i--) {
      const n = this.nuages[i];
      poserUneBande(pixels, n, Math.floor((c * n.parallaxe) / CRANS + (pasFin * n.derive) / 256), tn);
    }
    const oc = decalage(c, PARALLAXE.collines);
    const os = decalage(c, PARALLAXE.sapins);
    const tsol = this.teintes.sol.teinter(heure);
    const d = this.decor;
    if (d) {
      // Le décor en images : les mêmes plans, aux mêmes vitesses.
      this.poserEnBande(pixels, d.montagnes, heure, IMAGES.montagnes - d.montagnes.h, decalage(c, PARALLAXE.montagnes));
      // Les collines sont calées pour que ni la toupie ni les dominos ne passent derrière les ruines.
      this.poserEnBande(pixels, d.collines, heure, IMAGES.collines - d.collines.h, oc + this.caleDesCollines);
      this.poserEnCouleurs(pixels, d.ruines, teinter(d.ruines, heure), LOINTAIN.ruines - oc, IMAGES.ruines - d.ruines.h, false);
      this.poserEnBande(pixels, d.sapins, heure, IMAGES.sapins - d.sapins.h, os);
      this.poserEnCouleurs(pixels, d.foret, teinter(d.foret, heure), LOINTAIN.foret - os, IMAGES.sapins - d.foret.h, false);
      const chaletX = LOINTAIN.chalet - os;
      const chaletY = IMAGES.sapins + 2 - d.chalet.h;
      this.poserEnCouleurs(pixels, d.chalet, teinter(d.chalet, heure), chaletX, chaletY, false);
      if (chaletX < W + 24 && chaletX + d.chalet.l > -24) {
        const lueurChalet = 210 + Math.round(35 * Math.sin(e.pas * 0.06));
        for (let i = 0; i < FENETRES_CHALET_IMAGE.length; i++) {
          const f = FENETRES_CHALET_IMAGE[i];
          this.lueur(pixels, chaletX + f[0], chaletY + f[1], 20, FIXES.lanterne, lueurChalet);
        }
      }
      // Un fond d'herbe sombre sous les lanières : entre deux franges, on ne voit jamais le vide.
      pixels.fill(tsol[9], (LIGNES.horizon + 4) * W, H * W);
      for (let i = 0; i < d.herbe.length; i++) this.poserEnBande(pixels, d.herbe[i], heure, IMAGES.herbe[i], decalage(c, LANIERES[i].vitesse));
    } else {
      poserUneBande(pixels, this.dessins.montagnes, decalage(c, PARALLAXE.montagnes), this.teintes.montagnes.teinter(heure));
      const tc = this.teintes.collines.teinter(heure);
      poserUneBande(pixels, this.dessins.collines, oc, tc);
      this.poser(pixels, this.dessins.ruines, tc, LOINTAIN.ruines - oc, this.piedDesRuines - this.dessins.ruines.h, false);
      const ts = this.teintes.sapins.teinter(heure);
      poserUneBande(pixels, this.dessins.sapins, os, ts);
      this.poser(pixels, this.dessins.foret, ts, LOINTAIN.foret - os, LIGNES.sapins - this.dessins.foret.h, false);
      const chaletX = LOINTAIN.chalet - os;
      const chaletY = LIGNES.sapins + 2 - this.dessins.chalet.h;
      this.poser(pixels, this.dessins.chalet, ts, chaletX, chaletY, false);
      if (chaletX < W + 24 && chaletX + this.dessins.chalet.l > -24) {
        const lueurChalet = 210 + Math.round(35 * Math.sin(e.pas * 0.06));
        for (let i = 0; i < FENETRES_CHALET_DESSIN.length; i++) {
          const f = FENETRES_CHALET_DESSIN[i];
          this.lueur(pixels, chaletX + f[0], chaletY + f[1], 18, FIXES.lanterne, lueurChalet);
        }
      }
      poserLeSol(pixels, this.dessins.sol, c, tsol);
    }

    // Les puits au bord du chemin, et la lueur de leur lanterne, qui baisse quand le jour vient.
    const tp = this.teintes.puits.teinter(heure);
    const force = 400 - ((heure * 290) >> 10) + Math.round(24 * Math.sin(e.pas * 0.13));
    if (d) {
      // Les vieux arbres, leur balançoire et leurs fruits dorés.
      for (let i = 0; i < ARBRES.length; i++) {
        const ax = ARBRES[i] - cp + CENTRE - (d.arbre.l >> 1);
        this.poserEnCouleurs(pixels, d.arbre, teinter(d.arbre, heure), ax, PIED_DES_PUITS - d.arbre.h + 1, false);
      }
      for (let i = 0; i < PUITS.length; i++) {
        const px = PUITS[i] - cp + CENTRE - (d.puits.l >> 1);
        if (px > W + 30 || px < -d.puits.l - 30) continue;
        const py = PIED_DES_PUITS - d.puits.h + 1;
        // La lueur d'abord, sur l'herbe ; le puits dessus, sa flamme intacte.
        this.lueur(pixels, px + d.lanterne.x, py + d.lanterne.y, 26, FIXES.lanterne, force);
        this.poserEnCouleurs(pixels, d.puits, teinter(d.puits, heure), px, py, false);
        this.lueur(pixels, px + d.lanterne.x, py + d.lanterne.y, 9, FIXES.lanterne, force >> 1);
      }
    } else
      for (let i = 0; i < PUITS.length; i++) {
        const px = PUITS[i] - cp + CENTRE - PUITS_TOILE.x;
        if (px > W + 30 || px < -PUITS_TOILE.l - 30) continue;
        const py = PIED_DES_PUITS - PUITS_TOILE.h + 1;
        this.poser(pixels, this.dessins.puits, tp, px, py, false);
        this.lueur(pixels, px + PUITS_TOILE.lx, py + PUITS_TOILE.ly, 26, FIXES.lanterne, force);
        // La flamme reste claire au milieu de sa lueur.
        for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) this.point(pixels, px + PUITS_TOILE.lx + x, py + PUITS_TOILE.ly + y, tp[9]);
      }

    // La neige qui tombe, couche du fond (plans 0 et 1), derrière le dinosaure et Peter.
    const neigePresence = this.presenceDeLaNeige();
    if (neigePresence > 0) this.dessinerLaNeige(pixels, 0, neigePresence, c, pas256);

    // Les ombres au sol, sous ce qui marche.
    const ombreAuSol = tsol[6];
    this.ombreAuSol(pixels, CENTRE, LIGNES.dino, 44, 3, ombreAuSol);
    // Peter, entre deux pas : un peu plus loin, de ce qu'il a bougé au dernier pas (contre la limite, il ne bouge pas).
    const p = e.peter;
    const xp = Math.round(p.x + p.dx * fraction) - cp + CENTRE;
    this.ombreAuSol(pixels, xp, LIGNES.peter, 8, 2, ombreAuSol);
    const ombres = e.ombres;
    for (let i = 0; i < ombres.length; i++) {
      const o = ombres[i];
      if (o.etat === 'absente' || o.etat === 'defaite') continue;
      const ox = Math.round(o.x + o.dx * fraction) - cp + CENTRE;
      if (o.sorte === 'corbeau') this.ombreAuSol(pixels, ox, LIGNES.ombres, 6, 1, ombreAuSol);
      else this.ombreAuSol(pixels, ox, LIGNES.ombres, o.sorte === 'grand' ? 18 : 9, 2, ombreAuSol);
    }

    // Le bonhomme de neige du départ.
    const tb = this.teintes.bonhomme.teinter(heure);
    const bh = e.bonhomme;
    const bx = Math.round(bh.x) - cp + CENTRE - 8;
    const by = LIGNES.ombres - 39;
    const bi = this.bonhommeEnImages;
    if (bi) {
      const cx = bx + 8;
      const seuil = Math.floor((bh.ecoule * 256) / DEFAIRE);
      if (bh.etat === 'debout') this.poserEnCouleurs(pixels, bi.debout, teinter(bi.debout, heure), cx - (bi.debout.l >> 1), LIGNES.ombres - bi.debout.h + 1, false);
      else {
        this.poserEnCouleurs(pixels, bi.tas, teinter(bi.tas, heure), cx - (bi.tas.l >> 1), LIGNES.ombres - bi.tas.h + 1, false);
        if (bh.ecoule < DEFAIRE) this.poserEnNeigeEnCouleurs(pixels, bi.debout, teinter(bi.debout, heure), cx - (bi.debout.l >> 1), LIGNES.ombres - bi.debout.h + 1, seuil, 3);
      }
    } else if (bh.etat === 'debout') this.poser(pixels, this.dessins.bonhomme, tb, bx, by, false);
    else {
      this.poser(pixels, this.dessins.tas, tb, bx, by, false);
      if (bh.ecoule < DEFAIRE) this.poserEnNeige(pixels, this.dessins.bonhomme, tb, bx, by, false, Math.floor((bh.ecoule * 256) / DEFAIRE), 3);
    }

    this.dessinerLeDino(pixels, heure);

    // Les ombres.
    const to = this.teintes.ombres.teinter(heure);
    for (let i = 0; i < ombres.length; i++) this.dessinerUneOmbre(pixels, ombres[i], to);

    this.dessinerPeter(pixels, xp, heure, force);
    this.dessinerLesBoules(pixels, tb);

    // Le premier plan, devant tout.
    if (d) {
      const a = IMAGES.avant;
      const oa = decalage(c, PARALLAXE.avant);
      const th = teinter(d.herbes, heure);
      const tcr = teinter(d.crayons, heure);
      for (let i = 0; i < a.crayons.length; i++) this.poserAuPremierPlan(pixels, d.crayons, tcr, a.crayons[i] - oa, a.pied - d.crayons.h);
      for (let i = 0; i < a.herbes.length; i++) this.poserAuPremierPlan(pixels, d.herbes, th, a.herbes[i] - oa, a.pied - d.herbes.h);
    } else poserUneBande(pixels, this.dessins.avant, decalage(c, PARALLAXE.avant), this.teintes.avant.teinter(heure));

    // La neige qui tombe, couche de devant (plan 2, cristaux), devant les personnages et le premier plan.
    if (neigePresence > 0) this.dessinerLaNeige(pixels, 1, neigePresence, c, pas256);

    // Les boules qui restent, en haut à gauche (cachées quand le dinosaure se repose à l'aube).
    const auRepos = e.moment === AUBE && e.dino.pose !== 'marche';
    if (!auRepos) {
      const ic = this.icone;
      for (let n = 0; n < p.boules; n++) this.poserIcone(pixels, ic, 4 + n * (ic.l + 1), 4);
    }

    // Le fondu doux vers le noir pendant les deux dernières secondes de l'aube.
    if (e.moment === AUBE) {
      const passe = e.mode === 'fini' ? FONDU_FIN : e.dansLeMoment - (MOMENTS[AUBE].duree - FONDU_FIN);
      if (passe > 0) {
        const fondu = Math.min(DOSE, ((passe * DOSE) / FONDU_FIN) | 0);
        for (let i = 0; i < pixels.length; i++) pixels[i] = entreDose(pixels[i], FIXES.noir, fondu);
      }
    }
  }

  // ---------- La neige ----------

  /** La force de la neige (de 0 à DOSE) : pleine au départ et à la première veille, elle cesse doucement au premier calme. */
  private presenceDeLaNeige(): number {
    const e = this.etat;
    if (MOMENTS[e.moment].neige) return DOSE;
    if (e.moment === 2 && e.dansLeMoment < TRANSITION_NEIGE) {
      return (((TRANSITION_NEIGE - e.dansLeMoment) * DOSE) / TRANSITION_NEIGE) | 0;
    }
    return 0;
  }

  /**
   * Dessine la neige qui tombe (`couche` 0 : derrière les personnages, plans 0 et 1 ; 1 : devant, plan 2, cristaux).
   * Tout en entiers, sans aucune allocation par image : suit la fraction entre deux pas.
   */
  private dessinerLaNeige(pixels: Uint32Array, couche: number, presence: number, c: number, pas256: number): void {
    const nf = this.neige;
    const pas = this.etat.pas;
    const brise256 = (SIN_TABLE[(pas256 >> 7) & 1023] * 12) >> 2;
    const finFond = LIGNES.horizon + 12;
    const finMilieu = LIGNES.dino + 18;
    const c0 = COULEURS_NEIGE[0];
    const c1 = COULEURS_NEIGE[1];
    const c2 = COULEURS_NEIGE[2];
    const c3 = COULEURS_NEIGE[3];
    for (let i = 0; i < nf.n; i++) {
      const plan = nf.plan[i];
      if ((couche === 0) !== (plan < 2)) continue;
      if (nf.seuil[i] >= presence) continue;
      const cfg = NEIGE_PLANS[plan];
      const yMax = plan === 0 ? finFond : plan === 1 ? finMilieu : H;
      const y = (nf.y0[i] + ((pas256 * nf.vy[i]) >> 16)) % yMax;
      if (y < 0) continue;
      // La caméra en crans, ramenée en 256es de pixel (parallaxe en 1024es) : les flocons glissent avec le reste.
      const par256 = ((c * cfg.parallaxe) / (4 * CRANS)) | 0;
      const bal256 = (SIN_TABLE[(((pas256 * nf.freq[i]) >> 8) + nf.phase[i]) & 1023] * nf.amp[i]) >> 2;
      const drift256 = (pas256 * cfg.derive) >> 8;
      let x = (nf.x0[i] + ((drift256 + brise256 + bal256 - par256) >> 8)) % W;
      if (x < 0) x += W;
      if (plan === 0) {
        // Les flocons du fond s'effacent près de l'horizon.
        if (y > finFond - 12 && (nf.phase[i] & 1) === 0) continue;
        pixels[y * W + x] = nf.teinte[i] === 0 ? c0 : c1;
      } else if (plan === 1) {
        pixels[y * W + x] = c3;
        if (y + 1 < H) pixels[(y + 1) * W + x] = c1;
      } else {
        const sorte = nf.sorte[i];
        const pose = sorte === 2 ? 2 : (((pas >> 4) + nf.phase[i]) & 1);
        const motif = CRISTAUX_NEIGE[pose];
        const demi = (motif.length - 1) >> 1;
        for (let ly = 0; ly < motif.length; ly++) {
          const yy = y + ly - demi;
          if (yy < 0 || yy >= H) continue;
          const ligne = motif[ly];
          for (let lx = 0; lx < ligne.length; lx++) {
            const ch = ligne.charCodeAt(lx);
            if (ch === 46) continue;
            const xx = x + lx - demi;
            if (xx >= 0 && xx < W) pixels[yy * W + xx] = ch === 49 ? c1 : ch === 50 ? c2 : c3;
          }
        }
      }
    }
  }

  // ---------- Le fond ----------

  /** Le ciel, une teinte par ligne. `q` : le passage d'un ciel à l'autre ; `etoiles`, `lune` : leur éclat (tous de 0 à DOSE). */
  private peindreLeCiel(pixels: Uint32Array, avant: Int32Array, apres: Int32Array, q: number, etoiles: number, lune: number): void {
    const lignes = this.lignesDuCiel;
    const fin = LIGNES.horizon + 4;
    for (let y = 0; y < fin; y++) {
      const c = q >= DOSE ? apres[y] : entreDose(avant[y], apres[y], q);
      lignes[y] = c;
      pixels.fill(c, y * W, y * W + W);
    }
    if (etoiles > 10) {
      const s = this.etoiles;
      const temps = this.etat.pas * 0.05;
      for (let i = 0; i < s.x.length; i++) {
        const y = s.y[i];
        const scintille = 0.75 + 0.25 * Math.sin(temps + s.phase[i]);
        pixels[y * W + s.x[i]] = entreDose(lignes[y], FIXES.etoile, Math.round(etoiles * s.eclat[i] * scintille));
      }
    }
    if (lune > 10) {
      // Elle monte en sortant, son halo autour d'elle.
      const r = (LUNE.cote - 1) >> 1;
      const ly = (this.decor ? IMAGES.lune : LUNE.y) + (((DOSE - lune) * 26) >> 10);
      this.lueur(pixels, LUNE.x, ly, LUNE.halo, FIXES.halo, (lune * 5) >> 4);
      for (let y = 0; y < LUNE.cote; y++)
        for (let x = 0; x < LUNE.cote; x++) {
          const k = this.lune[y * LUNE.cote + x];
          if (k === 0) continue;
          const yy = ly - r + y;
          pixels[yy * W + LUNE.x - r + x] = entreDose(lignes[yy], k === 1 ? FIXES.lune : k === 2 ? FIXES.luneOmbre : FIXES.luneBord, lune);
        }
    }
  }

  /** Une lueur ronde, forte au milieu, qui s'éteint au bord. `force` : de 0 à DOSE. Tout en entiers, sans division par pixel. */
  private lueur(pixels: Uint32Array, cx: number, cy: number, rayon: number, couleur: number, force: number): void {
    if (force <= 0 || rayon <= 0) return;
    const r2 = rayon * rayon;
    const invR2 = ((1 << 20) / r2) | 0;
    const cr = couleur & 255;
    const cg = (couleur >>> 8) & 255;
    const cb = (couleur >>> 16) & 255;
    const y0 = Math.max(-rayon, -cy);
    const y1 = Math.min(rayon, H - 1 - cy);
    for (let y = y0; y <= y1; y++) {
      const rem = r2 - y * y;
      if (rem <= 0) continue;
      const dxMax = Math.floor(Math.sqrt(rem));
      const x0 = Math.max(-dxMax, -cx);
      const x1 = Math.min(dxMax, W - 1 - cx);
      const base = (cy + y) * W + cx;
      for (let x = x0; x <= x1; x++) {
        const d2 = rem - x * x;
        if (d2 <= 0) continue;
        const a = (d2 * invR2) >> 10;
        const n = (((a * a) >> 10) * force) >> 10;
        if (n <= 0) continue;
        const i = base + x;
        const p = pixels[i];
        const r = (p & 255) + (((cr - (p & 255)) * n) >> 10);
        const g = ((p >>> 8) & 255) + (((cg - ((p >>> 8) & 255)) * n) >> 10);
        const b = ((p >>> 16) & 255) + (((cb - ((p >>> 16) & 255)) * n) >> 10);
        pixels[i] = (255 << 24) | (b << 16) | (g << 8) | r;
      }
    }
  }

  private point(pixels: Uint32Array, x: number, y: number, c: number): void {
    if (x >= 0 && x < W && y >= 0 && y < H) pixels[y * W + x] = c;
  }

  /** Une ombre ronde sur la neige. */
  private ombreAuSol(pixels: Uint32Array, cx: number, cy: number, rx: number, ry: number, c: number): void {
    for (let y = -ry; y <= ry; y++) {
      const yy = cy + y;
      if (yy < LIGNES.horizon || yy >= H) continue;
      const d = Math.floor(rx * Math.sqrt(1 - (y * y) / ((ry + 0.5) * (ry + 0.5))));
      for (let x = -d; x <= d; x++) {
        const xx = cx + x;
        if (xx >= 0 && xx < W) pixels[yy * W + xx] = c;
      }
    }
  }

  // ---------- Ce qui bouge ----------

  /** Pose une toile, retournée au besoin. */
  private poser(pixels: Uint32Array, t: Toile, teintes: Int32Array, x0: number, y0: number, miroir: boolean): void {
    if (x0 >= W || x0 + t.l <= 0 || y0 >= H || y0 + t.h <= 0) return;
    for (let y = 0; y < t.h; y++) {
      const yy = y0 + y;
      if (yy < 0 || yy >= H) continue;
      const ligne = y * t.l;
      const base = yy * W;
      for (let x = 0; x < t.l; x++) {
        const xx = x0 + x;
        if (xx < 0 || xx >= W) continue;
        const k = t.px[ligne + (miroir ? t.l - 1 - x : x)];
        if (k !== 0) pixels[base + xx] = teintes[k];
      }
    }
  }

  /** Pose une image en couleurs, déjà teintée pour l'heure (0 : rien), retournée au besoin. */
  private poserEnCouleurs(pixels: Uint32Array, pose: PoseEnImage, teintes: Int32Array, x0: number, y0: number, miroir: boolean): void {
    if (x0 >= W || x0 + pose.l <= 0 || y0 >= H || y0 + pose.h <= 0) return;
    for (let y = 0; y < pose.h; y++) {
      const yy = y0 + y;
      if (yy < 0 || yy >= H) continue;
      const ligne = y * pose.l;
      for (let x = 0; x < pose.l; x++) {
        const xx = x0 + x;
        if (xx < 0 || xx >= W) continue;
        const c = teintes[ligne + (miroir ? pose.l - 1 - x : x)];
        if (c !== 0) pixels[yy * W + xx] = c;
      }
    }
  }

  /** Une image en couleurs qui se répète d'un bord à l'autre, décalée de `o` pixels : un plan du décor. */
  private poserEnBande(pixels: Uint32Array, pose: PoseEnImage, heure: number, haut: number, o: number): void {
    const teintes = teinter(pose, heure);
    const l = pose.l;
    const depart = ((o % l) + l) % l;
    for (let y = 0; y < pose.h; y++) {
      const yy = haut + y;
      if (yy < 0 || yy >= H) continue;
      const ligne = y * l;
      const base = yy * W;
      let u = depart;
      for (let x = 0; x < W; x++) {
        const k = teintes[ligne + u];
        if (k !== 0) pixels[base + x] = k;
        if (++u === l) u = 0;
      }
    }
  }

  /** Une image du premier plan, à la place `x` de son plan, qui se répète tous les `IMAGES.avant.l` pixels. */
  private poserAuPremierPlan(pixels: Uint32Array, pose: PoseEnImage, teintes: Int32Array, x: number, y0: number): void {
    const l = IMAGES.avant.l;
    const x0 = ((x % l) + l) % l;
    this.poserEnCouleurs(pixels, pose, teintes, x0, y0, false);
    this.poserEnCouleurs(pixels, pose, teintes, x0 - l, y0, false);
  }

  /** Repeint la bulle de l'image : son bord et son verre à la couleur du sommeil, son reflet blanc. */
  private poserLaBulle(pixels: Uint32Array, pose: PoseEnImage, x0: number, y0: number, bord: number, dedans: number): void {
    for (let y = 0; y < pose.h; y++) {
      const yy = y0 + y;
      if (yy < 0 || yy >= H) continue;
      for (let x = 0; x < pose.l; x++) {
        const k = pose.bulle[y * pose.l + x];
        const xx = x0 + x;
        if (k === BULLE.rien || xx < 0 || xx >= W) continue;
        pixels[yy * W + xx] = k === BULLE.bord ? bord : k === BULLE.reflet ? FIXES.reflet : dedans;
      }
    }
  }

  /** Comme poserEnNeige, pour une image en couleurs : ses pixels s'en vont un à un et tombent en flocons. */
  private poserEnNeigeEnCouleurs(pixels: Uint32Array, im: PoseEnImage, teintes: Int32Array, x0: number, y0: number, seuil: number, graine: number): void {
    const u = seuil / 256;
    const chute = u * 26;
    for (let y = 0; y < im.h; y++)
      for (let x = 0; x < im.l; x++) {
        let c = teintes[y * im.l + x];
        if (c === 0) continue;
        const n = hache(y * 977 + x * 131 + graine);
        let xx = x0 + x;
        let yy = y0 + y;
        if (n < seuil) {
          if (n % 3 !== 0) continue;
          xx += Math.round(Math.sin(n + u * 6) * 4 * u);
          yy += Math.round(chute * (0.4 + (n & 7) / 10));
          c = FIXES.flocon;
        }
        if (xx >= 0 && xx < W && yy >= 0 && yy < H) pixels[yy * W + xx] = c;
      }
  }

  /**
   * Pose une toile qui se défait en neige (`seuil` de 0 à 256) : ses pixels s'en vont un à un, et des flocons tombent
   * en s'écartant. Personne n'est blessé : il ne reste que de la neige.
   */
  private poserEnNeige(pixels: Uint32Array, t: Toile, teintes: Int32Array, x0: number, y0: number, miroir: boolean, seuil: number, graine: number): void {
    const u = seuil / 256;
    const chute = u * 26;
    for (let y = 0; y < t.h; y++)
      for (let x = 0; x < t.l; x++) {
        const k = t.px[y * t.l + (miroir ? t.l - 1 - x : x)];
        if (k === 0) continue;
        const n = hache(y * 977 + x * 131 + graine);
        let xx = x0 + x;
        let yy = y0 + y;
        let c = teintes[k];
        if (n < seuil) {
          // Ce pixel est devenu un flocon (un sur trois se voit), qui tombe et dérive.
          if (n % 3 !== 0) continue;
          xx += Math.round(Math.sin(n + u * 6) * 4 * u);
          yy += Math.round(chute * (0.4 + (n & 7) / 10));
          c = FIXES.flocon;
        }
        if (xx >= 0 && xx < W && yy >= 0 && yy < H) pixels[yy * W + xx] = c;
      }
  }

  private poseDuDino<P>(p: { marche: P[]; leve: P[]; baille: P[]; assis: P; couche: P }): P {
    const d = this.etat.dino;
    switch (d.pose) {
      case 'leve':
        return p.leve[Math.min(p.leve.length - 1, Math.floor(d.ecoule / 25))];
      case 'marche':
        return p.marche[Math.floor((d.ecoule % (DINO.pas * 2)) / 15) % p.marche.length];
      case 'baille': {
        // La bouche s'ouvre, reste grande ouverte, se referme.
        const t = d.ecoule;
        const f = t < 20 ? 0 : t < 40 ? 1 : t < 110 ? 2 : t < 130 ? 1 : 0;
        return p.baille[f];
      }
      case 'assis':
        return p.assis;
      case 'couche':
        return p.couche;
    }
  }

  private dessinerLeDino(pixels: Uint32Array, heure: number): void {
    const e = this.etat;
    // La bulle de verre et l'enfant qui dort dedans. Elle tremble quand il frémit.
    const en = e.enfant;
    const tremble = en.fremit > 0 ? ((e.pas >> 1) & 1 ? 1 : -1) : 0;
    // bleuDeLaBulle (etat.ts), écrit ici en entiers : le cran qui revient doucement, de 0 (rouge) à DOSE (bleu).
    const vers = en.sommeil < SOMMEIL.max ? Math.min(SOMMEIL.reparation, en.calme) : 0;
    const bleu = Math.max(0, Math.min(DOSE, Math.round((en.sommeil * DOSE + (vers * DOSE) / (2 * SOMMEIL.reparation)) / SOMMEIL.max)));
    const bord = entreDose(FIXES.bulleRouge, FIXES.bulleBleue, bleu);
    const dedans = entreDose(FIXES.verre, bord, 307);
    let cx: number;
    let cy: number;
    let mx = 0;
    let my = 0;
    const reveille = e.mode === 'reveil' || e.mode === 'defaite';
    const periode = periodeDuSouffle(en);
    const souffleSin = SIN_TABLE[(((en.souffle % periode) << 10) / periode) & 1023];
    const forceBulle = reveille ? 0 : 120 + (((souffleSin + 1024) * 40) >> 10);
    if (this.dinoEnImages) {
      // L'image : la bulle au milieu de l'écran, les pieds sur la ligne du sol.
      const pose = this.poseDuDino<PoseEnImage>(this.dinoEnImages);
      const x0 = CENTRE - pose.bulleX;
      const y0 = LIGNES.dino - (pose.h - 1);
      cx = x0 + pose.bulleX + tremble;
      cy = y0 + pose.bulleY;
      mx = x0 + MUSEAU_COUCHE_IMAGE.x;
      my = y0 + MUSEAU_COUCHE_IMAGE.y;
      if (forceBulle > 0) this.lueur(pixels, cx, cy - 10, 26, bord, forceBulle);
      this.poserEnCouleurs(pixels, pose, teinter(pose, heure), x0, y0, false);
      this.poserLaBulle(pixels, pose, x0 + tremble, y0, bord, dedans);
    } else {
      const pose = this.poseDuDino<PoseDuDinoDessinee>(this.dessins.dino);
      const x0 = CENTRE - DINO_TOILE.x;
      const y0 = LIGNES.dino - (DINO_TOILE.h - 1);
      cx = x0 + pose.bulleX + tremble;
      cy = y0 + pose.bulleY;
      mx = x0 + MUSEAU_COUCHE_DESSIN.x;
      my = y0 + MUSEAU_COUCHE_DESSIN.y;
      if (forceBulle > 0) this.lueur(pixels, cx, cy - 10, 26, bord, forceBulle);
      this.poser(pixels, pose.toile, this.teintes.dino.teinter(heure), x0, y0, false);
      const r = RAYON_DE_LA_BULLE;
      for (let y = -r; y <= 0; y++)
        for (let x = -r; x <= r; x++) {
          const d = x * x + y * y;
          if (d > r * r) continue;
          const yy = cy + y;
          const xx = cx + x;
          if (yy < 0 || yy >= H || xx < 0 || xx >= W) continue;
          let c = d > (r - 1.2) * (r - 1.2) ? bord : dedans;
          // Le reflet, en haut à gauche.
          if (d < (r - 2.5) * (r - 2.5) && d > (r - 4) * (r - 4) && x < -1 && y < -2 && x + y < -6) c = FIXES.reflet;
          pixels[yy * W + xx] = c;
        }
    }
    // L'enfant : l'oreiller, la tête, la couverture qui se soulève avec son souffle. Réveillé, il s'assoit.
    const souffle = souffleSin > 307 ? 1 : 0;
    const assis = reveille ? 3 : 0;
    this.rect(pixels, cx - 7, cy - 4, 4, 3, FIXES.oreiller);
    this.rect(pixels, cx - 5, cy - 6 - assis, 4, 4, FIXES.peau);
    this.rect(pixels, cx - 6, cy - 7 - assis, 4, 2, FIXES.cheveux);
    if (reveille) {
      this.rect(pixels, cx - 4, cy - 5 - assis, 1, 1, FIXES.bouche);
      this.rect(pixels, cx - 2, cy - 5 - assis, 1, 1, FIXES.bouche);
      this.rect(pixels, cx - 3, cy - 3 - assis, 1, 1, FIXES.bouche);
    } else this.rect(pixels, cx - 3, cy - 4, 2, 1, FIXES.cheveux);
    this.rect(pixels, cx - 2, cy - 3 - souffle - assis, 9, 2 + souffle, FIXES.couverture);
    this.rect(pixels, cx - 2, cy - 1, 9, 1, FIXES.couvertureOmbre);
    // À l'aube, quand le dinosaure dort en rond : deux petits « z » montent de son museau à chaque ronflement,
    // et le premier rayon de l'aube touche doucement sa bulle (fragment S5, tramé sans teinte ajoutée).
    if (e.dino.pose === 'couche' && e.moment === AUBE && e.dansLeMoment >= DEROULE_DE_L_AUBE.ronfle) {
      const cycle = DEROULE_DE_L_AUBE.entreDeuxRonflements;
      const t = (e.dansLeMoment - DEROULE_DE_L_AUBE.ronfle) % cycle;
      this.dessinerZ(pixels, mx + 2, my - 8, PETIT_Z, t, 140);
      this.dessinerZ(pixels, mx + 9, my - 12, GRAND_Z, t - 32, 140);
      const montee = Math.min(1, (e.dansLeMoment - DEROULE_DE_L_AUBE.ronfle) / 100);
      const cibleX = cx + 3;
      const cibleY = cy - 9;
      for (let yy = 0; yy <= cibleY; yy++) {
        const u = cibleY > 0 ? yy / cibleY : 1;
        const milieu = cibleX + (1 - u) * 96;
        const demi = 2 + (1 - u) * 10;
        const x0 = Math.max(0, Math.floor(milieu - demi));
        const x1 = Math.min(W - 1, Math.ceil(milieu + demi));
        for (let xx = x0; xx <= x1; xx++) {
          const bord = 1 - Math.abs(xx - milieu) / demi;
          const p = bord * montee * (0.25 + 0.35 * u);
          if (p > bayer(xx, yy)) pixels[yy * W + xx] = u > 0.65 && bord > 0.5 ? FIXES.reflet : FIXES.creme;
        }
      }
      const rayonEclat = 4 + Math.round(montee * 7);
      for (let dy = -rayonEclat; dy <= rayonEclat; dy++) {
        const yy = cibleY + dy;
        if (yy < 0 || yy >= H) continue;
        for (let dx = -rayonEclat; dx <= rayonEclat; dx++) {
          const xx = cibleX + dx;
          if (xx < 0 || xx >= W) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rayonEclat * rayonEclat) continue;
          const d = Math.sqrt(d2) / rayonEclat;
          if ((1 - d) * montee * 0.9 > bayer(xx, yy)) pixels[yy * W + xx] = d < 0.45 ? FIXES.reflet : FIXES.creme;
        }
      }
    }
  }

  /** Un petit « z » qui monte doucement et se fond dans le ciel. */
  private dessinerZ(pixels: Uint32Array, x0: number, y0: number, motif: readonly string[], t: number, duree: number): void {
    if (t < 0 || t >= duree) return;
    const dx = Math.round(Math.sin(t * 0.08) * 2 + (t * 6) / duree);
    const dy = Math.round((t * 18) / duree);
    const force = t < 20 ? ((t * DOSE) / 20) | 0 : t > duree - 35 ? (((duree - t) * DOSE) / 35) | 0 : DOSE;
    if (force <= 32) return;
    for (let r = 0; r < motif.length; r++) {
      const ligne = motif[r];
      const yy = y0 - dy + r;
      if (yy < 0 || yy >= H) continue;
      for (let col = 0; col < ligne.length; col++) {
        if (ligne.charCodeAt(col) !== 35) continue;
        const xx = x0 + dx + col;
        if (xx >= 0 && xx < W) pixels[yy * W + xx] = entreDose(pixels[yy * W + xx], FIXES.creme, force);
      }
    }
  }

  private rect(pixels: Uint32Array, x: number, y: number, l: number, h: number, c: number): void {
    for (let j = 0; j < h; j++) {
      const yy = y + j;
      if (yy < 0 || yy >= H) continue;
      for (let i = 0; i < l; i++) {
        const xx = x + i;
        if (xx >= 0 && xx < W) pixels[yy * W + xx] = c;
      }
    }
  }

  private dessinerUneOmbre(pixels: Uint32Array, o: Ombre, teintes: Int32Array): void {
    if (o.etat === 'absente') return;
    const p = this.ombres;
    let t: Toile;
    if (o.sorte === 'marcheur') t = p.marcheur[Math.floor(o.ecoule / 10) % 4];
    else if (o.sorte === 'grand') t = p.grand[Math.floor(o.ecoule / 14) % 4];
    else t = o.etat === 'pique' ? p.corbeau.pique : o.etat === 'rase' ? p.corbeau.rase : p.corbeau.vol[Math.floor(o.ecoule / 6) % 2];
    if (o.etat === 'defaite') {
      if (o.sorte === 'marcheur') t = p.marcheur[1];
      else if (o.sorte === 'grand') t = p.grand[1];
      else t = p.corbeau.rase;
    }
    const f = this.fraction;
    const sx = Math.round(o.x + o.dx * f) - this.cameraPixel + CENTRE;
    const x0 = sx - (t.l >> 1);
    const y0 = o.sorte === 'corbeau' ? LIGNES.ombres - Math.round(o.z + o.dz * f) - (t.h >> 1) : LIGNES.ombres - t.h + 1;
    // Elles regardent vers le dinosaure : celles de gauche sont retournées.
    const miroir = o.cote === -1;
    if (o.etat === 'defaite') this.poserEnNeige(pixels, t, teintes, x0, y0, miroir, Math.min(256, Math.floor((o.ecoule * 256) / DEFAIRE)), Math.round(o.depuisX) + 7);
    else this.poser(pixels, t, teintes, x0, y0, miroir);
  }

  /** Peter, `xEcran` : le milieu de ses pieds à l'écran (un entier). */
  private dessinerPeter(pixels: Uint32Array, xEcran: number, heure: number, force: number): void {
    const p = this.etat.peter;
    const img = this.peterEnImages;
    if (img) {
      const pose =
        p.pose === 'marche' ? img.marche[Math.floor(p.ecoule / 8) % 4] : p.pose === 'lance' ? img.lance[Math.min(2, Math.floor(p.ecoule / 5))] : p.pose === 'baisse' ? img.baisse : img.debout;
      const im = pose.image;
      const miroir = p.regard === -1;
      const x0 = xEcran - (miroir ? im.l - 1 - pose.x : pose.x);
      const y0 = LIGNES.peter - (im.h - 1);
      // La lueur de sa lanterne, puis lui.
      const lx = x0 + (miroir ? im.l - 1 - pose.lanterne.x : pose.lanterne.x);
      this.lueur(pixels, lx, y0 + pose.lanterne.y, 20, FIXES.lanterne, (force * 3) >> 2);
      this.poserEnCouleurs(pixels, im, teinter(im, heure), x0, y0, miroir);
      return;
    }
    const poses = this.dessins.peter;
    let t: Toile;
    switch (p.pose) {
      case 'debout':
        t = poses.debout;
        break;
      case 'marche':
        t = poses.marche[Math.floor(p.ecoule / 8) % 4];
        break;
      case 'lance':
        t = poses.lance[Math.min(2, Math.floor(p.ecoule / 5))];
        break;
      case 'baisse':
        t = poses.baisse;
        break;
    }
    const x0 = xEcran - PETER_TOILE.x;
    const y0 = LIGNES.peter - (PETER_TOILE.h - 1);
    const miroir = p.regard === -1;
    const lx = x0 + (miroir ? PETER_TOILE.l - 1 - 8 : 8);
    const ly = y0 + (p.pose === 'baisse' ? 34 : 29);
    this.lueur(pixels, lx, ly, 20, FIXES.lanterne, (force * 3) >> 2);
    this.poser(pixels, t, this.teintes.peter.teinter(heure), x0, y0, miroir);
  }

  private dessinerLesBoules(pixels: Uint32Array, teintes: Int32Array): void {
    const cp = this.cameraPixel;
    const f = this.fraction;
    const balles = this.etat.balles;
    const blanc = teintes[1];
    const ombre = teintes[2];
    for (let i = 0; i < balles.length; i++) {
      const b = balles[i];
      if (!b.active) continue;
      // En vol, entre deux pas : un peu plus loin sur sa course. Son éclat, lui, reste où elle a touché.
      const g = b.eclat > 0 ? 0 : f;
      const x = Math.round(b.x + b.vx * g) - cp + CENTRE;
      const y = LIGNES.ombres - Math.round(b.z + b.vz * g);
      if (b.eclat > 0) {
        // L'éclat : six grains de neige qui s'écartent.
        const r = 1 + (BOULE.eclat - b.eclat) * 0.6;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.4;
          const xx = Math.round(x + Math.cos(a) * r);
          const yy = Math.round(y + Math.sin(a) * r * 0.7);
          if (xx >= 0 && xx < W && yy >= 0 && yy < H) pixels[yy * W + xx] = blanc;
        }
        continue;
      }
      this.rect(pixels, x - 1, y - 2, 3, 5, blanc);
      this.rect(pixels, x - 2, y - 1, 5, 3, blanc);
      this.rect(pixels, x + 1, y + 1, 1, 1, ombre);
      this.rect(pixels, x, y + 2, 1, 1, ombre);
    }
  }

  private poserIcone(pixels: Uint32Array, ic: Icone, x0: number, y0: number): void {
    for (let y = 0; y < ic.h; y++)
      for (let x = 0; x < ic.l; x++) {
        const c = ic.px[y * ic.l + x];
        if (c !== 0) pixels[(y0 + y) * W + x0 + x] = c;
      }
  }
}
