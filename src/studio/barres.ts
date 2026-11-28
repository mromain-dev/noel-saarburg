import { H } from '../config';
import { type Rgb, couleurDeBarre, melanger } from '../gfx/copper';
import { rgb } from '../gfx/palette';

/**
 * Les barres copper de l'écran du studio (storyboard, plan 1) : trois barres, violet, turquoise et or,
 * qui montent et descendent derrière le logo. Le copper change la couleur du fond d'une ligne à l'autre :
 * chaque ligne ne gagne qu'une couleur, celle de sa barre.
 */

/** Les couleurs de l'écran du studio, hors logo. */
export const FOND = '#000022';
export const NEIGE = '#eeeeff';
export const NEIGE_LOIN = '#7788cc';
export const TEXTE = '#9988dd';

/** Les trois barres, de la teinte sombre (bord) à la teinte claire (milieu). */
export const RAMPES_DES_BARRES = [
  ['#110033', '#331144', '#552266', '#773399', '#9955bb', '#cc88ee', '#eeccff'],
  ['#001122', '#113344', '#225566', '#338888', '#44ccbb', '#88eedd', '#ccffff'],
  ['#220000', '#551100', '#aa3300', '#ee6611', '#ff9922', '#ffcc33', '#ffee88'],
] as const;

const RAMPES: Rgb[][] = RAMPES_DES_BARRES.map((r) => r.map(rgb));
/** Ligne autour de laquelle les barres oscillent, amplitude en lignes, vitesse en radians par seconde. */
const MILIEU = 128;
const AMPLITUDE = 80;
const VITESSE = 1.4;

/**
 * La couleur du fond de chaque ligne au temps t : la barre qui passe, ou le fond.
 * Les barres tournent l'une derrière l'autre : celle du devant cache les autres.
 * `presence` (de 0 à 1) les fait monter du fond, puis les y renvoie.
 */
export function fondDesLignes(t: number, presence = 1): Rgb[] {
  const fond = rgb(FOND);
  const barres = RAMPES.map((rampe, k) => {
    const angle = t * VITESSE + (k * 2 * Math.PI) / RAMPES.length;
    return { rampe, centre: MILIEU + Math.sin(angle) * AMPLITUDE, profondeur: Math.cos(angle) };
  }).sort((a, b) => a.profondeur - b.profondeur);
  return Array.from({ length: H }, (_, y) => {
    let c: Rgb = fond;
    for (const b of barres) c = couleurDeBarre(b.rampe, b.centre, y) ?? c;
    return presence >= 1 ? c : melanger(fond, c, Math.max(0, presence));
  });
}
