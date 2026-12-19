/**
 * Les carreaux de la fenêtre de l'écran d'ouverture, en pixels du jeu (image 320 × 256).
 * Depuis la vue faite avec Canva, le bois de la fenêtre est dessiné par le jeu autour de ces carreaux (cadre.ts) :
 * ils ne dépendent plus de l'image. Relevés à l'origine sur la fenêtre faite avec Gemini.
 * De chaque côté, deux colonnes et quatre rangées ; au centre, un seul grand carreau, du haut en bas.
 * `ordre` : le givre quitte les carreaux dans cet ordre (0 d'abord), du centre vers les bords.
 */
export interface Carreau {
  x: number;
  y: number;
  w: number;
  h: number;
  ordre: number;
}

/** Les quatre rangées des blocs de côté : haut et hauteur. */
export const RANGEES = [
  { y: 8, h: 38 },
  { y: 52, h: 40 },
  { y: 98, h: 102 },
  { y: 207, h: 41 },
] as const;

/** Une colonne de quatre carreaux. `pres` : la colonne touche le grand carreau (elle dégivre plus tôt). */
function colonne(x: number, w: number, pres: boolean, ordreForce?: number): Carreau[] {
  return RANGEES.map((r, i) => {
    const milieu = i === 1 || i === 2;
    return { x, y: r.y, w, h: r.h, ordre: ordreForce ?? (pres ? 1 : 2) + (milieu ? 0 : 1) };
  });
}

/** Le grand carreau du centre : la cascade, le sapin suspendu et le pont. */
export const CARREAU_CENTRAL: Carreau = { x: 90, y: 8, w: 140, h: 240, ordre: 0 };

export const CARREAUX: readonly Carreau[] = [
  ...colonne(1, 32, false),
  ...colonne(39, 36, true),
  CARREAU_CENTRAL,
  ...colonne(245, 36, true),
  ...colonne(287, 33, false),
];

/** Carreaux ajoutés dans les bandes latérales pour le 16/9 (coordonnées écran W × H). */
export function carreauxDesCotes(largeur: number): readonly Carreau[] {
  if (largeur <= 320) return [];
  const ox = Math.floor((largeur - 320) / 2);
  const g1 = Math.max(2, Math.floor((ox - 10) / 2));
  const gx2 = g1 + 6;
  const g2 = Math.max(1, ox - 6 - gx2);
  const dx1 = ox + 320 + 6;
  const d1 = g2;
  const dx2 = dx1 + d1 + 6;
  const d2 = Math.max(1, largeur - 2 - dx2);
  return [
    ...colonne(2, g1, false, 3),
    ...colonne(gx2, g2, false, 3),
    ...colonne(dx1, d1, false, 3),
    ...colonne(dx2, d2, false, 3),
  ];
}

export function dansRect(r: { x: number; y: number; w: number; h: number }, x: number, y: number): boolean {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export const ORDRE_MAX = Math.max(...CARREAUX.map((c) => c.ordre));
