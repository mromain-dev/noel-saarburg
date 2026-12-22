/**
 * L'image du vol (docs/evasion.md, partie B, étape 2). Sans Phaser.
 *
 * Du fond vers l'avant : le ciel (une couleur par ligne, comme le copper) et ses étoiles ; les bandes du décor,
 * chacune à sa vitesse ; ce qui passe une seule fois (le sapin suspendu, la bouteille sur la Sarre) ;
 * les tirs, les bonbons et leur éclat, les ombres et leurs corbeaux ; la navette ; les barreaux qui sautent ; les ailes, en haut à gauche.
 *
 * D'un temps à l'autre, un voile passe (`voile.ts`) : une bourrasque de neige après la Sarre, les nuages avant le ciel.
 * Il couvre tout un court instant, et tout le décor change d'un coup derrière lui ; puis il se lève sur le nouveau.
 * La sortie et la Sarre partagent leurs bandes : là, le décor continue sans couture, et sans voile.
 * Le ciel passe d'un temps à l'autre en huit secondes ; dans « Le ciel », il va de la nuit au rose, puis au bleu clair.
 *
 * La mémoire : tout est fait au départ (les dessins, les lignes du ciel). Une image ne crée aucun objet.
 */

import { type Travail, dUnTrait } from '../../core/preparation';
import { H, W } from '../../config';
import { RAMPE_DE_NEIGE } from '../../gfx/neige';
import { AILES, type Ennemi, type EtatDuVol, poseDe, rangDu } from './etat';
import {
  type Bande,
  BARREAUX,
  COULEURS_DES_PAPILLOTES,
  COULEURS_DES_SUCETTES,
  type Cycle,
  type DecorDuVol,
  FENETRE,
  GUIRLANDES,
  H_RIVIERE,
  type Lutin,
  type LutinsDuVol,
  type PremierPlan,
  type PremierPlanDuVol,
  decorParMorceaux,
  entreDose,
  lutinsDuVol,
  mot,
  premierPlanDuVol,
  type Toile,
} from './dessins';
import {
  type ChoseEtrange,
  type ImagesDuVol,
  type NavetteEnImages,
  type NomEtrange,
  type PoseDeLaNavette,
  decorEnImages,
  etrangesEnImages,
  imageDeLaPose,
  grandeEnImages,
  lutinsEnImages,
  premierPlanEnImages,
} from './images';
import { calculerLaNavette } from './navette3d';
import { DEFILEMENT, DUREE_DE_L_ECLAT, ECLAT_DE_L_AILE, FIN_EN_BLANC, HAUTEUR_DU_SOLEIL } from './vol';
import { DUREE, LES_TEMPS, type Temps } from './vagues';
import { type Voile, forceDuVoile, voileDu } from './voile';

/** Le passage d'un ciel au suivant, au début de chaque temps : huit secondes. */
export const TRANSITION = 400;

/** Dans la sortie, le décor attend que les barreaux sautent pour défiler : la navette part de la fenêtre. */
export const ATTENTE_DE_LA_SORTIE = 25;

/** Les trois teintes d'un ciel : le haut, le milieu, l'horizon ; et ses étoiles (0 à 1). */
interface Ciel {
  haut: number;
  milieu: number;
  bas: number;
  etoiles: number;
}

/**
 * Ce que l'effet de la puce graphique (src/gpu/vol/) lit dans l'image : la sorte de chaque pixel, du fond vers l'avant, notée dans
 * son opacité. Noter ne coûte rien : ce sont les teintes de chaque plan qui la portent. Sans l'effet, tout reste opaque (`DEVANT`).
 */
export const SORTES = { ciel: 0, nuees: 1, enLAir: 2, merLoin: 3, merMilieu: 4, choses: 5, merPres: 6, navette: 7, devant: 255 } as const;

const ciel = (haut: string, milieu: string, bas: string, etoiles: number): Ciel => ({ haut: mot(haut), milieu: mot(milieu), bas: mot(bas), etoiles });

/** Les ciels du vol : la nuit sur la ville, la nuit sur la forêt, puis l'aube de « Le ciel », en trois moments. */
export const CIELS = {
  ville: ciel('#04061c', '#14144c', '#3a2a66', 1),
  foret: ciel('#060a28', '#1a1e5c', '#4a3a7c', 0.9),
  violet: ciel('#1a1448', '#5a3c88', '#d07a9a', 0.3),
  rose: ciel('#3a4a98', '#d88aa0', '#ffc078', 0),
  clair: ciel('#3a78d0', '#86bcec', '#ffe6c0', 0),
} as const;

/** La ligne du milieu du ciel. */
const MILIEU_DU_CIEL = 110;

/** Les étoiles : leurs places, fixes. */
const ETOILES = 80;

/** Les ombres défaites se défont en ces flocons ; la grande, en trois fois plus, plus longtemps. */
const FLOCONS = 30;
const FLOCONS_DE_LA_GRANDE = 96;

/** Où passent, une fois, le sapin suspendu et la bouteille, pendant « La Sarre » (en pixels de leur plan, au-delà du bord droit). */
export const UNE_FOIS = {
  sapin: { x: 520, y: 52, vitesse: 0.3 },
  bouteille: { x: 2000, y: H_RIVIERE + 16, vitesse: 0.6 },
} as const;

/**
 * Les choses étranges (docs/prompts-gemini.md, X7) : chacune passe une seule fois, dans un plan du décor, et ne revient
 * pas. `apres` : la bande juste devant laquelle elle passe ; `entre` : quand elle entre par la droite, en part du temps ;
 * `vitesse` : celle de son plan ; `pied` : le bas de son image à l'écran ; `monte` : elle dérive vers le haut
 * (en pixels par pixel de chemin). Dans la Sarre et les sapins, chacune est sortie par la gauche avant la fin du temps ;
 * dans le ciel, le jour se lève sur elles et le vol finit sans qu'elles aient toutes fini de passer.
 */
export const PASSAGES_ETRANGES: readonly {
  nom: NomEtrange;
  temps: Temps;
  apres: string;
  entre: number;
  vitesse: number;
  pied: number;
  monte: number;
}[] = [
  { nom: 'grande-roue', temps: 'sarre', apres: 'collines', entre: 0.2, vitesse: 0.12, pied: 150, monte: 0 },
  { nom: 'barque', temps: 'sarre', apres: 'riviere', entre: 0.4, vitesse: 0.6, pied: 236, monte: 0 },
  { nom: 'manege', temps: 'sarre', apres: 'toits', entre: 0.66, vitesse: 0.55, pied: 208, monte: 0 },
  { nom: 'roulotte', temps: 'sapins', apres: 'grands-sapins', entre: 0.05, vitesse: 0.6, pied: 253, monte: 0 },
  { nom: 'porte', temps: 'sapins', apres: 'grands-sapins', entre: 0.4, vitesse: 0.6, pied: 251, monte: 0 },
  { nom: 'cheval', temps: 'sapins', apres: 'grands-sapins', entre: 0.62, vitesse: 0.6, pied: 253, monte: 0 },
  { nom: 'bonhomme', temps: 'sapins', apres: 'grands-sapins', entre: 0.82, vitesse: 0.6, pied: 253, monte: 0 },
  { nom: 'clocher', temps: 'ciel', apres: 'mer-milieu', entre: 0, vitesse: 0.35, pied: 214, monte: 0 },
  { nom: 'phare', temps: 'ciel', apres: 'mer-milieu', entre: 0.3, vitesse: 0.35, pied: 216, monte: 0 },
  { nom: 'escalier', temps: 'ciel', apres: 'mer-milieu', entre: 0.6, vitesse: 0.35, pied: 216, monte: 0 },
  { nom: 'montgolfiere', temps: 'ciel', apres: 'nuees', entre: 0.4, vitesse: 0.12, pied: 118, monte: 0.035 },
];

/**
 * La lune trop grande (X7) : elle accompagne l'enfant toute la nuit, presque immobile (elle glisse de 270 pixels
 * de la sortie au bout des sapins), puis, au matin, se couche derrière la mer de nuages.
 */
export const LUNE = { x: 404, y: 52, vitesse: 0.02, coucher: 0.12 } as const;

/** Le soleil du matin, dans « Le ciel » : il sort de la mer de nuages après le premier cinquième et monte jusqu'au bout. */
export const SOLEIL = { x: 340, depart: 222, arrivee: HAUTEUR_DU_SOLEIL, rayon: 12, lueur: 72 } as const;

/** La hauteur du soleil à l'écran, en pixels entiers, quand la part `k` de « Le ciel » est passée. */
export function hauteurDuSoleil(k: number): number {
  const lever = Math.max(0, Math.min(1, (k - 0.2) / 0.8));
  return (SOLEIL.depart - Math.floor(lever * (SOLEIL.depart - SOLEIL.arrivee))) | 0;
}

/**
 * La neige qui tombe, en trois plans (comme src/gfx/neige.ts) : au loin, un pixel ; au milieu, deux ; devant la
 * navette, de petits cristaux. Elle glisse avec le décor, chaque plan à sa vitesse. Pas de neige au-dessus des nuages :
 * dans « Le ciel », elle cesse en cinq secondes.
 */
