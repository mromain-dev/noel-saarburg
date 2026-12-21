/**
 * Ce qui vient pendant le vol, et quand : tiré de la graine, toujours le même pour une graine.
 * Une liste par temps, triée par pas. Elle se tire une fois, en entrant dans le temps (jamais à chaque pas).
 *
 * - La sortie et le ciel : rien.
 * - La Sarre : des bonbons qui volent, des papillotes qui battent de leurs bouts de papier, en files qui ondulent,
 *   en deux files qui laissent le milieu libre, en pointe de flèche, et de grosses sucettes qui tournent, lentes.
 *   Certaines papillotes entrent à la hauteur de la navette (elles « visent ») : un joueur qui ne bouge pas est touché.
 *   Calme au début, dense à la fin : les vagues se rapprochent et grossissent à mesure qu'on avance.
 * - Les sapins : dix silhouettes à chapeau, portées par leurs corbeaux, parfois deux ensemble, et trois fois
 *   la grande ombre, portée par deux corbeaux ; la dernière vient vers la fin.
 */

import { W } from '../../config';
import { generateur, melange } from '../../core/hasard';

/** `grande` : la grande ombre, portée par deux corbeaux. */
export type SorteEnnemi = 'papillote' | 'sucette' | 'ombre' | 'grande';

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
  /** Une ombre : où elle s'arrête pour guetter, en pixels depuis la gauche (0 pour un bonbon). */
  guet: number;
  /** Une ombre : elle guette à cette hauteur au-dessus (négatif) ou au-dessous de la navette, chacune la sienne. */
  ecart: number;
}

/** Ce qui vient dans un temps. Le numéro de reprise n'y entre pas : après une défaite, le temps revient le même. */
export function vaguesDu(graine: number, temps: Temps): Vague[] {
  if (temps === 'sarre') return vaguesDeLaSarre(graine);
  if (temps === 'sapins') return vaguesDesSapins(graine);
  return [];
}

const entre = (g: () => number, a: number, b: number) => a + (b - a) * g();

/** Un bonbon de plus dans la liste. */
function bonbon(vagues: Vague[], pas: number, sorte: SorteEnnemi, y: number, vise: boolean, ampleur: number, periode: number, phase: number, vitesse: number): void {
  vagues.push({ pas, sorte, y, vise, ampleur, periode, phase, vitesse, guet: 0, ecart: 0 });
}

function vaguesDeLaSarre(graine: number): Vague[] {
  const g = generateur(melange(graine, 0x5a44, 1));
  const duree = DUREE.sarre;
  const vagues: Vague[] = [];
  // Trois secondes de calme pour voir la rivière, et trois à la fin pour la quitter.
  let p = 150;
  while (p < duree - 150) {
    const avance = p / duree;
    // Passé le milieu, les vagues grossissent d'un bonbon.
    const plus = avance > 0.5 ? 1 : 0;
    const r = g();
    if (r < 0.3) {
      // Une file de papillotes qui ondule.
      const n = 3 + plus + Math.floor(g() * 3);
      const y = entre(g, 56, 200);
      const ampleur = entre(g, 8, 26);
      const periode = Math.round(entre(g, 70, 120));
      const vitesse = entre(g, 1.3, 1.8);
      for (let i = 0; i < n; i++) bonbon(vagues, p + i * 14, 'papillote', y, false, ampleur, periode, 0, vitesse);
    } else if (r < 0.45) {
      // Deux files, une en haut, une en bas, qui ondulent à contretemps : le milieu reste libre.
      const n = 3 + plus;
      const ecart = entre(g, 46, 64);
      const milieu = entre(g, 110, 146);
      const periode = Math.round(entre(g, 80, 120));
      const vitesse = entre(g, 1.3, 1.7);
      for (let i = 0; i < n; i++) {
        bonbon(vagues, p + i * 14, 'papillote', milieu - ecart, false, 12, periode, 0, vitesse);
        bonbon(vagues, p + i * 14, 'papillote', milieu + ecart, false, 12, periode, 0.5, vitesse);
      }
    } else if (r < 0.58) {
      // Une pointe de flèche : cinq papillotes, celle du milieu devant.
      const y = entre(g, 70, 186);
      const vitesse = entre(g, 1.4, 1.8);
      for (let i = -2; i <= 2; i++) bonbon(vagues, p + Math.abs(i) * 10, 'papillote', y + i * 15, false, 3, 90, 0, vitesse);
    } else if (r < 0.82) {
      // Une à trois papillotes qui entrent à la hauteur de la navette.
      const n = 1 + plus + (avance > 0.3 && g() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) bonbon(vagues, p + i * 30, 'papillote', 128, true, 3, 60, g(), entre(g, 1.7, 2.2));
    } else {
      // De grosses sucettes, lentes, à des hauteurs différentes.
      const n = 2 + Math.floor(g() * 2);
      for (let i = 0; i < n; i++) {
        const y = HAUT_DES_ENNEMIS + 12 + ((i + g()) / n) * (BAS_DES_ENNEMIS - HAUT_DES_ENNEMIS - 24);
        bonbon(vagues, p + i * 20, 'sucette', y, false, 6, 150, g(), entre(g, 0.6, 0.9));
      }
    }
    // Les vagues se rapprochent à mesure qu'on avance : de plus de trois secondes à une seconde et demie.
    p += Math.round(170 - 95 * avance + g() * 30);
  }
  // Une vague peut commencer avant la fin de la précédente : la liste se range par pas (le tri garde l'ordre des égaux).
  return vagues.sort((a, b) => a.pas - b.pas);
}

