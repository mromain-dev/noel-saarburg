import { amiga, rgb } from './palette';

/**
 * Le copper de l'Amiga : un petit processeur qui change les registres de couleur pendant que l'écran se dessine,
 * d'une ligne à l'autre. Chaque ligne garde au plus 32 couleurs, mais l'écran entier peut en montrer davantage :
 * ciel en dégradé, barres de couleur, eau qui ondule.
 */

export type Rgb = readonly [number, number, number];

/** Ce que le copper change sur une ligne : registre de la palette → nouvelle teinte. */
export type ChangementsCopper = ReadonlyMap<number, Rgb>;

/** Une liste copper : pour chaque ligne, les registres changés, ou rien. */
export type Copper = (y: number) => ChangementsCopper | undefined;

/** Mélange deux teintes, puis ramène le résultat aux teintes de l'Amiga. */
export function melanger(a: Rgb, b: Rgb, t: number): Rgb {
  return [amiga(a[0] + (b[0] - a[0]) * t), amiga(a[1] + (b[1] - a[1]) * t), amiga(a[2] + (b[2] - a[2]) * t)];
}

/** Un dégradé sur `lignes` lignes, qui passe par les étapes données (de haut en bas) : une teinte Amiga par ligne. */
export function degrade(etapes: readonly string[], lignes: number): Rgb[] {
  const cles = etapes.map(rgb);
  if (cles.length === 1 || lignes <= 1) return Array.from({ length: Math.max(0, lignes) }, () => melanger(cles[0], cles[0], 0));
  return Array.from({ length: lignes }, (_, y) => {
    const u = (y / (lignes - 1)) * (cles.length - 1);
    const i = Math.min(cles.length - 2, Math.floor(u));
    return melanger(cles[i], cles[i + 1], u - i);
  });
}

/**
 * Une barre copper : une rampe de teintes, de la plus sombre à la plus claire, posée en miroir autour de sa ligne centrale.
 * Renvoie la teinte de la ligne y, ou null si la barre ne la couvre pas.
 */
export function couleurDeBarre(rampe: readonly Rgb[], centre: number, y: number): Rgb | null {
  const d = Math.abs(y - Math.round(centre));
  return d < rampe.length ? rampe[rampe.length - 1 - d] : null;
}
