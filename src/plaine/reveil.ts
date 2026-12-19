import { W } from '../config';
import { bruit, hachage } from '../gfx/effets';

/**
 * L'image de la défaite de la plaine, qui vit (assets/plaine/reveil.png) : la lune et la veilleuse respirent, le chat cligne des yeux,
 * tourne la tête vers l'enfant, remue la queue.
 * La lumière et le clignement sont des effets calculés (docs/effets.md) : sans limite de couleurs, le dessin dessous garde les siennes.
 * La tête et la queue sont des poses, prises dans deux autres images de la même scène (reveil-chat-2.png, reveil-chat-3.png).
 * Tout se lit dans le numéro du pas : la même image au même pas, sans hasard caché.
 */
export const REVEIL = {
  /** La veilleuse : son centre dans l'image (456 × 240), la portée de sa lueur (en pixels), ses deux rythmes (en secondes) et leur force. */
  lampe: { x: 342, y: 128, portee: 90, lent: 4.3, force: 0.1, souffle: 0.07 },
  /** La lune : ce qu'elle éclaire est à gauche (pleine force jusqu'à `pres`, plus rien à `loin`). */
  lune: { pres: 150, loin: 270, lent: 11, force: 0.16, souffle: 0.08 },
  /** Les deux yeux du chat (le coin en haut à gauche de chaque œil, sa largeur et sa hauteur), et le poil pris à côté. */
  yeux: { places: [{ x: 267, y: 141 }, { x: 280, y: 141 }], largeur: 6, hauteur: 5, poil: { x: 275, y: 135 } },
  /** Les clignements, en pas : un par tranche, court ou lent (le clignement lent d'un chat confiant). */
  clin: { tranche: 210, court: 8, lent: 34, partDesLents: 0.3 },
  /** Le chat : les deux morceaux de l'image qui changent de pose, chacun de son côté. */
  chat: { tete: { x: 251, y: 110, largeur: 48, hauteur: 69 }, queue: { x: 298, y: 110, largeur: 24, hauteur: 69 } },
  /** La tête, en pas : de face deux secondes, puis elle se tourne (`passage` pas à mi-chemin), regarde l'enfant quatre secondes jusqu'à `retour`, et revient. */
  regard: { cycle: 334, depart: 100, passage: 12, retour: 312 },
  /** La queue, en pas : droite, penchée à gauche, droite, le bout en crochet, droite. Un autre cycle que la tête : rien ne tombe ensemble. */
  queue: { cycle: 310, gauche: [120, 150], crochet: [175, 215] },
} as const;

/** La pose de la tête au pas donné : 0 de face, 1 à mi-chemin, 2 tournée vers l'enfant. */
export function poseDeLaTete(pas: number): 0 | 1 | 2 {
  const { cycle, depart, passage, retour } = REVEIL.regard;
  const p = pas % cycle;
  if (p < depart || p >= retour + passage) return 0;
  return p < depart + passage || p >= retour ? 1 : 2;
}

/** La pose de la queue au pas donné : 0 droite, 1 penchée à gauche, 2 le bout en crochet. */
export function poseDeLaQueue(pas: number): 0 | 1 | 2 {
  const { cycle, gauche, crochet } = REVEIL.queue;
  const p = pas % cycle;
  return p >= gauche[0] && p < gauche[1] ? 1 : p >= crochet[0] && p < crochet[1] ? 2 : 0;
}

type Pixels = Uint8ClampedArray | Uint8Array;

/** Recopie un morceau d'une pose dans l'écran. */
function poserLeMorceau(pose: Pixels, m: { x: number; y: number; largeur: number; hauteur: number }, sortie: Pixels, haut: number, lignes: number, imgW: number, gauche: number): void {
  for (let dy = 0; dy < m.hauteur; dy++) {
    const y = m.y + dy;
    if (y >= lignes) return;
    const de = (y * imgW + m.x) * 4;
    sortie.set(pose.subarray(de, de + m.largeur * 4), ((haut + y) * W + gauche + m.x) * 4);
  }
}

/** Ce que la lune et la veilleuse éclairent, pixel par pixel (de 0 à 1) : calculé une fois. */
export interface LumieresDuReveil {
  lune: Float32Array;
  lampe: Float32Array;
}

