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

import type { Rgb } from '../gfx/copper';
import { bruit } from '../gfx/effets';
import { CHOIX_DE_LA_LUMIERE, type CarteDeRelief, HALO, adoucir, affaiblissement, eclat, enPaliers } from '../gfx/lumiere';
import { RELIEF_ETEINT, type ReglagesDuRelief, ombreDuRelief } from '../gfx/relief';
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
 * Suit le segment (x0, y0) → (x1, y1) case par case (sans la case de départ) : `voir(x, y, t)` à l'entrée de chaque case,
 * t allant de 0 à 1 le long du segment. S'arrête dès que `voir` rend faux ; rend faux dans ce cas.
 */
function traverser(x0: number, y0: number, x1: number, y1: number, voir: (x: number, y: number, t: number) => boolean): boolean {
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
    if (!voir(cx, cy, t)) return false;
  }
  return true;
}

/** La lune voit-elle le point (wx, wy), à la hauteur h ? 1 oui, 0 si une maison la cache. */
export function vueDeLaLune(murs: Float32Array, hautMax: number, wx: number, wy: number, h: number): number {
  const [lx, ly, lz] = LUNE.vers;
  const plat = Math.hypot(lx, ly);
  const pente = lz / plat;
  const loin = (hautMax - h) / pente;
  if (loin <= 0) return 1;
  const ex = wx + (lx / plat) * loin;
  const ey = wy + (ly / plat) * loin;
  return traverser(wx, wy, ex, ey, (x, y, t) => h + t * loin * pente >= hauteurEn(murs, x, y)) ? 1 : 0;
}

/** La lampe voit-elle le point (wx, wy), à la hauteur h ? 1 oui, 0 s'il est trop loin ou si un mur la cache. */
export function vueDeLaLampe(murs: Float32Array, lampe: Lampe, wx: number, wy: number, h: number): number {
  if ((lampe.x - wx) ** 2 + (lampe.y - wy) ** 2 >= lampe.rayon ** 2) return 0;
  return traverser(wx, wy, lampe.x, lampe.y, (x, y, t) => h + (lampe.h - h) * t >= hauteurEn(murs, x, y)) ? 1 : 0;
}

/** Ce que voit la lumière k (0 : la lune, puis les lampes fixes) du point (wx, wy, h). */
function vueDe(murs: Float32Array, hautMax: number, k: number, wx: number, wy: number, h: number): number {
  return k === 0 ? vueDeLaLune(murs, hautMax, wx, wy, h) : vueDeLaLampe(murs, LAMPES_FIXES[k - 1], wx, wy, h);
}

/** Points de la carte des ombres, par case et dans chaque sens : seize, lissés entre eux à la lecture. */
export const POINTS_PAR_CASE = 16;
/** Un point d'une face est pris un rien devant elle : sinon, son propre mur le cacherait. */
const DEVANT_LA_FACE = 0.02;

interface GrilleDeFace {
  readonly nu: number;
  readonly nv: number;
  /** Par lumière, puis ligne par ligne : ce qu'elle voit de chaque point. */
  readonly vues: Float32Array;
}

/**
 * Les ombres de la ville, calculées une fois : ce que la lune et chaque lampe fixe voient de chaque point du sol
 * et de chaque face. Elles ne changent jamais : la ville ne bouge pas sous elles.
 */
export class CartesDeLumiere {
  readonly murs: Float32Array;
  readonly hautMax: number;
  private readonly sol: Float32Array;
  private readonly indices = new Map<string, number>();
  private readonly grilles: GrilleDeFace[] = [];

