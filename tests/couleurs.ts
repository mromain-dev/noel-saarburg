// Outils des tests : compter les couleurs d'une image d'écran, ligne par ligne.
// La règle (4 décembre 2026) : le pixel art, 256 couleurs au plus par ligne (COULEURS_MAX) ;
// les effets calculés n'ont pas de limite. Un écran dont les effets dépassent compte son pixel art sans eux.
// Les couleurs sont comptées en nombres (0xrrggbb) : bien plus rapide que des textes, pour des dizaines d'images par test.

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Les couleurs de chaque ligne, en nombres 0xrrggbb (pixels opaques seulement). */
function couleursNumeriques(rgba: ArrayLike<number>, largeur: number, hauteur: number): Set<number>[] {
  const lignes: Set<number>[] = [];
  for (let y = 0; y < hauteur; y++) {
    const s = new Set<number>();
    for (let x = 0, i = y * largeur * 4; x < largeur; x++, i += 4) if (rgba[i + 3]) s.add((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]);
    lignes.push(s);
  }
  return lignes;
}

/** Les couleurs de chaque ligne d'un tampon RGBA (pixels opaques seulement). */
export function couleursParLigne(rgba: ArrayLike<number>, largeur: number, hauteur: number): Set<string>[] {
  return couleursNumeriques(rgba, largeur, hauteur).map((s) => new Set([...s].map(hex)));
}

/** Le plus grand nombre de couleurs sur une même ligne. */
export function maxCouleursParLigne(rgba: ArrayLike<number>, largeur: number, hauteur: number): number {
  return Math.max(...couleursNumeriques(rgba, largeur, hauteur).map((s) => s.size));
}

/** Toutes les couleurs de l'image. */
export function toutesLesCouleurs(rgba: ArrayLike<number>, largeur: number, hauteur: number): Set<string> {
  const s = new Set<number>();
  for (const l of couleursNumeriques(rgba, largeur, hauteur)) for (const c of l) s.add(c);
  return new Set([...s].map(hex));
}

/** Limite de temps des tests qui dessinent beaucoup d'images : la machine de publication est plus lente. */
export const LONG = 60_000;
