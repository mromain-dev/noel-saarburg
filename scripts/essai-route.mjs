// Essai des images de la route à la taille du jeu, avant que le niveau soit programmé (docs/route.md, PLAN_ROUTE.md).
// Usage : node scripts/essai-route.mjs   écrit docs/route-essai.png : quatre vues, de jour et de nuit, avec les deux voitures.
// La route, le ciel et la nuit y sont faits à la va-vite : seules les images sont à juger.
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
const lire = (f) => jpeg.decode(readFileSync(f), { useTArray: true });
const W = 320, H = 256;
const estFond = (im, x, y) => { const o = (y * im.width + x) * 4; return im.data[o] > 170 && im.data[o + 2] > 170 && im.data[o + 1] < 110; };
function taches(im, n) {
  const lab = new Int32Array(im.width * im.height); const ts = []; const pile = [];
  for (let d = 0; d < lab.length; d++) { if (lab[d] || estFond(im, d % im.width, (d / im.width) | 0)) continue;
    const t = { id: ts.length + 1, a: 0, x0: 1e9, y0: 1e9, x1: 0, y1: 0 }; lab[d] = t.id; pile.push(d);
    while (pile.length) { const p = pile.pop(); const x = p % im.width, y = (p / im.width) | 0; t.a++; t.x0 = Math.min(t.x0, x); t.x1 = Math.max(t.x1, x); t.y0 = Math.min(t.y0, y); t.y1 = Math.max(t.y1, y);
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const i = x + dx, j = y + dy; if (i < 0 || j < 0 || i >= im.width || j >= im.height || lab[j * im.width + i] || estFond(im, i, j)) continue; lab[j * im.width + i] = t.id; pile.push(j * im.width + i); } }
    ts.push(t); }
  return ts.sort((a, b) => b.a - a.a).slice(0, n).sort((a, b) => a.x0 - b.x0).map((t) => ({ im, lab, ...t }));
}
function reduire(t, e) { const l = Math.round((t.x1 - t.x0 + 1) / e), h = Math.round((t.y1 - t.y0 + 1) / e); const d = new Uint8Array(l * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) { const s = [0, 0, 0]; let p = 0, n = 0;
    for (let y = Math.floor(t.y0 + j * e); y < Math.floor(t.y0 + (j + 1) * e); y++) for (let x = Math.floor(t.x0 + i * e); x < Math.floor(t.x0 + (i + 1) * e); x++) { n++; if (x >= t.im.width || y >= t.im.height || t.lab[y * t.im.width + x] !== t.id) continue; p++; const o = (y * t.im.width + x) * 4; s[0] += t.im.data[o]; s[1] += t.im.data[o + 1]; s[2] += t.im.data[o + 2]; }
    if (p * 2 > n) d.set([s[0] / p, s[1] / p, s[2] / p, 255], (j * l + i) * 4); }
  return { l, h, d }; }
const nuit = ([r, g, b]) => [r * 0.3 + 6, g * 0.36 + 10, b * 0.55 + 40];
function scene(deNuit, voiture, pose) {
  const out = new Uint8Array(W * H * 3); const T = deNuit ? nuit : (c) => c;
  const poser = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; out.set(T(c), (y * W + x) * 3); };
  const HZ = 110;
  for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) { const u = y / HZ; const c = deNuit ? [10 + 20 * u, 14 + 40 * u, 60 + 90 * u] : [90 + 120 * u, 160 + 80 * u, 250]; out.set(c, (y * W + x) * 3); }
  // la montagne : 80 de haut, posée sur l'horizon
  const e = mont.height / 80;
  for (let j = 0; j < 80; j++) for (let i = 0; i < W; i++) { const sx = Math.floor(((i + 60) * e) % mont.width), sy = Math.floor(j * e); if (estFond(mont, sx, sy)) continue; const o = (sy * mont.width + sx) * 4; poser(i, HZ - 80 + j + 6, [mont.data[o], mont.data[o + 1], mont.data[o + 2]]); }
  // la route par lignes
  for (let y = HZ; y < 232; y++) { const k = (y - HZ + 1) / (232 - HZ); const z = 1 / k; const larg = 150 * k + 4; const cx = 160 + Math.pow(1 - k, 2) * 60; const bande = Math.floor(z * 6) % 2;
    for (let x = 0; x < W; x++) { const d = Math.abs(x - cx); let c = bande ? [236, 240, 255] : [214, 224, 250]; if (d < larg) c = bande ? [96, 100, 120] : [108, 112, 132]; if (d < larg && d > larg * 0.9) c = [238, 238, 255]; if (d < larg * 0.03 && bande) c = [238, 238, 255]; poser(x, y, c); } }
  const lutin = (s, px, py) => { for (let j = 0; j < s.h; j++) for (let i = 0; i < s.l; i++) { const o = (j * s.l + i) * 4; if (s.d[o + 3]) poser(px - (s.l >> 1) + i, py - s.h + j, [s.d[o], s.d[o + 1], s.d[o + 2]]); } };
  // le bord : à trois distances
  const B = (n, haut) => reduire(bord[n], (bord[n].y1 - bord[n].y0 + 1) / haut);
  lutin(B(0, 20), 228, 122); lutin(B(1, 9), 236, 124); lutin(B(5, 16), 120, 124);
  lutin(B(0, 46), 268, 150); lutin(B(4, 30), 62, 150); lutin(B(2, 12), 236, 150);
  lutin(B(0, 110), 304, 206); lutin(B(3, 30), 18, 200); lutin(B(2, 34), 40, 206);
  lutin(reduire(voiture[pose], (voiture[0].x1 - voiture[0].x0 + 1) / 64), 160, 226);
  for (let i = 0; i < W * 24; i++) out.set([10, 8, 32], (232 * W + i) * 3);
  return out;
}
const mont = lire('assets/sources/route-montagne-gemini.jpg');
const bord = taches(lire('assets/sources/route-bord-gemini.jpg'), 6);
const elise = taches(lire('assets/sources/route-voiture-elise-gemini.jpg'), 3), emira = taches(lire('assets/sources/route-voiture-emira-gemini.jpg'), 3);
console.log('bord', bord.length, 'elise', elise.length, 'emira', emira.length, 'montagne', mont.width, mont.height);
const vues = [scene(false, elise, 0), scene(false, emira, 1), scene(true, elise, 2), scene(true, emira, 0)];
const Z = 2; const png = new PNG({ width: W * 2 * Z, height: H * 2 * Z });
vues.forEach((v, n) => { const ox = (n % 2) * W, oy = (n >> 1) * H; for (let y = 0; y < H * Z; y++) for (let x = 0; x < W * Z; x++) { const o = (((y / Z) | 0) * W + ((x / Z) | 0)) * 3; png.data.set([v[o], v[o + 1], v[o + 2], 255], ((oy * Z + y) * png.width + ox * Z + x) * 4); } });
writeFileSync('docs/route-essai.png', PNG.sync.write(png));
