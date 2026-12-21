import {
  BLEU,
  BLEU_CLAIR,
  BRUN,
  CHEVEUX_ENFANT,
  FEUILLE,
  GRIS,
  JAUNE,
  LIGNES_PAR_DESSIN,
  type LigneEcrite,
  ROUGE,
  VERT,
  VERT_CLAIR,
  bonhomme,
  colorie,
  couper,
  fin,
  hautDeLigne,
  trait,
} from '../bouteille/lettre';
import { MISE_EN_PAGE as PREMIERE } from '../bouteille/sequence';
import { type Point, type Trait, ellipse } from '../vectoriel/moteur';

/**
 * La seconde lettre (docs/sequences.md, « S8 », plan 3) : à la fin du jeu, les mains de l'homme tiennent la même
 * feuille, avec une autre histoire. Les vieux mots s'effacent, les nouveaux s'écrivent, deux dessins se tracent.
 * C'est la seule page du jeu qui dit les choses (CLAUDE.md, « Écriture »). Le texte est de Mathieu (21 décembre 2026) :
 * il ne se retouche pas sans lui. La date est celle de la première lettre ; la signature reste noyée.
 */

export type NomDeDessin = 'famille' | 'glace';

export interface Paragraphe {
  texte: string;
  dessin?: NomDeDessin;
  /** La lecture s'arrête sur ce paragraphe (la feuille glisse jusqu'à lui). */
  arret?: boolean;
}

export const PARAGRAPHES: readonly Paragraphe[] = [
  { texte: 'Coucou Minou,', arret: true },
  { texte: "Aujourd'hui j'ai eu très peur. Papa et maman ont crié très fort." },
  { texte: 'Après ils sont revenus et ils se sont excusés.', dessin: 'famille', arret: true },
  { texte: "Ça m'a fait plaisir, ils m'ont même emmené manger une glace, c'était chouette.", dessin: 'glace', arret: true },
  { texte: "Depuis ils ont l'air plus gentils ensemble, je crois que ça va aller mieux maintenant.", arret: true },
];

export interface MiseEnPage {
  lignes: LigneEcrite[];
  dessins: { nom: NomDeDessin; n: number; arret: number }[];
  signature: number;
  /** La première ligne de chaque arrêt. */
  arrets: number[];
  /** L'arrêt de chaque paragraphe. */
  arretDuParagraphe: number[];
  hauteurEnLignes: number;
}

/** Sur la grille du cahier, comme la première : la date (qui reste), une ligne vide, puis les paragraphes. */
export function mettreEnPage(): MiseEnPage {
  const F = FEUILLE;
  const lignes: LigneEcrite[] = [];
  const dessins: MiseEnPage['dessins'] = [];
  const arrets: number[] = [0];
  const arretDuParagraphe: number[] = [];
  let n = 2;
  PARAGRAPHES.forEach((p, i) => {
    if (p.arret && i > 0) arrets.push(n);
    arretDuParagraphe.push(arrets.length - 1);
    for (const l of couper(p.texte.toUpperCase(), F.colonnes)) lignes.push({ texte: l, n: n++, x: F.texte, paragraphe: i });
    if (p.dessin) {
      dessins.push({ nom: p.dessin, n, arret: arrets.length - 1 });
      n += LIGNES_PAR_DESSIN;
    }
    n++;
  });
  return { lignes, dessins, signature: n, arrets, arretDuParagraphe, hauteurEnLignes: n + 4 };
}

export const MISE_EN_PAGE: MiseEnPage = mettreEnPage();
export const HAUTEUR_DE_LA_FEUILLE = hautDeLigne(MISE_EN_PAGE.hauteurEnLignes);

/** La date, en haut de la feuille : elle ne s'efface pas. Et les vieux mots du premier écran, qui s'effacent. */
export const DATE: LigneEcrite = PREMIERE.lignes[0];
export const VIEUX_MOTS: readonly LigneEcrite[] = PREMIERE.lignes.filter((l) => l.paragraphe === 0 || l.paragraphe === 1);

const ROSE = '#d9608a';
const VIOLET = '#8a4fa8';
const ORANGE = '#e07a2c';
const CREME = '#c9a25a';

/** Un cœur d'enfant, colorié. */
function coeur(cx: number, cy: number, r: number): Trait[] {
  return colorie(ROUGE, [[cx, cy + r], [cx - r, cy - r * 0.2], [cx - r * 0.55, cy - r], [cx, cy - r * 0.4], [cx + r * 0.55, cy - r], [cx + r, cy - r * 0.2]], ROSE, 1);
}

