// Essai de la nuit sur la route, avec un éclairage calculé (docs/route.md, « La lumière calculée »).
// Usage : node scripts/essai-nuit-route.mjs
//   docs/route-nuit.png           à gauche, la nuit par simple teinte (l'ancien essai) ; à droite, la nuit éclairée par le code
//   essais/route/nuit-animee.png  la nuit éclairée qui bouge (PNG animé, hors du dépôt, à ouvrir dans un navigateur)
// Pour un téléphone, en faire une vidéo :
//   ffmpeg -i essais/route/nuit-animee.png -vf "scale=iw*1.5:ih*1.5:flags=neighbor,format=yuv420p" essais/route/nuit-animee.mp4
// La route est faite à la va-vite : c'est la lumière qu'on juge. Elle est calculée pixel par pixel, puis ramenée à
// six paliers plats, au liseré tramé : pas de dégradé lisse, peu de teintes par ligne (le script les compte).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const W = 320, H = 256, HZ = 110, BAS = 232;
/**
 * Les deux cônes des phares, en pixels d'écran. `y` : la ligne où ils naissent (l'avant de la voiture) ; `ecart` : la place de chaque phare,
 * de part et d'autre du milieu ; `divergence` : ce dont l'axe s'écarte par ligne ; `col` et `ouverture` : la demi-largeur du cône à sa naissance,
 * et ce qu'il gagne par ligne ; `longueur` : sa portée, en lignes ; `suit` : la part du virage que les cônes suivent (0 : tout droit).
 */
const CONE = { y: 200, ecart: 17, divergence: 0.42, col: 4, ouverture: 0.34, longueur: 82, suit: 0.5 };
/** Le nombre de paliers de lumière, de la nuit au plein phare. */
const PALIERS = 6;
/** Les teintes de jour sont ramenées à 32 niveaux par canal : dans le jeu, ce sera la palette du niveau. */
const net = (v) => Math.min(248, Math.round(v / 8) * 8);
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const bayer = (x, y) => (BAYER[y & 3][x & 3] + 0.5) / 16;
const hasard = (n) => ((Math.imul(n + 1, 2654435761) >>> 0) % 10000) / 10000;
const lire = (f) => jpeg.decode(readFileSync(f), { useTArray: true });
const estFond = (im, x, y) => { const o = (y * im.width + x) * 4; return im.data[o] > 170 && im.data[o + 2] > 170 && im.data[o + 1] < 110; };

function taches(im, n) {
  const lab = new Int32Array(im.width * im.height); const ts = []; const pile = [];
  for (let d = 0; d < lab.length; d++) {
    if (lab[d] || estFond(im, d % im.width, (d / im.width) | 0)) continue;
    const t = { id: ts.length + 1, a: 0, x0: 1e9, y0: 1e9, x1: 0, y1: 0 }; lab[d] = t.id; pile.push(d);
    while (pile.length) {
      const p = pile.pop(); const x = p % im.width, y = (p / im.width) | 0;
      t.a++; t.x0 = Math.min(t.x0, x); t.x1 = Math.max(t.x1, x); t.y0 = Math.min(t.y0, y); t.y1 = Math.max(t.y1, y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const i = x + dx, j = y + dy;
        if (i < 0 || j < 0 || i >= im.width || j >= im.height || lab[j * im.width + i] || estFond(im, i, j)) continue;
        lab[j * im.width + i] = t.id; pile.push(j * im.width + i);
      }
    }
    ts.push(t);
  }
  return ts.sort((a, b) => b.a - a.a).slice(0, n).sort((a, b) => a.x0 - b.x0).map((t) => ({ im, lab, ...t }));
}
function reduire(t, e) {
  const l = Math.round((t.x1 - t.x0 + 1) / e), h = Math.round((t.y1 - t.y0 + 1) / e); const d = new Uint8Array(l * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
    const s = [0, 0, 0]; let p = 0, n = 0;
    for (let y = Math.floor(t.y0 + j * e); y < Math.max(Math.floor(t.y0 + j * e) + 1, Math.floor(t.y0 + (j + 1) * e)); y++)
      for (let x = Math.floor(t.x0 + i * e); x < Math.max(Math.floor(t.x0 + i * e) + 1, Math.floor(t.x0 + (i + 1) * e)); x++) {
        n++; if (x >= t.im.width || y >= t.im.height || t.lab[y * t.im.width + x] !== t.id) continue;
        p++; const o = (y * t.im.width + x) * 4; s[0] += t.im.data[o]; s[1] += t.im.data[o + 1]; s[2] += t.im.data[o + 2];
      }
    if (p * 2 > n) d.set([s[0] / p, s[1] / p, s[2] / p, 255], (j * l + i) * 4);
  }
  return { l, h, d };
}

