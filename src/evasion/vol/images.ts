/**
 * La navette en images (docs/evasion.md, « Les images »), à la place de la navette calculée (`navette3d.ts`).
 * Ses poses viennent d'une planche de Gemini (assets/evasion/, `npm run couches -- assets/evasion/couches.json`),
 * sur la palette de la marche. Sans Phaser : l'écran lit les images et les donne ici en mots de couleur.
 *
 * Comme dans les jeux de tir de l'époque, la navette reste à plat et roule sur elle-même : cinq poses de roulis, de
 * la première (elle descend : on voit son ventre) à la cinquième (elle monte : on voit le dessus de ses ailes).
 * La panne : penchée, une aile vers nous. Le looping : huit poses, un huitième de tour chacune, du nez à droite (1)
 * au nez en bas à droite (8), en passant par le haut et sur le dos.
 */

import { type Bande, type DecorDuVol, type Lutin, type LutinsDuVol, type Toile, huitAngles } from './dessins';
import type { Pose } from './etat';

/** Une image en couleurs : des mots de 32 bits RGBA (petit-boutiste) ; opacité sous la moitié : rien. */
export interface ImageEnCouleurs {
  l: number;
  h: number;
  px: Uint32Array;
}

/** Les noms des images, tels que la conversion les écrit (assets/evasion/navette-<nom>.png). */
export const NOMS_DE_LA_NAVETTE = [
  'roulis-1',
  'roulis-2',
  'roulis-3',
  'roulis-4',
  'roulis-5',
  'panne',
  'looping-1',
  'looping-2',
  'looping-3',
  'looping-4',
  'looping-5',
  'looping-6',
  'looping-7',
  'looping-8',
] as const;
export type NomDeLaNavette = (typeof NOMS_DE_LA_NAVETTE)[number];

/** Une pose prête à poser : ses couleurs (0 : rien), sa taille, son milieu. */
export interface PoseDeLaNavette {
  l: number;
  h: number;
  px: Int32Array;
  /** Le blanc qu'elle prend quand elle clignote, pixel par pixel (0 : rien). */
  eclat: Int32Array;
}

/** Les poses de la navette, en images ou calculées. */
export interface NavetteEnImages {
  /** Les cinq poses de roulis, de la plus basse (on voit son ventre) à la plus haute (on voit le dessus des ailes). */
  roulis: PoseDeLaNavette[];
  /**
   * Le rang de la pose à plat, quand on ne monte ni ne descend : les poses d'avant servent à descendre, celles d'après
   * à monter. Pour la planche de Gemini, la deuxième (de profil), choisie par Mathieu le 20 décembre 2026.
   */
  aPlat: number;
  penche: PoseDeLaNavette;
  /** Les poses du looping (huit ou plus), du nez à droite, en tournant vers le haut. */
  looping: PoseDeLaNavette[];
}

/** Le blanc de la neige, que prend la navette quand elle brille. */
const BLANC = (255 << 24) | (0xff << 16) | (0xee << 8) | 0xee;

/** Prépare une pose : les pixels opaques gardent leur couleur (rendue signée, un petit entier), les autres deviennent 0. */
export function poseDeLaNavette(img: ImageEnCouleurs): PoseDeLaNavette {
  const n = img.l * img.h;
  const px = new Int32Array(n);
  const eclat = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const c = img.px[i];
    if (c >>> 24 < 128) continue;
    px[i] = (c | 0xff000000) | 0;
    eclat[i] = BLANC;
  }
  return { l: img.l, h: img.h, px, eclat };
}

/** Les quatorze poses, ou rien si l'une manque (le rendu prend alors la navette calculée). */
export function navetteEnImages(images: Partial<Record<NomDeLaNavette, ImageEnCouleurs>>): NavetteEnImages | null {
  for (const nom of NOMS_DE_LA_NAVETTE) if (!images[nom]) return null;
  const p = (nom: NomDeLaNavette) => poseDeLaNavette(images[nom]!);
  return {
    roulis: [1, 2, 3, 4, 5].map((i) => p(`roulis-${i}` as NomDeLaNavette)),
    aPlat: 1,
    penche: p('panne'),
    looping: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => p(`looping-${i}` as NomDeLaNavette)),
  };
}

/**
 * La pose du looping pour l'angle du nez (0 : vers la droite ; négatif : vers le haut de l'écran), sur `poses` poses
 * (huit par défaut) : un tour divisé en parts égales, arrondi au plus proche.
 */
