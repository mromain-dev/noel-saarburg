// Outils partagés par les scripts d'images (convertir-image.mjs, couches.mjs) :
// lecture, recadrage, réduction, choix des couleurs par coupe médiane, teintes Amiga.

import { readFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

export function lireImage(chemin) {
  const data = readFileSync(chemin);
  if (/\.png$/i.test(chemin)) {
    const png = PNG.sync.read(data);
    return { width: png.width, height: png.height, data: png.data };
  }
  return jpeg.decode(data, { useTArray: true, formatAsRGBA: true });
}

/** Recadre au centre pour obtenir les proportions voulues (5:4 pour 320 × 256). */
export function recadrer(img, ratio) {
  let w = img.width;
  let h = img.height;
  let x0 = 0;
  let y0 = 0;
  if (w / h > ratio) {
    const nw = Math.round(h * ratio);
    x0 = Math.floor((w - nw) / 2);
    w = nw;
  } else {
    const nh = Math.round(w / ratio);
    y0 = Math.floor((h - nh) / 2);
    h = nh;
  }
  return { ...img, x0, y0, w, h };
}

/**
 * Réduit par moyenne de zones : chaque pixel d'arrivée est la moyenne des pixels qu'il recouvre.
 * Avec `estFond`, les pixels de fond (le magenta) ne se mélangent pas aux autres : un pixel d'arrivée
 * couvert surtout de fond devient transparent (NaN), les autres ne gardent que la moyenne de leurs pixels utiles.
 */
export function reduire(img, tw, th, estFond = null) {
  const out = new Float64Array(tw * th * 3);
  for (let ty = 0; ty < th; ty++) {
    const ya = img.y0 + Math.floor((ty * img.h) / th);
    const yb = Math.max(ya + 1, img.y0 + Math.floor(((ty + 1) * img.h) / th));
    for (let tx = 0; tx < tw; tx++) {
      const xa = img.x0 + Math.floor((tx * img.w) / tw);
      const xb = Math.max(xa + 1, img.x0 + Math.floor(((tx + 1) * img.w) / tw));
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      let fond = 0;
      for (let y = ya; y < yb; y++) {
        for (let x = xa; x < xb; x++) {
          const i = (y * img.width + x) * 4;
          if (estFond && estFond(img.data[i], img.data[i + 1], img.data[i + 2])) {
            fond++;
            continue;
          }
          r += img.data[i];
          g += img.data[i + 1];
          b += img.data[i + 2];
          n++;
        }
      }
      const o = (ty * tw + tx) * 3;
      if (n === 0 || fond > n) {
        out[o] = out[o + 1] = out[o + 2] = Number.NaN;
        continue;
      }
      out[o] = r / n;
      out[o + 1] = g / n;
      out[o + 2] = b / n;
    }
  }
  return out;
}

/**
 * Réduit par vote : chaque pixel d'arrivée prend la teinte qui gagne dans la zone qu'il recouvre, au lieu de leur moyenne.
 * Une image de départ dessinée en gros pixels (Gemini, Canva) garde ainsi ses bords nets et ses couleurs franches :
 * la moyenne, elle, mêle deux teintes voisines en une troisième, plus grise, qui n'était pas dans le dessin.
 * Les teintes proches votent ensemble (8 niveaux par canal : avec 16, les aplats prenaient du grain) ; le pixel rendu est la moyenne des gagnantes.
 * À garder pour le pixel art : sur une photo ou une peinture douce, la moyenne reste plus juste.
 * Idée reprise de Pixel Snapper (Sprite Fusion, licence MIT). Même fond et même sortie que `reduire`.
 */
export function reduireParVote(img, tw, th, estFond = null) {
  const out = new Float64Array(tw * th * 3);
  for (let ty = 0; ty < th; ty++) {
    const ya = img.y0 + Math.floor((ty * img.h) / th);
    const yb = Math.max(ya + 1, img.y0 + Math.floor(((ty + 1) * img.h) / th));
    for (let tx = 0; tx < tw; tx++) {
      const xa = img.x0 + Math.floor((tx * img.w) / tw);
      const xb = Math.max(xa + 1, img.x0 + Math.floor(((tx + 1) * img.w) / tw));
      const voix = new Map();
      let n = 0;
      let fond = 0;
      for (let y = ya; y < yb; y++) {
        for (let x = xa; x < xb; x++) {
          const i = (y * img.width + x) * 4;
          const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]];
          if (estFond && estFond(r, g, b)) {
            fond++;
            continue;
          }
          const cle = ((r >> 5) << 8) | ((g >> 5) << 4) | (b >> 5);
          const v = voix.get(cle) ?? voix.set(cle, [0, 0, 0, 0]).get(cle);
          v[0] += r;
          v[1] += g;
          v[2] += b;
          v[3]++;
          n++;
        }
      }
      const o = (ty * tw + tx) * 3;
      if (n === 0 || fond > n) {
        out[o] = out[o + 1] = out[o + 2] = Number.NaN;
        continue;
      }
      let gagnant = null;
      for (const v of voix.values()) if (!gagnant || v[3] > gagnant[3]) gagnant = v;
      out[o] = gagnant[0] / gagnant[3];
      out[o + 1] = gagnant[1] / gagnant[3];
      out[o + 2] = gagnant[2] / gagnant[3];
    }
  }
  return out;
}

