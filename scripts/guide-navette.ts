// Le guide des poses de la navette du vol, à joindre à Gemini avec la navette de la chambre (docs/prompts-gemini.md,
// partie X, X4) : la navette calculée par le code (src/evasion/vol/navette3d.ts), rangée exactement comme la planche
// demandée, sur le fond magenta, agrandie en gros pixels. Gemini « habille » ces poses : il garde les angles et la
// place de chaque pose, et dessine une plus belle navette par-dessus.
//
//   node --no-warnings scripts/guide-navette.ts   → assets/evasion/guides/navette-guide.png

import { mkdirSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { calculerLaNavette } from '../src/evasion/vol/navette3d.ts';

const SORTIE = 'assets/evasion/guides/navette-guide.png';
/** Chaque pixel du jeu devient un carré de cette taille. */
const GROS = 6;
/** Une case de la planche, en pixels du jeu, et l'écart entre deux cases. */
const CASE = 60;
const ECART = 14;

const nav = calculerLaNavette();
const huit = (i: number) => nav.looping[(i * nav.looping.length) / 8];
const rangees = [nav.roulis, [0, 1, 2, 3].map(huit), [4, 5, 6, 7].map(huit), [nav.penche]];

const colonnes = Math.max(...rangees.map((r) => r.length));
const l = (ECART + colonnes * (CASE + ECART)) * GROS;
const h = (ECART + rangees.length * (CASE + ECART)) * GROS;
const png = new PNG({ width: l, height: h });
for (let i = 0; i < l * h; i++) png.data.set([255, 0, 255, 255], i * 4);

rangees.forEach((rangee, r) => {
  // Une rangée plus courte se pose au milieu.
  const decale = ((colonnes - rangee.length) * (CASE + ECART)) / 2;
  rangee.forEach((pose, c) => {
    const x0 = ECART + decale + c * (CASE + ECART) + (CASE - pose.l) / 2;
    const y0 = ECART + r * (CASE + ECART) + (CASE - pose.h) / 2;
    for (let y = 0; y < pose.h; y++)
      for (let x = 0; x < pose.l; x++) {
        const m = pose.px[y * pose.l + x];
        if (m === 0) continue;
        for (let dy = 0; dy < GROS; dy++)
          for (let dx = 0; dx < GROS; dx++) {
            const k = ((Math.round((y0 + y) * GROS) + dy) * l + Math.round((x0 + x) * GROS) + dx) * 4;
            png.data.set([m & 255, (m >> 8) & 255, (m >> 16) & 255, 255], k);
          }
      }
  });
});

mkdirSync('assets/evasion/guides', { recursive: true });
writeFileSync(SORTIE, PNG.sync.write(png));
console.log(`${SORTIE} : ${l} × ${h}`);
