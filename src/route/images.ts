/**
 * Les images de la route (PLAN_ROUTE.md, étape 7) : les lutins convertis des planches de Gemini
 * (assets/route/couches.json), qui remplacent un à un les dessins faits par code. Ce qui n'a pas encore d'image
 * garde son dessin : le niveau se joue à chaque étape de l'arrivée des planches.
 *
 * Les couleurs : celles des dessins d'abord (`PALETTE`, 71 teintes), puis celles des images (assets/route/palette.json),
 * dessinées de jour comme elles. Les feux arrière des voitures ont leurs propres indices : ils s'allument la nuit
 * sans allumer les panneaux de la même teinte.
 *
 * La taille : chaque image garde la hauteur dans le monde et la forme (ronde ou plate) du dessin qu'elle remplace.
 * La voiture de Peter garde sa largeur (`LARGEUR_DE_LA_VOITURE`) : un pixel de l'image pour un pixel de l'écran.
 *
 * Le relief : la lumière lit la carte de relief de l'image (assets/route/relief/, la planche jumelle de Gemini) ;
 * sans carte, la clarté de l'image (le clair avance), comme dans la ville.
 */

import { type Travail, dUnTrait } from '../core/preparation';
import { indexer } from '../gfx/cycle';
import { type Normales, carteDeRelief, normalesDe, normalesDuRelief } from '../gfx/lumiere';
import { rgb } from '../gfx/palette';
import { type Dessin, type Dessins, PALETTE, VIDE, dessins } from './dessins';
import type { Decor, TypeDeBord } from './trace';

/** Une image reçue : ses pixels (RGBA) et, si Gemini l'a faite, sa carte de relief en gris, de la même taille. */
export interface ImageDeLaRoute {
  readonly largeur: number;
  readonly hauteur: number;
  readonly rgba: ArrayLike<number>;
  readonly relief?: ArrayLike<number>;
}

/** Les images reçues, par nom (celui de assets/route/couches.json). */
export type ImagesDeLaRoute = Readonly<Partial<Record<string, ImageDeLaRoute>>>;

/** La largeur de la voiture de Peter, en mètres. À 4,2 mètres de la caméra, sa pose droite fait 66 pixels : sa taille dans l'image. */
export const LARGEUR_DE_LA_VOITURE = 1.85;

/** Les années des cinq étapes, comme dans le nom des images. */
export const ANNEES = ['2026', '2016', '2006', '1996', '1986'] as const;

/** Les poses de la voiture de Peter : droite, tournée, très tournée (le volant à fond). */
export const POSES = ['tout-droit', 'gauche', 'droite', 'gauche-fort', 'droite-fort'] as const;

/** Les étapes d'autrefois (1996, 1986) : leurs lampadaires et leurs abris ne sont pas ceux d'aujourd'hui. */
export const PREMIERE_ETAPE_D_AUTREFOIS = 3;

/** Les objets du bord : le nom de l'image, l'objet qu'elle remplace, et si c'est sa forme d'autrefois. */
const LE_BORD: readonly (readonly [string, TypeDeBord, boolean])[] = [
  ['sapin', 'sapin', false],
  ['petit-sapin', 'petit-sapin', false],
  ['piquet', 'piquet', false],
  ['panneau-virage', 'panneau-virage', false],
  ['chalet', 'chalet', false],
  ['bouleau', 'bouleau', false],
  ['rocher', 'rocher', false],
  ['poteau', 'poteau', false],
  ['borne', 'borne', false],
  ['maison', 'maison', false],
  ['portique', 'portique', false],
  ['lampadaire-2026', 'lampadaire', false],
  ['abri-2026', 'abri', false],
  ['panneau-2026', 'panneau', false],
  ['lampadaire-1986', 'lampadaire', true],
  ['abri-1986', 'abri', true],
];

/**
 * La hauteur du relief des images, en pixels de l'image pour une hauteur (ou une clarté) de 0 à 1. Les lutins sont
 * petits : le relief se pose sur leur forme (ronde ou plate), il ne la remplace pas.
 */
export const RELIEF_DE_LA_ROUTE = 4;

/**
 * Un feu arrière : un rouge franc (le rouge l'emporte de loin sur le vert et le bleu), pas trop sombre. Les rouges presque
 * noirs bordent les grilles du pare-chocs (la voiture de 1996) : allumés, ils dessinaient des traits orange la nuit.
 */
