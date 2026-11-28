import { type Angles, type Forme, type Piece, type Point, aCle, ellipse } from '../vectoriel/moteur';

/**
 * Peter en pantin vectoriel, pour le plan large du quai : 35 pixels de haut, comme le porteur de la marche,
 * avec les mêmes couleurs (manteau bleu marine, écharpe verte, bonnet bordeaux, pantalon gris, bottes brunes).
 * Tourné vers la droite. L'origine du pantin est la hanche ; les pieds sont 15 pixels plus bas.
 * L'angle 0 de chaque pièce est la pose debout, bras et jambes pendants. Un angle positif tourne dans le sens
 * des aiguilles d'une montre : pour un membre pendant, le pied ou la main part en arrière.
 */

export const COULEURS_PETER = {
  manteau: '#24306c',
  manteauClair: '#3a4a96',
  manteauOmbre: '#18204c',
  brasFond: '#1b2556',
  echarpe: '#1e6a3c',
  echarpeOmbre: '#134a29',
  peau: '#e9b48e',
  cheveux: '#2e1d14',
  bonnet: '#7d1f38',
  bonnetBord: '#5e1529',
  pantalon: '#6a6a7a',
  pantalonFond: '#4e4e5c',
  botte: '#7a4a24',
  semelle: '#3b2410',
  gant: '#5a3a26',
  sapin: '#1d5e32',
  sapinClair: '#2f7d45',
  neige: '#eeeeff',
  tronc: '#6b3e1e',
} as const;

const C = COULEURS_PETER;

/** Hauteur de la hanche au-dessus des pieds. */
export const HANCHE = 15;

const cuisse = (couleur: string): Forme[] => [{ couleur, points: [[-1.8, 0], [1.8, 0], [1.6, 7.9], [-1.5, 7.9]] }];
const mollet = (couleur: string): Forme[] => [
  { couleur, points: [[-1.5, 0], [1.6, 0], [1.4, 5], [-1.4, 5]] },
  { couleur: C.botte, points: [[-1.7, 4.4], [1.8, 4.4], [4.2, 5.4], [4.3, 7.1], [-1.7, 7.1]] },
  { couleur: C.semelle, points: [[-1.7, 6.3], [4.3, 6.3], [4.3, 7.1], [-1.7, 7.1]] },
];
const bras = (couleur: string): Forme[] => [{ couleur, points: [[-1.6, -0.5], [1.6, -0.5], [1.3, 6], [-1.3, 6]] }];
const avantBras = (couleur: string): Forme[] => [
  { couleur, points: [[-1.3, 0], [1.3, 0], [1.1, 4.4], [-1.1, 4.4]] },
  { couleur: C.gant, points: ellipse(0, 5.5, 1.6, 1.7, 8) },
];

/** Le pantin. Les pièces du fond (jambe et bras de gauche, vus de profil) passent sous le manteau. */
export const PETER: Piece = {
  nom: 'corps',
  attache: [0, 0],
  formes: [
    // Le manteau, jusqu'à mi-cuisse ; un liseré clair sur le devant, une ombre dans le dos.
    { couleur: C.manteau, points: [[-4.5, 4.6], [4.1, 4.6], [3.7, -2], [3.4, -11], [1, -12.6], [-2.6, -12.4], [-4.2, -10], [-4.7, -2]] },
    { couleur: C.manteauClair, points: [[2.7, 4.6], [4.1, 4.6], [3.7, -2], [3.4, -11], [2.5, -11]] },
    { couleur: C.manteauOmbre, points: [[-4.5, 4.6], [-3.4, 4.6], [-3.5, -9], [-4.2, -10], [-4.7, -2]] },
    // L'écharpe autour du cou, et son pan qui tombe devant.
    { couleur: C.echarpe, points: [[-2.9, -12.8], [2.8, -13], [2.6, -10.3], [-2.7, -10.1]] },
    { couleur: C.echarpe, points: [[1.2, -10.6], [3, -10.6], [2.8, -5.8], [1.3, -5.8]] },
    { couleur: C.echarpeOmbre, points: [[1.3, -6.6], [2.8, -6.6], [2.8, -5.8], [1.3, -5.8]] },
  ],
  enfants: [
    { nom: 'cuisseFond', attache: [0.6, 0], derriere: true, formes: cuisse(C.pantalonFond), enfants: [{ nom: 'molletFond', attache: [0, 7.9], formes: mollet(C.pantalonFond) }] },
    { nom: 'cuisse', attache: [-0.6, 0], derriere: true, formes: cuisse(C.pantalon), enfants: [{ nom: 'mollet', attache: [0, 7.9], formes: mollet(C.pantalon) }] },
    { nom: 'brasFond', attache: [0.4, -10.4], derriere: true, formes: bras(C.brasFond), enfants: [{ nom: 'avantBrasFond', attache: [0, 5.6], formes: avantBras(C.brasFond) }] },
    {
      nom: 'tete',
      attache: [0.6, -12.6],
      formes: [
        { couleur: C.peau, points: ellipse(1.1, -3.6, 3.1, 3.4, 12) },
        { couleur: C.peau, points: [[3.8, -3.6], [5, -2.4], [3.9, -1.9]] },
        { couleur: C.cheveux, points: [[-2.2, -5.4], [-0.2, -5.2], [0.2, -2.6], [-1.4, -0.6], [-2.4, -1.6]] },
        { couleur: C.cheveux, points: [[2.6, -3.8], [3.3, -3.8], [3.3, -3], [2.6, -3]] },
        { couleur: C.bonnet, points: ellipse(0.9, -4.8, 3.7, 3.3, 10, 180, 360) },
        { couleur: C.bonnetBord, points: [[-2.9, -5.5], [4.6, -5.5], [4.6, -4.1], [-2.9, -4.1]] },
      ],
    },
    { nom: 'bras', attache: [0, -10.4], formes: bras(C.manteau), enfants: [{ nom: 'avantBras', attache: [0, 5.6], formes: avantBras(C.manteau) }] },
  ],
};

