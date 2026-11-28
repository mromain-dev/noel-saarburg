// Convertit les décors d'un écran à défilement (les plans de parallaxe) en couches Amiga :
// chaque image est réduite à sa taille de jeu, son fond magenta devient transparent,
// et toutes partagent une seule palette, calculée sur l'ensemble (au plus 32 couleurs par ligne à l'écran).
//
// Usage :
//   npm run couches -- assets/marche/couches.json
// Le fichier de réglages donne la palette à écrire, le nombre de couleurs, les couleurs imposées
// (celles du porteur, par exemple) et, pour chaque couche, sa source et sa taille dans le jeu.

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

// 1. Chaque couche réduite à sa taille de jeu, sans laisser le magenta baver sur les bords.
const couches = reglages.couches.map((c) => {
  const img = recadrer(lireImage(c.source), c.largeur / c.hauteur);
  return { ...c, px: reduire(img, c.largeur, c.hauteur, estMagenta) };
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
  console.log(`${sortie} : ${c.largeur} × ${c.hauteur}`);
}

const hex = palette.map(versHex);
writeFileSync(
  reglages.palette,
  `${JSON.stringify({ sources: reglages.couches.map((c) => c.source), couleurs: hex.length, chaudes: palette.filter((c) => estChaud(...c)).length, palette: hex }, null, 2)}\n`,
);
console.log(`${reglages.palette} : ${hex.length} couleurs.`);