export function estUnFeu(r: number, g: number, b: number): boolean {
  return r > 70 && r > 1.8 * g && r > 1.8 * b;
}

/**
 * Une vitre de maison : un bleu nuit uni (docs/prompts-gemini.md, partie P : la maison du village a ses vitres de ce bleu,
 * pour que le jeu les allume la nuit).
 */
export function estUneVitre(r: number, g: number, b: number): boolean {
  return b >= 60 && b >= 1.4 * r && b >= 1.15 * g && r + g + b < 300;
}

/** Les images dont les vitres s'allument la nuit. Le chalet n'en est pas : ses fenêtres sont brunes, et ses bleus sont des ombres de neige. */
const AUX_VITRES = new Set(['maison']);

type PaireDeFeux = readonly [readonly [number, number], readonly [number, number]];

/** Coordonnées normalisées [u, v] exactes des feux arrière [gauche, droite] pour chaque époque et pose de Peter. */
const FEUX_DE_PETER: Readonly<Record<(typeof ANNEES)[number], { tout: PaireDeFeux; virage: readonly PaireDeFeux[] }>> = {
  '2026': {
    tout: [
      [0.12, 0.4],
      [0.86, 0.4],
    ],
    virage: [
      [
        [0.165, 0.451],
        [0.825, 0.449],
      ],
      [
        [0.15, 0.46],
        [0.707, 0.473],
      ],
      [
        [0.092, 0.438],
        [0.561, 0.46],
      ],
      [
        [0.105, 0.442],
        [0.566, 0.46],
      ],
      [
        [0.081, 0.433],
        [0.484, 0.471],
      ],
      [
        [0.044, 0.452],
        [0.415, 0.483],
      ],
      [
        [0.045, 0.434],
        [0.353, 0.487],
      ],
    ],
  },
  '2016': {
    tout: [
      [0.15, 0.48],
      [0.85, 0.48],
    ],
    virage: [
      [
        [0.145, 0.46],
        [0.84, 0.46],
      ],
      [
        [0.084, 0.48],
        [0.705, 0.48],
      ],
      [
        [0.047, 0.45],
        [0.547, 0.465],
      ],
      [
        [0.047, 0.45],
        [0.547, 0.465],
      ],
      [
        [0.034, 0.45],
        [0.47, 0.465],
      ],
      [
        [0.021, 0.43],
        [0.415, 0.49],
      ],
      [
        [0.016, 0.42],
        [0.355, 0.5],
      ],
    ],
  },
  '2006': {
    tout: [
      [0.23, 0.43],
      [0.75, 0.43],
    ],
    virage: [
      [
        [0.17, 0.48],
        [0.76, 0.48],
      ],
      [
        [0.124, 0.51],
        [0.62, 0.51],
      ],
      [
        [0.084, 0.47],
        [0.5, 0.49],
      ],
      [
        [0.079, 0.47],
        [0.5, 0.49],
      ],
      [
        [0.058, 0.465],
        [0.426, 0.51],
      ],
      [
        [0.042, 0.46],
        [0.374, 0.51],
      ],
      [
        [0.032, 0.45],
        [0.316, 0.51],
      ],
    ],
  },
  '1996': {
    tout: [
      [0.2, 0.54],
      [0.79, 0.54],
    ],
    virage: [
      [
        [0.176, 0.535],
        [0.77, 0.535],
      ],
      [
        [0.126, 0.55],
        [0.645, 0.55],
      ],
      [
        [0.07, 0.52],
        [0.505, 0.54],
      ],
      [
        [0.053, 0.52],
        [0.495, 0.54],
      ],
      [
        [0.053, 0.52],
        [0.435, 0.55],
      ],
      [
        [0.026, 0.49],
        [0.374, 0.55],
      ],
      [
        [0.032, 0.47],
        [0.31, 0.55],
      ],
    ],
  },
  '1986': {
    tout: [
      [0.23, 0.58],
      [0.77, 0.58],
    ],
    virage: [
      [
        [0.17, 0.535],
        [0.77, 0.535],
      ],
      [
        [0.126, 0.556],
        [0.64, 0.556],
      ],
      [
        [0.092, 0.507],
        [0.513, 0.53],
      ],
      [
        [0.092, 0.507],
        [0.52, 0.53],
      ],
      [
        [0.079, 0.49],
        [0.447, 0.53],
      ],
      [
        [0.066, 0.478],
        [0.38, 0.54],
      ],
      [
        [0.066, 0.457],
        [0.316, 0.54],
      ],
    ],
  },
};

