// Outils des tests : compter les couleurs d'une image d'écran, ligne par ligne (règle des 32 couleurs avec le copper).

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** Les couleurs de chaque ligne d'un tampon RGBA (pixels opaques seulement). */
export function couleursParLigne(rgba: ArrayLike<number>, largeur: number, hauteur: number): Set<string>[] {
  const lignes: Set<string>[] = [];
  for (let y = 0; y < hauteur; y++) {
    const s = new Set<string>();
    for (let x = 0; x < largeur; x++) {
      const i = (y * largeur + x) * 4;
      if (rgba[i + 3]) s.add(hex(rgba[i], rgba[i + 1], rgba[i + 2]));
    }
    lignes.push(s);
  }
  return lignes;
}

/** Le plus grand nombre de couleurs sur une même ligne. */
export function maxCouleursParLigne(rgba: ArrayLike<number>, largeur: number, hauteur: number): number {
  return Math.max(...couleursParLigne(rgba, largeur, hauteur).map((s) => s.size));
}

/** Toutes les couleurs de l'image. */
export function toutesLesCouleurs(rgba: ArrayLike<number>, largeur: number, hauteur: number): Set<string> {
  const s = new Set<string>();
  for (const l of couleursParLigne(rgba, largeur, hauteur)) for (const c of l) s.add(c);
  return s;
}
