/**
 * L'image de la ville, sans Phaser (les tests la dessinent aussi) : dans la vue, le ciel copper et ses étoiles,
 * le sol de pavés sous la neige et l'eau de la Sarre, les façades projetées en trapèzes au plus proche pixel,
 * le lointain noyé dans le brouillard, par paliers, la neige qui tombe ; autour, le cadre, la boussole, les six flèches,
 * la vie, la case « en main », les huit cases de l'inventaire et le journal.
 *
 * Toutes les couleurs viennent de la palette de la marche, sauf le ciel : une teinte par ligne (copper).
 *
 * La nuit, la vue est éclairée (src/ville/lumiere.ts, le choix de Mathieu du 5 décembre 2026) : la lune, la lanterne de Peter,
 * les lampes des habitants, le relief et les reflets. La lumière est un effet calculé : elle n'a pas de limite de couleurs.
 * Sans elle (`lumiere: false`), l'écran montre son pixel art seul, 256 couleurs au plus par ligne.
 */

import { NeigeDeLaVille, PLANS } from './neige';
import { H, PAS_PAR_SECONDE, W } from '../config';
import { generateur } from '../core/hasard';
import type { Travail } from '../core/preparation';
import { type Rgb, melanger } from '../gfx/copper';
import { EcranAnime, TRANSPARENT } from '../gfx/cycle';
import { glyphPixels } from '../gfx/glyphs';
import { bayer, rgb } from '../gfx/palette';
import { CYCLES_DES_IMAGES, couleurDuCiel } from '../marche/decor';
import { DIRECTIONS, type Direction, HAUTEUR, LARGEUR, PAS_DE, caseEn } from './carte';
import { type Normales, brilleSeul, normalesDe, normalesDuRelief, renvoieUnReflet } from '../gfx/lumiere';
import { RELIEF_DU_JEU, type ReglagesDuRelief, creux, demiEnfoncements, neigeDesRebords, neigeTombee } from '../gfx/relief';
import { BRILLE, COUCHE_CIEL, COUCHE_EAU, CartesDeLumiere, COUCHE_FIXE, DEBOUT, FACE, FINI, LAMPES_FIXES, LUNE, NUIT, REFLET, SANS_HALO, SOL, TamponDeLumiere, eclairer } from './lumiere';
import { avanceeDuPas } from './deplacement';
import { type EtatDeLaVille, VIE_MAX } from './etat';
import { type Facades, SAPIN_DE_LA_PLACE, registreProche } from './facades';
import { DATE_DE_LA_LETTRE, PARAGRAPHES, couper } from '../bouteille/lettre';
import type { ImageIndexee } from '../gfx/cycle';
import { type Lutin, lutin, poserLutin } from '../gfx/lutin';
import { objetEnMain } from '../jeu/inventaire';
import type { Action } from '../input/actions';
import { BOUSSOLE, CARTOUCHES, CASES, EN_MAIN, FLECHES, JOURNAL, LIGNES_VISIBLES, type Rect, ROSE, TUBE, VIE, VUE } from './interface';
import { NID, OBJETS, type ObjetDeLaVille, iconeDessinee } from './objets';
import { type Habitant, HABITANTS, habitantEn } from './carte';
import { TAILLE_EN_PIED, enPiedDessine } from './habitants';
import { CASE_DU_CHIEN } from './carte';
import { ECLAIR } from './combat';
import { positionDuCorbeau } from './ennemis';
import { LARGEURS, type Pose, poseDeLaBoule, poseDuChien, poseDuCorbeau, poses } from './lutins';
import { type Camera, type CaseVue, FOCALE, type FaceVue, HAUTEUR_OEIL, HORIZON, Z_LOIN, Z_PRES, cameraDe, ligneDeHauteur, casesVues, colonneAEcran, ligneDuSol, penteDeColonne, versCamera } from './vue';

/**
 * Le brouillard gagne les faces et le sol à partir de `DEBUT_DU_LOINTAIN` ; à `FIN_DU_LOINTAIN`, il est au plus épais.
 * La vue porte plus loin (`Z_LOIN`) : le mur du fond d'une longue rue reste une ombre dans le brouillard, il ne disparaît pas.
 */
export const FIN_DU_LOINTAIN = 4.5;
export const DEBUT_DU_LOINTAIN = 1.5;

/** La part de brouillard à la profondeur z : de 0 (près) à 1 (au fond). */
export function lointain(z: number): number {
  return Math.min(1, Math.max(0, (z - DEBUT_DU_LOINTAIN) / (FIN_DU_LOINTAIN - DEBUT_DU_LOINTAIN)));
}

/**
 * Le brouillard se fond par paliers : chaque teinte se mêle à celle du brouillard en huit marches, au lieu d'être trouée
 * par une trame. Peu de marches : la ligne garde ses 256 couleurs au plus.
 */
export const PALIERS_DU_BROUILLARD = 8;
/**
 * Le voile le plus épais sur une façade, un habitant ou le sapin : jamais tout à fait le brouillard, sinon le fond d'une rue
 * devient un aplat et le décor disparaît. Seul le sol s'y perd, au ras de l'horizon.
 */
export const PLEIN_BROUILLARD = 0.7;
/** La teinte du brouillard : le bleu du bas du ciel, un peu éclairci par les lumières de la ville. */
export const TEINTE_DU_BROUILLARD = '#2c3a78';

/** Le relief du sol, plus doux que celui des murs : les pavés sous la neige ne doivent pas grésiller. */
const RELIEF_DU_SOL = 2;

/** La neige qui tient sur les rebords (banc du relief) : le blanc de la neige du jeu. */
const NEIGE_DES_REBORDS = enUnMot(rgb('#eeeeff'));

/** La pente de chaque colonne de la vue (`penteDeColonne`), calculée une fois. */
const PENTES = Float64Array.from({ length: VUE.largeur }, (_, x) => penteDeColonne(x));

/** Ce qui ne dépend que de la colonne, pour la face en cours : le haut et la hauteur à l'écran, le voile, la colonne de l'image, la parallaxe. */
const COL = {
  haut: new Float64Array(VUE.largeur),
  portee: new Float64Array(VUE.largeur),
  brume: new Float64Array(VUE.largeur),
  colonne: new Int32Array(VUE.largeur),
  place: new Float64Array(VUE.largeur),
  fond: new Float64Array(VUE.largeur),
  glisse: new Float64Array(VUE.largeur),
} as const;

/** Les cases d'eau de la carte, lues une fois : le sol demande à chaque pixel s'il est sur l'eau. */
const EAU = Uint8Array.from({ length: LARGEUR * HAUTEUR }, (_, i) => (caseEn(i % LARGEUR, Math.floor(i / LARGEUR)) === 'eau' ? 1 : 0));
function estDeLEau(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < LARGEUR && y < HAUTEUR && EAU[y * LARGEUR + x] === 1;
}

/** La part de brouillard, arrondie à son palier. */
function auPalier(part: number): number {
  return Math.min(1, Math.max(0, Math.round(part * PALIERS_DU_BROUILLARD) / PALIERS_DU_BROUILLARD));
}

/** Une teinte d'un seul mot, comme dans le tampon de la lumière : rouge, vert, bleu, le rouge en bas. */
function enUnMot(c: Rgb): number {
  return c[0] | (c[1] << 8) | (c[2] << 16);
}

/** La part de brouillard sur le sol : il suit le voile des façades, puis se perd tout à fait, au ras de l'horizon. */
function voileDuSol(z: number): number {
  const l = lointain(z);
  return Math.max(PLEIN_BROUILLARD * l, (l - 0.8) * 5);
}

/** La colonne d'une image de L pixels de large à la place `u` (de 0 à 1). */
function colonneDe(u: number, L: number): number {
  return Math.min(L - 1, Math.max(0, Math.floor(u * L)));
}

/**
 * Pour chaque colonne d'une image, la première ligne d'où elle est pleine jusqu'en bas (sa hauteur, si son bas est transparent).
 * Calculé une fois par image : une façade cache tout ce qui est derrière cette partie-là.
 */
const PLEINES_DEPUIS = new WeakMap<ImageIndexee, Uint16Array>();
function pleineDepuis(image: ImageIndexee): Uint16Array {
  let p = PLEINES_DEPUIS.get(image);
  if (!p) {
    const { largeur: L, hauteur: H, registres } = image;
    p = Uint16Array.from({ length: L }, (_, x) => {
      let y = H;
      while (y > 0 && registres[(y - 1) * L + x] !== TRANSPARENT) y--;
      return y;
    });
    PLEINES_DEPUIS.set(image, p);
  }
  return p;
}

/** Les couleurs de l'interface, prises dans la palette (les plus proches de ces teintes). */
const TEINTES_INTERFACE = {
  fond: '#0c0818',
  panneau: '#221a3c',
  clair: '#6a5aa6',
  sombre: '#06040c',
  texte: '#eeeeff',
  pale: '#8a86b6',
  or: '#ffcc44',
  vie: '#dd2233',
  vieVide: '#3a1424',
  nuit: '#141a4a',
  eauSombre: '#0a1038',
  eau: '#1c2a6a',
  eauClaire: '#5a7acc',
  neige: '#eeeeff',
  papier: '#eee6cc',
  papierOmbre: '#c8bca0',
  ligneDuCahier: '#99aadd',
  marge: '#dd5577',
  encre: '#2244aa',
  tache: '#5a7acc',
} as const;

/**
 * La lettre relue, en plein écran : la feuille, ses lignes de cahier, le texte de la bouteille (src/bouteille/lettre.ts),
 * coupé en lignes de `colonnes` lettres, un petit blanc entre les paragraphes ; en bas, la signature noyée.
 */
export const LETTRE_RELUE = { x: 22, y: 6, largeur: 276, hauteur: 244, texte: 40, colonnes: 40, interligne: 12, entreParagraphes: 3 } as const;

/** Les lignes de la lettre relue : la date, puis chaque paragraphe. */
export function lignesDeLaLettre(): { texte: string; y: number }[] {
  const L = LETTRE_RELUE;
  const lignes: { texte: string; y: number }[] = [{ texte: DATE_DE_LA_LETTRE, y: L.y + 8 }];
  let y = L.y + 8 + L.interligne + 6;
  for (const p of PARAGRAPHES) {
    for (const t of couper(p.texte, L.colonnes)) {
      lignes.push({ texte: t, y });
      y += L.interligne;
    }
    y += L.entreParagraphes;
  }
  return lignes;
}

/** Le nid, contre sa face sud, sur l'appui au-dessus de la porte : son bas à cette hauteur (en cases), sa largeur (en cases). */
export const NID_DANS_LA_VUE = { bas: 0.42, largeur: 0.36 } as const;

/** Les flèches, en pixels de 13 × 13 : ↰ ↑ ↱ ← ↓ →. */
const DESSINS_DES_FLECHES: Readonly<Record<string, readonly string[]>> = {
  'tourner-gauche': ['....#........', '...##........', '..#######....', '.########....', '..#######....', '...##...##...', '....#....##..', '..........##.', '..........##.', '..........##.', '..........##.', '..........##.', '.............'],
  avancer: ['......#......', '.....###.....', '....#####....', '...#######...', '..#########..', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '.............'],
  'tourner-droite': ['........#....', '........##...', '....#######..', '....########.', '....#######..', '...##...##...', '..##....#....', '.##..........', '.##..........', '.##..........', '.##..........', '.##..........', '.............'],
  'pas-gauche': ['.............', '.............', '....#........', '...##........', '..###........', '.############', '#############', '.############', '..###........', '...##........', '....#........', '.............', '.............'],
  reculer: ['.............', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '.....###.....', '..#########..', '...#######...', '....#####....', '.....###.....', '......#......'],
  'pas-droite': ['.............', '.............', '........#....', '........##...', '........###..', '############.', '#############', '############.', '........###..', '........##...', '........#....', '.............', '.............'],
};