const NEIGE = [
  { nombre: 120, vyMin: 0.32, vyMax: 0.55, parallaxe: 0.25, balance: 3 },
  { nombre: 56, vyMin: 0.7, vyMax: 1.05, parallaxe: 0.7, balance: 6 },
  { nombre: 14, vyMin: 1.3, vyMax: 1.8, parallaxe: 1.5, balance: 10 },
] as const;
const FLOCONS_QUI_TOMBENT = NEIGE[0].nombre + NEIGE[1].nombre + NEIGE[2].nombre;
/** Combien il neige dans chaque temps (sur 1024). */
const NEIGE_PAR_TEMPS: Readonly<Record<Temps, number>> = { sortie: 700, sarre: 1024, sapins: 1024, ciel: 1024 };
/** Dans « Le ciel », la neige cesse en cinq secondes. */
const FIN_DE_LA_NEIGE = 250;
const TEINTES_DE_NEIGE = Int32Array.from(RAMPE_DE_NEIGE.map(mot));

/** Une lueur ronde (le soleil, la lune) : ses poids, de 0 à 256, sur un carré de côté 2r + 1. */
function lueurRonde(r: number, puissance: number): Int32Array {
  const cote = r * 2 + 1;
  const t = new Int32Array(cote * cote);
  for (let y = 0; y < cote; y++)
    for (let x = 0; x < cote; x++) {
      const d = Math.sqrt((x - r) ** 2 + (y - r) ** 2) / (r + 0.5);
      t[y * cote + x] = d >= 1 ? 0 : Math.round(256 * (1 - d) ** puissance);
    }
  return t;
}
const LUEUR_DU_SOLEIL = lueurRonde(SOLEIL.lueur, 2.2);
/** Le disque du soleil : sa part de chaque pixel (de 0 à 256), le bord adouci. */
const DISQUE_DU_SOLEIL = (() => {
  const r = SOLEIL.rayon;
  const cote = r * 2 + 3;
  const t = new Int32Array(cote * cote);
  for (let y = 0; y < cote; y++)
    for (let x = 0; x < cote; x++) {
      const d = Math.sqrt((x - r - 1) ** 2 + (y - r - 1) ** 2);
      t[y * cote + x] = Math.round(256 * Math.max(0, Math.min(1, r + 0.5 - d)));
    }
  return t;
})();
const LUEUR_DE_LA_LUNE = lueurRonde(48, 2);

/** Le chemin vu par le décor dans un temps (la sortie attend les barreaux). */
function distanceVue(temps: Temps, d: number): number {
  return temps === 'sortie' ? Math.max(0, d - ATTENTE_DE_LA_SORTIE) : d;
}

/** Le chemin du décor au bout d'un temps. */
function finDu(temps: Temps): number {
  return distanceVue(temps, DUREE[temps] * DEFILEMENT[temps]);
}

/** Un petit hachage d'entier, pour les places fixes (étoiles, flocons). */
function hache(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Fait tourner les teintes d'un cycle, d'après le pas. */
function tourner(b: { teintes: Int32Array; base: Int32Array }, c: Cycle, pas: number): void {
  const n = c.a - c.de + 1;
  const decale = Math.floor(pas / c.pas) % n;
  for (let i = 0; i < n; i++) b.teintes[c.de + i] = b.base[c.de + ((i + decale) % n)];
}

/**
 * Pose une bande à l'écran, entre les colonnes `x0` et `x1`. `o` : le décalage (la colonne de la bande au bord gauche).
 * Une bande qui se répète se raccorde ; une autre ne montre que ce qu'elle a.
 */
export function poserUneBande(pixels: Uint32Array, b: Bande, o: number, gauche: number, droite: number): void {
  const t = b.toile;
  const px = t.px;
  const l = t.l;
  const teintes = b.teintes;
  if (gauche < 0) gauche = 0;
  if (droite > W) droite = W;
  if (droite <= gauche) return;
  for (let y = 0; y < t.h; y++) {
    const yy = b.haut + y;
    if (yy < 0 || yy >= H) continue;
    const ligne = y * l;
    const base = yy * W;
    const x0 = gauche;
    const x1 = droite;
    if (b.repete) {
      let u = (((x0 + o) % l) + l) % l;
      for (let x = x0; x < x1; x++) {
        const k = px[ligne + u];
        if (k !== 0) pixels[base + x] = teintes[k];
        if (++u === l) u = 0;
      }
    } else {
      const debut = Math.max(x0, -o);
      const fin = Math.min(x1, l - o);
      for (let x = debut; x < fin; x++) {
        const k = px[ligne + x + o];
        if (k !== 0) pixels[base + x] = teintes[k];
      }
    }
  }
}

/** Pose une toile, son milieu en (cx, cy), retournée au besoin ; `blanc` : toute blanche (touchée). */
function poserLaToile(pixels: Uint32Array, t: Toile, teintes: Int32Array, cx: number, cy: number, miroir: boolean, blanc: boolean): void {
  const x0 = (cx - (t.l >> 1)) | 0;
  const y0 = (cy - (t.h >> 1)) | 0;
  for (let y = 0; y < t.h; y++) {
    const yy = y0 + y;
    if (yy < 0 || yy >= H) continue;
    const ligne = y * t.l;
    const base = yy * W;
    for (let x = 0; x < t.l; x++) {
      const xx = x0 + x;
      if (xx < 0 || xx >= W) continue;
      const k = t.px[ligne + (miroir ? t.l - 1 - x : x)];
      if (k !== 0) pixels[base + xx] = blanc ? BLANC : teintes[k];
    }
  }
}

const BLANC = mot('#eeeeff');
/** Les huit bits de l'opacité. */
const OPACITE = 255 << 24;

/** Ajoute de la lumière à un pixel (un effet : sans limite de couleurs). `n` de 0 à 256. */
function eclairer(pixels: Uint32Array, i: number, r: number, g: number, b: number, n: number): void {
  const c = pixels[i];
  const rr = Math.min(255, (c & 255) + ((r * n) >> 8));
  const gg = Math.min(255, ((c >>> 8) & 255) + ((g * n) >> 8));
  const bb = Math.min(255, ((c >>> 16) & 255) + ((b * n) >> 8));
  // L'opacité ne change pas : elle dit la sorte du pixel (`SORTES`).
  pixels[i] = (c & OPACITE) | (bb << 16) | (gg << 8) | rr;
}

/** Ce qui sort d'un bonbon qui éclate : des paillettes, des grains de sucre, des brins de bolduc. */
const PAILLETTES = 26;
const SUCRE = 10;
const MORCEAUX = PAILLETTES + SUCRE + 4;
const COULEURS_DES_PAILLETTES = Int32Array.of(mot('#ffd040'), mot('#e8f0ff'), mot('#ff70b0'), mot('#60e0ff'), mot('#70ff90'), mot('#ff4050'));
const GRAIN = mot('#eeeeff');
const GRAIN_OMBRE = mot('#aab4dc');
const BOLDUC = Int32Array.of(mot('#e02838'), mot('#ffc840'), mot('#30b050'));
const BOLDUC_CLAIR = Int32Array.of(mot('#ff8088'), mot('#fff0a0'), mot('#90f0a0'));

/** L'anneau du « pop » : ses points, calculés une fois. */
const ANNEAU = 16;
const COS_ANNEAU = Float64Array.from({ length: ANNEAU }, (_, k) => Math.cos((k * Math.PI * 2) / ANNEAU));
const SIN_ANNEAU = Float64Array.from({ length: ANNEAU }, (_, k) => Math.sin((k * Math.PI * 2) / ANNEAU));

/** Le halo d'une lampe : son rayon, et ses poids (de 0 à 256), doux jusqu'au bord. */
const RAYON_DU_HALO = 10;
const HALO_DE_LAMPE = (() => {
  const c = RAYON_DU_HALO;
  const cote = c * 2 + 1;
  const h = new Int32Array(cote * cote);
  for (let y = 0; y < cote; y++)
    for (let x = 0; x < cote; x++) {
      const d = Math.sqrt((x - c) ** 2 + (y - c) ** 2) / (c + 0.5);
      h[y * cote + x] = d >= 1 ? 0 : Math.round(256 * (1 - d) ** 2.2);
    }
  return h;
})();

/** Le halo d'une lampe : une lumière chaude et douce, qui se perd dans la nuit (un effet : sans limite de couleurs). */
function poserUnHalo(pixels: Uint32Array, x: number, y: number, force: number): void {
  const c = RAYON_DU_HALO;
  const cote = c * 2 + 1;
  for (let j = 0; j < cote; j++) {
    const yy = y - c + j;
    if (yy < 0 || yy >= H) continue;
    for (let i = 0; i < cote; i++) {
      const xx = x - c + i;
      if (xx < 0 || xx >= W) continue;
      const n = (HALO_DE_LAMPE[j * cote + i] * force) >> 8;
      if (n === 0) continue;
      // La lumière ajoutée, écrite ici plutôt que par `eclairer` : appelée d'ici, elle jetait de la mémoire.
      const p = yy * W + xx;
      const avant = pixels[p];
      const rr = Math.min(255, (avant & 255) + n);
      const gg = Math.min(255, ((avant >>> 8) & 255) + ((180 * n) >> 8));
      const bb = Math.min(255, ((avant >>> 16) & 255) + ((90 * n) >> 8));
      pixels[p] = (avant & OPACITE) | (bb << 16) | (gg << 8) | rr;
    }
  }
}

/** Ce qui passe devant la navette entre et sort à cette distance du bord de l'écran. */
const MARGE_DEVANT = 80;

/** Le premier plan du temps d'avant finit de passer pendant ces pas, au début d'un temps. */
const FIN_DE_L_ANCIEN = 300;

/**
 * Les teintes d'un voile, du haut de l'écran à son milieu, puis au bas (un effet : sans limite de couleurs).
 * La bourrasque, la nuit : du bleu sombre en haut à la neige qui luit en bas. Les nuages, au petit matin :
 * plus clairs en haut, où monte la navette, vers la lumière.
 */
const TEINTES_DU_VOILE: Readonly<Record<Voile, readonly [string, string, string]>> = {
  bourrasque: ['#2a2e5e', '#5a6498', '#a4b0dc'],
  nuages: ['#f4d0dc', '#c4a4cc', '#7e6eaa'],
};

/** Le relief du voile : de combien ses teintes s'éclaircissent ou s'assombrissent, au plus (ses teintes restent entre 10 et 245). */
const RELIEF_DU_VOILE = 10;

/** Le bruit qui donne au voile ses bancs : une table de 256 × 128, qui se raccorde sur ses bords. */
const L_BRUIT = 256;
const H_BRUIT = 128;

/** Les traits de neige que le vent couche, dans la bourrasque : leur nombre. */
const STRIES = 170;

/** Tout ce que le vol montre, dessiné une fois. */
export interface DessinsDuVol {
  decor: DecorDuVol;
  devant: PremierPlanDuVol;
  lutins: LutinsDuVol;
  navette: NavetteEnImages;
  etranges: ReturnType<typeof etrangesEnImages>;
}

/** Les dessins du vol, faits par morceaux : ils se préparent pendant la notice (src/core/preparation.ts). */
export function* dessinsDuVol(images: NavetteEnImages | null = null, autres: ImagesDuVol | null = null): Travail<DessinsDuVol> {
  const decor = yield* decorParMorceaux();
  if (autres?.decor) decorEnImages(decor, autres.decor);
  yield;
  const devant = premierPlanDuVol();
  if (autres?.devant) premierPlanEnImages(devant, autres.devant);
  yield;
  const lutins = lutinsDuVol();
  yield;
  if (autres?.lutins) lutinsEnImages(lutins, autres.lutins);
  if (autres?.grande) grandeEnImages(lutins, autres.grande);
  yield;
  const navette = images ?? calculerLaNavette();
  yield;
  return { decor, devant, lutins, navette, etranges: autres?.etranges ? etrangesEnImages(autres.etranges) : {} };
}

/** Le halo d'une boule de lumière : 9 × 9 poids, de 0 à 256. */
const HALO = (() => {
  const h = new Int32Array(81);
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 9; x++) {
      const d = Math.sqrt((x - 4) ** 2 + (y - 4) ** 2);
      h[y * 9 + x] = Math.max(0, Math.round(256 * (1 - d / 4.6) ** 2));
    }
  return h;
})();

