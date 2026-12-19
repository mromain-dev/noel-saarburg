// L'habillage de l'écran de la ville : le cadre de bois doré, la boussole, les flèches de glace, les cases, la jauge de vie.
// Quatre images de Gemini (docs/prompts-gemini.md, partie R), dont le cadre ne tombe pas sur l'écran du jeu :
// ce script le recompose, morceau par morceau, sur les rectangles de src/ville/interface.ts.
//
// Usage : node --no-warnings scripts/interface-ville.ts   (ou : npm run interface)
// Il écrit, avec la palette de la marche :
//   assets/ville/interface-cadre.png            l'écran entier, 456 × 256 : tout ce qui ne bouge pas ;
//   assets/ville/interface-fleche-<action>.png  les six boutons au repos, et « -enfoncee » : tenus ;
//   assets/ville/interface-vie.png              la jauge pleine (le jeu n'en montre que la part qui reste).
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { CASES, CARTOUCHES, EN_MAIN, FLECHES, JOURNAL, ROSE, VIE, VUE } from '../src/ville/interface.ts';
import { depuisHex, estMagenta, lireImage, plusProche, raviverPixels, reduire } from './outils-images.mjs';

const W = 456;
const H = 256;
const BASE_W = 320;
const OX = Math.floor((W - BASE_W) / 2);
const decaler = (r: { x: number; y: number; largeur: number; hauteur: number }) => ({ ...r, x: r.x + OX });
const palette: number[][] = (JSON.parse(readFileSync('assets/marche/marche.palette.json', 'utf8')) as { palette: string[] }).palette.map(depuisHex);

/** Une image en cours : trois nombres par pixel, NaN pour le vide. */
interface Image {
  l: number;
  h: number;
  px: Float64Array;
}
interface Source {
  width: number;
  height: number;
  data: Uint8Array;
}

/** Les tailles des quatre images reçues : toutes les zones de ce script sont relevées sur elles, en pixels. */
const TAILLES: Readonly<Record<string, readonly [number, number]>> = { cadre: [2272, 1817], boussole: [2576, 644], fleches: [2496, 1664], cases: [2576, 1288] };
function lire(nom: string): Source {
  const chemin = `assets/sources/ville-interface-${nom}-gemini.jpg`;
  const image: Source = lireImage(chemin);
  const [l, h] = TAILLES[nom];
  if (image.width !== l || image.height !== h) {
    console.error(`${chemin} fait ${image.width} × ${image.height}, pas ${l} × ${h} : une image refaite demande de relever ses zones dans ce script.`);
    process.exit(1);
  }
  return image;
}
const vide = (l: number, h: number): Image => ({ l, h, px: new Float64Array(l * h * 3).fill(NaN) });

/** Une partie de la source [x, y, largeur, hauteur], réduite à l × h ; le magenta devient du vide. */
function prendre(source: Source, zone: readonly number[], l: number, h: number): Image {
  const [x0, y0, w, hh] = zone.map(Math.round);
  return { l, h, px: reduire({ ...source, x0, y0, w, h: hh }, l, h, estMagenta) };
}

/** Pose une partie de `image` (sx, sy, l, h) en (x, y) ; le vide ne recouvre rien. */
function poser(vers: Image, image: Image, x: number, y: number, sx = 0, sy = 0, l = image.l - sx, h = image.h - sy): void {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < l; i++) {
      const dx = x + i;
      const dy = y + j;
      if (dx < 0 || dy < 0 || dx >= vers.l || dy >= vers.h) continue;
      const s = ((sy + j) * image.l + sx + i) * 3;
      if (Number.isNaN(image.px[s])) continue;
      const d = (dy * vers.l + dx) * 3;
      vers.px[d] = image.px[s];
      vers.px[d + 1] = image.px[s + 1];
      vers.px[d + 2] = image.px[s + 2];
    }
  }
}

/** Remplit un rectangle d'une teinte. */
function remplir(vers: Image, x: number, y: number, l: number, h: number, hex: string): void {
  const c = depuisHex(hex);
  for (let j = y; j < y + h; j++) for (let i = x; i < x + l; i++) vers.px.set(c, (j * vers.l + i) * 3);
}

