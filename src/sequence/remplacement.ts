import { W } from '../config';
import { type ImageIndexee, TRANSPARENT } from '../gfx/cycle';
import { CELL_W, pointsDuGlyphe } from '../gfx/glyphs';
import { type Lutin, lutin } from '../gfx/lutin';
import { normaliserTexte } from './moteur';
import { BANDE_DEFAUT } from './types';

/**
 * Dessins de remplacement faits par code, sans Phaser :
 * si une image peinte ou une pose du chat manque, le moteur affiche tout de même
 * un cadre propre avec le nom du plan, ou une silhouette douce du chat.
 * Permet aussi d'indexer la dernière image capturée d'une épreuve pour le plan 1 des retours.
 */

export function imageDeRemplacement(nomDuPlan: string, largeur: number = W, hauteur: number = BANDE_DEFAUT.hauteur, fond = '#141c38'): ImageIndexee {
  const palette = [fond, '#344878', '#7894c8', '#eeeeff'];
  const registres = new Uint8Array(largeur * hauteur);

  // Cadre double discret.
  for (let x = 2; x < largeur - 2; x++) {
    registres[2 * largeur + x] = 1;
    registres[(hauteur - 3) * largeur + x] = 1;
    if (x >= 6 && x < largeur - 6) {
      registres[6 * largeur + x] = 2;
      registres[(hauteur - 7) * largeur + x] = 2;
    }
  }
  for (let y = 2; y < hauteur - 2; y++) {
    registres[y * largeur + 2] = 1;
    registres[y * largeur + (largeur - 3)] = 1;
    if (y >= 6 && y < hauteur - 6) {
      registres[y * largeur + 6] = 2;
      registres[y * largeur + (largeur - 7)] = 2;
    }
  }

  // Nom du plan centré avec la police 5 × 7 existante.
  const label = normaliserTexte(nomDuPlan.replace(/[-_/]/g, ' '));
  const tw = label.length * CELL_W;
  const x0 = Math.floor((largeur - tw) / 2);
  const y0 = Math.floor((hauteur - 12) / 2);
  for (let i = 0; i < label.length; i++) {
    const pts = pointsDuGlyphe(label.charCodeAt(i));
    for (let k = 0; k < pts.length; k += 2) {
      const x = x0 + i * CELL_W + pts[k];
      const y = y0 + pts[k + 1];
      if (x >= 0 && x < largeur && y >= 0 && y < hauteur) registres[y * largeur + x] = 3;
    }
  }
  return { largeur, hauteur, registres, palette };
}

/**
 * Silhouette simple et douce du chat assis (32 × 44, 6 couleurs), utilisée si la planche du chat manque.
 * Jamais effrayante : yeux ronds jaunes calmes, plastron clair, petite couture cœur dorée.
 */
export function lutinChatDeRemplacement(): Lutin {
  const largeur = 32;
  const hauteur = 44;
  const palette = [
    '#2a2e3a', // 0 : contour sombre
    '#5c6478', // 1 : pelage gris
    '#7c8498', // 2 : pelage clair
    '#dfe2ec', // 3 : plastron blanc
    '#ffe066', // 4 : yeux doux & cœur doré
    '#d99aa0', // 5 : petit nez rose
  ];
  const registres = new Uint8Array(largeur * hauteur).fill(TRANSPARENT);
  const poser = (x: number, y: number, r: number) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < largeur && iy >= 0 && iy < hauteur) registres[iy * largeur + ix] = r;
  };
  const ellipse = (cx: number, cy: number, rx: number, ry: number, r: number) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) poser(x, y, r);
      }
    }
  };
  // Queue douce à droite.
  for (let i = 0; i < 16; i++) {
    const a = i / 15;
    ellipse(22 + a * 6, 39 - Math.sin(a * Math.PI) * 6 - a * 5, 2, 2, i > 12 ? 2 : 1);
  }
  // Corps assis.
  ellipse(16, 31, 9, 11, 0);
  ellipse(16, 31, 8, 10, 1);
  ellipse(16, 31, 5, 8, 3);
  // Pattes avant.
  ellipse(13, 41, 3, 2, 3);
  ellipse(19, 41, 3, 2, 3);
  // Couture cœur sur la poitrine.
  poser(15, 28, 4);
  poser(17, 28, 4);
  poser(15, 29, 4);
  poser(16, 29, 4);
  poser(17, 29, 4);
  poser(16, 30, 4);
  // Tête et oreilles.
  ellipse(16, 15, 9, 8, 0);
  ellipse(16, 15, 8, 7, 1);
  ellipse(16, 12, 4, 3, 2);
  for (let y = 5; y <= 11; y++) {
    const w = Math.floor((y - 4) * 0.7);
    for (let x = -w; x <= w; x++) {
      poser(10 + x, y, Math.abs(x) === w ? 0 : 1);
      poser(22 + x, y, Math.abs(x) === w ? 0 : 1);
    }
  }
  // Yeux ronds doux (paupières apaisées).
  ellipse(12.5, 14.5, 2, 1.8, 4);
  ellipse(19.5, 14.5, 2, 1.8, 4);
  poser(13, 15, 0);
  poser(19, 15, 0);
  // Petit museau.
  poser(16, 17, 5);
  poser(15, 18, 3);
  poser(17, 18, 3);

  return lutin({ largeur, hauteur, registres, palette }, { pieds: [16, 44], centre: [16, 22], coeur: [16, 29] });
}

/**
 * Recadre la bande centrale d'une capture RGBA (456 × 256) et la quantifie sur une palette
 * fixe de 192 teintes (grille RVB 6 × 6 × 5 = 180 + 12 gris), soit <= 200 couleurs
 * immédiatement utilisables dans `EcranAnime` avec les fondus de palette.
 */
export function imageDepuisCapture(
  rgba: Uint8ClampedArray | Uint8Array,
  largeur: number,
  hauteur: number,
  bandeHaut: number = BANDE_DEFAUT.haut,
  bandeHauteur: number = BANDE_DEFAUT.hauteur,
): ImageIndexee {
  const palette: string[] = [];
  const hex2 = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 5; b++) {
        palette.push(`#${hex2((r * 255) / 5)}${hex2((g * 255) / 5)}${hex2((b * 255) / 4)}`);
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const v = hex2((i * 255) / 11);
    palette.push(`#${v}${v}${v}`);
  }
  const registres = new Uint8Array(largeur * bandeHauteur);
  for (let y = 0; y < bandeHauteur; y++) {
    const sy = Math.max(0, Math.min(hauteur - 1, bandeHaut + y));
    for (let x = 0; x < largeur; x++) {
      const o = (sy * largeur + x) * 4;
      const rr = rgba[o];
      const gg = rgba[o + 1];
      const bb = rgba[o + 2];
      const estGris = Math.max(rr, gg, bb) - Math.min(rr, gg, bb) < 16;
      if (estGris) {
        const idx = Math.min(11, Math.round(((rr + gg + bb) / 3 / 255) * 11));
        registres[y * largeur + x] = 180 + idx;
      } else {
        const ri = Math.min(5, Math.round((rr / 255) * 5));
        const gi = Math.min(5, Math.round((gg / 255) * 5));
        const bi = Math.min(4, Math.round((bb / 255) * 4));
        registres[y * largeur + x] = ri * 30 + gi * 5 + bi;
      }
    }
  }
  return { largeur, hauteur: bandeHauteur, registres, palette };
}
