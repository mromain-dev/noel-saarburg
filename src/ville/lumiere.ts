/**
 * La lumière de la ville, la nuit (docs/ville.md, « La lumière ») : sans Phaser, testée.
 *
 * Le choix de Mathieu sur le banc (5 décembre 2026) : le relief, les reflets, les ombres, la lune et la lanterne du veilleur,
 * rendus par paliers. Dans la vue de la ville, cela donne :
 * - **la nuit** : le pixel art assombri, bleui, sauf ce qui brille seul (fenêtres, lanternes), qui garde sa couleur ;
 * - **la lune**, haute à l'ouest-sud-ouest : elle éclaire les places et le haut des façades ; les maisons jettent leur ombre dans les rues ;
 * - **la lanterne de Peter**, qu'il tient devant lui : la seule lumière qui bouge, calculée à chaque image ;
 * - **les lampes fixes** : la lanterne du veilleur, la forge du fondeur, le réchaud de la marchande. Elles vacillent ; les murs les arrêtent.
 *
 * Ce que la lune et les lampes fixes voient de chaque point (les ombres) se calcule une fois, au chargement (`CartesDeLumiere`),
 * puis se relit. Le rendu de la vue ne dessine plus les pixels directement : il remplit un tampon (`TamponDeLumiere` :
 * la couleur du pixel art, la profondeur, la normale, la part de brouillard), puis `eclairer` éclaire chaque pixel une seule fois.
 */

import { type Travail, dUnTrait } from '../core/preparation';
import { vue32 } from '../gfx/tampon';
import type { Rgb } from '../gfx/copper';
import { bruit } from '../gfx/effets';
import { CHOIX_DE_LA_LUMIERE, GENOU, HALO, LUMIERE_MAX, PALIERS, adoucir, affaiblissement, eclat } from '../gfx/lumiere';
import { bayer } from '../gfx/palette';
import { RELIEF_ETEINT, type ReglagesDuRelief } from '../gfx/relief';
import { Memoire, type Noyau, ouvrirLeNoyau } from '../noyaux/noyau';
import { NOYAU_VILLE } from '../noyaux/ville.wasm';
import { DIRECTIONS, type Direction, HAUTEUR, type Habitant, LARGEUR, PAS_DE, PLACES_DES_HABITANTS, caseEn } from './carte';
import type { Facades } from './facades';
import { VUE } from './interface';
import { type Camera, CENTRE_X, FOCALE, HAUTEUR_OEIL, HORIZON, Z_PRES, colonneAEcran, faceEntre, ligneDeHauteur, opaque, versCamera } from './vue';

/** La clarté de la nuit, partout, même dans l'ombre : celle du banc (nuit 0,30), baissée d'un cinquième sous la lune. */
export const NUIT: Rgb = [0.3, 0.33, 0.5].map((c) => c * (CHOIX_DE_LA_LUMIERE.nuit / 0.3) * 0.8) as unknown as Rgb;

/** Normalise une direction. */
function unite(x: number, y: number, z: number): [number, number, number] {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

/**
 * La lune : haute à l'ouest-sud-ouest, à 50° au-dessus de l'horizon (x vers l'est, y vers le sud, z vers le ciel) :
 * assez haute pour éclairer les places, assez basse pour que les maisons ombrent les rues étroites. Une lumière froide, sans affaiblissement.
 * `reflet` : la force de son éclat sur la neige.
 */
export const LUNE = { vers: unite(-0.66, 0.49, 1.0), couleur: [0.24, 0.31, 0.55] as Rgb, reflet: 0.15 } as const;

/** La lanterne de Peter, tenue devant lui, un peu à droite, à hauteur de poitrine (en cases, depuis l'œil) ; elle porte à deux cases. */
export const LANTERNE_DE_PETER = { devant: 0.1, droite: 0.16, hauteur: 0.34, couleur: [1.45, 1.05, 0.6] as Rgb, rayon: 2.2, force: CHOIX_DE_LA_LUMIERE.force } as const;

/** Une lampe fixe de la ville. */
export interface Lampe {
  readonly nom: string;
  /** Sa place sur la carte et sa hauteur, en cases. */
  readonly x: number;
  readonly y: number;
  readonly h: number;
  readonly couleur: Rgb;
  readonly rayon: number;
  /** Le vacillement : sa vitesse (par seconde) et la graine de son bruit. */
  readonly vitesse: number;
  readonly graine: number;
  /** L'habitant qui la tient, ou devant qui elle brûle : son image en pied est éclairée de face par elle. */
  readonly porteur: Habitant;
}

const chez = (h: Habitant, dx: number, dy: number) => ({ x: PLACES_DES_HABITANTS[h].x + 0.5 + dx, y: PLACES_DES_HABITANTS[h].y + 0.5 + dy });

/** Les lampes fixes : la lanterne du veilleur sur le pont, la forge au fond de la rue de la fonderie, le réchaud de la marchande. */
export const LAMPES_FIXES: readonly Lampe[] = [
  { nom: 'la lanterne du veilleur', ...chez('veilleur', 0.12, 0), h: 0.2, couleur: [1.3, 0.78, 0.38], rayon: 2.2, vitesse: 9, graine: 3, porteur: 'veilleur' },
  { nom: 'la forge du fondeur', ...chez('fondeur', 0, -0.38), h: 0.3, couleur: [1.6, 0.6, 0.25], rayon: 2.6, vitesse: 14, graine: 7, porteur: 'fondeur' },
  { nom: 'le réchaud de la marchande', ...chez('marchande', 0.1, 0), h: 0.2, couleur: [1.35, 0.8, 0.4], rayon: 1.9, vitesse: 11, graine: 11, porteur: 'marchande' },
];

/** Le nombre de lumières dont on garde les ombres : la lune (0), puis les lampes fixes (1 à 3). */
export const LUMIERES = 1 + LAMPES_FIXES.length;

/** La hauteur d'une maison hors de la carte. */
const HORS_CARTE = 1.7;

/** La hauteur des murs de chaque case opaque (la plus haute de ses faces), 0 pour une case à ciel ouvert. */
export function hauteursDesMurs(facades: Facades): Float32Array {
  const h = new Float32Array(LARGEUR * HAUTEUR);
  for (let y = 0; y < HAUTEUR; y++)
    for (let x = 0; x < LARGEUR; x++) {
      if (!opaque(caseEn(x, y))) continue;
      h[y * LARGEUR + x] = Math.max(...DIRECTIONS.map((c) => facades.face(x, y, c).hauteurEnCases));
    }
  return h;
}

function hauteurEn(murs: Float32Array, x: number, y: number): number {
  return x < 0 || y < 0 || x >= LARGEUR || y >= HAUTEUR ? HORS_CARTE : murs[y * LARGEUR + x];
}

/**
 * Suit le segment (x0, y0) → (x1, y1) case par case, sans la case de départ. Le rayon part de la hauteur h et monte avec le
 * chemin t, de 0 à 1 : h + t × loin × pente. Rend 1 s'il passe au-dessus de tous les murs, 0 dès que l'un d'eux l'arrête.
 */
function passeAuDessus(murs: Float32Array, x0: number, y0: number, x1: number, y1: number, h: number, loin: number, pente: number): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let cx = Math.floor(x0);
  let cy = Math.floor(y0);
  const fx = Math.floor(x1);
  const fy = Math.floor(y1);
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  let tmx = dx > 0 ? (cx + 1 - x0) / dx : dx < 0 ? (x0 - cx) / -dx : Infinity;
  let tmy = dy > 0 ? (cy + 1 - y0) / dy : dy < 0 ? (y0 - cy) / -dy : Infinity;
  for (let n = 0; n < 64 && (cx !== fx || cy !== fy); n++) {
    let t: number;
    if (tmx < tmy) {
      t = tmx;
      cx += sx;
      tmx += tdx;
    } else {
      t = tmy;
      cy += sy;
      tmy += tdy;
    }
    if (t > 1) break;
    if (h + t * loin * pente < hauteurEn(murs, cx, cy)) return 0;
  }
  return 1;
}

/** La lune à plat sur le sol, en longueur 1, et ce que son rayon monte par case parcourue. */
const LUNE_A_PLAT = Math.hypot(LUNE.vers[0], LUNE.vers[1]);
const LUNE_X = LUNE.vers[0] / LUNE_A_PLAT;
const LUNE_Y = LUNE.vers[1] / LUNE_A_PLAT;
const PENTE_DE_LA_LUNE = LUNE.vers[2] / LUNE_A_PLAT;

/** La lune voit-elle le point (wx, wy), à la hauteur h ? 1 oui, 0 si une maison la cache. */
export function vueDeLaLune(murs: Float32Array, hautMax: number, wx: number, wy: number, h: number): number {
  const loin = (hautMax - h) / PENTE_DE_LA_LUNE;
  if (loin <= 0) return 1;
  return passeAuDessus(murs, wx, wy, wx + LUNE_X * loin, wy + LUNE_Y * loin, h, loin, PENTE_DE_LA_LUNE);
}

