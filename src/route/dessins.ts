/**
 * Les remplacements dessinés par code : chaque image de la route a le sien, pour que le niveau se joue
 * avant d'avoir une seule image de Gemini (PLAN_ROUTE.md, règle 6). Tous sont dessinés de jour, sur la palette de la route.
 *
 * Un dessin est une petite image d'indices de palette (255 : transparent), à une taille de référence ;
 * le rendu la réduit au plus proche pixel selon la distance, comme les lutins de la ville.
 */

import { generateur } from '../core/hasard';
import type { Normales } from '../gfx/lumiere';
import type { Decor, TypeDeBord } from './trace';

/** La palette de la route, dessinée de jour. L'indice 0 est le ciel (une teinte par ligne, par le copper). */
export const PALETTE = [
  '#000000', // 0 le ciel (remplacé ligne par ligne)
  '#eeeeff', // 1 neige
  '#d2dcf4', // 2 neige à l'ombre
  '#b4c2e6', // 3 neige bleue, le creux
  '#e2e8fa', // 4 neige au loin
  '#5e6274', // 5 la route
  '#686c7e', // 6 la route, l'autre bande
  '#f2f2ea', // 7 les lignes peintes
  '#9aa3b8', // 8 la route enneigée
  '#0d3626', // 9 sapin, l'ombre
  '#1b5636', // 10 sapin
  '#2e7a48', // 11 sapin, la lumière
  '#4a3020', // 12 bois sombre
  '#7a5232', // 13 bois
  '#a87a4c', // 14 bois clair
  '#545868', // 15 pierre sombre
  '#7e8294', // 16 pierre
  '#a6aabb', // 17 pierre claire
  '#ece8de', // 18 écorce de bouleau
  '#26262c', // 19 noir doux
  '#5c6472', // 20 métal sombre
  '#9ca4b2', // 21 métal
  '#d6dce6', // 22 métal clair, verre
  '#d42020', // 23 rouge
  '#f5c451', // 24 or
  '#1e73be', // 25 bleu
  '#e6d6b4', // 26 crépi
  '#bea884', // 27 crépi à l'ombre
  '#8a2c22', // 28 tuile
  '#2a3254', // 29 vitre (éteinte)
  '#ffd27a', // 30 fenêtre allumée
  '#ff5a3a', // 31 feu arrière
  '#8a1414', // 32 feu arrière éteint
  '#f4f0dc', // 33 phare
  '#3a3e4e', // 34 vitre de voiture
  '#6a7088', // 35 vitre de voiture, le reflet
  '#2a5cc8', // 36 voiture 2026 : bleu (comme l'image)
  '#ff7a1a', // 37 voiture 2016 : orange
  '#1f8a3a', // 38 voiture 2006 : vert
  '#f5c451', // 39 voiture 1996 : or (comme l'image)
  '#d02030', // 40 voiture 1986 : rouge
  '#1c3e8a', // 41 voiture 2026, l'ombre
  '#b8501a', // 42 voiture 2016, l'ombre
  '#14602a', // 43 voiture 2006, l'ombre
  '#b08a28', // 44 voiture 1996, l'ombre
  '#8a1420', // 45 voiture 1986, l'ombre
  '#46424e', // 46 paroi du tunnel
  '#2c2a32', // 47 paroi du tunnel, l'ombre
  '#18161c', // 48 voûte du tunnel
  '#ffb040', // 49 lampe du tunnel
  '#8ea2cc', // 50 montagne au loin
  '#7086b4', // 51 montagne, l'ombre
  '#5a7a98', // 52 forêt au loin
  '#46647e', // 53 forêt au loin, l'ombre
  '#0f1a2e', // 54 bande de la voix
  '#2c3a5c', // 55 bord de la bande
  '#1a3a5a', // 56 eau de la rivière
  '#33ccff', // 57 glace qui brille
  '#9fc0d8', // 58 plaque de verglas
  '#c8c8be', // 59 phare éteint (les autres voitures)
  '#ffd84a', // 60 phare jaune (avant 1993)
  '#ff9a1a', // 61 gyrophare allumé
  '#7a4a14', // 62 gyrophare éteint
  '#e8901a', // 63 chasse-neige
  '#a8601a', // 64 chasse-neige, l'ombre
  '#4a1010', // 65 feu du passage à niveau, éteint (le premier)
  '#4a1010', // 66 feu du passage à niveau, éteint (le second : ils clignotent l'un après l'autre)
  '#1c1c26', // 67 la voiture noire
  '#0a0a12', // 68 la voiture noire, l'ombre
  '#262c48', // 69 vitre sombre (la grande maison : elle ne s'allume pas la nuit)
  '#262c48', // 70 la fenêtre du haut de la grande maison (elle s'allume à la fin)
] as const;

