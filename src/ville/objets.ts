/**
 * Les objets de la ville : leur nom, leur règle dans l'inventaire, leur icône de 24 × 24 (un lutin), où ils se trouvent.
 * Sans Phaser. Voir docs/ville.md.
 *
 * Les icônes viennent d'une planche faite avec Canva (assets/ville/icone-*.png, palette de la marche) ;
 * une icône qui manque est dessinée par code, avec la même palette (`iconeDessinee`).
 */

import type { Regles } from '../jeu/inventaire';
import { type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { bayer } from '../gfx/palette';
import { registreProche } from './facades';
import { HAUTEUR, LARGEUR, type Point, type TypeDeCase, caseEn } from './carte';

export type ObjetDeLaVille = 'lettre' | 'boule-de-neige' | 'piece' | 'saucisse' | 'cle';

/** Les objets, dans l'ordre de la planche d'icônes. */
export const OBJETS: readonly ObjetDeLaVille[] = ['lettre', 'boule-de-neige', 'piece', 'saucisse', 'cle'];

/** Le côté d'une icône, en pixels : celui d'une case de l'inventaire. */
export const COTE_D_ICONE = 24;

/** Six boules de neige au plus, dans les poches. */
export const BOULES_MAX = 6;

export interface FicheDObjet {
  /** Le nom, pour le journal (« la lettre »). */
  nom: string;
  /** Ce que dit le journal quand on le prend en main. */
  description: string;
  /** Où il se trouve. */
  ou: string;
}

export const FICHES: Readonly<Record<ObjetDeLaVille, FicheDObjet>> = {
  lettre: { nom: 'la lettre', description: 'La lettre de la bouteille. L’encre a coulé.', ou: 'dans l’inventaire dès le début' },
  'boule-de-neige': { nom: 'une boule de neige', description: 'Une boule de neige, bien tassée.', ou: 'les tas de neige, à volonté' },
  piece: { nom: 'une pièce', description: 'Une vieille pièce qui brille.', ou: 'le nid des corbeaux' },
  saucisse: { nom: 'une saucisse', description: 'Une saucisse encore tiède.', ou: 'chez la marchande, contre la pièce' },
  cle: { nom: 'une clé', description: 'Une grande clé de fer, lourde et froide.', ou: 'le fondeur, quand il a vu la lettre' },
};

/** Les règles de l'inventaire : la lettre ne sort jamais ; les boules de neige s'empilent jusqu'à six. */
export const REGLES: Regles = {
  lettre: { max: 1, garde: true },
  'boule-de-neige': { max: BOULES_MAX },
  piece: { max: 1 },
  saucisse: { max: 1 },
  cle: { max: 1 },
};

/** Les cases d'un type, lues sur la carte. */
function casesDuType(type: TypeDeCase): Point[] {
  const cases: Point[] = [];
  for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) if (caseEn(x, y) === type) cases.push({ x, y });
  return cases;
}

/** Les tas de neige de la carte (le signe `*`) : on se met devant pour faire des boules. */
export const TAS_DE_NEIGE: readonly Point[] = casesDuType('tas-de-neige');

/** Le nid des corbeaux (le signe `N`), dans le mur au bout de la rue haute. Il garde la pièce. */
export const NID: Readonly<Point> = casesDuType('nid')[0];

/** Le nom de l'image de l'icône, dans assets/ville/. */
export const imageDeLIcone = (objet: ObjetDeLaVille) => `icone-${objet}` as const;
export type NomDIcone = ReturnType<typeof imageDeLIcone>;
export const ICONES: readonly NomDIcone[] = OBJETS.map(imageDeLIcone);

// ---------- Les icônes dessinées par code, en attendant leur image ----------