const mont = lire('assets/sources/route-montagne-gemini.jpg');
const bord = taches(lire('assets/sources/route-bord-gemini.jpg'), 6);
const emira = taches(lire('assets/sources/route-voiture-emira-gemini.jpg'), 3);
const B = (n, haut) => reduire(bord[n], (bord[n].y1 - bord[n].y0 + 1) / haut);
const VOITURE = reduire(emira[0], (emira[0].x1 - emira[0].x0 + 1) / 64);
/** Les lutins du bord, réduits une fois pour toutes à leurs tailles d'écran. */
const TAILLES = {};
const lutinDuBord = (n, haut) => (TAILLES[`${n}-${haut}`] ??= B(n, haut));

/** La teinte de nuit d'une teinte de jour : sombre et bleue. */
const nuit = (r, g, b) => [r * 0.2 + 4, g * 0.25 + 8, b * 0.42 + 26];

/**
 * Une image de la course, au pas t (1/50 de seconde). `eclaire` : la lumière calculée ; sinon, la simple teinte de nuit.
 * On peint d'abord la scène en teintes de jour, avec pour chaque pixel la lumière qu'il reçoit (de 0 à 1) ;
 * à la fin, chaque pixel va de sa teinte de nuit à sa teinte éclairée, par six paliers mêlés en trame.
 */
