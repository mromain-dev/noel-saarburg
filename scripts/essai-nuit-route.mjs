// Essai de la nuit sur la route, avec un éclairage calculé (docs/route.md, « La lumière calculée »).
// Usage : node scripts/essai-nuit-route.mjs
//   docs/route-nuit.png           à gauche, la nuit par simple teinte (l'ancien essai) ; à droite, la nuit éclairée par le code
//   essais/route/nuit-animee.png  la nuit éclairée qui bouge (PNG animé, hors du dépôt, à ouvrir dans un navigateur)
// Pour un téléphone, en faire une vidéo :
//   ffmpeg -i essais/route/nuit-animee.png -vf "scale=iw*1.5:ih*1.5:flags=neighbor,format=yuv420p" essais/route/nuit-animee.mp4
// Tout est placé en mètres et projeté : la route, le bord, la neige, les faisceaux (vus de dessus, comme deux cônes qui partent
// des phares). La lumière est calculée pixel par pixel, puis ramenée à
// six paliers plats, au liseré tramé : pas de dégradé lisse, peu de teintes par ligne (le script les compte).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const W = 320, H = 256, HZ = 110, BAS = 232;
/**
 * La caméra, en mètres : elle est à 2,85 m du sol, derrière la voiture. Un point à X mètres de côté, Y de haut et Z devant
 * tombe à l'écran en (160 + F × X / Z, HZ + F × (CAMERA − Y) / Z). La route fait 7 m de large.
 */
const F = 200, CAMERA = 2.85, DEMI_ROUTE = 3.5, VITESSE = 30;
/** L'arrière de la voiture de Peter est à 4,9 m de la caméra ; ses phares sont posés juste devant son toit, tel qu'on le voit à l'écran, à 0,62 m de part et d'autre du milieu. */
const PHARES = { z: 6.9, ecart: 0.62 };
/**
 * Un faisceau, vu de dessus : il part du phare, étroit, et s'ouvre (`angle` : sa demi-ouverture, en tangente) ; les deux axes
 * s'écartent à peine (`divergence`) ; il monte en force sur les premiers mètres (`pied`), puis faiblit avec la distance (`portee` :
 * la distance où il a perdu la moitié de sa force).
 */
const FAISCEAU = { angle: 0.2, divergence: 0.05, pied: 0.7, portee: 26, force: 0.95 };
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

/** La lumière d'une paire de phares sur un point du sol, vu de dessus. `sens` : 1 s'ils éclairent vers le fond, −1 vers nous. */
function faisceaux(X, Z, x0, z0, sens) {
  const d = (Z - z0) * sens;
  if (d < 0.2) return 0;
  let somme = 0;
  for (const cote of [-1, 1]) {
    const a = (X - x0 - cote * (PHARES.ecart + d * FAISCEAU.divergence)) / d / FAISCEAU.angle;
    somme += Math.exp(-a * a);
  }
  return Math.min(1, somme * FAISCEAU.force * Math.min(1, d / FAISCEAU.pied) / (1 + (d / FAISCEAU.portee) ** 2));
}

/** Les hauteurs vraies des six objets du bord, en mètres : grand sapin, petit sapin, piquet, congère, panneau, chalet. */
const HAUTEURS = [9, 3, 1.2, 1.5, 2.6, 5];

/**
 * Une image de la course, au pas t (1/50 de seconde). `eclaire` : la lumière calculée ; sinon, la simple teinte de nuit.
 * Tout est placé en mètres, puis projeté : la route, les objets du bord, la voiture d'en face, les flocons. Ils avancent donc
 * tous à la même vitesse, celle de la voiture. On peint la scène en teintes de jour, avec pour chaque pixel la lumière qu'il
 * reçoit (de 0 à 1) ; à la fin, chaque pixel va de sa teinte de nuit à sa teinte éclairée, par six paliers.
 */