/** Où tombe la main (le bout de l'avant-bras) dans le repère de l'avant-bras. */
export const MAIN: Point = [0, 5.5];

/**
 * Le sapin de Peter : l'origine est l'endroit où la main le tient, au bas du tronc ; il pointe vers le haut (angle 0).
 * Une vingtaine de pixels de haut, des étages de branches, de la neige sur leurs bords.
 */
export const SAPIN: Forme[] = [
  { couleur: C.tronc, points: [[-0.8, 3], [0.8, 3], [0.8, -4], [-0.8, -4]] },
  { couleur: C.sapin, points: [[0, -21], [3.5, -14], [1.8, -14], [5.5, -8], [3, -8], [7, -2], [-7, -2], [-3, -8], [-5.5, -8], [-1.8, -14], [-3.5, -14]] },
  { couleur: C.sapinClair, points: [[0, -21], [3.5, -14], [1.8, -14], [5.5, -8], [3, -8], [7, -2], [2, -2], [0.5, -8]] },
  { couleur: C.neige, points: [[-7, -2], [-3.8, -2.8], [-4, -2]] },
  { couleur: C.neige, points: [[3, -2], [7, -2], [5.5, -2.8]] },
  { couleur: C.neige, points: [[-5.5, -8], [-2.6, -8.6], [-3, -8]] },
  { couleur: C.neige, points: [[2.6, -8], [5.5, -8], [4.2, -8.8]] },
  { couleur: C.neige, points: [[-3.5, -14], [-1, -14.6], [-1.8, -14]] },
  { couleur: C.neige, points: [[0, -21], [1, -19], [-1, -19]] },
];

/** Le quai, en pixels de la rue (voir src/marche/rue.ts) : les marches qui descendent à l'eau, la trouée du garde-corps. */
export const MARCHES = [
  { x: 307, y: 216 },
  { x: 314, y: 222 },
  { x: 321, y: 228 },
] as const;
export const TROUEE = [302, 334] as const;
/** Où il plante le sapin, dans la neige du trottoir, derrière lui. */
export const SAPIN_PLANTE = { x: 279, y: 208, angle: -4 } as const;

/** Le déroulé du plan large, en secondes depuis son début. */
export const TEMPS_QUAI = {
  /** Il quitte le pont, longe le quai vers la droite. */
  finDeLaMarche: 6.5,
  /** Il voit quelque chose dans l'eau : il baisse la tête. */
  regard: 6.7,
  /** Il descend le sapin de son épaule et le plante dans la neige. */
  sapinBas: 7.6,
  sapinPlante: 9.6,
  lache: 10,
  /** Il va jusqu'aux marches et les descend. */
  marches: 10.5,
  finDesMarches: 12.6,
  /** Il s'accroupit au bord de l'eau et tend la main. */
  accroupi: 13.4,
  fin: 14.6,
} as const;

/** Où il marche : du milieu du pont jusqu'au bord du quai, en pixels de la rue (bas des pieds). */
const DEPART = 120;
const ARRET = 288;

export interface EtatDePeter {
  /** Hanche, en pixels de la rue (x) et de l'écran (y). */
  x: number;
  y: number;
  angles: Angles;
  /**
   * Le sapin : son angle à l'écran (0 : debout), et où il en est entre la main (0) et sa place dans la neige (1).
   * Son origine est le bas du tronc, là où la main le tient.
   */
  sapin: { angle: number; versLeSol: number };
}

