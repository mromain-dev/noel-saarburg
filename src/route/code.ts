/**
 * Le code de la course : huit signes, d'où naît toute la course (le tracé, la météo, la circulation, les dangers).
 * Le même code donne la même course. Il s'affiche à la fin et sur l'écran de défaite (voir docs/route.md).
 *
 * L'alphabet a 32 signes, sans ceux qui se confondent : ni O ni 0, ni I ni 1.
 * Huit signes de 5 bits font 40 bits : le code et la graine vont de l'un à l'autre sans rien perdre.
 */

export const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Le nombre de signes d'un code. */
export const SIGNES = 8;

/** Le plus grand nombre qu'un code peut porter, plus un : 2^40. */
const PLAFOND = 2 ** (5 * SIGNES);

/** Le code de la partie normale : tout le monde court la même course. À confirmer par Mathieu. */
export const CODE_DU_JEU = 'SAARBURG';

/** La graine d'un code (un nombre de 0 à 2^40 − 1), ou null si le code n'en est pas un. Minuscules et espaces permis. */
export function graineDuCode(code: string): number | null {
  const propre = code.toUpperCase().replace(/[\s-]/g, '');
  if (propre.length !== SIGNES) return null;
  let g = 0;
  for (const c of propre) {
    const i = ALPHABET.indexOf(c);
    if (i < 0) return null;
    g = g * 32 + i;
  }
  return g;
}

/** Le code d'une graine. */
export function codeDeLaGraine(graine: number): string {
  let g = ((Math.floor(graine) % PLAFOND) + PLAFOND) % PLAFOND;
  let code = '';
  for (let i = 0; i < SIGNES; i++) {
    code = ALPHABET[g % 32] + code;
    g = Math.floor(g / 32);
  }
  return code;
}

/** La graine de la partie normale. */
export const GRAINE_DU_JEU = graineDuCode(CODE_DU_JEU) as number;

/** La ligne qui montre le code d'une course : dans le noir de la fin, et sur l'écran de défaite. */
export function ligneDuCode(graine: number): string {
  return `CODE DE LA ROUTE : ${codeDeLaGraine(graine)}`;
}

/** Ce que dit l'écran de défaite quand le temps tombe à zéro sur la route, et le code de la course dessous. */
export function recitDeLaDefaite(graine: number): string[] {
  return ['TU AS PERDU LA TRACE DANS LA NEIGE.', ligneDuCode(graine)];
}