/** Un sourire sous la tête d'un bonhomme. */
const sourire = (couleur: string, cx: number, y: number): Trait => fin(couleur, [cx - 2, y], [cx, y + 1.5], [cx + 2, y]);

/** Le chat, comme un enfant le dessine : assis, deux oreilles pointues, des moustaches, la queue en l'air. */
function chatDEnfant(cx: number, bas: number): Trait[] {
  return [
    ...colorie(GRIS, ellipse(cx, bas - 8, 8, 8, 12), '#9a9aa8', 2),
    ...colorie(GRIS, ellipse(cx, bas - 21, 6, 5.5, 12), '#9a9aa8', 2),
    trait(GRIS, [cx - 5.5, bas - 24], [cx - 4.5, bas - 30], [cx - 1.5, bas - 26]),
    trait(GRIS, [cx + 5.5, bas - 24], [cx + 4.5, bas - 30], [cx + 1.5, bas - 26]),
    trait(GRIS, [cx + 7, bas - 3], [cx + 14, bas - 6], [cx + 15, bas - 14], [cx + 12, bas - 18]),
    fin(VERT, [cx - 3, bas - 22], [cx - 2, bas - 22]),
    fin(VERT, [cx + 2, bas - 22], [cx + 3, bas - 22]),
    sourire(ROSE, cx, bas - 20),
    fin(GRIS, [cx - 6, bas - 20], [cx - 12, bas - 21]),
    fin(GRIS, [cx - 6, bas - 19], [cx - 12, bas - 18]),
    fin(GRIS, [cx + 6, bas - 20], [cx + 12, bas - 21]),
    fin(GRIS, [cx + 6, bas - 19], [cx + 12, bas - 18]),
    // Son cœur, rouge, au milieu.
    ...coeur(cx, bas - 8, 3),
  ];
}

/** Les deux dessins, aux crayons de couleur, chacun dans une boîte d'environ 170 × 54 pixels. */
export const DESSINS: Record<NomDeDessin, Trait[]> = {
  // Papa, maman et lui au milieu, qui se tiennent par la main ; le soleil, l'herbe, un cœur au-dessus de lui.
  famille: [
    trait(VERT_CLAIR, [8, 55], [50, 54], [100, 55], [162, 54]),
    ...colorie(JAUNE, ellipse(150, 12, 8, 8, 12)),
    ...[0, 45, 90, 135, 180, 225, 270, 315].map((a): Trait => {
      const r = (a * Math.PI) / 180;
      return fin(JAUNE, [150 + Math.cos(r) * 11, 12 + Math.sin(r) * 11], [150 + Math.cos(r) * 15, 12 + Math.sin(r) * 15]);
    }),
    // Papa, grand, en bleu.
    ...bonhomme(BLEU, 52, 54, 34, [[40, 36], [66, 40]]),
    trait(BRUN, [48, 21], [52, 19], [56, 21]),
    sourire(BLEU, 52, 27),
    // Maman, en violet, sa robe en triangle, ses cheveux longs.
    ...bonhomme(VIOLET, 104, 54, 32, [[90, 40], [116, 36]]),
    ...colorie(VIOLET, [[104, 34], [113, 48], [95, 48]], ROSE, 2),
    trait(ORANGE, [99, 27], [98, 22], [104, 20], [110, 22], [109, 27]),
    sourire(VIOLET, 104, 28),
    // Lui, petit, en rouge, entre les deux : une main à chacun.
    ...bonhomme(ROUGE, 78, 54, 19, [[66, 40], [90, 40]]),
    trait(CHEVEUX_ENFANT, [75, 36], [78, 34], [81, 36]),
    sourire(ROUGE, 78, 40),
    ...coeur(78, 22, 4.5),
    // Le chat, à côté, qui regarde.
    ...chatDEnfant(18, 54),
  ],
  // La glace : un grand cornet, trois boules, une cerise ; à côté, lui qui sourit, les bras levés, et le chat.
  glace: [
    ...colorie(BRUN, [[62, 26], [86, 26], [74, 55]], CREME, 2),
    fin(BRUN, [66, 32], [80, 40]),
    fin(BRUN, [82, 32], [70, 44]),
    ...colorie(ROSE, ellipse(66, 20, 8, 7, 12), ROSE, 2),
    ...colorie(BRUN, ellipse(82, 20, 8, 7, 12), BRUN, 2),
    ...colorie(JAUNE, ellipse(74, 10, 8, 7, 12), JAUNE, 2),
    ...colorie(ROUGE, ellipse(74, 1.5, 2.5, 2.5, 8)),
    fin(VERT, [74, 0], [78, -3]),
    // Lui, content : les bras en l'air.
    ...bonhomme(ROUGE, 120, 54, 22, [[110, 30], [130, 30]]),
    trait(CHEVEUX_ENFANT, [117, 33], [120, 31], [123, 33]),
    sourire(ROUGE, 120, 38),
    // Le chat.
    ...chatDEnfant(150, 54),
    ...coeur(34, 22, 5),
    ...coeur(20, 38, 3.5),
    trait(BLEU_CLAIR, [8, 55], [60, 54], [110, 55], [165, 54]),
  ],
};

