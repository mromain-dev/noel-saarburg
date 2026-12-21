import { W } from '../config';
import { type Point, type Trait, ellipse } from '../vectoriel/moteur';

/**
 * La lettre de l'enfant, trouvée dans la bouteille (docs/histoire.md).
 * Écrite en majuscules, à l'encre bleue, sur une feuille de cahier d'écolier ; des dessins aux crayons de couleur
 * entre les paragraphes. La signature a été noyée par l'eau entrée dans la bouteille : on ne lit pas le prénom.
 */

export const DATE_DE_LA_LETTRE = 'Jeudi 25 décembre 1986';

export type NomDeDessin = 'chalet' | 'ombres' | 'bouteille' | 'fenetre';

export interface Paragraphe {
  texte: string;
  /** Le dessin qui suit le paragraphe. */
  dessin?: NomDeDessin;
  /** La lecture s'arrête sur ce paragraphe (la feuille glisse jusqu'à lui). */
  arret?: boolean;
}

export const PARAGRAPHES: readonly Paragraphe[] = [
  { texte: 'À qui trouvera cette bouteille,', arret: true },
  { texte: "Au secours ! Des ombres méchantes m'ont enlevé." },
  { texte: "Avant, j'habitais avec mon grand-père dans un beau chalet, au milieu des sapins, dans la montagne.", dessin: 'chalet', arret: true },
  { texte: "Un soir, les ombres sont venues. Elles m'ont emmené très loin, dans une grande maison.", dessin: 'ombres', arret: true },
  { texte: "J'ai trouvé de quoi écrire et une bouteille. Je vais la jeter dans la rivière, sous ma fenêtre.", dessin: 'bouteille', arret: true },
  { texte: 'Je ne sais plus où je suis. Par ma fenêtre, je vois une cascade.', dessin: 'fenetre', arret: true },
  { texte: "Venez me chercher, s'il vous plaît !" },
];

/** La feuille : sa largeur, sa place à l'écran, la marge rouge, les lignes du cahier. */
export const FEUILLE = { largeur: 236, x: Math.round((W - 236) / 2), marge: 24, texte: 30, colonnes: 31, interligne: 12, haut: 6 } as const;
/** Un dessin prend la place de cinq lignes. */
export const LIGNES_PAR_DESSIN = 5;

/** Coupe un texte en lignes d'au plus `colonnes` caractères, aux espaces. */
export function couper(texte: string, colonnes: number): string[] {
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of texte.split(' ')) {
    const essai = ligne ? `${ligne} ${mot}` : mot;
    if (essai.length > colonnes && ligne) {
      lignes.push(ligne);
      ligne = mot;
    } else ligne = essai;
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}

export interface LigneEcrite {
  texte: string;
  /** Numéro de ligne du cahier. */
  n: number;
  /** Colonne de départ, en pixels de la feuille. */
  x: number;
  /** Numéro du paragraphe (-1 : la date). */
  paragraphe: number;
}

export interface MiseEnPage {
  lignes: LigneEcrite[];
  dessins: { nom: NomDeDessin; n: number; arret: number }[];
  /** La ligne de la signature. */
  signature: number;
  /** La première ligne de chaque arrêt de la lecture. */
  arrets: number[];
  /** Le nombre de lignes de la feuille. */
  hauteurEnLignes: number;
}

/** Tout sur la grille du cahier : la date, une ligne vide, puis les paragraphes, chacun suivi d'une ligne vide. */
export function mettreEnPage(): MiseEnPage {
  const F = FEUILLE;
  const lignes: LigneEcrite[] = [];
  const dessins: MiseEnPage['dessins'] = [];
  const arrets: number[] = [0];
  const date = DATE_DE_LA_LETTRE.toUpperCase();
  lignes.push({ texte: date, n: 0, x: F.texte + (F.colonnes - date.length) * 6, paragraphe: -1 });
  let n = 2;
  PARAGRAPHES.forEach((p, i) => {
    if (p.arret && i > 0) arrets.push(n);
    for (const l of couper(p.texte.toUpperCase(), F.colonnes)) lignes.push({ texte: l, n: n++, x: F.texte, paragraphe: i });
    if (p.dessin) {
      dessins.push({ nom: p.dessin, n, arret: arrets.length - 1 });
      n += LIGNES_PAR_DESSIN;
    }
    n++;
  });
  const signature = n;
  return { lignes, dessins, signature, arrets, hauteurEnLignes: signature + 4 };
}