/** Écrit l'image dans la palette de la marche, avivée comme les autres images du jeu ; le vide reste transparent. */
function ecrire(image: Image, nom: string, eclat = 1): void {
  const px = raviverPixels(Float64Array.from(image.px), eclat);
  const png = new PNG({ width: image.l, height: image.h });
  for (let i = 0; i < image.l * image.h; i++) {
    if (Number.isNaN(px[i * 3])) continue;
    const c = palette[plusProche(palette, px[i * 3], px[i * 3 + 1], px[i * 3 + 2])];
    png.data.set([c[0], c[1], c[2], 255], i * 4);
  }
  writeFileSync(`assets/ville/${nom}.png`, PNG.sync.write(png));
  console.log(`assets/ville/${nom}.png : ${image.l} × ${image.h}`);
}

// ---------- Le cadre : une seule image de Gemini en 16/9, peinte autour des trous du jeu ----------
// (assets/sources/ville-interface-cadre-gemini-16x9.jpg, faite sur le plan des trous : bois, panneaux sculptés, houx,
// moulures, tout d'une pièce). Ses trous sont à quelques pixels près ; ceux qui ne tombent pas juste (la vue, les cases,
// le journal, l'objet en main) reçoivent sa propre moulure, découpée et reposée à leur vraie place.

const SOURCE_16_9 = 'assets/sources/ville-interface-cadre-gemini-16x9.jpg';
const R16: Source = lireImage(SOURCE_16_9);
if (R16.width !== 2576 || R16.height !== 1449) {
  console.error(`${SOURCE_16_9} fait ${R16.width} × ${R16.height}, pas 2576 × 1449 : une image refaite demande de relever ses trous dans ce script.`);
  process.exit(1);
}
const natif = prendre(R16, [0, 0, R16.width, R16.height], W, H);
/** Les trous de l'image de Gemini, relevés sur elle et ramenés à la taille du jeu. */
const TROUS = {
  vue: { x: 79, y: 17, largeur: 215, hauteur: 139 },
  journal: { x: 15, y: 203, largeur: 427, hauteur: 40 },
  enMain: { x: 334, y: 127, largeur: 21, hauteur: 21 },
  caseN: (i: number) => ({ x: Math.round(77.2 + 28.25 * i), y: 171, largeur: 20, hauteur: 20 }),
};

const cadre = vide(W, H);
poser(cadre, natif, 0, 0);

/**
 * La moulure de l'image de Gemini autour d'un de ses trous, reposée autour d'un rectangle plus grand du jeu :
 * chaque bord est pris en deux moitiés, depuis ses deux bouts, qui se rejoignent au milieu (la moulure y est unie).
 * `marge` : l'épaisseur prise autour de l'ouverture.
 */
function moulure(de: { x: number; y: number; largeur: number; hauteur: number }, autour: { x: number; y: number; largeur: number; hauteur: number }, marge: number, bords = 'hbgd'): void {
  const L = autour.largeur + 2 * marge;
  const Ht = autour.hauteur + 2 * marge;
  const x0 = autour.x - marge;
  const y0 = autour.y - marge;
  const sx0 = de.x - marge;
  const sy0 = de.y - marge;
  const sx1 = de.x + de.largeur + marge;
  const sy1 = de.y + de.hauteur + marge;
  const gauche = Math.ceil(L / 2);
  const haut = Math.ceil(Ht / 2);
  if (bords.includes('g')) {
    poser(cadre, natif, x0, y0, sx0, sy0, marge, haut);
    poser(cadre, natif, x0, y0 + haut, sx0, sy1 - (Ht - haut), marge, Ht - haut);
  }
  if (bords.includes('d')) {
    poser(cadre, natif, x0 + L - marge, y0, sx1 - marge, sy0, marge, haut);
    poser(cadre, natif, x0 + L - marge, y0 + haut, sx1 - marge, sy1 - (Ht - haut), marge, Ht - haut);
  }
  if (bords.includes('h')) {
    poser(cadre, natif, x0, y0, sx0, sy0, gauche, marge);
    poser(cadre, natif, x0 + gauche, y0, sx1 - (L - gauche), sy0, L - gauche, marge);
  }
  if (bords.includes('b')) {
    poser(cadre, natif, x0, y0 + Ht - marge, sx0, sy1 - marge, gauche, marge);
    poser(cadre, natif, x0 + gauche, y0 + Ht - marge, sx1 - (L - gauche), sy1 - marge, L - gauche, marge);
  }
}

