import { CELL_H, CELL_W, FONT_CHARS, pointsDuGlyphe } from '../gfx/glyphs.ts';

/**
 * Les lettres du générique (assets/generique/README.md, « Les lettres ») : le style des intros de l'Amiga, en plus lisible.
 *
 * - Les petites : la police du jeu, 5 × 7, d'une teinte, avec une ombre d'un pixel. Pour les rôles, les précisions, les crédits.
 * - Les grandes : la même police agrandie deux fois, ses diagonales adoucies (l'agrandissement « Scale2x » des émulateurs),
 *   remplie d'un dégradé chromé (le ciel en haut, l'or en bas, comme les logos des intros), cernée de nuit, avec une ombre portée.
 *   Pour les noms. Rien n'ondule et rien ne rebondit : on les lit.
 */

/** Une bande d'image où l'on écrit : des pixels RGBA (alpha 0 : rien), et la marque des lettres chromées pour le reflet qui passe. */
export interface Bande {
  readonly largeur: number;
  readonly hauteur: number;
  readonly rgba: Uint8ClampedArray;
  /** 1 sur le corps des grandes lettres : le reflet ne passe que là. */
  readonly chrome: Uint8Array;
}

export function bande(largeur: number, hauteur: number): Bande {
  return { largeur, hauteur, rgba: new Uint8ClampedArray(largeur * hauteur * 4), chrome: new Uint8Array(largeur * hauteur) };
}

export type Teinte = readonly [number, number, number];

function poser(b: Bande, x: number, y: number, c: Teinte): void {
  if (x < 0 || y < 0 || x >= b.largeur || y >= b.hauteur) return;
  const o = (y * b.largeur + x) * 4;
  b.rgba[o] = c[0];
  b.rgba[o + 1] = c[1];
  b.rgba[o + 2] = c[2];
  b.rgba[o + 3] = 255;
}

const CONNUES = new Set(FONT_CHARS);

/** Met un texte au format de la police (comme `fitText`, sans Phaser) : capitales, guillemets droits, rien d'inconnu. */
export function fitText(texte: string): string {
  let sortie = '';
  for (const ch of normaliser(texte)) sortie += CONNUES.has(ch) ? ch : ' ';
  return sortie;
}

/** Les lettres d'un texte que la police n'a pas (elles deviendraient des blancs) : les tests vérifient qu'il n'y en a aucune. */
export function inconnues(texte: string): string[] {
  return [...normaliser(texte)].filter((ch) => ch !== ' ' && !CONNUES.has(ch));
}

/** Capitales, guillemets droits, tirets courts. */
function normaliser(texte: string): string {
  return texte
    .replace(/[’‘]/g, "'")
    .replace(/«\s*/g, '"')
    .replace(/\s*»/g, '"')
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[\u00a0\u202f]/g, ' ')
    .toUpperCase()
    .replace(/Œ/g, 'OE')
    .replace(/Æ/g, 'AE');
}

// ---------------------------------------------------------------- les petites lettres

/** D'une lettre à la suivante, et d'une ligne à la suivante, en petites lettres. */
export const AVANCE_PETITE = CELL_W;
export const LIGNE_PETITE = 11;

export function largeurPetite(texte: string): number {
  return fitText(texte).length * AVANCE_PETITE - 1;
}

/** Écrit une ligne en petites lettres ; (x, y) est le haut de la case (les accents y tiennent). */
export function ecrirePetit(b: Bande, texte: string, x: number, y: number, teinte: Teinte, ombre: Teinte): void {
  const ligne = fitText(texte);
  for (const passe of [0, 1]) {
    for (let i = 0; i < ligne.length; i++) {
      const p = pointsDuGlyphe(ligne.charCodeAt(i));
      for (let k = 0; k < p.length; k += 2) {
        if (passe === 0) poser(b, x + i * AVANCE_PETITE + p[k] + 1, y + p[k + 1] + 1, ombre);
        else poser(b, x + i * AVANCE_PETITE + p[k], y + p[k + 1], teinte);
      }
    }
  }
}

// ---------------------------------------------------------------- les grandes lettres