/** La lampe voit-elle le point (wx, wy), à la hauteur h ? 1 oui, 0 s'il est trop loin ou si un mur la cache. */
export function vueDeLaLampe(murs: Float32Array, lampe: Lampe, wx: number, wy: number, h: number): number {
  if ((lampe.x - wx) ** 2 + (lampe.y - wy) ** 2 >= lampe.rayon ** 2) return 0;
  return passeAuDessus(murs, wx, wy, lampe.x, lampe.y, h, lampe.h - h, 1);
}

/** Ce que voit la lumière k (0 : la lune, puis les lampes fixes) du point (wx, wy, h). */
function vueDe(murs: Float32Array, hautMax: number, k: number, wx: number, wy: number, h: number): number {
  return k === 0 ? vueDeLaLune(murs, hautMax, wx, wy, h) : vueDeLaLampe(murs, LAMPES_FIXES[k - 1], wx, wy, h);
}

/** Points de la carte des ombres, par case et dans chaque sens : seize, lissés entre eux à la lecture. */
export const POINTS_PAR_CASE = 16;
/** Un point d'une face est pris un rien devant elle : sinon, son propre mur le cacherait. */
const DEVANT_LA_FACE = 0.02;

export interface GrilleDeFace {
  readonly nu: number;
  readonly nv: number;
  /** Par lumière, puis ligne par ligne : ce qu'elle voit de chaque point. */
  readonly vues: Float32Array;
  /** Pour la lune seule, les mailles unies (`mailles`). */
  readonly lune: Uint8Array;
}

/** La mémoire du noyau de la ville (src/noyaux/ville.c), en octets : le tampon, ses tables, les ombres de la ville. */
const MEMOIRE_DU_NOYAU = 5 * 1024 * 1024;
/** Des places dans les adresses du noyau (`Adresses`, src/noyaux/ville.c) : après le tampon, les tables, la sortie et le halo. */
const A_SOL = 22;
const A_DEBOUTS = 27;
const A_LAMPES = 28;
const A_RECTS = 29;
const A_N_RECTS = 30;
const A_AVEC_PORTEUR = 31;

/** Ce que la lune voit d'une maille entre quatre points : rien, tout, ou une ombre qui la traverse (il faut alors lisser). */
const MAILLE_NOIRE = 0;
const MAILLE_CLAIRE = 1;
const MAILLE_MELEE = 2;

/**
 * Pour chaque maille d'une grille de L × H points (elle porte le numéro de son coin en haut à gauche) : ses quatre coins sont-ils
 * tous à l'ombre, tous à la lumière, ou mêlés ? Presque toutes sont unies : un octet lu au lieu de quatre nombres à mêler.
 */
function mailles(valeurs: Float32Array, L: number, H: number): Uint8Array {
  const m = new Uint8Array(L * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      const x1 = Math.min(L - 1, x + 1);
      const y1 = Math.min(H - 1, y + 1);
      const somme = valeurs[y * L + x] + valeurs[y * L + x1] + valeurs[y1 * L + x] + valeurs[y1 * L + x1];
      m[y * L + x] = somme === 0 ? MAILLE_NOIRE : somme === 4 ? MAILLE_CLAIRE : MAILLE_MELEE;
    }
  return m;
}

/**
 * Les ombres de la ville, calculées une fois : ce que la lune et chaque lampe fixe voient de chaque point du sol
 * et de chaque face. Elles ne changent jamais : la ville ne bouge pas sous elles.
 */
export class CartesDeLumiere {
  readonly murs: Float32Array;
  readonly hautMax: number;
  readonly sol: Float32Array;
  /** Les mailles du sol sous la lune (`mailles`), et celles de chaque face. */
  readonly solSousLaLune: Uint8Array;
  private readonly indices = new Map<string, number>();
  readonly grilles: GrilleDeFace[] = [];

  /** Les ombres, faites par morceaux (une rangée de cases à la fois) : la ville se prépare pendant la notice (src/core/preparation.ts). */
  static *parMorceaux(facades: Facades): Travail<CartesDeLumiere> {
    const cartes = new CartesDeLumiere(facades, false);
    yield* cartes.calculer(facades);
    return cartes;
  }

  /** `toutDeSuite` : faux pour `parMorceaux` seulement, qui fait le calcul lui-même. */
  constructor(facades: Facades, toutDeSuite = true) {
    this.murs = hauteursDesMurs(facades);
    this.hautMax = Math.max(HORS_CARTE, ...this.murs);
    const L = LARGEUR * POINTS_PAR_CASE;
    const H = HAUTEUR * POINTS_PAR_CASE;
    this.sol = new Float32Array(LUMIERES * L * H);
    this.solSousLaLune = new Uint8Array(L * H);
    if (toutDeSuite) dUnTrait(this.calculer(facades));
  }

  private *calculer(facades: Facades): Travail<void> {
    const L = LARGEUR * POINTS_PAR_CASE;
    const H = HAUTEUR * POINTS_PAR_CASE;
    for (let y = 0; y < HAUTEUR; y++) {
      yield;
      for (let x = 0; x < LARGEUR; x++) {
        if (opaque(caseEn(x, y))) continue;
        for (let k = 0; k < LUMIERES; k++) {
          const lampe = k > 0 ? LAMPES_FIXES[k - 1] : null;
          // Une lampe trop loin de toute la case (ses coins sont à moins de trois quarts de case du milieu) n'y laisse rien.
          if (lampe && Math.hypot(lampe.x - x - 0.5, lampe.y - y - 0.5) > lampe.rayon + 0.75) continue;
          for (let j = y * POINTS_PAR_CASE; j < (y + 1) * POINTS_PAR_CASE; j++)
            for (let i = x * POINTS_PAR_CASE; i < (x + 1) * POINTS_PAR_CASE; i++)
              this.sol[(k * H + j) * L + i] = vueDe(this.murs, this.hautMax, k, (i + 0.5) / POINTS_PAR_CASE, (j + 0.5) / POINTS_PAR_CASE, 0);
        }
      }
    }
    this.solSousLaLune.set(mailles(this.sol, L, H));
    for (let y = 0; y < HAUTEUR; y++) {
      yield;
      for (let x = 0; x < LARGEUR; x++) {
        const type = caseEn(x, y);
        for (const cote of DIRECTIONS) {
          const p = PAS_DE[cote];
          if (!faceEntre(type, caseEn(x + p.dx, y + p.dy))) continue;
          this.indices.set(`${x},${y},${cote}`, this.grilles.length);
          this.grilles.push(this.grilleDeLaFace(x, y, cote, facades.face(x, y, cote).hauteurEnCases));
        }
      }
    }
  }

  private grilleDeLaFace(x: number, y: number, cote: Direction, hauteur: number): GrilleDeFace {
    const n = PAS_DE[cote];
    const nu = POINTS_PAR_CASE;
    const nv = Math.max(2, Math.ceil(POINTS_PAR_CASE * hauteur));
    const vues = new Float32Array(LUMIERES * nu * nv);
    // Le milieu du bas de la face ; de gauche à droite pour qui la regarde : (n.dy, −n.dx).
    const mx = x + 0.5 + n.dx * (0.5 + DEVANT_LA_FACE);
    const my = y + 0.5 + n.dy * (0.5 + DEVANT_LA_FACE);
    for (let k = 0; k < LUMIERES; k++) {
      const lampe = k > 0 ? LAMPES_FIXES[k - 1] : null;
      // Une lampe trop loin de toute la face n'y laisse rien.
      if (lampe && Math.hypot(lampe.x - mx, lampe.y - my) > lampe.rayon + 0.8) continue;
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const u = (i + 0.5) / nu - 0.5;
          const h = hauteur * (1 - (j + 0.5) / nv);
          vues[(k * nv + j) * nu + i] = vueDe(this.murs, this.hautMax, k, mx + n.dy * u, my - n.dx * u, h);
        }
    }
    return { nu, nv, vues, lune: mailles(vues, nu, nv) };
  }

  /** Le numéro de la face `cote` de la case (x, y), ou −1. */
  indiceDeLaFace(x: number, y: number, cote: Direction): number {
    return this.indices.get(`${x},${y},${cote}`) ?? -1;
  }

  /** Ce que la lumière k voit du sol en (wx, wy), lissé entre les quatre points voisins. */
  surLeSol(k: number, wx: number, wy: number): number {
    const L = LARGEUR * POINTS_PAR_CASE;
    const H = HAUTEUR * POINTS_PAR_CASE;
    return lisser(this.sol, k * H * L, L, H, wx * POINTS_PAR_CASE - 0.5, wy * POINTS_PAR_CASE - 0.5);
  }

  /** Ce que la lumière k voit de la face `indice`, au point (u, v) de son image (0 à 1, v vers le bas). */
  surLaFace(k: number, indice: number, u: number, v: number): number {
    const g = this.grilles[indice];
    if (!g) return 1;
    return lisser(g.vues, k * g.nu * g.nv, g.nu, g.nv, u * g.nu - 0.5, v * g.nv - 0.5);
  }

  /** Ce que la lune voit du sol en (wx, wy) : comme `surLeSol(0, …)`, au plus court quand la maille est unie. */
  luneSurLeSol(wx: number, wy: number): number {
    const L = LARGEUR * POINTS_PAR_CASE;
    const H = HAUTEUR * POINTS_PAR_CASE;
    const gx = wx * POINTS_PAR_CASE - 0.5;
    const gy = wy * POINTS_PAR_CASE - 0.5;
    const x = gx < 0 ? 0 : gx > L - 1 ? L - 1 : gx | 0;
    const y = gy < 0 ? 0 : gy > H - 1 ? H - 1 : gy | 0;
    const m = this.solSousLaLune[y * L + x];
    return m === MAILLE_MELEE ? lisser(this.sol, 0, L, H, gx, gy) : m;
  }

  /** Ce que la lune voit de la face `indice`, au point (u, v) : comme `surLaFace(0, …)`, au plus court quand la maille est unie. */
  luneSurLaFace(indice: number, u: number, v: number): number {
    const g = this.grilles[indice];
    if (!g) return 1;
    const gx = u * g.nu - 0.5;
    const gy = v * g.nv - 0.5;
    const x = gx < 0 ? 0 : gx > g.nu - 1 ? g.nu - 1 : gx | 0;
    const y = gy < 0 ? 0 : gy > g.nv - 1 ? g.nv - 1 : gy | 0;
    const m = g.lune[y * g.nu + x];
    return m === MAILLE_MELEE ? lisser(g.vues, 0, g.nu, g.nv, gx, gy) : m;
  }

  /** Ce que la lumière k voit d'un point quelconque, calculé sur-le-champ (pour les images debout, peu nombreuses). */
  enUnPoint(k: number, wx: number, wy: number, h: number): number {
    return vueDe(this.murs, this.hautMax, k, wx, wy, h);
  }
}