/**
 * L'habillage de l'écran, fait de quatre images de Gemini recomposées (scripts/interface-ville.ts) :
 * le cadre de bois doré, tout ce qui ne bouge pas ; les six boutons de glace, au repos et tenus ; la jauge de vie pleine.
 * Sans lui, l'écran est dessiné par code.
 */
export interface Habillage {
  cadre: ImageIndexee;
  vie: ImageIndexee;
  fleches: Readonly<Record<string, { repos: ImageIndexee; enfoncee: ImageIndexee }>>;
}

/** Les noms des images de l'habillage, dans assets/ville/. */
export const IMAGES_DE_L_HABILLAGE: readonly string[] = ['interface-cadre', 'interface-vie', ...FLECHES.flatMap((f) => [`interface-fleche-${f.action}`, `interface-fleche-${f.action}-enfoncee`])];

/** Range les images lues en habillage ; null s'il en manque une ou si l'une n'a pas sa taille (l'écran est alors dessiné par code). */
export function habillageDe(lire: (nom: string) => ImageIndexee | undefined): Habillage | null {
  const cadre = lire('interface-cadre');
  const vie = lire('interface-vie');
  const aLaTaille = (i: ImageIndexee | undefined, r: { largeur: number; hauteur: number }): i is ImageIndexee => !!i && i.largeur === r.largeur && i.hauteur === r.hauteur;
  if (!cadre || (cadre.largeur !== 320 && cadre.largeur !== W) || cadre.hauteur !== H || !aLaTaille(vie, VIE)) return null;
  const fleches: Record<string, { repos: ImageIndexee; enfoncee: ImageIndexee }> = {};
  for (const f of FLECHES) {
    const repos = lire(`interface-fleche-${f.action}`);
    const enfoncee = lire(`interface-fleche-${f.action}-enfoncee`);
    if (!aLaTaille(repos, f.rect) || !aLaTaille(enfoncee, f.rect)) return null;
    fleches[f.action] = { repos, enfoncee };
  }
  return { cadre, vie, fleches };
}

/** La lettre de chaque direction sur la boussole. */
const LETTRES: Readonly<Record<Direction, string>> = { nord: 'N', est: 'E', sud: 'S', ouest: 'O' };

/** Met un texte au format de la police du jeu : majuscules, apostrophe droite. */
export function auFormat(texte: string): string {
  return texte.replace(/[’‘]/g, "'").replace(/[«»“”]/g, '"').toUpperCase().replace(/Œ/g, 'OE');
}

interface Etoile {
  x: number;
  y: number;
  teinte: number;
}

/** La place de la clé de la vue gardée : treize nombres, les cycles du sapin, cinq par chose qui vole. */
const TAILLE_DE_LA_CLE = 96;
/** Largeur du ciel étoilé et du lointain : quatre vues, une par direction (le nord d'abord). */
const TOUR_DU_CIEL = VUE.largeur * 4;
const NOMBRE_D_ETOILES = 90;

/** Ce qui vole dans la vue : sa place, sa pose, et s'il est déjà peint. */
interface Volant {
  x: number;
  y: number;
  hauteur: number;
  image: ImageIndexee;
  largeur: number;
  pose: boolean;
}

/**
 * Le lointain, réduit au plus proche pixel : les collines et le château au nord, puis tout autour les toits de la vieille ville
 * (l'image et son miroir, huit fois). `nuit` : la part de brouillard qui les voile.
 */
export const LOINTAIN = {
  collines: { largeur: 220, milieu: VUE.largeur / 2, bas: HORIZON + 18, nuit: 0.3 },
  toits: { largeur: TOUR_DU_CIEL / 8, bas: HORIZON + 4, nuit: 0.25 },
} as const;

/** Ce que l'effet de la puce graphique lit de la vue que le processeur vient de peindre (src/gpu/ville/). */
export interface VueDessinee {
  /** Chaque pixel de la vue : ce qu'il est, sa profondeur. */
  readonly tampon: TamponDeLumiere;
  /** Les ombres de la ville ; null sans lumière. */
  readonly cartes: CartesDeLumiere | null;
  /** L'œil et le temps (en secondes) de la dernière vue peinte. */
  readonly camera: Camera | null;
  readonly temps: number;
  /** Il change quand le tampon est refait : la vue gardée garde son numéro. */
  readonly numeroDeLaVue: number;
}

export class RenduDeLaVille implements VueDessinee {
  private readonly teintes: Rgb[];
  private readonly c: Record<keyof typeof TEINTES_INTERFACE, Rgb>;
  /** Le ciel de chaque ligne de la vue, au-dessus de l'horizon. */
  private readonly ciel: Rgb[];
  private readonly etoiles: Etoile[];
  private readonly teintesEtoiles: Rgb[];
  /** La neige, poussée par le vent de la ville (src/ville/neige.ts). */
  private readonly neige = new NeigeDeLaVille();
  /** Les teintes de la neige, de la plus lointaine à la plus proche : quatre registres de la palette. */
  private readonly teintesDeLaNeige: Rgb[];
  /** Le lointain, tout autour : un registre par pixel (ou −1 : le ciel), au-dessus de l'horizon. */
  private readonly panorama: Int16Array;
  private readonly brouillard: Rgb = rgb(TEINTE_DU_BROUILLARD);
  /** Le ciel et son lointain, peints une fois pour chaque direction : un mot par pixel, comme dans le tampon. */
  private readonly cielsPeints: Int32Array[];
  /** Les pixels du ciel où se tient une étoile ou un flocon : à effacer avant de poser les suivants. */
  private readonly poses = new Int32Array(NOMBRE_D_ETOILES + PLANS[0].nombre);
  private combienPoses = 0;
  /** Le grand sapin de la place, avec ses boules qui scintillent (le cycle de la marche). */
  private readonly sapin: EcranAnime;
  private readonly teintesDuSapin: Rgb[];
  /** Ce que le sapin montre à cet instant, un registre par pixel, et le pas de chacune de ses lumières quand il a été lu. */
  private readonly registresDuSapin: Uint8Array;
  private readonly pasDuSapin: Float64Array;
  private sapinLu = false;
  /** Les icônes des objets (24 × 24), en lutins. */
  readonly icones: Readonly<Record<ObjetDeLaVille, Lutin>>;
  /** Les icônes dessinées par code, faute d'image. */
  readonly iconesRemplacees: ObjetDeLaVille[] = [];

  /** Les poses du corbeau, du chien et de la boule de neige (palette de la marche). */
  readonly lutins: Readonly<Record<Pose, ImageIndexee>>;
  /** Les poses dessinées par code, faute d'image. */
  readonly lutinsDessines: Pose[];
  /** Les habitants debout dans la rue (palette de la marche). */
  readonly enPied: Readonly<Record<Habitant, ImageIndexee>>;
  /** Les habitants dessinés par code, faute d'image. */
  readonly enPiedRemplaces: Habitant[] = [];

  /** La lumière de la nuit : les ombres calculées une fois, et le tampon de la vue ; null sans lumière. */
  readonly cartes: CartesDeLumiere | null;
  readonly tampon: TamponDeLumiere;
  /**
   * La part de la neige que fait la puce graphique, de 0 à 1 : le processeur ne dessine que le reste, et plus du tout le halo
   * dès qu'elle est là. À 0, le jeu d'avant, au pixel près.
   */
  partDeLaPuce = 0;
  camera: Camera | null = null;
  temps = 0;
  numeroDeLaVue = 0;
  /** Le banc du relief (src/gfx/relief.ts) : tout éteint dans le jeu ; l'adresse « ?banc#ville » ouvre ses interrupteurs. */
  reglagesDuRelief: ReglagesDuRelief = { ...RELIEF_DU_JEU };
  /** Ce que fait chaque teinte sous la lumière : elle brille seule, elle renvoie un reflet (par jeu de teintes). */
  private readonly drapeauxDesTeintes = new Map<readonly Rgb[], Uint8Array>();
  /** Les mêmes teintes, chacune d'un mot (`motsDe`). */
  private readonly motsDesTeintes = new Map<readonly Rgb[], Int32Array>();
  /** Les façades de la vue en cours, colonne après colonne (`mesurerLesFaces`) : la profondeur, la place sur l'image, les lignes à peindre. */
  private colZ = new Float64Array(16 * VUE.largeur);
  private colU = new Float64Array(16 * VUE.largeur);
  private colDe = new Int16Array(16 * VUE.largeur);
  private colA = new Int16Array(16 * VUE.largeur);
  /** Où commencent les colonnes de chaque face, dans l'ordre où on les peint. */
  private readonly debutsDesFaces: number[] = [];
  /** Pour chaque colonne de la vue, les lignes que les façades cachent à coup sûr : de `couvreHaut` (comprise) à `couvreBas` (exclue). */
  private readonly couvreHaut = new Int16Array(VUE.largeur);
  private readonly couvreBas = new Int16Array(VUE.largeur);
  /** Ce que la face en cours prête à ses lignes (`peindreLaLigneDeLaFace`) : son image, son relief, la neige tombée. */
  private readonly pourLaFace = {
    image: null as ImageIndexee | null,
    normales: null as Normales | null,
    occ: null as Float32Array | null,
    seuils: null as Float32Array | null,
    demis: null as Float64Array | null,
    tombee: 0.5,
    indice: 0,
    mots: new Int32Array(0) as Int32Array,
    faits: new Uint8Array(0) as Uint8Array,
  };
  /** La colonne de l'image sous chaque colonne de la vue, pour l'image debout en cours. */
  private readonly colonnesDebout = new Int16Array(VUE.largeur);
  /** Le lointain la nuit : chaque teinte assombrie par la nuit et la lune, sauf ce qui brille seul. */
  private readonly teintesDeNuit: Rgb[];
  /** L'habillage en images, ou null : l'écran dessiné par code. */
  private readonly habillage: Habillage | null;
  /**
   * La flèche que le joueur tient (clavier, manette ou doigt), ou null : son bouton s'enfonce et s'éclaire.
   * Seulement pour l'image : l'écran la donne, la logique ne la lit pas.
   */
  flecheTenue: Action | null = null;

