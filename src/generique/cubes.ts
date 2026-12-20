import { DEBUT_DE_LA_MUSIQUE_DU_MUR, ECLAT } from './generique.ts';
import { LIGNE } from './musique.ts';
import { DUREE_DU_RECUL, VIGNETTES_DU_MUR } from './mur.ts';

/**
 * Les cubes du mur (assets/generique/README.md, « Le mur ») : une fois le mur posé et la caméra reculée, chaque vignette
 * est la face d'un cube. De temps en temps, deux cubes tournent d'un quart de tour, ensemble, sur le temps de la musique,
 * et montrent une autre face : ils échangent leurs jeux. Chaque jeu reste ainsi une fois sur le mur. Demandé par Mathieu
 * le 20 décembre 2026. Le hasard est à graine, tiré une fois, sans fin. Sans Phaser, testé.
 */

/** Un temps de la musique du mur (une noire, quatre lignes), en pas. */
export const TEMPS = Math.round(4 * LIGNE * 50);
/** Les cubes commencent deux secondes après le recul, sur un temps de la musique. */
export const DEBUT_DES_CUBES = surLeTemps(ECLAT + DUREE_DU_RECUL + 100);
/** Un quart de tour : un peu moins d'une seconde. */
export const DUREE_DU_TOUR = 45;
/** Entre deux tours : de trois à sept temps (1,5 à 3,5 s). */
const ECART = { min: 3, max: 7 } as const;

/** Le premier temps de la musique du mur à partir du pas `pas`. */
function surLeTemps(pas: number): number {
  const n = Math.ceil((pas - DEBUT_DE_LA_MUSIQUE_DU_MUR) / TEMPS);
  return DEBUT_DE_LA_MUSIQUE_DU_MUR + n * TEMPS;
}

/** L'axe d'un tour : `v` tourne sur l'axe vertical (vers la gauche ou la droite), `h` sur l'axe horizontal (vers le haut ou le bas). */
export type Axe = 'v' | 'h';

/** Un tour : deux cubes qui tournent ensemble et échangent leurs jeux. */
export interface Tour {
  readonly debut: number;
  /** Les deux cases (l'index de la place, dans `placesDuMur`). */
  readonly cases: readonly [number, number];
  /** Le jeu que chaque case montre après le tour. */
  readonly apres: readonly [number, number];
  readonly axes: readonly [Axe, Axe];
  /** 1 ou -1 : le sens du tour. */
  readonly sens: readonly [1 | -1, 1 | -1];
}

/** Ce qu'une case montre au pas donné : un jeu, posé ; ou deux jeux, pendant un tour (`u` de 0 à 1). */
export type Face =
  | { readonly tourne: false; readonly jeu: number }
  | { readonly tourne: true; readonly avant: number; readonly apres: number; readonly u: number; readonly axe: Axe; readonly sens: 1 | -1 };

interface Tirage {
  readonly h: () => number;
  readonly tours: Tour[];
  /** Les jeux montrés par chaque case après le dernier tour tiré. */
  readonly jeux: number[];
  /** Le pas où chaque case finit son dernier tour tiré. */
  readonly libre: number[];
  /** Pour chaque case, les tours où elle a tourné (index dans `tours`). */
  readonly parCase: number[][];
}

const TIRAGES = new Map<number, Tirage>();

function hasard(graine: number): () => number {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tirage(graine: number): Tirage {
  let t = TIRAGES.get(graine);
  if (!t) {
    const n = VIGNETTES_DU_MUR.length;
    t = {
      h: hasard(graine),
      tours: [],
      jeux: Array.from({ length: n }, (_, k) => k),
      libre: new Array<number>(n).fill(0),
      parCase: Array.from({ length: n }, () => []),
    };
    TIRAGES.set(graine, t);
  }
  return t;
}

/** Tire les tours jusqu'à en avoir un qui commence après `pas`. */
function tirerJusqua(t: Tirage, pas: number): void {
  const n = t.jeux.length;
  while (t.tours.length === 0 || t.tours[t.tours.length - 1].debut <= pas) {
    const avant = t.tours[t.tours.length - 1];
    const debut = avant ? avant.debut + TEMPS * (ECART.min + Math.floor(t.h() * (ECART.max - ECART.min + 1))) : DEBUT_DES_CUBES;
    // Deux cases libres, différentes, qui n'ont pas tourné juste avant.
    let a = 0;
    let b = 0;
    for (let essai = 0; essai < 40; essai++) {
      a = Math.floor(t.h() * n);
      b = Math.floor(t.h() * n);
      const recent = avant && (avant.cases.includes(a) || avant.cases.includes(b));
      if (a !== b && t.libre[a] <= debut && t.libre[b] <= debut && !recent) break;
    }
    if (a === b) b = (a + 1) % n;
    const axe = (): Axe => (t.h() < 0.5 ? 'v' : 'h');
    const sens = (): 1 | -1 => (t.h() < 0.5 ? 1 : -1);
    const tour: Tour = { debut, cases: [a, b], apres: [t.jeux[b], t.jeux[a]], axes: [axe(), axe()], sens: [sens(), sens()] };
    t.parCase[a].push(t.tours.length);
    t.parCase[b].push(t.tours.length);
    t.tours.push(tour);
    [t.jeux[a], t.jeux[b]] = [t.jeux[b], t.jeux[a]];
    t.libre[a] = t.libre[b] = debut + DUREE_DU_TOUR;
  }
}

/** Les tours qui commencent avant `pas` (et le suivant). */
export function toursJusqua(pas: number, graine = 1225): readonly Tour[] {
  const t = tirage(graine);
  tirerJusqua(t, pas);
  return t.tours;
}

/** Ce que montre la case `k` au pas `pas`. */
export function faceDuCube(k: number, pas: number, graine = 1225): Face {
  if (pas < DEBUT_DES_CUBES) return { tourne: false, jeu: k };
  const t = tirage(graine);
  tirerJusqua(t, pas);
  const liste = t.parCase[k];
  // Le dernier tour de cette case commencé au plus tard à `pas` (recherche par moitiés).
  let bas = 0;
  let haut = liste.length - 1;
  let i = -1;
  while (bas <= haut) {
    const m = (bas + haut) >> 1;
    if (t.tours[liste[m]].debut <= pas) {
      i = m;
      bas = m + 1;
    } else haut = m - 1;
  }
  if (i < 0) return { tourne: false, jeu: k };
  const tour = t.tours[liste[i]];
  const c = tour.cases[0] === k ? 0 : 1;
  const apres = tour.apres[c];
  const u = (pas - tour.debut) / DUREE_DU_TOUR;
  if (u >= 1) return { tourne: false, jeu: apres };
  const avant = i > 0 ? (() => {
    const p = t.tours[liste[i - 1]];
    return p.apres[p.cases[0] === k ? 0 : 1];
  })() : k;
  return { tourne: true, avant, apres, u, axe: tour.axes[c], sens: tour.sens[c] };
}
