/**
 * L'écran de la ville, découpé en rectangles : la vue, la colonne de droite (boussole, flèches, vie, objet en main),
 * les huit cases de l'inventaire et le journal. Sans Phaser.
 * `zoneEn(x, y)` dit ce qu'il y a sous le doigt ou la souris ; `actionDeLaZone` le traduit en action.
 *
 *  ┌──────────────────────────────┬─────────┐
 *  │                              │ boussole│
 *  │        la vue de Peter       │ ↰  ↑  ↱ │
 *  │          224 × 152           │ ←  ↓  → │
 *  │                              │ vie     │
 *  │                              │ en main │
 *  ├──────────────────────────────┴─────────┤
 *  │ inventaire : huit cases de 24 × 24     │
 *  │ journal : quatre lignes de texte       │
 *  └────────────────────────────────────────┘
 *
 * Ces rectangles sont habillés d'images (le cadre de bois doré, voir `habillageDe`, rendu.ts) : scripts/interface-ville.ts
 * les lit pour recomposer le cadre. En changer un demande de relancer `npm run interface`.
 */

import type { Action } from '../input/actions';
import type { Mode } from './etat';

export interface Rect {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

/** La vue de Peter. */
export const VUE: Readonly<Rect> = { x: 8, y: 8, largeur: 224, hauteur: 152 };

/** La colonne de droite : 72 pixels. */
export const COLONNE: Readonly<Rect> = { x: 240, y: 8, largeur: 72, hauteur: 152 };

/** La boussole, en haut de la colonne. */
export const BOUSSOLE: Readonly<Rect> = { x: 240, y: 8, largeur: 72, hauteur: 20 };

/** Les six flèches, deux rangées de trois cases de 24 × 24 : ↰ ↑ ↱, puis ← ↓ →. */
export const FLECHES: readonly { action: Action; rect: Readonly<Rect> }[] = [
  { action: 'tourner-gauche', rect: { x: 240, y: 32, largeur: 24, hauteur: 24 } },
  { action: 'avancer', rect: { x: 264, y: 32, largeur: 24, hauteur: 24 } },
  { action: 'tourner-droite', rect: { x: 288, y: 32, largeur: 24, hauteur: 24 } },
  { action: 'pas-gauche', rect: { x: 240, y: 56, largeur: 24, hauteur: 24 } },
  { action: 'reculer', rect: { x: 264, y: 56, largeur: 24, hauteur: 24 } },
  { action: 'pas-droite', rect: { x: 288, y: 56, largeur: 24, hauteur: 24 } },
];

/** La rose de givre, au milieu de la boussole : la direction du regard s'y écrit. */
export const ROSE: Readonly<Rect> = { x: 266, y: 8, largeur: 20, hauteur: 20 };
/** Les deux cartouches de la boussole : ce qu'on verrait en tournant à gauche, à droite. */
export const CARTOUCHES: readonly Readonly<Rect>[] = [
  { x: 240, y: 11, largeur: 25, hauteur: 14 },
  { x: 287, y: 11, largeur: 25, hauteur: 14 },
];

/** La jauge de vie ; `TUBE` : le verre où la lumière monte, de gauche à droite. */
export const VIE: Readonly<Rect> = { x: 240, y: 84, largeur: 72, hauteur: 21 };
export const TUBE: Readonly<Rect> = { x: 249, y: 91, largeur: 55, hauteur: 8 };

/** La case de l'objet en main, dans son cadre au houx. */
export const EN_MAIN: Readonly<Rect> = { x: 264, y: 124, largeur: 24, hauteur: 24 };

/** Les huit cases de l'inventaire, sur une rangée. */
export const CASES: readonly Readonly<Rect>[] = Array.from({ length: 8 }, (_, i) => ({ x: 8 + i * 28, y: 168, largeur: 24, hauteur: 24 }));

/** Le journal : quatre lignes de 53 lettres (6 pixels chacune), la plus récente en bas. */
export const JOURNAL: Readonly<Rect> = { x: 1, y: 198, largeur: 318, hauteur: 52 };
export const LIGNES_VISIBLES = 4;

export type Zone =
  | { type: 'vue' }
  | { type: 'fleche'; action: Action }
  | { type: 'en-main' }
  | { type: 'case'; numero: number }
  | { type: 'journal' };

export function dans(r: Readonly<Rect>, x: number, y: number): boolean {
  return x >= r.x && y >= r.y && x < r.x + r.largeur && y < r.y + r.hauteur;
}

/** Ce qu'il y a au point (x, y) de l'écran (en pixels du jeu), ou null. */
export function zoneEn(x: number, y: number): Zone | null {
  if (dans(VUE, x, y)) return { type: 'vue' };
  for (const f of FLECHES) if (dans(f.rect, x, y)) return { type: 'fleche', action: f.action };
  if (dans(EN_MAIN, x, y)) return { type: 'en-main' };
  for (let i = 0; i < CASES.length; i++) if (dans(CASES[i], x, y)) return { type: 'case', numero: i + 1 };
  if (dans(JOURNAL, x, y)) return { type: 'journal' };
  return null;
}

/** L'action d'un toucher : la vue fait agir, une flèche déplace, « en main » sert, une case choisit l'objet. */
export function actionDeLaZone(zone: Zone | null): Action | null {
  if (!zone) return null;
  switch (zone.type) {
    case 'vue':
      return 'agir';
    case 'fleche':
      return zone.action;
    case 'en-main':
      return 'servir';
    case 'case':
      return `choix-${zone.numero}` as Action;
    default:
      return null;
  }
}

// ---------- L'écran de dialogue ----------
//  ┌────────────────────────────────────────┐
//  │ le gros plan de l'habitant, 320 × 160  │
//  ├────────────────────────────────────────┤
//  │ sa réplique, trois lignes              │
//  │ 1. les réponses, quatre au plus        │
//  └────────────────────────────────────────┘

/** Le gros plan de l'habitant. */
export const GROS_PLAN: Readonly<Rect> = { x: 0, y: 0, largeur: 320, hauteur: 160 };

/** La réplique : trois lignes de 53 lettres. */
export const REPLIQUE: Readonly<Rect> = { x: 1, y: 164, largeur: 318, hauteur: 36 };
export const LIGNES_DE_REPLIQUE = 3;
export const LETTRES_PAR_LIGNE = 53;

/** Les quatre lignes de réponses : « > 1. » puis le texte, 49 lettres au plus. */
export const REPONSES: readonly Readonly<Rect>[] = Array.from({ length: 4 }, (_, i) => ({ x: 0, y: 204 + i * 12, largeur: 320, hauteur: 12 }));
export const LETTRES_PAR_REPONSE = 49;

// ---------- La pièce de l'enfant (piece.ts) ----------

export type ZoneDeLaPiece = 'fenetre' | 'lit' | 'chat';

/** Les trois choses à toucher, de gauche à droite, avec leur place à l'écran (relevée sur l'image de la pièce 456 × 224). */
export const ZONES_DE_LA_PIECE: readonly { nom: ZoneDeLaPiece; rect: Readonly<Rect> }[] = [
  { nom: 'fenetre', rect: { x: 64, y: 38, largeur: 78, hauteur: 122 } },
  { nom: 'lit', rect: { x: 185, y: 125, largeur: 165, hauteur: 65 } },
  { nom: 'chat', rect: { x: 256, y: 128, largeur: 28, hauteur: 40 } },
];

/** L'image de la pièce occupe le haut de l'écran ; dessous, une bande de deux lignes pour le journal. */
export const IMAGE_DE_LA_PIECE: Readonly<Rect> = { x: 0, y: 0, largeur: 456, hauteur: 224 };
export const BANDE_DU_JOURNAL: Readonly<Rect> = { x: 0, y: 226, largeur: 320, hauteur: 30 };

/** La chose sous un point de l'écran (le chat d'abord : il est sur le lit), ou null. */
export function zoneDeLaPieceEn(x: number, y: number): ZoneDeLaPiece | null {
  for (const nom of ['chat', 'fenetre', 'lit'] as const) {
    const r = ZONES_DE_LA_PIECE.find((z) => z.nom === nom)!.rect;
    if (dans(r, x, y)) return nom;
  }
  return null;
}

/** L'action d'un toucher dans la pièce : « choix-n » pour la chose n° n, de gauche à droite. */
export function actionDansLaPiece(x: number, y: number): Action | null {
  const zone = zoneDeLaPieceEn(x, y);
  if (!zone) return null;
  return `choix-${ZONES_DE_LA_PIECE.findIndex((z) => z.nom === zone) + 1}` as Action;
}

/**
 * Le toucher selon le mode. La lettre relue se referme d'un toucher n'importe où (l'écran de défaite a son propre écran,
 * src/scenes/GuruScene.ts).
 * En dialogue : une ligne de réponse la choisit ; ailleurs, le toucher fait « agir » (finir la réplique, répondre).
 * Sinon : la zone sous le doigt.
 */
export function actionDuToucher(mode: Mode, x: number, y: number): Action | null {
  if (mode === 'lettre') return 'agir';
  if (mode === 'piece') return actionDansLaPiece(x, y);
  if (mode === 'dialogue') {
    const k = REPONSES.findIndex((r) => dans(r, x, y));
    return k >= 0 ? (`choix-${k + 1}` as Action) : 'agir';
  }
  return actionDeLaZone(zoneEn(x, y));
}