/** La case d'une grande lettre : celle de la police, deux fois plus grande. */
export const CASE_L = CELL_W * 2;
export const CASE_H = CELL_H * 2;
/** D'une grande lettre à la suivante : la lettre fait 10 de large ; un pixel d'écart, que les contours se partagent. */
export const AVANCE_GRANDE = 11;
/** D'une ligne de grandes lettres à la suivante. */
export const LIGNE_GRANDE = 20;
/** Le haut du corps des lettres dans la case (au-dessus : les accents). */
export const HAUT_DU_CORPS = 6;

/** Les grandes lettres déjà faites, par code de caractère : 12 × 24, 1 où la lettre est pleine. */
const GRANDES = new Map<number, Uint8Array>();

/** La lettre agrandie deux fois, ses diagonales adoucies (d'après Scale2x : un coin vide prend la teinte de ses deux voisins s'ils sont pleins). */
export function grandeLettre(code: number): Uint8Array {
  let g = GRANDES.get(code);
  if (g) return g;
  const petite = new Uint8Array(CELL_W * CELL_H);
  const p = pointsDuGlyphe(code);
  for (let k = 0; k < p.length; k += 2) petite[p[k + 1] * CELL_W + p[k]] = 1;
  const lire = (x: number, y: number) => (x < 0 || y < 0 || x >= CELL_W || y >= CELL_H ? 0 : petite[y * CELL_W + x]);
  g = new Uint8Array(CASE_L * CASE_H);
  for (let y = 0; y < CELL_H; y++)
    for (let x = 0; x < CELL_W; x++) {
      const P = lire(x, y);
      const A = lire(x, y - 1);
      const B = lire(x + 1, y);
      const C = lire(x - 1, y);
      const D = lire(x, y + 1);
      // Seulement pour remplir : un coin vide entre deux voisins pleins se remplit, un coin plein ne se creuse jamais
      // (sinon le D, aux coins carrés, devient un O).
      const e0 = P || (C === A && C !== D && A !== B ? A : 0);
      const e1 = P || (A === B && A !== C && B !== D ? B : 0);
      const e2 = P || (D === C && D !== B && C !== A ? C : 0);
      const e3 = P || (B === D && B !== A && D !== C ? D : 0);
      g[2 * y * CASE_L + 2 * x] = e0;
      g[2 * y * CASE_L + 2 * x + 1] = e1;
      g[(2 * y + 1) * CASE_L + 2 * x] = e2;
      g[(2 * y + 1) * CASE_L + 2 * x + 1] = e3;
    }
  GRANDES.set(code, g);
  return g;
}

/** Les teintes d'une grande lettre : une par ligne de sa case (le dégradé), le contour, l'ombre. */
export interface Chrome {
  readonly degrade: readonly Teinte[];
  readonly contour: Teinte;
  readonly ombre: Teinte;
}

