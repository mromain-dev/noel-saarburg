import { H, W } from '../config.ts';
import { LIGNE, tempsDeLaMesure } from '../ouverture/musique.ts';
import { ECLAT, FIN_DU_DEFILEMENT, MESURE_DE_LA_FIN } from './generique.ts';

/**
 * Le mur des jeux (assets/generique/README.md, « Le mur ») : à la fin du générique, avant le nom du studio,
 * les vignettes des jeux préférés de Pierre (docs/jeux-preferes.md) arrivent du fond de l'écran, une à une puis de plus en plus vite,
 * et se posent en mur, chacune à une profondeur un peu différente de la précédente. Demandé par Mathieu le 20 décembre 2026.
 * Le mur reste derrière le nom du studio, un peu assombri. Quand l'air de la musique du mur éclate, la caméra recule un peu :
 * le mur et le nom du studio montent et rapetissent, et laissent en bas la place du défilé (defile.ts). Sans Phaser, testé.
 *
 * Les noms des jeux ne s'écrivent qu'au générique (CLAUDE.md, « Droits ») : ils montent en liste juste avant le mur.
 */

export interface JeuDuMur {
  /** Le nom de la vignette ; sa source : `assets/sources/generique/mur/<cle>.png` (ou `.jpg`). */
  readonly cle: string;
  readonly titre: string;
  readonly studio: string;
  readonly annee: string;
  /** Déjà crédité dans un bloc du générique : il n'est pas repris dans la liste. */
  readonly dejaCredite?: boolean;
}

/**
 * Les 45 jeux de la liste de Pierre, dans son ordre : c'est l'ordre où ils arrivent. X-Out et Z-Out partagent une vignette.
 * Le studio : celui qui a fait le jeu (l'éditeur seulement quand c'est le même). Studios et années de mémoire, à vérifier.
 */
