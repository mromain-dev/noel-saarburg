import { H } from '../config';
import { bayer, rgb } from '../gfx/palette';
import { bruit } from '../ouverture/givre';

/**
 * Le décor de raccord de la rue : sur chaque jointure entre deux images Gemini, un grand sapin enneigé, décoré,
 * planté sur une culée de pierre coiffée de neige. Il cache la bande tramée du raccord et le changement de sol
 * (la rivière du quai d'un côté, la rue enneigée de l'autre). Il avance avec la rue ; le porteur passe derrière.
 * Dessiné par code en attendant, peut-être, un sapin dessiné avec Gemini (voir docs/prompts-gemini.md).
 */

/** Demi-largeur de la culée, hauteur du sapin (son pied est sur la culée), demi-largeur de sa base, nombre d'étages. */
export const RACCORD_DECOR = { culee: 36, hauteurSapin: 178, demiBase: 46, etages: 6 } as const;

const PIERRE = ['#2a2440', '#3a3358', '#4c4670', '#5e5a86'].map(rgb);
const JOINT = rgb('#1a1428');
const NEIGE = [rgb('#f0f2ff'), rgb('#c8cff2'), rgb('#9aa6e0')];
const VERTS = ['#071a12', '#0d2e1e', '#14432b', '#1d5a38', '#2b7347'].map(rgb);
const TRONC = rgb('#3a2214');
const LUMIERES = ['#ffcc44', '#ff6644', '#ffeeaa', '#66ddff', '#ff88cc'].map(rgb);
const ETOILE = [rgb('#fff6cc'), rgb('#f5c451')];

type Poser = (x: number, y: number, c: readonly number[]) => void;

/** Dessine le décor de raccord centré sur la colonne `cx` de l'écran, le trottoir à la ligne `sol`. */
export function dessinerRaccord(poser: Poser, cx: number, sol: number, t: number): void {
  const { culee, hauteurSapin, demiBase, etages } = RACCORD_DECOR;
  if (cx < -demiBase - 10 || cx > 330 + demiBase) return;

  // La culée de pierre : des rangs de blocs, la neige dessus.
  const haut = sol - 8;
  for (let y = haut; y < H; y++) {
    const rang = Math.floor((y - haut) / 7);
    const decal = rang % 2 ? 6 : 0;
    for (let x = cx - culee; x <= cx + culee; x++) {
      const lx = x - (cx - culee);
      let c: readonly number[];
      if (y < haut + 3) c = NEIGE[y === haut ? 0 : bayer(x, y) < 0.5 ? 0 : 1];
      else if ((y - haut) % 7 === 0 || (lx + decal) % 12 === 0) c = JOINT;
      else {
        // Lumière venant de la gauche, un peu de grain dans la pierre.
        const k = Math.floor((1 - lx / (2 * culee)) * 2.4 + bruit(x >> 1, y >> 1) * 1.2);
        c = PIERRE[Math.max(0, Math.min(PIERRE.length - 1, k))];
      }
      poser(x, y, c);
    }
  }

  // Le tronc, puis le grand sapin : des étages en dents de scie, de la neige sur le dessus de chaque étage.
  const pied = haut - 1;
  for (let y = pied - 6; y <= pied; y++) for (let x = cx - 3; x <= cx + 3; x++) poser(x, y, TRONC);
  const base = pied - 6;
  const pointe = base - hauteurSapin;
  for (let y = Math.max(0, pointe); y <= base; y++) {
    const u = (y - pointe) / hauteurSapin;
    const etage = Math.min(etages - 1, Math.floor(u * etages));
    const v = u * etages - etage;
    const demi = (3 + ((etage + 1) / etages) * demiBase) * (0.5 + 0.5 * v);
    for (let x = Math.floor(cx - demi - 1); x <= Math.ceil(cx + demi + 1); x++) {
      const dx = x - cx;
      const bord = Math.abs(dx) / demi;
      if (bord > 1 + (bruit(x, y) - 0.5) * 0.12) continue;
      let c: readonly number[];
      if (v < 0.14 + 0.05 * bruit(x, etage)) c = NEIGE[bayer(x, y) < 0.6 - v * 2 ? 0 : 1];
      else if (bord > 0.93) c = VERTS[0];
      else {
        // Plus clair à gauche (la lune), plus sombre à droite et vers le bas de chaque étage.
        const k = Math.round(3.2 - (dx / demi + 1) * 1.3 - v * 0.8 + (bayer(x, y) - 0.5));
        c = VERTS[Math.max(1, Math.min(VERTS.length - 1, k))];
        if (bruit(x * 3, y) > 0.985) c = NEIGE[2];
      }
      poser(x, y, c);
    }
    // Quelques lumières sur chaque étage, qui changent de couleur chacune à son heure.
    if (v > 0.55 && v < 0.6) {
      for (let k = 0; k < 4; k++) {
        const lx = Math.round(cx + (bruit(etage, k) - 0.5) * demi * 1.6);
        const c = LUMIERES[(Math.floor(t * 2.5 + bruit(k, etage) * 10) + k) % LUMIERES.length];
        poser(lx, y, c);
        poser(lx + 1, y, c);
        poser(lx, y + 1, c);
        poser(lx + 1, y + 1, c);
      }
    }
  }

  // L'étoile au sommet, qui scintille.
  const eclat = Math.sin(t * 5) > 0 ? 3 : 2;
  for (let k = -eclat; k <= eclat; k++) {
    poser(cx + k, pointe - 2, ETOILE[Math.abs(k) > 1 ? 1 : 0]);
    poser(cx, pointe - 2 + k, ETOILE[Math.abs(k) > 1 ? 1 : 0]);
  }
  poser(cx - 1, pointe - 3, ETOILE[1]);
  poser(cx + 1, pointe - 3, ETOILE[1]);
  poser(cx - 1, pointe - 1, ETOILE[1]);
  poser(cx + 1, pointe - 1, ETOILE[1]);
}