  constructor(facades: Facades) {
    this.murs = hauteursDesMurs(facades);
    this.hautMax = Math.max(HORS_CARTE, ...this.murs);
    const L = LARGEUR * POINTS_PAR_CASE;
    const H = HAUTEUR * POINTS_PAR_CASE;
    this.sol = new Float32Array(LUMIERES * L * H);
    for (let k = 0; k < LUMIERES; k++)
      for (let j = 0; j < H; j++)
        for (let i = 0; i < L; i++) {
          const wx = (i + 0.5) / POINTS_PAR_CASE;
          const wy = (j + 0.5) / POINTS_PAR_CASE;
          if (opaque(caseEn(Math.floor(wx), Math.floor(wy)))) continue;
          this.sol[(k * H + j) * L + i] = vueDe(this.murs, this.hautMax, k, wx, wy, 0);
        }
    for (let y = 0; y < HAUTEUR; y++)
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
    return { nu, nv, vues };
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
/** Drapeaux d'un pixel : il brille seul (garde sa couleur) ; il renvoie un reflet (la neige, l'eau). */
export const BRILLE = 1;
export const REFLET = 2;

/** Une image debout de l'image en cours (un habitant, un tas de neige, le sapin…) : ce que chaque lumière voit de son pied et de sa tête. */
interface Debout {
  readonly bas: number;
  readonly haut: number;
  readonly vuesDuBas: Float32Array;
  readonly vuesDuHaut: Float32Array;
}

/**
 * Le tampon de la vue : pour chaque pixel, la couleur du pixel art, ce qu'il est, sa profondeur, sa normale (sur la carte :
 * x vers l'est, y vers le sud, z vers le ciel), la part de brouillard qui le voile. Rempli par le rendu, du fond vers l'avant ;
 * le dernier posé gagne, comme sur l'écran.
 */
export class TamponDeLumiere {
  readonly largeur = VUE.largeur;
  readonly hauteur = VUE.hauteur;
  readonly base = new Uint8Array(VUE.largeur * VUE.hauteur * 3);
  readonly sorte = new Uint8Array(VUE.largeur * VUE.hauteur);
  readonly drapeaux = new Uint8Array(VUE.largeur * VUE.hauteur);
  readonly z = new Float32Array(VUE.largeur * VUE.hauteur);
  readonly nx = new Float32Array(VUE.largeur * VUE.hauteur);
  readonly ny = new Float32Array(VUE.largeur * VUE.hauteur);
  readonly nz = new Float32Array(VUE.largeur * VUE.hauteur);
  readonly voile = new Float32Array(VUE.largeur * VUE.hauteur);
  /** Le numéro de la face (`CartesDeLumiere.indiceDeLaFace`) ou de l'image debout. */
  readonly ref = new Int16Array(VUE.largeur * VUE.hauteur);
  /** La place du pixel sur l'image de sa face (0 à 1). */
  readonly u = new Float32Array(VUE.largeur * VUE.hauteur);
  readonly v = new Float32Array(VUE.largeur * VUE.hauteur);
  /** La lampe fixe tenue par l'habitant de ce pixel (son numéro), ou −1. */
  readonly porteur = new Int8Array(VUE.largeur * VUE.hauteur);
  /** Le halo de ce qui brille seul (sa part, de 0 à 1, par pixel), et le tampon d'une passe du flou. */
  readonly halo = new Float32Array(VUE.largeur * VUE.hauteur);
  readonly passe = new Float32Array(VUE.largeur * VUE.hauteur);
  /** Le banc du relief (src/gfx/relief.ts) : la part de ciel cachée au pixel par les creux de son image, de 0 à 1. */
  readonly creux = new Float32Array(VUE.largeur * VUE.hauteur);
  /** La carte de relief du pixel (son numéro dans `reliefs`, ou −1), sa place sur elle, et le côté où regarde sa face. */
  readonly carte = new Int16Array(VUE.largeur * VUE.hauteur);
  readonly tx = new Int16Array(VUE.largeur * VUE.hauteur);
  readonly ty = new Int16Array(VUE.largeur * VUE.hauteur);
  readonly cote = new Uint8Array(VUE.largeur * VUE.hauteur);
  /** Les cartes de relief des faces de cet écran. */
  reliefs: CarteDeRelief[] = [];
  private debouts: Debout[] = [];

  /** Un nouvel écran : les images debout de l'écran d'avant sont oubliées. */
  commencer(): void {
    this.debouts = [];
    this.reliefs = [];
  }

  /** Le numéro de la carte de relief dans cet écran (ajoutée à la première demande). */
  numeroDuRelief(carte: CarteDeRelief): number {
    let k = this.reliefs.indexOf(carte);
    if (k < 0) k = this.reliefs.push(carte) - 1;
    return k;
  }

  /** Un pixel fini : il garde cette couleur. */
  fini(x: number, y: number, c: Rgb): void {
    const i = y * this.largeur + x;
    this.sorte[i] = FINI;
    this.base[i * 3] = c[0];
    this.base[i * 3 + 1] = c[1];
    this.base[i * 3 + 2] = c[2];
  }

  /** Un pixel à éclairer. */
  surface(x: number, y: number, sorte: number, c: Rgb, z: number, nx: number, ny: number, nz: number, voile: number, drapeaux: number): number {
    const i = y * this.largeur + x;
    this.sorte[i] = sorte;
    this.base[i * 3] = c[0];
    this.base[i * 3 + 1] = c[1];
    this.base[i * 3 + 2] = c[2];
    this.z[i] = z;
    this.nx[i] = nx;
    this.ny[i] = ny;
    this.nz[i] = nz;
    this.voile[i] = voile;
    this.drapeaux[i] = drapeaux;
    this.porteur[i] = -1;
    this.creux[i] = 0;
    this.carte[i] = -1;
    return i;
  }

  /** Inscrit une image debout au point (wx, wy), du sol `bas` à `haut` (en cases) ; rend son numéro. */
  debout(cartes: CartesDeLumiere, wx: number, wy: number, bas: number, haut: number): number {
    const vuesDuBas = new Float32Array(LUMIERES);
    const vuesDuHaut = new Float32Array(LUMIERES);
    for (let k = 0; k < LUMIERES; k++) {
      vuesDuBas[k] = cartes.enUnPoint(k, wx, wy, bas + 0.02);
      vuesDuHaut[k] = cartes.enUnPoint(k, wx, wy, haut);
    }
    this.debouts.push({ bas, haut, vuesDuBas, vuesDuHaut });
    return this.debouts.length - 1;
  }

  /** Ce que la lumière k voit du pixel i, qui est au point (wx, wy, h). */
  vue(cartes: CartesDeLumiere, i: number, k: number, wx: number, wy: number, h: number): number {
    const sorte = this.sorte[i];
    if (sorte === SOL) return cartes.surLeSol(k, wx, wy);
    if (sorte === FACE) return cartes.surLaFace(k, this.ref[i], this.u[i], this.v[i]);
    const d = this.debouts[this.ref[i]];
    if (!d) return 1;
    const f = d.haut > d.bas ? Math.min(1, Math.max(0, (h - d.bas) / (d.haut - d.bas))) : 0;
    return d.vuesDuBas[k] + (d.vuesDuHaut[k] - d.vuesDuBas[k]) * f;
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

/** Ce qu'une lampe donne au pixel : la lumière reçue (Lambert, écrite dans `recu.s`) et son reflet (Blinn-Phong, `recu.reflet`). */
const recu = { s: 0, reflet: 0 };
function recevoir(nx: number, ny: number, nz: number, dx: number, dy: number, dz: number, rayon: number, vx: number, vy: number, vz: number, brillance: number, reflets: boolean): void {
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
 * Un flou en boîte de rayon R, sur les lignes (ou les colonnes) du rectangle [x0, x1[ × [y0, y1[, de `de` vers `vers`.
 * Hors du rectangle : zéro. Une somme qui glisse : le coût ne dépend pas du rayon.
 */
function flouter(de: Float32Array, vers: Float32Array, L: number, x0: number, x1: number, y0: number, y1: number, R: number, surLesLignes: boolean): void {
  const n = 1 / (2 * R + 1);
  const a0 = surLesLignes ? y0 : x0;
  const a1 = surLesLignes ? y1 : x1;
  const longueur = surLesLignes ? x1 - x0 : y1 - y0;
  const pas = surLesLignes ? 1 : L;
  const entre = R * pas;
  const sort = (R + 1) * pas;
  for (let a = a0; a < a1; a++) {
    const debut = surLesLignes ? a * L + x0 : y0 * L + a;
    let somme = 0;
    for (let k = 0, j = debut; k < R && k < longueur; k++, j += pas) somme += de[j];
    // k : la place écrite ; la valeur à la place k + R entre dans la somme, celle à la place k − R − 1 en sort.
    for (let k = 0, j = debut; k < longueur; k++, j += pas) {
      if (k + R < longueur) somme += de[j + entre];
      if (k > R) somme -= de[j - sort];
      vers[j] = somme * n;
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
  flouter(halo, passe, L, x0, x1, y0, y1, R, true);
  flouter(passe, halo, L, x0, x1, y0, y1, R, false);
  flouter(halo, passe, L, x0, x1, y0, y1, R, true);
  flouter(passe, halo, L, x0, x1, y0, y1, R, false);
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

/** Le pas en arrière d'une lampe devant son porteur : elle l'éclaire de face, quel que soit le côté d'où on le regarde. */
const DEVANT_LE_PORTEUR = 0.3;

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
): void {
  const { largeur, hauteur, base, sorte, drapeaux, z: tz, nx: tnx, ny: tny, nz: tnz, voile: tvoile, porteur } = tampon;
  // Le banc du relief : les creux, les ombres du relief (src/gfx/relief.ts).
  const { creux: tcreux, carte: tcarte, tx: ttx, ty: tty, cote: tcote, reliefs } = tampon;
  const avecCreux = relief.creux;
  const forceDesCreux = relief.forceDesCreux;
  const avecOmbres = relief.ombres;
  const profondeur = relief.profondeur;
  /** La part de la lampe en (lx, ly, lh) que le relief de son image cache au pixel i, au point (wx, wy, wh) de sa face. */
  const ombre = (i: number, wx: number, wy: number, wh: number, lx: number, ly: number, lh: number) => {
    const n = PAS_DE[DIRECTIONS[tcote[i]]];
    const dx = lx - wx;
    const dy = ly - wy;
    const devant = dx * n.dx + dy * n.dy;
    if (devant <= 1e-4) return 0;
    return ombreDuRelief(reliefs[tcarte[i]], ttx[i], tty[i], (dx * n.dy - dy * n.dx) / devant, (wh - lh) / devant, profondeur);
  };
  const lp = lanterneDePeter(cam, t);
  const LP = LANTERNE_DE_PETER;
  const [pr, pg, pb] = LP.couleur;
  const rayonDePeter2 = LP.rayon * LP.rayon;
  const forceDePeter = LP.force * (0.94 + 0.06 * bruit(t * 6, 17));
  const vacilles = LAMPES_FIXES.map((l) => vacillement(l, t) * CHOIX_DE_LA_LUMIERE.force);
  const [lnx, lny, lnz] = LUNE.vers;
  const [lr0, lg0, lb0] = LUNE.couleur;
  const [n0, n1, n2] = NUIT;
  const [f0, f1, f2] = brouillard;
  const { ex, ey, fx, fy, rx, ry } = cam;
  const { lune, lanterne, lampes, reflets, paliers } = allumees;
  // Les lampes fixes qui peuvent toucher la vue, et leur rectangle : x0, x1, y0, y1, puis le numéro de la lampe.
  const rects: number[] = [];
  if (lampes)
    LAMPES_FIXES.forEach((l, j) => {
      const r = rectangleDeLaLampe(cam, l, cartes.hautMax);
      if (r) rects.push(r.x0, r.x1, r.y0, r.y1, j);
    });
  const nRects = rects.length;
  for (let y = 0, i = 0; y < hauteur; y++) {
    let o = ((oy + y) * largeurDeSortie + ox) * 4;
    for (let x = 0; x < largeur; x++, i++, o += 4) {
      const br = base[i * 3];
      const bg = base[i * 3 + 1];
      const bb = base[i * 3 + 2];
      sortie[o + 3] = 255;
      if (sorte[i] === FINI) {
        sortie[o] = br;
        sortie[o + 1] = bg;
        sortie[o + 2] = bb;
        continue;
      }
      let r = br;
      let g = bg;
      let b = bb;
      if (!(drapeaux[i] & BRILLE)) {
        const z = tz[i];
        const k = (x + 0.5 - CENTRE_X) / FOCALE;
        const wx = ex + z * (fx + k * rx);
        const wy = ey + z * (fy + k * ry);
        const wh = HAUTEUR_OEIL - ((y + 0.5 - HORIZON) * z) / FOCALE;
        const nx = tnx[i];
        const ny = tny[i];
        const nz = tnz[i];
        const brillance = drapeaux[i] & REFLET ? 1 : 0.12;
        // Vers l'œil, pour les reflets.
        let vx = ex - wx;
        let vy = ey - wy;
        let vz = HAUTEUR_OEIL - wh;
        if (reflets) {
          const vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
          vx /= vl;
          vy /= vl;
          vz /= vl;
        }
        let lr = n0;
        let lg = n1;
        let lb = n2;
        let reflet = 0;
        let refletLune = 0;
        // La lune : elle n'éclaire que ce qui la regarde et qu'aucune maison ne cache.
        if (lune) {
          const m = nx * lnx + ny * lny + nz * lnz;
          if (m > 0) {
            const vue = tampon.vue(cartes, i, 0, wx, wy, wh);
            if (vue > 0) {
              lr += m * vue * lr0;
              lg += m * vue * lg0;
              lb += m * vue * lb0;
              if (reflets) {
                const hx = lnx + vx;
                const hy = lny + vy;
                const hz = lnz + vz;
                const hl = Math.sqrt(hx * hx + hy * hy + hz * hz);
                if (hl > 1e-9) refletLune += eclat((nx * hx + ny * hy + nz * hz) / hl) * vue * brillance * LUNE.reflet;
              }
            }
          }
        }
        // La lanterne de Peter : près de l'œil, elle ne laisse pas d'ombre visible.
        if (lanterne) {
          const dx = lp.x - wx;
          const dy = lp.y - wy;
          const dz = lp.h - wh;
          if (dx * dx + dy * dy + dz * dz < rayonDePeter2) {
            recevoir(nx, ny, nz, dx, dy, dz, LP.rayon, vx, vy, vz, brillance, reflets);
            if (recu.s > 0 && avecOmbres && tcarte[i] >= 0) {
              const cache = 1 - ombre(i, wx, wy, wh, lp.x, lp.y, lp.h);
              recu.s *= cache;
              recu.reflet *= cache;
            }
            if (recu.s > 0) {
              let s = recu.s * forceDePeter;
              if (paliers) s = enPaliers(s, x, y);
              lr += s * pr;
              lg += s * pg;
              lb += s * pb;
              reflet += recu.reflet;
            }
          }
        }
        // Les lampes fixes : celle que tient l'habitant de ce pixel l'éclaire de face ; les autres, si elles sont assez près,
        // avec ce que les murs en laissent passer.
        if (lampes) {
          const tenue = porteur[i];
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
            recevoir(nx, ny, nz, lx - wx, ly - wy, lampe.h - wh, lampe.rayon, vx, vy, vz, brillance, reflets);
            if (recu.s <= 0) continue;
            if (avecOmbres && tcarte[i] >= 0) vue *= 1 - ombre(i, wx, wy, wh, lx, ly, lampe.h);
            let s = recu.s * vacilles[j] * vue;
            if (paliers) s = enPaliers(s, x, y);
            lr += s * lampe.couleur[0];
            lg += s * lampe.couleur[1];
            lb += s * lampe.couleur[2];
            reflet += recu.reflet * vue * 0.7;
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
      sortie[o] = r > 255 ? 255 : r < 0 ? 0 : (r + 0.5) | 0;
      sortie[o + 1] = g > 255 ? 255 : g < 0 ? 0 : (g + 0.5) | 0;
      sortie[o + 2] = b > 255 ? 255 : b < 0 ? 0 : (b + 0.5) | 0;
    }
  }
  if (allumees.halo) ajouterLeHalo(tampon, sortie, largeurDeSortie, ox, oy);
}

/**
 * Ajoute le halo de ce qui brille seul à tout ce qui ne brille pas seul, le ciel compris, sur son seul rectangle.
 * Il s'efface là où la lumière floutée est déjà pleine, au milieu d'une fenêtre (ses croisillons gardent leur dessin),
 * et ne laisse qu'un anneau autour d'elle, le plus fort à un ou deux pixels du bord.
 */
function ajouterLeHalo(tampon: TamponDeLumiere, sortie: Uint8Array | Uint8ClampedArray, largeurDeSortie: number, ox: number, oy: number): void {
  const cadre = faireLeHalo(tampon);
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
