import { H, PAS, W } from '../config.ts';
import { NOYAU_BRUME } from '../noyaux/brume.wasm.ts';
import { Memoire, ouvrirLeNoyau } from '../noyaux/noyau.ts';
import type { Rgb } from './copper.ts';
import type { Couche } from './effets.ts';
import { bayer, rgb } from './palette.ts';
import { emballer, vue32 } from './tampon.ts';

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
// Les mêmes, chacun à part : lus des dizaines de milliers de fois par image. Sous le mini, aucun palier ne se pose.
const [SEUIL_0, SEUIL_1, SEUIL_2] = SEUILS;
const SEUIL_MINI = SEUIL_0 - BORD;
/** La mémoire du noyau : cinq champs, trois plis, deux masques. */
const MEMOIRE_DU_NOYAU = 2.5 * 1024 * 1024;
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
    // Le hasard aux coins des cases : quelques centaines de tirages, au lieu de quatre par point.
    const coins = Float64Array.from({ length: nx * ny }, (_, i) => hasard2(i % nx, Math.floor(i / nx), graine * 3 + o));
    for (let y = 0; y < CH; y++) {
      const iy = Math.floor(y / taille);
      const fy = y / taille - iy;
      const v = fy * fy * (3 - 2 * fy);
      const dessus = iy * nx;
      const dessous = ((iy + 1) % ny) * nx;
      for (let ix = 0, x = 0; ix < nx; ix++) {
        const suivant = (ix + 1) % nx;
        const [hautG, hautD, basG, basD] = [coins[dessus + ix], coins[dessus + suivant], coins[dessous + ix], coins[dessous + suivant]];
        for (let k = 0; k < taille; k++, x++) {
          const fx = k / taille;
          const u = fx * fx * (3 - 2 * fx);
          const haut = hautG * (1 - u) + hautD * u;
          const bas = basG * (1 - u) + basD * u;
          c[y * CL + x] += ((haut * (1 - v) + bas * v) * poids) / 0.875;
        }
      }
    }
  }
  // Quelques graines au plus en mémoire (un quart de mégaoctet chacune) : la plus ancienne s'en va.
  if (CHAMPS.size >= 8) CHAMPS.delete(CHAMPS.keys().next().value as number);
  CHAMPS.set(graine, c);
  return c;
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
  /** Le rang d'une teinte permise sous chaque voile, toutes ses passes déjà composées : `composes[code * permises + rang]`. */
  const composes = new Int16Array(125 * permises.length);
  for (let rang = 0; rang < permises.length; rang++) composes[rang] = rang;
  for (let code = 1; code < 125; code++) {
    // La dernière passe est le chiffre de tête : on la pose sur le résultat des passes d'avant.
    const poidsDeTete = code >= 25 ? 25 : code >= 5 ? 5 : 1;
    const avant = (code % poidsDeTete) * permises.length;
    const voile = rangsVoiles[Math.floor(code / poidsDeTete) - 1];
    for (let rang = 0; rang < permises.length; rang++) composes[code * permises.length + rang] = voile[composes[avant + rang]];
  }
  /** Le même rang, déjà changé en pixel prêt à écrire : le voile d'un pixel est une seule lecture (`voilerLaLigne`). */
  const motsComposes = (mots: Int32Array) => Int32Array.from(composes, (rang) => mots[rang]);
  /** Les teintes permises, en pixels prêts à écrire. */
  const motsDe = (image: Uint8ClampedArray | Uint8Array) => Int32Array.from(permises, (c) => emballer([c >> 16, (c >> 8) & 255, c & 255], image));
  const motsBornes = motsDe(new Uint8ClampedArray(0));
  const motsSimples = motsDe(new Uint8Array(0));
  // Des nombres entiers de 0 à 255 : les deux sortes d'images les rangent de la même façon.
  const composesEnMots = motsComposes(motsBornes);
  const teintes = permises.length;
  /** Les derniers pixels lus et leur rang parmi les teintes permises (-1 : une teinte d'ailleurs, d'un personnage). */
  const pixelsLus = new Int32Array(4096);
  const rangsDesPixels = new Int16Array(4096).fill(-2);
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
  // Le noyau, s'il s'ouvre (src/noyaux/brume.c) : le bruit et les paliers d'une ligne, au bit près ceux du TypeScript.
  const noyau = ouvrirLeNoyau(NOYAU_BRUME, MEMOIRE_DU_NOYAU);
  const memoire = noyau?.memoire ?? new Memoire();
  /** L'épaisseur de la ligne du dessus. (Le noyau lit et écrit quatre par quatre : un peu de place en plus au bout.) */
  const dessus = memoire.virgules(W + 4);
  /** L'épaisseur de la brume sur la ligne en cours. */
  const ligne = new Float32Array(W + 2);
  /** Les seize seuils de la trame, à portée du noyau. */
  const trame = memoire.virgules(16);
  trame.set(TRAME);
  /** La houle de chaque colonne (un sinus), refaite à chaque banc : en nombres à virgule de 64 bits, comme le calcul d'origine. */
  const houle = memoire.doubles(W + 4);
  let t = 0;
  let pasFaits = 0;
  let force = 1;
  let arrete = false;

  /**
   * Le masque de chaque couche : pour chaque pixel, les paliers posés par ses passes (deux bancs au plus, puis les nappes),
   * un chiffre de 0 à 4 par passe, en base cinq. La brume est lente : le masque ne se refait qu'un pas sur deux,
   * et les deux couches alternent. Chaque pas ne recalcule ainsi qu'une moitié de la brume.
   */
  const masques: Record<Couche, Uint8Array> = { derriere: memoire.octets(W * H + 4), devant: memoire.octets(W * H + 4) };
  const cles: Record<Couche, number> = { derriere: Number.NaN, devant: Number.NaN };
  const forces: Record<Couche, number> = { derriere: 1, devant: 1 };
  /** Le temps du masque en cours de calcul. */
  let tm = 0;

  /** Les colonnes calculées : une sur deux, de x0 à x1. */
  const colonnes = Math.floor((x1 - x0) / 2) + 1;
  /**
   * Le pli d'un banc : son champ lu aux colonnes calculées, pour chaque ligne du champ. Ces colonnes ne bougent pas avec le temps :
   * la lecture en large se fait une fois pour toutes, il ne reste que celle en hauteur.
   */
  const plis = new Map<Banc, Float64Array>();
  /** Le champ d'une graine, recopié dans la mémoire du noyau s'il y en a un. */
  const champs = new Map<number, Float32Array>();
  const champDe = (g: number): Float32Array => {
    let c = champs.get(g);
    if (!c) {
      c = champ(graine * 100 + g);
      if (noyau) {
        const copie = memoire.virgules(c.length);
        copie.set(c);
        c = copie;
      }
      champs.set(g, c);
    }
    return c;
  };
  const pliDe = (b: Banc): Float64Array => {
    let table = plis.get(b);
    if (table) return table;
    const c = champ(graine * 100 + b.graine + 50);
    table = memoire.doubles(CH * colonnes + 2);
    for (let k = 0; k < colonnes; k++) {
      const px = ((x0 + 2 * k) * 0.022 + b.graine) * CASE;
      const fx = px - Math.floor(px);
      const ix = Math.floor(px) & (CL - 1);
      const x2 = (ix + 1) & (CL - 1);
      for (let y = 0; y < CH; y++) table[y * colonnes + k] = c[y * CL + ix] + (c[y * CL + x2] - c[y * CL + ix]) * fx;
    }
    plis.set(b, table);
    return table;
  };

  /** Une ligne d'un banc : l'épaisseur de la brume, puis ses paliers dans le masque. Une fonction par ligne, sans rien créer. */
  const ligneDuBanc = (masque: Uint8Array, rang: number, y: number, forme: Float32Array, pli: Float64Array, echelle: number, glisse: number, hauteur: number, poids: number): void => {
    // La brume est douce : son épaisseur se calcule une colonne sur deux, la colonne d'entre elles prend la moyenne.
    // Le pli se lit à hauteur fixe sur toute la ligne : ses deux lignes de la table se trouvent une fois.
    const py = (y * 0.03 + tm * 0.12) * CASE;
    const pfy = py - Math.floor(py);
    const piy = Math.floor(py) & (CH - 1);
    const p0 = piy * colonnes;
    const p1 = ((piy + 1) & (CH - 1)) * colonnes;
    const ye = y * 0.075 * echelle;
    let avant = 0;
    for (let k = 0, x = x0; k < colonnes; k++, x += 2) {
      const p = pli[p0 + k] + (pli[p1 + k] - pli[p0 + k]) * pfy - 0.5;
      // Le champ de la forme, lu au plus près des quatre points (il se raccorde à lui-même : un masque suffit).
      const fxe = ((x + glisse) * 0.03 * echelle + p * 1.1) * CASE;
      const fye = (ye + p * 0.5 + houle[x]) * CASE;
      const bx = Math.floor(fxe);
      const by = Math.floor(fye);
      const fx = fxe - bx;
      const ix = bx & (CL - 1);
      const ix2 = (ix + 1) & (CL - 1);
      const l0 = (by & (CH - 1)) * CL;
      const l1 = ((by + 1) & (CH - 1)) * CL;
      const haut = forme[l0 + ix] + (forme[l0 + ix2] - forme[l0 + ix]) * fx;
      const bas = forme[l1 + ix] + (forme[l1 + ix2] - forme[l1 + ix]) * fx;
      // Le bruit est poussé fort, puis borné : c'est lui, et non la hauteur, qui donne sa forme au banc.
      let n = (haut + (bas - haut) * (fye - by) - 0.5) * 2.6 + 0.5;
      n = (n < 0 ? 0 : n > 1 ? 1 : n) - 0.5;
      const f = Math.fround((hauteur + n * 0.95) * poids);
      ligne[x] = f;
      if (k > 0) ligne[x - 1] = (avant + f) / 2;
      avant = f;
    }
    const trame = (y & 3) << 2;
    const o = y * W;
    for (let x = x0; x < x1; x++) {
      const f = ligne[x];
      const audessus = dessus[x];
      dessus[x] = f;
      if (f <= SEUIL_MINI) continue;
      const decalage = TRAME[trame | (x & 3)] * BORD;
      const palier = f > SEUIL_2 + decalage ? 2 : f > SEUIL_1 + decalage ? 1 : f > SEUIL_0 + decalage ? 0 : -1;
      if (palier < 0) continue;
      // La crête : un pixel de lumière là où un palier dense touche une brume plus fine, au-dessus de lui.
      const crete = audessus > 0 && (f > SEUIL_2 ? audessus < SEUIL_2 : f > SEUIL_1 && audessus < SEUIL_1);
      masque[o + x] += (crete ? 4 : palier + 1) * rang;
    }
  };

  /** La même ligne, par le noyau : il reçoit l'adresse de chaque tableau, à partir de x0. */
  const bancDuNoyau = (masque: Uint8Array, rang: number, y: number, forme: Float32Array, pli: Float64Array, echelle: number, glisse: number, hauteur: number, poids: number): void => {
    const py = (y * 0.03 + tm * 0.12) * CASE;
    const piy = Math.floor(py) & (CH - 1);
    const p0 = pli.byteOffset + 8 * piy * colonnes;
    const p1 = pli.byteOffset + 8 * ((piy + 1) & (CH - 1)) * colonnes;
    const ou = masque.byteOffset + y * W + x0;
    noyau?.appeler.banc(ou, rang, x0, x1 - x0, colonnes, forme.byteOffset, p0, p1, py - Math.floor(py), houle.byteOffset + 8 * x0, dessus.byteOffset + 4 * x0, trame.byteOffset + 16 * (y & 3), y * 0.075 * echelle, echelle, glisse, hauteur, poids);
  };

  const banc = (masque: Uint8Array, rang: number, b: Banc) => {
    const haut = z.y + b.haut * z.h;
    const plein = z.y + b.plein * z.h;
    const bas = z.y + b.bas * z.h;
    const forme = champDe(b.graine);
    const pli = pliDe(b);
    dessus.fill(0);
    const glisse = tm * b.vitesse * souffle;
    // La houle de chaque colonne ne dépend pas de la ligne : calculée une fois par banc.
    for (let x = x0; x < x1 + 1; x += 2) houle[x] = Math.sin(tm * 0.5 + x * 0.01) * 0.05;
    for (let y = Math.max(0, z.y, Math.floor(haut) - 2); y < Math.min(H, z.y + z.h, bas); y++) {
      const profil = lisse(haut, plein, y) * (1 - lisse(bas - 14, bas, y));
      const poids = (0.6 + 0.5 * profil) * force;
      // Même au plus fort du bruit, cette ligne reste sous le premier seuil : rien à poser.
      if (profil <= 0.01 || (profil * 0.6 * densite + 0.475) * poids <= SEUIL_MINI) {
        dessus.fill(0);
        continue;
      }
      if (noyau) bancDuNoyau(masque, rang, y, forme, pli, b.echelle, glisse, profil * 0.6 * densite, poids);
      else ligneDuBanc(masque, rang, y, forme, pli, b.echelle, glisse, profil * 0.6 * densite, poids);
    }
  };

  /** Une ligne des nappes. */
  const ligneDesNappes = (masque: Uint8Array, rang: number, y: number, forme: Float32Array, glisse: number, seuil: number, bord: number): void => {
    const yn = y * 0.22;
    let avant = 0;
    for (let k = 0, x = x0; k < colonnes; k++, x += 2) {
      const fxe = (x + glisse) * 0.018 * CASE;
      const fye = (yn + houle[x]) * CASE;
      const bx = Math.floor(fxe);
      const by = Math.floor(fye);
      const fx = fxe - bx;
      const ix = bx & (CL - 1);
      const ix2 = (ix + 1) & (CL - 1);
      const l0 = (by & (CH - 1)) * CL;
      const l1 = ((by + 1) & (CH - 1)) * CL;
      const haut = forme[l0 + ix] + (forme[l0 + ix2] - forme[l0 + ix]) * fx;
      const bas = forme[l1 + ix] + (forme[l1 + ix2] - forme[l1 + ix]) * fx;
      const f = Math.fround((haut + (bas - haut) * (fye - by) - seuil) * bord);
      ligne[x] = f;
      if (k > 0) ligne[x - 1] = (avant + f) / 2;
      avant = f;
    }
    const trame = (y & 3) << 2;
    const o = y * W;
    for (let x = x0; x < x1; x++) {
      const s = ligne[x];
      // Sous le plus bas des seuils tramés (0,05 moins trois centièmes), rien à poser.
      if (s <= 0.02 || s <= 0.05 + TRAME[trame | (x & 3)] * 0.06) continue;
      masque[o + x] += (s > 0.42 ? 4 : s > 0.24 ? 3 : s > 0.12 ? 2 : 1) * rang;
    }
  };

  const nappes = (masque: Uint8Array, rang: number, couche: Couche) => {
    const n = NAPPES[couche];
    const haut = Math.round(z.y + n.haut * z.h);
    const bas = Math.round(z.y + n.bas * z.h);
    const forme = champDe(n.graine);
    // Moins de nappes : le seuil monte, il n'en reste que les plus épaisses.
    const seuil = 0.56 + (1 - dose) * 0.1;
    const glisse = tm * n.vitesse * souffle;
    for (let x = x0; x < x1 + 1; x += 2) houle[x] = Math.sin(tm * 0.3 + x * 0.02) * 0.15;
    for (let y = Math.max(0, haut); y < Math.min(H, bas); y++) {
      const bord = lisse(haut, haut + 10, y) * (1 - lisse(bas - 10, bas, y)) * 3.4 * force;
      // Le bruit ne dépasse pas 1 : trop près du bord de la bande, la nappe reste sous son seuil.
      if ((1 - seuil) * bord <= 0.02) continue;
      if (noyau) noyau.appeler.nappes(masque.byteOffset + y * W + x0, rang, x0, x1 - x0, colonnes, forme.byteOffset, houle.byteOffset + 8 * x0, trame.byteOffset + 16 * (y & 3), y * 0.22, glisse, seuil, bord);
      else ligneDesNappes(masque, rang, y, forme, glisse, seuil, bord);
    }
  };

  /** Une ligne du voile, un pixel lu et écrit d'un coup : son rang parmi les teintes permises, puis sa teinte sous ce voile. */
  const voilerLaLigne = (s32: Int32Array, mots: Int32Array, masque: Uint8Array, debut: number, fin: number): void => {
    for (let k = debut; k < fin; k++) {
      const code = masque[k];
      if (code === 0) continue;
      const lu = s32[k];
      const h = Math.imul(lu, 0x9e3779b1) >>> 20;
      let rang = rangsDesPixels[h];
      if (pixelsLus[h] !== lu || rang === -2) rang = chercherLePixel(lu, h);
      s32[k] = rang >= 0 ? composesEnMots[code * teintes + rang] : mots[rangVoile(((lu & 255) << 16) | (lu & 0xff00) | ((lu >> 16) & 255), code)];
    }
  };

  /** Le rang d'un pixel pas encore lu, rangé pour la fois suivante. */
  const chercherLePixel = (lu: number, h: number): number => {
    pixelsLus[h] = lu;
    return (rangsDesPixels[h] = rangDe.get(((lu & 255) << 16) | (lu & 0xff00) | ((lu >> 16) & 255)) ?? -1);
  };

  /** Le rang de la teinte `c` sous le voile `code` : un voile par passe, dans l'ordre, le banc du fond, le banc suivant, les nappes. */
  const rangVoile = (c: number, code: number): number => {
    let rang = rangDeLaTeinte(c);
    if (rang >= 0) return composes[code * permises.length + rang];
    for (let reste = code; reste > 0; reste = (reste / 5) | 0) {
      const palier = (reste % 5) - 1;
      if (palier < 0) continue;
      rang = rang < 0 ? (rangDe.get(voiles[palier](c)) ?? 0) : rangsVoiles[palier][rang];
    }
    return rang;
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
      const y0 = Math.max(0, z.y);
      const y1 = Math.min(H, z.y + z.h);
      const s32 = vue32(image);
      if (s32) {
        const mots = image instanceof Uint8ClampedArray ? motsBornes : motsSimples;
        for (let y = y0; y < y1; y++) voilerLaLigne(s32, mots, masque, y * W + x0, y * W + x1);
        return;
      }
      for (let y = y0; y < y1; y++)
        for (let x = x0, k = y * W + x0; x < x1; x++, k++) {
          const code = masque[k];
          if (code === 0) continue;
          const i = k * 4;
          const c = permises[rangVoile((image[i] << 16) | (image[i + 1] << 8) | image[i + 2], code)];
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