/** Les indices nommés. */
export const C = {
  ciel: 0,
  neige: 1,
  neigeOmbre: 2,
  neigeCreux: 3,
  neigeLoin: 4,
  route: 5,
  route2: 6,
  ligne: 7,
  routeBlanche: 8,
  sapinOmbre: 9,
  sapin: 10,
  sapinClair: 11,
  boisSombre: 12,
  bois: 13,
  boisClair: 14,
  pierreSombre: 15,
  pierre: 16,
  pierreClaire: 17,
  bouleau: 18,
  noir: 19,
  metalSombre: 20,
  metal: 21,
  metalClair: 22,
  rouge: 23,
  or: 24,
  bleu: 25,
  crepi: 26,
  crepiOmbre: 27,
  tuile: 28,
  vitre: 29,
  fenetre: 30,
  feu: 31,
  feuEteint: 32,
  phare: 33,
  vitreAuto: 34,
  refletAuto: 35,
  carrosserie: 36,
  carrosserieOmbre: 41,
  paroi: 46,
  paroiOmbre: 47,
  voute: 48,
  lampe: 49,
  montagne: 50,
  montagneOmbre: 51,
  foretLoin: 52,
  foretLoinOmbre: 53,
  bande: 54,
  bordDeBande: 55,
  eau: 56,
  glace: 57,
  verglas: 58,
  phareEteint: 59,
  phareJaune: 60,
  gyro: 61,
  gyroEteint: 62,
  chasseNeige: 63,
  chasseNeigeOmbre: 64,
  signalA: 65,
  signalB: 66,
  noire: 67,
  noireOmbre: 68,
  vitreSombre: 69,
  fenetreDuHaut: 70,
} as const;

/** Transparent. */
export const VIDE = 255;

/** Un dessin : ses indices de palette, sa taille de référence, sa hauteur dans le monde en mètres. */
export interface Dessin {
  largeur: number;
  hauteur: number;
  px: Uint8Array;
  /** Sa hauteur dans le monde, en mètres. */
  metres: number;
  /** Pour la lumière : rond (un sapin, une voiture : il regarde de côté à ses bords) ou plat (un panneau, une façade). */
  forme: 'rond' | 'plat';
  /** Le relief d'une image (src/route/images.ts), pixel par pixel : il se pose sur la forme. Les dessins faits par code n'en ont pas. */
  normales?: Normales;
  /** Position normalisée (0..1 en largeur et hauteur) des deux feux arrière [gauche, droite] sur le sprite. */
  feux?: readonly [readonly [number, number], readonly [number, number]];
}

class Toile {
  readonly px: Uint8Array;
  constructor(
    readonly largeur: number,
    readonly hauteur: number,
  ) {
    this.px = new Uint8Array(largeur * hauteur).fill(VIDE);
  }
  point(x: number, y: number, c: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.largeur && y < this.hauteur) this.px[y * this.largeur + x] = c;
  }
  rect(x: number, y: number, l: number, h: number, c: number): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + l; i++) this.point(i, j, c);
  }
  /** Un triangle pointe en haut : son sommet (x, y), sa base de largeur l à la ligne y + h ; ombre à gauche, lumière à droite. */
  triangle(x: number, y: number, l: number, h: number, ombre: number, plein: number, lumiere: number): void {
    for (let j = 0; j <= h; j++) {
      const demi = (l / 2) * (j / h);
      for (let i = Math.floor(x - demi); i <= Math.ceil(x + demi); i++) {
        const u = (i - (x - demi)) / Math.max(1, 2 * demi);
        this.point(i, y + j, u < 0.3 ? ombre : u > 0.75 ? lumiere : plein);
      }
    }
  }
  /** Une ellipse pleine. */
  ovale(cx: number, cy: number, rx: number, ry: number, c: number): void {
    for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++)
      for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) if (((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1) this.point(i, j, c);
  }
  dessin(metres: number, forme: 'rond' | 'plat' = 'rond'): Dessin {
    return { largeur: this.largeur, hauteur: this.hauteur, px: this.px, metres, forme };
  }
}

function sapin(l: number, h: number, metres: number): Dessin {
  const t = new Toile(l, h);
  const tronc = Math.max(2, Math.round(l / 10));
  t.rect(l / 2 - tronc / 2, h - h / 7, tronc, h / 7, C.boisSombre);
  const etages = 4;
  for (let k = 0; k < etages; k++) {
    const haut = (k * (h * 0.78)) / etages;
    const hk = h * 0.34;
    const lk = l * (0.42 + (0.58 * (k + 1)) / etages);
    t.triangle(l / 2, haut, lk, hk, C.sapinOmbre, C.sapin, C.sapinClair);
    // La neige sur le bord de l'étage, plus épaisse à droite (le côté du soleil).
    for (let i = -lk / 2; i <= lk / 2; i++) if ((i + k) % 3 !== 0) t.point(l / 2 + i, haut + hk - (i > 0 ? 1 : 0), i > -lk / 4 ? C.neige : C.neigeOmbre);
  }
  t.point(l / 2, 0, C.neige);
  return t.dessin(metres);
}

