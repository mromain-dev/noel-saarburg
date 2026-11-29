/**
 * L'inventaire de Peter : huit cases, commun à tout le jeu (Peter le garde d'un monde à l'autre). Sans Phaser.
 * Des données simples, que l'état d'un niveau garde tel quel : une partie rejouée donne le même inventaire.
 *
 * Chaque sorte d'objet a sa règle : combien on peut en empiler dans une case (les boules de neige, six),
 * et s'il peut sortir de l'inventaire (la lettre, jamais).
 */

/** Le nombre de cases. */
export const CASES_D_INVENTAIRE = 8;

/** Une case pleine : une sorte d'objet, et combien. */
export interface Pile {
  objet: string;
  nombre: number;
}

export interface Inventaire {
  /** Les huit cases, de gauche à droite ; null : vide. Un objet garde sa case tant qu'il en reste. */
  cases: (Pile | null)[];
  /** Le numéro de la case en main (0 à 7), ou null : les mains vides. */
  enMain: number | null;
}

/** La règle d'une sorte d'objet. */
export interface RegleDObjet {
  /** Combien une case en tient : 1, l'objet ne s'empile pas. */
  max: number;
  /** Ne sort jamais de l'inventaire (la lettre). */
  garde?: boolean;
}

export type Regles = Readonly<Record<string, Readonly<RegleDObjet>>>;

/** Ce que rend `ajouter`. */
export type Ajout =
  /** L'objet est rangé. */
  | 'ajoute'
  /** La pile de cette sorte est déjà pleine : rien ne change. */
  | 'pile-pleine'
  /** Plus de case libre pour une nouvelle sorte : rien ne change. */
  | 'inventaire-plein';

export function inventaireVide(): Inventaire {
  return { cases: Array.from({ length: CASES_D_INVENTAIRE }, () => null), enMain: null };
}

const regle = (regles: Regles, objet: string): Readonly<RegleDObjet> => regles[objet] ?? { max: 1 };

/** Combien Peter en a (0 : aucun). */
export function possede(inv: Inventaire, objet: string): number {
  return inv.cases.find((c) => c?.objet === objet)?.nombre ?? 0;
}

/**
 * Range `nombre` objets de cette sorte : sur sa pile s'il en a déjà, sinon dans la première case libre.
 * Refusé en entier, sans rien changer, si la pile déborderait ou s'il n'y a plus de case.
 */
export function ajouter(inv: Inventaire, objet: string, regles: Regles, nombre = 1): Ajout {
  const { max } = regle(regles, objet);
  const pile = inv.cases.find((c) => c?.objet === objet);
  if (pile) {
    if (pile.nombre + nombre > max) return 'pile-pleine';
    pile.nombre += nombre;
    return 'ajoute';
  }
  if (nombre > max) return 'pile-pleine';
  const libre = inv.cases.indexOf(null);
  if (libre < 0) return 'inventaire-plein';
  inv.cases[libre] = { objet, nombre };
  return 'ajoute';
}

/**
 * Retire `nombre` objets de cette sorte. Refusé (false), sans rien changer, pour un objet gardé
 * ou s'il n'y en a pas assez. Une case vidée se libère ; si elle était en main, les mains se vident.
 */
export function retirer(inv: Inventaire, objet: string, regles: Regles, nombre = 1): boolean {
  if (regle(regles, objet).garde) return false;
  const i = inv.cases.findIndex((c) => c?.objet === objet);
  if (i < 0) return false;
  const pile = inv.cases[i]!;
  if (pile.nombre < nombre) return false;
  pile.nombre -= nombre;
  if (pile.nombre === 0) {
    inv.cases[i] = null;
    if (inv.enMain === i) inv.enMain = null;
  }
  return true;
}

/** Prend en main l'objet de la case `numero` (0 à 7). Une case vide ne se prend pas : rend false. */
export function prendreEnMain(inv: Inventaire, numero: number): boolean {
  if (!inv.cases[numero]) return false;
  inv.enMain = numero;
  return true;
}

/** L'objet en main, ou null. */
export function objetEnMain(inv: Inventaire): string | null {
  return inv.enMain === null ? null : (inv.cases[inv.enMain]?.objet ?? null);
}

/** Les sortes d'objets rangés, dans l'ordre des cases. */
export function sortes(inv: Inventaire): string[] {
  return inv.cases.flatMap((c) => (c ? [c.objet] : []));
}
