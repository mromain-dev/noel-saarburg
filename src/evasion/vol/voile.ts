/**
 * Le voile entre deux temps du vol (docs/evasion.md, « Retouche du 20 décembre 2026, après l'essai sur iPad »).
 * Sans Phaser, sans image : des nombres seuls, testés.
 *
 * Entre la Sarre et les sapins, une bourrasque de neige ; entre les sapins et le ciel, la navette traverse les nuages.
 * Le voile monte à la fin du temps, couvre tout l'écran un court instant (la musique s'y tait, ou la cymbale y sonne),
 * et tout le décor change d'un coup derrière lui. Puis il se lève sur le nouveau. Plus de couture : avant, chaque plan
 * changeait à sa vitesse, et les plans lointains gardaient l'ancien décor près d'une minute, aux bords hachés.
 * La sortie et la Sarre partagent leurs bandes : entre elles, pas de voile.
 */

import { DUREE, LES_TEMPS, type Temps } from './vagues';

export type Voile = 'bourrasque' | 'nuages';

/** Le voile qui ferme un temps et ouvre le suivant. */
export const VOILE_APRES: Readonly<Partial<Record<Temps, Voile>>> = { sarre: 'bourrasque', sapins: 'nuages' };

/**
 * Le minutage, en pas de 1/50 de seconde : le voile monte en deux secondes, couvre tout de part et d'autre du
 * changement de temps (le silence de la musique avant la forêt, la cymbale à l'entrée du ciel), puis se lève en
 * deux secondes et demie.
 */
export const VOILE = { monte: 100, tenue: 18, leve: 125 } as const;

/** Le temps d'avant (`null` pour le premier). */
function avant(temps: Temps): Temps | null {
  const r = LES_TEMPS.indexOf(temps);
  return r > 0 ? LES_TEMPS[r - 1] : null;
}

/** Une montée douce, de 0 à 1024 (`x` de 0 à 1024) : lente au départ et à l'arrivée. */
function doux(x: number): number {
  const v = x < 0 ? 0 : x > 1024 ? 1024 : x;
  return ((v * v * (3072 - 2 * v)) / 1048576) | 0;
}

/**
 * Le voile du moment : lequel, ou `null`. `suite` : on vient du temps d'avant sans reprise (après une reprise,
 * le temps recommence sans voile).
 */
export function voileDu(temps: Temps, pasDuTemps: number, suite: boolean): Voile | null {
  const fin = VOILE_APRES[temps];
  if (fin && DUREE[temps] - pasDuTemps < VOILE.tenue + VOILE.monte) return fin;
  const a = avant(temps);
  const debut = suite && a ? VOILE_APRES[a] : undefined;
  if (debut && pasDuTemps < VOILE.tenue + VOILE.leve) return debut;
  return null;
}

/** La force du voile, de 0 (rien) à 1024 (il couvre tout), un entier. Mêmes arguments que `voileDu`. */
export function forceDuVoile(temps: Temps, pasDuTemps: number, suite: boolean): number {
  if (VOILE_APRES[temps]) {
    const reste = DUREE[temps] - pasDuTemps;
    if (reste <= VOILE.tenue) return 1024;
    if (reste < VOILE.tenue + VOILE.monte) return doux((((VOILE.tenue + VOILE.monte - reste) * 1024) / VOILE.monte) | 0);
  }
  const a = avant(temps);
  if (suite && a && VOILE_APRES[a]) {
    if (pasDuTemps < VOILE.tenue) return 1024;
    if (pasDuTemps < VOILE.tenue + VOILE.leve) return doux(1024 - ((((pasDuTemps - VOILE.tenue) * 1024) / VOILE.leve) | 0));
  }
  return 0;
}
