import type { Point } from '../vectoriel/moteur';
import { CARREAU_CENTRAL } from './carreaux';
import { TEMPS } from './sequence';

/**
 * Le titre écrit au doigt dans le givre (storyboard, plan 6) : trois mots, l'un sous l'autre, dans le grand carreau du centre.
 * Une écriture d'enfant, en majuscules, trait par trait, comme un vrai doigt : il va, il tourne, il se lève.
 * Ce que le doigt fait au givre est dans gravure.ts.
 */

/** Un mot par mesure de la musique : « THIS » dès que le givre se calme (mesure 45), « OLD » et « DREAM » sur le premier temps des mesures 46 et 47. */
export const MOTS_DU_TITRE = [
  { mot: 'THIS', y: 19, debut: TEMPS.titre, fin: 52.95 },
  { mot: 'OLD', y: 65, debut: 53.25, fin: 55.1 },
  { mot: 'DREAM', y: 111, debut: 55.5, fin: TEMPS.titreEcrit },
] as const;

/** Le temps que le doigt passe en l'air entre deux traits, en secondes. */
const LEVE = 0.06;

type Lettre = { largeur: number; traits: { points: Point[]; courbe?: boolean }[] };

/** Les lettres, dans une boîte de 34 pixels de haut. `courbe` : le doigt arrondit entre les points. */
const LETTRES: Record<string, Lettre> = {
  T: { largeur: 22, traits: [{ points: [[0, 3], [11, 1], [22, 2]] }, { points: [[11, 1], [10, 18], [11, 34]] }] },
  H: { largeur: 20, traits: [{ points: [[1, 1], [0, 17], [1, 34]] }, { points: [[19, 0], [20, 17], [19, 34]] }, { points: [[1, 18], [19, 16]] }] },
  I: { largeur: 3, traits: [{ points: [[1, 1], [2, 17], [1, 34]] }] },
  S: { largeur: 19, traits: [{ points: [[18, 6], [13, 1], [5, 2], [1, 8], [4, 14], [11, 17], [17, 21], [18, 28], [12, 33], [5, 33], [0, 28]], courbe: true }] },
  O: { largeur: 22, traits: [{ points: [[12, 1], [4, 5], [0, 16], [4, 29], [12, 33], [19, 29], [22, 17], [19, 6], [11, 0]], courbe: true }] },
  L: { largeur: 18, traits: [{ points: [[1, 1], [0, 17], [1, 33], [18, 32]] }] },
  D: { largeur: 21, traits: [{ points: [[2, 1], [1, 17], [2, 34]] }, { points: [[0, 1], [11, 2], [19, 9], [21, 18], [17, 28], [9, 33], [1, 33]], courbe: true }] },
  R: { largeur: 19, traits: [{ points: [[2, 1], [1, 17], [2, 34]] }, { points: [[0, 2], [10, 0], [17, 4], [17, 11], [11, 16], [3, 18]], courbe: true }, { points: [[8, 18], [19, 34]] }] },
  E: { largeur: 17, traits: [{ points: [[2, 1], [1, 17], [2, 33]] }, { points: [[2, 2], [17, 1]] }, { points: [[2, 17], [13, 16]] }, { points: [[2, 33], [17, 32]] }] },
  A: { largeur: 21, traits: [{ points: [[0, 34], [5, 17], [11, 0]] }, { points: [[11, 0], [16, 17], [21, 34]] }, { points: [[5, 23], [17, 22]] }] },
  M: { largeur: 22, traits: [{ points: [[0, 34], [2, 1], [11, 20], [20, 0], [22, 34]] }] },
};

/** L'espace entre deux lettres, et le petit désordre d'une main : chaque lettre un peu plus haut, un peu penchée. */
const ECART = { THIS: 8, OLD: 9, DREAM: 6 } as const;
const DESORDRE: readonly (readonly [number, number])[] = [[0, -2], [1, 1], [-1, 2], [1, -2], [0, 2], [-1, -1], [1, 1], [0, -1], [1, 2], [-1, 0], [1, -2], [0, 1]];

/** Un trait du doigt : ses points, un par pixel de chemin, en pixels de la fenêtre centrale, et quand il commence et finit. */
export interface TraitDuDoigt {
  points: readonly Point[];
  debut: number;
  fin: number;
  /** Le rang de sa lettre dans le titre (0 à 11), et s'il la commence. */
  lettre: number;
  premier: boolean;
}

/** Les points d'un trait, à un pixel de distance ; arrondis entre les points donnés (Catmull-Rom) s'il est courbe. */
function suivre(points: readonly Point[], courbe: boolean): Point[] {
  const fins: Point[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let k = 0; k < 24; k++) {
      const u = k / 24;
      const v = (n: 0 | 1) =>
        courbe
          ? 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * u + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * u * u + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * u * u * u)
          : p1[n] + (p2[n] - p1[n]) * u;
      fins.push([v(0), v(1)]);
    }
  }
  fins.push(points[points.length - 1]);
  const out: Point[] = [fins[0]];
  for (const p of fins) {
    const q = out[out.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 1) out.push(p);
  }
  return out;
}

/** Tous les traits du titre, dans l'ordre où le doigt les fait. Dans un mot, il va toujours à la même vitesse. */
export function traitsDuTitre(): TraitDuDoigt[] {
  const out: TraitDuDoigt[] = [];
  let rang = 0;
  for (const { mot, y, debut, fin } of MOTS_DU_TITRE) {
    const lettres = [...mot].map((l) => LETTRES[l]);
    const largeur = lettres.reduce((n, l) => n + l.largeur, 0) + ECART[mot] * (lettres.length - 1);
    let x = CARREAU_CENTRAL.x + (CARREAU_CENTRAL.w - largeur) / 2;
    const duMot: { points: Point[]; lettre: number; premier: boolean }[] = [];
    for (const l of lettres) {
      const [dy, degres] = DESORDRE[rang];
      const a = (degres * Math.PI) / 180;
      const place = ([px, py]: Point): Point => {
        const [u, v] = [px - l.largeur / 2, py - 17];
        return [x + l.largeur / 2 + u * Math.cos(a) - v * Math.sin(a), y + dy + 17 + u * Math.sin(a) + v * Math.cos(a)];
      };
      l.traits.forEach((t, i) => duMot.push({ points: suivre(t.points.map(place), t.courbe === true), lettre: rang, premier: i === 0 }));
      x += l.largeur + ECART[mot];
      rang++;
    }
    const chemin = duMot.reduce((n, t) => n + t.points.length, 0);
    const vitesse = chemin / (fin - debut - LEVE * (duMot.length - 1));
    let t = debut;
    for (const trait of duMot) {
      const duree = trait.points.length / vitesse;
      out.push({ ...trait, debut: t, fin: t + duree });
      t += duree + LEVE;
    }
  }
  return out;
}

/** Quand le doigt attaque chaque lettre, en secondes de la séquence (un petit crissement sur la vitre à chacune). */
export function debutsDesLettres(): number[] {
  return traitsDuTitre().filter((t) => t.premier).map((t) => t.debut);
}