function image(t, eclaire) {
  const jour = new Float32Array(W * H * 3), lum = new Float32Array(W * H), feu = new Uint8Array(W * H * 3), aFeu = new Uint8Array(W * H);
  const s = t / 50;
  const virage = Math.sin(s * 0.7) * 70;
  const centre = (k) => 160 + Math.pow(1 - k, 2) * virage;
  const largeur = (k) => 150 * k + 4;
  /**
   * La lumière des phares de Peter : deux cônes dessinés à l'écran, comme on les voit dans la nuit. Chacun part d'un coin avant
   * de la voiture, s'écarte un peu de l'autre, s'ouvre en montant vers l'horizon et faiblit. Son bord est net, son axe plus fort.
   * (Un cône calculé au sol, en vraie perspective, donne deux colonnes étroites : juste, mais on n'y lit pas des phares.)
   */
  const phares = (x, y) => {
    const dy = CONE.y - y;
    if (dy <= 0 || dy > CONE.longueur) return 0;
    const penche = (centre((y - HZ + 1) / (BAS - HZ)) - 160) * CONE.suit;
    let somme = 0;
    for (const sens of [-1, 1]) {
      const u = Math.abs(x - (160 + sens * (CONE.ecart + dy * CONE.divergence) + penche)) / (CONE.col + dy * CONE.ouverture);
      if (u < 1) somme += Math.min(1, (1 - u) * 3) * (0.55 + 0.45 * (1 - u));
    }
    return Math.min(1, somme) * (1 - dy / CONE.longueur) ** 0.8;
  };
  /** La voiture d'en face : elle vient du fond, sur la voie de gauche ; ses phares éclairent la neige autour d'elle. */
  const tour = (s * 0.22) % 1;
  const kFace = 0.03 + tour * tour * 1.1;
  const xFace = centre(kFace) - largeur(kFace) * 0.45, yFace = HZ + kFace * (BAS - HZ);
  const enFace = (x, y) => {
    if (kFace > 1) return 0;
    const r = 6 + kFace * 70;
    const d2 = ((x - xFace) / r) ** 2 + ((y - yFace - r * 0.25) / (r * 0.45)) ** 2;
    return y >= HZ ? Math.exp(-d2) * 0.9 : 0;
  };
  const poser = (x, y, c, l) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= BAS) return; jour.set([net(c[0]), net(c[1]), net(c[2])], (y * W + x) * 3); lum[y * W + x] = l; aFeu[y * W + x] = 0; };
  const allumer = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= BAS) return; feu.set(c, (y * W + x) * 3); aFeu[y * W + x] = 1; };
  /** Un halo autour d'une lampe : de la lumière ajoutée, que la trame mettra en paliers. */
  const halo = (cx, cy, rayon, force) => { for (let y = Math.floor(cy - rayon); y <= cy + rayon; y++) for (let x = Math.floor(cx - rayon); x <= cx + rayon; x++) { if (x < 0 || y < 0 || x >= W || y >= BAS) continue; const d = Math.hypot(x - cx, y - cy) / rayon; if (d < 1) lum[y * W + x] = Math.min(1, lum[y * W + x] + force * (1 - d) ** 2); } };

  // Le ciel, la lune et son halo, les étoiles qui scintillent.
  for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) { const u = y / HZ; poser(x, y, [70 + 110 * u, 110 + 110 * u, 240], 0); }
  for (let k = 0; k < 60; k++) { const x = hasard(k) * W, y = hasard(k + 99) * (HZ - 50); if (Math.sin(s * (1 + hasard(k + 7) * 3) + k) > -0.6) allumer(x, y, k % 5 ? [200, 210, 255] : [255, 255, 255]); }
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y <= 81) allumer(250 + x, 30 + y, (x + 3) ** 2 + (y + 2) ** 2 < 30 ? [226, 226, 200] : [255, 250, 222]);
  halo(250, 30, 34, 0.55);
  // La montagne : la lune éclaire un peu ses neiges.
  const e = mont.height / 80, glisse = 60 + virage * 0.6;
  for (let j = 0; j < 80; j++) for (let i = 0; i < W; i++) {
    const sx = Math.floor((((i + glisse) * e) % mont.width + mont.width) % mont.width), sy = Math.floor(j * e);
    if (estFond(mont, sx, sy)) continue;
    const o = (sy * mont.width + sx) * 4; const c = [mont.data[o], mont.data[o + 1], mont.data[o + 2]];
    poser(i, HZ - 80 + j + 6, c, c[0] > 200 ? 0.2 : 0);
  }
  // La route, ligne par ligne : ses bandes défilent ; les phares l'éclairent.
  for (let y = HZ; y < BAS; y++) {
    const k = (y - HZ + 1) / (BAS - HZ), z = 1 / k, larg = largeur(k), cx = centre(k), bande = Math.floor(z * 6 + s * 9) % 2;
    for (let x = 0; x < W; x++) {
      const d = Math.abs(x - cx);
      let c = bande ? [236, 240, 255] : [214, 224, 250];
      if (d < larg) c = bande ? [96, 100, 120] : [108, 112, 132];
      if (d < larg && d > larg * 0.9) c = [238, 238, 255];
      if (d < larg * 0.03 && bande) c = [255, 255, 255];
      poser(x, y, c, Math.min(1, phares(x, y) + enFace(x, y)));
    }
  }
  /** Un lutin prend la lumière du sol à son pied, un peu moins vers le haut. */
  const lutin = (sp, px, py, propre) => { const lp = Math.min(1, phares(px, py) + enFace(px, py)); for (let j = 0; j < sp.h; j++) for (let i = 0; i < sp.l; i++) { const o = (j * sp.l + i) * 4; if (sp.d[o + 3]) poser(px - (sp.l >> 1) + i, py - sp.h + j, [sp.d[o], sp.d[o + 1], sp.d[o + 2]], propre ?? lp * (0.55 + 0.45 * (j / sp.h))); } };
  // Le bord de la route : les objets viennent vers nous, du fond jusqu'au bas de l'écran.
  const objets = [[0, 1.25, 1], [4, -1.3, 0.6], [2, 1.12, 0.3], [0, -1.5, 0.8], [3, 1.4, 0.15], [1, -1.25, 0.45], [5, -2.6, 0.05], [2, -1.12, 0.9]];
  const vus = objets.map(([n, cote, phase]) => { const u = (phase + s * 0.35) % 1; return { n, cote, k: 0.04 + u * u * 1.15 }; }).sort((a, b) => a.k - b.k);
  for (const o of vus) {
    const y = HZ + o.k * (BAS - HZ); if (y > BAS + 60) continue;
    const haut = Math.max(3, Math.round([150, 60, 44, 40, 70, 60][o.n] * o.k));
    lutin(lutinDuBord(o.n, Math.min(150, haut)), centre(Math.min(1, o.k)) + o.cote * largeur(o.k), y);
  }
  // La voiture d'en face : deux phares, de plus en plus gros, et leur halo.
  if (kFace < 1) {
    const r = Math.max(1, kFace * 5), ecart = 3 + kFace * 26;
    for (const dx of [-ecart / 2, ecart / 2]) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) allumer(xFace + dx + x, yFace - 4 - kFace * 12 + y, [255, 246, 200]); halo(xFace + dx, yFace - 4 - kFace * 12, 5 + kFace * 26, 0.9); }
  }
  // La voiture de Peter : la lune l'éclaire à peine ; ses feux arrière sont rouges et bavent un peu sur la route.
  const px = 160, py = 226;
  lutin(VOITURE, px, py, 0.18);
  for (let j = 0; j < VOITURE.h; j++) for (let i = 0; i < VOITURE.l; i++) { const o = (j * VOITURE.l + i) * 4; if (VOITURE.d[o + 3] && VOITURE.d[o] > 90 && VOITURE.d[o + 1] < 60 && VOITURE.d[o + 2] < 60) allumer(px - 32 + i, py - VOITURE.h + j, [255, 40, 40]); }
  const rouge = [];
  for (const dx of [-22, 22]) for (let y = -9; y <= 9; y++) for (let x = -12; x <= 12; x++) { const d = Math.hypot(x / 12, y / 9); if (d < 1) rouge.push([px + dx + x, py - 15 + y, (1 - d) ** 2 * 0.9]); }
  // La neige : elle vient vers nous depuis le point de fuite ; dans le faisceau, elle s'allume.
  const flocons = [];
  for (let k = 0; k < 150; k++) {
    const u = (hasard(k) + s * (0.5 + hasard(k + 300) * 0.5)) % 1, angle = hasard(k + 500) * Math.PI * 2, portee = 20 + u * u * 260;
    flocons.push([centre(0.05) + Math.cos(angle) * portee * 1.3, HZ - 8 + Math.sin(angle) * portee * 0.8 + u * 30, u]);
  }

  // L'image finale.
  const out = new Uint8Array(W * H * 3);
  for (let y = 0; y < BAS; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 3, [r, g, b] = [jour[o], jour[o + 1], jour[o + 2]], n = nuit(r, g, b);
    if (!eclaire) { out.set(nuit(r * 1.5, g * 1.44, b * 1.3).map((v, q) => v + [2, 2, 14][q]), o); continue; }
    if (aFeu[y * W + x]) { out.set(feu.subarray(o, o + 3), o); continue; }
    // Des paliers plats ; la trame ne joue que sur un liseré, à la frontière de deux paliers.
    const v = Math.min(1, lum[y * W + x]) * PALIERS, bas = Math.floor(v), reste = v - bas;
    const palier = Math.min(PALIERS, bas + (reste > 0.62 ? 1 : reste < 0.38 ? 0 : reste > 0.38 + bayer(x, y) * 0.24 ? 1 : 0)) / PALIERS;
    out.set([n[0] + (r * 1.0 - n[0]) * palier, n[1] + (g * 0.97 - n[1]) * palier, n[2] + (b * 0.84 - n[2]) * palier], o);
  }
  if (eclaire) {
    for (const [x, y, f] of rouge) { if (x < 0 || y < 0 || x >= W || y >= BAS || aFeu[(y | 0) * W + (x | 0)]) continue; if (f > bayer(x, y) * 0.9) { const o = ((y | 0) * W + (x | 0)) * 3; out[o] = Math.min(255, out[o] + 110); out[o + 1] *= 0.7; out[o + 2] *= 0.7; } }
    for (const [x, y, u] of flocons) { if (x < 0 || y < 0 || x >= W - 1 || y >= BAS) continue; const l = y >= HZ ? phares(x, y) + enFace(x, y) : phares(x, HZ + (HZ - y) * 0.6 + 8) * 0.8; const c = l > 0.3 ? [255, 252, 236] : l > 0.1 ? [170, 180, 230] : [70, 84, 150]; out.set(c, ((y | 0) * W + (x | 0)) * 3); if (u > 0.6) out.set(c, ((y | 0) * W + (x | 0) + 1) * 3); }
  }
  for (let i = BAS * W; i < H * W; i++) out.set([10, 8, 32], i * 3);
  return out;
}

