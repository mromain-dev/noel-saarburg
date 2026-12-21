/**
 * Le déroulé de la plaine : sept moments, du départ à l'aube. Voir docs/plaine.md, le tableau des moments.
 * Sans Phaser. Tout se compte en pas fixes de 1/50 de seconde.
 *
 * Une veille amène des ombres ; un moment calme n'en amène aucune : on marche, on regarde, on ramasse.
 * Le début de chaque veille est un point de passage : après la défaite, on y reprend.
 */

/** Le pas fixe, en secondes. */
export const PAS = 1 / 50;

/** Une durée en secondes, en pas fixes. */
const s = (secondes: number): number => Math.round(secondes / PAS);

export type NomDuMoment = 'depart' | 'veille-1' | 'calme-1' | 'veille-2' | 'calme-2' | 'veille-3' | 'aube';

/** Le ciel de chaque moment, pour l'écran (le copper) : du bleu roi au rose. */
export type Ciel = 'nuit-bleu-roi' | 'nuit' | 'lune' | 'nuit-claire' | 'nuit-pale' | 'violet-rose' | 'rose-orange';

/** Ce qui se voit au loin, pendant un moment calme. */
export type Lointain = 'rien' | 'ruines' | 'sapins' | 'chalet';

export type SorteDOmbre = 'marcheur' | 'corbeau' | 'grand';

/** Comment une veille amène ses ombres. */
export interface Venue {
  /** Les sortes qui peuvent venir, tirées au hasard (le grand vient à part). */
  sortes: readonly Exclude<SorteDOmbre, 'grand'>[];
  /** D'un seul côté à la fois (il change toutes les `parVague` ombres), ou des deux côtés. */
  cotes: 'un' | 'deux';
  /** Avec un seul côté : combien d'ombres avant de changer de côté. */
  parVague: number;
  /** La première ombre vient après ce temps. */
  premiere: number;
  /** Entre deux ombres : de `intervalle` à `intervalle + ecart` pas, au hasard. */
  intervalle: number;
  ecart: number;
  /** Plus aucune ombre ne vient dans ce dernier temps de la veille : elle finit proprement. */
  silenceFinal: number;
  /** Un grand vient par l'arrière à ce moment de la veille ; null : pas de grand. */
  grand: number | null;
}

export interface Moment {
  nom: NomDuMoment;
  /** La durée, en pas fixes. */
  duree: number;
  ciel: Ciel;
  /** Il neige pendant ce moment. */
  neige: boolean;
  lointain: Lointain;
  /** Les ombres de la veille ; null : un moment calme. */
  venue: Venue | null;
}

/** Les sept moments, dans l'ordre (docs/plaine.md). Environ quatre minutes vingt en tout. */
export const MOMENTS: readonly Moment[] = [
  // Le dinosaure se lève ; on apprend à marcher et à lancer sur un bonhomme de neige.
  { nom: 'depart', duree: s(20), ciel: 'nuit-bleu-roi', neige: true, lointain: 'rien', venue: null },
  // Des marcheurs, d'un seul côté à la fois.
  {
    nom: 'veille-1',
    duree: s(50),
    ciel: 'nuit',
    neige: true,
    lointain: 'rien',
    venue: { sortes: ['marcheur'], cotes: 'un', parVague: 3, premiere: s(2), intervalle: s(4), ecart: s(1.6), silenceFinal: s(6), grand: null },
  },
  // La neige cesse. Des ruines au loin.
  { nom: 'calme-1', duree: s(20), ciel: 'lune', neige: false, lointain: 'ruines', venue: null },
  // Marcheurs et corbeaux, des deux côtés, et un premier grand par l'arrière, au milieu.
  {
    nom: 'veille-2',
    duree: s(60),
    ciel: 'nuit-claire',
    neige: false,
    lointain: 'ruines',
    venue: { sortes: ['marcheur', 'corbeau'], cotes: 'deux', parVague: 1, premiere: s(2), intervalle: s(3.4), ecart: s(2), silenceFinal: s(6), grand: s(30) },
  },
  // Une forêt de sapins au loin.
  { nom: 'calme-2', duree: s(20), ciel: 'nuit-pale', neige: false, lointain: 'sapins', venue: null },
  // Tout, et un grand par l'arrière.
  {
    nom: 'veille-3',
    duree: s(60),
    ciel: 'violet-rose',
    neige: false,
    lointain: 'sapins',
    venue: { sortes: ['marcheur', 'corbeau'], cotes: 'deux', parVague: 1, premiere: s(2), intervalle: s(3), ecart: s(1.8), silenceFinal: s(6), grand: s(20) },
  },
  // Les ombres qui restent se défont dans la lumière. Le chalet.
  { nom: 'aube', duree: s(30), ciel: 'rose-orange', neige: false, lointain: 'chalet', venue: null },
];

/** Le rang du moment de l'aube. */
export const AUBE = MOMENTS.findIndex((m) => m.nom === 'aube');

/** La durée de toute l'épreuve, en pas fixes. */
export const DUREE_TOTALE = MOMENTS.reduce((t, m) => t + m.duree, 0);

/** Ce moment est-il une veille ? */
export function estUneVeille(rang: number): boolean {
  return MOMENTS[rang]?.venue != null;
}

/** Le point de passage du moment `rang` : la dernière veille commencée (son rang), ou −1 avant la première. */
export function pointDePassage(rang: number): number {
  for (let r = Math.min(rang, MOMENTS.length - 1); r >= 0; r--) if (estUneVeille(r)) return r;
  return -1;
}

/**
 * L'aube, pas à pas (docs/plaine.md, « Le sourire ») : le dinosaure marche encore un peu dans la lumière,
 * puis il bâille, s'assoit, et se couche en rond autour de la capsule. Un tout petit ronflement.
 */
export const DEROULE_DE_L_AUBE = {
  /** Il bâille : il s'arrête de marcher. */
  baille: s(10),
  /** Il s'assoit. */
  assis: s(13),
  /** Il se couche en rond autour de la capsule. */
  couche: s(16),
  /** Le premier petit ronflement, puis un toutes les `entreDeuxRonflements`. */
  ronfle: s(19),
  entreDeuxRonflements: s(3.5),
} as const;
