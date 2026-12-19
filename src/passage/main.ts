/**
 * La main de l'enfant qui dessine sur la disquette, en polygones, sans Phaser. Une main droite d'enfant de huit ans,
 * vue de face, le bras venu de la gauche, un crayon de couleur entre les doigts.
 *
 * Les proportions sont celles d'un vrai enfant, à la taille de la disquette posée (5 pixels par centimètre) :
 * la main fait 13 cm du poignet au bout des doigts, la paume 6 cm de large, l'avant-bras 18 cm et 5,5 cm de large.
 * Cinq doigts : l'index posé sur le crayon, le pouce qui le pince, le majeur dessous, l'annulaire et l'auriculaire
 * repliés contre la paume. Tout est dans le repère de la pointe du crayon (0, 0), en pixels de l'écran.
 */
import type { Point } from '../vectoriel/moteur';

/** Les teintes de la main ; « stylo » prend la couleur du trait en cours. */
export type TeinteDeLaMain = 'peau' | 'peauOmbre' | 'peauLumiere' | 'ongle' | 'stylo' | 'styloOmbre' | 'bois' | 'mine';

export interface MorceauDeMain {
  teinte: TeinteDeLaMain;
  points: readonly Point[];
  /** Un contour sombre d'un pixel autour du morceau : il sépare les doigts. */
  contour: boolean;
}

/** Une gélule : un segment arrondi aux deux bouts, comme une phalange. */
export function gelule(a: Point, b: Point, r: number, n = 6): Point[] {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const pts: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const t = ang - Math.PI / 2 + (Math.PI * i) / n;
    pts.push([b[0] + Math.cos(t) * r, b[1] + Math.sin(t) * r]);
  }
  for (let i = 0; i <= n; i++) {
    const t = ang + Math.PI / 2 + (Math.PI * i) / n;
    pts.push([a[0] + Math.cos(t) * r, a[1] + Math.sin(t) * r]);
  }
  return pts;
}

/** Un ovale. */
function ovale(cx: number, cy: number, rx: number, ry: number, n = 10): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry] as Point;
  });
}

/** Le crayon : de la pointe vers l'arrière, en haut à gauche. */
const AXE: Point = [-0.5, -0.866];
const LE_LONG = (s: number, decale = 0): Point => [AXE[0] * s - AXE[1] * decale, AXE[1] * s + AXE[0] * decale];
/** Un quadrilatère le long du crayon, de s1 à s2, de demi-largeur l. */
const bande = (s1: number, s2: number, l1: number, l2 = l1): Point[] => [LE_LONG(s1, -l1), LE_LONG(s2, -l2), LE_LONG(s2, l2), LE_LONG(s1, l1)];

/** Les morceaux de la main, du fond vers l'avant. */
export const MAIN: readonly MorceauDeMain[] = [
  // L'auriculaire, l'annulaire et le majeur, repliés sous la paume : trois phalanges posées côte à côte.
  { teinte: 'peauOmbre', contour: true, points: gelule([-23, -7], [-19, -1.6], 2.2) },
  { teinte: 'peau', contour: true, points: gelule([-18, -8], [-13.4, -1.8], 2.5) },
  { teinte: 'peau', contour: true, points: gelule([-13, -9], [-7.6, -2.6], 2.5) },
  // Le dos de la main, du poignet aux jointures.
  {
    teinte: 'peau',
    contour: true,
    points: [
      [-40, -25],
      [-31, -29],
      [-19, -28],
      [-12, -24],
      [-9.5, -18],
      [-12, -12],
      [-18, -9],
      [-25, -6],
      [-32, -4.5],
      [-40, -9],
    ],
  },
  // L'ombre sous la main, et la lumière sur les jointures.
  { teinte: 'peauOmbre', contour: false, points: [[-39, -12], [-30, -9.5], [-22, -8.5], [-26, -6.2], [-32, -5.1], [-39, -8.5]] },
  { teinte: 'peauLumiere', contour: false, points: [[-33, -26.5], [-22, -27], [-15, -23.5], [-22, -24.5], [-30, -24]] },
  { teinte: 'peauLumiere', contour: false, points: ovale(-20, -24.5, 2, 1.3, 8) },
  // Le crayon de couleur, posé dans le creux entre le pouce et l'index, qui dépasse au-dessus de la main.
  { teinte: 'stylo', contour: true, points: bande(5, 42, 1.6) },
  { teinte: 'styloOmbre', contour: false, points: bande(5, 42, 0.6, 0.6).map(([x, y]) => [x - 0.9, y + 0.5] as Point) },
  { teinte: 'bois', contour: true, points: [LE_LONG(1.6, -0.5), LE_LONG(5, -1.6), LE_LONG(5, 1.6), LE_LONG(1.6, 0.5)] },
  { teinte: 'mine', contour: false, points: [[0, 0], LE_LONG(2, -0.7), LE_LONG(2, 0.7)] },
  // L'index, posé sur le dessus du crayon, en deux phalanges, l'ongle au bout.
  { teinte: 'peau', contour: true, points: gelule(LE_LONG(27, 2.6), LE_LONG(17.5, 2.9), 2.7) },
  { teinte: 'peau', contour: true, points: gelule(LE_LONG(17.5, 2.9), LE_LONG(9.5, 2.3), 2.4) },
  { teinte: 'peauLumiere', contour: false, points: gelule(LE_LONG(25, 4.4), LE_LONG(18, 4.6), 0.8) },
  { teinte: 'ongle', contour: false, points: ovale(...LE_LONG(10, 3.6), 1.1, 1.4, 8) },
  // Le pouce, de l'autre côté, qui pince le crayon.
  { teinte: 'peau', contour: true, points: gelule([-19, -11], [-13.5, -10.2], 3) },
  { teinte: 'peau', contour: true, points: gelule([-13.5, -10.2], LE_LONG(11.5, -2.4), 2.6) },
  { teinte: 'peauLumiere', contour: false, points: gelule([-17.5, -12.6], [-11, -11.7], 0.9) },
  { teinte: 'ongle', contour: false, points: ovale(...LE_LONG(12, -3.4), 1.2, 1, 8) },
];

/**
 * La manche du pull, en laine rouge : du poignet au coude, puis vers l'épaule, hors de l'écran.
 * L'avant-bras fait 18 cm (92 pixels) ; il est plus large que le poignet, comme un vrai bras dans un pull.
 */
export const MANCHE = {
  poignet: [-36, -16.5] as Point,
  coude: [-122, 14] as Point,
  epaule: [-260, 152] as Point,
  avantBras: 27,
  bras: 31,
  /** Le bord tricoté du poignet, blanc, et sa longueur le long du bras. */
  bord: 8,
};