export class RenduDuVol {
  readonly decor: DecorDuVol;
  /** Ce qui passe devant la navette, plus vite que tout le décor. */
  readonly devant: PremierPlanDuVol;
  readonly lutins: LutinsDuVol;
  /** Les poses de la navette : ses images, ou sinon la navette calculée. */
  readonly navette: NavetteEnImages;
  /** Les choses étranges dont l'image est là, et leur passage (dans l'ordre de `PASSAGES_ETRANGES`). */
  private readonly etranges: Partial<Record<NomEtrange, ChoseEtrange>>;
  private readonly passages: { chose: ChoseEtrange; p: (typeof PASSAGES_ETRANGES)[number] }[] = [];
  /** Le chemin fait par le décor avant chaque temps (la lune et la neige continuent d'un temps à l'autre). */
  private readonly cheminAvant = new Float64Array(LES_TEMPS.length);
  /** La part du pas suivant déjà écoulée, pour l'image en cours (de 0 à 1), et le chemin vu par le décor. */
  private fraction = 0.5;
  private d = 0.5;
  /** Le chemin du décor dans chaque temps, en entier, calculé une fois (une fonction qui rend un nombre à virgule, appelée à chaque image, jetterait de la mémoire). */
  private readonly fins = new Int32Array(LES_TEMPS.length);
  /** Les flocons qui tombent : leur place de départ, leur vitesse, leur balancement, leur seuil (tirés une fois). */
  private readonly neige = {
    x: new Int16Array(FLOCONS_QUI_TOMBENT),
    y: new Int16Array(FLOCONS_QUI_TOMBENT),
    vy: new Float32Array(FLOCONS_QUI_TOMBENT),
    phase: new Float32Array(FLOCONS_QUI_TOMBENT),
    seuil: new Int16Array(FLOCONS_QUI_TOMBENT),
    plan: new Uint8Array(FLOCONS_QUI_TOMBENT),
  };
  /** Les lampes de l'image en cours (x, y, force), dont le halo se pose après leur plan. */
  private readonly lampes = new Int32Array(3 * 32);
  private nLampes = 0;
  /** Les lignes du ciel, refaites à chaque image. */
  private readonly lignes = new Int32Array(H);
  private readonly etoiles = new Int32Array(ETOILES * 2);
  /** Le décalage de chaque bande, au début de chaque temps (la sortie et la Sarre se suivent sans couture). */
  private readonly phases: Map<Bande, number>[] = [];
  /** Le temps vu à l'image d'avant, et le décor d'avant qui sort par la gauche. */
  private tempsVu: Temps;
  private reprisesVues: number;
  private ancien: Temps | null = null;
  /** On vient du temps d'avant, sans reprise : le voile qui l'a fermé se lève sur celui-ci. */
  private suite = false;
  /** Le voile de l'image en cours, et sa force (0 à 1024). */
  private voile: Voile | null = null;
  private forceVoile = 0;
  /** L'image est pour la puce graphique : la sorte de chaque pixel y est notée (`SORTES`), et la fin reste à faire. */
  private pourLaPuce = false;
  private readonly bruit = bruitDuVoile();
  /** Les teintes de chaque voile, ligne par ligne, calculées une fois. */
  private readonly lignesDuVoile: Record<Voile, Int32Array> = { bourrasque: lignesDuVoile('bourrasque'), nuages: lignesDuVoile('nuages') };
  /** Les traits de neige de la bourrasque : leur place, leur vitesse, leur longueur, leur seuil (tirés une fois). */
  private readonly stries = {
    x: new Int16Array(STRIES),
    y: new Int16Array(STRIES),
    vx: new Float32Array(STRIES),
    vy: new Float32Array(STRIES),
    long: new Uint8Array(STRIES),
    seuil: new Int16Array(STRIES),
  };
  /** Les teintes d'un objet du premier plan, voilées : refaites à chaque objet, sans créer de tableau. */
  private readonly teintesVoilees = new Int32Array(1024);
  /** Le ciel d'où l'on vient, au début du temps. */
  private cielDeDepart: Ciel = { ...CIELS.ville };
  private readonly cielEnCours: Ciel = { ...CIELS.ville };

  constructor(
    private readonly etat: EtatDuVol,
    images: NavetteEnImages | null = null,
    autres: ImagesDuVol | null = null,
    /** Les dessins du vol, s'ils sont déjà faits (`dessinsDuVol`, par morceaux). */
    dessins: DessinsDuVol = dUnTrait(dessinsDuVol(images, autres)),
  ) {
    this.decor = dessins.decor;
    this.devant = dessins.devant;
    this.lutins = dessins.lutins;
    this.navette = dessins.navette;
    this.etranges = dessins.etranges;
    for (const p of PASSAGES_ETRANGES) {
      const chose = this.etranges[p.nom];
      if (chose) this.passages.push({ chose, p });
    }
    for (let r = 0; r < LES_TEMPS.length; r++) this.fins[r] = Math.floor(finDu(LES_TEMPS[r]));
    for (let r = 1; r < LES_TEMPS.length; r++) this.cheminAvant[r] = this.cheminAvant[r - 1] + this.fins[r - 1];
    let i = 0;
    for (let plan = 0; plan < NEIGE.length; plan++)
      for (let k = 0; k < NEIGE[plan].nombre; k++, i++) {
        const h = hache(etat.graine * 7717 + i * 31 + 5);
        const h2 = hache(h + 11);
        this.neige.x[i] = h % W;
        this.neige.y[i] = (h >>> 9) % H;
        this.neige.vy[i] = NEIGE[plan].vyMin + ((h2 & 1023) / 1024) * (NEIGE[plan].vyMax - NEIGE[plan].vyMin);
        this.neige.phase[i] = ((h2 >>> 10) & 1023) / 163;
        this.neige.seuil[i] = (h2 >>> 20) & 1023;
        this.neige.plan[i] = plan;
      }
    for (let i = 0; i < STRIES; i++) {
      const h = hache(etat.graine * 4253 + i * 17 + 3);
      const h2 = hache(h + 29);
      this.stries.x[i] = h % W;
      this.stries.y[i] = (h >>> 9) % H;
      this.stries.vx[i] = 5 + ((h2 & 1023) / 1024) * 6;
      this.stries.vy[i] = 1.2 + (((h2 >>> 10) & 1023) / 1024) * 1.4;
      this.stries.long[i] = 3 + ((h2 >>> 20) & 3);
      this.stries.seuil[i] = (h >>> 21) & 1023;
    }
    for (let i = 0; i < ETOILES; i++) {
      this.etoiles[i * 2] = hache(i * 2 + 1) % W;
      this.etoiles[i * 2 + 1] = hache(i * 2 + 2) % 120;
    }
    // Les phases : une bande déjà vue au temps d'avant continue ; une nouvelle commence où elle veut (le voile la cache).
    for (let r = 0; r < LES_TEMPS.length; r++) {
      const temps = LES_TEMPS[r];
      const m = new Map<Bande, number>();
      const avant = r > 0 ? this.phases[r - 1] : null;
      for (const b of this.decor[temps]) {
        const vue = avant?.get(b);
        m.set(b, vue !== undefined ? vue + Math.floor(finDu(LES_TEMPS[r - 1]) * b.vitesse) : b.repete ? -W : 0);
      }
      this.phases.push(m);
    }
    this.tempsVu = etat.temps;
    this.reprisesVues = etat.reprises;
    this.cielDeDepart = this.cielCible(etat.temps, 0);
  }