function image(t, eclaire) {
  const jour = new Float32Array(W * H * 3), lum = new Float32Array(W * H), feu = new Uint8Array(W * H * 3), aFeu = new Uint8Array(W * H);
  const s = t / 50, avance = s * VITESSE;
  /** Le virage : la route s'écarte du droit chemin comme le carré de la distance. */
  const courbure = Math.sin(s * 0.7) * 0.0035;
  const milieu = (Z) => courbure * (Z - 4.9) ** 2;
  const ecranX = (X, Z) => 160 + (F * X) / Z, ecranY = (Y, Z) => HZ + (F * (CAMERA - Y)) / Z;
  // La voiture d'en face : sur la voie de gauche, elle vient vers nous deux fois plus vite que le décor.
  const zFace = 150 - ((s * VITESSE * 1.9) % 190), xFace = milieu(zFace) - 1.75;
  /** Toute la lumière que reçoit un point du sol. */
  const auSol = (X, Z) => Math.min(1, faisceaux(X, Z, 0, PHARES.z, 1) + (zFace > 4 ? faisceaux(X, Z, xFace, zFace, -1) : 0));
  const poser = (x, y, c, l) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= BAS) return; jour.set([net(c[0]), net(c[1]), net(c[2])], (y * W + x) * 3); lum[y * W + x] = l; aFeu[y * W + x] = 0; };
  const allumer = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= BAS) return; feu.set(c, (y * W + x) * 3); aFeu[y * W + x] = 1; };
  /** Un halo autour d'une lampe : de la lumière ajoutée, que les paliers découperont. */
  const halo = (cx, cy, rayon, force) => { for (let y = Math.floor(cy - rayon); y <= cy + rayon; y++) for (let x = Math.floor(cx - rayon); x <= cx + rayon; x++) { if (x < 0 || y < 0 || x >= W || y >= BAS) continue; const d = Math.hypot(x - cx, y - cy) / rayon; if (d < 1) lum[y * W + x] = Math.min(1, lum[y * W + x] + force * (1 - d) ** 2); } };

  // Le ciel, la lune et son halo, les étoiles qui scintillent.
  for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) { const u = y / HZ; poser(x, y, [70 + 110 * u, 110 + 110 * u, 240], 0); }
  for (let k = 0; k < 60; k++) { const x = hasard(k) * W, y = hasard(k + 99) * (HZ - 50); if (Math.sin(s * (1 + hasard(k + 7) * 3) + k) > -0.6) allumer(x, y, k % 5 ? [200, 210, 255] : [255, 255, 255]); }
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y <= 81) allumer(250 + x, 30 + y, (x + 3) ** 2 + (y + 2) ** 2 < 30 ? [226, 226, 200] : [255, 250, 222]);
  halo(250, 30, 34, 0.55);
  // La montagne : elle glisse avec le virage ; la lune éclaire un peu ses neiges.
  const e = mont.height / 80, glisse = 60 + courbure * 9000;
  for (let j = 0; j < 80; j++) for (let i = 0; i < W; i++) {
    const sx = Math.floor((((i + glisse) * e) % mont.width + mont.width) % mont.width), sy = Math.floor(j * e);
    if (estFond(mont, sx, sy)) continue;
    const o = (sy * mont.width + sx) * 4; const c = [mont.data[o], mont.data[o + 1], mont.data[o + 2]];
    poser(i, HZ - 80 + j + 6, c, c[0] > 200 ? 0.2 : 0);
  }
  // La route, ligne par ligne : chaque ligne d'écran est à une distance ; ses bandes font trois mètres.
  for (let y = HZ; y < BAS; y++) {
    const Z = (F * CAMERA) / (y - HZ + 0.5), bande = Math.floor((Z + avance) / 3) % 2, cx = milieu(Z);
    for (let x = 0; x < W; x++) {
      const X = ((x - 160) * Z) / F, d = Math.abs(X - cx);
      let c = bande ? [236, 240, 255] : [214, 224, 250];
      if (d < DEMI_ROUTE) c = bande ? [96, 100, 120] : [108, 112, 132];
      if (d < DEMI_ROUTE && d > DEMI_ROUTE - 0.3) c = [238, 238, 255];
      if (d < 0.1 && Math.floor((Z + avance) / 6) % 2) c = [255, 255, 255];
      poser(x, y, c, auSol(X, Z));
    }
  }
  // Les traces de pneus : sur la route enneigée, deux sillons sombres devant nous, là où les autres ont roulé.
  for (let y = HZ + 2; y < BAS; y++) {
    const Z = (F * CAMERA) / (y - HZ + 0.5);
    for (const X0 of [-0.75, 0.75, -2.5, -4.0 + 3.0]) {
      const x = Math.round(ecranX(milieu(Z) + X0 + (X0 < -1 ? -0.2 : 0), Z)), l = Math.max(1, Math.round((F * 0.22) / Z));
      for (let i = 0; i < l; i++) { const o = (y * W + x + i) * 3; if (x + i >= 0 && x + i < W && !aFeu[y * W + x + i] && jour[o] < 140) { jour[o] = Math.max(0, jour[o] - 24); jour[o + 1] = Math.max(0, jour[o + 1] - 24); jour[o + 2] = Math.max(0, jour[o + 2] - 24); } }
    }
  }

  /** Un lutin prend la lumière du sol à son pied, un peu moins vers le haut. */
  const lutin = (sp, px, py, l) => { for (let j = 0; j < sp.h; j++) for (let i = 0; i < sp.l; i++) { const o = (j * sp.l + i) * 4; if (sp.d[o + 3]) poser(px - (sp.l >> 1) + i, py - sp.h + j, [sp.d[o], sp.d[o + 1], sp.d[o + 2]], l * (0.5 + 0.5 * (j / sp.h))); } };
  // Le bord de la route : un objet tous les douze mètres, de chaque côté, du plus lointain au plus proche.
  const PAS_DU_BORD = 12, rang0 = Math.floor(avance / PAS_DU_BORD);
  for (let r = rang0 + 14; r > rang0; r--) for (const cote of [-1, 1]) {
    const Z = r * PAS_DU_BORD - avance + 5, tirage = hasard(r * 2 + (cote > 0 ? 1 : 0));
    if (Z < 5.2 || tirage < 0.25) continue;
    const n = [0, 0, 1, 2, 2, 3, 4, 0][Math.floor(tirage * 8)], recul = n === 2 ? 0.6 : n === 4 ? 1.4 : 3 + hasard(r + 50) * 6;
    const X = milieu(Z) + cote * (DEMI_ROUTE + recul), haut = Math.round((F * HAUTEURS[n]) / Z);
    if (haut < 2 || haut > 400) continue;
    lutin(lutinDuBord(n, haut), ecranX(X, Z), ecranY(0, Z), auSol(X, Z));
  }
  // La voiture d'en face : une ombre, deux phares et leur halo.
  if (zFace > 5) {
    const r = Math.max(0.8, (F * 0.11) / zFace), y = ecranY(0.65, zFace);
    for (let j = 0; j < (F * 1.3) / zFace; j++) for (let i = -(F * 0.9) / zFace; i < (F * 0.9) / zFace; i++) poser(ecranX(xFace, zFace) + i, ecranY(0, zFace) - j, [40, 44, 60], 0);
    for (const cote of [-1, 1]) { const x = ecranX(xFace + cote * PHARES.ecart, zFace); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) allumer(x + i, y + j, [255, 246, 200]); halo(x, y, 3 + (F * 0.5) / zFace, 0.9); }
  }
  // La voiture de Peter : la lune l'éclaire à peine ; ses feux arrière sont rouges et bavent un peu sur la route.
  const px = 160, py = 226;
  lutin(VOITURE, px, py, 0.2);
  for (let j = 0; j < VOITURE.h; j++) for (let i = 0; i < VOITURE.l; i++) { const o = (j * VOITURE.l + i) * 4; if (VOITURE.d[o + 3] && VOITURE.d[o] > 90 && VOITURE.d[o + 1] < 60 && VOITURE.d[o + 2] < 60) allumer(px - 32 + i, py - VOITURE.h + j, [255, 40, 40]); }
  const rouge = [];
  for (const dx of [-22, 22]) for (let y = -7; y <= 7; y++) for (let x = -10; x <= 10; x++) { const d = Math.hypot(x / 10, y / 7); if (d < 1) rouge.push([px + dx + x, py - 15 + y, (1 - d) ** 2 * 0.8]); }
  // La neige : de vrais flocons dans l'espace, sur trois plans. Chaque flocon a son poids (ce que le vent lui fait),
  // son balancement (ampleur et rythme) et sa chute. La voiture fonce dedans ; ceux qui traversent un faisceau s'allument.
  const rafale = (q) => 2.2 * Math.sin(q * 0.45) + 1.4 * Math.sin(q * 1.13 + 2) + 0.8 * Math.sin(q * 2.9 + 5);
  const flocon = (k, q) => {
    const poids = [0.35, 0.7, 1.15][k % 3], chute = 1.1 + hasard(k + 1200) * 1.4;
    const Z = 5 + (((hasard(k) * 90 - q * VITESSE) % 90) + 90) % 90, Y = (((hasard(k + 400) * 7 - q * chute) % 7) + 7) % 7;
    const X = milieu(Z) + (hasard(k + 800) - 0.5) * 50 + rafale(q) * poids + Math.sin(q * (0.8 + hasard(k + 1600) * 1.6) + k) * (0.15 + hasard(k + 2000) * 0.35);
    return [X, Y, Z];
  };
  const flocons = [];
  for (let k = 0; k < 520; k++) {
    const [X, Y, Z] = flocon(k, s), [Xa, Ya, Za] = flocon(k, s - 0.03);
    const l = Y < 2.4 ? auSol(X, Z) * (1 - Y / 3.2) : 0;
    flocons.push({ x: ecranX(X, Z), y: ecranY(Y, Z), xa: Za > Z ? ecranX(Xa, Za) : ecranX(X, Z), ya: Za > Z ? ecranY(Ya, Za) : ecranY(Y, Z), Z, l });
  }
  // La poudreuse : chaque roue arrière soulève une gerbe de neige, qui s'ouvre, retombe et s'efface (en trame).
  const gerbe = [];
  for (const cote of [-1, 1]) for (let k = 0; k < 46; k++) {
    const age = (s * (1.6 + hasard(k + 60) * 0.8) + hasard(k * 2 + (cote > 0 ? 1 : 0))) % 1;
    const elan = 0.4 + hasard(k + 90), haut = 10 + hasard(k + 130) * 16;
    gerbe.push({ x: px + cote * (24 + elan * 22 * age) + Math.sin(k) * 2, y: py - 3 - haut * age + 30 * age * age, age, gros: hasard(k + 170) > 0.6 });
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
    // Les flocons : au loin, un point pâle ; au milieu, un carré de deux pixels ; tout près, un trait, tant ils vont vite.
    const RAMPE = [[70, 84, 150], [124, 140, 206], [196, 208, 244], [255, 252, 236]];
    const point = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < BAS) out.set(c, (y * W + x) * 3); };
    for (const f of flocons) {
      const c = RAMPE[Math.min(3, (f.Z < 30 ? 1 : 0) + (f.l > 0.08 ? 1 : 0) + (f.l > 0.3 ? 1 : 0))];
      if (f.Z > 34) point(f.x, f.y, c);
      else if (f.Z > 13) { point(f.x, f.y, c); point(f.x + 1, f.y, c); if (f.Z < 22) { point(f.x, f.y + 1, c); point(f.x + 1, f.y + 1, c); } }
      else { const n = Math.max(2, Math.min(14, Math.round(Math.hypot(f.x - f.xa, f.y - f.ya)))); for (let q = 0; q <= n; q++) { point(f.xa + ((f.x - f.xa) * q) / n, f.ya + ((f.y - f.ya) * q) / n, c); point(f.xa + ((f.x - f.xa) * q) / n + 1, f.ya + ((f.y - f.ya) * q) / n, c); } }
    }
    // La poudreuse derrière les roues : blanche, puis bleue, puis trouée par la trame ; rosie par les feux arrière.
    for (const g of gerbe) {
      if (g.age > bayer(g.x | 0, g.y | 0) * 0.5 + 0.5) continue;
      const c = g.age < 0.25 ? [236, 200, 214] : g.age < 0.6 ? [170, 180, 226] : [104, 118, 180];
      point(g.x, g.y, c); if (g.gros) { point(g.x + 1, g.y, c); point(g.x, g.y + 1, c); }
    }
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