function hex(h: string): Teinte {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Un dégradé de 24 lignes : les accents, puis le corps de la lettre (lignes 6 à 19), puis la cédille. */
function degrade(accents: string, corps: readonly string[], cedille: string): Teinte[] {
  const t: Teinte[] = [];
  for (let y = 0; y < CASE_H; y++) {
    if (y < HAUT_DU_CORPS) t.push(hex(accents));
    else if (y < HAUT_DU_CORPS + corps.length) t.push(hex(corps[y - HAUT_DU_CORPS]));
    else t.push(hex(cedille));
  }
  return t;
}

/** Les quatre façons de remplir les grandes lettres, comparées sur le brouillon (`node --no-warnings scripts/brouillons-generique.ts`). */
export const CHROMES: Readonly<Record<'chrome' | 'or' | 'givre' | 'aube', Chrome>> = {
  /** Le chrome des logos d'intro : le ciel en haut, une ligne d'horizon, l'or en bas. */
  chrome: {
    degrade: degrade(
      '#eef4ff',
      ['#ffffff', '#f2f6ff', '#d8e6ff', '#b6ceff', '#8eaef5', '#6688e0', '#3a52b0', '#fff0b0', '#ffd978', '#f6bd4c', '#e9a034', '#d58226', '#bb661c', '#984c14'],
      '#984c14',
    ),
    contour: [16, 8, 30],
    ombre: [2, 2, 10],
  },
  /** L'or seul, du blanc doré à l'ambre : chaud, très lisible. */
  or: {
    degrade: degrade(
      '#fff6d0',
      ['#fffbe8', '#fff3c4', '#ffe9a0', '#ffde80', '#ffd266', '#fcc552', '#f6b744', '#efa83a', '#e69832', '#da882c', '#cc7826', '#bb6820', '#a8581a', '#944814'],
      '#944814',
    ),
    contour: [26, 10, 20],
    ombre: [2, 2, 10],
  },
  /** Le givre : du blanc au bleu de la nuit. */
  givre: {
    degrade: degrade(
      '#ffffff',
      ['#ffffff', '#f4f8ff', '#e6efff', '#d6e4ff', '#c4d8ff', '#b2cbfc', '#a0bdf6', '#8eaeee', '#7c9fe4', '#6a8fd8', '#5a7fcc', '#4c70be', '#4062ae', '#36569e'],
      '#36569e',
    ),
    contour: [8, 8, 34],
    ombre: [2, 2, 10],
  },
  /** L'aube : le rose du ciel du vol en haut, l'or du soleil en bas. */
  aube: {
    degrade: degrade(
      '#ffe8f0',
      ['#fff4f6', '#ffe2ea', '#ffccd8', '#ffb4c2', '#ff9eae', '#f88a9c', '#e8788e', '#ffe4a0', '#ffd27a', '#fcbc58', '#f4a644', '#e68e36', '#d4782c', '#bc6224'],
      '#bc6224',
    ),
    contour: [24, 8, 32],
    ombre: [2, 2, 10],
  },
};

/** Le remplissage retenu (le brouillon du 20 décembre 2026). */
export const CHROME = CHROMES.chrome;

/** La largeur d'une ligne de grandes lettres, contour compris. */
export function largeurGrande(texte: string): number {
  const n = fitText(texte).length;
  return n === 0 ? 0 : (n - 1) * AVANCE_GRANDE + 10 + 2;
}

/**
 * Écrit une ligne en grandes lettres. (x, y) : le coin haut gauche du contour de la première case.
 * Trois passes sur toute la ligne (l'ombre, le contour, le corps), pour que le contour d'une lettre ne mange pas sa voisine.
 */
export function ecrireGrand(b: Bande, texte: string, x: number, y: number, c: Chrome = CHROME): void {
  const ligne = fitText(texte);
  const x0 = x + 1;
  const y0 = y + 1;
  const plein = (g: Uint8Array, gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < CASE_L && gy < CASE_H && g[gy * CASE_L + gx] === 1;
  const autour = (g: Uint8Array, gx: number, gy: number) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (plein(g, gx + dx, gy + dy)) return true;
    return false;
  };
  for (const passe of [0, 1, 2]) {
    for (let i = 0; i < ligne.length; i++) {
      const g = grandeLettre(ligne.charCodeAt(i));
      const ox = x0 + i * AVANCE_GRANDE;
      for (let gy = -1; gy <= CASE_H; gy++)
        for (let gx = -1; gx <= CASE_L; gx++) {
          if (passe === 0) {
            // L'ombre : la lettre et son contour, deux pixels plus bas, un plus à droite.
            if (autour(g, gx, gy)) poser(b, ox + gx + 1, y0 + gy + 2, c.ombre);
          } else if (passe === 1) {
            if (!plein(g, gx, gy) && autour(g, gx, gy)) poser(b, ox + gx, y0 + gy, c.contour);
          } else if (plein(g, gx, gy)) {
            poser(b, ox + gx, y0 + gy, c.degrade[gy]);
            const px = ox + gx;
            const py = y0 + gy;
            if (px >= 0 && py >= 0 && px < b.largeur && py < b.hauteur) b.chrome[py * b.largeur + px] = 1;
          }
        }
    }
  }
}

// ---------------------------------------------------------------- couper les lignes

/** Coupe un texte en lignes qui tiennent dans `max` pixels, entre les mots (un mot trop long reste seul sur sa ligne). */
export function couper(texte: string, max: number, largeur: (t: string) => number): string[] {
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of texte.split(' ').filter((m) => m.length > 0)) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (ligne && largeur(essai) > max) {
      lignes.push(ligne);
      ligne = mot;
    } else ligne = essai;
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}
