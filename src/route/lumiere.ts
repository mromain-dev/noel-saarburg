/**
 * La lumière de la route : ce qui éclaire (le soleil ou la lune, les phares de Peter, les lampes du tunnel, les lampadaires)
 * et comment chaque pixel la reçoit. Les outils viennent de la ville (src/gfx/lumiere.ts : les paliers, l'affaiblissement) ;
 * la route a sa propre façon de savoir où est chaque pixel : sa profondeur, sa sorte (le sol, ce qui est debout, les parois),
 * et, pour ce qui est debout, de quel côté il regarde.
 *
 * Tout est en mètres, vu de la caméra : X vers la droite, Y vers le haut (depuis la route sous la voiture), Z devant.
 */

import type { Rgb } from '../gfx/copper';
import { affaiblissement } from '../gfx/lumiere';

/** La sorte de chaque pixel, pour la lumière. */
export const GENRE = {
  /** Le ciel : la lumière n'y fait rien. */
  ciel: 0,
  sol: 1,
  /** Debout et rond (un sapin, une voiture) : il regarde vers la gauche à son bord gauche, vers la droite à son bord droit. */
  rond: 2,
  /** Debout et plat, face à la route (un panneau, une maison, la montagne du tunnel). */
  plat: 3,
  paroiGauche: 4,
  paroiDroite: 5,
  voute: 6,
  /** Ce qui brille seul : une lampe, une fenêtre allumée, un feu. */
  brille: 7,
} as const;

/** Les phares de Peter : où ils sont (en mètres devant la caméra, de part et d'autre du milieu, en hauteur). */
export const PHARES = { z: 5.5, ecart: 0.62, hauteur: 0.65 } as const;

/**
 * Un faisceau, vu de dessus (l'essai du 3 décembre 2026, scripts/essai-nuit-route.mjs) : étroit au départ, il s'ouvre
 * (`angle`, en tangente), les deux axes s'écartent à peine (`divergence`), il monte en force sur les premiers mètres (`pied`),
 * puis faiblit (`portee` : la distance où il a perdu la moitié de sa force).
 * Le 6 décembre, dans le jeu : le pied raccourci et la portée allongée (vu de derrière la voiture, le faisceau semblait court).
 * Puis la coupure des feux de croisement (`coupure`, en mètres, puis `fondu`) : sans elle, la neige s'éclairait jusqu'à
 * l'horizon, en un rectangle.
 */
// Le 6 décembre au soir, vu par Mathieu sur son téléphone : le faisceau semblait monter vers le ciel. Un éventail qui
// s'ouvre peu garde la même largeur à l'écran jusqu'à l'horizon : une colonne. Plus ouvert (`angle` 0,6) et coupé plus
// tôt, il s'étale sur la route, plus large que la voiture, et reste collé au sol (essai : cinq réglages comparés).
export const FAISCEAU = { angle: 0.6, divergence: 0.05, pied: 1.5, portee: 26, force: 0.95, coupure: 14, fondu: 16 } as const;

/** La couleur des phares : blancs, puis jaunes avant 1993 (en France, ils étaient jaunes). */
export function couleurDesPhares(annee: number): Rgb {
  return annee < 1993 ? [1.05, 0.88, 0.45] : [1.0, 0.96, 0.85];
}

/**
 * La lumière des phares au point (X, Y, Z), pour une surface de normale n. De 0 à environ 1,5.
 * Vus de derrière la voiture, les deux faisceaux se fondent en un seul éventail, qui part de la largeur de la voiture
 * et s'ouvre ; il est plus fort le long des deux axes, et faiblit au loin.
 */
