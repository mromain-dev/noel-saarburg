// Les brouillons d'un effet : plusieurs variantes côte à côte, qui bougent, pour choisir à l'œil (docs/effets.md).
// Usage :
//   npm run brouillons -- neige            écrit essais/brouillons-neige.png (animé) et essais/brouillons-neige-image.png (fixe)
//   npm run brouillons -- neige --secondes 8 --zoom 3
//   npm run brouillons -- lumiere          la façade de la ville éclairée par une lanterne, neuf façons (scripts/brouillons-lumiere.ts)
//   npm run brouillons -- route-neige      la neige qui file vers nous sur la route, six façons (scripts/brouillons-route.ts)
// L'image animée (APNG) s'ouvre dans un navigateur. L'image fixe montre le milieu de la séquence.
// Chaque case montre un fond de nuit, un sol, et un personnage en ombre : on voit ce qui passe derrière lui et devant lui.
// Pour essayer un nouvel effet : ajouter une entrée à BROUILLONS, avec cinq à dix variantes franchement différentes.
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { PNG } from 'pngjs';
import type { Effet } from '../src/gfx/effets.ts';
import { glyphPixels } from '../src/gfx/glyphs.ts';
import { neige } from '../src/gfx/neige.ts';
import { VARIANTES_DE_BRUME, brume, fondDeLaBrume } from './brouillons-brume.ts';
import { CASE_DE_LA_LUMIERE, VARIANTES_DE_LUMIERE, lumiere } from './brouillons-lumiere.ts';
import { CASE_DE_LA_ROUTE, VARIANTES_DE_LA_ROUTE, fondDeLaRoute, neigeDeLaRoute } from './brouillons-route.ts';

type Rgb = readonly [number, number, number];

/** La case d'un brouillon : un demi-écran, assez pour juger un effet. */
const L = 160;
const HAUT = 128;
const SOL = 112;
const COLONNES = 3;

interface Variante {
  nom: string;
  /** `lire` rend la teinte déjà posée dans la case : un voile en a besoin. */
  effet: (lire: (x: number, y: number) => Rgb) => Effet;
}

const zone = { x: 0, y: 0, l: L, h: HAUT };
const sol = (x: number) => SOL + Math.round(Math.sin(x * 0.08) * 2);

const BROUILLONS: Record<string, Variante[]> = {
  neige: [
    { nom: '1 CALME', effet: () => neige({ zone, sol }) },
    { nom: '2 GROSSE CHUTE', effet: () => neige({ zone, sol, densite: 2.2 }) },
    { nom: '3 RARE', effet: () => neige({ zone, sol, densite: 0.4, vent: 2, souffle: 3 }) },
    { nom: '4 GRAND VENT', effet: () => neige({ zone, sol, densite: 1.5, vent: 45, souffle: 25 }) },
    { nom: '5 SANS VENT', effet: () => neige({ zone, sol, vent: 0, souffle: 0 }) },
    { nom: '6 DORÉE', effet: () => neige({ zone, sol, rampe: ['#8a5a3c', '#d9a05a', '#ffe08e', '#fff7dc'] }) },
  ],
  // La brume sur la Sarre : la trame partout, contre des bandes, une table de correspondance, des nappes (scripts/brouillons-brume.ts).
  brume: VARIANTES_DE_BRUME.map((v) => ({ nom: v.nom, effet: (lire) => brume(v.facon, lire) })),
  // La lumière qui simule le relief : la façade de la ville, une lanterne qui passe (scripts/brouillons-lumiere.ts).
  lumiere: VARIANTES_DE_LUMIERE.map((v) => ({ nom: v.nom, effet: () => lumiere(v.facon) })),
  // La neige de la route : les flocons du jeu, autrement réglés (scripts/brouillons-route.ts).
  'route-neige': VARIANTES_DE_LA_ROUTE.map((v) => ({ nom: v.nom, effet: (lire) => neigeDeLaRoute(v, lire) })),
};