  /**
   * `images.icones` : les icônes lues (assets/ville/icone-*.png) ; `images.enPied` : les habitants debout (assets/ville/en-pied-*.png).
   * Celles qui manquent sont dessinées par code.
   * `options.lumiere` : la lumière de la nuit (oui, sauf avis contraire) ; les tests des couleurs du pixel art l'éteignent.
   * `options.noyau` : la lumière calculée par le noyau (src/noyaux/, oui s'il s'ouvre) ; les essais comparent avec et sans.
   * `options.cartes` : les ombres de la ville, déjà calculées (`CartesDeLumiere.parMorceaux`).
   */
  constructor(
    readonly facades: Facades,
    readonly palette: readonly string[],
    images: { icones?: Partial<Record<ObjetDeLaVille, ImageIndexee>>; enPied?: Partial<Record<Habitant, ImageIndexee>>; lutins?: Partial<Record<Pose, ImageIndexee>>; habillage?: Habillage | null } = {},
    options: { lumiere?: boolean; noyau?: boolean; cartes?: CartesDeLumiere } = {},
  ) {
    this.habillage = images.habillage ?? null;
    const lus = poses(images.lutins ?? {}, palette);
    this.lutins = lus.images;
    this.lutinsDessines = lus.dessinees;
    const icones = images.icones ?? {};
    this.enPied = Object.fromEntries(
      HABITANTS.map((h) => {
        let image = images.enPied?.[h];
        if (!image) {
          image = enPiedDessine(h, palette);
          this.enPiedRemplaces.push(h);
        }
        return [h, image];
      }),
    ) as Record<Habitant, ImageIndexee>;
    this.icones = Object.fromEntries(
      OBJETS.map((o) => {
        let image = icones[o];
        if (!image) {
          image = iconeDessinee(o, palette);
          this.iconesRemplacees.push(o);
        }
        return [o, lutin(image, { coin: [0, 0] })];
      }),
    ) as Record<ObjetDeLaVille, Lutin>;
    this.teintes = palette.map(rgb);
    this.c = Object.fromEntries(Object.entries(TEINTES_INTERFACE).map(([k, hex]) => [k, this.teintes[registreProche(palette, hex)]])) as Record<keyof typeof TEINTES_INTERFACE, Rgb>;
    this.ciel = Array.from({ length: HORIZON }, (_, y) => couleurDuCiel((y / HORIZON) * 175, 1));
    this.teintesEtoiles = ['#eeeeff', '#ccddff', '#8899ff'].map((h) => this.teintes[registreProche(palette, h)]);
    const hasard = generateur(1986);
    this.etoiles = Array.from({ length: NOMBRE_D_ETOILES }, () => ({ x: Math.floor(hasard() * TOUR_DU_CIEL), y: Math.floor(hasard() * (HORIZON - 12)), teinte: Math.floor(hasard() * 3) }));
    this.teintesDeLaNeige = ['#6c7cb8', '#9fb1e6', '#dfe8ff', '#eeeeff'].map((h) => this.teintes[registreProche(palette, h)]);
    this.panorama = this.fairePanorama();
    this.sapin = new EcranAnime(facades.texture('sapin').image, CYCLES_DES_IMAGES.sapin ?? []);
    this.teintesDuSapin = this.sapin.paletteEtendue.map(rgb);
    this.registresDuSapin = new Uint8Array(this.sapin.image.registres.length);
    this.pasDuSapin = new Float64Array(this.sapin.cycles.length);
    this.cartes = options.lumiere === false ? null : (options.cartes ?? new CartesDeLumiere(facades));
    this.tampon = new TamponDeLumiere(this.cartes !== null && options.noyau !== false);
    // Le lointain n'a pas de relief : la nuit, et la lune sur des toits qui la regardent à moitié.
    const lointain = NUIT.map((n, k) => n + 0.55 * LUNE.vers[2] * LUNE.couleur[k]);
    this.teintesDeNuit = this.teintes.map((c) => (brilleSeul(c) ? c : ([c[0] * lointain[0], c[1] * lointain[1], c[2] * lointain[2]].map(Math.round) as unknown as Rgb)));
    this.cielsPeints = this.peindreLesCiels(this.cartes ? this.teintesDeNuit : this.teintes);
  }

  /**
   * Tire d'avance le relief de chaque image, une à la fois : sinon, il se calcule à la première vue, d'un bloc à l'entrée de la ville,
   * puis d'un à-coup à chaque façade neuve au détour d'une rue. Le résultat est gardé par image, comme au premier regard.
   */
  *tirerLesReliefs(): Travail<void> {
    const R = this.reglagesDuRelief;
    for (const { image, normales, relief } of this.facades.toutes()) {
      yield;
      if (!normales) normalesDe(image);
      if (!relief) continue;
      if (R.creux) creux(relief, R.profondeur);
      yield;
      if (R.neige) neigeDesRebords(relief, R.profondeur);
      if (R.parallaxe) demiEnfoncements(relief, R.profondeur);
    }
    const sol = this.facades.texture('sol');
    if (sol.relief) normalesDuRelief(sol.relief, RELIEF_DU_SOL);
    else normalesDe(sol.image, RELIEF_DU_SOL);
  }

  /** La lumière de la nuit est-elle allumée ? */
  get lumiere(): boolean {
    return this.cartes !== null;
  }

  /** Ce que fait chaque teinte d'un jeu sous la lumière (BRILLE, REFLET). */
  private drapeauxDe(teintes: readonly Rgb[]): Uint8Array {
    let d = this.drapeauxDesTeintes.get(teintes);
    if (!d) {
      d = Uint8Array.from(teintes, (c) => (brilleSeul(c) ? BRILLE : 0) | (renvoieUnReflet(c) ? REFLET : 0));
      this.drapeauxDesTeintes.set(teintes, d);
    }
    return d;
  }

  /** Pose les images du lointain, réduites, dans une bande qui fait le tour de l'horizon. */
  private fairePanorama(): Int16Array {
    const p = new Int16Array(TOUR_DU_CIEL * HORIZON).fill(-1);
    const poserReduite = (nom: 'collines' | 'toits' | 'toits-miroir', x0: number, largeur: number, bas: number, nuit: number) => {
      const { image } = this.facades.texture(nom);
      const hauteur = Math.round((largeur * image.hauteur) / image.largeur);
      for (let y = Math.max(0, bas - hauteur); y < Math.min(HORIZON, bas); y++) {
        const v = Math.floor(((y - (bas - hauteur)) * image.hauteur) / hauteur);
        for (let i = 0; i < largeur; i++) {
          const reg = image.registres[v * image.largeur + Math.floor((i * image.largeur) / largeur)];
          if (reg === TRANSPARENT) continue;
          const x = (((x0 + i) % TOUR_DU_CIEL) + TOUR_DU_CIEL) % TOUR_DU_CIEL;
          p[y * TOUR_DU_CIEL + x] = reg + 1000 * Math.round(nuit * PALIERS_DU_BROUILLARD);
        }
      }
    };
    const { collines, toits } = LOINTAIN;
    poserReduite('collines', collines.milieu - collines.largeur / 2, collines.largeur, collines.bas, collines.nuit);
    for (let k = 0; k < 8; k++) poserReduite(k % 2 ? 'toits-miroir' : 'toits', k * toits.largeur, toits.largeur, toits.bas, toits.nuit);
    return p;
  }

  /** Décalage horizontal pour centrer la mise en page 320px dans `W`. */
  readonly decalageX = Math.floor((W - 320) / 2);
  private memoireDuFond: Uint8Array | null = null;
  private memoireDuCadre: Uint8Array | null = null;

  /**
   * Dessine l'écran dans `sortie` (RGBA, `W` × `H`).
   * `fraction` : la part du pas fixe entamée (0 à 1), pour lisser le glissement entre deux pas.
   */
  dessiner(etat: EtatDeLaVille, fraction: number, sortie: Uint8ClampedArray | Uint8Array): void {
    const t = (etat.pas + fraction) / PAS_PAR_SECONDE;
    if (etat.mode === 'lettre') {
      sortie.set((this.memoireDeLaLettre ??= this.peindreLaLettre()));
      return;
    }
    // Le cadre de bois et ce qui est autour de la vue : gardés, et recopiés d'un coup ; refaits seulement s'ils ont changé.
    sortie.set(this.lInterface(etat, t));
    const cam = cameraDe(etat.x, etat.y, etat.direction, etat.mouvement, avanceeDuPas(etat, fraction));
    this.dessinerLaVue(cam, etat, t, sortie);
    // L'éclair rouge du coup reçu : la vue se teinte de rouge, de moins en moins.
    if (etat.eclair > 0) this.dessinerLEclair(etat.eclair, sortie);
  }

  /** De quoi poser un pixel dans `sortie`, la mise en page de 320 pixels centrée. Pour ce qui se dessine rarement. */
  private poseurDe(sortie: Uint8ClampedArray | Uint8Array, ox = this.decalageX): (x: number, y: number, c: Rgb) => void {
    return (x, y, c) => {
      if (ox + x < 0 || ox + x >= W || y < 0 || y >= H) return;
      const o = (y * W + ox + x) * 4;
      sortie[o] = c[0];
      sortie[o + 1] = c[1];
      sortie[o + 2] = c[2];
      sortie[o + 3] = 255;
    };
  }

  /** L'éclair rouge du coup reçu : la vue se teinte de rouge, de moins en moins, et son cadre aussi. */
  private dessinerLEclair(eclair: number, sortie: Uint8ClampedArray | Uint8Array): void {
    const poser = this.poseurDe(sortie);
    const part = (0.5 * eclair) / ECLAIR;
    for (let y = 0; y < VUE.hauteur; y++) for (let x = 0; x < VUE.largeur; x++) if (bayer(x, y) < part) poser(VUE.x + x, VUE.y + y, this.c.vie);
    this.bord(poser, { x: VUE.x - 2, y: VUE.y - 2, largeur: VUE.largeur + 4, hauteur: VUE.hauteur + 4 }, this.c.vie);
    this.bord(poser, { x: VUE.x - 1, y: VUE.y - 1, largeur: VUE.largeur + 2, hauteur: VUE.hauteur + 2 }, this.c.vie);
  }

  /** La lettre relue, peinte une fois : rien n'y bouge. */
  private memoireDeLaLettre: Uint8Array | null = null;
  private peindreLaLettre(): Uint8Array {
    const f = this.fondSeul().slice();
    this.dessinerLaLettre(this.poseurDe(f));
    return f;
  }

  /**
   * L'écran sans la vue : le cadre, la boussole, les flèches, la vie, l'inventaire, le journal. Il ne change que sur un geste ou
   * un événement : il est gardé, avec la liste de ce qu'il montre, et refait seulement quand un mot de cette liste change.
   */
  private readonly memoireDeLInterface = new Uint8Array(W * H * 4);
  private readonly motsDeLInterface: unknown[] = [];
  private lInterface(etat: EtatDeLaVille, t: number): Uint8Array {
    const { journal, inventaire: inv, curseur } = etat;
    let change = this.noter(0, etat.direction);
    change = this.noter(1, this.flecheTenue) || change;
    change = this.noter(2, etat.vie) || change;
    change = this.noter(3, inv.enMain) || change;
    change = this.noter(4, curseur) || change;
    change = this.noter(5, curseur !== null && Math.floor(t * 4) % 2 === 0) || change;
    for (let l = 0; l < LIGNES_VISIBLES; l++) change = this.noter(6 + l, l < journal.length ? journal[journal.length - 1 - l] : null) || change;
    for (let c = 0, k = 6 + LIGNES_VISIBLES; c < CASES.length; c++) {
      const pile = inv.cases[c];
      change = this.noter(k++, pile ? pile.objet : null) || change;
      change = this.noter(k++, pile ? pile.nombre : 0) || change;
    }
    if (change) {
      this.memoireDeLInterface.set(this.fondEtCadre());
      this.dessinerLInterface(etat, t, this.poseurDe(this.memoireDeLInterface));
    }
    return this.memoireDeLInterface;
  }