// La vue : sa moulure dorée, la neige sur le rebord du haut. L'intérieur est repeint par le jeu.
const vueD = decaler(VUE);
moulure(TROUS.vue, vueD, 8);
remplir(cadre, vueD.x, vueD.y, vueD.largeur, vueD.hauteur, '#0c0818');

// Le journal : un panneau de nuit dans sa moulure, sur toute la largeur.
const journalD = { x: 10, y: JOURNAL.y + 2, largeur: W - 20, hauteur: JOURNAL.hauteur - 4 };
moulure(TROUS.journal, journalD, 5);
remplir(cadre, journalD.x, journalD.y, journalD.largeur, journalD.hauteur, '#221a3c');

// ---------- Les cases et la jauge (R4) ----------

const R4 = lire('cases');
// Les huit cases : le creux de R4, dans la moulure dorée d'une case de Gemini.
const creux = prendre(R4, [152, 478, 342, 342], 24, 24);
CASES.forEach((r, i) => {
  const rd = decaler(r);
  moulure(TROUS.caseN(i), rd, 2);
  poser(cadre, creux, rd.x, rd.y);
});

// L'objet en main : sa moulure de Gemini, un creux de nuit.
const enMainD = decaler(EN_MAIN);
moulure(TROUS.enMain, enMainD, 3);
remplir(cadre, enMainD.x, enMainD.y, enMainD.largeur, enMainD.hauteur, '#0c0818');

// La vie : la jauge vide dans le cadre, la pleine à part.
poser(cadre, prendre(R4, [1956, 552, 592, 172], VIE.largeur, VIE.hauteur), OX + VIE.x, VIE.y);
ecrire(prendre(R4, [1312, 552, 592, 172], VIE.largeur, VIE.hauteur), 'interface-vie');

// ---------- La boussole (R2) : la rose de givre entre deux cartouches raccourcis ----------

const R2 = lire('boussole');
const rose = [1084, 118, 410, 410];
poser(cadre, prendre(R2, rose, ROSE.largeur, ROSE.hauteur), OX + ROSE.x, ROSE.y);
/** Un cartouche de R2 (sa nuit et ses deux filets dorés), réduit en hauteur ; ses deux bouts gardés, son milieu raccourci. */
const cartouche = [322, 206, 792, 248];
for (const c of CARTOUCHES) {
  const entier = prendre(R2, cartouche, Math.round((cartouche[2] * c.hauteur) / cartouche[3]), c.hauteur);
  const moitie = Math.ceil(c.largeur / 2);
  poser(cadre, entier, OX + c.x, c.y, 0, 0, moitie, c.hauteur);
  poser(cadre, entier, OX + c.x + moitie, c.y, entier.l - (c.largeur - moitie), 0, c.largeur - moitie, c.hauteur);
}

// ---------- Les six flèches (R3) : au repos, enfoncées ----------

const R3 = lire('fleches');
const COLONNES = [40, 448, 852, 1268, 1672, 2080];
FLECHES.forEach((f, i) => {
  ecrire(prendre(R3, [COLONNES[i], 372, 376, 376], f.rect.largeur, f.rect.hauteur), `interface-fleche-${f.action}`);
  ecrire(prendre(R3, [COLONNES[i], 914, 376, 376], f.rect.largeur, f.rect.hauteur), `interface-fleche-${f.action}-enfoncee`);
});

// Le cadre est avivé à moitié : à plein, le bois tire sur l'orange et prend le pas sur la vue.
// Ce qui reste des trous de Gemini (les fentes autour de la boussole, sous les flèches) : la nuit des cartouches.
for (let i = 0; i < W * H; i++) if (Number.isNaN(cadre.px[i * 3])) cadre.px.set(depuisHex('#0c0818'), i * 3);
ecrire(cadre, 'interface-cadre', 0.5);
