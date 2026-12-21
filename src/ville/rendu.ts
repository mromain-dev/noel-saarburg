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

import { NeigeDeLaVille } from './neige';
import { H, PAS_PAR_SECONDE, W } from '../config';
import { generateur } from '../core/hasard';
import { type Rgb, melanger } from '../gfx/copper';
import { EcranAnime, TRANSPARENT } from '../gfx/cycle';
import { glyphPixels } from '../gfx/glyphs';
import { bayer, rgb } from '../gfx/palette';
import { CYCLES_DES_IMAGES, couleurDuCiel } from '../marche/decor';
import { DIRECTIONS, type Direction, HAUTEUR, LARGEUR, PAS_DE, caseEn } from './carte';
import { brilleSeul, normalesDe, normalesDuRelief, renvoieUnReflet } from '../gfx/lumiere';
import { RELIEF_DU_JEU, type ReglagesDuRelief, creux, neigeDesRebords, neigeTombee, niveauDuMur, parallaxe } from '../gfx/relief';
import { BRILLE, COUCHE_CIEL, COUCHE_EAU, CartesDeLumiere, DEBOUT, FACE, LAMPES_FIXES, LUNE, NUIT, REFLET, SOL, TamponDeLumiere, eclairer } from './lumiere';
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
import { type Camera, CENTRE_X, FOCALE, HAUTEUR_OEIL, HORIZON, Z_LOIN, Z_PRES, cameraDe, ligneDeHauteur, casesVues, colonneAEcran, ligneDuSol, penteDeColonne, surLaFace, versCamera } from './vue';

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
const NEIGE_DES_REBORDS: Rgb = rgb('#eeeeff');

/** La pente de chaque colonne de la vue (`penteDeColonne`), calculée une fois. */
const PENTES = Float64Array.from({ length: VUE.largeur }, (_, x) => penteDeColonne(x));

/** Les cases d'eau de la carte, lues une fois : le sol demande à chaque pixel s'il est sur l'eau. */
const EAU = Uint8Array.from({ length: LARGEUR * HAUTEUR }, (_, i) => (caseEn(i % LARGEUR, Math.floor(i / LARGEUR)) === 'eau' ? 1 : 0));
function estDeLEau(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < LARGEUR && y < HAUTEUR && EAU[y * LARGEUR + x] === 1;
}

