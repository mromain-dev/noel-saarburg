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
 * Deux faisceaux coniques distincts (phare gauche et phare droit) :
 * - angle : ouverture du cône en tangente ;
 * - divergence : léger écartement des axes avec la distance ;
 * - pied : montée en douceur juste devant la voiture ;
 * - portee : distance caractéristique d'atténuation ;
 * - coupure / fondu : extinction très progressive vers l'horizon, sans coupure nette.
 */
export const FAISCEAU = { angle: 0.55, divergence: 0.045, pied: 1.4, portee: 26, force: 0.35, coupure: 22, fondu: 40 } as const;

/** Modulation de luminosité nocturne par distance Z (en mètres) : asphalte clair devant le véhicule, fondu vers le noir à l'horizon. */
export const FALLOFF_NUIT = { debut: 10, portee: 18, fin: 55, chaleur: 0.9, ombreLoin: 0.72 } as const;

/** Teinte blanc chaud des phares (#fff4d6) et sa variante jaune avant 1993. */
export function couleurDesPhares(annee: number): Rgb {
  return annee < 1993 ? [1.0, 0.88, 0.45] : [1.0, 0.957, 0.839];
}

/**
 * Part d'éclairage proche de la route par distance Z la nuit (de 1 près du joueur à 0 vers l'horizon).
 * L'asphalte reste clair et lisible devant la voiture, puis s'assombrit progressivement en suivant virages et côtes.
 */
export function eclairageDistanceNuit(d: number): number {
  if (d <= FALLOFF_NUIT.debut) return 1;
  if (d >= FALLOFF_NUIT.fin) return 0;
  const u = (d - FALLOFF_NUIT.debut) / (FALLOFF_NUIT.fin - FALLOFF_NUIT.debut);
  const s = 1 - u * u * (3 - 2 * u);
  const q = (d - FALLOFF_NUIT.debut) / FALLOFF_NUIT.portee;
  return s / (1 + q * q);
}

/**
 * Facteur d'assombrissement nocturne par distance Z (brouillard de nuit) : 1 près du joueur, puis décroît
 * progressivement vers le noir à l'horizon (segments lointains, décors et trafic).
 */
export function assombrissementDistanceNuit(d: number, n: number): number {
  if (n <= 0.25 || d <= 16) return 1;
  const u = Math.min(1, (d - 16) / 95);
  const intensite = Math.min(1, (n - 0.25) / 0.75);
  return 1 - FALLOFF_NUIT.ombreLoin * intensite * u * u * (3 - 2 * u);
}

/** Le tableau de `phares` : ce qu'elle passe à `pharesDans`. */
const POINT_DES_PHARES = new Float64Array(9);

/**
 * La lumière des deux phares au point (X, Y, Z), pour une surface de normale n.
 * Deux cônes distincts (gauche et droit) à bords très doux, qui pivotent selon `cap`.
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
  const p = POINT_DES_PHARES;
  p[0] = X;
  p[1] = Y;
  p[2] = Z;
  p[3] = nx;
  p[4] = ny;
  p[5] = nz;
  p[6] = cap;
  p[7] = hauteur;
  pharesDans(p);
  return p[8];
}

/**
 * `phares`, lue et écrite dans un tableau gardé : X, Y, Z, nx, ny, nz, cap et hauteur dans p[0] à p[7], la lumière
 * dans p[8]. Trop longue pour que le moteur JavaScript la recopie dans qui l'appelle, la fonction emballerait sinon
 * chaque nombre qu'on lui passe et celui qu'elle rend : de la mémoire jetée, pour chaque flocon de chaque image.
 */
export function pharesDans(p: Float64Array): void {
  const X = p[0];
  const Y = p[1];
  const Z = p[2];
  const nx = p[3];
  const ny = p[4];
  const nz = p[5];
  const cap = p[6];
  const hauteur = p[7];
  const rz = Z - PHARES.z;
  const sinCap = cap === 0 ? 0 : Math.sin(cap);
  const cosCap = cap === 0 ? 1 : Math.cos(cap);
  const dz = X * sinCap + rz * cosCap;
  if (dz <= 0) {
    p[8] = 0;
    return;
  }
  const xLoc = X * cosCap - rz * sinCap;
  const yPhare = PHARES.hauteur + hauteur;
  // Ce qui est haut n'est pas dans le faisceau.
  const yRel = Y - hauteur;
  const haut = yRel <= 1.2 ? 1 : yRel >= 3.2 ? 0 : 1 - (yRel - 1.2) / 2;
  if (haut <= 0) {
    p[8] = 0;
    return;
  }
  // La surface doit regarder vers les phares (le sol, oui ; le dos d'un objet, non).
  const versPhares = ny * (yPhare - Y) - nz * rz - nx * X;
  if (versPhares <= 0) {
    p[8] = 0;
    return;
  }
  // Deux faisceaux coniques distincts : gauche (-axe) et droit (+axe).
  const axe = PHARES.ecart + dz * FAISCEAU.divergence;
  const rayon = 0.42 + FAISCEAU.angle * dz;
  const invRayon = 1 / rayon;
  const ug = (xLoc + axe) * invRayon;
  const ud = (xLoc - axe) * invRayon;
  let fg = 0;
  if (ug > -1 && ug < 1) {
    const b = 1 - ug * ug;
    fg = b * b * b;
  }
  let fd = 0;
  if (ud > -1 && ud < 1) {
    const b = 1 - ud * ud;
    fd = b * b * b;
  }
  const travers = fg + fd;
  if (travers <= 0) {
    p[8] = 0;
    return;
  }
  const pied = Math.min(1, dz / FAISCEAU.pied);
  // Extinction très douce vers l'horizon, sans coupure nette.
  const c = (dz - FAISCEAU.coupure) / FAISCEAU.fondu;
  const coupe = c <= 0 ? 1 : c >= 1 ? 0 : 1 - c * c * (3 - 2 * c);
  if (coupe <= 0) {
    p[8] = 0;
    return;
  }
  const loin = 1 / (1 + (dz / FAISCEAU.portee) * (dz / FAISCEAU.portee));
  p[8] = Math.min(1.5, 1.45 * FAISCEAU.force * travers * pied * loin * haut * coupe);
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