  /** Le ciel qu'un temps vise, à son pas `p`. */
  private cielCible(temps: Temps, p: number): Ciel {
    if (temps === 'sortie' || temps === 'sarre') return CIELS.ville;
    if (temps === 'sapins') return CIELS.foret;
    // « Le ciel » : le violet, puis le rose à mi-chemin, puis le bleu clair.
    const k = p / DUREE.ciel;
    const sortie = this.cielEnCours;
    if (k < 0.45) melerLesCiels(CIELS.violet, CIELS.rose, Math.round((k / 0.45) * 1024), sortie);
    else melerLesCiels(CIELS.rose, CIELS.clair, Math.round(Math.min(1, (k - 0.45) / 0.45) * 1024), sortie);
    return sortie;
  }

  /**
   * `pourLaPuce` : l'image que l'effet de la puce graphique éclaire (src/gpu/vol/), dans « Le ciel ». La même, avec la sorte de
   * chaque pixel, et sans ce que l'effet fait lui-même à la fin : la navette qui s'en va, les lueurs, le blanc.
   */
  dessiner(pixels: Uint32Array, fraction = 0, pourLaPuce = false): void {
    const e = this.etat;
    if (pourLaPuce !== this.pourLaPuce) this.noterLesSortes(pourLaPuce);
    this.suivreLesTemps();
    this.dessinerLeCiel(pixels);
    // La fraction et le chemin du décor se gardent dans des champs, calculés ici une fois : un nombre à virgule
    // rendu par une petite fonction, ou passé en argument, jetterait de la mémoire à chaque image.
    this.fraction = fraction;
    const brut = e.distance + fraction * DEFILEMENT[e.temps];
    this.d = e.temps === 'sortie' ? Math.max(0, brut - ATTENTE_DE_LA_SORTIE) : brut;
    this.voile = voileDu(e.temps, e.pasDuTemps, this.suite);
    this.forceVoile = forceDuVoile(e.temps, e.pasDuTemps, this.suite);
    this.dessinerLeLointain(pixels);
    this.dessinerLeDecor(pixels);
    this.poserLesHalos(pixels);
    if (this.forceVoile > 0) this.voiler(pixels);
    this.dessinerLaNeige(pixels, false);
    for (const t of e.tirs) if (t.actif) this.dessinerUnTir(pixels, t.x | 0, t.y | 0);
    for (let i = 0; i < e.ennemis.length; i++) if (e.ennemis[i].actif) this.dessinerUnEnnemi(pixels, e.ennemis[i], i);
    if (!pourLaPuce || e.mode !== 'fini') this.dessinerLaNavette(pixels, fraction);
    if (e.temps === 'sortie') this.dessinerLesBarreaux(pixels);
    this.dessinerLePremierPlan(pixels);
    this.poserLesHalos(pixels);
    this.dessinerLaNeige(pixels, true);
    this.dessinerLesAiles(pixels);
    // La fin : le soleil s'embrase en or, la navette entre dans la lumière, et tout devient blanc (fragment S6).
    if (e.mode === 'fini' && !pourLaPuce) {
      const k = Math.min(256, (((e.pasDuTemps - DUREE.ciel) * 256) / FIN_EN_BLANC) | 0);
      this.poserUneLueur(pixels, LUEUR_DU_SOLEIL, SOLEIL.lueur, SOLEIL.x, SOLEIL.arrivee, 255, 224, 128, Math.min(255, 90 + ((k * 165) >> 8)));
      this.poserUneLueur(pixels, LUEUR_DU_SOLEIL, SOLEIL.lueur, Math.round(e.navette.x), Math.round(e.navette.y), 255, 240, 176, Math.min(255, 50 + ((k * 140) >> 8)));
      this.blanchir(pixels, k);
    }
  }

  /** Note la sorte de chaque plan du ciel dans l'opacité de ses teintes, ou les rend opaques. */
  private noterLesSortes(oui: boolean): void {
    this.pourLaPuce = oui;
    const noter = (teintes: Int32Array, sorte: number) => {
      for (let i = 1; i < teintes.length; i++) teintes[i] = (teintes[i] & ~OPACITE) | ((oui ? sorte : SORTES.devant) << 24);
    };
    const plans = [SORTES.nuees, SORTES.merLoin, SORTES.merMilieu, SORTES.merPres];
    this.decor.ciel.forEach((b, i) => {
      noter(b.teintes, plans[i]);
      noter(b.base, plans[i]);
    });
    for (const { chose, p } of this.passages) if (p.temps === 'ciel') noter(chose.teintes, p.apres === 'nuees' ? SORTES.enLAir : SORTES.choses);
    if (this.etranges.lune) noter(this.etranges.lune.teintes, SORTES.ciel);
  }

  /** L'image de la navette en ce moment : sa pose. */
  poseEnCours(): PoseDeLaNavette {
    const n = this.etat.navette;
    return imageDeLaPose(this.navette, poseDe(n), n.roulis, n.angle);
  }

  /** Mêle toute l'image au blanc chaud du soleil (#fff8ec), de `k` sur 256 (un effet : sans limite de couleurs). */
  private blanchir(pixels: Uint32Array, k: number): void {
    if (k <= 0) return;
    const r = 255 * k;
    const g = 248 * k;
    const b = 236 * k;
    const garde = 256 - k;
    for (let i = 0; i < pixels.length; i++) {
      const c = pixels[i];
      const rr = ((c & 255) * garde + r) >> 8;
      const gg = (((c >>> 8) & 255) * garde + g) >> 8;
      const bb = (((c >>> 16) & 255) * garde + b) >> 8;
      pixels[i] = (255 << 24) | (bb << 16) | (gg << 8) | rr;
    }
  }

  /**
   * Un nouveau temps : si l'on vient du temps d'avant, sans reprise, le voile se lève sur lui, et le premier plan
   * d'avant finit de passer.
   */
  private suivreLesTemps(): void {
    const e = this.etat;
    if (e.temps !== this.tempsVu) {
      const suite = rangDu(e.temps) === rangDu(this.tempsVu) + 1;
      this.ancien = suite ? this.tempsVu : null;
      this.suite = suite;
      // Le ciel repart de celui qu'on voyait.
      this.cielDeDepart = { ...this.cielCible(this.tempsVu, DUREE[this.tempsVu]) };
      if (!suite) this.cielDeDepart = { ...this.cielCible(e.temps, 0) };
      this.tempsVu = e.temps;
    }
    if (e.reprises !== this.reprisesVues) {
      this.reprisesVues = e.reprises;
      this.ancien = null;
      this.suite = false;
    }
    if (e.pasDuTemps >= FIN_DE_L_ANCIEN) this.ancien = null;
  }

  private dessinerLeCiel(pixels: Uint32Array): void {
    const e = this.etat;
    const depart = this.cielDeDepart;
    const cible = this.cielCible(e.temps, e.pasDuTemps);
    const n = Math.min(1024, ((e.pasDuTemps * 1024) / TRANSITION) | 0);
    const haut = entreDose(depart.haut, cible.haut, n);
    const milieu = entreDose(depart.milieu, cible.milieu, n);
    const bas = entreDose(depart.bas, cible.bas, n);
    const etoiles = depart.etoiles + (cible.etoiles - depart.etoiles) * (n / 1024);
    for (let y = 0; y < H; y++) {
      const c = y < MILIEU_DU_CIEL ? entreDose(haut, milieu, ((y * 1024) / MILIEU_DU_CIEL) | 0) : entreDose(milieu, bas, Math.min(1024, (((y - MILIEU_DU_CIEL) * 1024) / (H_RIVIERE - MILIEU_DU_CIEL)) | 0));
      this.lignes[y] = c;
      pixels.fill(this.pourLaPuce ? c & ~OPACITE : c, y * W, y * W + W);
    }
    // Les étoiles : les plus vives d'abord ; elles s'éteignent avec le jour. Certaines scintillent.
    const nb = (ETOILES * etoiles) | 0;
    for (let i = 0; i < nb; i++) {
      const x = this.etoiles[i * 2];
      const y = this.etoiles[i * 2 + 1];
      const scintille = (hache(i + (e.pas >> 3)) & 15) === 0;
      eclairer(pixels, y * W + x, 200, 200, 230, scintille ? 90 : i % 3 === 0 ? 220 : 130);
    }
  }

