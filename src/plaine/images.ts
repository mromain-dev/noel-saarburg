/**
 * La plaine : le dinosaure en images (docs/plaine.md, « Les images »), à la place du dessin fait par code.
 * Les neuf poses viennent de la planche de Gemini (assets/plaine/, `npm run couches -- assets/plaine/couches.json`).
 * Sans Phaser : l'écran lit les images et les donne ici en mots de couleur.
 *
 * - Chaque pose est teintée deux fois, une fois pour toutes : la nuit (bleue, sombre) et l'aube (rose, claire).
 *   Pendant le jeu, `teinter(pose, heure)` mêle les deux, et seulement quand l'heure change.
 * - La bulle de verre est retrouvée dans l'image (la plus grande tache de bleu vif) : le jeu la repeint, du bleu au rouge
 *   selon le sommeil de l'enfant, et y pose l'enfant endormi.
 */
import { type PosesDesOmbres, type Toile, entreDose, mot } from './dessins';

/** Une image en couleurs : des mots de 32 bits RGBA (petit-boutiste) ; opacité à 0 : rien. */
export interface ImageEnCouleurs {
  l: number;
  h: number;
  px: Uint32Array;
}

/** Ce qu'est un pixel pour la bulle : rien, le verre, son bord, son reflet. */
export const BULLE = { rien: 0, verre: 1, bord: 2, reflet: 3 } as const;

export interface PoseEnImage {
  l: number;
  h: number;
  /** Les teintes de nuit et d'aube de chaque pixel (0 : rien), et celles de l'heure en cours. */
  nuit: Int32Array;
  aube: Int32Array;
  actuelles: Int32Array;
  heure: number;
  /** La bulle : pour chaque pixel, une valeur de `BULLE`. */
  bulle: Uint8Array;
  /** Le milieu du bas de la bulle, dans l'image : l'enfant y est couché. */
  bulleX: number;
  bulleY: number;
}

export interface PosesEnImages {
  marche: PoseEnImage[];
  leve: PoseEnImage[];
  baille: PoseEnImage[];
  assis: PoseEnImage;
  couche: PoseEnImage;
}

/** Les noms des images, tels que la conversion les écrit (assets/plaine/dinosaure-<nom>.png). */
export const NOMS_DU_DINO = ['marche-1', 'marche-2', 'marche-3', 'marche-4', 'marche-5', 'marche-6', 'baille', 'assis', 'couche'] as const;
export type NomDuDino = (typeof NOMS_DU_DINO)[number];

/** La nuit : tout s'assombrit et tire vers le bleu. L'aube : tout s'éclaire et rosit un peu. */
const NUIT = { r: 0.66, g: 0.8, b: 1, voile: mot('#2a3a80'), dose: 110 };
const AUBE = { r: 1.06, g: 0.97, b: 0.9, voile: mot('#ffc8c0'), dose: 130 };

function teinte(c: number, t: typeof NUIT): number {
  const r = Math.min(255, Math.round((c & 255) * t.r));
  const g = Math.min(255, Math.round(((c >>> 8) & 255) * t.g));
  const b = Math.min(255, Math.round(((c >>> 16) & 255) * t.b));
  return entreDose((255 << 24) | (b << 16) | (g << 8) | r, t.voile, t.dose);
}

/** Le bleu vif du verre, que rien d'autre ne porte dans l'image. */
function estDuVerre(c: number): boolean {
  if (c >>> 24 < 128) return false;
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  return b >= 170 && b - r >= 90 && b - g >= 40;
}