function miroirFeux(feux: PaireDeFeux): PaireDeFeux {
  return [
    [1 - feux[1][0], feux[1][1]],
    [1 - feux[0][0], feux[0][1]],
  ];
}

/** Une part d'un dessin, des colonnes x0 à x1 (exclue), retournée en miroir si `miroir` ; même hauteur dans le monde. */
export function partDuDessin(d: Dessin, x0: number, x1: number, miroir = false): Dessin {
  const l = x1 - x0;
  const px = new Uint8Array(l * d.hauteur);
  const N = d.normales;
  const nx = new Float32Array(l * d.hauteur);
  const ny = new Float32Array(l * d.hauteur);
  const nz = new Float32Array(l * d.hauteur);
  for (let y = 0; y < d.hauteur; y++)
    for (let x = 0; x < l; x++) {
      const s = y * d.largeur + x0 + (miroir ? l - 1 - x : x);
      const o = y * l + x;
      px[o] = d.px[s];
      if (N) {
        nx[o] = miroir ? -N.nx[s] : N.nx[s];
        ny[o] = N.ny[s];
        nz[o] = N.nz[s];
      }
    }
  let feux: PaireDeFeux | undefined;
  if (d.feux) {
    const a: readonly [number, number] = [((d.feux[0][0] * d.largeur - x0) / l), d.feux[0][1]];
    const b: readonly [number, number] = [((d.feux[1][0] * d.largeur - x0) / l), d.feux[1][1]];
    feux = miroir ? miroirFeux([a, b]) : [a, b];
  }
  return { largeur: l, hauteur: d.hauteur, px, metres: d.metres, forme: d.forme, normales: N ? { nx, ny, nz } : undefined, feux };
}

/**
 * La voiture qui tourne un peu, faite de sa pose droite : le haut de l'image (le toit, le capot au loin) glisse de
 * `decalage` pixels du côté où elle tourne, les roues restent en place. L'image s'élargit des deux côtés : centrée,
 * elle garde ses roues au même endroit. Les poses de Gemini tournaient trop pour un virage ordinaire.
 */
export function virerLaPose(d: Dessin, decalage: number): Dessin {
  const marge = Math.abs(decalage);
  const largeur = d.largeur + 2 * marge;
  const px = new Uint8Array(largeur * d.hauteur).fill(VIDE);
  for (let y = 0; y < d.hauteur; y++) {
    const dx = marge + Math.round((decalage * (d.hauteur - 1 - y)) / Math.max(1, d.hauteur - 1));
    px.set(d.px.subarray(y * d.largeur, (y + 1) * d.largeur), y * largeur + dx);
  }
  const feux: PaireDeFeux | undefined = d.feux
    ? (d.feux.map(([u, v]) => {
        const y = Math.round(v * (d.hauteur - 1));
        const dx = marge + Math.round((decalage * (d.hauteur - 1 - y)) / Math.max(1, d.hauteur - 1));
        return [(u * d.largeur + dx) / largeur, v] as const;
      }) as unknown as PaireDeFeux)
    : undefined;
  return { largeur, hauteur: d.hauteur, px, metres: d.metres, forme: d.forme, feux };
}

/** Le dessin retourné en miroir. */
export function enMiroir(d: Dessin): Dessin {
  return partDuDessin(d, 0, d.largeur, true);
}

/** Les colonnes d'un dessin qui ont au moins un pixel. */
function colonnesPleines(d: Dessin): number[] {
  const n = new Array<number>(d.largeur).fill(0);
  for (let y = 0; y < d.hauteur; y++) for (let x = 0; x < d.largeur; x++) if (d.px[y * d.largeur + x] !== VIDE) n[x]++;
  return n;
}

/**
 * Le train de Gemini, d'un seul tenant : la locomotive à gauche (son nez vers la gauche), le wagon à droite, attachés par
 * l'attelage. On les sépare à l'attelage : la colonne la plus vide entre le tiers et les quatre cinquièmes.
 */
export function couperLeTrain(d: Dessin): { locomotive: Dessin; wagon: Dessin } {
  const n = colonnesPleines(d);
  let coupe = Math.round(d.largeur / 2);
  for (let x = Math.round(d.largeur / 3); x < Math.round((d.largeur * 4) / 5); x++) if (n[x] < n[coupe]) coupe = x;
  return { locomotive: partDuDessin(d, 0, coupe), wagon: partDuDessin(d, coupe, d.largeur) };
}