function bouleau(): Dessin {
  const t = new Toile(14, 48);
  t.rect(6, 6, 3, 42, C.bouleau);
  for (let y = 8; y < 48; y += 5) t.rect(6 + (y % 2), y, 2, 1, C.noir);
  // Les branches nues.
  for (let k = 0; k < 6; k++) {
    const y0 = 6 + k * 5;
    const s = k % 2 ? 1 : -1;
    for (let i = 0; i < 5; i++) t.point(7 + s * i, y0 - i * 0.7, C.boisSombre);
  }
  t.rect(4, 20, 6, 1, C.neige);
  return t.dessin(9);
}

function rocher(): Dessin {
  const t = new Toile(24, 14);
  t.ovale(12, 9, 11, 6, C.pierre);
  t.ovale(9, 10, 6, 4, C.pierreSombre);
  t.ovale(15, 8, 5, 3, C.pierreClaire);
  t.ovale(12, 4, 9, 3, C.neige);
  return t.dessin(2.2);
}

function piquet(): Dessin {
  const t = new Toile(2, 16);
  for (let y = 0; y < 16; y++) t.rect(0, y, 2, 1, Math.floor(y / 3) % 2 ? C.ligne : C.rouge);
  return t.dessin(1.4);
}

function panneauVirage(vers: 'gauche' | 'droite'): Dessin {
  const t = new Toile(14, 18);
  t.rect(6, 9, 2, 9, C.metal);
  t.rect(0, 0, 14, 9, C.ligne);
  t.rect(0, 0, 14, 1, C.rouge);
  t.rect(0, 8, 14, 1, C.rouge);
  for (let k = 0; k < 2; k++)
    for (let j = 0; j < 5; j++) {
      const x0 = 3 + k * 5 + (vers === 'droite' ? (j < 3 ? j : 4 - j) : j < 3 ? 2 - j : j - 2);
      t.rect(x0, 2 + j, 2, 1, C.rouge);
    }
  return t.dessin(1.8, 'plat');
}

function chalet(): Dessin {
  const t = new Toile(48, 36);
  t.rect(4, 16, 40, 20, C.bois);
  for (let y = 18; y < 36; y += 3) t.rect(4, y, 40, 1, C.boisSombre);
  t.rect(10, 22, 7, 6, C.vitre);
  t.rect(31, 22, 7, 6, C.vitre);
  t.rect(21, 24, 6, 12, C.boisSombre);
  for (let j = 0; j < 16; j++) t.rect(24 - j * 1.6, j, j * 3.2, 1, j < 4 ? C.neige : C.tuile);
  t.rect(0, 15, 48, 2, C.neige);
  return t.dessin(7, 'plat');
}

function maison(): Dessin {
  const t = new Toile(48, 42);
  t.rect(4, 16, 40, 26, C.crepi);
  t.rect(4, 16, 6, 26, C.crepiOmbre);
  for (const x of [12, 30]) for (const y of [20, 30]) t.rect(x, y, 7, 7, C.vitre);
  for (let j = 0; j < 16; j++) t.rect(24 - j * 1.6, j, j * 3.2, 1, j < 6 ? C.neige : C.tuile);
  t.rect(34, 2, 4, 8, C.pierreSombre);
  return t.dessin(9, 'plat');
}

function poteau(): Dessin {
  const t = new Toile(10, 48);
  t.rect(4, 2, 2, 46, C.boisSombre);
  t.rect(0, 4, 10, 2, C.bois);
  t.point(0, 3, C.metalClair);
  t.point(9, 3, C.metalClair);
  t.rect(0, 4, 10, 1, C.neige);
  return t.dessin(8);
}

function lampadaire(): Dessin {
  const t = new Toile(12, 36);
  t.rect(2, 4, 2, 32, C.metalSombre);
  t.rect(2, 3, 8, 2, C.metalSombre);
  t.rect(7, 5, 4, 2, C.fenetre);
  t.rect(2, 2, 8, 1, C.neige);
  return t.dessin(6);
}

function abri(): Dessin {
  const t = new Toile(32, 18);
  t.rect(0, 0, 32, 3, C.metalSombre);
  t.rect(0, 0, 32, 1, C.neige);
  t.rect(1, 3, 2, 15, C.metal);
  t.rect(29, 3, 2, 15, C.metal);
  t.rect(3, 4, 26, 12, C.metalClair);
  t.rect(6, 12, 20, 2, C.bois);
  return t.dessin(3, 'plat');
}