/** Prépare une pose : ses deux teintes, et sa bulle. */
export function poseEnImage(img: ImageEnCouleurs): PoseEnImage {
  const { l, h, px } = img;
  const n = l * h;
  const nuit = new Int32Array(n);
  const aube = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (px[i] >>> 24 < 128) continue;
    nuit[i] = teinte(px[i], NUIT);
    aube[i] = teinte(px[i], AUBE);
  }
  // La plus grande tache de bleu vif : la bulle.
  const tache = new Int32Array(n);
  const pile = new Int32Array(n);
  let meilleure = 0;
  let taille = 0;
  let numero = 0;
  for (let i = 0; i < n; i++) {
    if (tache[i] !== 0 || !estDuVerre(px[i])) continue;
    numero++;
    let haut = 0;
    let compte = 0;
    pile[haut++] = i;
    tache[i] = numero;
    while (haut > 0) {
      const j = pile[--haut];
      compte++;
      const x = j % l;
      const voisins = [x > 0 ? j - 1 : -1, x < l - 1 ? j + 1 : -1, j - l, j + l];
      for (const v of voisins) {
        if (v < 0 || v >= n || tache[v] !== 0 || !estDuVerre(px[v])) continue;
        tache[v] = numero;
        pile[haut++] = v;
      }
    }
    if (compte > taille) {
      taille = compte;
      meilleure = numero;
    }
  }
  // Sur chaque ligne, du premier au dernier pixel de verre : le reflet clair, au milieu, en fait partie.
  const bulle = new Uint8Array(n);
  let x0 = l;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    let a = -1;
    let b = -1;
    for (let x = 0; x < l; x++)
      if (tache[y * l + x] === meilleure && meilleure !== 0) {
        if (a < 0) a = x;
        b = x;
      }
    if (a < 0) continue;
    for (let x = a; x <= b; x++) bulle[y * l + x] = estDuVerre(px[y * l + x]) ? BULLE.verre : BULLE.reflet;
    x0 = Math.min(x0, a);
    x1 = Math.max(x1, b);
    y1 = y;
  }
  // Le bord : le verre qui touche autre chose que la bulle, en haut ou sur les côtés.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const i = y * l + x;
      if (bulle[i] === BULLE.rien) continue;
      const dehors = x === 0 || x === l - 1 || y === 0 || bulle[i - 1] === BULLE.rien || bulle[i + 1] === BULLE.rien || bulle[i - l] === BULLE.rien;
      if (dehors) bulle[i] = BULLE.bord;
    }
  return { l, h, nuit, aube, actuelles: new Int32Array(n), heure: -1, bulle, bulleX: x1 < 0 ? l >> 1 : (x0 + x1) >> 1, bulleY: y1 < 0 ? h >> 1 : y1 };
}

/** Les teintes de la pose à cette heure (0 : la nuit, `DOSE` : l'aube). Refaites seulement quand l'heure change. */
export function teinter(pose: PoseEnImage, heure: number): Int32Array {
  if (pose.heure === heure) return pose.actuelles;
  pose.heure = heure;
  const { nuit, aube, actuelles } = pose;
  for (let i = 0; i < nuit.length; i++) actuelles[i] = nuit[i] === 0 ? 0 : entreDose(nuit[i], aube[i], heure);
  return actuelles;
}

/**
 * Les poses du jeu, à partir des neuf images. La planche n'a ni le lever ni la bouche à demi ouverte :
 * il se lève en passant par couché, assis, debout ; il bâille d'un coup.
 * Rend `null` s'il manque une image : l'écran garde alors le dessin fait par code.
 */
export function posesEnImages(images: Partial<Record<NomDuDino, ImageEnCouleurs>>): PosesEnImages | null {
  const p = {} as Record<NomDuDino, PoseEnImage>;
  for (const nom of NOMS_DU_DINO) {
    const img = images[nom];
    if (!img) return null;
    p[nom] = poseEnImage(img);
  }
  const debout = p['marche-1'];
  return {
    marche: [p['marche-1'], p['marche-2'], p['marche-3'], p['marche-4'], p['marche-5'], p['marche-6']],
    leve: [p.couche, p.assis, p.assis, debout],
    baille: [debout, p.baille, p.baille],
    assis: p.assis,
    couche: p.couche,
  };
}

// ---------- Le décor et Peter en images ----------

/** Ce qui brille seul dans une image (une flamme, une fenêtre, une étoile, un fruit doré) : la nuit ne l'éteint pas. */
function brille(c: number): boolean {
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  return r >= 215 && g >= 150 && b <= 130;
}

/** Une image et ses deux teintes, sans bulle. `lumieres` : ce qui brille garde sa couleur, la nuit comme à l'aube. */
export function imageTeintee(img: ImageEnCouleurs, lumieres = false): PoseEnImage {
  const { l, h, px } = img;
  const n = l * h;
  const nuit = new Int32Array(n);
  const aube = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (px[i] >>> 24 < 128) continue;
    const c = px[i] | (255 << 24);
    if (lumieres && brille(c)) nuit[i] = aube[i] = c;
    else {
      nuit[i] = teinte(c, NUIT);
      aube[i] = teinte(c, AUBE);
    }
  }
  return { l, h, nuit, aube, actuelles: new Int32Array(n), heure: -1, bulle: new Uint8Array(0), bulleX: l >> 1, bulleY: h - 1 };
}

/** Le milieu de ce qui brille dans une image (la flamme d'une lanterne) ; le milieu de l'image s'il n'y a rien. */
export function milieuDeLaLumiere(img: ImageEnCouleurs): { x: number; y: number } {
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.l; x++) {
      const c = img.px[y * img.l + x];
      if (c >>> 24 >= 128 && brille(c)) {
        sx += x;
        sy += y;
        n++;
      }
    }
  return n === 0 ? { x: img.l >> 1, y: img.h >> 1 } : { x: Math.round(sx / n), y: Math.round(sy / n) };
}