/** Le fond magenta que l'on demande à Gemini derrière un personnage ou au-dessus d'un décor. */
export const estMagenta = (r, g, b) => r > 150 && b > 150 && g < 110 && Math.abs(r - b) < 90;

export const estChaud = (r, g, b) => r > b + 40 && r > 110;

/** Coupe médiane : divise l'ensemble des couleurs en `n` boîtes, une couleur moyenne par boîte. */
export function coupeMediane(pixels, n) {
  if (pixels.length === 0 || n <= 0) return [];
  let boites = [pixels];
  while (boites.length < n) {
    let meilleure = -1;
    let canal = 0;
    let etendueMax = -1;
    boites.forEach((boite, i) => {
      if (boite.length < 2) return;
      for (let c = 0; c < 3; c++) {
        let min = 255;
        let max = 0;
        for (const p of boite) {
          if (p[c] < min) min = p[c];
          if (p[c] > max) max = p[c];
        }
        // Une grande boîte très étendue passe en premier.
        const score = (max - min) * Math.sqrt(boite.length);
        if (score > etendueMax) {
          etendueMax = score;
          meilleure = i;
          canal = c;
        }
      }
    });
    if (meilleure < 0 || etendueMax <= 0) break;
    const boite = boites[meilleure].slice().sort((a, b) => a[canal] - b[canal]);
    const milieu = Math.floor(boite.length / 2);
    boites.splice(meilleure, 1, boite.slice(0, milieu), boite.slice(milieu));
  }
  return boites.map((boite) => {
    const s = [0, 0, 0];
    for (const p of boite) for (let c = 0; c < 3; c++) s[c] += p[c];
    return s.map((v) => v / boite.length);
  });
}

/** Arrondit à la teinte AGA (Amiga 1200) : 256 niveaux par canal. */
export const amiga = (v) => Math.min(255, Math.max(0, Math.round(v)));

/** « #rrggbb » → [r, g, b]. */
export const depuisHex = (h) => {
  const n = Number.parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(amiga);
};

export const versHex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** Garde chaque teinte une fois, dans l'ordre. */
export function dedoublonner(couleurs) {
  const vues = new Set();
  const palette = [];
  for (const c of couleurs) {
    const a = c.map(amiga);
    const cle = a.join(',');
    if (!vues.has(cle)) {
      vues.add(cle);
      palette.push(a);
    }
  }
  return palette;
}

/** La couleur de la palette la plus proche (distance simple dans l'espace RVB). */
export function plusProche(palette, r, g, b) {
  let best = 0;
  let bestD = Infinity;
  palette.forEach((c, k) => {
    const d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = k;
    }
  });
  return best;
}