  private dessinerLeDecor(pixels: Uint32Array): void {
    const e = this.etat;
    const rang = rangDu(e.temps);
    const phases = this.phases[rang];
    const d = this.d;
    // Le chemin en 256es de pixel, un entier : un nombre à virgule passé d'une fonction à l'autre jetterait de la mémoire.
    const d256 = (d * 256) | 0;
    const bandes = this.decor[e.temps];
    for (let i = 0; i < bandes.length; i++) {
      const b = bandes[i];
      for (const c of b.cycles) tourner(b, c, e.pas);
      const o = (Math.floor(d * b.vitesse) + (phases.get(b) ?? 0)) | 0;
      this.poserAvecSesLueurs(pixels, b, o);
      // Le sapin suspendu passe au-dessus de la Sarre, derrière les toits les plus proches.
      if (e.temps === 'sarre' && b.nom === 'toits') this.uneFois(pixels, this.lutins.sapinSuspendu, UNE_FOIS.sapin, d256, 0);
      if (e.temps === 'sarre' && b.nom === 'riviere') this.uneFois(pixels, this.lutins.bouteille, UNE_FOIS.bouteille, d256, (e.pas >> 4) & 1);
      if (this.passages.length > 0) this.dessinerLesEtranges(pixels, b.nom, d256);
    }
    // Ce qui n'était qu'au temps d'avant et ne se répète pas (le mur de la sortie, sa fenêtre, son pont) finit de passer.
    // Les autres bandes ont changé sous le voile, ou continuent (la sortie et la Sarre partagent les leurs).
    const ancien = this.ancien;
    if (!ancien) return;
    const bandesAvant = this.decor[ancien];
    const phasesAvant = this.phases[rangDu(ancien)];
    const finAvant = this.fins[rangDu(ancien)];
    for (let i = bandes.length; i < bandesAvant.length; i++) {
      const v = bandesAvant[i];
      if (v.repete) continue;
      const ov = (Math.floor((finAvant + d) * v.vitesse) + (phasesAvant.get(v) ?? 0)) | 0;
      poserUneBande(pixels, v, ov, 0, W);
    }
  }

  /**
   * Le voile entre deux temps (`voile.ts`) : il mêle le décor, déjà posé, aux teintes du voile, par bancs qui dérivent ;
   * à sa pleine force, il couvre tout. Dans la bourrasque, le vent couche des traits de neige par-dessus.
   * Un effet : sans limite de couleurs. La navette, les tirs et les ennemis passent devant.
   */
  private voiler(pixels: Uint32Array): void {
    const voile = this.voile;
    if (!voile) return;
    const e = this.etat;
    const v = this.forceVoile;
    const lignes = this.lignesDuVoile[voile];
    const bruit = this.bruit;
    // Les bancs : un peu de bruit à mi-force, rien aux deux bouts (le voile y est nul, ou entier).
    const k = (v * (1024 - v)) >> 10;
    // La dérive des bancs : la bourrasque file vers la gauche et tombe ; les nuages descendent (la navette monte).
    const t = e.pas;
    const ox = voile === 'bourrasque' ? (t * 7) & (L_BRUIT - 1) : ((this.cheminAvant[rangDu(e.temps)] + this.d) | 0) & (L_BRUIT - 1);
    const oy = voile === 'bourrasque' ? (H_BRUIT * 64 - t * 2) & (H_BRUIT - 1) : (H_BRUIT * 64 - t * 3) & (H_BRUIT - 1);
    for (let y = 0; y < H; y++) {
      const c = lignes[y];
      const cr = c & 255;
      const cg = (c >>> 8) & 255;
      const cb = (c >>> 16) & 255;
      const rangee = ((y + oy) & (H_BRUIT - 1)) * L_BRUIT;
      const base = y * W;
      for (let x = 0; x < W; x++) {
        const n = bruit[rangee + ((x + ox) & (L_BRUIT - 1))] - 128;
        let o = v + ((k * n) >> 6);
        if (o <= 0) continue;
        if (o > 1024) o = 1024;
        // Le voile lui-même a du relief : plus clair où il est épais. Même entier, il bouge (la bourrasque, les nuages).
        const relief = (n * RELIEF_DU_VOILE) >> 7;
        const i = base + x;
        const p = pixels[i];
        const pr = p & 255;
        const pg = (p >>> 8) & 255;
        const pb = (p >>> 16) & 255;
        pixels[i] = (255 << 24) | ((pb + (((cb + relief - pb) * o) >> 10)) << 16) | ((pg + (((cg + relief - pg) * o) >> 10)) << 8) | (pr + (((cr + relief - pr) * o) >> 10));
      }
    }
    if (voile !== 'bourrasque') return;
    // Les traits de neige : plus nombreux à mesure que la bourrasque forcit ; chacun traîne derrière lui un peu de lumière.
    const temps = e.pas + this.fraction;
    const s = this.stries;
    for (let i = 0; i < STRIES; i++) {
      if (s.seuil[i] >= v) continue;
      let x = (s.x[i] - Math.floor(temps * s.vx[i])) % W;
      if (x < 0) x += W;
      const y = (s.y[i] + Math.floor(temps * s.vy[i])) % H;
      const pente = s.vy[i] / s.vx[i];
      const n = s.long[i];
      for (let j = 0; j < n; j++) {
        const xx = x + j;
        const yy = (y - j * pente) | 0;
        if (xx >= W || yy < 0) break;
        const p = yy * W + xx;
        const c = pixels[p];
        const plus = 110 - j * 22;
        const rr = Math.min(255, (c & 255) + plus);
        const gg = Math.min(255, ((c >>> 8) & 255) + plus);
        const bb = Math.min(255, ((c >>> 16) & 255) + plus + 10);
        pixels[p] = (255 << 24) | (bb << 16) | (gg << 8) | rr;
      }
    }
  }

  /** Les choses étranges qui passent devant la bande `nom`, dans le temps en cours. `d256` : le chemin, en 256es de pixel. */
  private dessinerLesEtranges(pixels: Uint32Array, nom: string, d256: number): void {
    const temps = this.etat.temps;
    const fin = this.fins[rangDu(temps)];
    const d = d256 / 256;
    for (let i = 0; i < this.passages.length; i++) {
      const { chose, p } = this.passages[i];
      if (p.temps !== temps || p.apres !== nom) continue;
      // Le chemin fait depuis son entrée, par le bord droit.
      const parcouru = d - p.entre * fin;
      if (parcouru < 0) continue;
      const t = chose.toile;
      const x = (W + (t.l >> 1) - Math.floor(parcouru * p.vitesse)) | 0;
      if (x < -(t.l >> 1)) continue;
      const y = (p.pied - (t.h >> 1) - Math.floor(parcouru * p.monte)) | 0;
      poserLaToile(pixels, t, chose.teintes, x, y, false, false);
      const x0 = x - (t.l >> 1);
      const y0 = y - (t.h >> 1);
      for (let k = 0; k < chose.lampes.length; k += 2) this.noterUneLampe((x0 + chose.lampes[k]) | 0, (y0 + chose.lampes[k + 1]) | 0, 90);
    }
  }

  /**
   * Le plus lointain, derrière tout le décor : la lune, qui suit l'enfant toute la nuit et se couche au matin ;
   * dans « Le ciel », le soleil qui sort de la mer de nuages.
   */
  private dessinerLeLointain(pixels: Uint32Array): void {
    const e = this.etat;
    const fraction = this.fraction;
    const d = this.d;
    const rang = rangDu(e.temps);
    if (e.temps === 'ciel') {
      const k = (e.pasDuTemps + fraction) / DUREE.ciel;
      const force = Math.max(0, Math.min(256, ((k - 0.12) * 1024) | 0));
      const y = hauteurDuSoleil(k);
      if (force > 0) this.poserLeSoleil(pixels, SOLEIL.x, y, force);
    }
    const lune = this.etranges.lune;
    if (!lune) return;
    const chemin = this.cheminAvant[rang] + d;
    const x = (LUNE.x - Math.floor(chemin * LUNE.vitesse)) | 0;
    const y = (e.temps === 'ciel' ? LUNE.y + Math.floor(d * LUNE.coucher) : LUNE.y) | 0;
    if (y - (lune.toile.h >> 1) >= H_RIVIERE) return;
    // Un voile de brume autour d'elle, la nuit seulement.
    if (e.temps !== 'ciel') this.poserUneLueur(pixels, LUEUR_DE_LA_LUNE, 48, x, y, 150, 160, 210, 70);
    poserLaToile(pixels, lune.toile, lune.teintes, x, y, false, false);
  }

  /** Une lueur ronde ajoutée au ciel (un effet : sans limite de couleurs). `force` de 0 à 256. */
  private poserUneLueur(pixels: Uint32Array, table: Int32Array, r: number, cx: number, cy: number, rr: number, gg: number, bb: number, force: number): void {
    const cote = r * 2 + 1;
    for (let j = 0; j < cote; j++) {
      const y = cy - r + j;
      if (y < 0 || y >= H) continue;
      for (let i = 0; i < cote; i++) {
        const x = cx - r + i;
        if (x < 0 || x >= W) continue;
        const n = (table[j * cote + i] * force) >> 8;
        if (n === 0) continue;
        const p = y * W + x;
        const c = pixels[p];
        const r2 = Math.min(255, (c & 255) + ((rr * n) >> 8));
        const g2 = Math.min(255, ((c >>> 8) & 255) + ((gg * n) >> 8));
        const b2 = Math.min(255, ((c >>> 16) & 255) + ((bb * n) >> 8));
        pixels[p] = (c & OPACITE) | (b2 << 16) | (g2 << 8) | r2;
      }
    }
  }

  /** Le soleil : une grande lueur chaude, puis son disque, presque blanc, le bord adouci. */
  private poserLeSoleil(pixels: Uint32Array, cx: number, cy: number, force: number): void {
    this.poserUneLueur(pixels, LUEUR_DU_SOLEIL, SOLEIL.lueur, cx, cy, 255, 190, 130, (force * 150) >> 8);
    const r = SOLEIL.rayon + 1;
    const cote = r * 2 + 1;
    for (let j = 0; j < cote; j++) {
      const y = cy - r + j;
      if (y < 0 || y >= H) continue;
      for (let i = 0; i < cote; i++) {
        const x = cx - r + i;
        if (x < 0 || x >= W) continue;
        const m = (DISQUE_DU_SOLEIL[j * cote + i] * force) >> 8;
        if (m === 0) continue;
        const p = y * W + x;
        const c = pixels[p];
        // Vers le blanc chaud du soleil (#fff4d8), selon sa part du pixel.
        const r2 = ((c & 255) * (256 - m) + 255 * m) >> 8;
        const g2 = ((((c >>> 8) & 255) * (256 - m)) + 244 * m) >> 8;
        const b2 = ((((c >>> 16) & 255) * (256 - m)) + 216 * m) >> 8;
        pixels[p] = (c & OPACITE) | (b2 << 16) | (g2 << 8) | r2;
      }
    }
  }

