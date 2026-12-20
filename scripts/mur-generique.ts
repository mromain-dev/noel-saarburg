// Les vignettes du mur du générique (assets/generique/README.md, « Le mur ») : une planche, une palette pour toutes.
// Usage : node --no-warnings scripts/mur-generique.ts
// Lit les captures de départ, telles quelles, dans assets/sources/generique/mur/ (une par jeu, nommée par sa clé),
// retire les bords noirs de l'écran, recadre au centre aux proportions d'une vignette, réduit par la moyenne,
// puis choisit une seule palette pour toutes (coupe médiane) : une ligne de l'écran croise huit vignettes,
// elle reste ainsi sous 256 couleurs. Sans aviver les couleurs (elles restent celles du souvenir).
// Écrit assets/generique/mur.png (huit vignettes par rangée, dans l'ordre de VIGNETTES_DU_MUR) et mur.palette.json.

import { existsSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { PLANCHE, VIGNETTES_DU_MUR, VIGNETTE } from '../src/generique/mur.ts';
import { coupeMediane, dedoublonner, lireImage, plusProche, recadrer, reduire, versHex } from './outils-images.mjs';

/** Les couleurs de la planche : assez pour 48 écrans, assez peu pour que le nom du studio et la nuit tiennent avec. */
const COULEURS = 200;
const DOSSIER = 'assets/sources/generique/mur';

type Image = { width: number; height: number; data: Uint8Array | Uint8ClampedArray };

/** Le cadre utile : sans les lignes et les colonnes de bord presque toutes noires (le bord de l'écran sur les captures en surbalayage). */
function sansBordsNoirs(img: Image): { x0: number; y0: number; w: number; h: number } {
  const noir = (x: number, y: number) => {
    const o = (y * img.width + x) * 4;
    return Math.max(img.data[o], img.data[o + 1], img.data[o + 2]) < 24;
  };
  const ligneNoire = (y: number) => {
    let n = 0;
    for (let x = 0; x < img.width; x++) if (noir(x, y)) n++;
    return n > img.width * 0.985;
  };
  const colonneNoire = (x: number, y0: number, y1: number) => {
    let n = 0;
    for (let y = y0; y < y1; y++) if (noir(x, y)) n++;
    return n > (y1 - y0) * 0.985;
  };
  let y0 = 0;
  let y1 = img.height;
  while (y0 < y1 - 1 && ligneNoire(y0)) y0++;
  while (y1 > y0 + 1 && ligneNoire(y1 - 1)) y1--;
  let x0 = 0;
  let x1 = img.width;
  while (x0 < x1 - 1 && colonneNoire(x0, y0, y1)) x0++;
  while (x1 > x0 + 1 && colonneNoire(x1 - 1, y0, y1)) x1--;
  return { x0, y0, w: x1 - x0, h: y1 - y0 };
}

const vignettes: Float64Array[] = [];
for (const cle of VIGNETTES_DU_MUR) {
  const chemin = [`${DOSSIER}/${cle}.png`, `${DOSSIER}/${cle}.jpg`].find((c) => existsSync(c));
  if (!chemin) throw new Error(`Capture manquante : ${DOSSIER}/${cle}.png`);
  const img = lireImage(chemin) as Image;
  const utile = sansBordsNoirs(img);
  // Recadré au centre du cadre utile, aux proportions de la vignette.
  const r = recadrer({ ...img, width: utile.w, height: utile.h }, VIGNETTE.l / VIGNETTE.h);
  vignettes.push(reduire({ ...img, x0: utile.x0 + r.x0, y0: utile.y0 + r.y0, w: r.w, h: r.h }, VIGNETTE.l, VIGNETTE.h));
}

// Une palette pour toutes.
const pixels: number[][] = [];
for (const v of vignettes) for (let i = 0; i < v.length; i += 3) pixels.push([v[i], v[i + 1], v[i + 2]]);
const palette = dedoublonner(coupeMediane(pixels, COULEURS));

const planche = new PNG({ width: PLANCHE.l, height: PLANCHE.h });
vignettes.forEach((v, k) => {
  const ox = (k % PLANCHE.colonnes) * VIGNETTE.l;
  const oy = Math.floor(k / PLANCHE.colonnes) * VIGNETTE.h;
  for (let y = 0; y < VIGNETTE.h; y++)
    for (let x = 0; x < VIGNETTE.l; x++) {
      const s = (y * VIGNETTE.l + x) * 3;
      const c = palette[plusProche(palette, v[s], v[s + 1], v[s + 2])];
      const d = ((oy + y) * PLANCHE.l + ox + x) * 4;
      planche.data[d] = c[0];
      planche.data[d + 1] = c[1];
      planche.data[d + 2] = c[2];
      planche.data[d + 3] = 255;
    }
});
writeFileSync('assets/generique/mur.png', PNG.sync.write(planche));
writeFileSync(
  'assets/generique/mur.palette.json',
  `${JSON.stringify({ source: DOSSIER, largeur: VIGNETTE.l, hauteur: VIGNETTE.h, couleurs: palette.length, palette: palette.map(versHex) }, null, 2)}\n`,
);
console.log(`assets/generique/mur.png : ${vignettes.length} vignettes de ${VIGNETTE.l} × ${VIGNETTE.h}, ${palette.length} couleurs pour toutes.`);
