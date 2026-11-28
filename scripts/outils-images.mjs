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

/** Arrondit à la teinte Amiga la plus proche : 16 niveaux par canal (0, 17, 34… 255). */
export const amiga = (v) => Math.min(15, Math.max(0, Math.round(v / 17))) * 17;

/** « #rrggbb » → [r, g, b], ramené aux teintes Amiga. */
export const depuisHex = (h) => {
  const n = Number.parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(amiga);
};

export const versHex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** Garde chaque teinte une fois, dans l'ordre, ramenée aux teintes Amiga. */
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