export const JEUX_DU_MUR: readonly JeuDuMur[] = [
  { cle: 'shadow-of-the-beast', titre: 'Shadow of the Beast', studio: 'Reflections / Psygnosis', annee: '1989', dejaCredite: true },
  { cle: 'james-pond-2', titre: 'James Pond 2', studio: 'Vectordean', annee: '1991' },
  { cle: 'global-effect', titre: 'Global Effect', studio: 'Millennium', annee: '1992' },
  { cle: 'spindizzy-worlds', titre: 'Spindizzy Worlds', studio: 'Activision', annee: '1990', dejaCredite: true },
  { cle: 'moktar', titre: 'Moktar', studio: 'Titus', annee: '1991' },
  { cle: 'turrican-2', titre: 'Turrican 2', studio: 'Factor 5 / Rainbow Arts', annee: '1991', dejaCredite: true },
  { cle: 'lotus-2', titre: 'Lotus Turbo Challenge 2', studio: 'Magnetic Fields / Gremlin', annee: '1991', dejaCredite: true },
  { cle: 'great-courts-2', titre: 'Great Courts 2', studio: 'Blue Byte', annee: '1991' },
  { cle: 'gobliiins', titre: 'Gobliiins', studio: 'Coktel Vision', annee: '1991' },
  { cle: 'prince-of-persia', titre: 'Prince of Persia', studio: 'Broderbund', annee: '1990' },
  { cle: 'lemmings', titre: 'Lemmings', studio: 'DMA Design / Psygnosis', annee: '1991', dejaCredite: true },
  { cle: 'dune', titre: 'Dune', studio: 'Cryo / Virgin Games', annee: '1992', dejaCredite: true },
  { cle: 'voyageurs-du-temps', titre: 'Les Voyageurs du Temps', studio: 'Delphine Software', annee: '1989', dejaCredite: true },
  { cle: 'prehistorik', titre: 'Prehistorik', studio: 'Titus', annee: '1991' },
  { cle: 'maupiti-island', titre: 'Maupiti Island', studio: 'Lankhor', annee: '1990' },
  { cle: 'blues-brothers', titre: 'The Blues Brothers', studio: 'Titus', annee: '1991' },
  { cle: 'battle-squadron', titre: 'Battle Squadron', studio: 'Innerprise', annee: '1989' },
  { cle: 'syndicate', titre: 'Syndicate', studio: 'Bullfrog', annee: '1993' },
  { cle: 'super-cars-2', titre: 'Super Cars II', studio: 'Magnetic Fields', annee: '1991' },
  { cle: 'dyna-blaster', titre: 'Dyna Blaster', studio: 'Hudson Soft / Ubi Soft', annee: '1991', dejaCredite: true },
  { cle: 'pang', titre: 'Pang', studio: 'Mitchell', annee: '1990' },
  { cle: 'gods', titre: 'Gods', studio: 'Bitmap Brothers', annee: '1991' },
  { cle: 'ishar-2', titre: 'Ishar 2', studio: 'Silmarils', annee: '1993' },
  { cle: 'populous', titre: 'Populous', studio: 'Bullfrog', annee: '1989' },
  { cle: 'leander', titre: 'Leander', studio: 'Traveller’s Tales', annee: '1991' },
  { cle: 'rick-dangerous-2', titre: 'Rick Dangerous 2', studio: 'Core Design', annee: '1990' },
  { cle: 'kick-boxing', titre: 'Panza Kick Boxing', studio: 'Loriciel', annee: '1990' },
  { cle: 'fire-and-ice', titre: 'Fire and Ice', studio: 'Graftgold', annee: '1992' },
  { cle: 'xz-out', titre: 'X-Out et Z-Out', studio: 'Rainbow Arts', annee: '1990' },
  { cle: 'toki', titre: 'Toki', studio: 'TAD', annee: '1991' },
  { cle: 'new-zealand-story', titre: 'The New Zealand Story', studio: 'Taito', annee: '1989' },
  { cle: 'defender-of-the-crown', titre: 'Defender of the Crown', studio: 'Cinemaware', annee: '1986' },
  { cle: 'silkworm', titre: 'Silkworm', studio: 'The Sales Curve', annee: '1989' },
  { cle: 'risky-woods', titre: 'Risky Woods', studio: 'Dinamic', annee: '1992' },
  { cle: 'desert-strike', titre: 'Desert Strike', studio: 'Electronic Arts', annee: '1993' },
  { cle: 'brutal-football', titre: 'Brutal Sports Football', studio: 'Millennium', annee: '1993' },
  { cle: 'agony', titre: 'Agony', studio: 'Art and Magic', annee: '1992' },
  { cle: 'pinball-dreams', titre: 'Pinball Dreams', studio: 'Digital Illusions', annee: '1992' },
  { cle: 'another-world', titre: 'Another World', studio: 'Delphine Software', annee: '1991', dejaCredite: true },
  { cle: 'hostages', titre: 'Opération Jupiter', studio: 'Infogrames', annee: '1988' },
  { cle: 'heroquest', titre: 'HeroQuest', studio: 'Gremlin', annee: '1991' },
  { cle: 'north-and-south', titre: 'North and South', studio: 'Infogrames', annee: '1989' },
  { cle: 'sensible-soccer', titre: 'Sensible Soccer', studio: 'Sensible Software', annee: '1992' },
  { cle: 'wings-of-fury', titre: 'Wings of Fury', studio: 'Broderbund', annee: '1989' },
  { cle: 'vroom', titre: 'Vroom', studio: 'Lankhor', annee: '1991' },
];

/**
 * Les trois dernières vignettes : ce jeu-ci, qui prend sa place parmi eux (la route, la plaine, les étangs, capturés dans le jeu).
 * Pas de crédit : ce sont nos images.
 */
export const NOTRE_JEU: readonly string[] = ['this-old-dream-route', 'this-old-dream-plaine', 'this-old-dream-etangs'];