/** Le haut d'une ligne du cahier, en pixels de la feuille ; les lettres sont posées sur la ligne réglée, dix pixels plus bas. */
export const hautDeLigne = (n: number) => FEUILLE.haut + n * FEUILLE.interligne;

// Les dessins de l'enfant, aux crayons de couleur. Chacun dans une boîte d'environ 170 × 54 pixels.
// Comme un enfant : le contour d'abord, puis le coloriage en gribouillis, objet par objet.

export const VERT = '#2e8b3e';
export const VERT_CLAIR = '#62b04e';
export const BRUN = '#8a5a2b';
export const ROUGE = '#c8372d';
export const JAUNE = '#e2a81c';
export const GRIS = '#555566';
export const GRIS_CLAIR = '#9a9aa8';
export const NOIR = '#242428';
export const BLEU = '#3a6fd0';
export const BLEU_CLAIR = '#7fb2ea';
export const BLEU_NUIT = '#2b3a8a';
export const CHEVEUX_ENFANT = '#b0803e';

/** Un trait de crayon, épais de deux pixels. */
export const trait = (couleur: string, ...points: Point[]): Trait => ({ couleur, points, epaisseur: 2 });
/** Un trait fin, pour les petits détails (un visage, une larme). */
export const fin = (couleur: string, ...points: Point[]): Trait => ({ couleur, points, epaisseur: 1 });
/** Un contour fermé. */
export const contour = (couleur: string, points: Point[]): Trait => trait(couleur, ...points, points[0]);

/**
 * Le coloriage d'un enfant : un gribouillis en zigzag qui remplit une forme, ligne après ligne, en aller-retour.
 * `pas` : l'écart entre deux passages du crayon.
 */
export function gribouiller(couleur: string, points: readonly Point[], pas = 2): Trait {
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const p of points) {
    yMin = Math.min(yMin, p[1]);
    yMax = Math.max(yMax, p[1]);
  }
  const zigzag: Point[] = [];
  let aller = true;
  for (let y = yMin + pas / 2; y < yMax; y += pas) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
    if (xs.length < 2) continue;
    const a = Math.min(...xs) + 0.5;
    const b = Math.max(...xs) - 0.5;
    if (aller) zigzag.push([a, y], [b, y + pas * 0.4]);
    else zigzag.push([b, y], [a, y + pas * 0.4]);
    aller = !aller;
  }
  return { couleur, points: zigzag, epaisseur: 1 };
}

/** Une forme coloriée : son contour, puis son gribouillis. */
export const colorie = (couleur: string, points: Point[], remplissage = couleur, pas = 2): Trait[] => [contour(couleur, points), gribouiller(remplissage, points, pas)];

/** Une forme coloriée en appuyant fort, d'un crayon épais : pleine, sans le blanc du papier entre les traits (les ombres, la nuit). */
export const plein = (couleur: string, points: Point[]): Trait[] => {
  // Le va-et-vient du gribouillis, mis à plat : chaque passage reste sur sa ligne de pixels, sans en sauter une moitié.
  const g = gribouiller(couleur, points, 1);
  return [contour(couleur, points), { ...g, epaisseur: 2, points: g.points.map((p, i): Point => (i % 2 ? [p[0], g.points[i - 1][1]] : p)) }];
};