function panneau(): Dessin {
  const t = new Toile(10, 18);
  t.rect(4, 8, 2, 10, C.metal);
  t.ovale(5, 4, 4.5, 4.5, C.bleu);
  t.rect(1, 0, 8, 1, C.neige);
  return t.dessin(2.4, 'plat');
}

function borne(): Dessin {
  const t = new Toile(6, 8);
  t.rect(0, 2, 6, 6, C.ligne);
  t.rect(0, 0, 6, 3, C.rouge);
  t.rect(0, 0, 6, 1, C.neige);
  return t.dessin(0.9);
}

function portique(): Dessin {
  const t = new Toile(6, 40);
  t.rect(1, 0, 4, 40, C.bois);
  t.rect(1, 0, 1, 40, C.boisSombre);
  t.rect(0, 0, 6, 2, C.neige);
  return t.dessin(6);
}

function tronc(): Dessin {
  const t = new Toile(48, 10);
  t.rect(0, 3, 48, 7, C.bois);
  t.rect(0, 7, 48, 3, C.boisSombre);
  t.ovale(2, 6, 2, 3.5, C.boisClair);
  for (const x of [10, 22, 36]) {
    t.rect(x, 0, 1, 4, C.boisSombre);
    t.point(x - 1, 0, C.sapin);
    t.point(x + 1, 1, C.sapin);
  }
  t.rect(4, 2, 40, 2, C.neige);
  return t.dessin(1, 'plat');
}

function congere(): Dessin {
  const t = new Toile(32, 10);
  t.ovale(16, 10, 16, 9, C.neigeOmbre);
  t.ovale(18, 9, 12, 7, C.neige);
  t.ovale(9, 10, 6, 3, C.neigeCreux);
  return t.dessin(1.2);
}

/** La voiture de Peter, de dos : tout droit, ou penchée dans un virage. Une couleur par époque. */
function voiture(etape: number, pose: 'droite' | 'gauche' | 'tout-droit'): Dessin {
  const l = 64;
  const h = 30;
  const t = new Toile(l, h);
  const caisse = C.carrosserie + etape;
  const ombre = C.carrosserieOmbre + etape;
  const penche = pose === 'gauche' ? -1 : pose === 'droite' ? 1 : 0;
  // Les pneus.
  t.rect(3, 20, 11, 10, C.noir);
  t.rect(50, 20, 11, 10, C.noir);
  // La caisse, basse et large.
  for (let y = 10; y < 26; y++) {
    const retrait = y < 13 ? 13 - y : 0;
    const decale = Math.round(penche * (1 - (y - 10) / 16) * 2);
    t.rect(2 + retrait + decale, y, 60 - 2 * retrait, 1, y > 21 ? ombre : caisse);
  }
  // La cabine et la lunette arrière.
  for (let y = 2; y < 11; y++) {
    const retrait = Math.round((10 - y) * 0.9);
    t.rect(14 + retrait + penche * 2, y, 36 - 2 * retrait, 1, y < 4 ? caisse : C.vitreAuto);
  }
  t.rect(20 + penche * 2, 5, 10, 1, C.refletAuto);
  // Les feux, la plaque sans rien, l'échappement.
  t.rect(5, 14, 10, 3, C.feuEteint);
  t.rect(49, 14, 10, 3, C.feuEteint);
  t.rect(26, 18, 12, 4, C.ligne);
  t.rect(30, 24, 4, 2, C.metalSombre);
  // Un peu de neige sur le toit.
  t.rect(18 + penche * 2, 2, 28, 1, C.neige);
  // 0,84 mètre de haut (pneus compris) : à 4,2 mètres de la caméra, un pixel du dessin pour un pixel de l'écran.
  const dessin = t.dessin(0.84);
  dessin.feux = [
    [10 / l, 15.5 / h],
    [54 / l, 15.5 / h],
  ];
  return dessin;
}

/** L'allure d'une voiture selon l'époque : basse et ronde aujourd'hui, haute et carrée en 1986. */
const ALLURES = [
  { cabine: 0.42, toit: 0.5, carre: 0, feux: 'barre' },
  { cabine: 0.44, toit: 0.52, carre: 0.2, feux: 'barre' },
  { cabine: 0.46, toit: 0.56, carre: 0.4, feux: 'coins' },
  { cabine: 0.5, toit: 0.62, carre: 0.7, feux: 'coins' },
  { cabine: 0.54, toit: 0.66, carre: 1, feux: 'carres' },
] as const;