/**
 * Le minutage de la seconde lettre, en secondes depuis son début.
 * La lumière s'efface et montre la feuille de la bouteille ; ses mots pâlissent ; les nouveaux s'écrivent, lettre à lettre,
 * arrêt par arrêt ; chaque dessin se trace ; à la fin, les mains baissent la feuille, et tout devient lumière.
 */
export const TEMPS = {
  /** L'image sort du blanc. */
  entree: 1.4,
  /** Les vieux mots restent, le temps de les reconnaître. */
  vieux: 3.2,
  /** Ils s'effacent. */
  efface: 2.6,
  /** La feuille glisse d'un arrêt au suivant. */
  glisse: 1.2,
  /** Les lettres qui s'écrivent, par seconde. */
  lettresParSeconde: 16,
  /** Un dessin commence peu après la fin de l'écriture, et met ce temps à se tracer. */
  avantLeDessin: 0.4,
  dessin: 3,
  /** Le temps de lire, à chaque arrêt, une fois tout écrit. */
  lecture: 2.8,
  /** Le dernier arrêt reste plus longtemps. */
  dernier: 2.5,
  /** Les mains baissent la feuille ; la lumière monte ; puis le blanc. */
  baisse: 2.4,
  lumiere: 2.6,
} as const;

/** Le nombre de lettres d'un arrêt (les espaces comptent : la main avance). */
const lettresDe = (arret: number) =>
  MISE_EN_PAGE.lignes.filter((l) => MISE_EN_PAGE.arretDuParagraphe[l.paragraphe] === arret).reduce((n, l) => n + l.texte.length, 0);

export interface TempsDUnArret {
  /** La feuille commence à glisser vers lui. */
  debut: number;
  /** La première lettre s'écrit. */
  ecrit: number;
  /** La dernière lettre est écrite. */
  finDeLEcriture: number;
  /** Son dessin commence à se tracer (égal à `finDuDessin` s'il n'en a pas). */
  debutDuDessin: number;
  finDuDessin: number;
  fin: number;
}

const DEBUT_DE_L_ECRITURE = TEMPS.entree + TEMPS.vieux + TEMPS.efface;

/** Le temps de chaque arrêt. */
export const ARRETS: readonly TempsDUnArret[] = (() => {
  const arrets: TempsDUnArret[] = [];
  let debut = DEBUT_DE_L_ECRITURE;
  MISE_EN_PAGE.arrets.forEach((_, i) => {
    const ecrit = debut + (i > 0 ? TEMPS.glisse : 0);
    const finDeLEcriture = ecrit + lettresDe(i) / TEMPS.lettresParSeconde;
    const aUnDessin = MISE_EN_PAGE.dessins.some((d) => d.arret === i);
    const debutDuDessin = finDeLEcriture + (aUnDessin ? TEMPS.avantLeDessin : 0);
    const finDuDessin = debutDuDessin + (aUnDessin ? TEMPS.dessin : 0);
    const fin = finDuDessin + TEMPS.lecture + (i === MISE_EN_PAGE.arrets.length - 1 ? TEMPS.dernier : 0);
    arrets.push({ debut, ecrit, finDeLEcriture, debutDuDessin, finDuDessin, fin });
    debut = fin;
  });
  return arrets;
})();

const FIN_DES_ARRETS = ARRETS[ARRETS.length - 1].fin;
export const TEMPS_DE_LA_FIN = { baisse: FIN_DES_ARRETS, lumiere: FIN_DES_ARRETS + TEMPS.baisse, fin: FIN_DES_ARRETS + TEMPS.baisse + TEMPS.lumiere } as const;
export const DUREE_DE_LA_LETTRE = TEMPS_DE_LA_FIN.fin;

const entre = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const doux = (u: number) => u * u * (3 - 2 * u);