/**
 * Une bande de nuages en trois teintes (1 le dessous, 2 le corps, 3 le dessus), tirées de la clarté de l'image :
 * le jeu les peint avec les teintes de nuit et d'aube des nuages, comme ceux dessinés par code.
 */
export function nuagesEnTeintes(img: ImageEnCouleurs): { l: number; h: number; px: Uint8Array } {
  const n = img.l * img.h;
  const clarte = new Uint16Array(n);
  const compte = new Uint32Array(766);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const c = img.px[i];
    if (c >>> 24 < 128) continue;
    clarte[i] = 1 + (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    compte[clarte[i] - 1]++;
    total++;
  }
  // Les deux seuils : le tiers le plus sombre fait le dessous, le cinquième le plus clair fait le dessus.
  let bas = 0;
  let haut = 0;
  let vus = 0;
  for (let v = 0; v < 766; v++) {
    vus += compte[v];
    if (bas === 0 && vus >= total * 0.34) bas = v + 1;
    if (haut === 0 && vus >= total * 0.8) haut = v + 1;
  }
  const px = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (clarte[i] !== 0) px[i] = clarte[i] - 1 < bas ? 1 : clarte[i] - 1 < haut ? 2 : 3;
  return { l: img.l, h: img.h, px };
}

export const NOMS_DU_DECOR = [
  'herbe-1',
  'herbe-2',
  'herbe-3',
  'herbe-4',
  'herbe-5',
  'herbe-6',
  'montagnes',
  'collines',
  'sapins',
  'nuages-1',
  'nuages-2',
  'nuages-3',
  'ruines',
  'foret',
  'chalet',
  'puits',
  'arbre',
  'herbes-hautes',
  'crayons',
] as const;
export type NomDuDecor = (typeof NOMS_DU_DECOR)[number];

/** Le décor en images (docs/prompts-gemini.md, partie U), prêt pour le jeu. */
export interface DecorEnImages {
  /** Les six lanières d'herbe, du lointain jusqu'à nous. */
  herbe: PoseEnImage[];
  montagnes: PoseEnImage;
  collines: PoseEnImage;
  sapins: PoseEnImage;
  /** Les trois bandes de nuages, de la plus haute à la plus basse, en teintes. */
  nuages: { l: number; h: number; px: Uint8Array }[];
  ruines: PoseEnImage;
  foret: PoseEnImage;
  chalet: PoseEnImage;
  puits: PoseEnImage;
  /** La flamme de la lanterne du puits, dans son image. */
  lanterne: { x: number; y: number };
  arbre: PoseEnImage;
  herbes: PoseEnImage;
  crayons: PoseEnImage;
}

/** Le décor, à partir de ses images. Rend `null` s'il en manque une : l'écran garde alors les dessins faits par code. */
export function decorEnImages(images: Partial<Record<NomDuDecor, ImageEnCouleurs>>): DecorEnImages | null {
  for (const nom of NOMS_DU_DECOR) if (!images[nom]) return null;
  const i = images as Record<NomDuDecor, ImageEnCouleurs>;
  return {
    herbe: [i['herbe-1'], i['herbe-2'], i['herbe-3'], i['herbe-4'], i['herbe-5'], i['herbe-6']].map((img) => imageTeintee(img)),
    montagnes: imageTeintee(i.montagnes),
    collines: imageTeintee(i.collines),
    sapins: imageTeintee(i.sapins),
    nuages: [i['nuages-1'], i['nuages-2'], i['nuages-3']].map(nuagesEnTeintes),
    ruines: imageTeintee(i.ruines),
    foret: imageTeintee(i.foret, true),
    chalet: imageTeintee(i.chalet, true),
    puits: imageTeintee(i.puits, true),
    lanterne: milieuDeLaLumiere(i.puits),
    arbre: imageTeintee(i.arbre, true),
    herbes: imageTeintee(i['herbes-hautes']),
    crayons: imageTeintee(i.crayons),
  };
}

export const NOMS_DE_PETER = ['debout', 'marche-1', 'marche-2', 'marche-3', 'marche-4', 'baisse', 'lance-1', 'lance-2', 'lance-3'] as const;
export type NomDePeter = (typeof NOMS_DE_PETER)[number];

/** Une pose de Peter : son image, la colonne de son corps (elle se pose sur sa place), sa lanterne. */
export interface PoseDePeterEnImage {
  image: PoseEnImage;
  x: number;
  lanterne: { x: number; y: number };
}