/** La part de brouillard, arrondie à son palier. */
function auPalier(part: number): number {
  return Math.min(1, Math.max(0, Math.round(part * PALIERS_DU_BROUILLARD) / PALIERS_DU_BROUILLARD));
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

/** Largeur du ciel étoilé et du lointain : quatre vues, une par direction (le nord d'abord). */
/** La place de la clé de la vue gardée : treize nombres, les cycles du sapin, cinq par chose qui vole. */
const TAILLE_DE_LA_CLE = 96;
const TOUR_DU_CIEL = VUE.largeur * 4;

/**
 * Le lointain, réduit au plus proche pixel : les collines et le château au nord, puis tout autour les toits de la vieille ville
 * (l'image et son miroir, huit fois). `nuit` : la part de brouillard qui les voile.
 */
export const LOINTAIN = {
  collines: { largeur: 220, milieu: VUE.largeur / 2, bas: HORIZON + 18, nuit: 0.3 },
  toits: { largeur: TOUR_DU_CIEL / 8, bas: HORIZON + 4, nuit: 0.25 },
} as const;

export class RenduDeLaVille {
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
  /** Le brouillard, et les teintes déjà voilées : par jeu de teintes, par palier, par registre. */
  private readonly brouillard: Rgb = rgb(TEINTE_DU_BROUILLARD);
  private readonly voiles = new Map<readonly Rgb[], Rgb[][]>();
  private readonly teintesDeLEau: Rgb[];
  /** Le grand sapin de la place, avec ses boules qui scintillent (le cycle de la marche). */
  private readonly sapin: EcranAnime;
  private readonly teintesDuSapin: Rgb[];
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
  private readonly cartes: CartesDeLumiere | null;
  private readonly tampon = new TamponDeLumiere();
  /** Le banc du relief (src/gfx/relief.ts) : tout éteint dans le jeu ; l'adresse « ?banc#ville » ouvre ses interrupteurs. */
  reglagesDuRelief: ReglagesDuRelief = { ...RELIEF_DU_JEU };
  /** Ce que fait chaque teinte sous la lumière : elle brille seule, elle renvoie un reflet (par jeu de teintes). */
  private readonly drapeauxDesTeintes = new Map<readonly Rgb[], Uint8Array>();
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
   */
  constructor(
    readonly facades: Facades,
    readonly palette: readonly string[],
    images: { icones?: Partial<Record<ObjetDeLaVille, ImageIndexee>>; enPied?: Partial<Record<Habitant, ImageIndexee>>; lutins?: Partial<Record<Pose, ImageIndexee>>; habillage?: Habillage | null } = {},
    options: { lumiere?: boolean } = {},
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
    this.teintesDeLEau = [this.c.eauClaire, this.c.eau, this.c.eauSombre];
    this.ciel = Array.from({ length: HORIZON }, (_, y) => couleurDuCiel((y / HORIZON) * 175, 1));
    this.teintesEtoiles = ['#eeeeff', '#ccddff', '#8899ff'].map((h) => this.teintes[registreProche(palette, h)]);
    const hasard = generateur(1986);
    this.etoiles = Array.from({ length: 90 }, () => ({ x: Math.floor(hasard() * TOUR_DU_CIEL), y: Math.floor(hasard() * (HORIZON - 12)), teinte: Math.floor(hasard() * 3) }));
    this.teintesDeLaNeige = ['#6c7cb8', '#9fb1e6', '#dfe8ff', '#eeeeff'].map((h) => this.teintes[registreProche(palette, h)]);
    this.panorama = this.fairePanorama();
    this.sapin = new EcranAnime(facades.texture('sapin').image, CYCLES_DES_IMAGES.sapin ?? []);
    this.teintesDuSapin = this.sapin.paletteEtendue.map(rgb);
    this.cartes = options.lumiere === false ? null : new CartesDeLumiere(facades);
    // Le lointain n'a pas de relief : la nuit, et la lune sur des toits qui la regardent à moitié.
    const lointain = NUIT.map((n, k) => n + 0.55 * LUNE.vers[2] * LUNE.couleur[k]);
    this.teintesDeNuit = this.teintes.map((c) => (brilleSeul(c) ? c : ([c[0] * lointain[0], c[1] * lointain[1], c[2] * lointain[2]].map(Math.round) as unknown as Rgb)));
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
    const ox = this.decalageX;
    const poserEcran = (x: number, y: number, c: Rgb) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const o = (y * W + x) * 4;
      sortie[o] = c[0];
      sortie[o + 1] = c[1];
      sortie[o + 2] = c[2];
      sortie[o + 3] = 255;
    };
    const poser = (x: number, y: number, c: Rgb) => poserEcran(ox + x, y, c);
    // Le fond et le cadre de bois ne changent jamais : faits une fois, recopiés d'un coup à chaque image.
    sortie.set(etat.mode === 'lettre' ? this.fondSeul() : this.fondEtCadre());

    const t = (etat.pas + fraction) / PAS_PAR_SECONDE;
    if (etat.mode === 'lettre') {
      this.dessinerLaLettre(poser);
      return;
    }
    const cam = cameraDe(etat.x, etat.y, etat.direction, etat.mouvement, avanceeDuPas(etat, fraction));
    const dansLaVue = (x: number, y: number, c: Rgb) => poser(VUE.x + x, VUE.y + y, c);
    this.dessinerLaVue(cam, etat, t, dansLaVue, sortie);
    // L'éclair rouge du coup reçu : la vue se teinte de rouge, de moins en moins.
    if (etat.eclair > 0) {
      const part = (0.5 * etat.eclair) / ECLAIR;
      for (let y = 0; y < VUE.hauteur; y++) for (let x = 0; x < VUE.largeur; x++) if (bayer(x, y) < part) dansLaVue(x, y, this.c.vie);
    }
    this.dessinerLInterface(etat, t, poser);
    if (etat.eclair > 0) {
      this.bord(poser, { x: VUE.x - 2, y: VUE.y - 2, largeur: VUE.largeur + 4, hauteur: VUE.hauteur + 4 }, this.c.vie);
      this.bord(poser, { x: VUE.x - 1, y: VUE.y - 1, largeur: VUE.largeur + 2, hauteur: VUE.hauteur + 2 }, this.c.vie);
    }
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
        const poserEcran = (x: number, y: number, c: Rgb) => {
          if (x < 0 || x >= W || y < 0 || y >= H) return;
          const o = (y * W + x) * 4;
          f[o] = c[0];
          f[o + 1] = c[1];
          f[o + 2] = c[2];
        };
        const ox = this.decalageX;
        this.poserImage(this.habillage.cadre.largeur === W ? poserEcran : (x, y, c) => poserEcran(ox + x, y, c), this.habillage.cadre, 0, 0);
      }
      this.memoireDuCadre = f;
    }
    return this.memoireDuCadre;
  }

  /** La teinte d'un registre, voilée par le brouillard : `part` de 0 (nette) à 1 (tout brouillard), par paliers. */
  private voile(teintes: readonly Rgb[], registre: number, part: number): Rgb {
    const palier = Math.round(part * PALIERS_DU_BROUILLARD);
    if (palier <= 0) return teintes[registre];
    if (palier >= PALIERS_DU_BROUILLARD) return this.brouillard;
    let jeu = this.voiles.get(teintes);
    if (!jeu) this.voiles.set(teintes, (jeu = []));
    const voilees = (jeu[palier] ??= []);
    return (voilees[registre] ??= melanger(teintes[registre], this.brouillard, palier / PALIERS_DU_BROUILLARD));
  }

  /** La même chose pour une teinte de l'interface (l'eau), hors de la palette des images. */
  private voileSur(c: Rgb, part: number): Rgb {
    return this.voile(this.teintesDeLEau, this.teintesDeLEau.indexOf(c), part);
  }

  // ---------- La vue ----------

  private dessinerLaVue(cam: Camera, etat: EtatDeLaVille, t: number, poser: (x: number, y: number, c: Rgb) => void, sortie: Uint8ClampedArray | Uint8Array): void {
    const { largeur, hauteur } = VUE;
    const direction = etat.direction;
    const nidFouille = etat.drapeaux.nidFouille === true;
    // Ce qui vole (les corbeaux, la boule de neige) se peint avec la case où il se trouve ; ce qui n'a pas été peint, à la fin.
    const volants = this.volants(etat);
    const poserLesVolants = (cx: number, cy: number) => {
      for (const v of volants) {
        if (v.pose || Math.floor(v.x) !== cx || Math.floor(v.y) !== cy) continue;
        v.pose = true;
        this.poserDebout(cam, v.x, v.y, v.image, v.largeur, v.hauteur, poser);
      }
    };
    const texturesDuSol = this.facades.texture('sol');
    const sol = texturesDuSol.image;
    // Le relief au-delà de la lumière (réglable sur le banc) : ce qui est allumé, les creux du sol, la neige tombée sur les rebords.
    const R = this.reglagesDuRelief;
    const creuxDuSol = this.cartes && R.creux && texturesDuSol.relief ? creux(texturesDuSol.relief, R.profondeur) : null;
    const tombee = neigeTombee(R, t);
    // La nuit, rien n'est posé tout de suite : le tampon garde chaque pixel, puis la lumière l'éclaire une fois (src/ville/lumiere.ts).
    const tampon = this.cartes ? this.tampon : null;
    const [, pale, claire, blanche] = this.teintesDeLaNeige;
    // La vue gardée : l'œil, les réglages et ce qui vole sont les mêmes qu'à l'image d'avant. Le tampon est encore bon :
    // seuls le ciel et l'eau, qui bougent seuls, sont refaits, sur leurs seuls pixels.
    const gardee = tampon !== null && this.memeVue(cam, etat, t, R, tombee, volants);
    if (tampon && gardee) {
      this.vuesGardees++;
      const couche = tampon.couche;
      this.leCielDeLaVue(direction, cam, t, tampon, (x, y, c) => {
        const i = y * largeur + x;
        if (couche[i] !== COUCHE_CIEL) return;
        tampon.fini(x, y, c);
        couche[i] = COUCHE_CIEL;
      });
      if (this.eauVue) this.lEauDeLaVue(cam, t, tampon);
    } else {
      tampon?.commencer();
      this.seuilDessous = Number.NEGATIVE_INFINITY;
      this.seuilDessus = Number.POSITIVE_INFINITY;
      this.eauVue = false;
      const fini = tampon ? (x: number, y: number, c: Rgb) => tampon.fini(x, y, c) : poser;
      const drapeaux = this.drapeauxDe(this.teintes);

      // 1. Le ciel, les étoiles, le lointain, la neige du fond : notés « ciel » dans le tampon, pour les refaire seuls.
      this.leCielDeLaVue(
        direction,
        cam,
        t,
        tampon,
        tampon
          ? (x, y, c) => {
              tampon.fini(x, y, c);
              tampon.couche[y * largeur + x] = COUCHE_CIEL;
            }
          : poser,
      );

      // 2. Le sol : les pavés sous la neige, l'eau de la Sarre ; au fond, la nuit.
      // Les normales du sol ne changent pas : on les prend une fois, pas à chaque pixel.
      const normalesDuSol = tampon ? (texturesDuSol.relief ? normalesDuRelief(texturesDuSol.relief, RELIEF_DU_SOL) : normalesDe(sol, RELIEF_DU_SOL)) : null;
      // Le point du sol sous chaque pixel (comme `solSous`, src/ville/vue.ts), calculé ici sans rien créer : c'est un pixel sur trois de la vue.
      for (let y = HORIZON; y < hauteur; y++) {
        const zSol = (FOCALE * HAUTEUR_OEIL) / (y + 0.5 - HORIZON);
        if (zSol >= Z_LOIN) {
          for (let x = 0; x < largeur; x++) fini(x, y, this.brouillard);
          continue;
        }
        // Le sol suit le voile des façades, puis se perd tout à fait dans le brouillard, au ras de l'horizon.
        const l = lointain(zSol);
        const voile = Math.max(PLEIN_BROUILLARD * l, (l - 0.8) * 5);
        for (let x = 0; x < largeur; x++) {
          const k = PENTES[x];
          const wx = cam.ex + zSol * (cam.fx + k * cam.rx);
          const wy = cam.ey + zSol * (cam.fy + k * cam.ry);
          const cx = Math.floor(wx);
          const cy = Math.floor(wy);
          if (estDeLEau(cx, cy)) {
            const vague = Math.sin(wx * 9 + t * 1.7 + Math.sin(wy * 5 + t)) + Math.sin(wy * 13 - t * 2.3);
            const eau = vague > 1.5 ? this.c.eauClaire : vague > 0.2 && bayer(x, y) < 0.5 ? this.c.eau : this.c.eauSombre;
            if (tampon) {
              // L'eau renvoie la lumière ; sa surface penche avec les vagues, et le reflet danse.
              const ex = 0.25 * Math.cos(wx * 9 + t * 1.7);
              const ey = 0.25 * Math.cos(wy * 13 - t * 2.3);
              const l = Math.hypot(ex, ey, 1);
              const i = tampon.surface(x, y, SOL, eau, zSol, ex / l, ey / l, 1 / l, auPalier(voile), REFLET);
              tampon.couche[i] = COUCHE_EAU;
              this.eauVue = true;
            } else poser(x, y, this.voileSur(eau, voile));
            continue;
          }
          // Bornés : juste sous zéro, wx − cx peut valoir 1 tout rond (l'arrondi des nombres à virgule).
          const u = Math.min(sol.largeur - 1, Math.floor((wx - cx) * sol.largeur));
          const v = Math.min(sol.hauteur - 1, Math.floor((wy - cy) * sol.hauteur));
          const reg = sol.registres[v * sol.largeur + u];
          if (tampon && normalesDuSol) {
            // Le sol : u vers l'est, v vers le sud, et sa flèche regarde le ciel.
            const n = normalesDuSol;
            const j = v * sol.largeur + u;
            const i = tampon.surface(x, y, SOL, this.teintes[reg], zSol, n.nx[j], n.ny[j], n.nz[j], auPalier(voile), drapeaux[reg]);
            if (creuxDuSol) tampon.creux[i] = creuxDuSol[j];
          } else poser(x, y, this.voile(this.teintes, reg, voile));
        }
      }

      // 3. Les cases vues, de la plus lointaine à la plus proche : leurs faces, et ce qui est posé dessus.
      //    Le grand sapin de la place se peint à son rang, entre les cases plus lointaines et les plus proches.
      const [, zSapin] = versCamera(cam, SAPIN_DE_LA_PLACE.x, SAPIN_DE_LA_PLACE.y);
      let sapinPose = false;
      const poserLeSapin = () => {
        sapinPose = true;
        this.poserLeSapin(cam, t, poser);
      };
      const peintes = this.casesPeintes;
      peintes.fill(0);
      const noter = (cx: number, cy: number) => {
        if (cx >= 0 && cy >= 0 && cx < LARGEUR && cy < HAUTEUR) peintes[cy * LARGEUR + cx] = 1;
      };
      noter(etat.x, etat.y);
      noter(Math.floor(cam.ex), Math.floor(cam.ey));
      for (const cv of casesVues(cam)) {
        noter(cv.x, cv.y);
        if (!sapinPose && cv.profondeur < zSapin) poserLeSapin();
        for (const face of cv.faces) {
          const { image, hauteurEnCases, normales: dessinees, relief: carte } = this.facades.face(face.x, face.y, face.cote);
          // La face regarde vers n ; son image va de gauche à droite le long de (n.dy, −n.dx), et de haut en bas.
          const n = PAS_DE[face.cote];
          // Le relief dessiné de la face, s'il y en a un ; sinon, celui que donne la clarté de l'image.
          const normales = tampon ? (dessinees ?? normalesDe(image)) : null;
          // Le banc du relief (src/gfx/relief.ts) : seulement la nuit, sur les faces qui ont une carte de relief dessinée.
          const carteVue = tampon && carte ? carte : null;
          const occ = carteVue && R.creux ? creux(carteVue, R.profondeur) : null;
          const seuils = carteVue && R.neige ? neigeDesRebords(carteVue, R.profondeur) : null;
          const avecParallaxe = carteVue !== null && R.parallaxe;
          const niveau = avecParallaxe ? niveauDuMur(carteVue) : 0;
          const L = image.largeur;
          const indice = this.cartes ? this.cartes.indiceDeLaFace(face.x, face.y, face.cote) : -1;
          const debut = Math.max(0, Math.ceil(face.gauche - 0.5));
          const fin = Math.min(largeur, Math.ceil(face.droite - 0.5));
          for (let x = debut; x < fin; x++) {
            const p = surLaFace(face, x);
            if (!p || p.z >= Z_LOIN) continue;
            // La parallaxe : le regard vers ce point de la face, le long de l'image (vt) et vers le fond du mur (vn), en cases.
            let vt = 0;
            let vn = 0;
            if (avecParallaxe) {
              const k = (x + 0.5 - CENTRE_X) / FOCALE;
              const ox = p.z * (cam.fx + k * cam.rx);
              const oy = p.z * (cam.fy + k * cam.ry);
              vn = -(ox * n.dx + oy * n.dy);
              vt = ox * n.dy - oy * n.dx;
            }
            const haut = ligneDeHauteur(hauteurEnCases, p.z);
            const bas = ligneDuSol(p.z);
            const u = Math.min(image.largeur - 1, Math.max(0, Math.floor(p.u * image.largeur)));
            const nuit = PLEIN_BROUILLARD * lointain(p.z);
            const y0 = Math.max(0, Math.ceil(haut - 0.5));
            const y1 = Math.min(hauteur, Math.ceil(bas - 0.5));
            for (let y = y0; y < y1; y++) {
              const fv = ((y + 0.5 - haut) / (bas - haut)) * image.hauteur;
              const v = Math.min(image.hauteur - 1, Math.floor(fv));
              const j0 = v * L + u;
              let j = j0;
              if (avecParallaxe && vn > 1e-6) {
                // En pixels de l'image par pixel d'enfoncement (l'image a autant de pixels par case en largeur et en hauteur).
                const vd = ((y + 0.5 - HORIZON) * p.z) / FOCALE;
                const au = Math.max(-3, Math.min(3, vt / vn));
                const av = Math.max(-3, Math.min(3, vd / vn));
                j = parallaxe(carteVue!, p.u * L, fv, au, av, R.profondeur, niveau);
              }
              let reg = image.registres[j];
              // Glissé hors du dessin (au-dessus d'un toit) : le pixel d'origine.
              if (reg === TRANSPARENT && j !== j0) {
                j = j0;
                reg = image.registres[j];
              }
              if (reg === TRANSPARENT) continue;
              if (tampon && normales) {
                let i: number;
                if (seuils !== null) {
                  // Les seuils de neige des pixels vus, de part et d'autre de la neige tombée : entre eux, la vue ne change pas.
                  const seuil = seuils[j];
                  if (seuil <= tombee) {
                    if (seuil > this.seuilDessous) this.seuilDessous = seuil;
                  } else if (seuil < this.seuilDessus) this.seuilDessus = seuil;
                }
                if (seuils !== null && tombee >= seuils[j]) {
                  // La neige qui tient : blanche, son dessus tourné vers le ciel, et qui scintille.
                  i = tampon.surface(x, y, FACE, NEIGE_DES_REBORDS, p.z, n.dx * 0.8, n.dy * 0.8, 0.6, auPalier(nuit), REFLET);
                } else {
                  const tx = normales.nx[j];
                  const ty = normales.ny[j];
                  const tz = normales.nz[j];
                  i = tampon.surface(x, y, FACE, this.teintes[reg], p.z, n.dx * tz + n.dy * tx, n.dy * tz - n.dx * tx, -ty, auPalier(nuit), drapeaux[reg]);
                }
                tampon.ref[i] = indice;
                tampon.u[i] = p.u;
                tampon.v[i] = (y + 0.5 - haut) / (bas - haut);
                if (occ) tampon.creux[i] = occ[j];
              } else poser(x, y, this.voile(this.teintes, reg, nuit));
            }
          }
        }
        if (cv.type === 'tas-de-neige') this.poserDebout(cam, cv.x + 0.5, cv.y + 0.5, this.facades.texture('tas-de-neige').image, 0.8, 0, poser);
        // Un habitant, debout au milieu de sa case.
        const habitant = habitantEn(cv.x, cv.y);
        if (habitant) {
          const image = this.enPied[habitant];
          this.poserDebout(cam, cv.x + 0.5, cv.y + 0.5, image, (TAILLE_EN_PIED * image.largeur) / image.hauteur, 0, poser, LAMPES_FIXES.findIndex((l) => l.porteur === habitant));
        }
        // Le nid, contre sa face sud : on ne le voit que depuis la rue haute.
        if (cv.type === 'nid' && cv.x === NID.x && cv.y === NID.y && cam.ey > NID.y + 1) {
          this.poserDebout(cam, NID.x + 0.5, NID.y + 1 - 0.01, this.facades.texture(nidFouille ? 'nid-vide' : 'nid').image, NID_DANS_LA_VUE.largeur, NID_DANS_LA_VUE.bas, poser);
        }
        // Le chien, au milieu de sa case, au fond de la ruelle.
        if (cv.x === CASE_DU_CHIEN.x && cv.y === CASE_DU_CHIEN.y) {
          const pose = poseDuChien(etat.ennemis.chien);
          this.poserDebout(cam, cv.x + 0.5, cv.y + 0.5, this.lutins[pose], this.largeurDe(pose), 0, poser);
        }
        poserLesVolants(cv.x, cv.y);
      }
      if (!sapinPose) poserLeSapin();
      // Ce qui vole au-dessus d'une case non listée, celle de Peter ou celle de l'œil : devant tout le reste.
      // Une case cachée derrière un mur n'est pas listée non plus : ce qui vole au-dessus reste caché.
      const ex = Math.floor(cam.ex);
      const ey = Math.floor(cam.ey);
      for (const v of volants) {
        if (v.pose) continue;
        const vx = Math.floor(v.x);
        const vy = Math.floor(v.y);
        if ((vx === etat.x && vy === etat.y) || (vx === ex && vy === ey)) this.poserDebout(cam, v.x, v.y, v.image, v.largeur, v.hauteur, poser);
      }
      // La clé de cette vue, pour l'image suivante (les cases peintes sont connues maintenant).
      this.tailleDeLaCle = tampon ? this.ecrireLaCle(this.cleGardee, this.imagesGardees, cam, etat, t, R, volants) : -1;
    }
    // La nuit : la lumière éclaire chaque pixel du tampon, et le pose.
    if (tampon && this.cartes) eclairer(tampon, this.cartes, cam, t, this.brouillard, sortie, W, VUE.x + this.decalageX, VUE.y, undefined, R, gardee);

    // 4. La neige proche, devant tout : le vent la pousse, et elle file en traits dans la rafale.
    const point = (x: number, y: number, c: Rgb) => {
      if (x >= 0 && y >= 0 && x < largeur && y < hauteur) poser(x, y, c);
    };
    for (const f of this.neige.vus(cam, t, 1)) {
      point(f.x, f.y, blanche);
      if (f.trait) point(f.x - Math.sign(f.trait), f.y, pale);
    }
    for (const f of this.neige.vus(cam, t, 2)) {
      const cote = Math.sign(f.trait);
      for (let k = 1; k <= Math.abs(f.trait); k++) {
        point(f.x - cote * k * 2, f.y - k + 1, claire);
        point(f.x - cote * (k * 2 - 1), f.y - k + 1, claire);
      }
      point(f.x, f.y, blanche);
      point(f.x + 1, f.y, blanche);
      point(f.x, f.y + 1, blanche);
      point(f.x + 1, f.y + 1, claire);
    }
  }

  /**
   * Le fond de la vue, qui bouge seul : le ciel, une teinte par ligne, les étoiles qui scintillent, le lointain, la neige du fond.
   * `poserCiel` pose chaque pixel (dans le tampon la nuit, à l'écran sinon).
   */
  private leCielDeLaVue(direction: Direction, cam: Camera, t: number, tampon: TamponDeLumiere | null, poserCiel: (x: number, y: number, c: Rgb) => void): void {
    const { largeur, hauteur } = VUE;
    // 1. Le ciel, une teinte par ligne ; les étoiles tournent avec le regard.
    for (let y = 0; y < Math.min(HORIZON, hauteur); y++) for (let x = 0; x < largeur; x++) poserCiel(x, y, this.ciel[y]);
    const decalage = DIRECTIONS.indexOf(direction) * largeur;
    for (const e of this.etoiles) {
      const x = (((e.x - decalage) % TOUR_DU_CIEL) + TOUR_DU_CIEL) % TOUR_DU_CIEL;
      if (x < largeur) poserCiel(x, e.y, this.teintesEtoiles[(e.teinte + Math.floor(t * 2 + e.x)) % 3]);
    }
    // Le lointain : le château sur ses collines au nord, les toits de la vieille ville tout autour. Il tourne avec le regard.
    for (let y = 0; y < Math.min(HORIZON, hauteur); y++) {
      for (let x = 0; x < largeur; x++) {
        const reg = this.panorama[y * TOUR_DU_CIEL + ((x + decalage) % TOUR_DU_CIEL)];
        if (reg === -1) continue;
        poserCiel(x, y, this.voile(tampon ? this.teintesDeNuit : this.teintes, reg % 1000, Math.floor(reg / 1000) / PALIERS_DU_BROUILLARD));
      }
    }

    // La neige du fond : des points pâles au loin, que le sol et les maisons vont cacher.
    const [loin, pale] = this.teintesDeLaNeige;
    for (const f of this.neige.vus(cam, t, 0)) poserCiel(f.x, f.y, (f.x + f.y) & 1 ? loin : pale);

  }

  /** L'eau de la vue gardée : ses vagues bougent seules. Le même calcul que dans `dessinerLaVue`, sur les seuls pixels d'eau. */
  private lEauDeLaVue(cam: Camera, t: number, tampon: TamponDeLumiere): void {
    const { largeur, hauteur } = VUE;
    const couche = tampon.couche;
    for (let y = HORIZON; y < hauteur; y++) {
      const zSol = (FOCALE * HAUTEUR_OEIL) / (y + 0.5 - HORIZON);
      if (zSol >= Z_LOIN) continue;
      const l = lointain(zSol);
      const voile = Math.max(PLEIN_BROUILLARD * l, (l - 0.8) * 5);
      for (let x = 0, i = y * largeur; x < largeur; x++, i++) {
        if (couche[i] !== COUCHE_EAU) continue;
        const k = PENTES[x];
        const wx = cam.ex + zSol * (cam.fx + k * cam.rx);
        const wy = cam.ey + zSol * (cam.fy + k * cam.ry);
        const vague = Math.sin(wx * 9 + t * 1.7 + Math.sin(wy * 5 + t)) + Math.sin(wy * 13 - t * 2.3);
        const eau = vague > 1.5 ? this.c.eauClaire : vague > 0.2 && bayer(x, y) < 0.5 ? this.c.eau : this.c.eauSombre;
        const ex = 0.25 * Math.cos(wx * 9 + t * 1.7);
        const ey = 0.25 * Math.cos(wy * 13 - t * 2.3);
        const l2 = Math.hypot(ex, ey, 1);
        tampon.surface(x, y, SOL, eau, zSol, ex / l2, ey / l2, 1 / l2, auPalier(voile), REFLET);
        couche[i] = COUCHE_EAU;
      }
    }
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
    volants: readonly { x: number; y: number; hauteur: number; image: ImageIndexee; largeur: number }[],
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
    volants: readonly { x: number; y: number; hauteur: number; image: ImageIndexee; largeur: number }[],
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
  private volants(etat: EtatDeLaVille): { x: number; y: number; hauteur: number; image: ImageIndexee; largeur: number; pose: boolean }[] {
    const v: { x: number; y: number; hauteur: number; image: ImageIndexee; largeur: number; pose: boolean }[] = [];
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
  private poserDebout(cam: Camera, wx: number, wy: number, image: ImageIndexee, largeurEnCases: number, hauteurDuBas: number, poser: (x: number, y: number, c: Rgb) => void, porteur = -1): void {
    const [x, z] = versCamera(cam, wx, wy);
    if (z < Z_PRES || z >= Z_LOIN) return;
    const milieu = colonneAEcran(x, z);
    const l = (FOCALE * largeurEnCases) / z;
    const h = (l * image.hauteur) / image.largeur;
    const bas = hauteurDuBas ? ligneDeHauteur(hauteurDuBas, z) : ligneDuSol(z);
    const nuit = PLEIN_BROUILLARD * lointain(z);
    const x0 = Math.max(0, Math.ceil(milieu - l / 2 - 0.5));
    const x1 = Math.min(VUE.largeur, Math.ceil(milieu + l / 2 - 0.5));
    const y0 = Math.max(0, Math.ceil(bas - h - 0.5));
    const y1 = Math.min(VUE.hauteur, Math.ceil(bas - 0.5));
    if (x0 >= x1 || y0 >= y1) return;
    const lumiere = this.lumineux(cam, wx, wy, image, hauteurDuBas, (largeurEnCases * image.hauteur) / image.largeur, z, nuit, porteur);
    const drapeaux = this.drapeauxDe(this.teintes);
    for (let sx = x0; sx < x1; sx++) {
      const u = Math.min(image.largeur - 1, Math.floor(((sx + 0.5 - (milieu - l / 2)) / l) * image.largeur));
      for (let sy = y0; sy < y1; sy++) {
        const v = Math.min(image.hauteur - 1, Math.floor(((sy + 0.5 - (bas - h)) / h) * image.hauteur));
        const reg = image.registres[v * image.largeur + u];
        if (reg === TRANSPARENT) continue;
        if (lumiere) lumiere(sx, sy, v * image.largeur + u, this.teintes[reg], drapeaux[reg]);
        else poser(sx, sy, this.voile(this.teintes, reg, nuit));
      }
    }
  }

  /**
   * La nuit, ce qui pose un pixel d'une image debout dans le tampon : elle fait face à l'œil, son relief vient de sa clarté,
   * et ce que les lumières voient d'elle se calcule à son pied et à sa tête. Sans lumière : null.
   */
  private lumineux(cam: Camera, wx: number, wy: number, image: ImageIndexee, bas: number, hauteurEnCases: number, z: number, nuit: number, porteur: number): ((x: number, y: number, j: number, c: Rgb, drapeaux: number) => void) | null {
    const tampon = this.cartes ? this.tampon : null;
    if (!tampon || !this.cartes) return null;
    const normales = normalesDe(image);
    const ref = tampon.debout(this.cartes, wx, wy, bas, bas + hauteurEnCases);
    const voile = auPalier(nuit);
    return (x, y, j, c, drapeaux) => {
      const tx = normales.nx[j];
      const ty = normales.ny[j];
      const tz = normales.nz[j];
      const i = tampon.surface(x, y, DEBOUT, c, z, -cam.fx * tz + cam.rx * tx, -cam.fy * tz + cam.ry * tx, -ty, voile, drapeaux);
      tampon.ref[i] = ref;
      tampon.porteur[i] = porteur;
    };
  }

  /** Le grand sapin, debout à son coin de la place, réduit au plus proche pixel, ses boules qui scintillent. */
  private poserLeSapin(cam: Camera, t: number, poser: (x: number, y: number, c: Rgb) => void): void {
    const { largeur: li, hauteur: hi } = this.sapin.image;
    const [x, z] = versCamera(cam, SAPIN_DE_LA_PLACE.x, SAPIN_DE_LA_PLACE.y);
    if (z < Z_PRES || z >= Z_LOIN) return;
    const h = (FOCALE * SAPIN_DE_LA_PLACE.hauteur) / z;
    const l = (h * li) / hi;
    const milieu = colonneAEcran(x, z);
    const bas = ligneDuSol(z);
    const nuit = PLEIN_BROUILLARD * lointain(z);
    const x0 = Math.max(0, Math.ceil(milieu - l / 2 - 0.5));
    const x1 = Math.min(VUE.largeur, Math.ceil(milieu + l / 2 - 0.5));
    const y0 = Math.max(0, Math.ceil(bas - h - 0.5));
    const y1 = Math.min(VUE.hauteur, Math.ceil(bas - 0.5));
    if (x0 >= x1 || y0 >= y1) return;
    const lumiere = this.lumineux(cam, SAPIN_DE_LA_PLACE.x, SAPIN_DE_LA_PLACE.y, this.sapin.image, 0, SAPIN_DE_LA_PLACE.hauteur, z, nuit, -1);
    const drapeaux = this.drapeauxDe(this.teintesDuSapin);
    for (let sx = x0; sx < x1; sx++) {
      const u = Math.min(li - 1, Math.floor(((sx + 0.5 - (milieu - l / 2)) / l) * li));
      for (let sy = y0; sy < y1; sy++) {
        const v = Math.min(hi - 1, Math.floor(((sy + 0.5 - (bas - h)) / h) * hi));
        if (this.sapin.image.registres[v * li + u] === TRANSPARENT) continue;
        const reg = this.sapin.registre(u, v, t);
        if (lumiere) lumiere(sx, sy, v * li + u, this.teintesDuSapin[reg], drapeaux[reg]);
        else poser(sx, sy, this.voile(this.teintesDuSapin, reg, nuit));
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