/** Le plus grand nombre de teintes sur une ligne. */
function teintesParLigne(im) { let max = 0; for (let y = 0; y < H; y++) { const vu = new Set(); for (let x = 0; x < W; x++) { const o = (y * W + x) * 3; vu.add((im[o] << 16) | (im[o + 1] << 8) | im[o + 2]); } max = Math.max(max, vu.size); } return max; }

function apng(images, width, height, num, den) {
  const morceau = (type, data) => { const corps = Buffer.concat([Buffer.from(type, 'latin1'), data]); const o = Buffer.alloc(corps.length + 8); o.writeUInt32BE(data.length, 0); corps.copy(o, 4); o.writeUInt32BE(crc32(corps) >>> 0, corps.length + 4); return o; };
  const morceaux = (png, type) => { const o = []; for (let q = 8; q < png.length; ) { const n = png.readUInt32BE(q); if (png.toString('latin1', q + 4, q + 8) === type) o.push(png.subarray(q + 8, q + 8 + n)); q += n + 12; } return o; };
  const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32BE(x, i * 4)); return b; };
  const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])]; let suite = 0;
  images.forEach((data, i) => {
    const png = PNG.sync.write(Object.assign(new PNG({ width, height }), { data }));
    if (i === 0) parts.push(morceau('IHDR', morceaux(png, 'IHDR')[0]), morceau('acTL', u32(images.length, 0)));
    const duree = Buffer.alloc(6); duree.writeUInt16BE(num, 0); duree.writeUInt16BE(den, 2);
    parts.push(morceau('fcTL', Buffer.concat([u32(suite++, width, height, 0, 0), duree])));
    for (const idat of morceaux(png, 'IDAT')) parts.push(i === 0 ? morceau('IDAT', idat) : morceau('fdAT', Buffer.concat([u32(suite++), idat])));
  });
  parts.push(morceau('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}
const rgba = (vues, colonnes, zoom) => { const l = W * colonnes * zoom, h = H * Math.ceil(vues.length / colonnes) * zoom, d = Buffer.alloc(l * h * 4); vues.forEach((v, n) => { const ox = (n % colonnes) * W, oy = Math.floor(n / colonnes) * H; for (let y = 0; y < H * zoom; y++) for (let x = 0; x < W * zoom; x++) { const o = (((y / zoom) | 0) * W + ((x / zoom) | 0)) * 3; d.set([v[o], v[o + 1], v[o + 2], 255], ((oy * zoom + y) * l + ox * zoom + x) * 4); } }); return { l, h, d }; };

const T = 170;
const fixe = rgba([image(T, false), image(T, true)], 2, 2);
writeFileSync('docs/route-nuit.png', PNG.sync.write(Object.assign(new PNG({ width: fixe.l, height: fixe.h }), { data: fixe.d })));
let max = 0; const images = [];
for (let t = 0; t < 450; t += 3) { const im = image(t, true); max = Math.max(max, teintesParLigne(im)); images.push(rgba([im], 1, 2).d); }
mkdirSync('essais/route', { recursive: true });
const anime = apng(images, W * 2, H * 2, 3, 50);
writeFileSync('essais/route/nuit-animee.png', anime);
console.log(`docs/route-nuit.png ; essais/route/nuit-animee.png : ${images.length} images, ${Math.round(anime.length / 1024)} Ko ; ${max} teintes au plus sur une ligne`);