export interface PeterEnImages {
  debout: PoseDePeterEnImage;
  marche: PoseDePeterEnImage[];
  baisse: PoseDePeterEnImage;
  lance: PoseDePeterEnImage[];
}

/** Le milieu du corps : la colonne moyenne des deux tiers du haut de l'image (les bras et les jambes écartés ne le décalent pas trop). */
function milieuDuCorps(img: ImageEnCouleurs): number {
  let sx = 0;
  let n = 0;
  const bas = Math.ceil(img.h * 0.66);
  for (let y = 0; y < bas; y++)
    for (let x = 0; x < img.l; x++)
      if (img.px[y * img.l + x] >>> 24 >= 128) {
        sx += x;
        n++;
      }
  return n === 0 ? img.l >> 1 : Math.round(sx / n);
}

/** Peter à la lanterne, à partir de ses neuf images. Rend `null` s'il en manque une. */
export function peterEnImages(images: Partial<Record<NomDePeter, ImageEnCouleurs>>): PeterEnImages | null {
  const p = {} as Record<NomDePeter, PoseDePeterEnImage>;
  for (const nom of NOMS_DE_PETER) {
    const img = images[nom];
    if (!img) return null;
    p[nom] = { image: imageTeintee(img, true), x: milieuDuCorps(img), lanterne: milieuDeLaLumiere(img) };
  }
  return { debout: p.debout, marche: [p['marche-1'], p['marche-2'], p['marche-3'], p['marche-4']], baisse: p.baisse, lance: [p['lance-1'], p['lance-2'], p['lance-3']] };
}

// ---------- Les ombres et le bonhomme de neige en images ----------

export const NOMS_DES_OMBRES = [
  'marcheur-1',
  'marcheur-2',
  'marcheur-3',
  'marcheur-4',
  'corbeau-vol-1',
  'corbeau-vol-2',
  'corbeau-pique',
  'corbeau-rase',
  'grand-1',
  'grand-2',
  'grand-3',
  'grand-4',
] as const;
export type NomDOmbre = (typeof NOMS_DES_OMBRES)[number];

/**
 * Une ombre en trois teintes, comme celles dessinées par code (1 le corps, 2 le bord, 3 les yeux pâles), et 4 les plis du manteau et le chapeau, à peine visibles :
 * le jeu la peint aux teintes des ombres, la retourne, et la défait en neige.
 */
export function ombreEnTeintes(img: ImageEnCouleurs): Toile {
  const px = new Uint8Array(img.l * img.h);
  for (let i = 0; i < px.length; i++) {
    const c = img.px[i];
    if (c >>> 24 < 128) continue;
    const clarte = (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    px[i] = clarte > 380 ? 3 : clarte < 95 ? 1 : 4;
  }
  // Le bord : tout pixel du corps qui touche le vide. C'est lui qui détache l'ombre de la nuit.
  const { l, h } = img;
  const bord = new Uint8Array(px.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const i = y * l + x;
      if (px[i] !== 1 && px[i] !== 4) continue;
      if (x === 0 || x === l - 1 || y === 0 || y === h - 1 || px[i - 1] === 0 || px[i + 1] === 0 || px[i - l] === 0 || px[i + l] === 0) bord[i] = 1;
    }
  for (let i = 0; i < px.length; i++) if (bord[i]) px[i] = 2;
  return { l, h, px };
}

/** Les ombres, à partir de leurs douze images (tournées vers la gauche). Rend `null` s'il en manque une. */
export function ombresEnImages(images: Partial<Record<NomDOmbre, ImageEnCouleurs>>): PosesDesOmbres | null {
  const t = {} as Record<NomDOmbre, Toile>;
  for (const nom of NOMS_DES_OMBRES) {
    const img = images[nom];
    if (!img) return null;
    t[nom] = ombreEnTeintes(img);
  }
  return {
    marcheur: [t['marcheur-1'], t['marcheur-2'], t['marcheur-3'], t['marcheur-4']],
    corbeau: { vol: [t['corbeau-vol-1'], t['corbeau-vol-2']], pique: t['corbeau-pique'], rase: t['corbeau-rase'] },
    grand: [t['grand-1'], t['grand-2'], t['grand-3'], t['grand-4']],
  };
}

/** Le bonhomme de neige du départ, debout, et le tas qu'il laisse. */
export interface BonhommeEnImages {
  debout: PoseEnImage;
  tas: PoseEnImage;
}

export function bonhommeEnImages(debout?: ImageEnCouleurs, tas?: ImageEnCouleurs): BonhommeEnImages | null {
  return debout && tas ? { debout: imageTeintee(debout), tas: imageTeintee(tas) } : null;
}