export function phares(
  X: number,
  Y: number,
  Z: number,
  nx: number,
  ny: number,
  nz: number,
  cap = 0,
  hauteur = 0,
): number {
  const rz = Z - PHARES.z;
  const sinCap = cap === 0 ? 0 : Math.sin(cap);
  const cosCap = cap === 0 ? 1 : Math.cos(cap);
  const dz = X * sinCap + rz * cosCap;
  if (dz <= 0) return 0;
  const xLoc = X * cosCap - rz * sinCap;
  const yPhare = PHARES.hauteur + hauteur;
  // Ce qui est haut n'est pas dans le faisceau.
  const yRel = Y - hauteur;
  const haut = yRel <= 1.2 ? 1 : yRel >= 3.2 ? 0 : 1 - (yRel - 1.2) / 2;
  if (haut <= 0) return 0;
  // La surface doit regarder vers les phares (le sol, oui ; le dos d'un objet, non).
  const versPhares = ny * (yPhare - Y) - nz * rz - nx * X;
  if (versPhares <= 0) return 0;
  const axe = PHARES.ecart + dz * FAISCEAU.divergence;
  const demi = axe + 0.45 + FAISCEAU.angle * dz;
  const u = xLoc / demi;
  if (u <= -1 || u >= 1) return 0;
  // L'éventail à bord doux (pente nulle aux bords) et les deux faisceaux un peu plus forts.
  const ax = Math.abs(xLoc) - axe;
  const largeurDeLAxe = 0.32 + 0.12 * dz;
  const surLAxe = ax * ax < largeurDeLAxe * largeurDeLAxe ? 1 - (ax * ax) / (largeurDeLAxe * largeurDeLAxe) : 0;
  const bord = 1 - u * u;
  const travers = bord * bord * (0.68 + 0.32 * surLAxe);
  const pied = Math.min(1, dz / FAISCEAU.pied);
  // Les feux de croisement visent bas : passé la coupure, la route retombe dans le noir, en douceur.
  const c = (dz - FAISCEAU.coupure) / FAISCEAU.fondu;
  const coupe = c <= 0 ? 1 : c >= 1 ? 0 : 1 - c * c * (3 - 2 * c);
  if (coupe <= 0) return 0;
  const loin = 1 / (1 + (dz / FAISCEAU.portee) * (dz / FAISCEAU.portee));
  return 2 * FAISCEAU.force * travers * pied * loin * haut * coupe;
}

/** Une lampe posée dans le monde, vue de la caméra. */
export interface Lampe {
  X: number;
  Y: number;
  Z: number;
  couleur: Rgb;
  /** En mètres : au-delà, elle n'éclaire plus. */
  rayon: number;
  force: number;
}

/** Les lampes du tunnel : orange, sous la voûte, tous les quinze mètres. */
export const LAMPE_DU_TUNNEL = { couleur: [1.0, 0.62, 0.25] as Rgb, rayon: 14, force: 1.4, hauteur: 5.2, ecart: 15 } as const;
/** Les lampadaires des villages, la nuit. */
export const LAMPADAIRE = { couleur: [1.0, 0.8, 0.45] as Rgb, rayon: 12, force: 1.2, hauteur: 5.5 } as const;
/** Le gyrophare du chasse-neige : orange, sur la cabine ; il éclaire la neige autour de lui quand il tourne. */
export const GYROPHARE = { couleur: [1.0, 0.5, 0.1] as Rgb, rayon: 10, force: 1.5, hauteur: 3.25 } as const;
/** L'ambiance dans le tunnel, quelle que soit l'heure. */
export const AMBIANCE_DU_TUNNEL: Rgb = [0.16, 0.15, 0.18];

/** La lumière d'une lampe au point (X, Y, Z), pour une surface de normale n : son affaiblissement, et l'angle sous lequel elle arrive. */
export function lumiereDeLaLampe(l: Lampe, X: number, Y: number, Z: number, nx: number, ny: number, nz: number): number {
  const dx = l.X - X;
  const dy = l.Y - Y;
  const dz = l.Z - Z;
  const d2 = dx * dx + dy * dy + dz * dz;
  const a = affaiblissement(d2, l.rayon);
  if (a <= 0) return 0;
  const d = Math.sqrt(d2) || 1;
  const cos = (dx * nx + dy * ny + dz * nz) / d;
  return cos > 0 ? l.force * a * cos : 0;
}

/** La normale d'un pixel selon sa sorte ; `cote` : pour ce qui est rond, de −1 (son bord gauche) à 1 (son bord droit). */
export function normale(genre: number, cote: number): [number, number, number] {
  switch (genre) {
    case GENRE.sol:
      return [0, 1, 0];
    case GENRE.rond: {
      const nx = Math.max(-1, Math.min(1, cote));
      return [nx, 0, -Math.sqrt(1 - nx * nx)];
    }
    case GENRE.paroiGauche:
      return [1, 0, 0];
    case GENRE.paroiDroite:
      return [-1, 0, 0];
    case GENRE.voute:
      return [0, -1, 0];
    default:
      return [0, 0, -1];
  }
}
