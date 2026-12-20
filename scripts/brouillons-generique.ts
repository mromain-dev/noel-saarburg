// Le brouillon des lettres du générique : les quatre remplissages des grandes lettres (src/generique/lettres.ts, CHROMES),
// côte à côte, sur la nuit du générique, avec un rôle en petites lettres d'or. Pour choisir à l'œil (docs/effets.md).
// Usage : node --no-warnings scripts/brouillons-generique.ts   écrit essais/brouillons-generique.png (taille du jeu, puis agrandie trois fois)
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { CHROMES, bande, ecrireGrand, ecrirePetit } from '../src/generique/lettres.ts';

const L = 456;
const noms = ['Frédérick', 'Raynal', 'Inspecteur', 'Gadget', 'Chris Hülsbeck'];
const variantes = Object.keys(CHROMES) as (keyof typeof CHROMES)[];
const H = variantes.length * 128;
const b = bande(L, H);
variantes.forEach((v, i) => {
  const y = i * 128;
  ecrirePetit(b, v, 4, y + 4, [150, 150, 180], [0, 0, 0]);
  ecrirePetit(b, 'Allumeur de lampes', 130, y + 6, [255, 204, 68], [7, 5, 15]);
  ecrirePetit(b, 'dans les maisons sombres', 130, y + 17, [255, 204, 68], [7, 5, 15]);
  ecrirePetit(b, 'un morceau de sucre aide', 130, y + 28, [159, 177, 230], [7, 5, 15]);
  noms.forEach((n, k) => ecrireGrand(b, n, 130, y + 40 + k * 17, CHROMES[v]));
});

const png = new PNG({ width: L, height: H });
for (let y = 0; y < H; y++)
  for (let x = 0; x < L; x++) {
    const o = (y * L + x) * 4;
    const u = (y % 128) / 128;
    const fond = [Math.round(8 + 10 * u), Math.round(8 + 4 * u), Math.round(28 + 14 * u)];
    const a = b.rgba[o + 3] / 255;
    for (let c = 0; c < 3; c++) png.data[o + c] = Math.round(b.rgba[o + c] * a + fond[c] * (1 - a));
    png.data[o + 3] = 255;
  }
const k = 3;
const grand = new PNG({ width: L * k, height: H * k });
for (let y = 0; y < H * k; y++)
  for (let x = 0; x < L * k; x++) {
    const s = (Math.floor(y / k) * L + Math.floor(x / k)) * 4;
    const d = (y * L * k + x) * 4;
    for (let c = 0; c < 4; c++) grand.data[d + c] = png.data[s + c];
  }
mkdirSync('essais', { recursive: true });
writeFileSync('essais/brouillons-generique.png', PNG.sync.write(png));
writeFileSync('essais/brouillons-generique-x3.png', PNG.sync.write(grand));
console.log('essais/brouillons-generique.png et essais/brouillons-generique-x3.png');