/**
 * La barrière de Gemini est baissée : son boîtier à gauche, sa lisse vers la droite. Levée, la lisse se dresse au-dessus
 * du boîtier : on la fait tourner d'un quart de tour autour de son pied.
 */
export function leverLaBarriere(d: Dessin): Dessin {
  const n = colonnesPleines(d);
  // La lisse commence où les colonnes deviennent minces (moins du tiers de la plus pleine).
  const max = Math.max(...n);
  let pied = d.largeur - 1;
  for (let x = 0; x < d.largeur; x++)
    if (n[x] > 0 && n[x] < max / 3 && n.slice(x).every((v) => v < max / 3)) {
      pied = x;
      break;
    }
  // Le haut et le bas de la lisse, à son pied.
  let haut = d.hauteur;
  let bas = -1;
  for (let y = 0; y < d.hauteur; y++)
    if (d.px[y * d.largeur + pied] !== VIDE) {
      haut = Math.min(haut, y);
      bas = Math.max(bas, y);
    }
  const longueur = d.largeur - pied;
  const largeur = Math.max(pied, pied - (bas - haut + 1) + 1, 1);
  const hauteur = d.hauteur + longueur;
  const px = new Uint8Array(largeur * hauteur).fill(VIDE);
  // Le boîtier, en bas.
  for (let y = 0; y < d.hauteur; y++) for (let x = 0; x < pied && x < largeur; x++) px[(y + longueur) * largeur + x] = d.px[y * d.largeur + x];
  // La lisse, dressée : le point (pied + k, haut + j) monte à (pied - 1 - j, haut + longueur - k).
  for (let k = 0; k < longueur; k++)
    for (let j = 0; j <= bas - haut; j++) {
      const c = d.px[(haut + j) * d.largeur + pied + k];
      const x = pied - 1 - j;
      const y = haut + longueur - 1 - k;
      if (c !== VIDE && x >= 0 && x < largeur) px[y * largeur + x] = c;
    }
  return { largeur, hauteur, px, metres: (d.metres * hauteur) / d.hauteur, forme: 'plat' };
}

/** Le trou d'une entrée de tunnel : les colonnes du bas presque noires, et jusqu'où ce noir monte. Ses pixels deviennent vides. */
export function creuserLeTunnel(d: Dessin, noir: (indice: number) => boolean): { x0: number; x1: number; haut: number; dedans: Uint8Array } {
  const bas = (d.hauteur - 1) * d.largeur;
  const milieu = Math.round(d.largeur / 2);
  let x0 = milieu;
  let x1 = milieu;
  while (x0 > 0 && noir(d.px[bas + x0 - 1])) x0--;
  while (x1 < d.largeur && noir(d.px[bas + x1])) x1++;
  let haut = d.hauteur;
  const dedans = new Uint8Array(d.largeur * d.hauteur);
  for (let x = x0; x < x1; x++) {
    let y = d.hauteur - 1;
    while (y >= 0 && noir(d.px[y * d.largeur + x])) {
      d.px[y * d.largeur + x] = VIDE;
      dedans[y * d.largeur + x] = 1;
      y--;
    }
    haut = Math.min(haut, y + 1);
  }
  return { x0, x1, haut, dedans };
}

/** Le lointain de chaque décor : la montagne pour la forêt et les crêtes, un panorama pour chacun des autres. */
const LOINTAINS: Readonly<Record<Decor, string>> = {
  foret: 'lointain-montagne',
  cretes: 'lointain-montagne',
  collines: 'lointain-collines',
  plateau: 'lointain-plateau',
  vallee: 'lointain-vallee',
};

/** La hauteur de la locomotive et du wagon, en mètres (le haut de la cheminée compris). */
export const HAUTEUR_DU_TRAIN = 4.4;

/** Les dessins de la route avec les images reçues à la place des leurs, et la palette qui va avec. */
export function dessinsAvecImages(images: ImagesDeLaRoute, paletteDesImages: readonly string[]): { dessins: Dessins; palette: string[] } {
  return dUnTrait(dessinsParMorceaux(images, paletteDesImages));
}

