import { GLYPH_TOP, glyphPixels } from '../gfx/glyphs';

/**
 * Le logo du studio, Infinite Mega Stars, construit à partir de la police en pixels :
 * chaque pixel de lettre devient un bloc biseauté (clair en haut à gauche, sombre en bas à droite),
 * coloré en dégradé « chrome » comme les logos des années 1990 : ciel bleu en haut, ligne d'horizon
 * blanche, cuivre en bas. Tout est calculé : aucune image, aucun logo d'un autre studio.
 */

/** Dégradé chrome, du haut vers le bas de la lettre. */
export const CHROME = ['#334477', '#6677cc', '#9988dd', '#eeeeff', '#ee9944', '#bb6622', '#773322'] as const;
export const OMBRE = '#111133';

export interface PixelDeLogo {
  x: number;
  y: number;
  couleur: string;
}

export interface Logo {
  /** Pixels des lettres, sans l'ombre. */
  lettres: PixelDeLogo[];
  /** Ombre portée, sous les lettres. */
  ombre: PixelDeLogo[];
  /** Vrai si le pixel (x, y) de l'écran est une lettre. */
  estLettre: (x: number, y: number) => boolean;
}

function teinte(f: number): number {
  if (f < 0.2) return 0;
  if (f < 0.36) return 1;
  if (f < 0.46) return 2;
  if (f < 0.52) return 3;
  if (f < 0.64) return 4;
  if (f < 0.82) return 5;
  return 6;
}

/** Une ligne de texte, en blocs de `echelle` pixels, centrée sur la largeur `w`, en haut à `y`. */
function ligne(texte: string, echelle: number, y: number, w: number): PixelDeLogo[] {
  const avance = 6 * echelle;
  const largeur = texte.length * avance - echelle;
  const x0 = Math.floor((w - largeur) / 2);
  const hauteur = 7 * echelle;
  const out: PixelDeLogo[] = [];
  [...texte].forEach((ch, k) => {
    const allumes = new Set(glyphPixels(ch).map(([gx, gy]) => `${gx},${gy}`));
    for (const cle of allumes) {
      const [gx, gy] = cle.split(',').map(Number);
      const ligneDeLettre = gy - GLYPH_TOP;
      for (let by = 0; by < echelle; by++) {
        for (let bx = 0; bx < echelle; bx++) {
          const x = x0 + k * avance + gx * echelle + bx;
          const py = y + ligneDeLettre * echelle + by;
          let i = teinte((py - y) / hauteur);
          // Biseau : bord haut ou gauche éclairé, bord bas ou droit dans l'ombre (sauf contre un voisin allumé).
          const voisinHaut = allumes.has(`${gx},${gy - 1}`);
          const voisinGauche = allumes.has(`${gx - 1},${gy}`);
          const voisinBas = allumes.has(`${gx},${gy + 1}`);
          const voisinDroite = allumes.has(`${gx + 1},${gy}`);
          if ((by === 0 && !voisinHaut) || (bx === 0 && !voisinGauche)) i = Math.max(0, i - 1);
          else if ((by === echelle - 1 && !voisinBas) || (bx === echelle - 1 && !voisinDroite)) i = Math.min(CHROME.length - 1, i + 1);
          out.push({ x, y: py, couleur: CHROME[i] });
        }
      }
    }
  });
  return out;
}

export function construireLogo(w: number): Logo {
  const lettres = [...ligne('INFINITE', 4, 74, w), ...ligne('MEGA STARS', 3, 112, w)];
  const occupes = new Set(lettres.map((p) => p.y * 10000 + p.x));
  const ombre: PixelDeLogo[] = [];
  for (const p of lettres) {
    const k = (p.y + 2) * 10000 + (p.x + 2);
    if (!occupes.has(k)) ombre.push({ x: p.x + 2, y: p.y + 2, couleur: OMBRE });
  }
  return { lettres, ombre, estLettre: (x, y) => occupes.has(y * 10000 + x) };
}

/**
 * L'éclat de lumière qui balaie les lettres en diagonale, comme sur les logos des jeux Cinemaware ou Silmarils
 * de l'époque (l'effet, pas leurs logos). Rend la couleur de l'éclat sur ce pixel, ou null.
 * `avancee` va de 0 (l'éclat n'est pas entré) à 1 (il est sorti).
 */
export function eclat(x: number, y: number, avancee: number): string | null {
  if (avancee <= 0 || avancee >= 1) return null;
  const position = -60 + avancee * 480;
  const d = x + y * 0.7 - position;
  if (d >= 0 && d < 5) return '#eeeeff';
  if (d >= 5 && d < 9) return '#9988dd';
  return null;
}
