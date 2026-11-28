import { type Point, type Trait, ellipse } from '../vectoriel/moteur';

/**
 * La lettre de l'enfant, trouvée dans la bouteille (docs/histoire.md).
 * Écrite en majuscules, à l'encre bleue, sur une feuille de cahier d'écolier ; des dessins aux crayons de couleur
 * entre les paragraphes. La signature a été noyée par l'eau entrée dans la bouteille : on ne lit pas le prénom.
 */

export const DATE_DE_LA_LETTRE = 'Jeudi 25 décembre 1986';

export type NomDeDessin = 'chalet' | 'mechants' | 'bouteille' | 'maison';

export interface Paragraphe {
  texte: string;
  /** Le dessin qui suit le paragraphe. */
  dessin?: NomDeDessin;
  /** La lecture s'arrête sur ce paragraphe (la feuille glisse jusqu'à lui). */
  arret?: boolean;
}

export const PARAGRAPHES: readonly Paragraphe[] = [
  { texte: 'À qui trouvera cette bouteille,', arret: true },
  { texte: "Au secours ! Des méchants m'ont enlevé." },
  { texte: "Avant, j'habitais avec mon grand-père dans un beau chalet, au milieu des sapins, dans la montagne.", dessin: 'chalet', arret: true },
  { texte: "Un soir, les méchants sont arrivés. Ils m'ont enfermé dans une grande maison.", dessin: 'mechants', arret: true },
  { texte: "J'ai trouvé de quoi écrire et une bouteille. Je vais la jeter dans la rivière, devant la cascade.", dessin: 'bouteille', arret: true },
  { texte: 'Je suis dans la grande maison, devant la cascade.', dessin: 'maison', arret: true },
  { texte: "Venez me chercher, s'il vous plaît !" },
];

/** La feuille : sa largeur, sa place à l'écran, la marge rouge, les lignes du cahier. */
export const FEUILLE = { largeur: 236, x: 42, marge: 24, texte: 30, colonnes: 31, interligne: 12, haut: 6 } as const;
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

const VERT = '#2e8b3e';
const VERT_CLAIR = '#62b04e';
const BRUN = '#8a5a2b';
const ROUGE = '#c8372d';
const JAUNE = '#e2a81c';
const GRIS = '#555566';
const GRIS_CLAIR = '#9a9aa8';
const NOIR = '#242428';
const BLEU = '#3a6fd0';
const BLEU_CLAIR = '#7fb2ea';
const BLEU_NUIT = '#2b3a8a';
const CHEVEUX_ENFANT = '#b0803e';
const ROSE = '#e07a86';

/** Un trait de crayon, épais de deux pixels. */
const trait = (couleur: string, ...points: Point[]): Trait => ({ couleur, points, epaisseur: 2 });
/** Un trait fin, pour les petits détails (un visage, une larme). */
const fin = (couleur: string, ...points: Point[]): Trait => ({ couleur, points, epaisseur: 1 });
/** Un contour fermé. */
const contour = (couleur: string, points: Point[]): Trait => trait(couleur, ...points, points[0]);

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
const colorie = (couleur: string, points: Point[], remplissage = couleur, pas = 2): Trait[] => [contour(couleur, points), gribouiller(remplissage, points, pas)];

/** Un sapin d'enfant : deux étages en triangle, coloriés, et un petit tronc. */
function sapinDEnfant(cx: number, bas: number, h: number): Trait[] {
  const l = h * 0.42;
  const haut: Point[] = [[cx, bas - h], [cx + l * 0.75, bas - h * 0.45], [cx - l * 0.75, bas - h * 0.45]];
  const bas2: Point[] = [[cx, bas - h * 0.7], [cx + l, bas - 3], [cx - l, bas - 3]];
  return [trait(BRUN, [cx, bas - 3], [cx, bas]), ...colorie(VERT, bas2, VERT, 2), ...colorie(VERT, haut, VERT_CLAIR, 2)];
}

