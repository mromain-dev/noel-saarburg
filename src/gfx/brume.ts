import { H, PAS, W } from '../config.ts';
import type { Rgb } from './copper.ts';
import type { Couche } from './effets.ts';
import { bayer, rgb } from './palette.ts';

/**
 * La brume : un voile qui laisse voir le décor, sans transparence et sans damier.
 * Trois bancs dérivent à trois profondeurs, coupés en paliers plats ; de minces nappes glissent par-dessus.
 * Le voile passe par une table de correspondance : chaque teinte de l'écran a sa teinte voilée, prise dans la palette
 * de l'écran et dans quelques teintes réservées à la brume. Aucune autre teinte n'entre dans la ligne.
 * La trame ne sert plus qu'au bord des paliers, sur un liseré fin.
 * Choisie à l'œil parmi sept brouillons (`npm run brouillons -- brume`, variantes 5 et 6).
 * La forme du banc (un bruit poussé fort, coupé en paliers, une crête claire) est reprise du brouillard de pixelfx,
 * lui-même adapté de la bibliothèque d'effets de Sprite Fusion (Hugo Duprez, licence MIT).
 */

export interface OptionsDeBrume {
  /** Les teintes de l'écran : le voile n'en sort pas (sauf les teintes réservées). */
  palette: readonly Rgb[];
  /** Le rectangle où flotte la brume ; sans lui, tout l'écran. */
  zone?: { x: number; y: number; l: number; h: number };
  /** La teinte de la brume. */
  teinte?: string;
  /** La teinte sombre du décor sous la brume : les teintes réservées vont d'elle à la brume. */
  sombre?: string;
  /** Combien de teintes sont réservées à la brume (huit par défaut ; zéro : la palette seule). */
  reserve?: number;
  /** 1 : une brume franche ; 0,5 : quelques bancs ; 0 : aucun banc. */
  densite?: number;
  /** La part des nappes, ces filets minces au ras de l'eau : de 0 (aucune) à 1 (beaucoup). */
  nappes?: number;
  /** La vitesse de la dérive : 1 par défaut, négatif vers la gauche. */
  vent?: number;
  graine?: number;
}

/**
 * Un voile n'est pas un effet comme la neige : il lit l'image déjà dessinée. Il prend donc l'image de l'écran
 * (rouge, vert, bleu, opacité, W × H), pas un `poser`. Le reste suit le contrat des effets : deux couches, un pas de 1/50 de seconde.
 */
export interface Brume {
  /** Un pas de 1/50 de seconde. */
  pas(): void;
  /** Place la brume au temps t, en secondes : elle n'a pas de mémoire, le même temps rend la même image. */
  aLInstant(t: number): void;
  /** Voile l'image, derrière ou devant les personnages. */
  voiler(image: Uint8ClampedArray | Uint8Array, couche: Couche): void;
  /** La brume se lève : elle s'efface en deux secondes. */
  arreter(): void;
  /** Vrai quand la brume levée n'a plus rien à montrer. */
  readonly fini: boolean;
  /** Les teintes réservées à la brume, à compter avec celles de l'écran. */
  readonly reserve: readonly Rgb[];
}

/** La part de brume dans chaque palier du voile, puis dans la crête. */
const PARTS = [0.2, 0.36, 0.52, 0.72] as const;
/** Les seuils des trois paliers, et la largeur du bord tramé. */
const SEUILS = [0.3, 0.5, 0.7] as const;
const BORD = 0.1;
/** La brume levée s'efface en deux secondes. */
const LEVEE = 2;

/** Un banc, en parts de la hauteur de la zone : où il monte, où il est plein, où il finit ; sa vitesse (pixels par seconde), sa taille. */
interface Banc {
  haut: number;
  plein: number;
  bas: number;
  vitesse: number;
  echelle: number;
  graine: number;
}
const BANCS: Record<Couche, readonly Banc[]> = {
  derriere: [
    { haut: 0.12, plein: 0.36, bas: 0.58, vitesse: 4, echelle: 1.5, graine: 3 },
    { haut: 0.31, plein: 0.55, bas: 0.78, vitesse: 7, echelle: 1, graine: 9 },
  ],
  devant: [{ haut: 0.61, plein: 0.84, bas: 1.03, vitesse: 11, echelle: 0.75, graine: 17 }],
};
/** Les nappes de chaque couche : leur bande (en parts de la zone), leur vitesse, leur graine. */
const NAPPES: Record<Couche, { haut: number; bas: number; vitesse: number; graine: number }> = {
  derriere: { haut: 0.17, bas: 0.72, vitesse: 9, graine: 5 },
  devant: { haut: 0.66, bas: 0.97, vitesse: 16, graine: 23 },
};