/**
 * Une autre voiture, de l'époque de l'étape : de dos (dans notre sens) ou de face (en face), d'une couleur parmi
 * les cinq des époques. 1,8 mètre de large, 1,2 de haut. Ses feux et ses phares s'allument la nuit.
 */
function autreVoiture(etape: number, sens: 'dos' | 'face', couleur: number): Dessin {
  const l = 45;
  const h = 30;
  const t = new Toile(l, h);
  const a = ALLURES[etape];
  const caisse = C.carrosserie + couleur;
  const ombre = C.carrosserieOmbre + couleur;
  const bas = h - 7;
  const haut = Math.round(h * (1 - a.toit));
  const ceinture = Math.round(h * (1 - a.cabine));
  // Les pneus.
  t.rect(4, bas, 7, 7, C.noir);
  t.rect(l - 11, bas, 7, 7, C.noir);
  // La caisse.
  for (let y = ceinture; y < bas + 3; y++) {
    const arrondi = y === ceinture ? Math.round(3 * (1 - a.carre)) : 0;
    t.rect(1 + arrondi, y, l - 2 - 2 * arrondi, 1, y > bas - 1 ? ombre : caisse);
  }
  // La cabine : plus droite en 1986.
  for (let y = haut; y < ceinture; y++) {
    const pente = (1 - a.carre) * 0.8 + 0.3;
    const retrait = Math.round(6 + (ceinture - y) * pente);
    t.rect(retrait, y, l - 2 * retrait, 1, y === haut ? caisse : C.vitreAuto);
  }
  t.rect(Math.round(l / 2) - 6, haut + 2, 5, 1, C.refletAuto);
  t.rect(Math.round(l / 2) - 8, haut - 1, 16, 1, C.neige);
  // Les feux (de dos) ou les phares (de face).
  const lampe = sens === 'dos' ? C.feuEteint : C.phareEteint;
  const yl = ceinture + 2;
  if (a.feux === 'barre') {
    t.rect(3, yl, l - 6, 1, lampe);
    t.rect(3, yl, 6, 2, lampe);
    t.rect(l - 9, yl, 6, 2, lampe);
  } else if (a.feux === 'coins') {
    t.rect(3, yl, 7, 3, lampe);
    t.rect(l - 10, yl, 7, 3, lampe);
  } else {
    t.rect(3, yl, 6, 4, lampe);
    t.rect(l - 9, yl, 6, 4, lampe);
  }
  // De face, la calandre ; de dos, la plaque sans rien. Le pare-chocs chromé avant 2000.
  if (sens === 'face') t.rect(13, yl + 1, l - 26, 3, C.metalSombre);
  else t.rect(17, yl + 4, l - 34, 3, C.ligne);
  t.rect(1, bas + 1, l - 2, 1, a.carre > 0.5 ? C.metalClair : ombre);
  return t.dessin(1.2);
}

/**
 * La voiture noire, de dos : une grosse berline des années 80, carrée, sans marque. Ses feux sont toujours allumés :
 * on la suit dans la nuit. 1,85 mètre de large, 1,35 de haut.
 */
function voitureNoire(): Dessin {
  const l = 50;
  const h = 36;
  const t = new Toile(l, h);
  const bas = h - 7;
  const ceinture = 17;
  const haut = 5;
  // Les pneus.
  t.rect(4, bas, 8, 7, C.noir);
  t.rect(l - 12, bas, 8, 7, C.noir);
  // La caisse, carrée, et le coffre long.
  t.rect(1, ceinture, l - 2, bas + 3 - ceinture, C.noire);
  t.rect(1, bas, l - 2, 3, C.noireOmbre);
  t.rect(3, ceinture, l - 6, 1, C.metalSombre);
  // La cabine, aux montants presque droits ; la lunette arrière et son reflet.
  for (let y = haut; y < ceinture; y++) {
    const retrait = Math.round(6 + (ceinture - y) * 0.3);
    t.rect(retrait, y, l - 2 * retrait, 1, y === haut || y === ceinture - 1 ? C.noire : C.vitreAuto);
  }
  t.rect(14, haut + 3, 9, 1, C.refletAuto);
  t.rect(12, haut - 1, l - 24, 1, C.neige);
  // Les feux, larges, toujours allumés ; le bandeau noir entre eux ; la plaque ; le pare-chocs chromé.
  const yl = ceinture + 3;
  t.rect(3, yl, 12, 4, C.feu);
  t.rect(l - 15, yl, 12, 4, C.feu);
  t.rect(15, yl + 1, l - 30, 2, C.noireOmbre);
  t.rect(18, yl + 6, l - 36, 3, C.ligne);
  t.rect(1, bas + 1, l - 2, 1, C.metalClair);
  return t.dessin(1.35);
}

