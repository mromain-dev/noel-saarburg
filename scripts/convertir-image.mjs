// Convertit une image (JPEG ou PNG, par exemple sortie de Gemini) en écran Amiga :
// 320 × 256 pixels, au plus 32 couleurs, toutes prises dans les 4 096 teintes de l'Amiga (4 bits par canal).
//
// Les couleurs sont choisies en deux groupes, sinon les bleus de la nuit prennent toute la palette
// et les lumières chaudes (fenêtres, marché, sapin) s'éteignent :
//   - les pixels chauds (rouge nettement au-dessus du bleu) reçoivent `--chaudes` couleurs (10 par défaut) ;
//   - tous les autres se partagent le reste.
//
// Usage :
//   npm run images -- assets/sources/saarburg-fenetre-gemini.jpg assets/ouverture/saarburg
//   (écrit saarburg.png et saarburg.palette.json)
// Options : --total 32  --chaudes 10  --largeur 320  --hauteur 256
//           --fixes "#eeeeff"  couleurs gardées d'office (séparées par des virgules), comptées dans le total :
//                              le blanc bleuté de la neige et du givre, absent de l'image de départ.
//           --palette x.palette.json  reprend une palette existante au lieu d'en calculer une :
//                              toutes les images d'un même écran partagent ainsi les mêmes 32 couleurs.
//           --recopier "x,y,l,h,dx,dy"  efface une zone en y recopiant les pixels pris à (x+dx, y+dy),
//                              après conversion (plusieurs zones séparées par « ; »). Sert à retirer
//                              un personnage du décor quand il devient un sprite animé.
//           --effacer "x,y,l,h"  efface une zone en la remplissant de pixels pris sur la même ligne,
//                              juste à gauche et juste à droite (le côté le plus proche plus souvent) :
//                              la texture (bruine, pierre, neige) continue sans bord net.

import { readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

function lireOptions(argv) {
  const opts = { total: 32, chaudes: 10, largeur: 320, hauteur: 256, fixes: '#eeeeff' };
  const libres = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const cle = a.slice(2);
      const val = argv[++i];
      opts[cle] = ['fixes', 'palette', 'recopier', 'effacer'].includes(cle) ? val : Number(val);
    } else libres.push(a);
  }
  if (libres.length !== 2) {
    console.error('Usage : node scripts/convertir-image.mjs <image source> <sortie sans extension> [--total 32] [--chaudes 10]');
    process.exit(1);
  }
  return { ...opts, source: libres[0], sortie: libres[1] };
}

function lireImage(chemin) {
  const data = readFileSync(chemin);
  if (/\.png$/i.test(chemin)) {
    const png = PNG.sync.read(data);
    return { width: png.width, height: png.height, data: png.data };
  }
  return jpeg.decode(data, { useTArray: true, formatAsRGBA: true });
}

/** Recadre au centre pour obtenir les proportions voulues (5:4 pour 320 × 256). */
function recadrer(img, ratio) {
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

/** Réduit par moyenne de zones : chaque pixel d'arrivée est la moyenne des pixels qu'il recouvre. */
function reduire(img, tw, th) {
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
      for (let y = ya; y < yb; y++) {
        for (let x = xa; x < xb; x++) {
          const i = (y * img.width + x) * 4;
          r += img.data[i];
          g += img.data[i + 1];
          b += img.data[i + 2];
          n++;
        }
      }
      const o = (ty * tw + tx) * 3;
      out[o] = r / n;
      out[o + 1] = g / n;
      out[o + 2] = b / n;
    }
  }
  return out;
}

const estChaud = (r, g, b) => r > b + 40 && r > 110;