  /**
   * La neige qui tombe : les deux plans du fond derrière la navette, les cristaux devant (`devant`).
   * Les flocons glissent avec le décor (le chemin de tout le vol : rien ne saute d'un temps à l'autre).
   */
  private dessinerLaNeige(pixels: Uint32Array, devant: boolean): void {
    const e = this.etat;
    const fraction = this.fraction;
    let presence = NEIGE_PAR_TEMPS[e.temps];
    if (e.temps === 'ciel') presence = Math.max(0, ((1024 * (FIN_DE_LA_NEIGE - e.pasDuTemps)) / FIN_DE_LA_NEIGE) | 0);
    if (presence <= 0) return;
    const d = this.d;
    const chemin = this.cheminAvant[rangDu(e.temps)] + d;
    const t = e.pas + fraction;
    const n = this.neige;
    const loin = TEINTES_DE_NEIGE[1];
    const milieu = TEINTES_DE_NEIGE[2];
    const pres = TEINTES_DE_NEIGE[3];
    const ombre = TEINTES_DE_NEIGE[0];
    for (let i = 0; i < FLOCONS_QUI_TOMBENT; i++) {
      const plan = n.plan[i];
      if ((plan === 2) !== devant || n.seuil[i] >= presence) continue;
      const cfg = NEIGE[plan];
      const balance = Math.sin(t * 0.03 + n.phase[i]) * cfg.balance;
      let x = (n.x[i] - Math.floor(chemin * cfg.parallaxe) + Math.floor(balance)) % W;
      if (x < 0) x += W;
      const y = (n.y[i] + Math.floor(t * n.vy[i])) % H;
      const p = y * W + x;
      if (plan === 0) {
        // Une lumière ajoutée, écrite ici : appelée d'ici, `eclairer` jetait de la mémoire.
        const c = pixels[p];
        const rr = Math.min(255, (c & 255) + 75);
        const gg = Math.min(255, ((c >>> 8) & 255) + 80);
        const bb = Math.min(255, ((c >>> 16) & 255) + 98);
        pixels[p] = (255 << 24) | (bb << 16) | (gg << 8) | rr;
      } else if (plan === 1) {
        pixels[p] = milieu;
        if (y + 1 < H) pixels[p + W] = loin;
      } else {
        // Un petit cristal : le cœur et ses quatre branches.
        pixels[p] = pres;
        if (x > 0) pixels[p - 1] = milieu;
        if (x < W - 1) pixels[p + 1] = milieu;
        if (y > 0) pixels[p - W] = milieu;
        if (y < H - 1) pixels[p + W] = ombre;
      }
    }
  }

  /** Ce qui passe une fois : sa place dans son plan, au-delà du bord droit au début du temps (`d256` : le chemin, en 256es de pixel). */
  private uneFois(pixels: Uint32Array, l: Lutin, ou: { x: number; y: number; vitesse: number }, d256: number, dy: number): void {
    const x = (W + ou.x - Math.floor((d256 * ou.vitesse) / 256)) | 0;
    if (x < -l.toile.l || x > W + l.toile.l) return;
    if (l.base) tourner(l as { teintes: Int32Array; base: Int32Array }, GUIRLANDES, this.etat.pas);
    poserLaToile(pixels, l.toile, l.teintes, x, ou.y + dy, false, false);
  }

  /** Pose une bande sur tout l'écran, puis le halo de ses lampes allumées. */
  /** Note une lampe : son halo se pose plus tard, avec les autres (`poserLesHalos`). */
  private noterUneLampe(x: number, y: number, force: number): void {
    const n = this.nLampes;
    if (n * 3 >= this.lampes.length) return;
    this.lampes[n * 3] = x;
    this.lampes[n * 3 + 1] = y;
    this.lampes[n * 3 + 2] = force;
    this.nLampes = n + 1;
  }

  /** Pose les halos des lampes notées, puis les oublie. */
  private poserLesHalos(pixels: Uint32Array): void {
    const l = this.lampes;
    for (let k = 0; k < this.nLampes; k++) poserUnHalo(pixels, l[k * 3], l[k * 3 + 1], l[k * 3 + 2]);
    this.nLampes = 0;
  }

  private poserAvecSesLueurs(pixels: Uint32Array, b: Bande, o: number): void {
    poserUneBande(pixels, b, o, 0, W);
    const lueurs = b.lueurs;
    if (!lueurs) return;
    const l = b.toile.l;
    for (let k = 0; k < lueurs.length; k += 2) {
      // La lampe, à chaque fois qu'elle revient dans l'écran (la bande se répète).
      // `| 0` : un reste peut valoir −0, un nombre à virgule pour le moteur, qui jetterait de la mémoire à chaque appel.
      const x = ((((lueurs[k] - o) % l) + l) % l) | 0;
      const y = (b.haut + lueurs[k + 1]) | 0;
      if (x - l > -RAYON_DU_HALO) this.noterUneLampe(x - l, y, 70);
      if (x < W + RAYON_DU_HALO) this.noterUneLampe(x, y, 70);
      if (x + l < W + RAYON_DU_HALO) this.noterUneLampe(x + l, y, 70);
    }
  }

  /**
   * Le premier plan : des objets qui passent devant la navette, plus vite que tout le décor (le lampadaire, les lampions,
   * la branche ; dans les sapins, les rameaux et la lanterne). Quand un temps commence, ceux de l'ancien finissent de passer.
   */
  private dessinerLePremierPlan(pixels: Uint32Array): void {
    const e = this.etat;
    const d = this.d;
    // Des entiers seulement, d'une fonction à l'autre : un nombre à virgule passé en argument jetterait de la mémoire.
    const pp = this.devant[e.temps];
    if (pp) this.poserLePremierPlan(pixels, pp, Math.floor(d * pp.vitesse) | 0, -1, rangDu(e.temps));
    const ancien = this.ancien;
    if (ancien) {
      const v = this.devant[ancien];
      const fin = this.fins[rangDu(ancien)];
      if (v) this.poserLePremierPlan(pixels, v, Math.floor((fin + d) * v.vitesse) | 0, Math.floor(fin * v.vitesse) | 0, rangDu(ancien));
    }
  }

  /**
   * Pose les objets d'un premier plan qui a parcouru `fi` pixels. Une place tous les `ecart` pixels, décalée au hasard
   * (le hasard fixe de sa place : le même vol montre les mêmes objets), une sur quatre vide.
   * `limite` (si positive) : le chemin au bout du temps ; les places qui n'étaient pas encore entrées restent vides.
   */
  private poserLePremierPlan(pixels: Uint32Array, pp: PremierPlan, fi: number, limite: number, graine: number): void {
    const ecart = pp.ecart;
    const premier = Math.max(pp.debut, Math.floor((fi - W - 2 * MARGE_DEVANT - ecart) / ecart));
    const dernier = Math.floor(fi / ecart) + 1;
    for (let s = premier; s <= dernier; s++) {
      const h = hache(s * 7919 + graine * 104729 + 17);
      if ((h & 3) === 0) continue;
      const decale = (h >>> 12) % (ecart >> 1);
      if (limite >= 0 && s * ecart + decale > limite) continue;
      const x = W + MARGE_DEVANT + s * ecart + decale - fi;
      if (x < -MARGE_DEVANT || x > W + MARGE_DEVANT) continue;
      const o = pp.objets[(h >>> 2) % pp.objets.length];
      const t = o.toile;
      // Un peu plus haut ou plus bas d'une fois à l'autre ; parfois retourné.
      const monte = (h >>> 20) & 7;
      const y = o.bord === 'haut' ? (t.h >> 1) - monte : H - (t.h >> 1) + monte;
      const miroir = (h & 0x8000000) !== 0;
      // Dans le voile, l'objet s'y fond aussi : ses teintes vont vers celle du voile à sa hauteur, et ses lampes pâlissent.
      const v = this.forceVoile;
      if (v >= 1024) continue;
      poserLaToile(pixels, t, v > 0 ? this.voilees(o.teintes, y) : o.teintes, x, y, miroir, false);
      const x0 = x - (t.l >> 1);
      const y0 = y - (t.h >> 1);
      const force = (120 * (1024 - v)) >> 10;
      for (let k = 0; k < o.lueurs.length; k += 2) {
        const lx = miroir ? t.l - 1 - o.lueurs[k] : o.lueurs[k];
        this.noterUneLampe(x0 + lx, y0 + o.lueurs[k + 1], force);
      }
    }
  }

  /** Les teintes `t`, mêlées à celle du voile à la ligne `y` selon sa force, dans `teintesVoilees` (rien n'est créé). */
  private voilees(t: Int32Array, y: number): Int32Array {
    const voile = this.voile;
    const sortie = this.teintesVoilees;
    if (!voile) return t;
    const c = this.lignesDuVoile[voile][Math.max(0, Math.min(H - 1, y))];
    const n = Math.min(t.length, sortie.length);
    for (let i = 0; i < n; i++) sortie[i] = entreDose(t[i], c, this.forceVoile);
    return sortie;
  }

