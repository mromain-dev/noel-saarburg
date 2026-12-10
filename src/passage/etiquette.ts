/**
 * L'étiquette de la disquette, en vectoriel : l'enfant y trace le numéro au crayon, puis une étoile qu'il colorie,
 * trait après trait, comme les dessins de sa lettre (src/bouteille/lettre.ts). Sans Phaser.
 * Les points sont dans le repère de la face de la disquette (58 × 62, le coin haut gauche en 0, 0).
 */
import { gribouiller } from '../bouteille/lettre';
import { type Point, type Trait, longueur } from '../vectoriel/moteur';

/** Le papier de l'étiquette, dans le repère de la face. */
export const PAPIER = { x: 8, y: 26, w: 40, h: 32 } as const;

const CRAYON = '#3a386e';
const LIGNE = '#c4cce8';
const ROUGE = '#e04a3a';
const JAUNE = '#fac428';

/** Les chiffres d'un enfant, chacun dans une boîte de 12 × 20, en un ou deux traits. */
const CHIFFRES: Record<string, Point[][]> = {
  '0': [[[6, 0], [1, 4], [1, 16], [6, 20], [11, 16], [11, 4], [6, 0]]],
  '1': [[[3, 5], [7, 1], [7, 20]], [[4, 20], [10, 20]]],
  '2': [[[1, 5], [3, 1], [8, 0], [11, 3], [11, 7], [1, 20], [12, 20]]],
  '3': [[[1, 2], [6, 0], [11, 3], [10, 8], [5, 10], [11, 13], [11, 18], [6, 20], [1, 18]]],
  '4': [[[9, 20], [9, 0], [1, 14], [12, 14]]],
  '5': [[[11, 0], [2, 0], [1, 9], [6, 7], [11, 10], [11, 17], [6, 20], [1, 18]]],
  '6': [[[10, 1], [5, 1], [1, 8], [1, 17], [5, 20], [10, 18], [11, 13], [7, 10], [1, 12]]],
  '7': [[[1, 0], [12, 0], [5, 20]], [[4, 10], [10, 10]]],
  '8': [[[6, 10], [2, 7], [2, 3], [6, 0], [10, 3], [10, 7], [6, 10], [1, 14], [2, 19], [6, 20], [10, 19], [11, 14], [6, 10]]],
  '9': [[[11, 8], [6, 10], [2, 7], [2, 3], [6, 0], [10, 2], [11, 8], [10, 20]]],
};

/** Une étoile à cinq branches, un peu de travers, comme dessinée à main levée. */
function etoile(cx: number, cy: number, grand: number, petit: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + 8 + i * 36) * Math.PI) / 180;
    const r = i % 2 === 0 ? grand : petit;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

/** Les lignes du papier, déjà là avant que l'enfant dessine. */
export const LIGNES_DU_PAPIER: Trait[] = [34, 40, 46, 52].map((y) => ({ couleur: LIGNE, points: [[PAPIER.x + 2, y], [PAPIER.x + PAPIER.w - 2, y]], epaisseur: 1 }));

/** Ce que l'enfant trace sur l'étiquette, dans l'ordre : le numéro, puis l'étoile, son contour et son coloriage. */
export function traitsDeLEtiquette(numero: number): Trait[] {
  const traits: Trait[] = [];
  const chiffres = [...String(numero)];
  const largeur = chiffres.length > 1 ? 9 : 13;
  const echelle = chiffres.length > 1 ? 0.75 : 1.05;
  chiffres.forEach((ch, k) => {
    for (const ligne of CHIFFRES[ch] ?? []) {
      traits.push({ couleur: CRAYON, epaisseur: 2, points: ligne.map(([x, y]) => [PAPIER.x + 4 + k * largeur + x * echelle, PAPIER.y + 5 + y * echelle] as Point) });
    }
  });
  const forme = etoile(PAPIER.x + PAPIER.w - 9, PAPIER.y + 9, 7, 3);
  traits.push({ couleur: ROUGE, epaisseur: 1, points: [...forme, forme[0]] });
  traits.push(gribouiller(JAUNE, forme, 1.5));
  return traits;
}