/** Un sapin d'enfant : deux étages en triangle, coloriés, et un petit tronc. */
function sapinDEnfant(cx: number, bas: number, h: number): Trait[] {
  const l = h * 0.42;
  const haut: Point[] = [[cx, bas - h], [cx + l * 0.75, bas - h * 0.45], [cx - l * 0.75, bas - h * 0.45]];
  const bas2: Point[] = [[cx, bas - h * 0.7], [cx + l, bas - 3], [cx - l, bas - 3]];
  return [trait(BRUN, [cx, bas - 3], [cx, bas]), ...colorie(VERT, bas2, VERT, 2), ...colorie(VERT, haut, VERT_CLAIR, 2)];
}

/** Un bonhomme en bâtons : la tête ronde, le corps, les bras, les jambes. */
export function bonhomme(couleur: string, cx: number, pieds: number, taille: number, bras: [Point, Point]): Trait[] {
  const r = taille * 0.16;
  const cou = pieds - taille + r * 2;
  const hanche = pieds - taille * 0.38;
  return [
    trait(couleur, ...ellipse(cx, pieds - taille + r, r, r, 8), [cx + r, pieds - taille + r]),
    trait(couleur, [cx, cou], [cx, hanche]),
    trait(couleur, [cx - taille * 0.18, pieds], [cx, hanche], [cx + taille * 0.18, pieds]),
    trait(couleur, bras[0], [cx, cou + taille * 0.12], bras[1]),
  ];
}

/**
 * Une ombre, comme celles de la plaine (src/plaine/dessins.ts), au crayon : le chapeau à large bord, la tête,
 * deux yeux pâles, le manteau long qui s'évase, les jambes. `h` : sa taille ; `epaule` : sa largeur (4 le marcheur, 9 le grand) ;
 * `pas` : l'écart des jambes ; `main` : le bout d'un bras tendu, s'il tient quelque chose.
 */
function ombre(cx: number, pieds: number, h: number, epaule: number, pas: number, main?: Point): Trait[] {
  const s = h / 40;
  const y = (v: number) => pieds - h + v * s;
  const e = epaule * s;
  const bas = y(33);
  const traits: Trait[] = [
    ...plein(NOIR, [[cx - 4 * s, y(6)], [cx - 4 * s, y(0)], [cx + 4 * s, y(0)], [cx + 4 * s, y(6)]]),
    trait(NOIR, [cx - 7 * s, y(6.5)], [cx + 7 * s, y(6.5)]),
    ...plein(NOIR, [[cx - 3 * s, y(7)], [cx + 3 * s, y(7)], [cx + 3 * s, y(12)], [cx - 3 * s, y(12)]]),
    ...plein(NOIR, [[cx - e, y(12)], [cx + e, y(12)], [cx + e + 2.5 * s, bas], [cx - e - 2.5 * s, bas]]),
    trait(NOIR, [cx - 2 * s, bas], [cx - 2 * s - pas * 2 * s, pieds]),
    trait(NOIR, [cx + 2 * s, bas], [cx + 2 * s + pas * 2 * s, pieds]),
    // Les yeux pâles regardent à gauche, comme dans la plaine.
    fin(BLEU_CLAIR, [cx - 2 * s, y(9)], [cx - 2 * s + 1, y(9)]),
    fin(BLEU_CLAIR, [cx + 0.5 * s, y(9)], [cx + 0.5 * s + 1, y(9)]),
  ];
  if (main) traits.push(trait(NOIR, [cx + (main[0] < cx ? -e : e), y(15)], main));
  return traits;
}