/** Les dessins, en caractères : chaque signe, une teinte (le point : transparent). */
const DESSINS_D_ICONES: Readonly<Record<ObjetDeLaVille, { teintes: Record<string, string>; lignes: string[] }>> = {
  lettre: {
    teintes: { k: '#111122', p: '#eeeeff', o: '#bbbbdd', b: '#3355cc', t: '#6a5aa6' },
    lignes: [
      '........................',
      '........................',
      '........................',
      '..kkkkkkkkkkkkkkkkkkkk..',
      '..kppppppppppppppppppk..',
      '..kpbbbbbpbbbbbbpbbbpk..',
      '..kppppppppppppppppppk..',
      '..kpbbbpbbbbbbpbbbbppk..',
      '..kppppppppppppppppppk..',
      '..kpbbbbbbpbbbbbpbbppk..',
      '..kppppppppppppppppppk..',
      '..koooooooooooooooooook..',
      '..kppppppppppppppppppk..',
      '..kpbbbbpbbbbbpbbbbbpk..',
      '..kppppppppppppppppppk..',
      '..kpbbbbbbbpbbbbppppppk.',
      '..kppppppppppppptttttpk.',
      '..kpppppppppppptttttttk.',
      '..kppppppppppppptttttpk.',
      '..kkkkkkkkkkkkkkkkkkkkk.',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  'boule-de-neige': {
    teintes: { k: '#111122', n: '#eeeeff', o: '#99aadd', s: '#6a5aa6' },
    lignes: [
      '........................',
      '........................',
      '........................',
      '........................',
      '.........kkkkkk.........',
      '.......kknnnnnnkk.......',
      '......knnnnnnnnnnk......',
      '.....knnnnnnnnnnnok.....',
      '....knnnnnnnnnnnnnok....',
      '....knnnnnnnnnnnnnok....',
      '...knnnnnnnnnnnnnnook...',
      '...knnnnnnnnnnnnnnook...',
      '...knnnnnnnnnnnnnooook..',
      '...knnnnnnnnnnnnoooosk..',
      '....knnnnnnnnnoooooosk..',
      '....knnnnnnnooooooossk..',
      '.....knnnoooooooosssk...',
      '......koooooooossssk....',
      '.......kkooossssskk.....',
      '.........kkkkkkkk.......',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  piece: {
    teintes: { k: '#111122', o: '#ffcc44', c: '#ffee99', s: '#aa7722' },
    lignes: [
      '........................',
      '........................',
      '........................',
      '........................',
      '.........kkkkkk.........',
      '.......kkooooookk.......',
      '......kocccooooosk......',
      '.....kocooooooooosk.....',
      '....kocoooossoooooosk...',
      '....kcooossoosoooosk....',
      '...kcoooosooooosooosk...',
      '...kcooooosssssooooosk..',
      '...kcoooooooooosoooosk..',
      '...kcoooossoooosoooosk..',
      '....koooooossssoooosk...',
      '....kooooooooooooossk...',
      '.....koooooooooosssk....',
      '......kooooooossssk.....',
      '.......kksssssssskk.....',
      '.........kkkkkkkk.......',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  saucisse: {
    teintes: { k: '#111122', r: '#dd5577', c: '#ffaabb', s: '#882244' },
    lignes: [
      '........................',
      '........................',
      '........................',
      '........................',
      '.................kk.....',
      '...............kkrrk....',
      '.............kkrcrrsk...',
      '............krccrrrsk...',
      '...........krcrrrrsk....',
      '..........krcrrrrrsk....',
      '.........krcrrrrrsk.....',
      '........krcrrrrrsk......',
      '.......krcrrrrrsk.......',
      '......krcrrrrrsk........',
      '.....krcrrrrrsk.........',
      '....krcrrrrrsk..........',
      '...krcrrrrssk...........',
      '...krrrrsssk............',
      '....ksssskk.............',
      '.....kkkk...............',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
  cle: {
    teintes: { k: '#111122', f: '#5a5a70', c: '#8a86b6' },
    lignes: [
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '....kkkkk...............',
      '...kcfffck..............',
      '..kcfkkkfck.............',
      '..kfk...kfkkkkkkkkkkkk..',
      '..kfk...kfcccccccccccfk.',
      '..kfk...kffffffffffffk..',
      '..kfk...kfkkkkkkfkkfk...',
      '..kcfkkkfck.....kfkkfk..',
      '...kcfffck......kffkk...',
      '....kkkkk........kk.....',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  },
};

/** L'icône d'un objet, dessinée par code avec les couleurs de la palette (24 × 24, fond transparent). */
export function iconeDessinee(objet: ObjetDeLaVille, palette: readonly string[]): ImageIndexee {
  const { teintes, lignes } = DESSINS_D_ICONES[objet];
  const registres = new Uint8Array(COTE_D_ICONE * COTE_D_ICONE).fill(TRANSPARENT);
  const cache = new Map<string, number>();
  for (let y = 0; y < COTE_D_ICONE; y++) {
    for (let x = 0; x < COTE_D_ICONE; x++) {
      const s = lignes[y]?.[x] ?? '.';
      const hex = teintes[s];
      if (!hex) continue;
      // Un peu de tramage sur les grands aplats du papier et de la neige.
      const teinte = (s === 'p' || s === 'n') && bayer(x, y) < 0.12 ? '#ccccee' : hex;
      if (!cache.has(teinte)) cache.set(teinte, registreProche(palette, teinte));
      registres[y * COTE_D_ICONE + x] = cache.get(teinte)!;
    }
  }
  return { largeur: COTE_D_ICONE, hauteur: COTE_D_ICONE, registres, palette };
}