/** La grande maison : sa taille en pixels, et la fenêtre du haut (une lucarne dans le toit), qui s'allume à la fin. */
export const GRANDE_MAISON = { largeur: 72, hauteur: 78, metres: 13, fenetre: { x: 45, y: 17, l: 7, h: 8 } } as const;

/**
 * La grande maison de Saarburg, au bout de la route : deux étages sous un grand toit d'ardoise enneigé, une lucarne
 * en haut. Ses fenêtres restent noires la nuit ; seule la lucarne s'allumera.
 */
function grandeMaison(): Dessin {
  const { largeur: l, hauteur: h, fenetre: f } = GRANDE_MAISON;
  const t = new Toile(l, h);
  const mur = 32;
  // La cheminée, derrière le toit.
  t.rect(l - 22, 2, 6, 14, C.pierreSombre);
  t.rect(l - 23, 1, 8, 2, C.neige);
  // Le toit d'ardoise, enneigé, plus large en bas ; la neige en lignes sur les rangs d'ardoises.
  for (let j = 0; j < mur - 4; j++) {
    const demi = 12 + (j * (l / 2 - 12)) / (mur - 5);
    t.rect(l / 2 - demi, 4 + j, 2 * demi, 1, j < 5 ? C.neige : j % 6 === 0 ? C.neigeOmbre : C.pierreSombre);
  }
  t.rect(0, mur - 1, l, 2, C.neige);
  // La lucarne : son petit toit, ses joues, la fenêtre du haut.
  t.rect(f.x - 2, f.y - 3, f.l + 4, 2, C.neige);
  t.rect(f.x - 1, f.y - 1, f.l + 2, f.h + 2, C.crepi);
  t.rect(f.x, f.y, f.l, f.h, C.fenetreDuHaut);
  t.rect(f.x + Math.floor(f.l / 2), f.y, 1, f.h, C.boisSombre);
  // Les murs, la corniche, l'ombre du côté gauche.
  t.rect(4, mur + 1, l - 8, h - mur - 1, C.crepi);
  t.rect(4, mur + 1, 7, h - mur - 1, C.crepiOmbre);
  t.rect(2, mur + 1, l - 4, 1, C.pierre);
  // Deux rangs de quatre fenêtres, noires, avec leur appui de neige.
  for (const y of [mur + 6, mur + 22])
    for (const x of [13, 26, 40, 53]) {
      t.rect(x, y, 6, 9, C.vitreSombre);
      t.rect(x - 1, y + 9, 8, 1, C.neige);
    }
  // La porte, le perron.
  t.rect(l / 2 - 5, h - 14, 10, 12, C.boisSombre);
  t.rect(l / 2 - 8, h - 2, 16, 2, C.pierre);
  return t.dessin(GRANDE_MAISON.metres, 'plat');
}

/** Le chasse-neige, de dos : un camion orange, sa lame qui dépasse, le gyrophare sur la cabine. 2,5 m de large, 3,3 m de haut. */
function chasseNeige(): Dessin {
  const t = new Toile(42, 56);
  // La lame, en avant, dépasse des deux côtés.
  t.rect(0, 44, 42, 6, C.metalSombre);
  t.rect(0, 44, 42, 1, C.neige);
  // Les roues.
  t.rect(3, 46, 9, 10, C.noir);
  t.rect(30, 46, 9, 10, C.noir);
  // La benne de sel.
  t.rect(4, 18, 34, 28, C.chasseNeige);
  t.rect(4, 18, 6, 28, C.chasseNeigeOmbre);
  for (let y = 22; y < 44; y += 6) t.rect(6, y, 30, 1, C.chasseNeigeOmbre);
  t.rect(4, 17, 34, 2, C.neige);
  // La cabine, derrière la benne (on la voit dépasser).
  t.rect(9, 6, 24, 12, C.chasseNeige);
  t.rect(12, 8, 18, 6, C.vitreAuto);
  // Le gyrophare et ses bandes.
  t.rect(17, 2, 8, 4, C.gyroEteint);
  t.rect(19, 1, 4, 1, C.gyroEteint);
  for (let x = 6; x < 36; x += 8) t.rect(x, 40, 4, 3, C.ligne);
  // Les feux.
  t.rect(5, 38, 4, 3, C.feuEteint);
  t.rect(33, 38, 4, 3, C.feuEteint);
  return t.dessin(3.3);
}

