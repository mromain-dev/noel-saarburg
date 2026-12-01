import type { Rgb } from './copper.ts';
import type { Poser } from './lutin.ts';
import { bayer } from './palette.ts';

/**
 * Les effets calculés : ce qui est trop petit et trop nombreux pour une planche d'images (neige, pluie, étincelles, fumée, brume).
 * Sur l'Amiga, c'étaient des points et de petits bobs posés par le code. Ici, tous suivent le même contrat et les mêmes outils.
 * La méthode et les règles : docs/effets.md.
 */

/** Un effet se dessine en deux passes : derrière les personnages, puis devant eux. */
export type Couche = 'derriere' | 'devant';

export interface Effet {
  /** Un pas de 1/50 de seconde. */
  pas(): void;
  /** Dessine une des deux couches. */
  dessiner(poser: Poser, couche: Couche): void;
  /** L'effet ne produit plus rien : ce qui est en l'air finit sa course. */
  arreter(): void;
  /** Vrai quand l'effet arrêté n'a plus rien à montrer : on peut le retirer. */
  readonly fini: boolean;
}

/** La hauteur du sol à chaque colonne de l'écran : là où un flocon se pose, où une goutte éclate. */
export type Sol = (x: number) => number;

/** Un nombre de 0 à 1, toujours le même pour le même n : du hasard sans mémoire, pour ce qui ne doit pas changer d'une image à l'autre. */
export function hachage(n: number, graine = 0): number {
  return ((Math.imul(Math.floor(n) + 1 + graine * 7919, 2654435761) >>> 0) % 100000) / 100000;
}

/** Un bruit lisse, de -1 à 1 : il varie doucement quand x avance (le vent, une flamme, le bord d'une brume). */
export function bruit(x: number, graine = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hachage(i, graine);
  return a * 2 - 1 + (hachage(i + 1, graine) - a) * 2 * u;
}

/** Le vent au temps t (en secondes) : une valeur de base, plus un souffle lent qui monte et retombe. */
export function vent(t: number, base: number, souffle: number, graine = 5): number {
  return base + souffle * bruit(t * 0.3, graine);
}

/**
 * Pose un pixel présent à moitié, sans transparence : selon sa présence (de 0 à 1), le pixel est posé ou non, d'après la trame de Bayer.
 * Aucune teinte nouvelle n'entre dans la ligne : c'est la façon Amiga de fondre une image.
 */
export function poserTrame(poser: Poser, x: number, y: number, c: Rgb, presence = 1): void {
  const px = Math.floor(x);
  const py = Math.floor(y);
  if (presence >= 1 || presence > bayer(px, py)) poser(px, py, c);
}

/** La teinte d'une rampe (de la plus sombre à la plus claire) pour u de 0 à 1. */
export function teinteDeRampe(rampe: readonly Rgb[], u: number): Rgb {
  return rampe[Math.min(rampe.length - 1, Math.max(0, Math.floor(u * rampe.length)))];
}
