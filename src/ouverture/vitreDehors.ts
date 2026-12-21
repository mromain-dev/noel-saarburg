import { H, W } from '../config';
import { type Travail, dUnTrait } from '../core/preparation';
import { rgb } from '../gfx/palette';
import { emballer } from '../gfx/tampon';
import { CARREAUX, type Carreau, carreauxDesCotes, dansRect } from './carreaux';
import { bruit } from './givre';

/**
 * La fenêtre vue du dehors, en plein écran, à la fin de la montée (storyboard, plan 3) : les carreaux couverts de givre,
 * éclairés de l'intérieur, dans le bois sombre des montants. Le quadrillage est celui du dedans, à l'envers :
 * le fondu en tramage tombe pile sur la fenêtre vue de la pièce.
 * Ses couleurs sont à la fois dans la palette de la montée et dans celle de la fenêtre : le fondu ne dépasse jamais
 * 32 couleurs par ligne.
 */

export const COULEURS_VITRE_DEHORS = {
  bois: '#440000',
  boisClair: '#772200',
  givre: '#eeeeff',
  lueur: '#dd9944',
  lueurVive: '#ee9922',
} as const;

const C = COULEURS_VITRE_DEHORS;

/** La largeur de la fenêtre d'origine, celle où sont décrits les carreaux du milieu. */
const LARGEUR_DE_LA_FENETRE = 320;
/** Où commence la fenêtre d'origine sur l'écran : elle est centrée, les carreaux des côtés remplissent le reste. */
export const DECALAGE_DE_LA_FENETRE = Math.max(0, Math.floor((W - LARGEUR_DE_LA_FENETRE) / 2));
/** Tous les carreaux, dans le repère de la fenêtre d'origine : ceux des côtés ont un x négatif ou au-delà de 320. */
const TOUS: readonly Carreau[] = [...CARREAUX, ...carreauxDesCotes(W).map((c) => ({ ...c, x: c.x - DECALAGE_DE_LA_FENETRE }))];

/**
 * La couleur du pixel (x, y) de la fenêtre vue du dehors. x se compte depuis le bord gauche de la fenêtre d'origine
 * (de 0 à 319) : sur l'écran, c'est x moins DECALAGE_DE_LA_FENETRE. Les côtés sont en x négatif et au-delà de 319.
 * Vue du dehors, la fenêtre est retournée autour de son milieu, qui est aussi le milieu de l'écran.
 */
export function couleurDeLaVitreDuDehors(x: number, y: number): string {
  const xm = LARGEUR_DE_LA_FENETRE - 1 - x;
  let c: Carreau | null = null;
  for (let k = 0; k < TOUS.length && !c; k++) if (dansRect(TOUS[k], xm, y)) c = TOUS[k];
  if (!c) {
    // Le bois : un fil plus clair sur le bord des montants, pour le relief.
    const bord = TOUS.some((k) => dansRect({ x: k.x - 1, y: k.y - 1, w: k.w + 2, h: k.h + 2 }, xm, y));
    return bord || bruit(x >> 1, y) < 0.08 ? C.boisClair : C.bois;
  }
  const marge = Math.min(xm - c.x, c.x + c.w - 1 - xm, y - c.y, c.y + c.h - 1 - y);
  if (marge < 2) return C.lueurVive;
  const v = bruit(x * 3 + 5, y * 5 + 1);
  // La lueur de la pièce perce davantage au milieu du carreau.
  const milieu = 1 - Math.min(1, marge / (Math.min(c.w, c.h) / 2));
  if (v < 0.5 + 0.25 * milieu) return C.givre;
  return v < 0.88 ? C.lueur : C.lueurVive;
}

let vitre: Int32Array | null = null;

/** La fenêtre vue du dehors sur tout l'écran (W × H), un pixel de 32 bits chacun : elle ne bouge pas, calculée une fois pour la montée et la fenêtre. */
export const vitreDuDehors = (): Int32Array => vitre ?? dUnTrait(vitreParMorceaux());

/** Le même calcul, seize lignes à la fois (src/core/preparation.ts). */
export function* vitreParMorceaux(): Travail<Int32Array> {
  if (vitre) return vitre;
  const mots = new Map<string, number>();
  const octets = new Uint8Array(0);
  for (const hex of Object.values(C)) mots.set(hex, emballer(rgb(hex), octets));
  const faite = new Int32Array(W * H);
  for (let y = 0; y < H; y++) {
    if (y > 0 && y % 16 === 0) yield;
    for (let x = 0; x < W; x++) faite[y * W + x] = mots.get(couleurDeLaVitreDuDehors(x - DECALAGE_DE_LA_FENETRE, y)) ?? 0;
  }
  vitre = faite;
  return faite;
}