  /** Note le k-ième mot de l'interface ; vrai s'il a changé. */
  private noter(k: number, mot: unknown): boolean {
    const mots = this.motsDeLInterface;
    if (k < mots.length && mots[k] === mot) return false;
    mots[k] = mot;
    return true;
  }

  /** L'écran vide : le fond, partout. */
  private fondSeul(): Uint8Array {
    if (!this.memoireDuFond) {
      const f = new Uint8Array(W * H * 4);
      const [r, g, b] = this.c.fond;
      for (let o = 0; o < f.length; o += 4) {
        f[o] = r;
        f[o + 1] = g;
        f[o + 2] = b;
        f[o + 3] = 255;
      }
      this.memoireDuFond = f;
    }
    return this.memoireDuFond;
  }

  /** L'écran vide, avec le cadre de bois de l'habillage s'il y en a un. */
  private fondEtCadre(): Uint8Array {
    if (!this.memoireDuCadre) {
      const f = this.fondSeul().slice();
      if (this.habillage) {
        this.poserImage(this.poseurDe(f, this.habillage.cadre.largeur === W ? 0 : this.decalageX), this.habillage.cadre, 0, 0);
      }
      this.memoireDuCadre = f;
    }
    return this.memoireDuCadre;
  }

  /** Les teintes d'un jeu, un mot par registre, comme dans le tampon (`enUnMot`). */
  private motsDe(teintes: readonly Rgb[]): Int32Array {
    let m = this.motsDesTeintes.get(teintes);
    if (!m) {
      m = new Int32Array(256);
      for (let k = 0; k < teintes.length; k++) m[k] = enUnMot(teintes[k]);
      this.motsDesTeintes.set(teintes, m);
    }
    return m;
  }

  // ---------- La vue ----------

  /**
   * La vue de Peter. Rien n'est posé tout de suite : le tampon garde ce qu'est chaque pixel, du fond vers l'avant,
   * puis la lumière l'éclaire une fois (src/ville/lumiere.ts). Tant que la vue est la même qu'à l'image d'avant
   * (l'œil, les réglages, ce qui vole), le tampon est encore bon : seuls le ciel et l'eau, qui bougent seuls, sont refaits.
   */
  private dessinerLaVue(cam: Camera, etat: EtatDeLaVille, t: number, sortie: Uint8ClampedArray | Uint8Array): void {
    this.camera = cam;
    this.temps = t;
    const R = this.reglagesDuRelief;
    const tombee = neigeTombee(R, t);
    const volants = this.volants(etat);
    const gardee = this.memeVue(cam, etat, t, R, tombee, volants);
    if (gardee) {
      this.vuesGardees++;
      this.effacerLeCiel(etat.direction);
      this.peuplerLeCiel(etat.direction, cam, t);
    } else this.refaireLaVue(cam, etat, t, R, tombee, volants);
    if (this.eauVue) this.peindreLEau(cam, t);
    if (this.cartes) eclairer(this.tampon, this.cartes, cam, t, this.brouillard, sortie, W, VUE.x + this.decalageX, VUE.y, this.partDeLaPuce > 0 ? SANS_HALO : undefined, R, gardee);
    else this.poserSansLumiere(sortie);
    this.poserLaNeigeProche(cam, t, sortie);
  }

  /** Toute la vue, dans le tampon : l'œil a bougé, ou quelque chose a changé devant lui. */
  private refaireLaVue(cam: Camera, etat: EtatDeLaVille, t: number, R: Readonly<ReglagesDuRelief>, tombee: number, volants: readonly Volant[]): void {
    this.tampon.commencer();
    this.numeroDeLaVue++;
    this.seuilDessous = Number.NEGATIVE_INFINITY;
    this.seuilDessus = Number.POSITIVE_INFINITY;
    this.eauVue = false;

    // 1. Ce que cachent les façades, avant de peindre : ni le ciel, ni le sol, ni une façade plus lointaine ne se peignent dessous.
    const cases = casesVues(cam);
    this.mesurerLesFaces(cases);

    // 2. Le ciel et le sol. L'eau est notée, et peinte à la fin : elle bouge seule, comme dans la vue gardée.
    this.tampon.base.set(this.cielsPeints[DIRECTIONS.indexOf(etat.direction)]);
    this.tampon.sorte.fill(FINI, 0, HORIZON * VUE.largeur);
    this.tampon.couche.fill(COUCHE_CIEL, 0, HORIZON * VUE.largeur);
    this.combienPoses = 0;
    this.peuplerLeCiel(etat.direction, cam, t);
    this.peindreLeSol(cam, R);

    // 3. Les cases vues, de la plus lointaine à la plus proche : leurs faces, et ce qui est posé dessus.
    //    Le grand sapin de la place se peint à son rang, entre les cases plus lointaines et les plus proches.
    const [, zSapin] = versCamera(cam, SAPIN_DE_LA_PLACE.x, SAPIN_DE_LA_PLACE.y);
    const nidFouille = etat.drapeaux.nidFouille === true;
    let sapinPose = false;
    let k = 0;
    this.casesPeintes.fill(0);
    this.noterLaCase(etat.x, etat.y);
    this.noterLaCase(Math.floor(cam.ex), Math.floor(cam.ey));
    for (const cv of cases) {
      this.noterLaCase(cv.x, cv.y);
      if (!sapinPose && cv.profondeur < zSapin) {
        sapinPose = true;
        this.poserLeSapin(cam, t);
      }
      for (const face of cv.faces) this.peindreLaFace(face, this.debutsDesFaces[k++], cam, R, tombee);
      if (cv.type === 'tas-de-neige') this.poserDebout(cam, cv.x + 0.5, cv.y + 0.5, this.facades.texture('tas-de-neige').image, 0.8, 0);
      // Un habitant, debout au milieu de sa case.
      const habitant = habitantEn(cv.x, cv.y);
      if (habitant) {
        const image = this.enPied[habitant];
        this.poserDebout(cam, cv.x + 0.5, cv.y + 0.5, image, (TAILLE_EN_PIED * image.largeur) / image.hauteur, 0, LAMPES_FIXES.findIndex((l) => l.porteur === habitant));
      }
      // Le nid, contre sa face sud : on ne le voit que depuis la rue haute.
      if (cv.type === 'nid' && cv.x === NID.x && cv.y === NID.y && cam.ey > NID.y + 1) {
        this.poserDebout(cam, NID.x + 0.5, NID.y + 1 - 0.01, this.facades.texture(nidFouille ? 'nid-vide' : 'nid').image, NID_DANS_LA_VUE.largeur, NID_DANS_LA_VUE.bas);
      }
      // Le chien, au milieu de sa case, au fond de la ruelle.
      if (cv.x === CASE_DU_CHIEN.x && cv.y === CASE_DU_CHIEN.y) {
        const pose = poseDuChien(etat.ennemis.chien);
        this.poserDebout(cam, cv.x + 0.5, cv.y + 0.5, this.lutins[pose], this.largeurDe(pose), 0);
      }
      // Ce qui vole (les corbeaux, la boule de neige) se peint avec la case où il se trouve.
      for (const v of volants) {
        if (v.pose || Math.floor(v.x) !== cv.x || Math.floor(v.y) !== cv.y) continue;
        v.pose = true;
        this.poserDebout(cam, v.x, v.y, v.image, v.largeur, v.hauteur);
      }
    }
    if (!sapinPose) this.poserLeSapin(cam, t);
    // Ce qui vole au-dessus d'une case non listée, celle de Peter ou celle de l'œil : devant tout le reste.
    // Une case cachée derrière un mur n'est pas listée non plus : ce qui vole au-dessus reste caché.
    const ex = Math.floor(cam.ex);
    const ey = Math.floor(cam.ey);
    for (const v of volants) {
      if (v.pose) continue;
      const vx = Math.floor(v.x);
      const vy = Math.floor(v.y);
      if ((vx === etat.x && vy === etat.y) || (vx === ex && vy === ey)) this.poserDebout(cam, v.x, v.y, v.image, v.largeur, v.hauteur);
    }
    // La clé de cette vue, pour l'image suivante (les cases peintes sont connues maintenant).
    this.tailleDeLaCle = this.ecrireLaCle(this.cleGardee, this.imagesGardees, cam, etat, t, R, volants);
  }

  /** Note une case peinte : ce qui vole au-dessus d'elle se voit. */
  private noterLaCase(x: number, y: number): void {
    if (x >= 0 && y >= 0 && x < LARGEUR && y < HAUTEUR) this.casesPeintes[y * LARGEUR + x] = 1;
  }

  /**
   * Mesure chaque face vue, colonne par colonne, de la plus proche à la plus lointaine (l'inverse de l'ordre où on les peint) :
   * sa profondeur, sa place sur l'image, et ses lignes à peindre (`colDe` à `colA`), sans celles qu'une façade plus proche cache.
   * À la fin, `couvreHaut` et `couvreBas` disent, pour chaque colonne de la vue, les lignes que les façades cachent à coup sûr :
   * le ciel et le sol ne s'y peignent pas. Un masque par colonne, comme dans les jeux de couloirs de 1993.
   */
  private mesurerLesFaces(cases: readonly CaseVue[]): void {
    const { largeur, hauteur } = VUE;
    const { couvreHaut, couvreBas, debutsDesFaces } = this;
    couvreHaut.fill(0);
    couvreBas.fill(0);
    let combien = 0;
    for (const cv of cases) combien += cv.faces.length;
    let place = 0;
    for (let c = cases.length - 1; c >= 0; c--) {
      const { faces } = cases[c];
      for (let f = faces.length - 1; f >= 0; f--) {
        const face = faces[f];
        const { image, hauteurEnCases } = this.facades.face(face.x, face.y, face.cote);
        const pleine = pleineDepuis(image);
        const debut = Math.max(0, Math.ceil(face.gauche - 0.5));
        const fin = Math.min(largeur, Math.ceil(face.droite - 0.5));
        debutsDesFaces[--combien] = place;
        if (place + largeur > this.colZ.length) this.agrandirLesColonnes();
        const { colZ, colU, colDe, colA } = this;
        // Le même calcul que `surLaFace` (src/ville/vue.ts), écrit ici : une colonne ne crée plus d'objet.
        const ax = face.a.x;
        const az = face.a.z;
        const au = face.a.u;
        const dx = face.b.x - ax;
        const dz = face.b.z - az;
        const du = face.b.u - au;
        for (let x = debut; x < fin; x++, place++) {
          colDe[place] = 0;
          colA[place] = 0;
          const k = PENTES[x];
          const den = dx - k * dz;
          if (Math.abs(den) < 1e-12) continue;
          const s = (k * az - ax) / den;
          if (s < -1e-6 || s > 1 + 1e-6) continue;
          const part = s < 0 ? 0 : s > 1 ? 1 : s;
          const z = az + part * dz;
          if (z >= Z_LOIN) continue;
          const u = au + part * du;
          colZ[place] = z;
          colU[place] = u;
          const haut = ligneDeHauteur(hauteurEnCases, z);
          const bas = ligneDuSol(z);
          const y0 = Math.max(0, Math.ceil(haut - 0.5));
          const y1 = Math.min(hauteur, Math.ceil(bas - 0.5));
          if (y0 >= y1) continue;
          // Ce qu'une façade plus proche cache déjà en haut ou en bas de cette colonne.
          const cHaut = couvreHaut[x];
          const cBas = couvreBas[x];
          let de = y0;
          let a = y1;
          if (cHaut < cBas) {
            if (de >= cHaut && de < cBas) de = cBas;
            if (a <= cBas && a > cHaut) a = cHaut;
          }
          colDe[place] = de;
          colA[place] = a;
          // Ce que cette face cache à son tour : depuis la première ligne d'où son image est pleine jusqu'en bas (une ligne de
          // moins, par prudence). Un seul morceau par colonne : s'il ne touche pas celui d'avant, le plus grand des deux reste.
          const premiere = pleine[colonneDe(u, image.largeur)];
          if (premiere >= image.hauteur) continue;
          const plein = premiere === 0 ? y0 : Math.max(y0, Math.ceil(haut + (premiere * (bas - haut)) / image.hauteur - 0.5) + 1);
          if (plein >= y1) continue;
          if (cHaut >= cBas) {
            couvreHaut[x] = plein;
            couvreBas[x] = y1;
          } else if (plein <= cBas && y1 >= cHaut) {
            if (plein < cHaut) couvreHaut[x] = plein;
            if (y1 > cBas) couvreBas[x] = y1;
          } else if (y1 - plein > cBas - cHaut) {
            couvreHaut[x] = plein;
            couvreBas[x] = y1;
          }
        }
      }
    }
  }