export function rangDuLooping(angle: number, poses = 8): number {
  const a = -angle;
  const parts = Math.round(a / ((Math.PI * 2) / poses));
  return ((parts % poses) + poses) % poses;
}

/**
 * L'image d'une pose. `roulis` de −2 (elle descend) à 2 (elle monte), en nombre à virgule : de 0 à 2, il parcourt
 * les poses d'après la pose à plat ; de 0 à −2, celles d'avant. `angle` pour le looping.
 */
export function imageDeLaPose(n: NavetteEnImages, pose: Pose, roulis: number, angle: number): PoseDeLaNavette {
  if (pose === 'looping') return n.looping[rangDuLooping(angle, n.looping.length)];
  if (pose === 'penche') return n.penche;
  const poses = roulis > 0 ? n.roulis.length - 1 - n.aPlat : n.aPlat;
  const rang = n.aPlat + Math.round((Math.max(-2, Math.min(2, roulis)) * poses) / 2);
  return n.roulis[Math.max(0, Math.min(n.roulis.length - 1, rang))];
}

// ---------- Le décor en images ----------

/**
 * Les bandes du décor qu'une image peut remplacer (assets/evasion/decor-<nom>.png, `npm run couches --
 * assets/evasion/decor-couches.json`, d'après les planches X1, X2 et X5 de Gemini). Les autres (la Sarre et ses reflets,
 * la sortie, les nuées du matin) restent dessinées par code.
 */
export const NOMS_DU_DECOR = [
  'collines',
  'toits',
  'quai',
  'montagnes',
  'foret',
  'grands-sapins',
  'nuages-hauts',
  'nuages-bas',
  'mer-loin',
  'mer-milieu',
  'mer-pres',
] as const;
export type NomDuDecor = (typeof NOMS_DU_DECOR)[number];

/**
 * La nuit posée sur une bande, une fois pour toutes : Gemini a peint certains plans trop clairs pour le ciel
 * de la nuit (les montagnes, presque blanches). `f` : la part de lumière gardée ; le bleu en garde un peu plus.
 */
export const NUIT_DU_DECOR: Partial<Record<NomDuDecor, number>> = {
  collines: 0.8,
  montagnes: 0.62,
  foret: 0.86,
  'grands-sapins': 0.9,
};

/**
 * Ce qu'une bande remonte à l'écran, en pixels, par rapport au pied de celle dessinée par code : les toits de Gemini
 * sont plus hauts et plus serrés, les collines montent pour que le château dépasse.
 */
export const HAUSSE_DU_DECOR: Partial<Record<NomDuDecor, number>> = {
  collines: 30,
};

/** Une lampe allumée : un pixel chaud et très clair (la lanterne d'un lampadaire, pas une fenêtre orangée). */
function estUneLampe(c: number): boolean {
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  return r >= 220 && g >= 170 && b <= 170 && r - b >= 70;
}

function assombrir(c: number, f: number): number {
  const r = Math.round((c & 255) * f);
  const g = Math.round(((c >>> 8) & 255) * f);
  const b = Math.round(((c >>> 16) & 255) * Math.min(1, f + 0.1));
  return ((255 << 24) | (b << 16) | (g << 8) | r) | 0;
}

/**
 * Une bande du décor faite d'une image, à la place de celle dessinée par code : même nom, même vitesse, même pied
 * à l'écran (son bas reste où était le bas de l'autre). L'image devient une toile de numéros et sa famille de teintes,
 * comme les dessins : le reste du rendu ne voit pas la différence. Ses lampes (le quai) gardent leur halo :
 * elles se retrouvent dans l'image, une par groupe de colonnes. Ses coupes (les toits) : les colonnes les plus basses.
 * Rien si l'image a plus de 255 teintes (une toile n'en porte pas plus).
 */
