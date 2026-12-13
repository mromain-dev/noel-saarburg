import { W } from '../config';
import { bruit, hachage } from '../gfx/effets';

/**
 * L'image de la défaite de la plaine, qui vit (assets/plaine/reveil.png) : la lune et la veilleuse respirent, le chat cligne des yeux.
 * Des effets calculés (docs/effets.md) : la lumière n'a pas de limite de couleurs, le dessin dessous garde les siennes.
 * Tout se lit dans le numéro du pas : la même image au même pas, sans hasard caché.
 */
export const REVEIL = {
  /** La veilleuse : son centre dans l'image, la portée de sa lueur (en pixels), ses deux rythmes (en secondes) et leur force. */
  lampe: { x: 266, y: 128, portee: 85, lent: 4.3, force: 0.1, souffle: 0.07 },
  /** La lune : ce qu'elle éclaire est à gauche (pleine force jusqu'à `pres`, plus rien à `loin`). */
  lune: { pres: 110, loin: 220, lent: 11, force: 0.16, souffle: 0.08 },
  /** Les deux yeux du chat (le coin en haut à gauche de chaque œil, sa largeur et sa hauteur), et le poil pris à côté. */
  yeux: { places: [{ x: 197, y: 139 }, { x: 208, y: 139 }], largeur: 5, hauteur: 5, poil: { x: 203, y: 133 } },
  /** Les clignements, en pas : un par tranche, court ou lent (le clignement lent d'un chat confiant). */
  clin: { tranche: 210, court: 8, lent: 34, partDesLents: 0.3 },
} as const;

/** Ce que la lune et la veilleuse éclairent, pixel par pixel (de 0 à 1) : calculé une fois. */
export interface LumieresDuReveil {
  lune: Float32Array;
  lampe: Float32Array;
}

const borne = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function lumieresDuReveil(pixels: Uint8ClampedArray | Uint8Array, hauteur: number): LumieresDuReveil {
  const lune = new Float32Array(W * hauteur);
  const lampe = new Float32Array(W * hauteur);
  const { lampe: L, lune: M } = REVEIL;
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const r = pixels[i * 4];
      const v = pixels[i * 4 + 1];
      const b = pixels[i * 4 + 2];
      // La veilleuse : ce qui est près d'elle, surtout ce qui est déjà chaud.
      const pres = Math.max(0, 1 - Math.hypot(x - L.x, y - L.y) / L.portee) ** 1.5;
      lampe[i] = pres * (0.35 + 0.65 * borne((r - b) / 90));
      // La lune : ce qui est bleu et clair, du côté de la fenêtre.
      const cote = borne(1 - (x - M.pres) / (M.loin - M.pres));
      lune[i] = cote * borne((b - r) / 50) * (0.3 + 0.7 * borne((r + v + b) / 360));
    }
  }
  return { lune, lampe };
}

/** La force de la lune et de la veilleuse au pas donné, autour de 0 : deux rythmes qui ne tombent jamais ensemble. */
export function souffles(pas: number): { lune: number; lampe: number } {
  const t = pas / 50;
  const { lampe: L, lune: M } = REVEIL;
  return {
    lune: M.force * Math.sin((2 * Math.PI * t) / M.lent) + M.souffle * bruit(t * 0.4, 2),
    lampe: L.force * Math.sin((2 * Math.PI * t) / L.lent) + L.souffle * bruit(t * 2.2, 7),
  };
}

/** Les yeux du chat, de 0 (ouverts) à 1 (fermés) : un clignement par tranche, à un moment tiré du numéro de la tranche. */
export function yeuxFermes(pas: number): number {
  const { tranche, court, lent, partDesLents } = REVEIL.clin;
  const n = Math.floor(pas / tranche);
  const duree = hachage(n, 3) < partDesLents ? lent : court;
  const debut = Math.floor(hachage(n, 1) * (tranche - duree));
  const u = (pas - n * tranche - debut) / duree;
  if (u < 0 || u >= 1) return 0;
  // Ils se ferment vite, restent clos, se rouvrent.
  return u < 0.25 ? u / 0.25 : u > 0.75 ? (1 - u) / 0.25 : 1;
}

/**
 * Fait vivre l'image déjà posée dans `sortie`, sa première ligne à la ligne `haut` de l'écran : `lignes` lignes en sont visibles.
 * Rend la fonction à appeler à chaque image ; elle ne crée rien.
 */
export function vieDuReveil(pixels: Uint8ClampedArray | Uint8Array, hauteur: number) {
  const { lune, lampe } = lumieresDuReveil(pixels, hauteur);
  const { places, largeur, hauteur: hautDeLOeil, poil } = REVEIL.yeux;
  const p = (poil.y * W + poil.x) * 4;
  const teinteDuPoil = [pixels[p], pixels[p + 1], pixels[p + 2]];
  return (pas: number, sortie: Uint8ClampedArray | Uint8Array, haut: number, lignes: number): void => {
    // 1. Les yeux : la paupière descend ; fermés, il reste un trait sombre.
    const ferme = yeuxFermes(pas);
    if (ferme > 0) {
      const couvert = Math.round(ferme * hautDeLOeil);
      for (const place of places) {
        for (let dy = 0; dy < couvert; dy++) {
          const y = place.y + dy;
          if (y >= lignes) continue;
          const trait = ferme >= 1 && dy === hautDeLOeil - 2;
          for (let dx = 0; dx < largeur; dx++) {
            const o = ((haut + y) * W + place.x + dx) * 4;
            for (let k = 0; k < 3; k++) sortie[o + k] = trait && dx > 0 && dx < largeur - 1 ? teinteDuPoil[k] >> 1 : teinteDuPoil[k];
          }
        }
      }
    }
    // 2. La lumière : la lune et la veilleuse respirent, chacune à son rythme.
    const s = souffles(pas);
    const debut = haut * W * 4;
    for (let i = 0, n = lignes * W; i < n; i++) {
      const gain = 1 + lune[i] * s.lune + lampe[i] * s.lampe;
      const o = debut + i * 4;
      const r = sortie[o] * gain;
      const v = sortie[o + 1] * gain;
      const b = sortie[o + 2] * gain;
      sortie[o] = r > 255 ? 255 : r;
      sortie[o + 1] = v > 255 ? 255 : v;
      sortie[o + 2] = b > 255 ? 255 : b;
    }
  };
}