/** Le blanc du début (1 : tout blanc) et celui de la fin. */
export function blanc(t: number): number {
  return Math.max(1 - entre(t, 0, TEMPS.entree), entre(t, TEMPS_DE_LA_FIN.lumiere, TEMPS_DE_LA_FIN.fin));
}

/** Ce qui reste des vieux mots (1 : tous là, 0 : effacés). */
export function vieuxMots(t: number): number {
  return 1 - entre(t, TEMPS.entree + TEMPS.vieux, DEBUT_DE_L_ECRITURE);
}

/** L'arrêt en cours. */
export function arretAuTemps(t: number): number {
  let arret = 0;
  for (let i = 0; i < ARRETS.length; i++) if (t >= ARRETS[i].debut) arret = i;
  return arret;
}

/** Où se pose la première ligne d'un arrêt : assez haut pour cacher le bas du dessin d'avant. */
const HAUT_D_UN_ARRET = 10;
/** Le bas de la feuille ne remonte jamais plus haut : les mains la tiennent toujours. */
const BAS_DE_LA_FEUILLE = 244;

/** Le haut de la feuille quand la lecture est à l'arrêt `i`. */
export const hautAUnArret = (i: number) => Math.max(HAUT_D_UN_ARRET - hautDeLigne(MISE_EN_PAGE.arrets[i]), BAS_DE_LA_FEUILLE - HAUTEUR_DE_LA_FEUILLE);

/** Le haut de la feuille à l'écran : chaque arrêt met sa première ligne en haut, la feuille glisse de l'un à l'autre. */
export function hautDeLaFeuille(t: number): number {
  const cible = hautAUnArret;
  const arret = arretAuTemps(t);
  if (arret === 0) return cible(0);
  return Math.round(cible(arret - 1) + (cible(arret) - cible(arret - 1)) * doux(entre(t, ARRETS[arret].debut, ARRETS[arret].ecrit)));
}

/** Combien de lettres d'une ligne sont déjà écrites au temps t. */
export function lettresEcrites(ligne: LigneEcrite, t: number): number {
  const arret = MISE_EN_PAGE.arretDuParagraphe[ligne.paragraphe];
  let avant = 0;
  for (const l of MISE_EN_PAGE.lignes) {
    if (l === ligne) break;
    if (MISE_EN_PAGE.arretDuParagraphe[l.paragraphe] === arret) avant += l.texte.length;
  }
  const ecrites = Math.floor((t - ARRETS[arret].ecrit) * TEMPS.lettresParSeconde) - avant;
  return Math.min(ligne.texte.length, Math.max(0, ecrites));
}

/** La main écrit-elle, au temps t ? (pour le bruit de la plume) */
export function ecritureEnCours(t: number): boolean {
  return ARRETS.some((a) => t >= a.ecrit && t < a.finDeLEcriture);
}

/** Combien d'un dessin est tracé (0 à 1). */
export function traceDuDessin(t: number, arret: number): number {
  const a = ARRETS[arret];
  return a.finDuDessin > a.debutDuDessin ? entre(t, a.debutDuDessin, a.finDuDessin) : 0;
}

/** Un dessin se trace-t-il, au temps t ? (pour le bruit du crayon) */
export function dessinEnCours(t: number): boolean {
  return ARRETS.some((a) => t >= a.debutDuDessin && t < a.finDuDessin);
}

/** Les mains baissent la feuille : de combien de pixels elle descend. */
export function baisseDeLaLettre(t: number): number {
  const u = entre(t, TEMPS_DE_LA_FIN.baisse, TEMPS_DE_LA_FIN.lumiere);
  return Math.round(u * u * 300);
}

/** Le matin derrière la feuille (0 : la nuit bleue, 1 : le jour doré) : il se lève pendant toute la lettre. */
export function matin(t: number): number {
  return doux(entre(t, DEBUT_DE_L_ECRITURE, TEMPS_DE_LA_FIN.lumiere));
}

/** Où mène un appui : à la fin de ce qui s'écrit ou se trace, puis à l'arrêt suivant, puis à la fin. */
export function apresUnAppui(t: number): number {
  const etapes = [DEBUT_DE_L_ECRITURE, ...ARRETS.flatMap((a) => [a.finDuDessin, a.fin]), TEMPS_DE_LA_FIN.lumiere, TEMPS_DE_LA_FIN.fin];
  return etapes.find((d) => d > t + 0.01) ?? TEMPS_DE_LA_FIN.fin;
}

/** Les points d'un dessin, pour les tests. */
export const pointsDe = (traits: readonly Trait[]): Point[] => traits.flatMap((x) => [...x.points]);