export function bandeEnImage(b: Bande, img: ImageEnCouleurs, nuit = 1, hausse = 0): Bande | null {
  const { l, h } = img;
  const px = new Uint8Array(l * h);
  const rangs = new Map<number, number>();
  const teintes: number[] = [0];
  for (let i = 0; i < l * h; i++) {
    const c = img.px[i];
    if (c >>> 24 < 128) continue;
    const mot = (c | 0xff000000) | 0;
    let k = rangs.get(mot);
    if (k === undefined) {
      k = teintes.length;
      if (k > 255) return null;
      rangs.set(mot, k);
      teintes.push(nuit < 1 && !estUneLampe(mot) ? assombrir(mot, nuit) : mot);
    }
    px[i] = k;
  }
  const base = Int32Array.from(teintes);
  const nouvelle: Bande = {
    nom: b.nom,
    toile: { l, h, px },
    haut: b.haut + b.toile.h - h - hausse,
    vitesse: b.vitesse,
    teintes: base.slice(),
    base,
    cycles: [],
    repete: b.repete,
  };
  // Les lampes : des groupes de colonnes qui portent un pixel de lampe, dans la moitié haute.
  if (b.lueurs) {
    const lueurs: number[] = [];
    let debut = -1;
    let somme = 0;
    let n = 0;
    for (let x = 0; x <= l; x++) {
      let ici = false;
      if (x < l)
        for (let y = 0; y < h >> 1; y++)
          if (estUneLampe(img.px[y * l + x])) {
            ici = true;
            somme += y;
            n++;
          }
      if (ici && debut < 0) debut = x;
      if (!ici && debut >= 0) {
        lueurs.push((debut + x - 1) >> 1, Math.round(somme / n));
        debut = -1;
        somme = 0;
        n = 0;
      }
    }
    nouvelle.lueurs = Int16Array.from(lueurs);
  }
  // Les coupes : là où le haut du dessin est le plus bas (entre deux pignons).
  if (b.coupes) {
    const sommets = new Int32Array(l);
    let plusHaut = h;
    let plusBas = 0;
    for (let x = 0; x < l; x++) {
      let y = 0;
      while (y < h && px[y * l + x] === 0) y++;
      sommets[x] = y;
      plusHaut = Math.min(plusHaut, y);
      plusBas = Math.max(plusBas, y);
    }
    const seuil = plusHaut + ((plusBas - plusHaut) * 2) / 3;
    nouvelle.coupes = new Uint8Array(l);
    for (let x = 0; x < l; x++) if (sommets[x] >= seuil) nouvelle.coupes[x] = 1;
  }
  return nouvelle;
}

/** Remplace dans le décor chaque bande dont l'image est là (une bande partagée par deux temps l'est des deux côtés). */
export function decorEnImages(decor: DecorDuVol, images: Partial<Record<NomDuDecor, ImageEnCouleurs>>): void {
  const faites = new Map<Bande, Bande>();
  for (const temps of ['sortie', 'sarre', 'sapins', 'ciel'] as const) {
    const bandes = decor[temps];
    for (let i = 0; i < bandes.length; i++) {
      const b = bandes[i];
      let n = faites.get(b);
      if (n === undefined) {
        const nom = b.nom as NomDuDecor;
        const img = (NOMS_DU_DECOR as readonly string[]).includes(nom) ? images[nom] : undefined;
        n = (img && bandeEnImage(b, img, NUIT_DU_DECOR[nom] ?? 1, HAUSSE_DU_DECOR[nom] ?? 0)) || b;
        faites.set(b, n);
      }
      bandes[i] = n;
    }
  }
}

// ---------- Les bonbons, les corbeaux et les ombres en images ----------

/** Les images de la planche X3 (assets/evasion/vol-<nom>.png, `npm run couches -- assets/evasion/bonbons-couches.json`). */
export const NOMS_DES_LUTINS = [
  'papillote-1',
  'papillote-2',
  'papillote-verte-1',
  'papillote-verte-2',
  'sucette-1',
  'sucette-2',
  'sucette-rouge',
  'corbeau-1',
  'corbeau-2',
  'ombre',
  'ombre-nue',
  'chapeau',
] as const;
export type NomDuLutin = (typeof NOMS_DES_LUTINS)[number];

/** Toutes les images du vol, sauf la navette : chacune remplace son dessin quand elle est là. */
export interface ImagesDuVol {
  decor?: Partial<Record<NomDuDecor, ImageEnCouleurs>>;
  lutins?: Partial<Record<NomDuLutin, ImageEnCouleurs>>;
}