  /** Une boule de lumière orange : un cœur clair, un halo chaud. */
  private dessinerUnTir(pixels: Uint32Array, x: number, y: number): void {
    for (let j = 0; j < 9; j++) {
      const yy = y - 4 + j;
      if (yy < 0 || yy >= H) continue;
      for (let i = 0; i < 9; i++) {
        const xx = x - 4 + i;
        if (xx < 0 || xx >= W) continue;
        const n = HALO[j * 9 + i];
        if (n > 0) eclairer(pixels, yy * W + xx, 255, 150, 40, n);
      }
    }
    for (let j = -1; j <= 1; j++)
      for (let i = -2; i <= 2; i++) {
        const xx = x + i;
        const yy = y + j;
        if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue;
        pixels[yy * W + xx] = (i === 0 && j === 0) || (j === 0 && i === 1) ? COEUR : ORANGE;
      }
  }

  private dessinerUnEnnemi(pixels: Uint32Array, en: Ennemi, rang: number): void {
    const L = this.lutins;
    const x = en.x | 0;
    const y = en.y | 0;
    const blanc = en.touche > 0 && (en.touche & 2) !== 0;
    if (en.sorte === 'grande') {
      this.dessinerLaGrande(pixels, en, rang, x, y, blanc);
      return;
    }
    if (en.sorte !== 'ombre') {
      if (en.phase === 'eclate') {
        // Le bonbon éclate : des paillettes, des grains de sucre, des brins de bolduc. La graine : le pas où il a éclaté.
        this.eclat(pixels, x, y, en.compte, (en.age - en.compte) * 8 + rang);
        return;
      }
      if (en.sorte === 'papillote') {
        const images = L.papillotes;
        if (images) {
          const p = images[rang % images.length][(en.age >> 2) & 1];
          poserLaToile(pixels, p.toile, p.teintes, x, y, false, blanc);
        } else {
          const p = L.papillote[(en.age >> 2) & 1];
          poserLaToile(pixels, p.toile, COULEURS_DES_PAPILLOTES[rang & 3], x, y, false, blanc);
        }
      } else {
        // La sucette se pose par son disque : le bâton pend dessous.
        const images = L.sucettes;
        if (images) {
          const p = images[rang % images.length][(en.age >> 3) & 3];
          poserLaToile(pixels, p.toile, p.teintes, x, y + 5, false, blanc);
        } else {
          const p = L.sucette[(en.age >> 3) & 3];
          poserLaToile(pixels, p.toile, COULEURS_DES_SUCETTES[rang % 3], x, y + 5, false, blanc);
        }
      }
      return;
    }
    const aile = (en.age >> 3) & 1;
    if (en.phase === 'defaite') {
      // L'ombre se défait en neige ; le chapeau tombe en tournant ; le corbeau s'en va, libre.
      this.flocons(pixels, x, y, en.compte, rang);
      const ch = L.chapeau[Math.floor(en.chapeauAngle / (Math.PI / 4)) & 7];
      poserLaToile(pixels, ch.toile, ch.teintes, en.chapeauX | 0, en.chapeauY | 0, false, false);
      const co = L.corbeau[aile];
      poserLaToile(pixels, co.toile, co.teintes, x + ((en.compte * 3) >> 1), y - 14 - en.compte, true, false);
      return;
    }
    const versLaDroite = en.phase === 'fuite';
    const co = L.corbeau[aile];
    poserLaToile(pixels, co.toile, co.teintes, x, y - 14, versLaDroite, blanc);
    poserLaToile(pixels, L.ombre.toile, L.ombre.teintes, x, y + 3, versLaDroite, blanc);
  }

  /**
   * Un bonbon qui éclate, `t` pas après le choc : un petit éclair, un anneau qui s'ouvre, puis ce qu'il gardait,
   * lancé tout autour et qui retombe doucement : des paillettes qui scintillent, des grains de sucre, des brins de bolduc
   * qui se tortillent. Tout se calcule d'après la graine et le temps : rien ne se garde d'une image à l'autre.
   */
  private eclat(pixels: Uint32Array, x: number, y: number, t: number, graine: number): void {
    if (t >= DUREE_DE_L_ECLAT) return;
    // L'éclair : le halo chaud d'un tir, plus fort, qui s'éteint en quatre pas.
    if (t < 4) {
      const force = (4 - t) * 64;
      for (let j = 0; j < 9; j++) {
        const yy = y - 4 + j;
        if (yy < 0 || yy >= H) continue;
        for (let i = 0; i < 9; i++) {
          const xx = x - 4 + i;
          if (xx < 0 || xx >= W) continue;
          const n = (HALO[j * 9 + i] * force) >> 8;
          if (n > 0) eclairer(pixels, yy * W + xx, 255, 236, 200, n);
        }
      }
    }
    // L'anneau du « pop », qui s'ouvre et pâlit.
    if (t < 8) {
      const r = 3 + t * 2;
      const force = (8 - t) * 28;
      for (let k = 0; k < ANNEAU; k++) {
        const xx = (x + COS_ANNEAU[k] * r) | 0;
        const yy = (y + SIN_ANNEAU[k] * r) | 0;
        if (xx >= 0 && xx < W && yy >= 0 && yy < H) eclairer(pixels, yy * W + xx, 255, 255, 255, force);
      }
    }
    // L'élan s'épuise vite ; puis tout retombe, en se balançant.
    const ouvert = 1 - Math.exp(-t / 10);
    const fin = t > 50;
    for (let i = 0; i < MORCEAUX; i++) {
      const h = hache(graine * 32 + i);
      // À la fin, chacun clignote, puis s'efface.
      if (fin && ((t + i) & 4) !== 0) continue;
      const angle = (h & 1023) * ((Math.PI * 2) / 1024);
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const balance = Math.sin(t * 0.15 + ((h >>> 17) & 7)) * 1.5;
      if (i < PAILLETTES) {
        // Une paillette : un petit carré de couleur vive qui tourne en tombant (vu de face, puis de profil),
        // et qui scintille par moments.
        const loin = (0.9 + ((h >>> 10) & 15) / 12) * 9 * ouvert;
        const chute = (0.1 + ((h >>> 14) & 7) * 0.03) * t;
        const px = (x + ca * loin + balance) | 0;
        const py = (y + sa * loin * 0.85 + chute) | 0;
        if (px < 1 || px >= W - 2 || py < 1 || py >= H - 2) continue;
        const i0 = py * W + px;
        const tour = ((t >> 1) + (h >>> 26)) & 3;
        if ((((t >> 2) + (h >>> 23)) & 7) === 0) {
          pixels[i0] = BLANC;
          eclairer(pixels, i0 - 1, 255, 255, 255, 170);
          eclairer(pixels, i0 + 1, 255, 255, 255, 170);
          eclairer(pixels, i0 - W, 255, 255, 255, 170);
          eclairer(pixels, i0 + W, 255, 255, 255, 170);
        } else {
          const c = COULEURS_DES_PAILLETTES[(h >>> 20) % COULEURS_DES_PAILLETTES.length];
          pixels[i0] = c;
          // De face, elle fait deux pixels sur deux ; de profil, un seul.
          if (tour === 0) {
            pixels[i0 + 1] = c;
            pixels[i0 + W] = c;
            pixels[i0 + W + 1] = c;
          } else if (tour === 1) pixels[i0 + 1] = c;
          else if (tour === 3) pixels[i0 + W] = c;
        }
      } else if (i < PAILLETTES + SUCRE) {
        // Un grain de sucre : plus lourd, il tombe plus vite.
        const loin = (0.7 + ((h >>> 10) & 15) / 15) * 8 * ouvert;
        const chute = 0.004 * t * t + 0.1 * t;
        const px = (x + ca * loin) | 0;
        const py = (y + sa * loin + chute) | 0;
        if (px < 0 || px >= W - 1 || py < 0 || py >= H - 1) continue;
        const i0 = py * W + px;
        pixels[i0] = GRAIN;
        pixels[i0 + 1] = GRAIN;
        if ((h & 0x800000) !== 0) {
          pixels[i0 + W] = GRAIN;
          pixels[i0 + W + 1] = GRAIN_OMBRE;
        } else pixels[i0 + 1] = GRAIN_OMBRE;
      } else {
        // Un brin de bolduc : un ruban frisé qui tourne sur lui-même en descendant.
        const loin = (0.9 + ((h >>> 10) & 7) / 10) * 9 * ouvert;
        const chute = 0.09 * t;
        const cx = x + ca * loin + balance;
        const cy = y + sa * loin + chute;
        const sens = ((h >>> 14) & 7) + t * 0.06;
        const dx = Math.cos(sens);
        const dy = Math.sin(sens);
        const c = (h >>> 20) % BOLDUC.length;
        for (let k = 0; k < 11; k++) {
          const onde = Math.sin(k * 0.9 + t * 0.3) * 2;
          const px = (cx + (k - 5) * dx - onde * dy) | 0;
          const py = (cy + (k - 5) * dy + onde * dx) | 0;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          pixels[py * W + px] = onde < -0.8 ? BOLDUC_CLAIR[c] : BOLDUC[c];
        }
      }
    }
  }

