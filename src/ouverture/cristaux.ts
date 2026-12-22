import type { Rgb } from '../gfx/copper';
import { bayer, rgb } from '../gfx/palette';
import type { Carreau } from './carreaux';
import { bruit } from './givre';

/**
 * La matière du givre : une carte de hauteurs par carreau, de la neige fine où poussent des fougères de cristal, éclairée d'en haut
 * à gauche. Une fois calculée, elle ne change plus ; seul le doigt qui écrit le titre la creuse (gravure.ts).
 */

/** Les teintes du givre, de l'ombre à l'éclat. Peu de teintes, toutes Amiga : le relief se lit par paliers. */
export const RAMPE_DU_GIVRE: readonly Rgb[] = ['#445599', '#5566bb', '#6677cc', '#7788dd', '#8899ee', '#99aaee', '#aabbff', '#bbccff', '#ccddff', '#ddeeff', '#eeeeff', '#ffffff'].map((c) => rgb(c));

/** Un bruit lisse entre 0 et 1, qui change tous les `maille` pixels. */
function nuage(x: number, y: number, maille: number): number {
  const u = x / maille;
  const v = y / maille;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const fu = u - i;
  const fv = v - j;
  const a = fu * fu * (3 - 2 * fu);
  const b = fv * fv * (3 - 2 * fv);
  const haut = bruit(i, j) + (bruit(i + 1, j) - bruit(i, j)) * a;
  const bas = bruit(i, j + 1) + (bruit(i + 1, j + 1) - bruit(i, j + 1)) * a;
  return haut + (bas - haut) * b;
}

/** La hauteur du givre à chaque pixel du carreau, de 0 (le verre) à 1 environ. */
export function hauteursDuGivre(c: Carreau): Float32Array {
  const h = new Float32Array(c.w * c.h);
  for (let y = 0, k = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++, k++) {
      const [X, Y] = [c.x + x, c.y + y];
      h[k] = 0.3 + 0.34 * nuage(X, Y, 23) + 0.14 * nuage(X + 90, Y, 6) + 0.05 * bruit(X, Y);
    }
  const poser = (x: number, y: number, v: number) => {
    const i = Math.round(x);
    const j = Math.round(y);
    if (i >= 0 && i < c.w && j >= 0 && j < c.h) h[j * c.w + i] = Math.max(h[j * c.w + i], v);
  };
  /** Une tige qui pousse, et ses rameaux de chaque côté, à soixante degrés, de plus en plus courts vers la pointe. */
  const pousser = (x: number, y: number, angle: number, longueur: number, courbe: number, etage: number) => {
    for (let s = 0; s < longueur; s++) {
      const reste = 1 - s / longueur;
      poser(x, y, (etage === 0 ? 0.88 : 0.76) + 0.12 * reste);
      if (etage < 2 && s > 1 && s % (etage === 0 ? 4 : 3) === 0) {
        const long = etage === 0 ? 3 + longueur * 0.3 * reste : 1 + 3 * reste;
        pousser(x, y, angle + 1.05, long, courbe * 0.5, etage + 1);
        pousser(x, y, angle - 1.05, long, courbe * 0.5, etage + 1);
      }
      angle += courbe;
      x += Math.cos(angle);
      y += Math.sin(angle);
    }
  };
  // Les fougères partent du bois, tout autour, et vont vers le milieu : le givre prend toujours par les bords.
  const tour = 2 * (c.w + c.h);
  const nombre = Math.max(3, Math.round(tour / 46));
  for (let n = 0; n < nombre; n++) {
    const g = (q: number) => bruit(c.x * 7 + n * 31 + q, c.y * 5 + n * 17 + q * 3);
    let p = ((n + 0.2 + 0.6 * g(1)) / nombre) * tour;
    let [x, y] = [0, 0];
    if (p < c.w) [x, y] = [p, 0];
    else if ((p -= c.w) < c.h) [x, y] = [c.w - 1, p];
    else if ((p -= c.h) < c.w) [x, y] = [c.w - 1 - p, c.h - 1];
    else [x, y] = [0, c.h - 1 - (p - c.w)];
    const versLeMilieu = Math.atan2(c.h / 2 - y, c.w / 2 - x);
    // Courtes : le milieu du grand carreau reste une neige lisse, la page où le titre s'écrit.
    pousser(x, y, versLeMilieu + (g(2) - 0.5) * 1.1, Math.min(34, Math.min(c.w, c.h) * (0.45 + 0.3 * g(3))), (g(4) - 0.5) * 0.05, 0);
  }
  return h;
}

/** Le rang, dans la rampe, d'un pixel de givre : sa hauteur, et la pente qui regarde la lumière ou lui tourne le dos. */
export function rangDuGivre(h: ArrayLike<number>, largeur: number, hauteur: number, x: number, y: number, ox: number, oy: number): number {
  const lire = (i: number, j: number) => h[Math.min(hauteur - 1, Math.max(0, j)) * largeur + Math.min(largeur - 1, Math.max(0, i))];
  const pente = lire(x + 1, y + 1) - lire(x - 1, y - 1) + 0.5 * (lire(x, y + 1) - lire(x, y - 1));
  const clarte = -0.6 + 7.5 * lire(x, y) + 5 * pente;
  // La trame ne joue que sur le liseré entre deux paliers.
  const rang = Math.floor(clarte + (bayer(ox + x, oy + y) - 0.5) * 0.7);
  return Math.min(RAMPE_DU_GIVRE.length - 1, Math.max(0, rang));
}