/** Où une ombre guette, depuis la gauche : à droite de l'écran (en 16/9, loin de la navette). */
export const GUET_X = W - 70;

/** Quand viennent les petites ombres des sapins, en pas (à un peu plus de deux secondes près), et les trois grandes. */
const PETITES = [150, 500, 850, 1500, 1850, 2200, 2550, 2850];
const GRANDES = [1150, 2350, 3150];

/**
 * Les six places où une petite ombre guette, prises tour à tour : l'écart à `GUET_X`, et la hauteur au-dessus (négatif)
 * ou au-dessous de la navette. Deux places sont toujours écartées d'au moins douze pixels en large : deux ombres ne se
 * cachent pas. Six suffisent : une ombre reste au plus 24 secondes, et il n'en vient pas plus de six dans ce temps.
 */
const PLACES_DE_GUET: readonly (readonly [number, number])[] = [
  [-40, -26],
  [20, 24],
  [-16, 2],
  [8, -32],
  [-28, 32],
  [-4, -14],
];
/** La grande ombre guette plus à gauche, devant les petites. */
export const GUET_DE_LA_GRANDE = GUET_X - 70;

function vaguesDesSapins(graine: number): Vague[] {
  const g = generateur(melange(graine, 0x5a9, 2));
  const vagues: Vague[] = [];
  // Deux fois, deux ombres viennent ensemble, l'une en haut, l'autre en bas : jamais la première.
  const paireA = 1 + Math.floor(g() * 3);
  const paireB = 4 + Math.floor(g() * 4);
  let place = Math.floor(g() * PLACES_DE_GUET.length);
  const petite = (pas: number, y: number): void => {
    const [dx, ecart] = PLACES_DE_GUET[place++ % PLACES_DE_GUET.length];
    vagues.push({ pas, sorte: 'ombre', y, vise: false, ampleur: 4, periode: 90, phase: g(), vitesse: 1.5, guet: GUET_X + dx, ecart });
  };
  for (let i = 0; i < PETITES.length; i++) {
    const pas = PETITES[i] + Math.floor(g() * 120);
    if (i === paireA || i === paireB) {
      petite(pas, 76);
      petite(pas + 40, 180);
    } else petite(pas, entre(g, 60, 190));
  }
  // La grande ombre, lente : elle vient seule, la dernière vers la fin.
  for (const pas of GRANDES) {
    vagues.push({ pas: pas + Math.floor(g() * 80), sorte: 'grande', y: entre(g, 90, 160), vise: false, ampleur: 5, periode: 140, phase: g(), vitesse: 1, guet: GUET_DE_LA_GRANDE, ecart: 0 });
  }
  return vagues.sort((a, b) => a.pas - b.pas);
}
