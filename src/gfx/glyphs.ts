/**
 * Les lettres de la police du jeu, 5 × 7 pixels, avec les accents du français.
 * Données pures, sans Phaser : le jeu (src/gfx/font.ts) et la police de la page du classement
 * (scripts/pixel-font.ts) les partagent.
 * Chaque case fait 6 × 12 pixels : 2 lignes pour les accents et 1 d'écart, 7 pour la lettre, 2 pour la cédille.
 */

export const CELL_W = 6;
export const CELL_H = 12;
/** Décalage vertical entre le haut de la case et le haut de la lettre. */
export const GLYPH_TOP = 3;

export const G: Record<string, string> = {
  A: '.###. #...# #...# ##### #...# #...# #...#',
  B: '####. #...# #...# ####. #...# #...# ####.',
  C: '.###. #...# #.... #.... #.... #...# .###.',
  D: '####. #...# #...# #...# #...# #...# ####.',
  E: '##### #.... #.... ####. #.... #.... #####',
  F: '##### #.... #.... ####. #.... #.... #....',
  G: '.###. #...# #.... #.### #...# #...# .###.',
  H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.',
  J: '..### ...#. ...#. ...#. ...#. #..#. .##..',
  K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#',
  L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#',
  N: '#...# #...# ##..# #.#.# #..## #...# #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.',
  P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#',
  R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.#### #.... #.... .###. ....# ....# ####.',
  T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.',
  V: '#...# #...# #...# #...# #...# .#.#. ..#..',
  W: '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.',
  X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
  Z: '##### ....# ...#. ..#.. .#... #.... #####',
  '0': '.###. #...# #..## #.#.# ##..# #...# .###.',
  '1': '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
  '2': '.###. #...# ....# ...#. ..#.. .#... #####',
  '3': '##### ...#. ..#.. ...#. ....# #...# .###.',
  '4': '...#. ..##. .#.#. #..#. ##### ...#. ...#.',
  '5': '##### #.... ####. ....# ....# #...# .###.',
  '6': '..##. .#... #.... ####. #...# #...# .###.',
  '7': '##### ....# ...#. ..#.. .#... .#... .#...',
  '8': '.###. #...# #...# .###. #...# #...# .###.',
  '9': '.###. #...# #...# .#### ....# ...#. .##..',
  ' ': '..... ..... ..... ..... ..... ..... .....',
  '.': '..... ..... ..... ..... ..... .##.. .##..',
  ',': '..... ..... ..... ..... .##.. ..#.. .#...',
  ':': '..... .##.. .##.. ..... .##.. .##.. .....',
  ';': '..... .##.. .##.. ..... .##.. ..#.. .#...',
  '!': '..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..',
  '?': '.###. #...# ....# ...#. ..#.. ..... ..#..',
  "'": '..#.. ..#.. .#... ..... ..... ..... .....',
  '"': '.#.#. .#.#. ..... ..... ..... ..... .....',
  '-': '..... ..... ..... .###. ..... ..... .....',
  '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....',
  '=': '..... ..... ##### ..... ##### ..... .....',
  '%': '##... ##..# ...#. ..#.. .#... #..## ...##',
  '#': '.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.',
  '/': '..... ....# ...#. ..#.. .#... #.... .....',
  '(': '...#. ..#.. .#... .#... .#... ..#.. ...#.',
  ')': '.#... ..#.. ...#. ...#. ...#. ..#.. .#...',
  '[': '.###. .#... .#... .#... .#... .#... .###.',
  ']': '.###. ...#. ...#. ...#. ...#. ...#. .###.',
  '<': '...#. ..#.. .#... #.... .#... ..#.. ...#.',
  '>': '.#... ..#.. ...#. ....# ...#. ..#.. .#...',
  '×': '..... #...# .#.#. ..#.. .#.#. #...# .....',
  '_': '..... ..... ..... ..... ..... ..... #####',
  '·': '..... ..... ..... .##.. .##.. ..... .....',
  '▲': '..... ..#.. .###. ##### ..... ..... .....',
  '▼': '..... ..... ##### .###. ..#.. ..... .....',
  '♦': '..#.. .###. ##### .###. ..#.. ..... .....',
};

export const ACCENTS: Record<string, [string, string]> = {
  acute: ['...#.', '..#..'],
  grave: ['.#...', '..#..'],
  circ: ['..#..', '.#.#.'],
  diaer: ['.....', '.#.#.'],
};

export const ACCENTED: Record<string, [string, keyof typeof ACCENTS]> = {
  É: ['E', 'acute'],
  È: ['E', 'grave'],
  Ê: ['E', 'circ'],
  Ë: ['E', 'diaer'],
  À: ['A', 'grave'],
  Â: ['A', 'circ'],
  Î: ['I', 'circ'],
  Ï: ['I', 'diaer'],
  Ô: ['O', 'circ'],
  Û: ['U', 'circ'],
  Ù: ['U', 'grave'],
  Ü: ['U', 'diaer'],
};

export const CEDILLA = ['..#..', '.#...'];

export const FONT_CHARS = [...Object.keys(G), ...Object.keys(ACCENTED), 'Ç'].join('');

/** Les pixels allumés d'une lettre, en (colonne, ligne) dans sa case de 6 × 12. */
export function glyphPixels(ch: string): [number, number][] {
  const out: [number, number][] = [];
  const add = (rows: readonly string[], dy: number) =>
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '#') out.push([x, y + dy]);
    });
  if (G[ch]) {
    add(G[ch].split(' '), GLYPH_TOP);
  } else if (ACCENTED[ch]) {
    const [base, accent] = ACCENTED[ch];
    add(ACCENTS[accent], 0);
    add(G[base].split(' '), GLYPH_TOP);
  } else if (ch === 'Ç') {
    add(G.C.split(' '), GLYPH_TOP);
    add(CEDILLA, GLYPH_TOP + 7);
  }
  return out;
}

/** Les points des lettres déjà demandées, par code de caractère (`pointsDuGlyphe`). */
const POINTS = new Map<number, Int8Array>();

/**
 * Les pixels allumés du caractère de code `code`, mis en capitale, à plat : x, y, x, y… dans l'ordre de `glyphPixels`.
 * Faits une fois par caractère, puis gardés : un écran qui écrit à chaque image ne jette rien.
 */
export function pointsDuGlyphe(code: number): Int8Array {
  let p = POINTS.get(code);
  if (!p) {
    const points = glyphPixels(String.fromCharCode(code).toUpperCase());
    p = new Int8Array(points.length * 2);
    points.forEach(([x, y], i) => {
      p![2 * i] = x;
      p![2 * i + 1] = y;
    });
    POINTS.set(code, p);
  }
  return p;
}
