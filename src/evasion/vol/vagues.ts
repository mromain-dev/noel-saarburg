/**
 * Ce qui vient pendant le vol, et quand : tiré de la graine, toujours le même pour une graine.
 * Une liste par temps, triée par pas. Elle se tire une fois, en entrant dans le temps (jamais à chaque pas).
 *
 * - La sortie et le ciel : rien.
 * - La Sarre : des bonbons qui volent, des papillotes qui battent de leurs bouts de papier, en files qui ondulent,
 *   et de grosses sucettes qui tournent, lentes. Certaines papillotes entrent à la hauteur de la navette
 *   (elles « visent ») : un joueur qui ne bouge pas est touché.
 * - Les sapins : les trois silhouettes à chapeau, portées par leurs corbeaux, l'une après l'autre.
 */

import { generateur, melange } from '../../core/hasard';

export type SorteEnnemi = 'papillote' | 'sucette' | 'ombre';

/** Les quatre temps du vol, dans l'ordre. */
export type Temps = 'sortie' | 'sarre' | 'sapins' | 'ciel';

export const LES_TEMPS: readonly Temps[] = ['sortie', 'sarre', 'sapins', 'ciel'];

/** La durée de chaque temps, en pas fixes (1/50 s) : 30 s, 80 s, 80 s, 40 s. */
export const DUREE: Readonly<Record<Temps, number>> = { sortie: 1500, sarre: 4000, sapins: 4000, ciel: 2000 };

/** La hauteur où les ennemis volent : sous les ailes, en haut à gauche, et au-dessus du bas de l'écran. */
export const HAUT_DES_ENNEMIS = 28;
export const BAS_DES_ENNEMIS = 228;

export interface Vague {
  /** Le pas du temps où il entre, par la droite. */
  pas: number;
  sorte: SorteEnnemi;
  /** Sa hauteur d'entrée, en pixels (ignorée s'il vise). */
  y: number;
  /** Il entre à la hauteur de la navette. */
  vise: boolean;
  /** L'ampleur de son ondulation, en pixels. */
  ampleur: number;
  /** La durée d'une ondulation, en pas. */
  periode: number;
  /** Où il en est de son ondulation en entrant, de 0 à 1. */
  phase: number;
  /** Sa vitesse vers la gauche, en pixels par pas. */
  vitesse: number;
}

/** Ce qui vient dans un temps. Le numéro de reprise n'y entre pas : après une défaite, le temps revient le même. */
export function vaguesDu(graine: number, temps: Temps): Vague[] {
  if (temps === 'sarre') return vaguesDeLaSarre(graine);
  if (temps === 'sapins') return vaguesDesSapins(graine);
  return [];
}

const entre = (g: () => number, a: number, b: number) => a + (b - a) * g();

function vaguesDeLaSarre(graine: number): Vague[] {
  const g = generateur(melange(graine, 0x5a44, 1));
  const duree = DUREE.sarre;
  const vagues: Vague[] = [];
  // Trois secondes de calme pour voir la rivière, et trois à la fin pour la quitter.
  let p = 150;
  while (p < duree - 150) {
    const avance = p / duree;
    const r = g();
    if (r < 0.45) {
      // Une file de papillotes qui ondule.
      const n = 3 + Math.floor(g() * 3);
      const y = entre(g, 56, 200);
      const ampleur = entre(g, 8, 26);
      const periode = Math.round(entre(g, 70, 120));
      const vitesse = entre(g, 1.3, 1.8);
      for (let i = 0; i < n; i++) vagues.push({ pas: p + i * 14, sorte: 'papillote', y, vise: false, ampleur, periode, phase: 0, vitesse });
    } else if (r < 0.78) {
      // Une ou deux papillotes qui entrent à la hauteur de la navette.
      const n = avance > 0.4 && g() < 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        vagues.push({ pas: p + i * 30, sorte: 'papillote', y: 128, vise: true, ampleur: 3, periode: 60, phase: g(), vitesse: entre(g, 1.7, 2.2) });
      }
    } else {
      // De grosses sucettes, lentes, à des hauteurs différentes.
      const n = 2 + Math.floor(g() * 2);
      for (let i = 0; i < n; i++) {
        const y = HAUT_DES_ENNEMIS + 12 + ((i + g()) / n) * (BAS_DES_ENNEMIS - HAUT_DES_ENNEMIS - 24);
        vagues.push({ pas: p + i * 20, sorte: 'sucette', y, vise: false, ampleur: 6, periode: 150, phase: g(), vitesse: entre(g, 0.5, 0.8) });
      }
    }
    // Les vagues se rapprochent à mesure qu'on avance : de trois secondes à moins de deux.
    p += Math.round(entre(g, 150, 90) + (1 - avance) * 40 + g() * 40);
  }
  return vagues;
}

function vaguesDesSapins(graine: number): Vague[] {
  const g = generateur(melange(graine, 0x5a9, 2));
  const vagues: Vague[] = [];
  // Trois ombres : la deuxième arrive quand la première a eu le temps de se montrer.
  const entrees = [200, 1300, 2400];
  for (const pas of entrees) {
    vagues.push({ pas: pas + Math.floor(g() * 150), sorte: 'ombre', y: entre(g, 60, 190), vise: false, ampleur: 4, periode: 90, phase: g(), vitesse: 1.5 });
  }
  return vagues;
}
