/**
 * Les carreaux de la fenêtre de l'écran d'ouverture, en pixels du jeu (image 320 × 256).
 * Relevés sur assets/ouverture/saarburg.png : à reprendre si l'image change.
 * `ordre` : le givre quitte les carreaux dans cet ordre (0 d'abord), du centre vers les bords.
 */
export interface Carreau {
  x: number;
  y: number;
  w: number;
  h: number;
  ordre: number;
}

export const CARREAUX: readonly Carreau[] = [
  // Bloc de gauche : deux colonnes, trois rangées.
  { x: 3, y: 10, w: 46, h: 62, ordre: 3 },
  { x: 54, y: 10, w: 46, h: 62, ordre: 2 },
  { x: 3, y: 81, w: 46, h: 90, ordre: 2 },
  { x: 54, y: 81, w: 46, h: 90, ordre: 1 },
  { x: 3, y: 175, w: 46, h: 67, ordre: 3 },
  { x: 54, y: 175, w: 46, h: 67, ordre: 2 },
  // Le grand carreau du centre, et celui du dessous.
  { x: 112, y: 10, w: 96, h: 161, ordre: 0 },
  { x: 112, y: 175, w: 96, h: 67, ordre: 1 },
  // Bloc de droite.
  { x: 220, y: 10, w: 46, h: 62, ordre: 2 },
  { x: 271, y: 10, w: 46, h: 62, ordre: 3 },
  { x: 220, y: 81, w: 46, h: 90, ordre: 1 },
  { x: 271, y: 81, w: 46, h: 90, ordre: 2 },
  { x: 220, y: 175, w: 46, h: 67, ordre: 2 },
  { x: 271, y: 175, w: 46, h: 67, ordre: 3 },
];

/**
 * Zone occupée par le garçon dans l'image actuelle. Tant que le décor « sans l'enfant » n'existe pas,
 * la neige n'y tombe pas, pour ne pas passer devant lui. À retirer avec le décor vide.
 */
export const GARCON = { x: 40, y: 100, w: 122, h: 156 } as const;

export function dansRect(r: { x: number; y: number; w: number; h: number }, x: number, y: number): boolean {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export const ORDRE_MAX = Math.max(...CARREAUX.map((c) => c.ordre));
