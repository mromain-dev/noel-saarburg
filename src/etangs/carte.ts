/**
 * La carte des étangs gelés en isométrique (docs/etangs.md), version de Noël : trois tableaux de 12 × 10 cases,
 * reliés par des chenaux, comme les tableaux d'un monde qu'on explore. Sans Phaser.
 *
 * - 0 : le petit étang (3 étoiles) : glisser, virer, monter sur la berge par une rampe de neige ;
 * - 1 : le grand étang (5 étoiles) : une île, une terrasse et son toboggan de glace, un tremplin ;
 * - 2 : l'étang de la lune (5 étoiles en cercle) : un ponton de bois d'où l'on saute sur la glace.
 *
 * Chaque tableau est écrit en texte, une rangée par ligne, une case par mot :
 * une lettre pour la matière (G glace, N neige, B bois, P pierre), un chiffre pour le niveau,
 * et, pour une pente, la direction où elle monte (ne, se, so, no : vers le haut à droite, le bas à droite,
 * le bas à gauche, le haut à gauche de l'écran), du niveau écrit au suivant. « G0no » : une pente de glace
 * qui monte du niveau 0 au niveau 1 vers le haut à gauche.
 *
 * Les tableaux sont posés dans un seul monde (`ox`, `oy`, en cases) : on passe de l'un à l'autre en glissant
 * par-dessus leur bord commun, là où les cases se touchent. Ailleurs, le bord du tableau ne se passe pas.
 */

import { COLONNES, RANGEES } from './iso';

export type Matiere = 'glace' | 'neige' | 'bois' | 'pierre';

/** 0 : plat ; sinon, la direction où la case monte : 1 vers −y (ne), 2 vers +x (se), 3 vers +y (so), 4 vers −x (no). */
export type Pente = 0 | 1 | 2 | 3 | 4;

export interface Case {
  matiere: Matiere;
  /** Le niveau du bas de la case (d'une pente : son bas). */
  niveau: number;
  pente: Pente;
  /** Un objet du décor y est posé : la case ne se traverse pas. */
  bloquee: boolean;
}

export type NomDeDecor =
  | 'sapin-petit'
  | 'sapin-grand'
  | 'bouleau'
  | 'sapins-duo'
  | 'congere-ronde'
  | 'congere-longue'
  | 'buisson'
  | 'rocher'
  | 'souche'
  | 'bonhomme'
  | 'luge'
  | 'buches'
  /** Un poteau et sa lanterne allumée : une lueur chaude sur la berge, près des chenaux. */
  | 'lanterne';

/** Un objet du décor, posé au milieu de sa case. */
export interface Decor {
  nom: NomDeDecor;
  x: number;
  y: number;
}

export type NomDEtang = 'petit' | 'grand' | 'lune';

export interface Tableau {
  index: number;
  nom: NomDEtang;
  titre: string;
  /** Où le tableau est posé dans le monde, en cases. */
  ox: number;
  oy: number;
  /** COLONNES × RANGEES cases, rangée par rangée. */
  cases: Case[];
  decor: Decor[];
  /** Les étoiles du tableau, au milieu d'une case (coordonnées du tableau). */
  etoiles: readonly (readonly [number, number])[];
  /** Le chemin de Peter sur la berge (coordonnées du tableau) : il le suit pour rester près de l'enfant. */
  chemin: readonly (readonly [number, number])[];
}

/** Ce qui est au-dessus de tout : hors des tableaux, ou une case bloquée. */
export const MUR = 1000;

/** Les directions de pente, telles qu'écrites dans la carte. */
const PENTES: Record<string, Pente> = { ne: 1, se: 2, so: 3, no: 4 };
const MATIERES: Record<string, Matiere> = { G: 'glace', N: 'neige', B: 'bois', P: 'pierre' };