/** La taille des cases, quand ce n'est pas un demi-écran ; `personnage: false` : la variante dessine sa propre scène. */
const CASES: Record<string, { l: number; h: number; personnage: boolean }> = { lumiere: CASE_DE_LA_LUMIERE, 'route-neige': CASE_DE_LA_ROUTE };

/** Le fond des cases, quand ce n'est pas la nuit en bandes. */
const FONDS: Record<string, (x: number, y: number) => Rgb> = { brume: fondDeLaBrume, 'route-neige': fondDeLaRoute };

function options(argv: string[]) {
  const o = { nom: '', secondes: 5, zoom: 2 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--secondes') o.secondes = Number(argv[++i]);
    else if (argv[i] === '--zoom') o.zoom = Number(argv[++i]);
    else o.nom = argv[i];
  }
  if (!BROUILLONS[o.nom]) {
    console.error(`Usage : npm run brouillons -- <effet>   (effets : ${Object.keys(BROUILLONS).join(', ')})`);
    process.exit(1);
  }
  return o;
}

/** Le fond d'une case : la nuit en bandes, le sol, une fenêtre allumée. */
function fond(x: number, y: number): Rgb {
  if (y >= sol(x)) return y === sol(x) ? [58, 66, 111] : [28, 28, 77];
  if (x >= 20 && x < 30 && y >= 84 && y < 98) return [255, 174, 62];
  const u = (y / SOL) * 3;
  return ([[10, 13, 38], [15, 18, 52], [21, 24, 66], [28, 28, 77]] as const)[Math.min(3, Math.max(0, Math.round(u)))];
}

/** Le personnage : une ombre de la taille de Peter, entre les deux couches de l'effet. */
const dansLePersonnage = (x: number, y: number) => {
  const tete = (x - 100) ** 2 + (y - (sol(100) - 30)) ** 2 <= 16;
  return tete || (Math.abs(x - 100) <= 5 && y >= sol(100) - 26 && y < sol(100));
};

function ecrire(poser: (x: number, y: number, c: Rgb) => void, texte: string, x: number, y: number) {
  [...texte].forEach((ch, i) => {
    for (const [gx, gy] of glyphPixels(ch)) poser(x + i * 6 + gx, y + gy, [238, 238, 255]);
  });
}

function main() {
  const o = options(process.argv.slice(2));
  const variantes = BROUILLONS[o.nom];
  const { l: cl, h: ch, personnage } = CASES[o.nom] ?? { l: L, h: HAUT, personnage: true };
  const rangs = Math.ceil(variantes.length / COLONNES);
  const largeur = COLONNES * cl;
  const hauteur = rangs * ch;
  const rgba = new Uint8Array(largeur * hauteur * 4);
  const leFond = FONDS[o.nom] ?? fond;
  const effets = variantes.map((v, k) => {
    const coin = ((Math.floor(k / COLONNES) * ch) * largeur + (k % COLONNES) * cl) * 4;
    return v.effet((x, y) => {
      const i = coin + (y * largeur + x) * 4;
      return [rgba[i], rgba[i + 1], rgba[i + 2]];
    });
  });
  /** Le plus grand nombre de teintes sur une ligne de chaque case, avant son étiquette. */
  const teintes = variantes.map(() => 0);
  const image = () => {
    effets.forEach((effet, k) => {
      const ox = (k % COLONNES) * cl;
      const oy = Math.floor(k / COLONNES) * ch;
      const poser = (x: number, y: number, c: Rgb) => {
        x = Math.round(x);
        y = Math.round(y);
        if (x < 0 || y < 0 || x >= cl - 1 || y >= ch - 1) return;
        rgba.set([c[0], c[1], c[2], 255], ((oy + y) * largeur + ox + x) * 4);
      };
      if (personnage || FONDS[o.nom]) for (let y = 0; y < ch - 1; y++) for (let x = 0; x < cl - 1; x++) poser(x, y, leFond(x, y));
      effet.dessiner(poser, 'derriere');
      if (personnage) for (let y = 60; y < HAUT; y++) for (let x = 90; x < 110; x++) if (dansLePersonnage(x, y)) poser(x, y, [7, 6, 13]);
      effet.dessiner(poser, 'devant');
      for (let y = 0; y < ch - 1; y++) {
        const vues = new Set<number>();
        for (let x = 0; x < cl - 1; x++) {
          const i = ((oy + y) * largeur + ox + x) * 4;
          vues.add((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]);
        }
        teintes[k] = Math.max(teintes[k], vues.size);
      }
      ecrire(poser, variantes[k].nom, 3, 1);
    });
    return agrandir(rgba, largeur, hauteur, o.zoom);
  };
  // Une image tous les trois pas : 16,7 images par seconde, assez pour juger le mouvement.
  const PAS_PAR_IMAGE = 3;
  const images: Buffer[] = [];
  for (let i = 0; i < Math.round((o.secondes * 50) / PAS_PAR_IMAGE); i++) {
    for (let p = 0; p < PAS_PAR_IMAGE; p++) for (const e of effets) e.pas();
    images.push(image());
  }
  mkdirSync('essais', { recursive: true });
  const l = largeur * o.zoom;
  const h = hauteur * o.zoom;
  writeFileSync(`essais/brouillons-${o.nom}.png`, apng(images, l, h, PAS_PAR_IMAGE, 50));
  writeFileSync(`essais/brouillons-${o.nom}-image.png`, PNG.sync.write(Object.assign(new PNG({ width: l, height: h }), { data: images[images.length >> 1] })));
  console.log(`essais/brouillons-${o.nom}.png : ${variantes.length} variantes, ${o.secondes} s, à ouvrir dans un navigateur.`);
  variantes.forEach((v, k) => console.log(`  ${v.nom} : ${teintes[k]} teintes au plus sur une ligne`));
}