/** Lecture lissée (bilinéaire) d'une grille de `L` × `H` valeurs commençant à `debut`, au point (gx, gy), bords répétés. */
function lisser(valeurs: Float32Array, debut: number, L: number, H: number, gx: number, gy: number): number {
  const x = Math.min(L - 1, Math.max(0, gx));
  const y = Math.min(H - 1, Math.max(0, gy));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(L - 1, x0 + 1);
  const y1 = Math.min(H - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const a = valeurs[debut + y0 * L + x0];
  const b = valeurs[debut + y0 * L + x1];
  const c = valeurs[debut + y1 * L + x0];
  const d = valeurs[debut + y1 * L + x1];
  return a + (b - a) * fx + (c - a + (d - c - b + a) * fx) * fy;
}

/** Ce qu'est un pixel du tampon : fini (le ciel, le lointain, déjà dans sa couleur), le sol, une face, une image debout. */
export const FINI = 0;
export const SOL = 1;
export const FACE = 2;
export const DEBOUT = 3;
/** La couche d'un pixel (`TamponDeLumiere.couche`) : fixe tant que l'œil ne bouge pas ; du ciel ; de l'eau. */
export const COUCHE_FIXE = 0;
export const COUCHE_CIEL = 1;
export const COUCHE_EAU = 2;
/** Drapeaux d'un pixel : il brille seul (garde sa couleur) ; il renvoie un reflet (la neige, l'eau). */
export const BRILLE = 1;
export const REFLET = 2;

/** Les images debout d'une vue (un habitant, un tas de neige, le sapin…) : combien au plus, et leur place dans `TamponDeLumiere.debouts`. */
const DEBOUTS_MAX = 64;
const TAILLE_D_UN_DEBOUT = 2 + 2 * LUMIERES;

/**
 * Ce que la lumière garde de chaque pixel d'une image à l'autre, tant que la vue est gardée : la nuit et la lune reçues
 * (lr, lg, lb), le reflet de la lune, et pour chaque lampe fixe ce qu'elle donne avant de vaciller (`s`, 0 : rien), son reflet
 * et ce que les murs en laissent passer. La place du pixel et le regard se recalculent : c'est moins cher que de les relire.
 * En nombres à virgule de 64 bits : relus, ils donnent le même calcul qu'au premier passage, au bit près.
 */
export class LumieresFixes {
  valide = false;
  lune = false;
  lampes = false;
  reflets = false;
  cartes: CartesDeLumiere | null = null;
  readonly lr: Float64Array;
  readonly lg: Float64Array;
  readonly lb: Float64Array;
  readonly refletLune: Float64Array;
  readonly s: Float64Array[];
  readonly reflet: Float64Array[];
  readonly vue: Float64Array[];

  constructor(n: number) {
    this.lr = new Float64Array(n);
    this.lg = new Float64Array(n);
    this.lb = new Float64Array(n);
    this.refletLune = new Float64Array(n);
    this.s = LAMPES_FIXES.map(() => new Float64Array(n));
    this.reflet = LAMPES_FIXES.map(() => new Float64Array(n));
    this.vue = LAMPES_FIXES.map(() => new Float64Array(n));
  }
}

/**
 * Le tampon de la vue : pour chaque pixel, la couleur du pixel art, ce qu'il est, sa profondeur, sa normale (sur la carte :
 * x vers l'est, y vers le sud, z vers le ciel), la part de brouillard qui le voile. Rempli par le rendu, du fond vers l'avant ;
 * le dernier posé gagne, comme sur l'écran.
 */
export class TamponDeLumiere {
  readonly largeur = VUE.largeur;
  readonly hauteur = VUE.hauteur;
  /** Le noyau de la ville (src/noyaux/ville.c), s'il s'ouvre : le tampon est alors rangé dans sa mémoire, il le lit sur place. */
  readonly noyau: NoyauDeLaVille | null;
  /** La couleur du pixel art, d'un mot : rouge, vert, bleu, un octet chacun, le rouge en bas (`emballer`, src/gfx/tampon.ts, sans l'opacité). */
  readonly base: Int32Array;
  readonly sorte: Uint8Array;
  readonly drapeaux: Uint8Array;
  readonly z: Float32Array;
  readonly nx: Float32Array;
  readonly ny: Float32Array;
  readonly nz: Float32Array;
  readonly voile: Float32Array;
  /** Le numéro de la face (`CartesDeLumiere.indiceDeLaFace`) ou de l'image debout. */
  readonly ref: Int16Array;
  /** La place du pixel sur l'image de sa face (0 à 1). */
  readonly u: Float32Array;
  readonly v: Float32Array;
  /** La lampe fixe tenue par l'habitant de ce pixel (son numéro), ou −1. */
  readonly porteur: Int8Array;
  /** Un habitant de la vue tient une lampe (son pixel est noté dans `porteur`). */
  avecPorteur = false;
  /** Le halo de ce qui brille seul (sa part, de 0 à 1, par pixel), et le tampon d'une passe du flou. */
  readonly halo: Float32Array;
  readonly passe: Float32Array;
  /** Le banc du relief (src/gfx/relief.ts) : la part de ciel cachée au pixel par les creux de son image, de 0 à 1. */
  readonly creux: Float32Array;
  /**
   * Ce qui change d'une image à l'autre même quand l'œil ne bouge pas : le ciel (les étoiles, la neige du fond) et l'eau.
   * Le rendu le note pour chaque pixel ; tout ce qui pose un pixel remet 0 (`COUCHE_FIXE`). De quoi ne refaire que ces pixels-là
   * quand la vue est la même qu'à l'image d'avant (`RenduDeLaVille`, « la vue gardée »).
   */
  readonly couche = new Uint8Array(VUE.largeur * VUE.hauteur);
  /** Le rectangle du halo de l'image d'avant (`faireLeHalo`), gardé tant que le tampon n'est pas recommencé. */
  cadreDuHalo: [number, number, number, number] | null = null;
  haloFait = false;
  /** Ce que la lumière garde de chaque pixel tant que la vue est gardée (fait au premier éclairage). Sans noyau seulement. */
  fixes: LumieresFixes | null = null;
  /** Les images debout de la vue, `TAILLE_D_UN_DEBOUT` nombres chacune : du sol à la tête (en cases), et ce que chaque lumière voit de l'un et de l'autre. */
  readonly debouts: Float32Array;
  nDebouts = 0;

  constructor(avecNoyau = true) {
    this.noyau = avecNoyau ? NoyauDeLaVille.ouvrir() : null;
    const m = this.noyau ? this.noyau.memoire : new Memoire();
    const n = VUE.largeur * VUE.hauteur;
    this.base = m.entiers(n);
    this.sorte = m.octets(n);
    this.drapeaux = m.octets(n);
    this.porteur = m.signes(n);
    this.z = m.virgules(n);
    this.nx = m.virgules(n);
    this.ny = m.virgules(n);
    this.nz = m.virgules(n);
    this.voile = m.virgules(n);
    this.creux = m.virgules(n);
    this.ref = m.courts(n);
    this.u = m.virgules(n);
    this.v = m.virgules(n);
    this.halo = m.virgules(n);
    this.passe = m.virgules(n);
    this.debouts = m.virgules(DEBOUTS_MAX * TAILLE_D_UN_DEBOUT);
    this.noyau?.brancher(this);
  }

  /** Un nouvel écran : les images debout de l'écran d'avant sont oubliées, le halo est à refaire. */
  commencer(): void {
    this.nDebouts = 0;
    this.avecPorteur = false;
    this.haloFait = false;
    if (this.fixes) this.fixes.valide = false;
  }

  /** Un pixel à éclairer. La référence : le rendu écrit ces champs sur place, ligne par ligne (src/ville/rendu.ts) ; les essais passent par ici. */
  surface(x: number, y: number, sorte: number, c: Rgb, z: number, nx: number, ny: number, nz: number, voile: number, drapeaux: number): number {
    const i = y * this.largeur + x;
    this.sorte[i] = sorte;
    this.couche[i] = COUCHE_FIXE;
    this.base[i] = c[0] | (c[1] << 8) | (c[2] << 16);
    this.z[i] = z;
    this.nx[i] = nx;
    this.ny[i] = ny;
    this.nz[i] = nz;
    this.voile[i] = voile;
    this.drapeaux[i] = drapeaux;
    this.porteur[i] = -1;
    this.creux[i] = 0;
    return i;
  }

  /** Inscrit une image debout au point (wx, wy), du sol `bas` à `haut` (en cases) ; rend son numéro (−1 : plus de place, elle est en pleine lumière). */
  debout(cartes: CartesDeLumiere, wx: number, wy: number, bas: number, haut: number): number {
    if (this.nDebouts >= DEBOUTS_MAX) return -1;
    const { debouts } = this;
    const o = this.nDebouts * TAILLE_D_UN_DEBOUT;
    debouts[o] = bas;
    debouts[o + 1] = haut;
    for (let k = 0; k < LUMIERES; k++) {
      debouts[o + 2 + k] = cartes.enUnPoint(k, wx, wy, bas + 0.02);
      debouts[o + 2 + LUMIERES + k] = cartes.enUnPoint(k, wx, wy, haut);
    }
    return this.nDebouts++;
  }

  /** Ce que la lumière k voit du pixel i, qui est au point (wx, wy, h). */
  vue(cartes: CartesDeLumiere, i: number, k: number, wx: number, wy: number, h: number): number {
    const sorte = this.sorte[i];
    if (sorte === SOL) return cartes.surLeSol(k, wx, wy);
    if (sorte === FACE) return cartes.surLaFace(k, this.ref[i], this.u[i], this.v[i]);
    if (this.ref[i] < 0) return 1;
    const { debouts } = this;
    const o = this.ref[i] * TAILLE_D_UN_DEBOUT;
    const bas = debouts[o];
    const haut = debouts[o + 1];
    const f = haut > bas ? Math.min(1, Math.max(0, (h - bas) / (haut - bas))) : 0;
    const auPied = debouts[o + 2 + k];
    return auPied + (debouts[o + 2 + LUMIERES + k] - auPied) * f;
  }
}

/** Ce qui s'allume : tout, comme l'a choisi Mathieu ; les tests éteignent une lumière pour voir ce qu'elle fait. */
export interface Allumees {
  lune: boolean;
  lanterne: boolean;
  lampes: boolean;
  reflets: boolean;
  paliers: boolean;
  halo: boolean;
}
export const TOUT_ALLUME: Readonly<Allumees> = {
  lune: CHOIX_DE_LA_LUMIERE.lune,
  lanterne: true,
  lampes: CHOIX_DE_LA_LUMIERE.lune,
  reflets: CHOIX_DE_LA_LUMIERE.reflets,
  paliers: CHOIX_DE_LA_LUMIERE.rendu === 'paliers',
  halo: CHOIX_DE_LA_LUMIERE.halo,
};
/** Tout, sauf le halo : la puce graphique le fait (src/gpu/ville/). */
export const SANS_HALO: Readonly<Allumees> = { ...TOUT_ALLUME, halo: false };

/** Où est la lanterne de Peter au temps t : devant lui, qui se balance un peu au bout de son bras. */
export function lanterneDePeter(cam: Camera, t: number): { x: number; y: number; h: number } {
  const L = LANTERNE_DE_PETER;
  const balance = 0.015 * Math.sin(t * 1.7);
  return {
    x: cam.ex + cam.fx * L.devant + cam.rx * (L.droite + balance),
    y: cam.ey + cam.fy * L.devant + cam.ry * (L.droite + balance),
    h: L.hauteur + 0.01 * Math.sin(t * 2.3),
  };
}

/** Le vacillement d'une lampe au temps t : autour de 1, jamais éteinte. */
export function vacillement(lampe: Lampe, t: number): number {
  return 0.8 + 0.4 * bruit(t * lampe.vitesse, lampe.graine);
}

/** La force de la lanterne de Peter au temps t : elle palpite à peine. */
export function forceDeLaLanterne(t: number): number {
  return LANTERNE_DE_PETER.force * (0.94 + 0.06 * bruit(t * 6, 17));
}

/**
 * Ce qu'une lampe donne au pixel : la lumière reçue (Lambert, écrite dans `recu.s`) et son reflet (Blinn-Phong, `recu.reflet`).
 * La référence du calcul : `eclairer` l'écrit sur place, pour chaque pixel, sans appel (un appel emballait ses onze nombres).
 */
export const recu = { s: 0, reflet: 0 };
export function recevoir(nx: number, ny: number, nz: number, dx: number, dy: number, dz: number, rayon: number, vx: number, vy: number, vz: number, brillance: number, reflets: boolean): void {
  recu.s = 0;
  recu.reflet = 0;
  const d2 = dx * dx + dy * dy + dz * dz;
  const att = affaiblissement(d2, rayon);
  // La lampe pile sur le pixel : pas de direction, pas de lumière calculée (sinon une division par zéro, un pixel noir).
  if (att <= 0 || d2 < 1e-12) return;
  const inv = 1 / Math.sqrt(d2);
  const lx = dx * inv;
  const ly = dy * inv;
  const lz = dz * inv;
  const face = nx * lx + ny * ly + nz * lz;
  if (face <= 0) return;
  recu.s = face * att;
  if (reflets) {
    const hx = lx + vx;
    const hy = ly + vy;
    const hz = lz + vz;
    const hl = Math.sqrt(hx * hx + hy * hy + hz * hz);
    if (hl > 1e-9) recu.reflet = eclat((nx * hx + ny * hy + nz * hz) / hl) * att * brillance;
  }
}

/**
 * Le rectangle de la vue que la lampe peut toucher : la projection de sa boule de lumière (son rayon, du sol au haut des murs).
 * Hors de ce rectangle, aucun pixel ne la teste. Rend null si elle est toute derrière l'œil.
 */
export function rectangleDeLaLampe(cam: Camera, lampe: Lampe, hautMax: number): { x0: number; x1: number; y0: number; y1: number } | null {
  const [cx, cz] = versCamera(cam, lampe.x, lampe.y);
  const R = lampe.rayon;
  if (cz + R <= Z_PRES) return null;
  const zPres = Math.max(Z_PRES, cz - R);
  const zLoin = cz + R;
  // À gauche, le point le plus à gauche vu au plus près s'il est à gauche de l'œil, au plus loin sinon ; de même à droite.
  const gauche = colonneAEcran(cx - R, cx - R < 0 ? zPres : zLoin);
  const droite = colonneAEcran(cx + R, cx + R > 0 ? zPres : zLoin);
  const haut = Math.min(hautMax, lampe.h + R);
  const bas = Math.max(0, lampe.h - R);
  const y0 = Math.min(ligneDeHauteur(haut, zPres), ligneDeHauteur(haut, zLoin));
  const y1 = Math.max(ligneDeHauteur(bas, zPres), ligneDeHauteur(bas, zLoin));
  const x0 = Math.max(0, Math.floor(gauche) - 1);
  const x1 = Math.min(VUE.largeur, Math.ceil(droite) + 1);
  const r0 = Math.max(0, Math.floor(y0) - 1);
  const r1 = Math.min(VUE.hauteur, Math.ceil(y1) + 1);
  return x0 < x1 && r0 < r1 ? { x0, x1, y0: r0, y1: r1 } : null;
}

/**
 * Un flou en boîte de rayon R, le long des lignes du rectangle [x0, x1[ × [y0, y1[, de `de` vers `vers`.
 * Hors du rectangle : zéro. Une somme qui glisse : le coût ne dépend pas du rayon.
 */
function flouterLesLignes(de: Float32Array, vers: Float32Array, L: number, x0: number, x1: number, y0: number, y1: number, R: number): void {
  const n = 1 / (2 * R + 1);
  const longueur = x1 - x0;
  for (let y = y0; y < y1; y++) {
    const debut = y * L + x0;
    let somme = 0;
    for (let k = 0; k < R && k < longueur; k++) somme += de[debut + k];
    // k : la place écrite ; la valeur à la place k + R entre dans la somme, celle à la place k − R − 1 en sort.
    for (let k = 0; k < longueur; k++) {
      if (k + R < longueur) somme += de[debut + k + R];
      if (k > R) somme -= de[debut + k - R - 1];
      vers[debut + k] = somme * n;
    }
  }
}

/** Le même flou, le long des colonnes. Toutes les colonnes avancent ensemble, ligne après ligne, dans l'ordre de la mémoire : une somme pour chacune. */
const SOMMES = new Float64Array(VUE.largeur);
function flouterLesColonnes(de: Float32Array, vers: Float32Array, L: number, x0: number, x1: number, y0: number, y1: number, R: number): void {
  const n = 1 / (2 * R + 1);
  SOMMES.fill(0);
  for (let y = y0; y < y0 + R && y < y1; y++) for (let x = x0, i = y * L + x0; x < x1; x++, i++) SOMMES[x] += de[i];
  for (let y = y0; y < y1; y++) {
    const entre = y + R < y1;
    const sort = y - y0 > R;
    for (let x = x0, i = y * L + x0; x < x1; x++, i++) {
      let somme = SOMMES[x];
      if (entre) somme += de[i + R * L];
      if (sort) somme -= de[i - (R + 1) * L];
      SOMMES[x] = somme;
      vers[i] = somme * n;
    }
  }
}

/**
 * Le halo de ce qui brille seul : la part de chaque pixel qui brille (voilée par le brouillard comme lui), floutée deux fois
 * en boîte, sur le seul rectangle qui l'entoure. Une seule valeur par pixel : le halo a une teinte, celle des fenêtres (`HALO.couleur`).
 * Rend ce rectangle (x0, x1, y0, y1), ou null s'il n'y a rien qui brille dans la vue.
 */
function faireLeHalo(tampon: TamponDeLumiere): [number, number, number, number] | null {
  const { largeur: L, hauteur: H, sorte, drapeaux, voile, halo, passe } = tampon;
  // Ce qui brille, et le rectangle qui l'entoure.
  let x0 = L;
  let x1 = -1;
  let y0 = H;
  let y1 = -1;
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < L; x++, i++) {
      if (sorte[i] === FINI || !(drapeaux[i] & BRILLE)) {
        halo[i] = 0;
        continue;
      }
      halo[i] = 1 - voile[i];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    }
  if (x1 < 0) return null;
  const R = HALO.rayon;
  x0 = Math.max(0, x0 - 2 * R);
  x1 = Math.min(L, x1 + 2 * R + 1);
  y0 = Math.max(0, y0 - 2 * R);
  y1 = Math.min(H, y1 + 2 * R + 1);
  flouterLesLignes(halo, passe, L, x0, x1, y0, y1, R);
  flouterLesColonnes(passe, halo, L, x0, x1, y0, y1, R);
  flouterLesLignes(halo, passe, L, x0, x1, y0, y1, R);
  flouterLesColonnes(passe, halo, L, x0, x1, y0, y1, R);
  return [x0, x1, y0, y1];
}