/** Toutes les vignettes, dans l'ordre d'arrivée et de la planche : les jeux de Pierre, puis ce jeu-ci. */
export const VIGNETTES_DU_MUR: readonly string[] = [...JEUX_DU_MUR.map((j) => j.cle), ...NOTRE_JEU];

/** La ligne d'or et sa précision, avant la liste des jeux du mur. */
export const AVANT_LA_LISTE = {
  titre: 'Et merci à tous ceux-là',
  precision: 'pour tous ces hivers devant l’écran',
} as const;

// ---------------------------------------------------------------- la planche

/** Une vignette : un huitième de la largeur de l'écran, aux proportions d'un écran de 320 × 200. */
export const VIGNETTE = { l: 54, h: 34 } as const;
/** Le mur : huit colonnes, six rangées, 48 cases : les 45 jeux et ce jeu-ci. */
export const COLONNES_DU_MUR = 8;
export const RANGEES_DU_MUR = 6;
const PAS_X = 57;
const PAS_Y = 42;
const X0 = Math.floor((W - ((COLONNES_DU_MUR - 1) * PAS_X + VIGNETTE.l)) / 2);
const Y0 = Math.floor((H - ((RANGEES_DU_MUR - 1) * PAS_Y + VIGNETTE.h)) / 2);

/** La planche des vignettes (assets/generique/mur.png) : dans l'ordre de la liste, huit par rangée. */
export const PLANCHE = { colonnes: 8, l: 8 * VIGNETTE.l, h: Math.ceil(VIGNETTES_DU_MUR.length / 8) * VIGNETTE.h } as const;

// ---------------------------------------------------------------- le temps

/**
 * Le mur se monte sur la musique de l'intro, mesure 39, deuxième temps (86,25 s) : trois vignettes à la noire,
 * six à la croche, puis toutes les autres à la double croche. La dernière se pose juste avant la fin de la boucle (mesure 81, 180 s),
 * quand le nom du studio s'arrête au milieu.
 */
export const DEBUT_DU_MUR_EN_SECONDES = tempsDeLaMesure(MESURE_DE_LA_FIN - 6) + 4 * LIGNE;
export const DEBUT_DU_MUR = Math.round(DEBUT_DU_MUR_EN_SECONDES * 50);
/** Le vol d'une vignette, du fond à sa place : une noire (quatre lignes de la musique). */
export const VOL = Math.round(4 * LIGNE * 50);
/** D'où elle part : dix fois plus loin que sa place. */
const LOIN = 10;
/** Le mur s'assombrit sous le nom du studio : de toute sa lumière à `SOMBRE`, en deux secondes après l'accord du calme. */
export const SOMBRE = 0.5;
const ASSOMBRI_EN = 100;

/** Le départ de la k-ième vignette, en lignes de la musique depuis le début du mur. */
export function departEnLignes(k: number): number {
  if (k < 3) return 4 * k;
  if (k < 9) return 12 + 2 * (k - 3);
  return 24 + (k - 9);
}

/** Le pas où part la k-ième vignette. */
export function depart(k: number): number {
  return Math.round((DEBUT_DU_MUR_EN_SECONDES + departEnLignes(k) * LIGNE) * 50);
}

// ---------------------------------------------------------------- la place de chaque vignette

export interface Place {
  /** L'index de la vignette dans `VIGNETTES_DU_MUR` (et sur la planche). */
  readonly jeu: number;
  /** Le centre de la vignette posée, sur l'écran. */
  readonly cx: number;
  readonly cy: number;
  /** Sa taille posée : 1 au plus près, un peu moins plus loin. */
  readonly echelle: number;
  readonly depart: number;
}

/** Un petit générateur à graine (le hasard du mur est toujours le même). */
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

/**
 * Les places, dans l'ordre d'arrivée. Les cases sont tirées au hasard (à graine) ; d'une vignette à la suivante,
 * la profondeur passe de près à loin, et de loin à près : le léger décalage voulu par Mathieu.
 */