const borne = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function lumieresDuReveil(pixels: Uint8ClampedArray | Uint8Array, hauteur: number, largeur = W): LumieresDuReveil {
  const lune = new Float32Array(largeur * hauteur);
  const lampe = new Float32Array(largeur * hauteur);
  const { lampe: L, lune: M } = REVEIL;
  const dx = Math.floor((largeur - W) / 2);
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const i = y * largeur + x;
      const r = pixels[i * 4];
      const v = pixels[i * 4 + 1];
      const b = pixels[i * 4 + 2];
      // La veilleuse : ce qui est près d'elle, surtout ce qui est déjà chaud.
      const pres = Math.max(0, 1 - Math.hypot(x - (L.x + dx), y - L.y) / L.portee) ** 1.5;
      lampe[i] = pres * (0.35 + 0.65 * borne((r - b) / 90));
      // La lune : ce qui est bleu et clair, du côté de la fenêtre.
      const cote = borne(1 - (x - dx - M.pres) / (M.loin - M.pres));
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
 * `poses` : les deux autres images de la scène (la tête à mi-chemin, puis tournée) ; sans elles, le chat reste de face.
 * Rend la fonction à appeler à chaque image ; elle ne crée rien.
 */
export function vieDuReveil(pixels: Pixels, hauteur: number, poses: readonly (Pixels | null | undefined)[] = [], imgW = W) {
  const { lune, lampe } = lumieresDuReveil(pixels, hauteur, imgW);
  const dx = Math.floor((imgW - W) / 2);
  const { places, largeur, hauteur: hautDeLOeil, poil } = REVEIL.yeux;
  const p = (poil.y * imgW + poil.x + dx) * 4;
  const teinteDuPoil = [pixels[p], pixels[p + 1], pixels[p + 2]];
  const teteRect = { ...REVEIL.chat.tete, x: REVEIL.chat.tete.x + dx };
  const queueRect = { ...REVEIL.chat.queue, x: REVEIL.chat.queue.x + dx };
  return (pas: number, sortie: Uint8ClampedArray | Uint8Array, haut: number, lignes: number, gauche = Math.floor((W - imgW) / 2)): void => {
    // 0. Les poses du chat : la tête et la queue, chacune à son rythme.
    const tete = poseDeLaTete(pas);
    const queue = poseDeLaQueue(pas);
    const poseDeTete = tete > 0 ? poses[tete - 1] : null;
    const poseDeQueue = queue > 0 ? poses[queue - 1] : null;
    if (poseDeTete) poserLeMorceau(poseDeTete, teteRect, sortie, haut, lignes, imgW, gauche);
    if (poseDeQueue) poserLeMorceau(poseDeQueue, queueRect, sortie, haut, lignes, imgW, gauche);
    // 1. Les yeux, quand il est de face : la paupière descend ; fermés, il reste un trait sombre.
    const ferme = poseDeTete ? 0 : yeuxFermes(pas);
    if (ferme > 0) {
      const couvert = Math.round(ferme * hautDeLOeil);
      for (const place of places) {
        for (let dy = 0; dy < couvert; dy++) {
          const y = place.y + dy;
          if (y >= lignes) continue;
          const trait = ferme >= 1 && dy === hautDeLOeil - 2;
          for (let dxO = 0; dxO < largeur; dxO++) {
            const o = ((haut + y) * W + gauche + dx + place.x + dxO) * 4;
            for (let k = 0; k < 3; k++) sortie[o + k] = trait && dxO > 0 && dxO < largeur - 1 ? teinteDuPoil[k] >> 1 : teinteDuPoil[k];
          }
        }
      }
    }
    // 2. La lumière : la lune et la veilleuse respirent, chacune à son rythme.
    const s = souffles(pas);
    for (let y = 0; y < lignes; y++) {
      for (let x = 0; x < imgW; x++) {
        const i = y * imgW + x;
        const gain = 1 + lune[i] * s.lune + lampe[i] * s.lampe;
        const o = ((haut + y) * W + gauche + x) * 4;
        const r = sortie[o] * gain;
        const v = sortie[o + 1] * gain;
        const b = sortie[o + 2] * gain;
        sortie[o] = r > 255 ? 255 : r;
        sortie[o + 1] = v > 255 ? 255 : v;
        sortie[o + 2] = b > 255 ? 255 : b;
      }
    }
  };
}