function agrandir(rgba: Uint8Array, w: number, h: number, zoom: number): Buffer {
  const out = Buffer.alloc(w * zoom * h * zoom * 4);
  for (let y = 0; y < h * zoom; y++)
    for (let x = 0; x < w * zoom; x++) {
      const s = (Math.floor(y / zoom) * w + Math.floor(x / zoom)) * 4;
      rgba.subarray(s, s + 4).forEach((v, k) => (out[(y * w * zoom + x) * 4 + k] = v));
    }
  return out;
}

/** Assemble des images RGBA en un PNG animé (APNG), qui tourne en boucle. `num`/`den` : la durée d'une image, en secondes. */
function apng(images: Buffer[], width: number, height: number, num: number, den: number): Buffer {
  const morceau = (type: string, data: Buffer) => {
    const corps = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(corps.length + 8);
    out.writeUInt32BE(data.length, 0);
    corps.copy(out, 4);
    out.writeUInt32BE(crc32(corps) >>> 0, corps.length + 4);
    return out;
  };
  const morceaux = (png: Buffer, type: string) => {
    const out: Buffer[] = [];
    for (let p = 8; p < png.length; ) {
      const n = png.readUInt32BE(p);
      if (png.toString('latin1', p + 4, p + 8) === type) out.push(png.subarray(p + 8, p + 8 + n));
      p += n + 12;
    }
    return out;
  };
  const u32 = (...v: number[]) => {
    const b = Buffer.alloc(v.length * 4);
    v.forEach((x, i) => b.writeUInt32BE(x, i * 4));
    return b;
  };
  const parts: Buffer[] = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])];
  let suite = 0;
  images.forEach((data, i) => {
    const png = PNG.sync.write(Object.assign(new PNG({ width, height }), { data }));
    if (i === 0) parts.push(morceau('IHDR', morceaux(png, 'IHDR')[0]), morceau('acTL', u32(images.length, 0)));
    const duree = Buffer.alloc(6);
    duree.writeUInt16BE(num, 0);
    duree.writeUInt16BE(den, 2);
    parts.push(morceau('fcTL', Buffer.concat([u32(suite++, width, height, 0, 0), duree])));
    for (const idat of morceaux(png, 'IDAT')) parts.push(i === 0 ? morceau('IDAT', idat) : morceau('fdAT', Buffer.concat([u32(suite++), idat])));
  });
  parts.push(morceau('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

main();
