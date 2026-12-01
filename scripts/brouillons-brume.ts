// Les brouillons de la brume : sept façons de poser un voile sur la Sarre, pour savoir si la trame peut céder sa place.
// La question : la trame de Bayer sur toute la surface fait un damier. Peut-on faire un voile sans elle, et sans teinte nouvelle ?
// Trois idées à comparer : des bandes plates au bord tramé, une table de correspondance (chaque teinte du décor a sa teinte voilée,
// prise dans la palette), et quelques teintes de brume réservées. Le vrai mélange, hors règle, sert de repère.
// La forme du banc (un bruit poussé fort, coupé en trois paliers, une crête claire) est reprise du brouillard de pixelfx,
// lui-même adapté de Sprite Fusion (Hugo Duprez, licence MIT).
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import type { Couche, Effet } from '../src/gfx/effets.ts';
import { poserTrame } from '../src/gfx/effets.ts';
import { bayer, rgb } from '../src/gfx/palette.ts';

type Rgb = readonly [number, number, number];
type Poser = (x: number, y: number, c: Rgb) => void;
type Lire = (x: number, y: number) => Rgb;

const L = 160;
/** Le coin de la rivière montré dans la case : le quai en haut, trois reflets. */
const COIN = { x: 70, y: 0 };

const riviere = PNG.sync.read(readFileSync('assets/bouteille/riviere.png'));
const PALETTE: Rgb[] = (JSON.parse(readFileSync('assets/bouteille/riviere.palette.json', 'utf8')).palette as string[]).map(rgb);

/** Le fond de la case : la rivière de la séquence de la bouteille. */
export function fondDeLaBrume(x: number, y: number): Rgb {
  const i = ((y + COIN.y) * riviere.width + x + COIN.x) * 4;
  return [riviere.data[i], riviere.data[i + 1], riviere.data[i + 2]];
}

/** La teinte de la brume sous la lune, et ses paliers en teintes pleines (du sombre au clair, puis la crête). */
const BRUME: Rgb = rgb('#9fb1e6');
const PLEINES: Rgb[] = ['#2b3a6e', '#44558f', '#6c7cb8', '#b9c8f2'].map(rgb);
/** La part de brume dans chaque palier du voile, puis dans la crête. */
const PARTS = [0.2, 0.36, 0.52, 0.72];
/** Les seuils des trois paliers, et la largeur du bord tramé. */
const SEUILS = [0.3, 0.5, 0.7];
const BORD = 0.1;