/** Lit une rangée de cases écrites en texte. */
function lireCases(rangees: readonly string[]): Case[] {
  if (rangees.length !== RANGEES) throw new Error(`un tableau a ${RANGEES} rangées, pas ${rangees.length}`);
  const cases: Case[] = [];
  for (const rangee of rangees) {
    const mots = rangee.trim().split(/\s+/);
    if (mots.length !== COLONNES) throw new Error(`une rangée a ${COLONNES} cases, pas ${mots.length} : « ${rangee} »`);
    for (const mot of mots) {
      const m = /^([GNBP])(\d)(ne|se|so|no)?$/.exec(mot);
      if (!m) throw new Error(`case illisible : « ${mot} »`);
      cases.push({ matiere: MATIERES[m[1]], niveau: Number(m[2]), pente: m[3] ? PENTES[m[3]] : 0, bloquee: false });
    }
  }
  return cases;
}

interface Plan {
  nom: NomDEtang;
  titre: string;
  ox: number;
  oy: number;
  rangees: readonly string[];
  decor: readonly (readonly [NomDeDecor, number, number])[];
  etoiles: readonly (readonly [number, number])[];
  chemin: readonly (readonly [number, number])[];
}

/** Les trois tableaux. Une rangée par ligne, de y = 0 (en haut à droite) à y = 9 (en bas à gauche). */
const PLANS: readonly Plan[] = [
  {
    nom: 'petit',
    titre: 'Le petit étang',
    ox: 0,
    oy: 0,
    rangees: [
      'N2 N2 N2 N2 N2 N2 N2 N2 N2 N2 N2 N2',
      'N2 N1 N1 N1 N1 N1 N1 N1 N1 N1 N1 N2',
      'N1 N1 N1 G0 G0 G0 G0 G0 G0 N1 N1 N1',
      'N1 N1 G0 G0 G0 G0 G0 G0 G0 G0 N1 N1',
      'N1 G0 G0 G0 G0 G0 G0 G0 G0 G0 G0 G0',
      'N1 N0no G0 G0 G0 G0 G0 G0 G0 G0 G0 G0',
      'N1 G0 G0 G0 G0 G0 G0 G0 G0 G0 N1 N1',
      'N1 N1 G0 G0 G0 G0 G0 G0 G0 N1 N1 N1',
      'N1 N1 N1 G0 G0 G0 G0 G0 N1 N1 N1 N1',
      'N1 N1 N1 N1 N1 N1 N1 N1 N1 N1 N1 N1',
    ],
    decor: [
      ['sapin-grand', 0, 0],
      ['sapins-duo', 2, 0],
      ['sapin-petit', 4, 0],
      ['bouleau', 6, 0],
      ['sapin-grand', 8, 0],
      ['sapin-petit', 10, 0],
      ['sapins-duo', 11, 1],
      ['sapin-petit', 0, 1],
      ['bouleau', 0, 7],
      ['sapin-petit', 0, 9],
      ['rocher', 3, 9],
      ['congere-ronde', 7, 9],
      ['buisson', 11, 8],
      ['congere-longue', 11, 6],
      ['bonhomme', 10, 8],
      ['luge', 1, 8],
      ['souche', 9, 9],
      ['lanterne', 11, 3],
    ],
    etoiles: [
      [4.5, 3.5],
      [7.5, 6.5],
      [0.5, 2.5],
    ],
    chemin: [
      [1.5, 1.5],
      [10.5, 1.5],
    ],
  },
  {
    nom: 'grand',
    titre: 'Le grand étang',
    ox: COLONNES,
    oy: 0,
    rangees: [
      'N2 N2 N2 N2 N2 N2 N2 N2 G0 G0 N2 N2',
      'N2 N2 N2 G1no G0no G0 G0 G0 G0 G0 N1 N2',
      'N2 N2 N2 G1no G0no G0 G0 G0 G0 G0 N1 N1',
      'N1 N1 G0 G0 G0 G0 G0 G0 G0 G0 N1 N1',
      'G0 G0 G0 G0 G0 G0 G0 G0 G0 G0 N1 N1',
      'G0 G0 G0 G0no G0 G0 N1 N1 G0 G0 N1 N1',
      'N1 G0 G0 G0no G0 G0 N1 N1 G0 G0 N1 N1',
      'N1 G0 G0 G0 G0 G0 N0ne G0 G0 G0 N1 N1',
      'N1 N1 G0 G0 G0 G0 G0 G0 G0 G0 N1 N1',
      'N1 N1 N1 N1 N1 N1 N1 N1 N1 N1 N1 N1',
    ],
    decor: [
      ['sapin-grand', 0, 0],
      ['sapins-duo', 3, 0],
      ['sapin-petit', 5, 0],
      ['bouleau', 7, 0],
      ['sapin-grand', 11, 0],
      ['sapin-petit', 0, 2],
      ['sapin-grand', 7, 5],
      ['sapin-petit', 11, 3],
      ['bouleau', 11, 6],
      ['sapin-petit', 0, 9],
      ['rocher', 4, 9],
      ['buisson', 8, 9],
      ['congere-ronde', 11, 9],
      ['bonhomme', 2, 9],
      ['souche', 6, 9],
      ['buches', 11, 8],
      ['lanterne', 10, 0],
      ['lanterne', 0, 6],
    ],
    etoiles: [
      [1.5, 1.5],
      [6.5, 5.5],
      [9.5, 3.5],
      [8.5, 8.5],
      [2.5, 7.5],
    ],
    chemin: [
      [10.5, 1.5],
      [10.5, 8.5],
    ],
  },
  {
    nom: 'lune',
    titre: 'L’étang de la lune',
    ox: COLONNES,
    oy: -RANGEES,
    rangees: [
      'N2 N2 N2 N2 N2 N2 N2 N2 N2 N2 N2 N2',
      'N2 N1 N1 N1 G0 G0 G0 G0 N1 N1 N1 N1',
      'N2 N1 N1 G0 G0 G0 G0 G0 G0 N1 N1 N1',
      'N2 N1 G0 G0 G0 G0 G0 G0 G0 G0 N1 N1',
      'N2 N1 B1 B1 G0 G0 G0 G0 G0 G0 N1 N1',
      'N2 N1 N0no G0 G0 G0 G0 G0 G0 G0 N1 N1',
      'N2 N1 N1 G0 G0 G0 G0 G0 G0 G0 N1 N1',
      'N2 N1 N1 N1 G0 G0 G0 G0 G0 G0 N1 N1',
      'N2 N1 N1 N1 N1 N1 N1 N1 G0 G0 N1 N1',
      'N2 N1 N1 N1 N1 N1 N1 N1 G0 G0 N1 N1',
    ],
    decor: [
      ['sapin-grand', 0, 0],
      ['bouleau', 2, 0],
      ['sapins-duo', 4, 0],
      ['sapin-petit', 6, 0],
      ['bouleau', 8, 0],
      ['sapin-grand', 10, 0],
      ['sapin-petit', 0, 2],
      ['sapins-duo', 0, 6],
      ['sapin-grand', 0, 9],
      ['sapin-petit', 11, 2],
      ['bouleau', 11, 7],
      ['rocher', 3, 9],
      ['congere-longue', 6, 9],
      ['buisson', 11, 9],
      ['bonhomme', 2, 7],
      ['luge', 4, 8],
      ['buches', 1, 1],
      ['lanterne', 7, 8],
    ],
    etoiles: [
      [3.5, 4.5],
      [5.2, 2.2],
      [8.1, 3.1],
      [8.1, 5.9],
      [5.2, 6.8],
    ],
    chemin: [
      [10.5, 1.5],
      [10.5, 7.5],
    ],
  },
];