/** La locomotive, de côté : rouge et grise, son nez vers `vers`. 18 m de long, 4 m de haut. */
function locomotive(vers: 'gauche' | 'droite'): Dessin {
  const l = 72;
  const h = 16;
  const t = new Toile(l, h);
  const m = (x: number) => (vers === 'droite' ? x : l - 1 - x);
  for (let x = 0; x < l; x++) {
    const nez = x > l - 10 ? x - (l - 10) : 0;
    for (let y = 2 + Math.round(nez * 0.6); y < h - 3; y++) t.point(m(x), y, y < 6 ? C.metal : y < 11 ? C.rouge : C.metalSombre);
  }
  for (let x = 6; x < l - 14; x += 9) t.rect(m(x) - (vers === 'droite' ? 0 : 4), 4, 5, 3, C.vitre);
  t.rect(m(l - 8) - 1, 4, 3, 3, C.vitreAuto);
  for (const x of [6, 16, 52, 62]) t.ovale(m(x), h - 2, 2.5, 2, C.noir);
  t.rect(0, 1, l - 10, 1, C.neige);
  return t.dessin(4, 'plat');
}

/** Un wagon, de côté. 19 m de long, 4 m de haut. */
function wagon(): Dessin {
  const l = 76;
  const h = 16;
  const t = new Toile(l, h);
  t.rect(1, 2, l - 2, h - 5, C.metalSombre);
  t.rect(1, 2, l - 2, 2, C.metal);
  for (let x = 6; x < l - 6; x += 8) t.rect(x, 5, 5, 4, C.vitre);
  t.rect(1, 1, l - 2, 1, C.neige);
  for (const x of [8, 16, 60, 68]) t.ovale(x, h - 2, 2.5, 2, C.noir);
  return t.dessin(4, 'plat');
}

/**
 * La barrière du passage à niveau, levée ou baissée, avec son poteau et ses deux feux qui clignotent.
 * Baissée, elle couvre la moitié droite de la route (5,6 m) ; levée, c'est une perche dressée.
 */
function barriere(baissee: boolean, cote: 'droite' | 'gauche'): Dessin {
  if (!baissee) {
    const t = new Toile(8, 52);
    t.rect(3, 30, 2, 22, C.metalSombre);
    t.rect(1, 30, 3, 3, C.signalA);
    t.rect(4, 30, 3, 3, C.signalB);
    for (let y = 0; y < 30; y++) t.rect(3, y, 2, 1, Math.floor(y / 4) % 2 ? C.ligne : C.rouge);
    return t.dessin(5.2, 'plat');
  }
  const l = 56;
  const t = new Toile(l, 13);
  const m = (x: number) => (cote === 'droite' ? x : l - 1 - x);
  // Le poteau au bord, la barre en travers.
  for (let y = 4; y < 13; y++) t.point(m(l - 3), y, C.metalSombre);
  for (let y = 4; y < 13; y++) t.point(m(l - 2), y, C.metalSombre);
  t.rect(Math.min(m(l - 6), m(l - 4)), 3, 3, 2, C.signalA);
  t.rect(Math.min(m(l - 3), m(l - 1)), 3, 3, 2, C.signalB);
  for (let x = 0; x < l - 3; x++) t.rect(m(x), 6, 1, 2, Math.floor(x / 5) % 2 ? C.ligne : C.rouge);
  return t.dessin(1.3, 'plat');
}

/** Les dessins du bord, par type ; certains ont deux sens. */
export interface Dessins {
  bord: Record<TypeDeBord, Dessin>;
  /** Ceux qui changent avec le temps (les lampadaires, les abris), tels qu'aux étapes d'autrefois ; seulement en images. */
  bordAutrefois: Partial<Record<TypeDeBord, Dessin>>;
  panneauGauche: Dessin;
  tronc: Dessin;
  congere: Dessin;
  /**
   * La voiture de Peter : [étape][pose] ; les poses du volant à fond, seulement en images.
   * `virage` : les étapes d'un virage, de tout droit à bien tournée, une par cran du volant, à droite puis à gauche (le miroir) ;
   * seulement en images, pour les époques dont la planche est reçue.
   */
  voitures: (Record<'tout-droit' | 'gauche' | 'droite', Dessin> &
    Partial<Record<'gauche-fort' | 'droite-fort', Dessin>> & { virage?: Record<'droite' | 'gauche', Dessin[]> })[];
  /** Les autres voitures : [étape][sens][couleur, de 0 à 4]. */
  autres: Record<'dos' | 'face', Dessin[]>[];
  chasseNeige: Dessin;
  /** La voiture noire (étape 5), de dos, et la grande maison du bout de la route. */
  noire: Dessin;
  grandeMaison: Dessin;
  locomotive: Record<'gauche' | 'droite', Dessin>;
  wagon: Dessin;
  /** Les barrières du passage à niveau : celle de notre côté (à droite) et celle d'en face (à gauche). */
  barrieres: Record<'droite' | 'gauche', { levee: Dessin; baissee: Dessin }>;
  /** La croix du passage à niveau, plantée près de chaque barrière ; seulement en image. */
  croix: Dessin | null;
  /** L'entrée du tunnel, en image : l'arche et ses sapins, et le trou (en pixels de l'image), par où l'on voit dedans. */
  entreeDuTunnel: { image: Dessin; trou: { x0: number; x1: number; haut: number; dedans: Uint8Array } } | null;
  /** Le lointain de chaque décor, en image : un panorama posé sur l'horizon, qui se répète en miroir. */
  lointains: Partial<Record<Decor, Dessin>>;
  /** Les indices des feux arrière des images de voitures : ils s'allument avec ceux des dessins (`C.feuEteint`). */
  feux: number[];
  /** Les indices des vitres des images de maisons : elles s'allument la nuit avec celles des dessins (`C.vitre`). */
  vitres: number[];
}