// ---------- L'éclat : des couleurs vives, comme dans le souvenir ----------
//
// La conversion fait des moyennes (réduction, coupe médiane) : elles tirent les teintes vers le gris
// et tassent les écarts de clarté. L'éclat rend ce qui s'est perdu, et un peu plus :
// les teintes ternes gagnent de la couleur (les vives presque pas, les gris pas du tout),
// les sombres descendent, les claires montent. Le calcul se fait en Oklab (clarté, couleur) pour garder la teinte.

const versLineaire = (v) => {
  const x = v / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const depuisLineaire = (x) => 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);

function versOklab(r, g, b) {
  const [lr, lg, lb] = [r, g, b].map(versLineaire);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function depuisOklab(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const dansLeGamut = (c) => c.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/**
 * Les réglages de l'éclat : `couleur`, le gain des teintes ternes (1 : rien ne change) ;
 * `contraste`, la part de la courbe en S sur la clarté (0 : rien ne change) ; `milieu`, la clarté qui ne bouge pas
 * (sous elle, plus sombre ; au-dessus, plus clair). Un seul réglage pour tout le jeu.
 */
export const ECLAT = { couleur: 1.7, contraste: 0.3, milieu: 0.3 };

/** La courbe en S de la clarté, autour de `m` : 0, m et 1 ne bougent pas. */
function courbeEnS(L, m) {
  const t = L < m ? (0.5 * L) / m : 0.5 + (0.5 * (L - m)) / (1 - m);
  const s = t * t * (3 - 2 * t);
  return s < 0.5 ? (2 * s * m) : m + (s - 0.5) * 2 * (1 - m);
}

/** Le plus grand facteur de couleur, de `bas` à `haut`, qui reste dans l'écran à la clarté L. */
function couleurPossible(L, a, b, bas, haut) {
  if (dansLeGamut(depuisOklab(L, a * haut, b * haut))) return haut;
  let lo = bas;
  let hi = haut;
  for (let i = 0; i < 20; i++) {
    const mi = (lo + hi) / 2;
    if (dansLeGamut(depuisOklab(L, a * mi, b * mi))) lo = mi;
    else hi = mi;
  }
  return lo;
}

/**
 * Une couleur avivée. `force` : 1, l'éclat du jeu ; 0, la couleur telle quelle ; entre les deux, une part de l'éclat.
 * La couleur passe avant la clarté : une lumière jaune ne monte pas au point de pâlir.
 */
export function raviver(r, g, b, force = 1) {
  const couleur = 1 + (ECLAT.couleur - 1) * force;
  const contraste = ECLAT.contraste * force;
  const [L, a, bb] = versOklab(r, g, b);
  const C = Math.hypot(a, bb);
  // Le gain : nul sur les gris (la neige, le givre restent blancs), plein sur les teintes ternes, faible sur les vives.
  const entree = Math.min(1, Math.max(0, (C - 0.012) / 0.03));
  const sortie = 1 - Math.min(1, C / 0.16);
  const k = 1 + (couleur - 1) * entree * sortie;
  // La clarté sur la courbe en S : des noirs profonds, des lumières franches.
  let L2 = Math.min(1, Math.max(0, L + contraste * (courbeEnS(L, ECLAT.milieu) - L)));
  // Si la nouvelle clarté fait perdre de la couleur (une lumière vive poussée vers le blanc), on revient vers l'ancienne.
  for (let i = 0; i < 8 && couleurPossible(L2, a, bb, 0, 1) < 1; i++) L2 = (L2 + L) / 2;
  if (couleurPossible(L2, a, bb, 0, 1) < 1) L2 = L;
  const f = couleurPossible(L2, a, bb, 1, k);
  return depuisOklab(L2, a * f, bb * f).map((v) => amiga(depuisLineaire(Math.min(1, Math.max(0, v)))));
}

/** Avive sur place des pixels réduits (trois nombres par pixel ; NaN : le fond, laissé tel quel). */
export function raviverPixels(px, force = 1) {
  if (!force) return px;
  for (let i = 0; i < px.length; i += 3) {
    if (Number.isNaN(px[i])) continue;
    [px[i], px[i + 1], px[i + 2]] = raviver(px[i], px[i + 1], px[i + 2], force);
  }
  return px;
}