/** Où l'enfant part, au début : sur la glace du petit étang, en bas à gauche (coordonnées du monde). */
export const DEPART: readonly [number, number] = [3.5, 7.5];

/** Construit les trois tableaux. */
export function carteDesEtangs(): readonly Tableau[] {
  return PLANS.map((p, index) => {
    const cases = lireCases(p.rangees);
    const decor: Decor[] = p.decor.map(([nom, x, y]) => ({ nom, x, y }));
    for (const d of decor) cases[d.y * COLONNES + d.x].bloquee = true;
    return { index, nom: p.nom, titre: p.titre, ox: p.ox, oy: p.oy, cases, decor, etoiles: p.etoiles, chemin: p.chemin };
  });
}

/** Le tableau qui contient ce point du monde, ou −1. */
export function tableauEn(tableaux: readonly Tableau[], x: number, y: number): number {
  for (let i = 0; i < tableaux.length; i++) {
    const t = tableaux[i];
    if (x >= t.ox && x < t.ox + COLONNES && y >= t.oy && y < t.oy + RANGEES) return i;
  }
  return -1;
}

/** La hauteur du dessus d'une case en un point (u, v de 0 à 1 dans la case). */
export function hauteurDansLaCase(c: Case, u: number, v: number): number {
  switch (c.pente) {
    case 1:
      return c.niveau + 1 - v;
    case 2:
      return c.niveau + u;
    case 3:
      return c.niveau + v;
    case 4:
      return c.niveau + 1 - u;
    default:
      return c.niveau;
  }
}

