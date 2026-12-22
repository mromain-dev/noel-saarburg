import { H, W } from '../config';
import { zoomDuJeu } from '../core/cadre';
import { glyphPixels } from '../gfx/glyphs';

/**
 * Où l'image de 456 × 256 se pose sur un écran de `l` × `h` pixels : [gauche, haut, largeur, hauteur].
 * Comme dans les jeux du studio, chaque pixel devient un carré d'un nombre entier de pixels, et l'image se centre.
 */
export function placeDeLImage(l: number, h: number): [number, number, number, number] {
  const z = zoomDuJeu(l, h, 1);
  const [a, b] = [W * z, H * z].map(Math.round);
  return [(l - a) >> 1, (h - b) >> 1, a, b];
}

/**
 * Les mots de la page en gros pixels, dans les lettres du jeu : l'invite avant l'appui (premier octet de chaque pixel)
 * et l'aide à la fin (second octet). Le shader les allume à leur heure.
 */
export const INVITE = 'APPUIE POUR LANCER';
export const AIDE = 'GLISSE POUR TOURNER, APPUIE POUR REJOUER';

/** Le haut des cases : sous le logo, au ras du bas de l'écran. */
const HAUT = 241;

export function ecriteaux(aide = true): Uint8Array {
  const sortie = new Uint8Array(W * H * 2);
  // Dans le jeu, un appui passe à la suite : l'aide n'y a pas sa place.
  [INVITE, ...(aide ? [AIDE] : [])].forEach((mots, k) => {
    const x0 = Math.round((W - mots.length * 6) / 2);
    [...mots].forEach((ch, i) => {
      for (const [x, y] of glyphPixels(ch)) sortie[((HAUT + y) * W + x0 + i * 6 + x) * 2 + k] = 255;
    });
  });
  return sortie;
}