  /** Deux fois plus de place pour les colonnes des faces : une vue très encombrée. */
  private agrandirLesColonnes(): void {
    const plus = <T extends Float64Array | Int16Array>(a: T): T => {
      const b = new (a.constructor as new (n: number) => T)(a.length * 2);
      b.set(a as never);
      return b;
    };
    this.colZ = plus(this.colZ);
    this.colU = plus(this.colU);
    this.colDe = plus(this.colDe);
    this.colA = plus(this.colA);
  }

  /**
   * Peint une face dans le tampon, ses seules lignes visibles ; `place` : sa première colonne dans les mesures.
   * Ce qui ne dépend que de la colonne se calcule d'abord (`COL`) ; puis on peint ligne par ligne, dans l'ordre de la mémoire :
   * par colonnes, chaque pixel tombait hors du cache du processeur.
   */
  private peindreLaFace(face: FaceVue, place: number, cam: Camera, R: Readonly<ReglagesDuRelief>, tombee: number): void {
    const { image, hauteurEnCases, normales: dessinees, relief: carte } = this.facades.face(face.x, face.y, face.cote);
    const L = image.largeur;
    // La face regarde vers n ; son image va de gauche à droite le long de (n.dy, −n.dx), et de haut en bas.
    const { dx: ndx, dy: ndy } = PAS_DE[face.cote];
    // Le relief au-delà de la lumière (src/gfx/relief.ts) : seulement la nuit, sur les faces qui ont une carte de relief dessinée.
    const carteVue = this.cartes && carte ? carte : null;
    const debut = Math.max(0, Math.ceil(face.gauche - 0.5));
    const fin = Math.min(VUE.largeur, Math.ceil(face.droite - 0.5));
    const decalage = place - debut;
    const { colZ, colU, colDe, colA } = this;
    let premiere = VUE.hauteur;
    let derniere = 0;
    for (let x = debut; x < fin; x++) {
      const p = decalage + x;
      const de = colDe[p];
      const a = colA[p];
      if (de >= a) continue;
      if (de < premiere) premiere = de;
      if (a > derniere) derniere = a;
      const z = colZ[p];
      const haut = ligneDeHauteur(hauteurEnCases, z);
      COL.haut[x] = haut;
      COL.portee[x] = ligneDuSol(z) - haut;
      COL.brume[x] = auPalier(PLEIN_BROUILLARD * lointain(z));
      COL.colonne[x] = colonneDe(colU[p], L);
      COL.place[x] = colU[p] * L;
      // La parallaxe : le regard vers ce point de la face, le long de l'image (vt) et vers le fond du mur (vn), en cases.
      const k = PENTES[x];
      const ox = z * (cam.fx + k * cam.rx);
      const oy = z * (cam.fy + k * cam.ry);
      const vn = -(ox * ndx + oy * ndy);
      const vt = ox * ndy - oy * ndx;
      COL.fond[x] = vn;
      COL.glisse[x] = vn > 1e-6 ? Math.max(-3, Math.min(3, vt / vn)) : 0;
    }
    if (premiere >= derniere) return;
    this.pourLaFace.image = image;
    // Le relief dessiné de la face, s'il y en a un ; sinon, celui que donne la clarté de l'image.
    this.pourLaFace.normales = dessinees ?? normalesDe(image);
    this.pourLaFace.occ = carteVue && R.creux ? creux(carteVue, R.profondeur) : null;
    this.pourLaFace.seuils = carteVue && R.neige ? neigeDesRebords(carteVue, R.profondeur) : null;
    this.pourLaFace.demis = carteVue && R.parallaxe ? demiEnfoncements(carteVue, R.profondeur) : null;
    this.pourLaFace.tombee = tombee;
    this.pourLaFace.indice = this.cartes ? this.cartes.indiceDeLaFace(face.x, face.y, face.cote) : -1;
    this.pourLaFace.mots = this.motsDe(this.teintes);
    this.pourLaFace.faits = this.drapeauxDe(this.teintes);
    for (let y = premiere; y < derniere; y++) this.peindreLaLigneDeLaFace(y, debut, fin, decalage, ndx, ndy);
  }

  /** La ligne `y` de la face en cours (`pourLaFace`, `COL`), de la colonne `debut` à `fin` (exclue). */
  private peindreLaLigneDeLaFace(y: number, debut: number, fin: number, decalage: number, ndx: number, ndy: number): void {
    const { image, normales, occ, seuils, demis, tombee, indice, mots, faits } = this.pourLaFace;
    const { largeur, base, sorte, couche, drapeaux, z: tz, nx, ny, nz, voile, porteur, creux: creuses, ref, u: tu, v: tv } = this.tampon;
    const { colZ, colU, colDe, colA } = this;
    const { registres, largeur: L, hauteur: H } = image as ImageIndexee;
    const { nx: inx, ny: iny, nz: inz } = normales as Normales;
    let dessous = this.seuilDessous;
    let dessus = this.seuilDessus;
    for (let x = debut, i = y * largeur + debut; x < fin; x++, i++) {
      const p = decalage + x;
      if (y < colDe[p] || y >= colA[p]) continue;
      const z = colZ[p];
      const part = (y + 0.5 - COL.haut[x]) / COL.portee[x];
      const fv = part * H;
      const j0 = (fv >= H ? H - 1 : fv | 0) * L + COL.colonne[x];
      let j = j0;
      const vn = COL.fond[x];
      if (demis !== null && vn > 1e-6) {
        // `parallaxe` (src/gfx/relief.ts), écrite ici : trois pas, en pixels de l'image par pixel d'enfoncement (l'image a autant
        // de pixels par case en largeur et en hauteur). Le premier pas lit le pixel d'origine ; s'il retombe sur lui, c'est fini.
        // `demis` : la moitié de l'enfoncement de chaque pixel, faite une fois ; le nombre est le même, sans attendre deux calculs.
        const pente = ((y + 0.5 - HORIZON) * z) / FOCALE / vn;
        const av = pente < -3 ? -3 : pente > 3 ? 3 : pente;
        const au = COL.glisse[x];
        const pu = COL.place[x];
        const d0 = demis[j0];
        let px = pu + au * (d0 + d0);
        let py = fv + av * (d0 + d0);
        j = (py < 0 ? 0 : py >= H ? H - 1 : py | 0) * L + (px < 0 ? 0 : px >= L ? L - 1 : px | 0);
        if (j !== j0) {
          const d1 = d0 + demis[j];
          px = pu + au * d1;
          py = fv + av * d1;
          const d2 = 0.5 * d1 + demis[(py < 0 ? 0 : py >= H ? H - 1 : py | 0) * L + (px < 0 ? 0 : px >= L ? L - 1 : px | 0)];
          px = pu + au * d2;
          py = fv + av * d2;
          j = (py < 0 ? 0 : py >= H ? H - 1 : py | 0) * L + (px < 0 ? 0 : px >= L ? L - 1 : px | 0);
        }
      }
      let reg = registres[j];
      // Glissé hors du dessin (au-dessus d'un toit) : le pixel d'origine.
      if (reg === TRANSPARENT && j !== j0) {
        j = j0;
        reg = registres[j];
      }
      if (reg === TRANSPARENT) continue;
      sorte[i] = FACE;
      couche[i] = COUCHE_FIXE;
      tz[i] = z;
      voile[i] = COL.brume[x];
      porteur[i] = -1;
      ref[i] = indice;
      tu[i] = colU[p];
      tv[i] = part;
      creuses[i] = occ !== null ? occ[j] : 0;
      if (seuils !== null) {
        // Les seuils de neige des pixels vus, de part et d'autre de la neige tombée : entre eux, la vue ne change pas.
        const seuil = seuils[j];
        if (seuil <= tombee) {
          if (seuil > dessous) dessous = seuil;
          // La neige qui tient : blanche, son dessus tourné vers le ciel, et qui scintille.
          base[i] = NEIGE_DES_REBORDS;
          nx[i] = ndx * 0.8;
          ny[i] = ndy * 0.8;
          nz[i] = 0.6;
          drapeaux[i] = REFLET;
          continue;
        }
        if (seuil < dessus) dessus = seuil;
      }
      const tx = inx[j];
      const tn = inz[j];
      base[i] = mots[reg];
      nx[i] = ndx * tn + ndy * tx;
      ny[i] = ndy * tn - ndx * tx;
      nz[i] = -iny[j];
      drapeaux[i] = faits[reg];
    }
    this.seuilDessous = dessous;
    this.seuilDessus = dessus;
  }