/** Les mêmes dessins, faits par morceaux : la route se prépare pendant la notice (src/core/preparation.ts). */
export function* dessinsParMorceaux(images: ImagesDeLaRoute, paletteDesImages: readonly string[]): Travail<{ dessins: Dessins; palette: string[] }> {
  // Le plus long d'abord, une image à la fois : ses registres et son relief. Peter n'a pas de relief (voir plus bas).
  const lues: Record<string, { registres: Uint8Array; normales?: Normales }> = {};
  for (const [nom, im] of Object.entries(images)) {
    if (!im) continue;
    const image = indexer(im.rgba, im.largeur, im.hauteur, paletteDesImages, false);
    let normales: Normales | undefined;
    if (!nom.startsWith('peter-'))
      normales = im.relief ? normalesDuRelief(carteDeRelief(im.relief, im.largeur, im.hauteur), RELIEF_DE_LA_ROUTE) : normalesDe(image, RELIEF_DE_LA_ROUTE);
    lues[nom] = { registres: image.registres, normales };
    yield;
  }
  const d = dessins();
  const palette: string[] = [...PALETTE, ...paletteDesImages];
  const debut = PALETTE.length;
  // Les feux arrière des voitures et les vitres des maisons : une copie de chacune de leurs teintes, rangée à part.
  const aPart = () => {
    const copies = new Map<number, number>();
    const copie = (i: number) => {
      let f = copies.get(i);
      if (f === undefined) {
        f = palette.length;
        palette.push(paletteDesImages[i]);
        copies.set(i, f);
      }
      return f;
    };
    return { copies, copie };
  };
  const feux = aPart();
  const vitres = aPart();
  const teintes = paletteDesImages.map(rgb);
  const rouges = teintes.map(([r, g, b]) => estUnFeu(r, g, b));
  const bleus = teintes.map(([r, g, b]) => estUneVitre(r, g, b));

  /** L'image `nom` en dessin, haute de `metres` dans le monde ; `voiture` : ses rouges deviennent des feux. */
  const enDessin = (nom: string, metres: number, forme: Dessin['forme'], voiture: boolean): Dessin | null => {
    const im = images[nom];
    if (!im) return null;
    const { registres, normales } = lues[nom];
    const px = new Uint8Array(im.largeur * im.hauteur);
    const avecVitres = AUX_VITRES.has(nom);
    let peindreFeux = voiture;
    if (voiture) {
      let opaques = 0;
      let nbFeux = 0;
      for (let i = 0; i < px.length; i++) {
        const r = registres[i];
        if (r === VIDE) continue;
        opaques++;
        if (rouges[r]) nbFeux++;
      }
      // Si plus de 15 % de la carrosserie est rouge ou orange (voitures 2016 et 1986), c'est la peinture : ne pas la brûler en feu.
      if (opaques > 0 && nbFeux / opaques > 0.15) peindreFeux = false;
    }
    for (let i = 0; i < px.length; i++) {
      const r = registres[i];
      px[i] = r === VIDE ? VIDE : peindreFeux && rouges[r] ? feux.copie(r) : avecVitres && bleus[r] ? vitres.copie(r) : debut + r;
    }
    return { largeur: im.largeur, hauteur: im.hauteur, px, metres, forme, normales };
  };
  /** L'image `nom` à la place du dessin `ancien`, à sa hauteur et de sa forme ; ou le dessin, s'il n'y a pas d'image. */
  const aLaPlace = (nom: string, ancien: Dessin, voiture = false) => enDessin(nom, ancien.metres, ancien.forme, voiture) ?? ancien;

  // La voiture de Peter, à chaque époque : la pose droite donne l'échelle, les autres poses la suivent.
  ANNEES.forEach((an, e) => {
    const droite = images[`peter-${an}-tout-droit`];
    if (!droite) return;
    const parPixel = LARGEUR_DE_LA_VOITURE / droite.largeur;
    const pose = (p: (typeof POSES)[number]) => {
      const im = images[`peter-${an}-${p}`];
      // Sans relief pour l'instant (demandé par Mathieu le 6 décembre 2026) : la voiture prend la lumière comme un volume rond.
      const dessin = im ? enDessin(`peter-${an}-${p}`, parPixel * im.hauteur, 'rond', true) : null;
      if (dessin) dessin.normales = undefined;
      return dessin;
    };
    const tout = pose('tout-droit') as Dessin;
    const refs = FEUX_DE_PETER[an];
    if (tout) tout.feux = refs.tout;
    const g = pose('gauche');
    if (g) g.feux = miroirFeux(refs.virage[2]);
    const dr = pose('droite');
    if (dr) dr.feux = refs.virage[2];
    const gf = pose('gauche-fort');
    if (gf) gf.feux = miroirFeux(refs.virage[4]);
    const df = pose('droite-fort');
    if (df) df.feux = refs.virage[4];
    d.voitures[e] = {
      'tout-droit': tout,
      gauche: g ?? tout,
      droite: dr ?? tout,
      'gauche-fort': gf ?? undefined,
      'droite-fort': df ?? undefined,
    };
    // Les étapes du virage (une planche de cinq poses, le nez qui part à droite) : la première donne leur échelle.
    const premiere = images[`peter-${an}-virage-0`];
    if (premiere) {
      const parPixelV = LARGEUR_DE_LA_VOITURE / premiere.largeur;
      const droites: Dessin[] = [];
      for (let k = 0; images[`peter-${an}-virage-${k}`]; k++) {
        const nom = `peter-${an}-virage-${k}`;
        const dessin = enDessin(nom, parPixelV * (images[nom]?.hauteur ?? 0), 'rond', true) as Dessin;
        dessin.normales = undefined;
        dessin.feux = refs.virage[k] ?? refs.virage[refs.virage.length - 1];
        droites.push(dessin);
      }
      d.voitures[e].virage = { droite: droites, gauche: droites.map(enMiroir) };
    }
  });

  // Les autres voitures : une par époque, de dos et de face (l'image remplace les cinq couleurs du dessin).
  ANNEES.forEach((an, e) => {
    for (const sens of ['dos', 'face'] as const) {
      const im = enDessin(`${sens}-${an}`, d.autres[e][sens][0].metres, 'rond', true);
      if (im) d.autres[e][sens] = [im];
    }
  });
  d.noire = aLaPlace('noire', d.noire, true);
  d.chasseNeige = aLaPlace('chasse-neige', d.chasseNeige, true);

  // Le bord de la route et ses dangers.
  for (const [nom, type, autrefois] of LE_BORD) {
    const im = enDessin(nom, d.bord[type].metres, d.bord[type].forme, false);
    if (!im) continue;
    if (autrefois) d.bordAutrefois[type] = im;
    else d.bord[type] = im;
  }
  // Le panneau de virage de Gemini n'a pas de flèche : le même des deux côtés.
  if (images['panneau-virage']) d.panneauGauche = d.bord['panneau-virage'];
  d.tronc = aLaPlace('tronc', d.tronc);

  // Le passage à niveau : la barrière de Gemini est celle d'en face (son boîtier à gauche) ; la nôtre est son miroir.
  const barriere = enDessin('barriere', d.barrieres.droite.baissee.metres, 'plat', false);
  if (barriere) {
    // Baissée, elle couvre la même longueur de route que le dessin qu'elle remplace.
    const ancien = d.barrieres.droite.baissee;
    barriere.metres = (ancien.metres * ancien.largeur * barriere.hauteur) / (ancien.hauteur * barriere.largeur);
    const levee = leverLaBarriere(barriere);
    d.barrieres = { gauche: { baissee: barriere, levee }, droite: { baissee: enMiroir(barriere), levee: enMiroir(levee) } };
  }
  d.croix = enDessin('croix-du-passage', 3.2, 'plat', false);
  const train = enDessin('train', HAUTEUR_DU_TRAIN, 'plat', false);
  if (train) {
    const { locomotive, wagon } = couperLeTrain(train);
    d.locomotive = { gauche: locomotive, droite: enMiroir(locomotive) };
    d.wagon = wagon;
  }
  // L'entrée du tunnel : la hauteur de l'image se règle au rendu, sur le trou (src/route/rendu.ts).
  const tunnel = enDessin('tunnel', 1, 'plat', false);
  if (tunnel) {
    const noir = (i: number) => {
      if (i === VIDE) return false;
      const [r, g, b] = rgb(palette[i]);
      return r + g + b < 90;
    };
    d.entreeDuTunnel = { image: tunnel, trou: creuserLeTunnel(tunnel, noir) };
  }
  for (const [decor, nom] of Object.entries(LOINTAINS) as [Decor, string][]) {
    const im = enDessin(nom, 1, 'plat', false);
    if (im) d.lointains[decor] = im;
  }
  d.congere = aLaPlace('congere', d.congere);

  if (palette.length > VIDE) throw new Error(`La palette de la route a ${palette.length} couleurs : ${VIDE} au plus (la dernière est le vide).`);
  d.feux = [...feux.copies.values()];
  d.vitres = [...vitres.copies.values()];
  return { dessins: d, palette };
}