/** La marche : les jambes se balancent, le bras libre aussi ; le corps monte et descend d'un pixel. */
function marcher(phase: number, ampleur: number): Record<string, number> & { rebond: number } {
  const s = Math.sin(phase);
  return {
    cuisse: -26 * s * ampleur,
    cuisseFond: 26 * s * ampleur,
    mollet: Math.max(0, 40 * Math.sin(phase - 1.3)) * ampleur,
    molletFond: Math.max(0, -40 * Math.sin(phase - 1.3)) * ampleur,
    brasFond: -18 * s * ampleur,
    avantBrasFond: -14 * ampleur,
    rebond: Math.abs(Math.cos(phase)) * ampleur,
  };
}

/** Peter au temps τ du plan large. */
export function peterAuQuai(tau: number): EtatDePeter {
  const T = TEMPS_QUAI;
  const PAS_DOUBLE = 0.64;
  const phase = (tau * 2 * Math.PI) / PAS_DOUBLE;

  // Les mains : bras porteur plié, la main près de l'épaule, tant qu'il porte le sapin.
  const brasPorteur = aCle([[0, -40], [T.sapinBas, -40], [T.sapinBas + 0.8, -10], [T.sapinPlante, 25], [T.lache, 25], [T.lache + 0.5, 0], [T.finDesMarches, 0], [T.accroupi, -18]], tau);
  const avantBrasPorteur = aCle([[0, -115], [T.sapinBas, -115], [T.sapinBas + 0.8, -60], [T.sapinPlante, -20], [T.lache, -20], [T.lache + 0.5, -8], [T.finDesMarches, -8], [T.accroupi, -12]], tau);
  const tete = aCle([[0, 0], [T.regard - 0.2, 0], [T.regard + 0.4, 16], [T.sapinBas, 16], [T.sapinBas + 0.6, -6], [T.sapinPlante, -10], [T.lache + 0.3, 14], [T.accroupi, 22]], tau);

  let x: number;
  let pied: number;
  let pas = { cuisse: 0, cuisseFond: 0, mollet: 0, molletFond: 0, brasFond: 0, avantBrasFond: -8, rebond: 0 } as ReturnType<typeof marcher>;
  if (tau < T.finDeLaMarche) {
    x = DEPART + (ARRET - DEPART) * (tau / T.finDeLaMarche);
    pied = 210;
    pas = marcher(phase, Math.min(1, (T.finDeLaMarche - tau) / 0.3, tau / 0.3 + 0.4));
  } else if (tau < T.marches) {
    x = ARRET;
    pied = 210;
  } else if (tau < T.finDesMarches) {
    // Jusqu'aux marches, puis une marche à la fois : un pas vers la droite et vers le bas.
    const etapes: [number, number][] = [[ARRET, 210], [MARCHES[0].x + 3, MARCHES[0].y], [MARCHES[1].x + 3, MARCHES[1].y], [MARCHES[2].x + 3, MARCHES[2].y]];
    const u = ((tau - T.marches) / (T.finDesMarches - T.marches)) * (etapes.length - 1);
    const i = Math.min(etapes.length - 2, Math.floor(u));
    const f = u - i;
    x = etapes[i][0] + (etapes[i + 1][0] - etapes[i][0]) * f;
    // Le pied se lève un peu au milieu de chaque pas.
    pied = etapes[i][1] + (etapes[i + 1][1] - etapes[i][1]) * f * f - Math.sin(f * Math.PI) * 1.5;
    pas = marcher(u * Math.PI, 0.8);
  } else {
    x = MARCHES[2].x + 3;
    pied = MARCHES[2].y;
  }

  // Accroupi au bord de l'eau : la hanche descend, les cuisses montent devant, le buste se penche.
  const a = Math.min(1, Math.max(0, (tau - T.finDesMarches) / (T.accroupi - T.finDesMarches)));
  const accroupi = a * a * (3 - 2 * a);
  const angles: Record<string, number> = {
    corps: 34 * accroupi,
    cuisse: pas.cuisse * (1 - accroupi) - 95 * accroupi,
    cuisseFond: pas.cuisseFond * (1 - accroupi) - 80 * accroupi,
    mollet: pas.mollet * (1 - accroupi) + 125 * accroupi,
    molletFond: pas.molletFond * (1 - accroupi) + 115 * accroupi,
    brasFond: pas.brasFond * (1 - accroupi) - 20 * accroupi,
    avantBrasFond: pas.avantBrasFond,
    tete: tete - 34 * accroupi,
    bras: brasPorteur,
    avantBras: avantBrasPorteur,
  };
  const y = pied - HANCHE + pas.rebond + 7 * accroupi;

  // Le sapin : sur l'épaule (couché, la pointe en arrière), puis descendu derrière lui et planté dans la neige.
  const sapin = {
    angle: aCle([[0, -66], [T.sapinBas, -66], [T.sapinPlante, SAPIN_PLANTE.angle]], tau),
    versLeSol: aCle([[T.sapinBas + 0.5, 0], [T.sapinPlante, 1]], tau),
  };
  return { x, y, angles, sapin };
}