/** Un corbeau de la plaine, une ombre lui aussi : le corps, la tête, le bec à gauche, l'œil pâle, son petit chapeau, les ailes levées. */
function corbeauDEnfant(cx: number, cy: number, k: number, ailes: 1 | -1): Trait[] {
  return [
    ...plein(NOIR, ellipse(cx, cy, 6 * k, 3 * k, 10)),
    ...plein(NOIR, ellipse(cx - 7 * k, cy - 1 * k, 3 * k, 2.5 * k, 8)),
    trait(NOIR, [cx - 9.5 * k, cy - 1 * k], [cx - 12.5 * k, cy]),
    trait(NOIR, [cx + 5 * k, cy], [cx + 10 * k, cy + 2 * k]),
    // L'aile, grande, levée ou baissée.
    ...plein(NOIR, [[cx - 4 * k, cy], [cx + 3 * k, cy - ailes * 10 * k], [cx + 5 * k, cy]]),
    // Le petit chapeau, posé au-dessus de la tête : le bord, puis la calotte.
    trait(NOIR, [cx - 10.5 * k, cy - 4.5 * k], [cx - 3.5 * k, cy - 4.5 * k]),
    ...plein(NOIR, [[cx - 8.5 * k, cy - 5 * k], [cx - 8.5 * k, cy - 8.5 * k], [cx - 5.5 * k, cy - 8.5 * k], [cx - 5.5 * k, cy - 5 * k]]),
    fin(BLEU_CLAIR, [cx - 8 * k, cy - 1.5 * k], [cx - 8 * k + 1, cy - 1.5 * k]),
  ];
}

