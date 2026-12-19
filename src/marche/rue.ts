import { H } from '../config';
import tailles from '../../assets/marche/tailles.json';

/**
 * La rue de la marche, posée morceau par morceau : chaque maison est une image à part (faite avec Canva),
 * posée sur un trottoir et un quai dessinés par le jeu. Plus de raccords entre de grandes images.
 * Six plans défilent chacun à sa vitesse (la parallaxe) : les collines et le château, les toits,
 * les maisons dans la brume, la rue, puis les sapins et les lanternes du premier plan.
 */

export type NomDImage = keyof typeof tailles;
export const NOMS_D_IMAGES = Object.keys(tailles) as NomDImage[];

/** Largeur et hauteur d'une image de la marche, telles que les a écrites `npm run couches`. */
export function taille(nom: NomDImage): readonly [number, number] {
  return tailles[nom] as [number, number];
}

/** Le bas des pieds du porteur, à l'écran. */
export const SOL = 210;
/** Le bas des façades de la rue : juste derrière le trottoir. */
export const PIED_DES_MAISONS = SOL - 2;
/** Le trottoir, le bord du quai, le mur, puis l'eau jusqu'en bas de l'écran. */
export const QUAI = { trottoir: SOL - 5, bord: SOL + 7, mur: SOL + 10, eau: SOL + 22 } as const;
/** Le tablier du pont, en pixels depuis le haut de son image (le haut de la neige du parapet) : le porteur y marche. */
export const TABLIER_DU_PONT = 156;

/** Une image posée dans un plan : x dans le plan, y du bord haut à l'écran. */
export interface Morceau {
  image: NomDImage;
  x: number;
  y: number;
}

export interface Plan {
  /** Vitesse par rapport à la rue : 1 pour la rue, moins pour le lointain, plus pour le premier plan. */
  parallaxe: number;
  morceaux: readonly Morceau[];
}

/** Aligne des images de gauche à droite, chacune après un écart, le bas sur la ligne `pied`. */
function aligner(suite: readonly (readonly [NomDImage, number])[], depart: number, pied: number): Morceau[] {
  const morceaux: Morceau[] = [];
  let x = depart;
  for (const [image, ecart] of suite) {
    x += ecart;
    const [l, h] = taille(image);
    morceaux.push({ image, x, y: pied - h });
    x += l;
  }
  return morceaux;
}

/** La rue, de gauche à droite : le pont au pied de la cascade, puis les maisons et la fonderie. Écart avant chaque maison. */
const SUITE_DE_LA_RUE: readonly (readonly [NomDImage, number])[] = [
  ['maison-ocre', 2],
  ['maison-colombages', 10],
  ['boulangerie-miroir', 6],
  ['maison-bleue', 14],
  ['fonderie', 8],
  ['maison-colombages-miroir', 12],
  ['maison-ocre-miroir', 6],
  ['boulangerie', 10],
];

const [LARGEUR_PONT] = taille('pont');
/** Le pont : son tablier est sur la ligne du trottoir. Il passe devant le quai. */
export const PONT: Morceau = { image: 'pont', x: 0, y: SOL - TABLIER_DU_PONT };
export const MAISONS = aligner(SUITE_DE_LA_RUE, LARGEUR_PONT, PIED_DES_MAISONS);
export const FONDERIE = MAISONS.find((m) => m.image === 'fonderie')!;

/** La longueur de la rue, en pixels. */
export const LONGUEUR_DE_LA_RUE = MAISONS[MAISONS.length - 1].x + taille(MAISONS[MAISONS.length - 1].image)[0];

/** Les maisons du plan du milieu, plus petites et dans la brume : on les voit entre les maisons de la rue et au-dessus des toits bas. */
const UNE_RANGEE: readonly (readonly [NomDImage, number])[] = [
  ['loin-maison-bleue-miroir', 0],
  ['loin-maison-colombages', 3],
  ['loin-boulangerie', 4],
  ['loin-maison-ocre-miroir', 2],
  ['loin-maison-colombages-miroir', 5],
  ['loin-maison-bleue', 3],
  ['loin-maison-ocre', 4],
  ['loin-boulangerie-miroir', 2],
  ['loin-maison-colombages', 6],
  ['loin-maison-bleue-miroir', 3],
];
/** Deux rangées bout à bout : assez pour tout le trajet de la caméra. */
const SUITE_LOINTAINE = [...UNE_RANGEE, ...UNE_RANGEE.map(([nom], i) => [nom, 2 + (i % 3) * 2] as const)];

/** Les plans, du fond vers l'avant. La rue (parallaxe 1) est à part : elle passe derrière le trottoir et le quai. */
export const PLANS = {
  collines: {
    parallaxe: 0.12,
    morceaux: [
      { image: 'collines', x: -10, y: 162 - taille('collines')[1] },
      { image: 'collines', x: -10 + taille('collines')[0] - 8, y: 162 - taille('collines')[1] },
    ],
  },
  // Les toits : l'image, puis la même retournée, pour que la jointure soit symétrique et ne se voie pas.
  toits: {
    parallaxe: 0.3,
    morceaux: [
      { image: 'toits', x: -20, y: 184 - taille('toits')[1] },
      { image: 'toits-miroir', x: -20 + taille('toits')[0], y: 184 - taille('toits')[1] },
    ],
  },
  brume: { parallaxe: 0.55, morceaux: aligner(SUITE_LOINTAINE, -24, PIED_DES_MAISONS) },
  rue: { parallaxe: 1, morceaux: MAISONS },
  // Les grands sapins passent très vite devant tout (trois fois la vitesse de la rue) : ils ne cachent le porteur qu'un instant,
  // et jamais pendant ses arrêts (au départ, devant la fonderie, sur le pont).
  sapins: {
    parallaxe: 3,
    morceaux: [230, 850, 1600, 2120].map((x) => ({ image: 'sapin', x, y: H + 84 - taille('sapin')[1] }) as Morceau),
  },
} as const satisfies Record<string, Plan>;

/** Le bord gauche d'un morceau à l'écran, pour une caméra donnée. */
export function xAEcran(m: Morceau, parallaxe: number, camera: number): number {
  return Math.round(m.x - camera * parallaxe);
}

/** Les poses du porteur : quatre images de marche, debout, la tête levée. Toutes tournées vers la gauche. */
export const POSES_DU_PORTEUR = {
  marche: ['porteur-1', 'porteur-2', 'porteur-3', 'porteur-4'],
  arret: ['porteur-5'],
  regard: ['porteur-6'],
} as const satisfies Record<string, readonly NomDImage[]>;