/** Un bonhomme en bâtons : la tête ronde, le corps, les bras, les jambes. */
function bonhomme(couleur: string, cx: number, pieds: number, taille: number, bras: [Point, Point]): Trait[] {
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

/** Un méchant : un bonhomme noir, son chapeau, ses sourcils froncés. */
function mechant(cx: number, pieds: number, taille: number, bras: [Point, Point]): Trait[] {
  const tete = pieds - taille;
  return [
    ...bonhomme(NOIR, cx, pieds, taille, bras),
    ...colorie(NOIR, [[cx - 6, tete + 1], [cx + 6, tete + 1], [cx + 6, tete - 1], [cx + 4, tete - 1], [cx + 4, tete - 6], [cx - 4, tete - 6], [cx - 4, tete - 1], [cx - 6, tete - 1]]),
    fin(ROUGE, [cx - 3, tete + 4], [cx - 1, tete + 5]),
    fin(ROUGE, [cx + 3, tete + 4], [cx + 1, tete + 5]),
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
  // La voiture noire aux phares allumés, trois méchants avec leurs chapeaux, l'enfant qui pleure ; la lune, puis la nuit.
  mechants: [
    ...colorie(NOIR, [[4, 50], [4, 38], [14, 30], [40, 30], [50, 38], [60, 38], [60, 50]], '#4a4a52'),
    ...colorie(BLEU_CLAIR, [[17, 32], [27, 32], [27, 37], [13, 37]]),
    ...colorie(NOIR, ellipse(16, 51, 4, 4, 8)),
    ...colorie(NOIR, ellipse(48, 51, 4, 4, 8)),
    trait(JAUNE, [61, 41], [76, 37]),
    trait(JAUNE, [61, 44], [77, 44]),
    trait(JAUNE, [61, 47], [76, 51]),
    ...mechant(92, 54, 30, [[84, 46], [100, 41]]),
    ...mechant(140, 54, 30, [[132, 41], [148, 46]]),
    ...mechant(164, 54, 26, [[158, 44], [170, 46]]),
    ...bonhomme(ROUGE, 116, 54, 17, [[110, 37], [122, 37]]),
    trait(CHEVEUX_ENFANT, [113, 38], [116, 36], [119, 38]),
    fin(BLEU, [114, 43], [114, 46]),
    fin(BLEU, [118, 43], [118, 46]),
    ...colorie(JAUNE, ellipse(150, 8, 6, 6, 10)),
    ...Array.from({ length: 20 }, (_, i) => fin(BLEU_NUIT, [i * 9 - 4, 0], [i * 9 + 4, 12])),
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
  // La grande maison, ses fenêtres, celle de l'enfant avec des barreaux, et la cascade qui tombe devant.
  maison: [
    ...colorie(GRIS, [[40, 54], [40, 15], [120, 15], [120, 54]], GRIS_CLAIR, 3),
    ...colorie(NOIR, [[34, 16], [80, 0], [126, 16]], '#4a4a52'),
    ...[48, 88, 104].flatMap((x) => [22, 36].map((y) => contour(NOIR, [[x, y], [x + 9, y], [x + 9, y + 8], [x, y + 8]]))),
    contour(NOIR, [[68, 36], [77, 36], [77, 44], [68, 44]]),
    ...colorie(JAUNE, [[68, 22], [77, 22], [77, 30], [68, 30]]),
    fin(CHEVEUX_ENFANT, [70, 24], [72.5, 23], [75, 24]),
    fin(ROSE, ...ellipse(72.5, 26.5, 1.6, 1.6, 6), [74.1, 26.5]),
    fin(NOIR, [70, 22], [70, 30]),
    fin(NOIR, [72.5, 22], [72.5, 30]),
    fin(NOIR, [75, 22], [75, 30]),
    ...[0, 5, 10, 15].map((dx) => trait(BLEU, [80 + dx, 30], [78 + dx, 37], [81 + dx, 45], [78 + dx, 54])),
    trait(BLEU_CLAIR, [72, 54], [76, 50], [80, 54], [84, 50], [88, 54], [92, 50], [96, 54], [100, 50], [104, 54]),
    ...colorie(JAUNE, [[146, 12], [149, 19], [156, 19], [150, 23], [153, 30], [146, 26], [139, 30], [142, 23], [136, 19], [143, 19]]),
  ],
};

/** La signature : un prénom griffonné, que l'eau a noyé dans une grosse tache d'encre. */
export const SIGNATURE: Trait[] = [
  fin('#26348a', [0, 8], [3, 0], [5, 8], [7, 3], [10, 8], [13, 2], [12, 8], [17, 7], [19, 3], [21, 8], [26, 6], [30, 8], [36, 4], [40, 8]),
  fin('#26348a', [2, 11], [42, 10]),
];

/** La tache d'eau sur la signature : son centre et ses rayons, en pixels de la feuille, depuis le haut de la ligne de signature. */
export const TACHE = { x: 172, y: 6, rx: 30, ry: 10 } as const;