/**
 * La lumière pliée (`adoucir`), lue dans une table : 256 pas par unité de lumière, jusqu'à 8. Au-delà, le dernier pas
 * (la lumière y est déjà pliée presque jusqu'au dessin). Un pas de 1/256 ne se voit pas sur des couleurs de 0 à 255.
 */
const PAS_DE_LA_TABLE = 256;
const TAILLE_DE_LA_TABLE = 8 * PAS_DE_LA_TABLE;
const PLIEE = new Float32Array(TAILLE_DE_LA_TABLE);
for (let q = 0; q < TAILLE_DE_LA_TABLE; q++) PLIEE[q] = adoucir((q + 0.5) / PAS_DE_LA_TABLE);

/** Les seize seuils de la trame de Bayer (`bayer`, src/gfx/palette.ts), à plat : lus pour chaque pixel éclairé. */
const TRAME = Float64Array.from({ length: 16 }, (_, k) => bayer(k & 3, k >> 2));

/** La lumière de chaque palier (`enPaliers`, src/gfx/lumiere.ts), une place de plus pour l'arrondi du dernier. */
const NIVEAUX = Float64Array.from({ length: PALIERS + 2 }, (_, n) => (Math.min(PALIERS, n) / PALIERS) * LUMIERE_MAX);

/** Le pas en arrière d'une lampe devant son porteur : elle l'éclaire de face, quel que soit le côté d'où on le regarde. */
const DEVANT_LE_PORTEUR = 0.3;