export const DESSINS: Record<NomDeDessin, Trait[]> = {
  // Le chalet dans la montagne, les sapins, le grand-père à la barbe et à la canne, l'enfant qui lui donne la main.
  chalet: [
    trait('#7a86b8', [0, 44], [18, 14], [30, 30], [50, 4], [70, 32], [84, 20], [104, 44]),
    ...colorie(BLEU_CLAIR, [[12, 24], [18, 14], [24, 23]]),
    ...colorie(BLEU_CLAIR, [[43, 15], [50, 4], [57, 15]]),
    ...sapinDEnfant(10, 54, 24),
    ...sapinDEnfant(30, 54, 30),
    ...sapinDEnfant(108, 54, 28),
    ...colorie(BRUN, [[62, 54], [62, 33], [92, 33], [92, 54]]),
    ...colorie(ROUGE, [[56, 34], [77, 17], [98, 34]]),
    ...colorie('#5a3416', [[72, 54], [72, 43], [79, 43], [79, 54]]),
    ...colorie(JAUNE, [[84, 37], [89, 37], [89, 42], [84, 42]]),
    ...colorie(BRUN, [[86, 27], [86, 19], [90, 19], [90, 30]]),
    trait(GRIS_CLAIR, [88, 17], [86, 13], [90, 10], [87, 6], [91, 3]),
    ...bonhomme(GRIS, 130, 54, 28, [[124, 40], [137, 42]]),
    trait(GRIS_CLAIR, [127, 34], [128, 38], [130, 36], [132, 38], [133, 34]),
    trait(BRUN, [137, 42], [139, 54]),
    ...bonhomme(ROUGE, 149, 54, 17, [[138, 42], [155, 46]]),
    trait(CHEVEUX_ENFANT, [146, 38], [149, 36], [152, 38]),
    ...colorie(JAUNE, ellipse(162, 8, 5, 5, 10)),
  ],
  // La nuit, la grande lune ; le grand, derrière ; deux ombres à chapeau emmènent l'enfant qui pleure, par la main ; deux corbeaux volent.
  ombres: [
    ...Array.from({ length: 20 }, (_, i) => fin(BLEU_NUIT, [i * 9 - 4, 0], [i * 9 + 4, 12])),
    ...colorie(JAUNE, ellipse(150, 16, 10, 10, 14)),
    ...ombre(24, 54, 52, 9, 0.5),
    ...ombre(66, 54, 36, 4, 1, [80, 40]),
    ...ombre(112, 54, 36, 4, -0.6, [97, 40]),
    ...bonhomme(ROUGE, 89, 54, 17, [[80, 40], [97, 40]]),
    trait(CHEVEUX_ENFANT, [86, 38], [89, 36], [92, 38]),
    fin(BLEU, [87, 43], [87, 46]),
    fin(BLEU, [91, 43], [91, 46]),
    ...corbeauDEnfant(94, 17, 1.2, 1),
    ...corbeauDEnfant(140, 34, 1.1, -1),
    trait(BLEU_CLAIR, [0, 55], [40, 54], [80, 55], [120, 54], [170, 55]),
  ],
  // La bouteille jetée dans la rivière, devant la cascade, avec la lettre roulée dedans.
  bouteille: [
    ...[6, 12, 18].map((x) => trait(BLEU, [x + 2, 0], [x, 8], [x + 3, 16], [x, 24], [x + 3, 32])),
    trait(BLEU_CLAIR, [0, 36], [4, 32], [8, 36], [12, 32], [16, 36], [20, 32], [24, 36], [28, 32]),
    ...colorie(VERT, [[70, 34], [100, 34], [106, 37], [114, 37], [114, 43], [106, 43], [100, 46], [70, 46]], VERT_CLAIR),
    ...colorie('#c9b98a', [[74, 37], [97, 37], [97, 43], [74, 43]]),
    trait(ROUGE, [85, 36], [85, 44]),
    ...colorie(BRUN, [[114, 38], [119, 38], [119, 42], [114, 42]]),
    ...[40, 46, 52].map((y) => trait(BLEU, ...Array.from({ length: 22 }, (_, i): Point => [i * 8, y + (i % 2 ? -3 : 0)]))),
    trait(GRIS, [134, 20], [121, 29]),
    trait(GRIS, [121, 29], [126, 29]),
    trait(GRIS, [121, 29], [122, 24]),
  ],
  // L'enfant ne sait plus où il est : il dessine ce qu'il voit, la fenêtre à barreaux, la nuit, la cascade qui tombe,
  // la lune ; à côté, lui-même, un grand point d'interrogation, et sa bougie qui éclaire.
  fenetre: [
    ...plein(BLEU_NUIT, [[58, 4], [118, 4], [118, 48], [58, 48]]),
    ...colorie(JAUNE, ellipse(106, 13, 5, 5, 10)),
    ...[70, 77, 84, 91].map((x) => trait(BLEU_CLAIR, [x + 2, 4], [x, 14], [x + 3, 26], [x, 37], [x + 2, 48])),
    contour(BRUN, [[56, 2], [120, 2], [120, 50], [56, 50]]),
    ...[68, 80, 92, 104].map((x) => trait(NOIR, [x, 3], [x, 49])),
    ...colorie(BRUN, [[52, 50], [124, 50], [124, 54], [52, 54]]),
    ...bonhomme(ROUGE, 30, 54, 20, [[22, 46], [38, 40]]),
    trait(CHEVEUX_ENFANT, [27, 36], [30, 34], [33, 36]),
    trait(ROUGE, [10, 12], [12, 7], [17, 6], [20, 10], [16, 15], [15, 20]),
    ...colorie(ROUGE, ellipse(15, 25, 1.5, 1.5, 6)),
    ...colorie(GRIS_CLAIR, [[148, 38], [154, 38], [154, 54], [148, 54]]),
    trait(NOIR, [151, 38], [151, 35]),
    ...colorie(JAUNE, [[151, 26], [154, 32], [151, 35], [148, 32]]),
    ...[[-1, 0], [1, 0], [-0.7, -0.7], [0.7, -0.7], [0, -1]].map(([dx, dy]) => fin(JAUNE, [151 + dx * 7, 30 + dy * 7], [151 + dx * 10, 30 + dy * 10])),
  ],
};

/** La signature : un prénom griffonné, que l'eau a noyé dans une grosse tache d'encre. */
export const SIGNATURE: Trait[] = [
  fin('#26348a', [0, 8], [3, 0], [5, 8], [7, 3], [10, 8], [13, 2], [12, 8], [17, 7], [19, 3], [21, 8], [26, 6], [30, 8], [36, 4], [40, 8]),
  fin('#26348a', [2, 11], [42, 10]),
];

/** La tache d'eau sur la signature : son centre et ses rayons, en pixels de la feuille, depuis le haut de la ligne de signature. */
export const TACHE = { x: 172, y: 6, rx: 30, ry: 10 } as const;