const borner = (v: number) => Math.min(1, Math.max(0, v));
const lisse = (a: number, b: number, v: number) => {
  const u = borner((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};

function hasard2(ix: number, iy: number, graine: number): number {
  let n = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(graine + 1, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Un champ de bruit : 16 cases de large, 4 de haut, 32 points par case. Il se raccorde à lui-même sur ses quatre bords. */
const CASE = 32;
const CL = 16 * CASE;
const CH = 4 * CASE;
const CHAMPS = new Map<number, Float32Array>();

/** Le champ d'une graine : un bruit lisse de 0 à 1, en trois octaves. Le fixe se calcule une fois. */
function champ(graine: number): Float32Array {
  let c = CHAMPS.get(graine);
  if (c) return c;
  c = new Float32Array(CL * CH);
  for (let o = 0, poids = 0.5; o < 3; o++, poids /= 2) {
    const taille = CASE >> o;
    const nx = CL / taille;
    const ny = CH / taille;
    for (let y = 0; y < CH; y++) {
      const iy = Math.floor(y / taille);
      const fy = y / taille - iy;
      const v = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < CL; x++) {
        const ix = Math.floor(x / taille);
        const fx = x / taille - ix;
        const u = fx * fx * (3 - 2 * fx);
        const g = graine * 3 + o;
        const haut = hasard2(ix, iy, g) * (1 - u) + hasard2((ix + 1) % nx, iy, g) * u;
        const bas = hasard2(ix, (iy + 1) % ny, g) * (1 - u) + hasard2((ix + 1) % nx, (iy + 1) % ny, g) * u;
        c[y * CL + x] += ((haut * (1 - v) + bas * v) * poids) / 0.875;
      }
    }
  }
  // Quelques graines au plus en mémoire (un quart de mégaoctet chacune) : la plus ancienne s'en va.
  if (CHAMPS.size >= 8) CHAMPS.delete(CHAMPS.keys().next().value as number);
  CHAMPS.set(graine, c);
  return c;
}

/** La valeur du champ en (u, v), comptés en cases. Les tailles du champ sont des puissances de deux : un masque le referme sur lui-même. */
function lire(c: Float32Array, u: number, v: number): number {
  const x = u * CASE;
  const y = v * CASE;
  const fx = x - Math.floor(x);
  const fy = y - Math.floor(y);
  const ix = Math.floor(x) & (CL - 1);
  const iy = Math.floor(y) & (CH - 1);
  const x1 = (ix + 1) & (CL - 1);
  const y0 = iy * CL;
  const y1 = ((iy + 1) & (CH - 1)) * CL;
  const haut = c[y0 + ix] + (c[y0 + x1] - c[y0 + ix]) * fx;
  const bas = c[y1 + ix] + (c[y1 + x1] - c[y1 + ix]) * fx;
  return haut + (bas - haut) * fy;
}

/** Les seize seuils de la trame, à plat : plus vite lus, des milliers de fois par image. */
const TRAME = Float32Array.from({ length: 16 }, (_, i) => bayer(i & 3, i >> 2) - 0.5);

const enNombre = (c: Rgb) => (c[0] << 16) | (c[1] << 8) | c[2];

/** Une table de correspondance : pour chaque teinte rencontrée, la teinte permise la plus proche de « cette teinte, voilée ». */
function table(permises: readonly number[], brume: Rgb, part: number): (c: number) => number {
  const connues = new Map<number, number>();
  return (c) => {
    let r = connues.get(c);
    if (r === undefined) {
      const rouge = (c >> 16) + (brume[0] - (c >> 16)) * part;
      const vert = ((c >> 8) & 255) + (brume[1] - ((c >> 8) & 255)) * part;
      const bleu = (c & 255) + (brume[2] - (c & 255)) * part;
      let mieux = Infinity;
      r = permises[0];
      for (const p of permises) {
        const d = 3 * ((p >> 16) - rouge) ** 2 + 6 * (((p >> 8) & 255) - vert) ** 2 + ((p & 255) - bleu) ** 2;
        if (d < mieux) {
          mieux = d;
          r = p;
        }
      }
      connues.set(c, r);
    }
    return r;
  };
}

export function brume(options: OptionsDeBrume): Brume {
  const z = options.zone ?? { x: 0, y: 0, l: W, h: H };
  const densite = options.densite ?? 1;
  const dose = borner(options.nappes ?? 0.5);
  const souffle = options.vent ?? 1;
  const graine = options.graine ?? 0;
  const teinte = rgb(options.teinte ?? '#9fb1e6');
  const sombre = rgb(options.sombre ?? '#01024a');
  const reserve: Rgb[] = Array.from({ length: options.reserve ?? 8 }, (_, i) => {
    const part = 0.16 + i * 0.09;
    return [0, 1, 2].map((k) => Math.round(sombre[k] + (teinte[k] - sombre[k]) * part)) as unknown as Rgb;
  });
  const permises = [...options.palette, ...reserve].map(enNombre);
  const voiles = PARTS.map((part) => table(permises, teinte, part));
  // Presque tout ce que le voile rencontre est déjà une teinte permise : pour elles, le voile est un tableau, de rang à rang.
  const rangDe = new Map(permises.map((c, i) => [c, i] as const));
  const rangsVoiles = voiles.map((voile) => Int16Array.from(permises, (c) => rangDe.get(voile(c)) ?? 0));
  /** Les dernières teintes lues et leur rang parmi les permises (-1 : une teinte d'ailleurs, d'un personnage). */
  const lues = new Int32Array(4096).fill(-1);
  const rangsLus = new Int16Array(4096);
  const rangDeLaTeinte = (c: number) => {
    const h = Math.imul(c, 0x9e3779b1) >>> 20;
    if (lues[h] !== c) {
      lues[h] = c;
      rangsLus[h] = rangDe.get(c) ?? -1;
    }
    return rangsLus[h];
  };
  const x0 = Math.max(0, z.x);
  const x1 = Math.min(W, z.x + z.l);
  const dessus = new Float32Array(W);
  /** L'épaisseur de la brume sur la ligne en cours. */
  const ligne = new Float32Array(W + 2);
  /** La houle de chaque colonne (un sinus), refaite à chaque banc : en nombres à virgule de 64 bits, comme le calcul d'origine. */
  const houle = new Float64Array(W + 2);
  let t = 0;
  let pasFaits = 0;
  let force = 1;
  let arrete = false;

  /**
   * Le masque de chaque couche : pour chaque pixel, les paliers posés par ses passes (deux bancs au plus, puis les nappes),
   * un chiffre de 0 à 4 par passe, en base cinq. La brume est lente : le masque ne se refait qu'un pas sur deux,
   * et les deux couches alternent. Chaque pas ne recalcule ainsi qu'une moitié de la brume.
   */
  const masques: Record<Couche, Uint8Array> = { derriere: new Uint8Array(W * H), devant: new Uint8Array(W * H) };
  const cles: Record<Couche, number> = { derriere: Number.NaN, devant: Number.NaN };
  const forces: Record<Couche, number> = { derriere: 1, devant: 1 };
  /** Le temps du masque en cours de calcul. */
  let tm = 0;

  const banc = (masque: Uint8Array, rang: number, b: Banc) => {
    const haut = z.y + b.haut * z.h;
    const plein = z.y + b.plein * z.h;
    const bas = z.y + b.bas * z.h;
    const forme = champ(graine * 100 + b.graine);
    const pli = champ(graine * 100 + b.graine + 50);
    dessus.fill(0);
    const glisse = tm * b.vitesse * souffle;
    // La houle de chaque colonne ne dépend pas de la ligne : calculée une fois par banc.
    for (let x = x0; x < x1 + 1; x += 2) houle[x] = Math.sin(tm * 0.5 + x * 0.01) * 0.05;
    for (let y = Math.max(0, z.y, Math.floor(haut) - 2); y < Math.min(H, z.y + z.h, bas); y++) {
      const profil = lisse(haut, plein, y) * (1 - lisse(bas - 14, bas, y));
      const poids = (0.6 + 0.5 * profil) * force;
      // Même au plus fort du bruit, cette ligne reste sous le premier seuil : rien à poser.
      if (profil <= 0.01 || (profil * 0.6 * densite + 0.475) * poids <= SEUILS[0] - BORD) {
        dessus.fill(0);
        continue;
      }
      // La brume est douce : son épaisseur se calcule une colonne sur deux, la colonne d'entre elles prend la moyenne.
      // Le pli se lit à hauteur fixe sur toute la ligne : sa ligne du champ se trouve une fois (le calcul de `lire`, écrit ici).
      const py = (y * 0.03 + tm * 0.12) * CASE;
      const pfy = py - Math.floor(py);
      const piy = Math.floor(py) & (CH - 1);
      const py0 = piy * CL;
      const py1 = ((piy + 1) & (CH - 1)) * CL;
      for (let x = x0; x < x1 + 1; x += 2) {
        const px = (x * 0.022 + b.graine) * CASE;
        const pfx = px - Math.floor(px);
        const pix = Math.floor(px) & (CL - 1);
        const px1 = (pix + 1) & (CL - 1);
        const phaut = pli[py0 + pix] + (pli[py0 + px1] - pli[py0 + pix]) * pfx;
        const pbas = pli[py1 + pix] + (pli[py1 + px1] - pli[py1 + pix]) * pfx;
        const p = phaut + (pbas - phaut) * pfy - 0.5;
        const u = (x + glisse) * 0.03 * b.echelle + p * 1.1;
        const v = y * 0.075 * b.echelle + p * 0.5 + houle[x];
        // Le bruit est poussé fort, puis borné : c'est lui, et non la hauteur, qui donne sa forme au banc.
        const n = borner((lire(forme, u, v) - 0.5) * 2.6 + 0.5) - 0.5;
        ligne[x] = (profil * 0.6 * densite + n * 0.95) * poids;
        if (x > x0) ligne[x - 1] = (ligne[x - 2] + ligne[x]) / 2;
      }
      for (let x = x0; x < x1; x++) {
        const f = ligne[x];
        const audessus = dessus[x];
        dessus[x] = f;
        if (f <= SEUILS[0] - BORD) continue;
        const decalage = TRAME[((y & 3) << 2) | (x & 3)] * BORD;
        const palier = f > SEUILS[2] + decalage ? 2 : f > SEUILS[1] + decalage ? 1 : f > SEUILS[0] + decalage ? 0 : -1;
        if (palier < 0) continue;
        const net = f > SEUILS[2] ? 2 : f > SEUILS[1] ? 1 : 0;
        // La crête : un pixel de lumière là où un palier dense touche une brume plus fine, au-dessus de lui.
        masque[y * W + x] += (net >= 1 && audessus > 0 && audessus < SEUILS[net] ? 4 : palier + 1) * rang;
      }
    }
  };

  const nappes = (masque: Uint8Array, rang: number, couche: Couche) => {
    const n = NAPPES[couche];
    const haut = Math.round(z.y + n.haut * z.h);
    const bas = Math.round(z.y + n.bas * z.h);
    const forme = champ(graine * 100 + n.graine);
    // Moins de nappes : le seuil monte, il n'en reste que les plus épaisses.
    const seuil = 0.56 + (1 - dose) * 0.1;
    const glisse = tm * n.vitesse * souffle;
    for (let x = x0; x < x1 + 1; x += 2) houle[x] = Math.sin(tm * 0.3 + x * 0.02) * 0.15;
    for (let y = Math.max(0, haut); y < Math.min(H, bas); y++) {
      const bord = lisse(haut, haut + 10, y) * (1 - lisse(bas - 10, bas, y)) * 3.4 * force;
      for (let x = x0; x < x1 + 1; x += 2) {
        ligne[x] = (lire(forme, (x + glisse) * 0.018, y * 0.22 + houle[x]) - seuil) * bord;
        if (x > x0) ligne[x - 1] = (ligne[x - 2] + ligne[x]) / 2;
      }
      for (let x = x0; x < x1; x++) {
        const s = ligne[x];
        if (s <= 0.05 + TRAME[((y & 3) << 2) | (x & 3)] * 0.06) continue;
        masque[y * W + x] += (s > 0.42 ? 4 : s > 0.24 ? 3 : s > 0.12 ? 2 : 1) * rang;
      }
    }
  };

  return {
    reserve,
    pas() {
      pasFaits++;
      t = pasFaits * PAS;
      if (arrete) force = Math.max(0, force - PAS / LEVEE);
    },
    aLInstant(instant) {
      t = instant;
      pasFaits = Math.round(instant / PAS);
    },
    voiler(image, couche) {
      if (force <= 0) return;
      // Le masque de cette couche date de son dernier pas pair (derrière) ou impair (devant).
      const decale = couche === 'devant' ? 1 : 0;
      const cle = Math.floor((Math.floor(t / PAS + 1e-6) + decale) / 2);
      const masque = masques[couche];
      if (cle !== cles[couche] || force !== forces[couche]) {
        cles[couche] = cle;
        forces[couche] = force;
        tm = (cle * 2 - decale) * PAS;
        masque.fill(0);
        let rang = 1;
        if (densite > 0)
          for (const b of BANCS[couche]) {
            banc(masque, rang, b);
            rang *= 5;
          }
        if (dose > 0) nappes(masque, 25, couche);
      }
      for (let y = Math.max(0, z.y); y < Math.min(H, z.y + z.h); y++)
        for (let x = x0, k = y * W + x0; x < x1; x++, k++) {
          let code = masque[k];
          if (code === 0) continue;
          const i = k * 4;
          let c = (image[i] << 16) | (image[i + 1] << 8) | image[i + 2];
          let rang = rangDeLaTeinte(c);
          // Un voile par passe, dans l'ordre : le banc du fond, le banc suivant, les nappes.
          for (; code > 0; code = (code / 5) | 0) {
            const palier = (code % 5) - 1;
            if (palier < 0) continue;
            rang = rang < 0 ? (rangDe.get(voiles[palier](c)) ?? 0) : rangsVoiles[palier][rang];
          }
          c = permises[rang];
          image[i] = c >> 16;
          image[i + 1] = (c >> 8) & 255;
          image[i + 2] = c & 255;
        }
    },
    arreter() {
      arrete = true;
    },
    get fini() {
      return arrete && force <= 0;
    },
  };
}