/**
 * Ce que l'éclairage d'une image donne à chacune de ses lignes (`eclairerLaLigne`) : rempli une fois par image, relu par ligne.
 * La lumière se calcule ligne par ligne, par une fonction appelée 152 fois par image : appelée une seule fois par image avec
 * ses deux boucles, elle n'était jamais tout à fait compilée par le navigateur (il la reprenait en cours de boucle, puis la
 * quittait), et jetait 180 Mo de nombres par seconde.
 */
const E = {
  tampon: null as TamponDeLumiere | null,
  cartes: null as CartesDeLumiere | null,
  sortie: null as Uint8Array | Uint8ClampedArray | null,
  s32: null as Int32Array | null,
  largeurDeSortie: 0,
  ox: 0,
  oy: 0,
  avecCreux: false,
  forceDesCreux: 0,
  lpx: 0,
  lpy: 0,
  lph: 0,
  forceDePeter: 0,
  vacilles: new Float64Array(LAMPES_FIXES.length),
  f0: 0,
  f1: 0,
  f2: 0,
  ex: 0,
  ey: 0,
  fx: 0,
  fy: 0,
  rx: 0,
  ry: 0,
  lune: false,
  lanterne: false,
  lampes: false,
  reflets: false,
  paliers: false,
  relire: false,
  /** Garder ce que chaque pixel reçoit (`LumieresFixes`) : seulement quand la vue s'arrête. Pendant un pas, rien n'en resservirait. */
  garder: false,
  /** Les lampes fixes qui peuvent toucher la vue, et leur rectangle : x0, x1, y0, y1, puis le numéro de la lampe. */
  rects: new Int32Array(5 * LAMPES_FIXES.length),
  nRects: 0,
};

/** La pente du regard de chaque colonne et de chaque ligne de la vue : de combien il s'écarte, à droite et vers le bas, par case de profondeur. */
const PENTE_X = Float64Array.from({ length: VUE.largeur }, (_, x) => (x + 0.5 - CENTRE_X) / FOCALE);
const PENTE_Y = Float64Array.from({ length: VUE.hauteur }, (_, y) => (y + 0.5 - HORIZON) / FOCALE);
/**
 * Un sur la longueur du regard (1, pente de la colonne, pente de la ligne), pour chaque pixel. La direction du regard ne dépend
 * que de la place du pixel à l'écran, jamais de ce qui s'y trouve : une racine et trois divisions de moins par pixel.
 */
const REGARD = Float64Array.from({ length: VUE.largeur * VUE.hauteur }, (_, i) => {
  const kx = PENTE_X[i % VUE.largeur];
  const ky = PENTE_Y[Math.floor(i / VUE.largeur)];
  return 1 / Math.sqrt(1 + kx * kx + ky * ky);
});

