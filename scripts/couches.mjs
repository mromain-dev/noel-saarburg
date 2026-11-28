// Convertit les décors d'un écran à défilement (plans de parallaxe et morceaux de rue) en images Amiga :
// chaque image est réduite à sa taille de jeu, son fond magenta devient transparent,
// et toutes partagent une seule palette, calculée sur l'ensemble.
//
// Usage :
//   npm run couches -- assets/marche/couches.json
//
// Le fichier de réglages donne la palette à écrire, le nombre de couleurs, les couleurs imposées et,
// pour chaque couche :
//   - nom, source ;
//   - zone : [x, y, largeur, hauteur], la partie de la source à prendre (une pose d'une planche de sprites) ;
//   - rogner : true, pour couper le fond magenta autour du sujet avant de réduire ;
//   - largeur et hauteur dans le jeu ; avec une seule des deux, l'autre suit les proportions ;
//   - miroir : true, pour la retourner de gauche à droite (une maison qui sert deux fois) ;
//   - brume : de 0 à 1, pour la noyer dans le bleu de la nuit (les plans lointains) ; les lumières résistent.
// Il écrit aussi, si `tailles` est donné, la taille de chaque image (le jeu s'en sert pour poser la rue).

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PNG } from 'pngjs';
import { coupeMediane, dedoublonner, depuisHex, estChaud, estMagenta, lireImage, plusProche, recadrer, reduire, versHex } from './outils-images.mjs';

const chemin = process.argv[2];
if (!chemin) {
  console.error('Usage : node scripts/couches.mjs <réglages.json>');
  process.exit(1);
}
const reglages = JSON.parse(readFileSync(chemin, 'utf8'));
const dossier = dirname(chemin);
const BRUME = depuisHex(reglages.brume ?? '#141a4a');

const sources = new Map();
const lire = (s) => {
  if (!sources.has(s)) sources.set(s, lireImage(s));
  return sources.get(s);
};

/** Le cadre du sujet : les lignes et colonnes où il y a assez de pixels qui ne sont pas du fond. */
function cadreDuSujet(img, x0, y0, w, h) {
  const utile = (x, y) => {
    const i = (y * img.width + x) * 4;
    return !estMagenta(img.data[i], img.data[i + 1], img.data[i + 2]);
  };
  const seuilL = Math.max(2, Math.floor(w * 0.004));
  const seuilC = Math.max(2, Math.floor(h * 0.004));
  let haut = y0 + h;
  let bas = y0 - 1;
  for (let y = y0; y < y0 + h; y++) {
    let n = 0;
    for (let x = x0; x < x0 + w; x++) if (utile(x, y)) n++;
    if (n >= seuilL) {
      haut = Math.min(haut, y);
      bas = y;
    }
  }
  let gauche = x0 + w;
  let droite = x0 - 1;
  for (let x = x0; x < x0 + w; x++) {
    let n = 0;
    for (let y = haut; y <= bas; y++) if (utile(x, y)) n++;
    if (n >= seuilC) {
      gauche = Math.min(gauche, x);
      droite = x;
    }
  }
  return { x0: gauche, y0: haut, w: droite - gauche + 1, h: bas - haut + 1 };
}

