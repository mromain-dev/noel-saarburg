// Détoure un personnage (image de Gemini) et en fait un sprite aux couleurs d'un écran.
//
// Le fond est retiré, puis le personnage est réduit pour que sa boîte occupe la largeur voulue
// à la position voulue de l'écran, et chaque pixel prend la couleur la plus proche de la palette.
//
// Usage :
//   node scripts/detourer.mjs <image> <sortie sans extension> --palette x.palette.json --cadre "x,y,largeur" [--fond damier|magenta] [--zone "x,y,l,h"] [--eclat 0]
// --zone ne regarde qu'une partie de l'image source (une image d'une planche, par exemple).
// --rampe "#665588,#9988dd,#cc9977,#eeeeff" : au lieu des couleurs les plus proches, chaque pixel prend
//   une teinte de la rampe selon sa clarté (du plus sombre au plus clair) : à parts égales, ou selon
//   --seuils "70,150,215" (clartés de 0 à 255 où l'on passe à la teinte suivante).
//   Sert aux reflets et aux fantômes, qui doivent rester pâles et d'une seule famille de couleurs.
// Écrit <sortie>.png (fond transparent) et <sortie>.json (position du sprite à l'écran).
//
// Fonds reconnus :
//   - magenta : un fond magenta uni (ce qu'il faut demander à Gemini) ;
//   - damier : le faux damier gris que Gemini dessine quand on lui demande un fond transparent.
//     Il ne marche que si le personnage est opaque : une transparence peinte sur le damier ne s'enlève pas.

import { readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { raviver } from './outils-images.mjs';

function options(argv) {
  const o = { fond: 'damier' };
  const libres = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[++i];
    else libres.push(argv[i]);
  }
  if (libres.length !== 2 || !o.palette || !o.cadre) {
    console.error('Usage : node scripts/detourer.mjs <image> <sortie> --palette p.json --cadre "x,y,largeur" [--fond damier|magenta]');
    process.exit(1);
  }
  return { ...o, source: libres[0], sortie: libres[1] };
}

function lire(chemin) {
  const data = readFileSync(chemin);
  if (/\.png$/i.test(chemin)) return PNG.sync.read(data);
  return jpeg.decode(data, { useTArray: true, formatAsRGBA: true });
}

function estFond(r, g, b, a, fond) {
  if (a < 128) return true;
  // Magenta, et la frange rosée que la compression JPEG laisse autour du personnage.
  if (fond === 'magenta') return r - g > 60 && b - g > 60;
  // Damier : gris neutres, ni très sombres ni très clairs.
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (r + g + b) / 3;
  return max - min < 20 && lum > 60 && lum < 215;
}

function main() {
  const o = options(process.argv.slice(2));
  const img = lire(o.source);
  const { width: w, height: h, data } = img;
  const masque = new Uint8Array(w * h);
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  const [zx, zy, zl, zh] = o.zone ? o.zone.split(',').map(Number) : [0, 0, w, h];
  for (let y = zy; y < Math.min(h, zy + zh); y++) {
    for (let x = zx; x < Math.min(w, zx + zl); x++) {
      const i = (y * w + x) * 4;
      if (estFond(data[i], data[i + 1], data[i + 2], data[i + 3], o.fond)) continue;
      masque[y * w + x] = 1;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) throw new Error('Aucun personnage trouvé : le fond a tout pris.');
  const [cx, cy, cl] = o.cadre.split(',').map(Number);
  const echelle = cl / (x1 - x0 + 1);
  const sw = cl;
  const sh = Math.round((y1 - y0 + 1) * echelle);
  const palette = JSON.parse(readFileSync(o.palette, 'utf8')).palette.map((hex) => {
    const n = Number.parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  });

  const rampe = o.rampe
    ? o.rampe.split(',').map((hex) => {
        const n = Number.parseInt(hex.trim().slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      })
    : null;
  const clartes = [];
  const png = new PNG({ width: sw, height: sh });
  for (let ty = 0; ty < sh; ty++) {
    const ya = y0 + Math.floor(ty / echelle);
    const yb = Math.max(ya + 1, y0 + Math.floor((ty + 1) / echelle));
    for (let tx = 0; tx < sw; tx++) {
      const xa = x0 + Math.floor(tx / echelle);
      const xb = Math.max(xa + 1, x0 + Math.floor((tx + 1) / echelle));
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      let tous = 0;
      for (let y = ya; y < Math.min(yb, h); y++) {
        for (let x = xa; x < Math.min(xb, w); x++) {
          tous++;
          if (!masque[y * w + x]) continue;
          const i = (y * w + x) * 4;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          n++;
        }
      }
      const d = (ty * sw + tx) * 4;
      // Un pixel du sprite existe si le personnage couvre au moins la moitié de sa zone.
      if (!tous || n / tous < 0.5) continue;
      r /= n;
      g /= n;
      b /= n;
      if (rampe) {
        // Clarté retenue pour l'instant ; la teinte est choisie une fois toutes les clartés connues.
        clartes.push([d, 0.299 * r + 0.587 * g + 0.114 * b]);
        png.data[d + 3] = 255;
        continue;
      }
      // Les couleurs avivées, comme pour les décors (voir ECLAT, outils-images.mjs) ; --eclat 0 les laisse telles quelles.
      [r, g, b] = raviver(r, g, b, Number(o.eclat ?? 1));
      let best = palette[0];
      let bestD = Infinity;
      for (const c of palette) {
        const dd = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
        if (dd < bestD) {
          bestD = dd;
          best = c;
        }
      }
      png.data[d] = best[0];
      png.data[d + 1] = best[1];
      png.data[d + 2] = best[2];
      png.data[d + 3] = 255;
    }
  }
  if (rampe) {
    const triees = clartes.map(([, l]) => l).sort((a, b) => a - b);
    const seuils = o.seuils
      ? o.seuils.split(',').map(Number)
      : rampe.slice(1).map((_, k) => triees[Math.floor(((k + 1) * triees.length) / rampe.length)]);
    for (const [d, l] of clartes) {
      let k = 0;
      while (k < seuils.length && l >= seuils[k]) k++;
      png.data[d] = rampe[k][0];
      png.data[d + 1] = rampe[k][1];
      png.data[d + 2] = rampe[k][2];
    }
  }
  writeFileSync(`${o.sortie}.png`, PNG.sync.write(png));
  writeFileSync(`${o.sortie}.json`, `${JSON.stringify({ source: o.source, x: cx, y: cy, largeur: sw, hauteur: sh }, null, 2)}\n`);
  console.log(`${o.sortie}.png : ${sw} × ${sh}, placé en (${cx}, ${cy}).`);
}

main();