/** Éclaire la ligne `y` du tampon de l'image en cours (`E`), et l'écrit. */
function eclairerLaLigne(y: number): void {
  const tampon = E.tampon as TamponDeLumiere;
  const cartes = E.cartes as CartesDeLumiere;
  const sortie = E.sortie as Uint8Array | Uint8ClampedArray;
  const s32 = E.s32;
  const { largeur, base, sorte, drapeaux, z: tz, nx: tnx, ny: tny, nz: tnz, voile: tvoile, porteur, couche, creux: tcreux, ref: tref, u: tu, v: tv } = tampon;
  const { avecCreux, forceDesCreux, lpx, lpy, lph, forceDePeter, vacilles, f0, f1, f2, ex, ey, fx, fy, rx, ry, lune, lanterne, reflets, paliers, relire, garder, rects, nRects } = E;
  // Sans lampe fixe dans la vue ni habitant qui en tient une (le plus souvent), rien de ce qui les touche ne se calcule.
  const lampes = E.lampes && (nRects > 0 || tampon.avecPorteur);
  const LP = LANTERNE_DE_PETER;
  const pr = LP.couleur[0];
  const pg = LP.couleur[1];
  const pb = LP.couleur[2];
  const rayonDePeter2 = LP.rayon * LP.rayon;
  const lnx = LUNE.vers[0];
  const lny = LUNE.vers[1];
  const lnz = LUNE.vers[2];
  const lr0 = LUNE.couleur[0];
  const lg0 = LUNE.couleur[1];
  const lb0 = LUNE.couleur[2];
  const n0 = NUIT[0];
  const n1 = NUIT[1];
  const n2 = NUIT[2];
  const F = tampon.fixes as LumieresFixes;
  const { lr: flr, lg: flg, lb: flb, refletLune: fRefletLune, s: fs, reflet: fReflet, vue: fVue } = F;
  const nLampes = LAMPES_FIXES.length;
  const ky = PENTE_Y[y];
  let i = y * largeur;
  let o = ((E.oy + y) * E.largeurDeSortie + E.ox) * 4;
  for (let x = 0; x < largeur; x++, i++, o += 4) {
    const teinte = base[i];
    const br = teinte & 255;
    const bg = (teinte >> 8) & 255;
    const bb = (teinte >> 16) & 255;
    if (sorte[i] === FINI) {
      if (s32) s32[o >> 2] = (255 << 24) | teinte;
      else {
        sortie[o] = br;
        sortie[o + 1] = bg;
        sortie[o + 2] = bb;
        sortie[o + 3] = 255;
      }
      continue;
    }
    let r = br;
    let g = bg;
    let b = bb;
    if (!(drapeaux[i] & BRILLE)) {
      const nx = tnx[i];
      const ny = tny[i];
      const nz = tnz[i];
      const brillance = drapeaux[i] & REFLET ? 1 : 0.12;
      const tenue = porteur[i];
      // Où ranger ce que ce pixel reçoit : à sa place, pour l'image d'après, ou toujours au même endroit, déjà dans le cache du
      // processeur, quand la vue change (pendant un pas, rien n'en resservirait).
      const m = garder ? i : 0;
      // La place du pixel dans la ville, et le regard vers l'œil, pour les reflets.
      const z = tz[i];
      const kx = PENTE_X[x];
      const wx = ex + z * (fx + kx * rx);
      const wy = ey + z * (fy + kx * ry);
      const wh = HAUTEUR_OEIL - ky * z;
      const inv = REGARD[i];
      const vx = -(fx + kx * rx) * inv;
      const vy = -(fy + kx * ry) * inv;
      const vz = ky * inv;
      let lr: number;
      let lg: number;
      let lb: number;
      let refletLune: number;
      if (relire && couche[i] === COUCHE_FIXE) {
        lr = flr[i];
        lg = flg[i];
        lb = flb[i];
        refletLune = fRefletLune[i];
      } else {
        lr = n0;
        lg = n1;
        lb = n2;
        refletLune = 0;
        // La lune : elle n'éclaire que ce qui la regarde et qu'aucune maison ne cache.
        if (lune) {
          const face = nx * lnx + ny * lny + nz * lnz;
          if (face > 0) {
            const vue = sorte[i] === SOL ? cartes.luneSurLeSol(wx, wy) : sorte[i] === FACE ? cartes.luneSurLaFace(tref[i], tu[i], tv[i]) : tampon.vue(cartes, i, 0, wx, wy, wh);
            if (vue > 0) {
              lr += face * vue * lr0;
              lg += face * vue * lg0;
              lb += face * vue * lb0;
              if (reflets) {
                const hx = lnx + vx;
                const hy = lny + vy;
                const hz = lnz + vz;
                const c = nx * hx + ny * hy + nz * hz;
                const h2 = hx * hx + hy * hy + hz * hz;
                // `eclat` (src/gfx/lumiere.ts) : une puissance 24, donc paire. Le carré du cosinus suffit : pas de racine.
                if (c > 0 && h2 > 1e-18) {
                  const c2 = (c * c) / h2;
                  const c4 = c2 * c2;
                  const c8 = c4 * c4;
                  refletLune = c8 * c8 * c8 * vue * brillance * LUNE.reflet;
                }
              }
            }
          }
        }
        // Les lampes fixes, avant leur vacillement : celle que tient l'habitant de ce pixel l'éclaire de face ; les autres,
        // si elles sont assez près, avec ce que les murs en laissent passer. Ce que chacune donne (0 : rien) se garde.
        if (lampes) {
          for (let j = 0; j < nLampes; j++) fs[j][m] = 0;
          // q = −5 : la lampe tenue ; puis chaque rectangle.
          for (let q = -5; q < nRects; q += 5) {
            let j: number;
            if (q < 0) {
              if (tenue < 0) continue;
              j = tenue;
            } else {
              if (x < rects[q] || x >= rects[q + 1] || y < rects[q + 2] || y >= rects[q + 3]) continue;
              j = rects[q + 4];
              if (j === tenue) continue;
            }
            const lampe = LAMPES_FIXES[j];
            let lx = lampe.x;
            let ly = lampe.y;
            let vue = 1;
            if (j === tenue) {
              lx -= fx * DEVANT_LE_PORTEUR;
              ly -= fy * DEVANT_LE_PORTEUR;
            } else if ((lx - wx) * (lx - wx) + (ly - wy) * (ly - wy) >= lampe.rayon * lampe.rayon) continue;
            else vue = tampon.vue(cartes, i, j + 1, wx, wy, wh);
            if (vue <= 0) continue;
            // `recevoir`, écrit ici : appelée pour chaque pixel, la fonction emballait ses onze nombres, donc les jetait.
            const dx = lx - wx;
            const dy = ly - wy;
            const dz = lampe.h - wh;
            const d2 = dx * dx + dy * dy + dz * dz;
            const r2 = lampe.rayon * lampe.rayon;
            if (d2 >= r2 || d2 < 1e-12) continue;
            const a = 1 - d2 / r2;
            const att = a * a;
            const un = 1 / Math.sqrt(d2);
            const llx = dx * un;
            const lly = dy * un;
            const llz = dz * un;
            const face = nx * llx + ny * lly + nz * llz;
            if (face <= 0) continue;
            fs[j][m] = face * att;
            fVue[j][m] = vue;
            let eclatDeLaLampe = 0;
            if (reflets) {
              const hx = llx + vx;
              const hy = lly + vy;
              const hz = llz + vz;
              const c = nx * hx + ny * hy + nz * hz;
              const h2 = hx * hx + hy * hy + hz * hz;
              if (c > 0 && h2 > 1e-18) {
                const c2 = (c * c) / h2;
                const c4 = c2 * c2;
                const c8 = c4 * c4;
                eclatDeLaLampe = c8 * c8 * c8 * att * brillance;
              }
            }
            fReflet[j][m] = eclatDeLaLampe;
          }
        }
        if (garder) {
          flr[i] = lr;
          flg[i] = lg;
          flb[i] = lb;
          fRefletLune[i] = refletLune;
        }
      }
      let reflet = 0;
      // La lanterne de Peter : près de l'œil, elle ne laisse pas d'ombre visible.
      if (lanterne) {
        const dx = lpx - wx;
        const dy = lpy - wy;
        const dz = lph - wh;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < rayonDePeter2 && d2 >= 1e-12) {
          // `recevoir`, écrit ici : appelée pour chaque pixel, la fonction emballait ses onze nombres, donc les jetait.
          // D'abord de quel côté regarde le pixel : s'il tourne le dos à la lanterne, la racine ne sert à rien.
          const face = nx * dx + ny * dy + nz * dz;
          if (face > 0) {
            const a = 1 - d2 / rayonDePeter2;
            const att = a * a;
            const un = 1 / Math.sqrt(d2);
            let s = face * un * att * forceDePeter;
            if (reflets) {
              const hx = dx * un + vx;
              const hy = dy * un + vy;
              const hz = dz * un + vz;
              const c = nx * hx + ny * hy + nz * hz;
              const h2 = hx * hx + hy * hy + hz * hz;
              if (c > 0 && h2 > 1e-18) {
                const c2 = (c * c) / h2;
                const c4 = c2 * c2;
                const c8 = c4 * c4;
                reflet = c8 * c8 * c8 * att * brillance;
              }
            }
            if (paliers) {
              // `enPaliers`, écrit ici (le nombre rendu par la fonction était emballé).
              const pv = (s < LUMIERE_MAX ? s / LUMIERE_MAX : 1) * PALIERS;
              const bas = pv | 0;
              const reste = pv - bas;
              const haut = reste > 0.62 ? 1 : reste < 0.38 ? 0 : reste > 0.38 + TRAME[((y & 3) << 2) | (x & 3)] * 0.24 ? 1 : 0;
              s = NIVEAUX[bas + haut];
            }
            lr += s * pr;
            lg += s * pg;
            lb += s * pb;
          }
        }
      }
      // Les lampes fixes vacillent : la lampe tenue d'abord, puis les autres dans leur ordre, comme elles ont été mesurées.
      if (lampes) {
        for (let q = -1; q < nLampes; q++) {
          const j = q < 0 ? tenue : q;
          if (j < 0 || (q >= 0 && j === tenue)) continue;
          const recue = fs[j][m];
          if (recue <= 0) continue;
          const vue = fVue[j][m];
          const lampe = LAMPES_FIXES[j];
          let s = recue * vacilles[j] * vue;
          if (paliers) {
            // `enPaliers`, écrit ici (le nombre rendu par la fonction était emballé).
            const pv = (s < LUMIERE_MAX ? s / LUMIERE_MAX : 1) * PALIERS;
            const bas = pv | 0;
            const reste = pv - bas;
            const haut = reste > 0.62 ? 1 : reste < 0.38 ? 0 : reste > 0.38 + TRAME[((y & 3) << 2) | (x & 3)] * 0.24 ? 1 : 0;
            s = NIVEAUX[bas + haut];
          }
          lr += s * lampe.couleur[0];
          lg += s * lampe.couleur[1];
          lb += s * lampe.couleur[2];
          reflet += fReflet[j][m] * vue * 0.7;
        }
      }
      // Les creux : le fond d'un joint ou d'une fenêtre reçoit moins de toutes les lumières.
      if (avecCreux) {
        const c = 1 - forceDesCreux * tcreux[i];
        lr *= c;
        lg *= c;
        lb *= c;
      }
      // La lumière pliée : jamais plus claire que le dessin (`adoucir`, src/gfx/lumiere.ts, écrit ici en ligne : c'est chaque pixel).
      // Lue dans une table : trois divisions par pixel coûtaient une milliseconde par image.
      let q = (lr * PAS_DE_LA_TABLE) | 0;
      lr = PLIEE[q < TAILLE_DE_LA_TABLE ? q : TAILLE_DE_LA_TABLE - 1];
      q = (lg * PAS_DE_LA_TABLE) | 0;
      lg = PLIEE[q < TAILLE_DE_LA_TABLE ? q : TAILLE_DE_LA_TABLE - 1];
      q = (lb * PAS_DE_LA_TABLE) | 0;
      lb = PLIEE[q < TAILLE_DE_LA_TABLE ? q : TAILLE_DE_LA_TABLE - 1];
      r = br * lr + reflet * 255 + refletLune * 190;
      g = bg * lg + reflet * 235 + refletLune * 210;
      b = bb * lb + reflet * 205 + refletLune * 255;
    }
    // Le brouillard du lointain, par-dessus la lumière.
    const voile = tvoile[i];
    if (voile > 0) {
      r += (f0 - r) * voile;
      g += (f1 - g) * voile;
      b += (f2 - b) * voile;
    }
    const r8 = r > 255 ? 255 : r < 0 ? 0 : (r + 0.5) | 0;
    const g8 = g > 255 ? 255 : g < 0 ? 0 : (g + 0.5) | 0;
    const b8 = b > 255 ? 255 : b < 0 ? 0 : (b + 0.5) | 0;
    if (s32) s32[o >> 2] = (255 << 24) | (b8 << 16) | (g8 << 8) | r8;
    else {
      sortie[o] = r8;
      sortie[o + 1] = g8;
      sortie[o + 2] = b8;
      sortie[o + 3] = 255;
    }
  }
}