/** La case d'un tableau en un point du tableau (sans vérifier qu'il est dedans). */
export function caseDu(t: Tableau, cx: number, cy: number): Case {
  return t.cases[cy * COLONNES + cx];
}

/** La case sous un point du monde, ou null hors des tableaux. */
export function caseEn(tableaux: readonly Tableau[], x: number, y: number): Case | null {
  const i = tableauEn(tableaux, x, y);
  if (i < 0) return null;
  const t = tableaux[i];
  return t.cases[Math.floor(y - t.oy) * COLONNES + Math.floor(x - t.ox)];
}

/**
 * La hauteur du sol en un point du monde, en niveaux. `MUR` hors des tableaux et sur une case bloquée
 * (un arbre, un rocher) : rien ne passe.
 */
export function sol(tableaux: readonly Tableau[], x: number, y: number): number {
  const i = tableauEn(tableaux, x, y);
  if (i < 0) return MUR;
  const t = tableaux[i];
  const lx = x - t.ox;
  const ly = y - t.oy;
  const cx = Math.floor(lx);
  const cy = Math.floor(ly);
  const c = t.cases[cy * COLONNES + cx];
  if (c.bloquee) return MUR;
  return hauteurDansLaCase(c, lx - cx, ly - cy);
}

/** Les étoiles et les chemins sont donnés en coordonnées du tableau : ceci les met dans le monde. */
export function versLeMondeDu(t: Tableau, x: number, y: number): [number, number] {
  return [t.ox + x, t.oy + y];
}

/** Un passage entre deux tableaux : le milieu du chenal, sur leur bord commun (coordonnées du monde). */
export interface Porte {
  de: number;
  vers: number;
  x: number;
  y: number;
}

/** Les passages entre les tableaux, trouvés sur leurs bords : là où la glace continue d'un tableau à l'autre, au même niveau. */
export function portesDes(tableaux: readonly Tableau[]): Porte[] {
  const sommes = new Map<string, { de: number; vers: number; x: number; y: number; n: number }>();
  const essayer = (de: number, cx: number, cy: number, dx: number, dy: number) => {
    const t = tableaux[de];
    const c = t.cases[cy * COLONNES + cx];
    if (c.bloquee) return;
    const x = t.ox + cx + 0.5;
    const y = t.oy + cy + 0.5;
    const vers = tableauEn(tableaux, x + dx, y + dy);
    if (vers < 0 || vers === de) return;
    const autre = caseEn(tableaux, x + dx, y + dy)!;
    if (autre.bloquee || autre.niveau !== c.niveau || c.matiere !== 'glace' || autre.matiere !== 'glace') return;
    const cle = `${de}-${vers}`;
    const s = sommes.get(cle) ?? { de, vers, x: 0, y: 0, n: 0 };
    s.x += x + dx / 2;
    s.y += y + dy / 2;
    s.n++;
    sommes.set(cle, s);
  };
  for (const t of tableaux) {
    for (let i = 0; i < COLONNES; i++) {
      essayer(t.index, i, 0, 0, -1);
      essayer(t.index, i, RANGEES - 1, 0, 1);
    }
    for (let j = 0; j < RANGEES; j++) {
      essayer(t.index, 0, j, -1, 0);
      essayer(t.index, COLONNES - 1, j, 1, 0);
    }
  }
  return [...sommes.values()].map((s) => ({ de: s.de, vers: s.vers, x: s.x / s.n, y: s.y / s.n }));
}