/** Une image en toile de numéros et sa famille, comme un dessin (rien si plus de 255 teintes). */
export function toileDe(img: ImageEnCouleurs): { toile: Toile; teintes: Int32Array } | null {
  const px = new Uint8Array(img.l * img.h);
  const rangs = new Map<number, number>();
  const teintes: number[] = [0];
  for (let i = 0; i < px.length; i++) {
    const c = img.px[i];
    if (c >>> 24 < 128) continue;
    const mot = (c | 0xff000000) | 0;
    let k = rangs.get(mot);
    if (k === undefined) {
      k = teintes.length;
      if (k > 255) return null;
      rangs.set(mot, k);
      teintes.push(mot);
    }
    px[i] = k;
  }
  return { toile: { l: img.l, h: img.h, px }, teintes: Int32Array.from(teintes) };
}

function lutinDe(img: ImageEnCouleurs | undefined): Lutin | null {
  const t = img ? toileDe(img) : null;
  return t ? { toile: t.toile, teintes: t.teintes } : null;
}

/** Une famille dont chaque teinte a tourné de `degres` sur le cercle des couleurs (le rouge devient violet…). */
export function tournerLesTeintes(f: Int32Array, degres: number): Int32Array {
  const r = new Int32Array(f.length);
  for (let i = 1; i < f.length; i++) {
    const c = f[i];
    let rr = (c & 255) / 255;
    let gg = ((c >>> 8) & 255) / 255;
    let bb = ((c >>> 16) & 255) / 255;
    const max = Math.max(rr, gg, bb);
    const min = Math.min(rr, gg, bb);
    const l = (max + min) / 2;
    const d = max - min;
    if (d < 0.08) {
      r[i] = c;
      continue;
    }
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = max === rr ? ((gg - bb) / d) % 6 : max === gg ? (bb - rr) / d + 2 : (rr - gg) / d + 4;
    h = (((h * 60 + degres) % 360) + 360) % 360;
    const cc = (1 - Math.abs(2 * l - 1)) * s;
    const x = cc * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - cc / 2;
    [rr, gg, bb] = h < 60 ? [cc, x, 0] : h < 120 ? [x, cc, 0] : h < 180 ? [0, cc, x] : h < 240 ? [0, x, cc] : h < 300 ? [x, 0, cc] : [cc, 0, x];
    const v = (n: number) => Math.max(0, Math.min(255, Math.round((n + m) * 255)));
    r[i] = ((255 << 24) | (v(bb) << 16) | (v(gg) << 8) | v(rr)) | 0;
  }
  return r;
}

/**
 * Remplace les lutins dessinés par ceux de la planche, quand toutes leurs images sont là : les papillotes en trois
 * couleurs (rouge, verte, et violette, tirée de la rouge), les sucettes en trois (rose, rouge, et violette), les
 * corbeaux, l'ombre, le chapeau en huit angles. Une sorte dont une image manque garde son dessin.
 */
export function lutinsEnImages(L: LutinsDuVol, images: Partial<Record<NomDuLutin, ImageEnCouleurs>>): void {
  const p1 = lutinDe(images['papillote-1']);
  const p2 = lutinDe(images['papillote-2']);
  const v1 = lutinDe(images['papillote-verte-1']);
  const v2 = lutinDe(images['papillote-verte-2']);
  if (p1 && p2 && v1 && v2) {
    const violette = (l: Lutin): Lutin => ({ toile: l.toile, teintes: tournerLesTeintes(l.teintes, -85) });
    L.papillotes = [[p1, p2], [v1, v2], [violette(p1), violette(p2)]];
  }
  const s1 = lutinDe(images['sucette-1']);
  const s2 = lutinDe(images['sucette-2']);
  const sr = lutinDe(images['sucette-rouge']);
  if (s1 && s2 && sr) {
    const violette = (l: Lutin): Lutin => ({ toile: l.toile, teintes: tournerLesTeintes(l.teintes, -70) });
    L.sucettes = [[s1, s2, s1, s2], [sr, sr, sr, sr], [violette(s1), violette(s2), violette(s1), violette(s2)]];
  }
  const c1 = lutinDe(images['corbeau-1']);
  const c2 = lutinDe(images['corbeau-2']);
  if (c1 && c2) L.corbeau = [c1, c2];
  const o = lutinDe(images.ombre);
  if (o) L.ombre = o;
  const on = lutinDe(images['ombre-nue']);
  if (on) L.ombreNue = on;
  const ch = lutinDe(images.chapeau);
  if (ch) L.chapeau = huitAngles(ch.toile, ch.teintes);
}