/**
 * Éclaire le tampon et écrit chaque pixel de la vue dans `sortie` (RGBA, `largeurDeSortie` pixels par ligne, la vue en (ox, oy)) :
 * la nuit, la lune, la lanterne de Peter, les lampes fixes, leurs reflets, la lumière pliée ; puis le brouillard du lointain, et le halo de ce qui brille seul.
 * `t` : le temps, en secondes (le vacillement, le balancement de la lanterne). Écrit directement : c'est la boucle la plus chaude du jeu.
 */
export function eclairer(
  tampon: TamponDeLumiere,
  cartes: CartesDeLumiere,
  cam: Camera,
  t: number,
  brouillard: Rgb,
  sortie: Uint8Array | Uint8ClampedArray,
  largeurDeSortie: number,
  ox: number,
  oy: number,
  allumees: Readonly<Allumees> = TOUT_ALLUME,
  relief: Readonly<ReglagesDuRelief> = RELIEF_ETEINT,
  vueGardee = false,
): void {
  const { largeur, hauteur, noyau } = tampon;
  const lp = lanterneDePeter(cam, t);
  for (let j = 0; j < LAMPES_FIXES.length; j++) E.vacilles[j] = vacillement(LAMPES_FIXES[j], t) * CHOIX_DE_LA_LUMIERE.force;
  const { lune, lanterne, lampes, reflets, paliers } = allumees;
  // Les lampes fixes qui peuvent toucher la vue, et leur rectangle : x0, x1, y0, y1, puis le numéro de la lampe.
  let nRects = 0;
  if (lampes)
    for (let j = 0; j < LAMPES_FIXES.length; j++) {
      const r = rectangleDeLaLampe(cam, LAMPES_FIXES[j], cartes.hautMax);
      if (!r) continue;
      E.rects[nRects] = r.x0;
      E.rects[nRects + 1] = r.x1;
      E.rects[nRects + 2] = r.y0;
      E.rects[nRects + 3] = r.y1;
      E.rects[nRects + 4] = j;
      nRects += 5;
    }
  E.nRects = nRects;
  E.forceDePeter = forceDeLaLanterne(t);
  // Le noyau, s'il s'est ouvert : la même image, quatre pixels à la fois. Il refait tout à chaque fois, c'est moins cher que de relire.
  // Une lumière éteinte (les essais) : le calcul d'ici.
  if (noyau && (allumees === TOUT_ALLUME || allumees === SANS_HALO)) {
    noyau.eclairer(tampon, cartes, cam, lp, E.forceDePeter, E.vacilles, E.rects, nRects, brouillard, relief.creux ? relief.forceDesCreux : 0, allumees.halo);
    noyau.poser(sortie, largeurDeSortie, ox, oy);
    return;
  }
  // Ce que chaque pixel garde d'une image à l'autre tant que la vue est gardée (`TamponDeLumiere.fixes`) : sa place dans la ville,
  // le regard vers l'œil, la nuit et la lune, et ce que chaque lampe fixe lui donne avant de vaciller. Seuls le balancement de la
  // lanterne et le vacillement des lampes changent alors : le reste se relit au lieu de se recalculer, au nombre près.
  const F = (tampon.fixes ??= new LumieresFixes(largeur * hauteur));
  E.relire = vueGardee && F.valide && F.lune === lune && F.lampes === lampes && F.reflets === reflets && F.cartes === cartes;
  E.garder = vueGardee;
  F.valide = vueGardee;
  F.lune = lune;
  F.lampes = lampes;
  F.reflets = reflets;
  F.cartes = cartes;
  E.tampon = tampon;
  E.cartes = cartes;
  E.sortie = sortie;
  // Un pixel écrit d'un coup (32 bits) quand l'image s'y prête : les mêmes octets, quatre fois moins d'écritures.
  E.s32 = vue32(sortie);
  E.largeurDeSortie = largeurDeSortie;
  E.ox = ox;
  E.oy = oy;
  E.avecCreux = relief.creux;
  E.forceDesCreux = relief.forceDesCreux;
  E.lpx = lp.x;
  E.lpy = lp.y;
  E.lph = lp.h;
  E.f0 = brouillard[0];
  E.f1 = brouillard[1];
  E.f2 = brouillard[2];
  E.ex = cam.ex;
  E.ey = cam.ey;
  E.fx = cam.fx;
  E.fy = cam.fy;
  E.rx = cam.rx;
  E.ry = cam.ry;
  E.lune = lune;
  E.lanterne = lanterne;
  E.lampes = lampes;
  E.reflets = reflets;
  E.paliers = paliers;
  for (let y = 0; y < hauteur; y++) eclairerLaLigne(y);
  E.tampon = null;
  E.cartes = null;
  E.sortie = null;
  E.s32 = null;
  if (allumees.halo) ajouterLeHalo(tampon, sortie, largeurDeSortie, ox, oy);
}

/**
 * Ajoute le halo de ce qui brille seul à tout ce qui ne brille pas seul, le ciel compris, sur son seul rectangle.
 * Il s'efface là où la lumière floutée est déjà pleine, au milieu d'une fenêtre (ses croisillons gardent leur dessin),
 * et ne laisse qu'un anneau autour d'elle, le plus fort à un ou deux pixels du bord.
 */