const borner = (v: number) => Math.min(1, Math.max(0, v));
const lisse = (a: number, b: number, v: number) => {
  const u = borner((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const melange = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function hasard2(ix: number, iy: number, graine: number): number {
  let n = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(graine + 1, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Un bruit lisse à deux dimensions, de 0 à 1, en trois octaves. */
function bruit2(x: number, y: number, graine: number): number {
  let somme = 0;
  let poids = 0.5;
  for (let o = 0; o < 3; o++) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const haut = hasard2(ix, iy, graine + o) * (1 - u) + hasard2(ix + 1, iy, graine + o) * u;
    const bas = hasard2(ix, iy + 1, graine + o) * (1 - u) + hasard2(ix + 1, iy + 1, graine + o) * u;
    somme += (haut * (1 - v) + bas * v) * poids;
    x *= 2;
    y *= 2;
    poids /= 2;
  }
  return somme / 0.875;
}

/** Une table de correspondance : pour chaque teinte rencontrée, la teinte permise la plus proche de « cette teinte, voilée ». */
function table(permises: readonly Rgb[], part: number): (c: Rgb) => Rgb {
  const connues = new Map<number, Rgb>();
  return (c) => {
    const cle = (c[0] << 16) | (c[1] << 8) | c[2];
    let r = connues.get(cle);
    if (!r) {
      const but = melange(c, BRUME, part);
      let mieux = Infinity;
      r = permises[0];
      for (const p of permises) {
        const d = 3 * (p[0] - but[0]) ** 2 + 6 * (p[1] - but[1]) ** 2 + (p[2] - but[2]) ** 2;
        if (d < mieux) [mieux, r] = [d, p];
      }
      connues.set(cle, r);
    }
    return r;
  };
}

/** Huit teintes réservées à la brume : de l'eau sombre voilée à la brume claire. */
const RESERVE: Rgb[] = Array.from({ length: 8 }, (_, i) => {
  const c = melange(rgb('#01024a'), BRUME, 0.16 + i * 0.09);
  return [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])] as const;
});

/** Un banc : où il monte, où il est plein, où il finit, sa vitesse, sa taille, sa graine. */
interface Banc {
  haut: number;
  plein: number;
  bas: number;
  vitesse: number;
  echelle: number;
  graine: number;
}
const BANCS: Record<Couche, Banc[]> = {
  derriere: [
    { haut: 16, plein: 46, bas: 74, vitesse: 4, echelle: 1.5, graine: 3 },
    { haut: 40, plein: 70, bas: 100, vitesse: 7, echelle: 1, graine: 9 },
  ],
  devant: [{ haut: 78, plein: 108, bas: 132, vitesse: 11, echelle: 0.75, graine: 17 }],
};

/** L'épaisseur de la brume en un point : au-dessous de 0,3, rien ; puis trois paliers. */
function epaisseur(b: Banc, x: number, y: number, t: number): number {
  const profil = lisse(b.haut, b.plein, y) * (1 - lisse(b.bas - 14, b.bas, y));
  if (profil <= 0.01) return 0;
  const pli = bruit2(x * 0.022 + b.graine, y * 0.03 + t * 0.12, b.graine + 50) - 0.5;
  const n = borner((bruit2((x + t * b.vitesse) * 0.03 * b.echelle + pli * 1.1, y * 0.075 * b.echelle + pli * 0.5 + Math.sin(t * 0.5 + x * 0.01) * 0.05, b.graine) - 0.5) * 2.6 + 0.5) - 0.5;
  return (profil * 0.6 + n * 0.95) * (0.6 + 0.5 * profil);
}

type Facon = 'trame' | 'bandes' | 'table' | 'table-bord' | 'reserve' | 'nappes' | 'vrai';

/** La brume, d'une façon ou d'une autre. `lire` rend la teinte déjà posée à l'écran : le voile en a besoin. */
export function brume(facon: Facon, lire: Lire): Effet {
  let t = 0;
  const permises = facon === 'reserve' ? [...PALETTE, ...RESERVE] : PALETTE;
  const voiles = PARTS.map((part) => table(permises, part));
  const bordTrame = facon !== 'table';
  const dessus = new Float32Array(L);

  const banc = (poser: Poser, b: Banc) => {
    dessus.fill(0);
    for (let y = Math.max(0, b.haut - 2); y < Math.min(127, b.bas); y++)
      for (let x = 0; x < L - 1; x++) {
        const f = epaisseur(b, x, y, t);
        const audessus = dessus[x];
        dessus[x] = f;
        if (f <= SEUILS[0] - BORD) continue;
        if (facon === 'vrai') {
          if (f > SEUILS[0]) poser(x, y, melange(lire(x, y), BRUME, borner((f - 0.3) * 1.1) * 0.6 + 0.1));
          continue;
        }
        if (facon === 'trame') {
          poserTrame(poser, x, y, PLEINES[2], borner((f - 0.3) * 1.3) * 0.8);
          continue;
        }
        const decalage = bordTrame ? (bayer(x, y) - 0.5) * BORD : 0;
        const palier = f > SEUILS[2] + decalage ? 2 : f > SEUILS[1] + decalage ? 1 : f > SEUILS[0] + decalage ? 0 : -1;
        if (palier < 0) continue;
        const plein = f > SEUILS[2] ? 2 : f > SEUILS[1] ? 1 : 0;
        // La crête : un pixel de lumière là où un palier dense touche une brume plus fine, au-dessus de lui.
        const crete = bordTrame && plein >= 1 && audessus < SEUILS[plein] && audessus > 0;
        if (facon === 'bandes') poser(x, y, PLEINES[crete ? 3 : palier]);
        else poser(x, y, voiles[crete ? 3 : palier](lire(x, y)));
      }
  };

  /** Des nappes : de longs filets minces qui glissent au ras de l'eau. */
  const nappes = (poser: Poser, couche: Couche) => {
    const [y0, y1, vitesse, graine] = couche === 'derriere' ? [22, 92, 9, 5] : [84, 124, 16, 23];
    for (let y = y0; y < y1; y++) {
      const bord = lisse(y0, y0 + 10, y) * (1 - lisse(y1 - 10, y1, y));
      for (let x = 0; x < L - 1; x++) {
        const s = (bruit2((x + t * vitesse) * 0.018, y * 0.22 + Math.sin(t * 0.3 + x * 0.02) * 0.15, graine) - 0.56) * 3.4 * bord;
        if (s <= 0.05 + (bayer(x, y) - 0.5) * 0.06) continue;
        poser(x, y, voiles[s > 0.42 ? 3 : s > 0.24 ? 2 : s > 0.12 ? 1 : 0](lire(x, y)));
      }
    }
  };

  return {
    pas() {
      t += 1 / 50;
    },
    dessiner(poser, couche) {
      if (facon === 'nappes') nappes(poser, couche);
      else for (const b of BANCS[couche]) banc(poser, b);
    },
    arreter() {},
    fini: false,
  };
}

export const VARIANTES_DE_BRUME: { nom: string; facon: Facon }[] = [
  { nom: '1 TRAME PARTOUT', facon: 'trame' },
  { nom: '2 BANDES PLEINES', facon: 'bandes' },
  { nom: '3 TABLE', facon: 'table' },
  { nom: '4 TABLE BORD TRAME', facon: 'table-bord' },
  { nom: '5 TABLE + 8 TEINTES', facon: 'reserve' },
  { nom: '6 NAPPES', facon: 'nappes' },
  { nom: '7 VRAI (HORS REGLE)', facon: 'vrai' },
];