// 1. Chaque couche découpée, rognée, réduite à sa taille de jeu, sans laisser le magenta baver sur les bords.
const couches = reglages.couches.map((c) => {
  const img = lire(c.source);
  let cadre = c.zone ? { x0: c.zone[0], y0: c.zone[1], w: c.zone[2], h: c.zone[3] } : { x0: 0, y0: 0, w: img.width, h: img.height };
  if (c.rogner) cadre = cadreDuSujet(img, cadre.x0, cadre.y0, cadre.w, cadre.h);
  const largeur = c.largeur ?? Math.round((c.hauteur * cadre.w) / cadre.h);
  const hauteur = c.hauteur ?? Math.round((c.largeur * cadre.h) / cadre.w);
  // Avec la largeur et la hauteur imposées, on recadre au centre du sujet pour garder ses proportions.
  const recadree = c.largeur && c.hauteur ? recadrer({ width: cadre.w, height: cadre.h }, largeur / hauteur) : { x0: 0, y0: 0, w: cadre.w, h: cadre.h };
  const vue = { ...img, x0: cadre.x0 + recadree.x0, y0: cadre.y0 + recadree.y0, w: recadree.w, h: recadree.h };
  const px = reduire(vue, largeur, hauteur, estMagenta);
  if (c.miroir) {
    for (let y = 0; y < hauteur; y++) {
      for (let x = 0; x < largeur / 2; x++) {
        const a = (y * largeur + x) * 3;
        const b = (y * largeur + largeur - 1 - x) * 3;
        for (let k = 0; k < 3; k++) [px[a + k], px[b + k]] = [px[b + k], px[a + k]];
      }
    }
  }
  if (c.brume) {
    for (let i = 0; i < px.length; i += 3) {
      if (Number.isNaN(px[i])) continue;
      // Une fenêtre allumée perce la brume : elle ne s'y noie qu'à moitié.
      const f = estChaud(px[i], px[i + 1], px[i + 2]) && px[i] > 170 ? c.brume * 0.45 : c.brume;
      for (let k = 0; k < 3; k++) px[i + k] = px[i + k] * (1 - f) + BRUME[k] * f;
    }
  }
  return { ...c, largeur, hauteur, px };
});

// 2. Une palette pour toutes : couleurs imposées, puis froides et chaudes à part (sinon la nuit prend tout).
const chauds = [];
const froids = [];
for (const c of couches) {
  for (let i = 0; i < c.px.length; i += 3) {
    if (Number.isNaN(c.px[i])) continue;
    const p = [c.px[i], c.px[i + 1], c.px[i + 2]];
    (estChaud(p[0], p[1], p[2]) ? chauds : froids).push(p);
  }
}
const fixes = (reglages.fixes ?? []).map(depuisHex);
const nChaudes = Math.min(reglages.chaudes ?? 9, chauds.length);
const palette = dedoublonner([...fixes, ...coupeMediane(froids, reglages.total - fixes.length - nChaudes), ...coupeMediane(chauds, nChaudes)]);

// 3. Chaque couche dans la palette, le fond transparent.
const tailles = {};
for (const c of couches) {
  const png = new PNG({ width: c.largeur, height: c.hauteur });
  for (let i = 0, j = 0; i < c.px.length; i += 3, j += 4) {
    if (Number.isNaN(c.px[i])) {
      png.data[j] = png.data[j + 1] = png.data[j + 2] = png.data[j + 3] = 0;
      continue;
    }
    const k = plusProche(palette, c.px[i], c.px[i + 1], c.px[i + 2]);
    [png.data[j], png.data[j + 1], png.data[j + 2]] = palette[k];
    png.data[j + 3] = 255;
  }
  const sortie = join(dossier, `${c.nom}.png`);
  writeFileSync(sortie, PNG.sync.write(png));
  tailles[c.nom] = [c.largeur, c.hauteur];
  console.log(`${sortie} : ${c.largeur} × ${c.hauteur}`);
}

const hex = palette.map(versHex);
const lesSources = [...new Set(reglages.couches.map((c) => c.source))];
writeFileSync(
  reglages.palette,
  `${JSON.stringify({ sources: lesSources, couleurs: hex.length, chaudes: palette.filter((c) => estChaud(...c)).length, palette: hex }, null, 2)}\n`,
);
console.log(`${reglages.palette} : ${hex.length} couleurs.`);
if (reglages.tailles) {
  writeFileSync(reglages.tailles, `${JSON.stringify(tailles, null, 2)}\n`);
  console.log(`${reglages.tailles} : ${Object.keys(tailles).length} images.`);
}