function ajouterLeHalo(tampon: TamponDeLumiere, sortie: Uint8Array | Uint8ClampedArray, largeurDeSortie: number, ox: number, oy: number): void {
  // Ce qui brille seul ne change pas tant que le tampon n'est pas recommencé (la vue gardée) : son halo flouté non plus.
  if (!tampon.haloFait) {
    tampon.cadreDuHalo = faireLeHalo(tampon);
    tampon.haloFait = true;
  }
  const cadre = tampon.cadreDuHalo;
  if (!cadre) return;
  const [x0, x1, y0, y1] = cadre;
  const { largeur, sorte, drapeaux, halo } = tampon;
  const [hr, hg, hb] = HALO.couleur;
  const force = HALO.force;
  for (let y = y0; y < y1; y++) {
    let o = ((oy + y) * largeurDeSortie + ox + x0) * 4;
    for (let x = x0, i = y * largeur + x0; x < x1; x++, i++, o += 4) {
      const c = halo[i];
      if (c < 0.004 || (sorte[i] !== FINI && drapeaux[i] & BRILLE)) continue;
      const vide = c < 1 ? 1 - c : 0;
      const k = c * vide * vide * force;
      const r = sortie[o] + hr * k;
      const g = sortie[o + 1] + hg * k;
      const b = sortie[o + 2] + hb * k;
      sortie[o] = r > 255 ? 255 : (r + 0.5) | 0;
      sortie[o + 1] = g > 255 ? 255 : (g + 0.5) | 0;
      sortie[o + 2] = b > 255 ? 255 : (b + 0.5) | 0;
    }
  }
}

/**
 * Le noyau de la ville, branché sur un tampon : `eclairerLaLigne`, `faireLeHalo` et `ajouterLeHalo` en WebAssembly SIMD
 * (src/noyaux/ville.c). Il lit le tampon là où le rendu l'écrit ; les ombres de la ville lui sont recopiées une fois.
 */
export class NoyauDeLaVille {
  private readonly adresses: Int32Array;
  private readonly reglages: Float32Array;
  private readonly lampes: Float32Array;
  private readonly rects: Int32Array;
  private readonly tables: readonly { byteOffset: number }[];
  private readonly sortie: Int32Array;
  private readonly octetsDeSortie: Uint8Array;
  /** Chaque ligne de la sortie : de quoi la recopier d'un coup, sans rien créer. */
  private readonly lignes: readonly Int32Array[];
  private cartes: CartesDeLumiere | null = null;
  /** La place des ombres de la ville dans la mémoire du noyau, prise au premier éclairage. */
  private ombres: { sol: Float32Array; lune: Uint8Array; grilles: Int32Array } | null = null;

  /** Ouvre le noyau ; null si le navigateur ne sait pas. */
  static ouvrir(): NoyauDeLaVille | null {
    const n = ouvrirLeNoyau(NOYAU_VILLE, MEMOIRE_DU_NOYAU);
    return n ? new NoyauDeLaVille(n) : null;
  }

  private constructor(private readonly noyau: Noyau) {
    const { memoire, tampon, appeler } = noyau;
    this.adresses = new Int32Array(tampon, appeler.adresses(), 40);
    this.reglages = new Float32Array(tampon, appeler.reglages(), 48);
    const penteX = memoire.virgules(VUE.largeur);
    const penteY = memoire.virgules(VUE.hauteur);
    const regard = memoire.virgules(VUE.largeur * VUE.hauteur);
    const trame = memoire.virgules(16);
    penteX.set(PENTE_X);
    penteY.set(PENTE_Y);
    regard.set(REGARD);
    trame.set(TRAME);
    this.tables = [penteX, penteY, regard, trame];
    this.lampes = memoire.virgules(8 * LAMPES_FIXES.length);
    this.rects = memoire.entiers(5 * LAMPES_FIXES.length);
    LAMPES_FIXES.forEach((l, j) => this.lampes.set([l.x, l.y, l.h, l.rayon, ...l.couleur], j * 8));
    this.sortie = memoire.entiers(VUE.largeur * VUE.hauteur);
    this.octetsDeSortie = new Uint8Array(tampon, this.sortie.byteOffset, this.sortie.byteLength);
    this.lignes = Array.from({ length: VUE.hauteur }, (_, y) => this.sortie.subarray(y * VUE.largeur, (y + 1) * VUE.largeur));
  }

  get memoire(): Memoire {
    return this.noyau.memoire;
  }

  /** Donne au noyau l'adresse de chaque tableau du tampon, une fois pour toutes. L'ordre est celui d'`Adresses` (src/noyaux/ville.c). */
  brancher(t: TamponDeLumiere): void {
    const tableaux = [t.base, t.sorte, t.drapeaux, t.porteur, t.z, t.nx, t.ny, t.nz, t.voile, t.creux, t.ref, t.u, t.v, ...this.tables, this.sortie, t.halo, t.passe];
    this.adresses.set([VUE.largeur, VUE.hauteur, ...tableaux.map((a) => a.byteOffset)]);
    this.adresses[A_DEBOUTS] = t.debouts.byteOffset;
    this.adresses[A_LAMPES] = this.lampes.byteOffset;
    this.adresses[A_RECTS] = this.rects.byteOffset;
  }

  /** Recopie les ombres de la ville (la lune et les lampes, sur le sol et sur chaque face) : une seule fois par ville. */
  private recevoirLesOmbres(cartes: CartesDeLumiere): void {
    const { memoire } = this;
    this.cartes = cartes;
    if (!this.ombres) {
      const sol = memoire.virgules(cartes.sol.length);
      const lune = memoire.octets(cartes.solSousLaLune.length);
      const grilles = memoire.entiers(4 * cartes.grilles.length);
      this.ombres = { sol, lune, grilles };
      cartes.grilles.forEach((g, k) => grilles.set([g.nu, g.nv, memoire.virgules(g.vues.length).byteOffset, memoire.octets(g.lune.length).byteOffset], 4 * k));
      this.adresses.set([LARGEUR * POINTS_PAR_CASE, HAUTEUR * POINTS_PAR_CASE, sol.byteOffset, lune.byteOffset, grilles.byteOffset], A_SOL);
    }
    const { sol, lune, grilles } = this.ombres;
    sol.set(cartes.sol);
    lune.set(cartes.solSousLaLune);
    cartes.grilles.forEach((g, k) => {
      new Float32Array(this.noyau.tampon, grilles[4 * k + 2], g.vues.length).set(g.vues);
      new Uint8Array(this.noyau.tampon, grilles[4 * k + 3], g.lune.length).set(g.lune);
    });
  }

  /** Éclaire le tampon dans la mémoire du noyau, avec son `halo` ou sans. `creux` : la force des creux, 0 s'ils sont éteints. */
  eclairer(
    tampon: TamponDeLumiere,
    cartes: CartesDeLumiere,
    cam: Camera,
    lanterne: { readonly x: number; readonly y: number; readonly h: number },
    forceDePeter: number,
    vacilles: Float64Array,
    rects: Int32Array,
    nRects: number,
    brouillard: Rgb,
    creux: number,
    halo: boolean,
  ): void {
    if (this.cartes !== cartes) this.recevoirLesOmbres(cartes);
    const { adresses, reglages: r, lampes, noyau } = this;
    this.rects.set(rects);
    adresses[A_N_RECTS] = nRects;
    adresses[A_AVEC_PORTEUR] = tampon.avecPorteur ? 1 : 0;
    for (let j = 0; j < LAMPES_FIXES.length; j++) lampes[8 * j + 7] = vacilles[j];
    // L'ordre est celui de `Reglages` (src/noyaux/ville.c).
    const LP = LANTERNE_DE_PETER;
    let k = 0;
    r[k++] = POINTS_PAR_CASE;
    r[k++] = cam.ex;
    r[k++] = cam.ey;
    r[k++] = cam.fx;
    r[k++] = cam.fy;
    r[k++] = cam.rx;
    r[k++] = cam.ry;
    r[k++] = HAUTEUR_OEIL;
    r[k++] = lanterne.x;
    r[k++] = lanterne.y;
    r[k++] = lanterne.h;
    r[k++] = forceDePeter;
    for (let c = 0; c < 3; c++) r[k++] = LP.couleur[c];
    r[k++] = LP.rayon * LP.rayon;
    for (let c = 0; c < 3; c++) r[k++] = LUNE.vers[c];
    for (let c = 0; c < 3; c++) r[k++] = LUNE.couleur[c];
    r[k++] = LUNE.reflet;
    for (let c = 0; c < 3; c++) r[k++] = NUIT[c];
    r[k++] = creux;
    for (let c = 0; c < 3; c++) r[k++] = brouillard[c];
    r[k++] = PALIERS;
    r[k++] = LUMIERE_MAX;
    r[k++] = GENOU;
    for (let c = 0; c < 3; c++) r[k++] = HALO.couleur[c];
    r[k++] = HALO.force;
    noyau.appeler.eclairer();
    if (!halo) return;
    noyau.appeler.halo(tampon.haloFait ? 0 : 1);
    tampon.haloFait = true;
  }

  /** Recopie l'image éclairée dans `sortie`, la vue en (ox, oy). */
  poser(sortie: Uint8Array | Uint8ClampedArray, largeurDeSortie: number, ox: number, oy: number): void {
    const s32 = vue32(sortie);
    for (let y = 0; y < VUE.hauteur; y++) {
      const o = (oy + y) * largeurDeSortie + ox;
      if (s32) s32.set(this.lignes[y], o);
      else sortie.set(this.octetsDeSortie.subarray(4 * y * VUE.largeur, 4 * (y + 1) * VUE.largeur), 4 * o);
    }
  }
}
