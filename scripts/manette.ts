// La manette à l'écran, en images : la croix de bois et ses flèches de glace, les boutons de verre sertis de laiton.
// Deux images de Gemini (docs/prompts-gemini.md, partie S), et les flèches gauche et droite de l'interface de la ville
// (partie R) pour la croix des courses. Les mots sous les boutons restent écrits par le code.
//
// Usage : node --no-warnings scripts/manette.ts   (ou : npm run manette)
// Il écrit dans assets/manette/, avec la palette de la marche :
//   croix.png                       la croix au repos ;
//   croix-haut.png (droite, bas, gauche)  ce qui change quand une branche est enfoncée : seulement ces pixels-là,
//                                    posés par-dessus la croix au repos (deux à la fois pour une diagonale) ;
//   gauche.png, droite.png, et « -enfoncee »  les deux touches de la croix des courses ;
//   bouton-<teinte>.png, et « -enfoncee »  les boutons : rubis, saphir, sapin, givre.
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { BOUTON, TEINTES_DES_BOUTONS, tailleDeLaCroix } from '../src/input/manetteAEcran.ts';
import { depuisHex, estMagenta, lireImage, plusProche, raviverPixels, reduire } from './outils-images.mjs';

const palette: number[][] = (JSON.parse(readFileSync('assets/marche/marche.palette.json', 'utf8')) as { palette: string[] }).palette.map(depuisHex);

interface Source {
  width: number;
  height: number;
  data: Uint8Array;
}
/** Une image réduite : trois nombres par pixel, NaN pour le vide. */
interface Image {
  l: number;
  h: number;
  px: Float64Array;
}

/** Lit une image de départ, et s'arrête si elle n'a pas la taille sur laquelle les zones de ce script sont relevées. */
function lire(fichier: string, l: number, h: number): Source {
  const chemin = `assets/sources/${fichier}`;
  const image: Source = lireImage(chemin);
  if (image.width !== l || image.height !== h) {
    console.error(`${chemin} fait ${image.width} × ${image.height}, pas ${l} × ${h} : une image refaite demande de relever ses zones dans ce script.`);
    process.exit(1);
  }
  return image;
}

/** Une partie de la source [x, y, largeur, hauteur], réduite à l × h, avivée, ramenée à la palette ; le magenta devient du vide. */
function prendre(source: Source, zone: readonly number[], l: number, h: number): Image {
  const [x0, y0, w, hh] = zone.map(Math.round);
  const px = raviverPixels(reduire({ ...source, x0, y0, w, h: hh }, l, h, estMagenta));
  for (let i = 0; i < l * h; i++) {
    if (Number.isNaN(px[i * 3])) continue;
    px.set(palette[plusProche(palette, px[i * 3], px[i * 3 + 1], px[i * 3 + 2])], i * 3);
  }
  return { l, h, px };
}

function ecrire(image: Image, nom: string): void {
  const png = new PNG({ width: image.l, height: image.h });
  for (let i = 0; i < image.l * image.h; i++) {
    if (Number.isNaN(image.px[i * 3])) continue;
    png.data.set([image.px[i * 3], image.px[i * 3 + 1], image.px[i * 3 + 2], 255], i * 4);
  }
  writeFileSync(`assets/manette/${nom}.png`, PNG.sync.write(png));
  console.log(`assets/manette/${nom}.png : ${image.l} × ${image.h}`);
}

mkdirSync('assets/manette', { recursive: true });

// ---------- La croix (S2) : cinq fois la même, au repos puis chaque branche enfoncée ----------

const S2 = lire('manette-croix-gemini.jpg', 2576, 1288);
const croix = tailleDeLaCroix('quatre');
/** Le haut gauche de chaque croix dans S2 : le socle fait 472 de côté (son ombre portée, dessous, est laissée). */
const COLONNES_DE_LA_CROIX = [40, 548, 1052, 1556, 2060];
const CROIX = COLONNES_DE_LA_CROIX.map((x) => prendre(S2, [x, 392, 472, 472], croix.l, croix.h));
const repos = CROIX[0];
ecrire(repos, 'croix');
/**
 * Ce qui change quand une branche est enfoncée : les pixels qui diffèrent de la croix au repos, sur cette branche seulement
 * (sa largeur, du bord du centre jusqu'à l'anneau). Ailleurs, les écarts ne sont que le bruit de l'image de départ.
 */
const DEMI_LARGEUR = croix.l / 6;
const BOUT = croix.l * 0.42;
const surLaBranche = (le_long: number, en_travers: number) => le_long > DEMI_LARGEUR - 2 && le_long <= BOUT && Math.abs(en_travers) <= DEMI_LARGEUR;
const BRANCHES = [
  { nom: 'haut', dans: (dx: number, dy: number) => surLaBranche(-dy, dx) },
  { nom: 'droite', dans: (dx: number, dy: number) => surLaBranche(dx, dy) },
  { nom: 'bas', dans: (dx: number, dy: number) => surLaBranche(dy, dx) },
  { nom: 'gauche', dans: (dx: number, dy: number) => surLaBranche(-dx, dy) },
];
BRANCHES.forEach((b, k) => {
  const enfoncee = CROIX[k + 1];
  const piece: Image = { l: croix.l, h: croix.h, px: new Float64Array(croix.l * croix.h * 3).fill(NaN) };
  const c = (croix.l - 1) / 2;
  for (let y = 0; y < croix.h; y++) {
    for (let x = 0; x < croix.l; x++) {
      if (!b.dans(x - c, y - c)) continue;
      const i = (y * croix.l + x) * 3;
      if (Number.isNaN(enfoncee.px[i])) continue;
      const ecart = Math.abs(enfoncee.px[i] - repos.px[i]) + Math.abs(enfoncee.px[i + 1] - repos.px[i + 1]) + Math.abs(enfoncee.px[i + 2] - repos.px[i + 2]);
      if (Number.isNaN(ecart) || ecart > 40) piece.px.set(enfoncee.px.subarray(i, i + 3), i);
    }
  }
  ecrire(piece, `croix-${b.nom}`);
});

// ---------- La croix des courses : les flèches gauche et droite de l'interface de la ville (R3) ----------

const R3 = lire('ville-interface-fleches-gemini.jpg', 2496, 1664);
const touche = tailleDeLaCroix('horizontale').h;
ecrire(prendre(R3, [1268, 372, 376, 376], touche, touche), 'gauche');
ecrire(prendre(R3, [1268, 914, 376, 376], touche, touche), 'gauche-enfoncee');
ecrire(prendre(R3, [2080, 372, 376, 376], touche, touche), 'droite');
ecrire(prendre(R3, [2080, 914, 376, 376], touche, touche), 'droite-enfoncee');

// ---------- Les boutons (S1) : quatre teintes de verre, au repos puis enfoncés ----------

const S1 = lire('manette-boutons-gemini.jpg', 2576, 1288);
const COLONNES_DES_BOUTONS = [64, 708, 1352, 1996];
TEINTES_DES_BOUTONS.forEach((teinte, k) => {
  ecrire(prendre(S1, [COLONNES_DES_BOUTONS[k], 64, 516, 516], BOUTON.socle, BOUTON.socle), `bouton-${teinte}`);
  ecrire(prendre(S1, [COLONNES_DES_BOUTONS[k], 708, 516, 516], BOUTON.socle, BOUTON.socle), `bouton-${teinte}-enfoncee`);
});