  /**
   * Le sol : les pavés sous la neige, et au fond, la nuit. L'eau de la Sarre est seulement notée (`COUCHE_EAU`), `peindreLEau` la peint.
   * Le point du sol sous chaque pixel est celui de `solSous` (src/ville/vue.ts), calculé ici sans rien créer.
   */
  private peindreLeSol(cam: Camera, R: Readonly<ReglagesDuRelief>): void {
    const { largeur, hauteur, base, sorte, couche, drapeaux, z: tz, nx, ny, nz, voile, porteur, creux: creuses } = this.tampon;
    const { couvreHaut, couvreBas } = this;
    const { image, relief } = this.facades.texture('sol');
    // Les normales du sol ne changent pas : on les prend une fois, pas à chaque pixel.
    const normales = relief ? normalesDuRelief(relief, RELIEF_DU_SOL) : normalesDe(image, RELIEF_DU_SOL);
    const occ = this.cartes && R.creux && relief ? creux(relief, R.profondeur) : null;
    const mots = this.motsDe(this.teintes);
    const faits = this.drapeauxDe(this.teintes);
    const { registres, largeur: L, hauteur: H } = image;
    const { ex, ey, fx, fy, rx, ry } = cam;
    for (let y = HORIZON; y < hauteur; y++) {
      const debut = y * largeur;
      const zSol = (FOCALE * HAUTEUR_OEIL) / (y + 0.5 - HORIZON);
      couche.fill(COUCHE_FIXE, debut, debut + largeur);
      if (zSol >= Z_LOIN) {
        sorte.fill(FINI, debut, debut + largeur);
        base.fill(enUnMot(this.brouillard), debut, debut + largeur);
        continue;
      }
      sorte.fill(SOL, debut, debut + largeur);
      tz.fill(zSol, debut, debut + largeur);
      voile.fill(auPalier(voileDuSol(zSol)), debut, debut + largeur);
      porteur.fill(-1, debut, debut + largeur);
      for (let x = 0, i = debut; x < largeur; x++, i++) {
        if (y >= couvreHaut[x] && y < couvreBas[x]) continue;
        const k = PENTES[x];
        const wx = ex + zSol * (fx + k * rx);
        const wy = ey + zSol * (fy + k * ry);
        const cx = Math.floor(wx);
        const cy = Math.floor(wy);
        if (estDeLEau(cx, cy)) {
          couche[i] = COUCHE_EAU;
          this.eauVue = true;
          continue;
        }
        // Bornés : juste sous zéro, wx − cx peut valoir 1 tout rond (l'arrondi des nombres à virgule).
        const u = ((wx - cx) * L) | 0;
        const v = ((wy - cy) * H) | 0;
        const j = (v < H ? v : H - 1) * L + (u < L ? u : L - 1);
        const reg = registres[j];
        // Le sol : u vers l'est, v vers le sud, et sa flèche regarde le ciel.
        base[i] = mots[reg];
        nx[i] = normales.nx[j];
        ny[i] = normales.ny[j];
        nz[i] = normales.nz[j];
        drapeaux[i] = faits[reg];
        creuses[i] = occ !== null ? occ[j] : 0;
      }
    }
  }

  /**
   * L'eau de la Sarre, sur ses seuls pixels (`COUCHE_EAU`) : trois teintes de vagues. Elle renvoie la lumière ;
   * sa surface penche avec les vagues, et le reflet danse. Ce qui ne dépend que d'une coordonnée se garde tant qu'elle ne change pas :
   * le long d'une ligne de l'écran, l'œil regarde droit vers un point cardinal, l'une des deux est la même partout.
   */
  private peindreLEau(cam: Camera, t: number): void {
    const { largeur, hauteur, base, couche, nx, ny, nz, drapeaux, creux: creuses } = this.tampon;
    const eauClaire = enUnMot(this.c.eauClaire);
    const eau = enUnMot(this.c.eau);
    const eauSombre = enUnMot(this.c.eauSombre);
    const { ex, ey, fx, fy, rx, ry } = cam;
    let wxAvant = Number.NaN;
    let wyAvant = Number.NaN;
    let penche = 0;
    let penteX = 0;
    let penteY = 0;
    let vagueY = 0;
    for (let y = HORIZON; y < hauteur; y++) {
      const zSol = (FOCALE * HAUTEUR_OEIL) / (y + 0.5 - HORIZON);
      for (let x = 0, i = y * largeur; x < largeur; x++, i++) {
        if (couche[i] !== COUCHE_EAU) continue;
        const k = PENTES[x];
        const wx = ex + zSol * (fx + k * rx);
        const wy = ey + zSol * (fy + k * ry);
        if (wy !== wyAvant) {
          wyAvant = wy;
          penche = Math.sin(wy * 5 + t);
          vagueY = Math.sin(wy * 13 - t * 2.3);
          penteY = 0.25 * Math.cos(wy * 13 - t * 2.3);
        }
        if (wx !== wxAvant) {
          wxAvant = wx;
          penteX = 0.25 * Math.cos(wx * 9 + t * 1.7);
        }
        const vague = Math.sin(wx * 9 + t * 1.7 + penche) + vagueY;
        const c = vague > 1.5 ? eauClaire : vague > 0.2 && bayer(x, y) < 0.5 ? eau : eauSombre;
        const l = Math.sqrt(penteX * penteX + penteY * penteY + 1);
        base[i] = c;
        nx[i] = penteX / l;
        ny[i] = penteY / l;
        nz[i] = 1 / l;
        drapeaux[i] = REFLET;
        creuses[i] = 0;
      }
    }
  }

  /** Remet le ciel sous les étoiles et les flocons de l'image d'avant, là où il se voit encore. */
  private effacerLeCiel(direction: Direction): void {
    const { base, couche } = this.tampon;
    const ciel = this.cielsPeints[DIRECTIONS.indexOf(direction)];
    for (let k = 0; k < this.combienPoses; k++) {
      const i = this.poses[k];
      if (couche[i] !== COUCHE_CIEL) continue;
      base[i] = ciel[i];
    }
    this.combienPoses = 0;
  }

  /**
   * Ce qui bouge dans le ciel : les étoiles, qui scintillent, derrière le lointain ; la neige du fond, des points pâles que le sol
   * et les maisons cachent. Chaque point posé est noté, pour l'effacer à l'image suivante : comme les bobs de l'Amiga.
   */
  private peuplerLeCiel(direction: Direction, cam: Camera, t: number): void {
    const { largeur } = VUE;
    const decalage = DIRECTIONS.indexOf(direction) * largeur;
    for (const e of this.etoiles) {
      const x = (((e.x - decalage) % TOUR_DU_CIEL) + TOUR_DU_CIEL) % TOUR_DU_CIEL;
      if (x < largeur && this.panorama[e.y * TOUR_DU_CIEL + x + decalage] === -1) this.poserAuCiel(e.y * largeur + x, enUnMot(this.teintesEtoiles[(e.teinte + Math.floor(t * 2 + e.x)) % 3]));
    }
    const [loin, pale] = this.teintesDeLaNeige;
    const n = this.neige.placer(cam, t, 0, 1 - this.partDeLaPuce);
    for (let k = 0; k < n; k++) {
      const x = this.neige.x[k];
      const y = this.neige.y[k];
      if (y < HORIZON) this.poserAuCiel(y * largeur + x, enUnMot((x + y) & 1 ? loin : pale));
    }
  }

  private poserAuCiel(i: number, c: number): void {
    const { base, couche } = this.tampon;
    if (couche[i] !== COUCHE_CIEL) return;
    base[i] = c;
    this.poses[this.combienPoses++] = i;
  }

  /** Le ciel des quatre directions, une teinte par ligne, et son lointain : peint une fois. `teintes` : celles du lointain. */
  private peindreLesCiels(teintes: readonly Rgb[]): Int32Array[] {
    // Chaque teinte du lointain sous son voile, mêlée une fois : le panorama n'en a que quelques centaines (0 : pas encore mêlée).
    const melees = new Int32Array(1000 * (PALIERS_DU_BROUILLARD + 1));
    const meler = (reg: number) => {
      const palier = Math.floor(reg / 1000);
      return (melees[reg] = enUnMot(palier <= 0 ? teintes[reg] : melanger(teintes[reg % 1000], this.brouillard, palier / PALIERS_DU_BROUILLARD)));
    };
    return DIRECTIONS.map((_, d) => {
      const f = new Int32Array(VUE.largeur * HORIZON);
      for (let y = 0; y < HORIZON; y++) {
        const ciel = enUnMot(this.ciel[y]);
        const loin = y * TOUR_DU_CIEL + d * VUE.largeur;
        for (let x = 0; x < VUE.largeur; x++) {
          const reg = this.panorama[loin + x];
          f[y * VUE.largeur + x] = reg === -1 ? ciel : melees[reg] || meler(reg);
        }
      }
      return f;
    });
  }

  /** Sans lumière : chaque pixel du tampon garde sa teinte, voilée par le brouillard. Le pixel art seul, pour les essais. */
  private poserSansLumiere(sortie: Uint8ClampedArray | Uint8Array): void {
    const { largeur, hauteur, base, sorte, voile } = this.tampon;
    const poser = this.poseurDe(sortie);
    for (let y = 0, i = 0; y < hauteur; y++)
      for (let x = 0; x < largeur; x++, i++) {
        const c: Rgb = [base[i] & 255, (base[i] >> 8) & 255, (base[i] >> 16) & 255];
        poser(VUE.x + x, VUE.y + y, sorte[i] === FINI || voile[i] <= 0 ? c : melanger(c, this.brouillard, voile[i]));
      }
  }

  /** La neige proche, devant tout : le vent la pousse, et elle file en traits dans la rafale. */
  private poserLaNeigeProche(cam: Camera, t: number, sortie: Uint8ClampedArray | Uint8Array): void {
    const [, pale, claire, blanche] = this.teintesDeLaNeige;
    const { x, y, trait } = this.neige;
    let n = this.neige.placer(cam, t, 1, 1 - this.partDeLaPuce);
    for (let k = 0; k < n; k++) {
      this.point(sortie, x[k], y[k], blanche);
      if (trait[k]) this.point(sortie, x[k] - Math.sign(trait[k]), y[k], pale);
    }
    n = this.neige.placer(cam, t, 2, 1 - this.partDeLaPuce);
    for (let k = 0; k < n; k++) {
      const cote = Math.sign(trait[k]);
      for (let p = 1; p <= Math.abs(trait[k]); p++) {
        this.point(sortie, x[k] - cote * p * 2, y[k] - p + 1, claire);
        this.point(sortie, x[k] - cote * (p * 2 - 1), y[k] - p + 1, claire);
      }
      this.point(sortie, x[k], y[k], blanche);
      this.point(sortie, x[k] + 1, y[k], blanche);
      this.point(sortie, x[k], y[k] + 1, blanche);
      this.point(sortie, x[k] + 1, y[k] + 1, claire);
    }
  }

  /** Un point dans la vue, s'il n'en sort pas. */
  private point(sortie: Uint8ClampedArray | Uint8Array, x: number, y: number, c: Rgb): void {
    if (x < 0 || y < 0 || x >= VUE.largeur || y >= VUE.hauteur) return;
    const o = ((VUE.y + y) * W + this.decalageX + VUE.x + x) * 4;
    sortie[o] = c[0];
    sortie[o + 1] = c[1];
    sortie[o + 2] = c[2];
    sortie[o + 3] = 255;
  }

  /** La clé de la vue gardée : tout ce dont dépend le tampon, hors le ciel et l'eau. Et celle de l'image en cours. */
  private readonly cleGardee = new Float64Array(TAILLE_DE_LA_CLE);
  private readonly cleEnCours = new Float64Array(TAILLE_DE_LA_CLE);
  private tailleDeLaCle = -1;
  private readonly imagesGardees: unknown[] = [];
  private readonly imagesEnCours: unknown[] = [];
  /** La neige des rebords : la vue ne change pas tant que la neige tombée reste entre ces deux seuils (ceux des pixels vus). */
  private seuilDessous = Number.NEGATIVE_INFINITY;
  private seuilDessus = Number.POSITIVE_INFINITY;
  /** Les cases peintes à la dernière vue refaite (1), sur la grille de la carte : ce qui vole au-dessus d'elles se voit. */
  private readonly casesPeintes = new Uint8Array(LARGEUR * HAUTEUR);
  /** De l'eau se voit dans la vue gardée. */
  private eauVue = false;
  /** Le nombre d'images où la vue a été gardée (les essais, le banc). */
  vuesGardees = 0;

  /** La prochaine image refait toute la vue (les essais ; un réglage changé hors de ce que la clé regarde). */
  oublierLaVue(): void {
    this.tailleDeLaCle = -1;
  }