/** Coupe médiane : divise l'ensemble des couleurs en `n` boîtes, une couleur moyenne par boîte. */
function coupeMediane(pixels, n) {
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
const amiga = (v) => Math.min(15, Math.max(0, Math.round(v / 17))) * 17;

function main() {
  const o = lireOptions(process.argv.slice(2));
  const img = recadrer(lireImage(o.source), o.largeur / o.hauteur);
  const px = reduire(img, o.largeur, o.hauteur);
  const chauds = [];
  const froids = [];
  for (let i = 0; i < px.length; i += 3) {
    const p = [px[i], px[i + 1], px[i + 2]];
    (estChaud(p[0], p[1], p[2]) ? chauds : froids).push(p);
  }
  const fixes = String(o.fixes || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((h) => {
      const n = Number.parseInt(h.replace('#', ''), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(amiga);
    });
  const nChaudes = Math.min(o.chaudes, chauds.length);
  const brute = o.palette
    ? JSON.parse(readFileSync(o.palette, 'utf8')).palette.map((h) => {
        const n = Number.parseInt(h.replace('#', ''), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      })
    : [...fixes, ...coupeMediane(froids, o.total - fixes.length - nChaudes), ...coupeMediane(chauds, nChaudes)];
  const vues = new Set();
  const palette = [];
  for (const c of brute) {
    const a = c.map(amiga);
    const cle = a.join(',');
    if (!vues.has(cle)) {
      vues.add(cle);
      palette.push(a);
    }
  }

  const png = new PNG({ width: o.largeur, height: o.hauteur });
  for (let i = 0, j = 0; i < px.length; i += 3, j += 4) {
    let best = 0;
    let bestD = Infinity;
    palette.forEach((c, k) => {
      const d = (px[i] - c[0]) ** 2 + (px[i + 1] - c[1]) ** 2 + (px[i + 2] - c[2]) ** 2;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    const c = palette[best];
    png.data[j] = c[0];
    png.data[j + 1] = c[1];
    png.data[j + 2] = c[2];
    png.data[j + 3] = 255;
  }
  for (const zone of String(o.recopier || '').split(';').filter((s) => s.trim())) {
    const [zx, zy, zw, zh, dx, dy] = zone.split(',').map(Number);
    const copie = Buffer.from(png.data);
    for (let y = zy; y < zy + zh; y++) {
      for (let x = zx; x < zx + zw; x++) {
        const d = (y * o.largeur + x) * 4;
        const s = ((y + dy) * o.largeur + (x + dx)) * 4;
        for (let k = 0; k < 4; k++) png.data[d + k] = copie[s + k];
      }
    }
  }
  for (const zone of String(o.effacer || '').split(';').filter((s) => s.trim())) {
    const [zx, zy, zw, zh] = zone.split(',').map(Number);
    const copie = Buffer.from(png.data);
    const hache = (x, y) => {
      let h = (x * 374761393 + y * 668265263) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    for (let y = zy; y < zy + zh; y++) {
      for (let x = zx; x < zx + zw; x++) {
        const versGauche = hache(x, y) < (zx + zw - x) / (zw + 1);
        const pas = 1 + Math.floor(hache(y, x) * 6);
        const sx = versGauche ? zx - pas : zx + zw - 1 + pas;
        const d = (y * o.largeur + x) * 4;
        const s = (y * o.largeur + sx) * 4;
        for (let k = 0; k < 4; k++) png.data[d + k] = copie[s + k];
      }
    }
  }
  writeFileSync(`${o.sortie}.png`, PNG.sync.write(png));
  const hex = palette.map((c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`);
  const chaudesFinales = palette.filter((c) => estChaud(c[0], c[1], c[2])).length;
  writeFileSync(
    `${o.sortie}.palette.json`,
    `${JSON.stringify({ source: o.source, largeur: o.largeur, hauteur: o.hauteur, couleurs: hex.length, chaudes: chaudesFinales, palette: hex }, null, 2)}\n`,
  );
  console.log(`${o.sortie}.png : ${o.largeur} × ${o.hauteur}, ${hex.length} couleurs dont ${chaudesFinales} chaudes.`);
}

main();