export function placesDuMur(graine = 1986): readonly Place[] {
  const h = hasard(graine);
  const cases: number[] = [];
  for (let c = 0; c < COLONNES_DU_MUR * RANGEES_DU_MUR; c++) cases.push(c);
  for (let i = cases.length - 1; i > 0; i--) {
    const j = Math.floor(h() * (i + 1));
    [cases[i], cases[j]] = [cases[j], cases[i]];
  }
  return VIGNETTES_DU_MUR.map((_, k) => {
    const c = cases[k];
    const col = c % COLONNES_DU_MUR;
    const rang = Math.floor(c / COLONNES_DU_MUR);
    const pres = k % 2 === 0;
    const echelle = pres ? 0.96 + 0.04 * h() : 0.86 + 0.04 * h();
    return {
      jeu: k,
      cx: X0 + col * PAS_X + VIGNETTE.l / 2 + Math.round((h() - 0.5) * 3),
      cy: Y0 + rang * PAS_Y + VIGNETTE.h / 2 + Math.round((h() - 0.5) * 3),
      echelle,
      depart: depart(k),
    };
  });
}

/** Où en est une vignette au pas `pas` : rien avant son départ ; sa taille et son centre pendant le vol ; posée ensuite. */
export function enVol(p: Place, pas: number): { cx: number; cy: number; echelle: number; posee: boolean } | null {
  if (pas < p.depart) return null;
  const u = Math.min(1, (pas - p.depart) / VOL);
  // La profondeur décroît vite puis se pose doucement ; la taille et l'écart au centre suivent 1 / profondeur.
  const e = 1 - (1 - u) ** 3;
  const k = 1 / (1 + (LOIN - 1) * (1 - e));
  return { cx: W / 2 + (p.cx - W / 2) * k, cy: H / 2 + (p.cy - H / 2) * k, echelle: p.echelle * k, posee: u >= 1 };
}

/** La lumière du mur : entière pendant qu'il se monte, puis elle descend à `SOMBRE` sous le nom du studio. */
export function lumiereDuMur(pas: number): number {
  const u = Math.min(1, Math.max(0, (pas - FIN_DU_DEFILEMENT) / ASSOMBRI_EN));
  return 1 - (1 - SOMBRE) * u;
}

/** Le pas où la dernière vignette se pose. */
export function finDuMur(): number {
  return depart(VIGNETTES_DU_MUR.length - 1) + VOL;
}

// ---------------------------------------------------------------- le recul

/** Quand l'air éclate, la caméra recule : le mur passe à 80 % de sa taille, en deux secondes, accroché par son haut. */
export const RECUL = 0.8;
export const DUREE_DU_RECUL = 100;
/** Le haut du mur, qui ne bouge pas pendant le recul. */
export const ANCRE_DU_RECUL = Y0;

/** La taille du mur au pas `pas` : 1, puis `RECUL` après l'éclat, en douceur. */
export function reculDuMur(pas: number): number {
  const u = Math.min(1, Math.max(0, (pas - ECLAT) / DUREE_DU_RECUL));
  const doux = u * u * (3 - 2 * u);
  return 1 - (1 - RECUL) * doux;
}

/** Un point de l'écran vu après le recul `g` : le mur rapetisse vers son haut, au milieu de l'écran. */
export function recule(x: number, y: number, g: number): { x: number; y: number } {
  return { x: W / 2 + (x - W / 2) * g, y: ANCRE_DU_RECUL + (y - ANCRE_DU_RECUL) * g };
}

/** Le bas du mur après le recul entier (son ombre et le léger désordre des cases compris) : le défilé passe en dessous. */
export const BAS_DU_MUR_RECULE = Math.ceil(ANCRE_DU_RECUL + (Y0 + (RANGEES_DU_MUR - 1) * PAS_Y + VIGNETTE.h + 3 + 2 - ANCRE_DU_RECUL) * RECUL);