/** Les dessins, faits une fois. */
export function dessins(): Dessins {
  return {
    bord: {
      sapin: sapin(24, 48, 9),
      'petit-sapin': sapin(16, 24, 4),
      piquet: piquet(),
      'panneau-virage': panneauVirage('droite'),
      chalet: chalet(),
      bouleau: bouleau(),
      rocher: rocher(),
      poteau: poteau(),
      lampadaire: lampadaire(),
      abri: abri(),
      panneau: panneau(),
      borne: borne(),
      maison: maison(),
      portique: portique(),
    },
    bordAutrefois: {},
    panneauGauche: panneauVirage('gauche'),
    tronc: tronc(),
    congere: congere(),
    voitures: [0, 1, 2, 3, 4].map((e) => ({ 'tout-droit': voiture(e, 'tout-droit'), gauche: voiture(e, 'gauche'), droite: voiture(e, 'droite') })),
    autres: [0, 1, 2, 3, 4].map((e) => ({
      dos: [0, 1, 2, 3, 4].map((c) => autreVoiture(e, 'dos', c)),
      face: [0, 1, 2, 3, 4].map((c) => autreVoiture(e, 'face', c)),
    })),
    chasseNeige: chasseNeige(),
    noire: voitureNoire(),
    grandeMaison: grandeMaison(),
    locomotive: { gauche: locomotive('gauche'), droite: locomotive('droite') },
    wagon: wagon(),
    barrieres: {
      droite: { levee: barriere(false, 'droite'), baissee: barriere(true, 'droite') },
      gauche: { levee: barriere(false, 'gauche'), baissee: barriere(true, 'gauche') },
    },
    croix: null,
    entreeDuTunnel: null,
    lointains: {},
    feux: [],
    vitres: [],
  };
}

/** Le lointain : deux plans qui glissent dans les virages, une ligne de crête par colonne, sur 640 pixels qui se répètent. */
export const LARGEUR_DU_LOINTAIN = 640;

/** Les crêtes du lointain d'un décor : `loin` (les montagnes), `pres` (les collines, la forêt), en pixels au-dessus de l'horizon. */
export function cretes(decor: string): { loin: Int16Array; pres: Int16Array } {
  const graine = [...decor].reduce((s, c) => s * 31 + c.charCodeAt(0), 7);
  const h = generateur(graine);
  const lisse = (n: number, amplitude: number, base: number, rugueux: number) => {
    const pts = Array.from({ length: n }, () => h());
    const out = new Float32Array(LARGEUR_DU_LOINTAIN);
    for (let x = 0; x < LARGEUR_DU_LOINTAIN; x++) {
      const u = (x / LARGEUR_DU_LOINTAIN) * n;
      const i = Math.floor(u);
      const f = u - i;
      const a = pts[i % n];
      const b = pts[(i + 1) % n];
      const g = f * f * (3 - 2 * f);
      out[x] = base + amplitude * (a + (b - a) * g) + (h() - 0.5) * rugueux;
    }
    // Un léger lissage, puis des pixels entiers : une ligne de crête sans dents d'une colonne à l'autre.
    const lisse2 = new Int16Array(LARGEUR_DU_LOINTAIN);
    for (let x = 0; x < LARGEUR_DU_LOINTAIN; x++) {
      let s = 0;
      for (let k = -2; k <= 2; k++) s += out[(x + k + LARGEUR_DU_LOINTAIN) % LARGEUR_DU_LOINTAIN];
      lisse2[x] = Math.round(s / 5);
    }
    return lisse2;
  };
  const montagnes = decor === 'foret' || decor === 'cretes';
  return {
    loin: lisse(montagnes ? 9 : 6, montagnes ? 50 : 22, montagnes ? 12 : 8, 4),
    pres: lisse(montagnes ? 16 : 11, montagnes ? 16 : 12, 3, 4),
  };
}