  /**
   * Écrit dans `c` et `images` la clé de la vue : l'œil, la case de Peter, le nid, les réglages du relief, les lumières du sapin,
   * la pose du chien, et ce qui vole au-dessus d'une case peinte (sa place, sa pose). Ce qui vole ailleurs n'est pas peint :
   * seul compte qu'il y reste. Rend la longueur de la clé, ou −1 si elle ne tient pas.
   */
  private ecrireLaCle(
    c: Float64Array,
    images: unknown[],
    cam: Camera,
    etat: EtatDeLaVille,
    t: number,
    R: Readonly<ReglagesDuRelief>,
    volants: readonly Volant[],
  ): number {
    images.length = 0;
    let n = 0;
    c[n++] = cam.ex;
    c[n++] = cam.ey;
    c[n++] = cam.fx;
    c[n++] = cam.fy;
    c[n++] = cam.rx;
    c[n++] = cam.ry;
    c[n++] = etat.x;
    c[n++] = etat.y;
    c[n++] = etat.drapeaux.nidFouille === true ? 1 : 0;
    c[n++] = R.creux ? 1 : 0;
    c[n++] = R.neige ? 1 : 0;
    c[n++] = R.parallaxe ? 1 : 0;
    c[n++] = R.profondeur;
    for (let k = 0; k < this.sapin.cycles.length; k++) c[n++] = Math.floor(t * this.sapin.cycles[k].vitesse);
    images.push(this.lutins[poseDuChien(etat.ennemis.chien)]);
    const peintes = this.casesPeintes;
    for (let k = 0; k < volants.length; k++) {
      if (n + 5 > TAILLE_DE_LA_CLE) return -1;
      const v = volants[k];
      const cx = Math.floor(v.x);
      const cy = Math.floor(v.y);
      const peint = cx >= 0 && cy >= 0 && cx < LARGEUR && cy < HAUTEUR && peintes[cy * LARGEUR + cx] === 1;
      c[n++] = peint ? 1 : 0;
      c[n++] = peint ? v.x : 0;
      c[n++] = peint ? v.y : 0;
      c[n++] = peint ? v.hauteur : 0;
      c[n++] = peint ? v.largeur : 0;
      images.push(peint ? v.image : null);
    }
    return n;
  }

  /** La vue est-elle la même qu'à l'image d'avant ? La même clé, et la neige tombée entre les mêmes seuils. */
  private memeVue(
    cam: Camera,
    etat: EtatDeLaVille,
    t: number,
    R: Readonly<ReglagesDuRelief>,
    tombee: number,
    volants: readonly Volant[],
  ): boolean {
    if (this.tailleDeLaCle < 0) return false;
    const c = this.cleEnCours;
    const images = this.imagesEnCours;
    const n = this.ecrireLaCle(c, images, cam, etat, t, R, volants);
    if (n !== this.tailleDeLaCle || images.length !== this.imagesGardees.length || tombee < this.seuilDessous || tombee >= this.seuilDessus) return false;
    for (let k = 0; k < n; k++) if (c[k] !== this.cleGardee[k]) return false;
    for (let k = 0; k < images.length; k++) if (images[k] !== this.imagesGardees[k]) return false;
    return true;
  }

  /** La largeur d'une pose dans la vue, en cases : celle de sa famille, à l'échelle de sa pose de référence. */
  private largeurDe(pose: Pose): number {
    const famille = pose.split('-')[0] as keyof typeof LARGEURS;
    const reference = { corbeau: 'corbeau-perche', chien: 'chien-grogne', boule: 'boule-vol' }[famille] as Pose;
    return (LARGEURS[famille] * this.lutins[pose].largeur) / this.lutins[reference].largeur;
  }

  /** Ce qui vole dans la vue : les corbeaux qui ne sont pas partis, la boule de neige lancée. */
  private volants(etat: EtatDeLaVille): Volant[] {
    const v: Volant[] = [];
    for (const c of etat.ennemis.corbeaux) {
      if (c.etat === 'parti') continue;
      const p = positionDuCorbeau(c);
      const pose = poseDuCorbeau(c, etat.temps);
      v.push({ x: p.x, y: p.y, hauteur: p.hauteur, image: this.lutins[pose], largeur: this.largeurDe(pose), pose: false });
    }
    if (etat.boule) {
      const pose = poseDeLaBoule(etat.boule);
      v.push({ x: etat.boule.x, y: etat.boule.y, hauteur: 0.35, image: this.lutins[pose], largeur: this.largeurDe(pose), pose: false });
    }
    return v;
  }

  /**
   * Pose une image debout, face à l'œil, au point (wx, wy) de la carte, réduite au plus proche pixel selon la distance :
   * `largeurEnCases` de large, son bas à `hauteurDuBas` cases du sol. `porteur` : la lampe fixe que tient cet habitant, ou −1.
   */
  private poserDebout(cam: Camera, wx: number, wy: number, image: ImageIndexee, largeurEnCases: number, hauteurDuBas: number, porteur = -1): void {
    const [x, z] = versCamera(cam, wx, wy);
    if (z < Z_PRES || z >= Z_LOIN) return;
    const l = (FOCALE * largeurEnCases) / z;
    const h = (l * image.hauteur) / image.largeur;
    const bas = hauteurDuBas ? ligneDeHauteur(hauteurDuBas, z) : ligneDuSol(z);
    this.peindreDebout(cam, wx, wy, image, image.registres, this.teintes, colonneAEcran(x, z), bas, l, h, z, hauteurDuBas, (largeurEnCases * image.hauteur) / image.largeur, porteur);
  }

  /** Le grand sapin, debout à son coin de la place, réduit au plus proche pixel, ses boules qui scintillent. */
  private poserLeSapin(cam: Camera, t: number): void {
    const { image, cycles } = this.sapin;
    const S = SAPIN_DE_LA_PLACE;
    const [x, z] = versCamera(cam, S.x, S.y);
    if (z < Z_PRES || z >= Z_LOIN) return;
    const h = (FOCALE * S.hauteur) / z;
    const l = (h * image.largeur) / image.hauteur;
    // Ses registres à cet instant : refaits seulement quand une de ses lumières change.
    const vus = this.registresDuSapin;
    let memes = true;
    for (let k = 0; k < cycles.length; k++) {
      const pas = Math.floor(t * cycles[k].vitesse);
      if (this.pasDuSapin[k] !== pas) {
        this.pasDuSapin[k] = pas;
        memes = false;
      }
    }
    if (!memes || !this.sapinLu) {
      for (let y = 0; y < image.hauteur; y++) this.sapin.registresDeLaLigne(y, t, vus.subarray(y * image.largeur, (y + 1) * image.largeur));
      this.sapinLu = true;
    }
    this.peindreDebout(cam, S.x, S.y, image, vus, this.teintesDuSapin, colonneAEcran(x, z), ligneDuSol(z), l, h, z, 0, S.hauteur, -1);
  }

  /**
   * Peint dans le tampon une image debout, au point (wx, wy) : `milieu`, sa colonne du milieu ; `bas`, sa dernière ligne ; `l` et `h`,
   * sa taille à l'écran ; `registres`, ce qu'elle montre à cet instant. Elle fait face à l'œil, son relief vient de sa clarté,
   * et ce que les lumières voient d'elle se calcule à son pied (`basEnCases`) et à sa tête (`hautEnCases` au-dessus).
   */
  private peindreDebout(
    cam: Camera,
    wx: number,
    wy: number,
    image: ImageIndexee,
    registres: Uint8Array,
    teintes: readonly Rgb[],
    milieu: number,
    bas: number,
    l: number,
    h: number,
    z: number,
    basEnCases: number,
    hautEnCases: number,
    porteur: number,
  ): void {
    const x0 = Math.max(0, Math.ceil(milieu - l / 2 - 0.5));
    const x1 = Math.min(VUE.largeur, Math.ceil(milieu + l / 2 - 0.5));
    const y0 = Math.max(0, Math.ceil(bas - h - 0.5));
    const y1 = Math.min(VUE.hauteur, Math.ceil(bas - 0.5));
    if (x0 >= x1 || y0 >= y1) return;
    const tampon = this.tampon;
    const { largeur, base, sorte, couche, drapeaux, z: tz, nx, ny, nz, voile, porteur: porteurs, creux: creuses, ref: refs } = tampon;
    const ref = this.cartes ? tampon.debout(this.cartes, wx, wy, basEnCases, basEnCases + hautEnCases) : -1;
    if (porteur >= 0) tampon.avecPorteur = true;
    const normales = normalesDe(image);
    const mots = this.motsDe(teintes);
    const faits = this.drapeauxDe(teintes);
    const brume = auPalier(PLEIN_BROUILLARD * lointain(z));
    const { fx, fy, rx, ry } = cam;
    const L = image.largeur;
    const H = image.hauteur;
    // La colonne de l'image sous chaque colonne de la vue, une fois ; puis ligne par ligne.
    const colonnes = this.colonnesDebout;
    for (let x = x0; x < x1; x++) colonnes[x] = Math.min(L - 1, Math.floor(((x + 0.5 - (milieu - l / 2)) / l) * L));
    for (let y = y0; y < y1; y++) {
      const ligne = Math.min(H - 1, Math.floor(((y + 0.5 - (bas - h)) / h) * H)) * L;
      for (let x = x0, i = y * largeur + x0; x < x1; x++, i++) {
        const j = ligne + colonnes[x];
        const reg = registres[j];
        if (reg === TRANSPARENT) continue;
        const tx = normales.nx[j];
        const ty = normales.ny[j];
        const tn = normales.nz[j];
        sorte[i] = DEBOUT;
        couche[i] = COUCHE_FIXE;
        base[i] = mots[reg];
        tz[i] = z;
        nx[i] = -fx * tn + rx * tx;
        ny[i] = -fy * tn + ry * tx;
        nz[i] = -ty;
        voile[i] = brume;
        drapeaux[i] = faits[reg];
        porteurs[i] = porteur;
        creuses[i] = 0;
        refs[i] = ref;
      }
    }
  }

  // ---------- L'interface ----------

  private rect(poser: (x: number, y: number, c: Rgb) => void, r: Rect, c: Rgb): void {
    for (let y = r.y; y < r.y + r.hauteur; y++) for (let x = r.x; x < r.x + r.largeur; x++) poser(x, y, c);
  }

  /** Un cadre en relief : clair en haut à gauche, sombre en bas à droite (ou l'inverse, creusé). */
  private relief(poser: (x: number, y: number, c: Rgb) => void, r: Rect, creuse: boolean): void {
    const [haut, bas] = creuse ? [this.c.sombre, this.c.clair] : [this.c.clair, this.c.sombre];
    for (let x = r.x; x < r.x + r.largeur; x++) {
      poser(x, r.y, haut);
      poser(x, r.y + r.hauteur - 1, bas);
    }
    for (let y = r.y; y < r.y + r.hauteur; y++) {
      poser(r.x, y, haut);
      poser(r.x + r.largeur - 1, y, bas);
    }
  }

  /** Un cadre d'un pixel. */
  private bord(poser: (x: number, y: number, c: Rgb) => void, r: Rect, c: Rgb): void {
    for (let x = r.x; x < r.x + r.largeur; x++) {
      poser(x, r.y, c);
      poser(x, r.y + r.hauteur - 1, c);
    }
    for (let y = r.y; y < r.y + r.hauteur; y++) {
      poser(r.x, y, c);
      poser(r.x + r.largeur - 1, y, c);
    }
  }