/** Les traits coupés à `part` (0 à 1) de leur longueur totale : ce que la main a déjà tracé. */
export function couperLesTraits(traits: readonly Trait[], part: number): Trait[] {
  if (part >= 1) return [...traits];
  let reste = Math.max(0, part) * traits.reduce((s, t) => s + longueur(t.points), 0);
  const out: Trait[] = [];
  for (const t of traits) {
    if (reste <= 0) break;
    const l = longueur(t.points);
    if (l <= reste) {
      out.push(t);
      reste -= l;
      continue;
    }
    const pts: Point[] = [t.points[0]];
    for (let i = 1; i < t.points.length && reste > 0; i++) {
      const [x1, y1] = t.points[i - 1];
      const [x2, y2] = t.points[i];
      const s = Math.hypot(x2 - x1, y2 - y1);
      const u = Math.min(1, reste / (s || 1));
      pts.push([x1 + (x2 - x1) * u, y1 + (y2 - y1) * u]);
      reste -= s;
    }
    out.push({ ...t, points: pts });
    break;
  }
  return out;
}

/** Ce que fait le stylo à un moment du dessin : les traits déjà faits, où est sa pointe, s'il est levé, sa couleur. */
export interface EtatDuTrace {
  traits: Trait[];
  pointe: Point;
  leve: boolean;
  couleur: string;
}

/** Le stylo levé va plus vite d'un trait au suivant qu'il ne dessine : son trajet compte pour cette part de sa longueur. */
const TRAJET_LEVE = 0.5;

/**
 * Le dessin à `part` (0 à 1) de son temps : le stylo dessine chaque trait, puis se lève et va au début du suivant.
 * Avant le premier trait, il est levé au-dessus du début ; à la fin, levé au-dessus du dernier point.
 */
export function etatDuTrace(traits: readonly Trait[], part: number): EtatDuTrace {
  const premier = traits[0];
  if (!premier) return { traits: [], pointe: [PAPIER.x, PAPIER.y], leve: true, couleur: CRAYON };
  const morceaux: { trait: number; leve: boolean; longueur: number }[] = [];
  traits.forEach((t, i) => {
    if (i > 0) {
      const a = traits[i - 1].points.at(-1)!;
      const b = t.points[0];
      morceaux.push({ trait: i, leve: true, longueur: Math.hypot(b[0] - a[0], b[1] - a[1]) * TRAJET_LEVE });
    }
    morceaux.push({ trait: i, leve: false, longueur: longueur(t.points) });
  });
  const total = morceaux.reduce((s, m) => s + m.longueur, 0);
  if (part <= 0) return { traits: [], pointe: premier.points[0], leve: true, couleur: premier.couleur };
  if (part >= 1) {
    const dernier = traits.at(-1)!;
    return { traits: [...traits], pointe: dernier.points.at(-1)!, leve: true, couleur: dernier.couleur };
  }
  let reste = part * total;
  const faits: Trait[] = [];
  for (const m of morceaux) {
    const t = traits[m.trait];
    if (reste > m.longueur) {
      reste -= m.longueur;
      if (!m.leve) faits.push(t);
      continue;
    }
    if (m.leve) {
      const a = traits[m.trait - 1].points.at(-1)!;
      const b = t.points[0];
      const u = m.longueur > 0 ? reste / m.longueur : 1;
      return { traits: faits, pointe: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], leve: true, couleur: t.couleur };
    }
    const coupe = couperLesTraits([t], m.longueur > 0 ? reste / m.longueur : 1)[0];
    if (coupe) faits.push(coupe);
    return { traits: faits, pointe: coupe?.points.at(-1) ?? t.points[0], leve: false, couleur: t.couleur };
  }
  const dernier = traits.at(-1)!;
  return { traits: faits, pointe: dernier.points.at(-1)!, leve: true, couleur: dernier.couleur };
}