  /**
   * La grande ombre, pendue aux pattes de deux corbeaux qui battent des ailes à contretemps. Défaite, elle se défait
   * en neige, bien plus que les autres, et ses deux corbeaux s'en vont, libres, chacun de son côté du ciel.
   */
  private dessinerLaGrande(pixels: Uint32Array, en: Ennemi, rang: number, x: number, y: number, blanc: boolean): void {
    const L = this.lutins;
    const aile = (en.age >> 3) & 1;
    const un = L.corbeau[aile];
    const deux = L.corbeau[aile ^ 1];
    if (en.phase === 'defaite') {
      this.flocons(pixels, x, y, en.compte, rang, true);
      poserLaToile(pixels, un.toile, un.teintes, x - 13 + ((en.compte * 3) >> 1), y - 33 - en.compte, true, false);
      poserLaToile(pixels, deux.toile, deux.teintes, x + 14 + en.compte * 2, y - 31 - ((en.compte * 3) >> 2), true, false);
      return;
    }
    const versLaDroite = en.phase === 'fuite';
    poserLaToile(pixels, un.toile, un.teintes, x - 13, y - 33, versLaDroite, blanc);
    poserLaToile(pixels, deux.toile, deux.teintes, x + 14, y - 31, versLaDroite, blanc);
    // Elle se balance un peu sous eux : une pose toutes les seize images de la logique.
    const pose = L.grande[(en.age >> 4) % L.grande.length];
    poserLaToile(pixels, pose.toile, pose.teintes, x, y + 2, versLaDroite, blanc);
  }

  /** Une ombre défaite : ses flocons s'écartent, descendent un peu, puis fondent dans la nuit. */
  private flocons(pixels: Uint32Array, x: number, y: number, compte: number, rang: number, grande = false): void {
    const duree = grande ? 130 : 90;
    if (compte > duree) return;
    const force = 256 - ((compte * 256) / duree) | 0;
    const nombre = grande ? FLOCONS_DE_LA_GRANDE : FLOCONS;
    for (let i = 0; i < nombre; i++) {
      const h = hache(rang * 64 + i);
      // La grande ombre : des flocons sur toute sa taille (51 × 54).
      const dx = grande ? ((h >>> 12) % 45) - 22 : (h & 15) - 8;
      const dy = grande ? ((h >>> 18) % 53) - 26 : ((h >>> 4) & 31) - 12;
      const fx = x + dx + ((dx * compte) >> 4) - (compte >> 2);
      const fy = y + dy + ((((h >>> 9) & 3) + 1) * compte >> 3);
      if (fx < 1 || fx >= W - 1 || fy < 1 || fy >= H - 1) continue;
      const i0 = fy * W + fx;
      eclairer(pixels, i0, 240, 240, 255, force);
      // Les gros flocons ont une petite croix autour d'eux.
      if ((h & 0x400) !== 0) {
        eclairer(pixels, i0 - 1, 200, 205, 240, force >> 1);
        eclairer(pixels, i0 + 1, 200, 205, 240, force >> 1);
        eclairer(pixels, i0 - W, 200, 205, 240, force >> 1);
        eclairer(pixels, i0 + W, 200, 205, 240, force >> 1);
      }
    }
  }

  private dessinerLaNavette(pixels: Uint32Array, fraction: number): void {
    const e = this.etat;
    const n = e.navette;
    // Après un choc, elle clignote : rien ne peut la toucher.
    if (n.garde > 0 && n.panne === 0 && ((e.pas >> 2) & 1) === 1) return;
    // Entre deux pas, elle glisse : l'écran tourne plus vite que la logique.
    const x = (n.avantX + (n.x - n.avantX) * fraction) | 0;
    const y = (n.avantY + (n.y - n.avantY) * fraction) | 0;
    const pose = poseDe(n);
    // La tuyère : une flamme qui tremble, derrière, plus longue quand elle file.
    if (pose !== 'looping') {
      const v = 140 + (hache(e.pas) & 63);
      const long = 4 + (hache(e.pas + 7) & 1) + (n.vx > 0.5 ? 2 : 0);
      for (let j = -1; j <= 1; j++)
        for (let i = 0; i < long; i++) {
          const xx = x - 24 - i;
          const yy = y - 1 + j;
          if (xx >= 0 && yy >= 0 && yy < H) eclairer(pixels, yy * W + xx, 255, 170, 80, ((v * (long - i)) / long) >> (j === 0 ? 0 : 2));
        }
    }
    this.poserLaPose(pixels, imageDeLaPose(this.navette, pose, n.roulis, n.angle), x, y);
  }

  private poserLaPose(pixels: Uint32Array, p: PoseDeLaNavette, cx: number, cy: number): void {
    const x0 = cx - (p.l >> 1);
    const y0 = cy - (p.h >> 1);
    for (let y = 0; y < p.h; y++) {
      const yy = y0 + y;
      if (yy < 0 || yy >= H) continue;
      for (let x = 0; x < p.l; x++) {
        const xx = x0 + x;
        if (xx < 0 || xx >= W) continue;
        const c = p.px[y * p.l + x];
        if (c !== 0) pixels[yy * W + xx] = this.pourLaPuce ? (c & ~OPACITE) | (SORTES.navette << 24) : c;
      }
    }
  }

  /** Les barreaux : à la fenêtre tant qu'ils tiennent, puis ils sautent et tombent dans la Sarre en tournant. */
  private dessinerLesBarreaux(pixels: Uint32Array): void {
    const e = this.etat;
    const d = Math.floor(distanceVue('sortie', e.distance));
    const t = e.pasDuTemps - ATTENTE_DE_LA_SORTIE;
    const haut = FENETRE.y + (FENETRE.h >> 1);
    for (let i = 0; i < BARREAUX.length; i++) {
      const b = this.lutins.barreau;
      if (t < 0) {
        poserLaToile(pixels, b[0].toile, b[0].teintes, BARREAUX[i] - d, haut, false, false);
        continue;
      }
      const vx = 1.2 + i * 0.55;
      const vy = -2.6 + (i % 2) * 0.5;
      const x = BARREAUX[i] - d + vx * t;
      const y = haut + vy * t + 0.09 * t * t;
      if (y > H + 30) continue;
      const a = b[(i + (t >> 2)) & 7];
      poserLaToile(pixels, a.toile, a.teintes, x | 0, y | 0, false, false);
    }
  }

  /** Les ailes, en haut à gauche : celles qui restent, et la trace de celles perdues. */
  private dessinerLesAiles(pixels: Uint32Array): void {
    const n = this.etat.navette;
    for (let i = 0; i < AILES; i++) {
      const l = i < n.ailes ? this.lutins.aile : this.lutins.ailePerdue;
      // L'aile qui vient d'être rendue : un petit saut, blanche d'abord, puis elle clignote doucement.
      const rendue = n.rendue > 0 && i === n.ailes - 1;
      const age = ECLAT_DE_L_AILE - n.rendue;
      const saut = rendue && age < 16 ? Math.round(4 * Math.sin((age / 16) * Math.PI)) : 0;
      poserLaToile(pixels, l.toile, l.teintes, 12 + i * 15, 10 - saut, false, rendue && (age < 10 || (age >> 3) % 2 === 0));
    }
  }
}

/** Les teintes d'un voile, une par ligne : du haut au milieu, puis du milieu au bas. */
function lignesDuVoile(voile: Voile): Int32Array {
  const [haut, milieu, bas] = TEINTES_DU_VOILE[voile].map(mot);
  const lignes = new Int32Array(H);
  const m = H >> 1;
  for (let y = 0; y < H; y++) lignes[y] = y < m ? entreDose(haut, milieu, ((y * 1024) / m) | 0) : entreDose(milieu, bas, (((y - m) * 1024) / (H - 1 - m)) | 0);
  return lignes;
}

/**
 * Le bruit du voile, calculé une fois : des valeurs tirées sur deux grilles (de 32 et de 16 pixels), lissées entre
 * leurs nœuds, qui se raccordent sur les bords de la table. De 0 à 255, autour de 128.
 */
function bruitDuVoile(): Uint8Array {
  const t = new Uint8Array(L_BRUIT * H_BRUIT);
  const lisse = (u: number) => u * u * (3 - 2 * u);
  const octave = (x: number, y: number, pas: number, graine: number): number => {
    const nx = L_BRUIT / pas;
    const ny = H_BRUIT / pas;
    const gx = Math.floor(x / pas);
    const gy = Math.floor(y / pas);
    const u = lisse((x - gx * pas) / pas);
    const w = lisse((y - gy * pas) / pas);
    const n = (i: number, j: number) => (hache(graine + (((i + nx) % nx) * 131 + ((j + ny) % ny)) * 7) & 1023) / 1023;
    const a = n(gx, gy) + (n(gx + 1, gy) - n(gx, gy)) * u;
    const b = n(gx, gy + 1) + (n(gx + 1, gy + 1) - n(gx, gy + 1)) * u;
    return a + (b - a) * w;
  };
  for (let y = 0; y < H_BRUIT; y++)
    for (let x = 0; x < L_BRUIT; x++) {
      const v = octave(x, y, 32, 101) * 0.65 + octave(x, y, 16, 202) * 0.35;
      t[y * L_BRUIT + x] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }
  return t;
}

const COEUR = mot('#fff0b0');
const ORANGE = mot('#ffa030');

/** Mêle deux ciels (`n` de 0 à 1024) dans `sortie`. */
function melerLesCiels(a: Ciel, b: Ciel, n: number, sortie: Ciel): void {
  sortie.haut = entreDose(a.haut, b.haut, n);
  sortie.milieu = entreDose(a.milieu, b.milieu, n);
  sortie.bas = entreDose(a.bas, b.bas, n);
  sortie.etoiles = a.etoiles + (b.etoiles - a.etoiles) * (n / 1024);
}
