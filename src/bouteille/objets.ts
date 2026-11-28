import { type Forme, type Piece, type Point, ellipse } from '../vectoriel/moteur';
import { COULEURS_PETER } from './peter';

/**
 * La bouteille et la main gantée de Peter, en aplats, pour les gros plans.
 * La bouteille est couchée, le goulot vers la droite, son origine au milieu du ventre.
 * Dedans, la lettre roulée, nouée d'un brin de laine rouge.
 */

export const COULEURS_BOUTEILLE = {
  verreSombre: '#0f3a2c',
  verre: '#1d5a44',
  reflet: '#8fdcc0',
  papier: '#b9c79a',
  papierOmbre: '#a3b585',
  papierBout: '#d8e0b8',
  ecriture: '#7f9878',
  laine: '#b03a3a',
  bouchon: '#a8783e',
  bouchonOmbre: '#7a522a',
} as const;
const B = COULEURS_BOUTEILLE;

/** Le contour de la bouteille : sert aussi à savoir quelle part est sous l'eau. */
export const CONTOUR_BOUTEILLE: readonly Point[] = [
  [-30, -9], [10, -9], [16, -7], [20, -4], [30, -4], [30, 4], [20, 4], [16, 7], [10, 9], [-30, 9], [-32, 7], [-32, -7],
];

/** Le bout du goulot, là où la main la saisit. */
export const GOULOT: Point = [26, 0];

export const BOUTEILLE: Forme[] = [
  { couleur: B.verreSombre, points: CONTOUR_BOUTEILLE },
  { couleur: B.verre, points: [[-30.5, -7.5], [10, -7.5], [15.5, -5.8], [19.5, -2.8], [29, -2.8], [29, 2.8], [19.5, 2.8], [15.5, 5.8], [10, 7.5], [-30.5, 7.5]] },
  // La lettre roulée, vue à travers le verre vert, et son brin de laine.
  { couleur: B.papier, points: [[-26, -5], [6, -5], [6, 5], [-26, 5]], trame: { couleur: B.papierOmbre, part: 0.3 } },
  { couleur: B.ecriture, points: [[-23, -2.2], [3, -2.2], [3, -1.3], [-23, -1.3]] },
  { couleur: B.ecriture, points: [[-23, 1.3], [-2, 1.3], [-2, 2.2], [-23, 2.2]] },
  { couleur: B.papierBout, points: ellipse(6, 0, 1.6, 5, 10) },
  { couleur: B.laine, points: [[-11, -5.2], [-8.5, -5.2], [-8.5, 5.2], [-11, 5.2]] },
  // Les reflets sur le verre.
  { couleur: B.reflet, points: [[-28, -7.2], [8, -7.2], [8, -6], [-28, -6]] },
  { couleur: B.reflet, points: [[20, -2.6], [27, -2.6], [27, -1.7], [20, -1.7]] },
  // La bague du goulot et le bouchon de liège.
  { couleur: B.verreSombre, points: [[29, -5], [32, -5], [32, 5], [29, 5]] },
  { couleur: B.bouchon, points: [[32, -3.4], [38, -3.4], [38.6, -2], [38.6, 2], [38, 3.4], [32, 3.4]], trame: { couleur: B.bouchonOmbre, part: 0.25 } },
];

/** La même bouteille, toute petite, pour le plan large : quelques pixels verts et un éclat. */
export const PETITE_BOUTEILLE: Forme[] = [
  { couleur: '#2a7a5a', points: [[-3, -1.2], [2, -1.2], [3, -0.6], [4.6, -0.6], [4.6, 0.6], [3, 0.6], [2, 1.2], [-3, 1.2]] },
];

const P = COULEURS_PETER;
const CUIR = '#5a3a26';
const CUIR_CLAIR = '#7a5238';
const CUIR_SOMBRE = '#3e2719';

const doigt = (nom: string, x: number, long: number): Piece => ({
  nom,
  attache: [x, 12.5],
  formes: [
    { couleur: CUIR, points: [[-1.7, 0], [1.7, 0], [1.5, long - 1.5], [0, long], [-1.5, long - 1.5]] },
    { couleur: CUIR_SOMBRE, points: [[-1.7, 0], [-0.8, 0], [-0.7, long - 1.2], [-1.5, long - 1.5]] },
  ],
});

/**
 * La main de Peter, en gros plan : la manche du manteau descend du haut de l'écran, le gant de cuir brun s'ouvre et se ferme.
 * L'origine est le poignet ; la main pointe vers le bas. Les doigts se ferment en tournant (angle positif) vers le pouce.
 */
export const MAIN_GANTEE: Piece = {
  nom: 'paume',
  attache: [0, 0],
  formes: [
    { couleur: P.manteau, points: [[-10, -120], [10, -120], [8.5, -5], [-8.5, -5]] },
    { couleur: P.manteauClair, points: [[5.5, -120], [10, -120], [8.5, -5], [5.8, -5]] },
    { couleur: P.brasFond, points: [[-9, -9], [9, -9], [8.5, -1], [-8.5, -1]] },
    { couleur: CUIR, points: [[-7, -2], [7, -2], [8, 8], [6, 14], [-6, 14], [-8, 8]] },
    { couleur: CUIR_CLAIR, points: [[2.5, -1], [6.5, -1], [7.4, 7.6], [3.4, 9.5]] },
  ],
  enfants: [
    doigt('doigt1', -4.6, 9),
    doigt('doigt2', -1.5, 10.5),
    doigt('doigt3', 1.6, 10),
    doigt('doigt4', 4.6, 8),
    {
      nom: 'pouce',
      attache: [-6.5, 5],
      formes: [
        { couleur: CUIR_CLAIR, points: [[-1.8, 0], [1.6, 0], [0.4, 8], [-1.4, 9], [-2.8, 7.5]] },
      ],
    },
  ],
};

/** Les angles des doigts, de la main ouverte (0) au poing serré autour du goulot (1). */
export function doigtsDeLaMain(ferme: number): Record<string, number> {
  return {
    doigt1: 8 + 62 * ferme,
    doigt2: 3 + 70 * ferme,
    doigt3: -3 + 74 * ferme,
    doigt4: -9 + 78 * ferme,
    pouce: 20 - 75 * ferme,
  };
}

/** Le bout des doigts serrés, dans le repère du poignet : c'est là que passe le goulot. */
export const PRISE: Point = [0, 17];