  /** Une image de l'habillage, son coin en (x, y) ; `jusqua` : seulement ses colonnes avant celle-là (la jauge de vie). */
  private poserImage(poser: (x: number, y: number, c: Rgb) => void, image: ImageIndexee, x: number, y: number, jusqua = image.largeur): void {
    for (let j = 0; j < image.hauteur; j++) {
      for (let i = 0; i < jusqua; i++) {
        const r = image.registres[j * image.largeur + i];
        if (r !== TRANSPARENT) poser(x + i, y + j, this.teintes[r]);
      }
    }
  }

  /** L'icône d'un objet, au milieu d'une case. */
  private poserIcone(poser: (x: number, y: number, c: Rgb) => void, objet: ObjetDeLaVille, r: Rect): void {
    const l = this.icones[objet];
    poserLutin(l, poser, 'coin', r.x + Math.floor((r.largeur - l.image.largeur) / 2), r.y + Math.floor((r.hauteur - l.image.hauteur) / 2));
  }

  /** Un nombre en blanc, cerné de noir pour se lire sur l'icône. */
  private chiffre(poser: (x: number, y: number, c: Rgb) => void, texte: string, x: number, y: number, c: Rgb = this.c.texte): void {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) this.texte(poser, texte, x + dx, y + dy, this.c.sombre);
    this.texte(poser, texte, x, y, c);
  }

  /** La lettre relue, en plein écran. */
  private dessinerLaLettre(poser: (x: number, y: number, c: Rgb) => void): void {
    const L = LETTRE_RELUE;
    const feuille = { x: L.x, y: L.y, largeur: L.largeur, hauteur: L.hauteur };
    // L'ombre, la feuille, un peu froissée par tramage.
    this.rect(poser, { ...feuille, x: feuille.x + 3, y: feuille.y + 3 }, this.c.sombre);
    for (let y = feuille.y; y < feuille.y + feuille.hauteur; y++) {
      for (let x = feuille.x; x < feuille.x + feuille.largeur; x++) poser(x, y, bayer(x, y) < 0.08 + 0.1 * Math.max(0, Math.sin(x * 0.05 + y * 0.03)) ? this.c.papierOmbre : this.c.papier);
    }
    // La marge rouge, les lignes du cahier sous chaque ligne de texte.
    for (let y = feuille.y; y < feuille.y + feuille.hauteur; y++) poser(L.x + 14, y, this.c.marge);
    const lignes = lignesDeLaLettre();
    for (const { y } of lignes) for (let x = feuille.x; x < feuille.x + feuille.largeur; x++) if (x !== L.x + 14) poser(x, y + 11, this.c.ligneDuCahier);
    for (const { texte, y } of lignes) this.texte(poser, texte, L.x + 20, y, this.c.encre);
    // La signature, noyée par l'eau : une tache d'encre délavée.
    const bas = lignes[lignes.length - 1].y + 20;
    for (let y = bas; y < bas + 14; y++) {
      for (let x = L.x + 170; x < L.x + 250; x++) {
        const d = ((x - L.x - 210) / 40) ** 2 + ((y - bas - 7) / 7) ** 2;
        if (d < 1 && bayer(x, y) < 1 - d) poser(x, y, d < 0.4 ? this.c.encre : this.c.tache);
      }
    }
  }

  private texte(poser: (x: number, y: number, c: Rgb) => void, texte: string, x: number, y: number, c: Rgb): void {
    [...auFormat(texte)].forEach((ch, i) => {
      for (const [gx, gy] of glyphPixels(ch)) {
        const px = x + i * 6 + gx;
        if (px >= 0 && px < W && y + gy >= 0 && y + gy < H) poser(px, y + gy, c);
      }
    });
  }

  /** L'écran habillé : le cadre est déjà posé, il reste ce qui change. */
  private dessinerLHabillage(h: Habillage, etat: EtatDeLaVille, t: number, poser: (x: number, y: number, c: Rgb) => void): void {
    // La boussole : la direction du regard en or sur la rose de givre ; dans les cartouches, celles d'un quart de tour.
    const i = DIRECTIONS.indexOf(etat.direction);
    const auMilieu = (r: Rect) => [r.x + Math.floor((r.largeur - 5) / 2), r.y + Math.floor(r.hauteur / 2) - 7] as const;
    const [gx, gy] = auMilieu(CARTOUCHES[0]);
    const [dx, dy] = auMilieu(CARTOUCHES[1]);
    const [rx, ry] = auMilieu(ROSE);
    this.texte(poser, LETTRES[DIRECTIONS[(i + 3) % 4]], gx, gy, this.c.pale);
    this.texte(poser, LETTRES[DIRECTIONS[(i + 1) % 4]], dx, dy, this.c.pale);
    this.chiffre(poser, LETTRES[etat.direction], rx, ry, this.c.or);

    // Les six flèches : celle qu'on tient s'enfonce et s'éclaire.
    for (const f of FLECHES) {
      const images = h.fleches[f.action];
      this.poserImage(poser, this.flecheTenue === f.action ? images.enfoncee : images.repos, f.rect.x, f.rect.y);
    }

    // La vie : la lumière rouge remplit le tube de gauche à droite.
    const plein = Math.round((TUBE.largeur * Math.max(0, etat.vie)) / VIE_MAX);
    if (etat.vie > 0) this.poserImage(poser, h.vie, VIE.x, VIE.y, etat.vie >= VIE_MAX ? h.vie.largeur : TUBE.x - VIE.x + plein);

    // L'objet en main, les huit cases, le journal.
    const inv = etat.inventaire;
    const enMain = objetEnMain(inv) as ObjetDeLaVille | null;
    if (enMain) this.poserIcone(poser, enMain, EN_MAIN);
    CASES.forEach((r, k) => {
      const pile = inv.cases[k];
      if (pile) {
        this.poserIcone(poser, pile.objet as ObjetDeLaVille, r);
        if (pile.nombre > 1) this.chiffre(poser, String(pile.nombre), r.x + r.largeur - 7, r.y + r.hauteur - 13);
      }
      if (inv.enMain === k) this.bord(poser, r, this.c.or);
      if (etat.curseur === k && Math.floor(t * 4) % 2 === 0) this.bord(poser, { x: r.x - 1, y: r.y - 1, largeur: r.largeur + 2, hauteur: r.hauteur + 2 }, this.c.texte);
    });
    const lignes = etat.journal.slice(-LIGNES_VISIBLES);
    lignes.forEach((ligne, k) => {
      const recente = k === lignes.length - 1;
      this.texte(poser, ligne, JOURNAL.x, JOURNAL.y + 1 + k * 12, recente ? this.c.texte : this.c.pale);
    });
  }

  private dessinerLInterface(etat: EtatDeLaVille, t: number, poser: (x: number, y: number, c: Rgb) => void): void {
    if (this.habillage) {
      this.dessinerLHabillage(this.habillage, etat, t, poser);
      return;
    }
    // Le cadre de la vue.
    this.relief(poser, { x: VUE.x - 2, y: VUE.y - 2, largeur: VUE.largeur + 4, hauteur: VUE.hauteur + 4 }, false);
    this.relief(poser, { x: VUE.x - 1, y: VUE.y - 1, largeur: VUE.largeur + 2, hauteur: VUE.hauteur + 2 }, true);

    // La boussole : la direction du regard au milieu, en or ; à gauche et à droite, celles d'un quart de tour.
    this.rect(poser, BOUSSOLE, this.c.panneau);
    this.relief(poser, BOUSSOLE, false);
    const i = DIRECTIONS.indexOf(etat.direction);
    const milieu = BOUSSOLE.x + BOUSSOLE.largeur / 2;
    const yb = BOUSSOLE.y + 2;
    this.texte(poser, '<', BOUSSOLE.x + 4, yb, this.c.pale);
    this.texte(poser, LETTRES[DIRECTIONS[(i + 3) % 4]], milieu - 22, yb, this.c.pale);
    this.texte(poser, LETTRES[etat.direction], milieu - 3, yb, this.c.or);
    this.texte(poser, LETTRES[DIRECTIONS[(i + 1) % 4]], milieu + 16, yb, this.c.pale);
    this.texte(poser, '>', BOUSSOLE.x + BOUSSOLE.largeur - 10, yb, this.c.pale);

    // Les six flèches.
    for (const f of FLECHES) {
      this.rect(poser, f.rect, this.c.panneau);
      this.relief(poser, f.rect, false);
      const dessin = DESSINS_DES_FLECHES[f.action];
      dessin.forEach((ligne, dy) => {
        for (let dx = 0; dx < ligne.length; dx++) if (ligne[dx] === '#') poser(f.rect.x + 6 + dx, f.rect.y + 6 + dy, this.c.texte);
      });
    }

    // La vie : douze traits.
    this.texte(poser, 'VIE', VIE.x, VIE.y + 4, this.c.pale);
    for (let k = 0; k < VIE_MAX; k++) {
      const plein = k < etat.vie;
      this.rect(poser, { x: VIE.x + 22 + k * 4, y: VIE.y + 7, largeur: 3, hauteur: 8 }, plein ? this.c.vie : this.c.vieVide);
    }

    // L'objet en main.
    const inv = etat.inventaire;
    this.texte(poser, 'EN MAIN', BOUSSOLE.x + 15, EN_MAIN.y - 14, this.c.pale);
    this.rect(poser, EN_MAIN, this.c.panneau);
    this.relief(poser, EN_MAIN, true);
    const enMain = objetEnMain(inv) as ObjetDeLaVille | null;
    if (enMain) this.poserIcone(poser, enMain, EN_MAIN);

    // Les huit cases de l'inventaire : l'icône, le nombre s'il y en a plusieurs ; la case en main bordée d'or,
    // le curseur des objets (manette) bordé de blanc, qui clignote.
    CASES.forEach((r, i) => {
      this.rect(poser, r, this.c.panneau);
      this.relief(poser, r, true);
      const pile = inv.cases[i];
      if (pile) {
        this.poserIcone(poser, pile.objet as ObjetDeLaVille, r);
        if (pile.nombre > 1) this.chiffre(poser, String(pile.nombre), r.x + r.largeur - 7, r.y + r.hauteur - 13);
      }
      if (inv.enMain === i) this.bord(poser, r, this.c.or);
      if (etat.curseur === i && Math.floor(t * 4) % 2 === 0) this.bord(poser, { x: r.x - 1, y: r.y - 1, largeur: r.largeur + 2, hauteur: r.hauteur + 2 }, this.c.texte);
    });

    // Le journal : les quatre dernières lignes, la plus récente en blanc.
    this.rect(poser, JOURNAL, this.c.panneau);
    for (let x = JOURNAL.x; x < JOURNAL.x + JOURNAL.largeur; x++) {
      poser(x, JOURNAL.y - 1, this.c.clair);
      poser(x, JOURNAL.y + JOURNAL.hauteur, this.c.sombre);
    }
    const lignes = etat.journal.slice(-LIGNES_VISIBLES);
    lignes.forEach((ligne, k) => {
      const recente = k === lignes.length - 1;
      this.texte(poser, ligne, JOURNAL.x, JOURNAL.y + 1 + k * 12, recente ? this.c.texte : this.c.pale);
    });
  }
}
