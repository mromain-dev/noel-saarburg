/**
 * La navette en images (docs/evasion.md, « Les images »), à la place de la navette calculée (`navette3d.ts`).
 * Ses poses viennent d'une planche de Gemini (assets/evasion/, `npm run couches -- assets/evasion/couches.json`),
 * sur la palette de la marche. Sans Phaser : l'écran lit les images et les donne ici en mots de couleur.
 *
 * Comme dans les jeux de tir de l'époque, la navette reste à plat et roule sur elle-même : cinq poses de roulis, de
 * la première (elle monte : on voit son ventre) à la cinquième (elle descend : on voit le dessus de ses ailes).
 * La panne : penchée, une aile vers nous. Le looping : huit poses, un huitième de tour chacune, du nez à droite (1)
 * au nez en bas à droite (8), en passant par le haut et sur le dos.
 */

import { type Bande, type DecorDuVol, type Lutin, type LutinsDuVol, type ObjetDevant, type PremierPlanDuVol, type Toile, huitAngles } from './dessins';
import type { Pose } from './etat';
import type { Temps } from './vagues';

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
  const n: NavetteEnImages = {
    roulis: [1, 2, 3, 4, 5].map((i) => p(`roulis-${i}` as NomDeLaNavette)),
    aPlat: 1,
    penche: p('panne'),
    looping: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => p(`looping-${i}` as NomDeLaNavette)),
  };
  // Les poses où la verrière se voit (à plat, en roulis, en panne) : deux silhouettes derrière la vitre.
  for (const pose of [...n.roulis, n.penche]) peuplerLaVerriere(pose);
  return n;
}

/** La lumière de la cabine, chaude et douce : quelqu'un est à bord, la nuit. Et les deux silhouettes, à contre-jour. */
const CABINE = (255 << 24) | (0x90 << 16) | (0xd8 << 8) | 0xff;
const CABINE_VIVE = (255 << 24) | (0xc8 << 16) | (0xf4 << 8) | 0xff;
const SILHOUETTE = (255 << 24) | (0x30 << 16) | (0x10 << 8) | 0x18;

/** Un pixel de la vitre : bleu et sombre. */
function estDeLaVitre(c: number): boolean {
  if (c === 0) return false;
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  return b - r > 30 && r + g + b < 360;
}

/**
 * La verrière d'une pose, trouvée dans l'image : le plus haut groupe de pixels de vitre (bleus et sombres) dans
 * l'avant de la navette. Rend ses pixels (leurs places dans la pose), ou une liste vide.
 */
export function vitreDe(pose: PoseDeLaNavette): number[] {
  const { l, h, px } = pose;
  const vu = new Uint8Array(l * h);
  let meilleur: number[] = [];
  let meilleurY = Infinity;
  for (let i = 0; i < l * h; i++) {
    if (vu[i] || !estDeLaVitre(px[i]) || i % l < l * 0.6) continue;
    const groupe: number[] = [];
    const pile = [i];
    vu[i] = 1;
    let sy = 0;
    while (pile.length) {
      const k = pile.pop()!;
      groupe.push(k);
      sy += (k / l) | 0;
      const x = k % l;
      for (const j of [x > 0 ? k - 1 : -1, x < l - 1 ? k + 1 : -1, k - l, k + l])
        if (j >= 0 && j < l * h && !vu[j] && estDeLaVitre(px[j]) && j % l >= l * 0.6) {
          vu[j] = 1;
          pile.push(j);
        }
    }
    const moyen = sy / groupe.length;
    // Une vitre fait quelques pixels, dans le haut de la coque (le dessous bleu de la coque n'en est pas une).
    if (groupe.length < 6 || groupe.length > 40 || moyen > h * 0.6) continue;
    if (moyen < meilleurY) {
      meilleurY = moyen;
      meilleur = groupe;
    }
  }
  return meilleur;
}

/**
 * Allume la cabine et y pose deux silhouettes, assises sur le bas de la vitre : la grande derrière, la petite devant,
 * côté nez. C'est l'enfant qui pilote ; quelqu'un est assis derrière lui. Rien n'est dit : on voit deux têtes dans
 * la lumière. Vue de dessus (la vitre plus haute que large), deux têtes, l'une derrière l'autre.
 */
export function peuplerLaVerriere(pose: PoseDeLaNavette): void {
  const vitre = vitreDe(pose);
  if (vitre.length === 0) return;
  const l = pose.l;
  const dedans = new Set(vitre);
  let x0 = l;
  let x1 = 0;
  let y0 = pose.h;
  let y1 = 0;
  for (const k of vitre) {
    x0 = Math.min(x0, k % l);
    x1 = Math.max(x1, k % l);
    y0 = Math.min(y0, (k / l) | 0);
    y1 = Math.max(y1, (k / l) | 0);
  }
  const largeur = x1 - x0 + 1;
  const vive = x0 + Math.round(largeur * 0.7);
  for (const k of vitre) pose.px[k] = (k % l >= vive ? CABINE_VIVE : CABINE) | 0;
  const poser = (x: number, y: number) => {
    const k = y * l + x;
    if (dedans.has(k)) pose.px[k] = SILHOUETTE | 0;
  };
  // Le bas de la vitre dans une colonne (−1 : la colonne n'en a pas).
  const bas = (x: number) => {
    let y = -1;
    for (const k of vitre) if (k % l === x) y = Math.max(y, (k / l) | 0);
    return y;
  };
  if (y1 - y0 + 1 > largeur * 1.3) {
    const m = (y0 + y1) >> 1;
    for (const [x, y] of [[x0 + 1, m - 2], [x0 + 1, m - 1], [x0 + 1, m + 2]]) poser(x, y);
    return;
  }
  // La grande, deux pixels de haut ; la petite, un seul, trois colonnes plus loin : de la lumière entre elles.
  const xb = x0 + 1;
  const xs = xb + 3;
  const yb = bas(xb);
  const ys = bas(xs);
  if (yb >= 0) {
    poser(xb, yb);
    poser(xb, yb - 1);
  }
  if (ys >= 0) poser(xs, ys);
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
 * L'image d'une pose. `roulis` de −2 (elle monte) à 2 (elle descend), en nombre à virgule : de 0 à 2, il parcourt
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
 * elles se retrouvent dans l'image, une par groupe de colonnes.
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
  devant?: Partial<Record<NomDevant, ImageEnCouleurs>>;
  etranges?: Partial<Record<NomEtrange, ImageEnCouleurs>>;
  /** La grande ombre : les quatre poses du grand de la plaine (assets/plaine/ombre-grand-1.png à -4.png). */
  grande?: ImageEnCouleurs[];
}

/** Les images du grand de la plaine, que la grande ombre du vol reprend. */
export const NOMS_DE_LA_GRANDE = ['ombre-grand-1', 'ombre-grand-2', 'ombre-grand-3', 'ombre-grand-4'] as const;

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

/** Remplace la grande ombre dessinée par les poses du grand de la plaine, quand elles sont toutes là. */
export function grandeEnImages(L: LutinsDuVol, images: readonly ImageEnCouleurs[]): void {
  const poses: Lutin[] = [];
  for (const img of images) {
    const l = lutinDe(img);
    if (!l) return;
    poses.push(l);
  }
  if (poses.length > 0) L.grande = poses;
}

// ---------- Le premier plan en images ----------

/** Les objets de la planche X6 (assets/evasion/devant-<nom>.png, `npm run couches -- assets/evasion/objets-couches.json`). */
export const NOMS_DEVANT = [
  'lampadaire',
  'lampions',
  'branche',
  'toit',
  'rameau',
  'cime',
  'lanterne',
  'cerf-volant',
  'glacons',
  'enseigne',
  'linge',
  'nuage',
] as const;
export type NomDevant = (typeof NOMS_DEVANT)[number];

/** Par où chaque objet entre : ce qui pend vient du haut, ce qui monte vient du bas. */
const BORD_DEVANT: Readonly<Record<NomDevant, 'haut' | 'bas'>> = {
  lampadaire: 'bas',
  lampions: 'haut',
  branche: 'haut',
  toit: 'bas',
  rameau: 'haut',
  cime: 'bas',
  lanterne: 'haut',
  'cerf-volant': 'haut',
  glacons: 'haut',
  enseigne: 'haut',
  linge: 'haut',
  nuage: 'haut',
};

/** Les objets dont les lumières ont un halo (le jaune du cerf-volant n'est pas une lampe). */
const DEVANT_ALLUMES: readonly NomDevant[] = ['lampadaire', 'lampions', 'lanterne', 'enseigne'];

/**
 * Les objets de chaque temps. La sortie passe sous la grande maison : ses glaçons, son linge qui gèle, ses lampions.
 * Puis la ville, la forêt. Dans le ciel, rien devant : on vole libre.
 * Trois images de la planche restent dans assets/evasion/ sans servir : elles sont coupées droit sur un côté, sur
 * plus de la moitié de leur hauteur (la mèche de nuage, l'enseigne sur son support, le cerf-volant pris dans sa
 * branche) ; aucun bord de l'écran ne peut cacher leur coupe.
 */
export const DEVANT_PAR_TEMPS: Readonly<Record<Temps, readonly NomDevant[]>> = {
  sortie: ['glacons', 'linge', 'lampions'],
  sarre: ['lampadaire', 'lampions', 'branche', 'toit'],
  sapins: ['rameau', 'cime', 'lanterne'],
  ciel: [],
};

/** Une coupe nette sur un côté : tant de pixels pleins d'affilée, au moins, sur la première ou la dernière colonne. */
export const COUPE_MIN = 6;

/**
 * Où une image est coupée net sur un de ses côtés (la planche a fait entrer l'objet par un bord de sa case) : de la
 * première à la dernière rangée de ces coupes, ou null. Le premier plan défile de côté : une coupe sur un côté se
 * voit, comme une branche sciée qui flotte en plein ciel (vu par Mathieu sur iPhone, le 20 décembre 2026).
 */
export function coupeDe(img: ImageEnCouleurs): { de: number; a: number } | null {
  let de = -1;
  let a = -1;
  for (const x of [0, img.l - 1]) {
    let suite = 0;
    for (let y = 0; y <= img.h; y++) {
      if (y < img.h && img.px[y * img.l + x] >>> 24 >= 128) {
        suite++;
        continue;
      }
      if (suite >= COUPE_MIN) {
        if (de < 0 || y - suite < de) de = y - suite;
        a = Math.max(a, y - 1);
      }
      suite = 0;
    }
  }
  return de < 0 ? null : { de, a };
}

/**
 * Cache la coupe d'un objet derrière le bord de l'écran : il entre par le bord le plus proche d'elle, et les rangées
 * coupées sont ôtées de ce côté. La branche monte alors d'en bas, son tronc scié sous l'écran ; du toit, on ne voit
 * plus que le faîte, la cheminée et la girouette ; des rameaux, ce qui pend.
 */
export function sansSaCoupe(img: ImageEnCouleurs, bord: 'haut' | 'bas'): { img: ImageEnCouleurs; bord: 'haut' | 'bas'; otees: number } {
  const c = coupeDe(img);
  if (!c) return { img, bord, otees: 0 };
  const parLeHaut = c.a + 1;
  const parLeBas = img.h - c.de;
  if (parLeHaut <= parLeBas) return { img: { l: img.l, h: img.h - parLeHaut, px: img.px.subarray(parLeHaut * img.l) }, bord: 'haut', otees: parLeHaut };
  return { img: { l: img.l, h: img.h - parLeBas, px: img.px.subarray(0, (img.h - parLeBas) * img.l) }, bord: 'bas', otees: parLeBas };
}

/**
 * Les lampes d'une image : les pixels chauds et clairs, groupés (deux pixels de jour entre eux suffisent à les séparer),
 * puis les groupes proches réunis (à moins de `fusion` pixels) ; un groupe de moins de trois pixels est un reflet, pas une lampe.
 * Rend les places (x, y) de leurs milieux.
 */
export function lampesDe(img: ImageEnCouleurs, fusion = 16): number[] {
  const { l, h } = img;
  const vu = new Int32Array(l * h).fill(-1);
  const groupes: { n: number; x: number; y: number }[] = [];
  const pile: number[] = [];
  for (let i = 0; i < l * h; i++) {
    if (vu[i] >= 0 || img.px[i] >>> 24 < 128 || !estUneLampe(img.px[i])) continue;
    const g = { n: 0, x: 0, y: 0 };
    vu[i] = groupes.length;
    pile.push(i);
    while (pile.length) {
      const k = pile.pop()!;
      const x = k % l;
      const y = (k / l) | 0;
      g.n++;
      g.x += x;
      g.y += y;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= l || yy >= h) continue;
          const j = yy * l + xx;
          if (vu[j] < 0 && img.px[j] >>> 24 >= 128 && estUneLampe(img.px[j])) {
            vu[j] = groupes.length;
            pile.push(j);
          }
        }
    }
    groupes.push(g);
  }
  // Les groupes proches n'en font qu'un (les deux vitres d'une même lanterne), au milieu pesé.
  const restes = groupes.filter((g) => g.n >= 3).map((g) => ({ n: g.n, x: g.x / g.n, y: g.y / g.n }));
  for (let a = 0; a < restes.length; a++)
    for (let b = restes.length - 1; b > a; b--) {
      const ga = restes[a];
      const gb = restes[b];
      if (Math.hypot(ga.x - gb.x, ga.y - gb.y) > fusion) continue;
      const n = ga.n + gb.n;
      ga.x = (ga.x * ga.n + gb.x * gb.n) / n;
      ga.y = (ga.y * ga.n + gb.y * gb.n) / n;
      ga.n = n;
      restes.splice(b, 1);
    }
  return restes.flatMap((g) => [Math.round(g.x), Math.round(g.y)]);
}

/** Un objet du premier plan fait d'une image, avec son bord et ses lampes. Rien si l'image a trop de teintes. */
export function objetDevantDe(nom: NomDevant, brute: ImageEnCouleurs): ObjetDevant | null {
  const { img, bord } = sansSaCoupe(brute, BORD_DEVANT[nom]);
  const t = toileDe(img);
  if (!t) return null;
  const lueurs = DEVANT_ALLUMES.includes(nom) ? lampesDe(img) : [];
  return { nom, toile: t.toile, teintes: t.teintes, bord, lueurs: Int16Array.from(lueurs) };
}

/** Remplace les objets du premier plan par ceux de la planche, temps par temps (ceux qui sont là). */
export function premierPlanEnImages(pp: PremierPlanDuVol, images: Partial<Record<NomDevant, ImageEnCouleurs>>): void {
  for (const temps of ['sortie', 'sarre', 'sapins', 'ciel'] as const) {
    const objets: ObjetDevant[] = [];
    for (const nom of DEVANT_PAR_TEMPS[temps]) {
      const img = images[nom];
      const o = img ? objetDevantDe(nom, img) : null;
      if (o) objets.push(o);
    }
    const avant = pp[temps];
    if (objets.length > 0 && avant) pp[temps] = { ...avant, objets };
  }
}

// ---------- Les choses étranges en images ----------

/** Les choses de la planche X7 (assets/evasion/etrange-<nom>.png, `npm run couches -- assets/evasion/objets-couches.json`). */
export const NOMS_ETRANGES = [
  'lune',
  'grande-roue',
  'barque',
  'manege',
  'roulotte',
  'porte',
  'cheval',
  'bonhomme',
  'clocher',
  'phare',
  'escalier',
  'montgolfiere',
] as const;
export type NomEtrange = (typeof NOMS_ETRANGES)[number];

/**
 * La lumière que chacune porte, relevée dans son image (x, y) : la nacelle allumée de la grande roue, la lanterne
 * de la barque, l'ampoule du manège, les fenêtres de la roulotte, la lumière sous la porte, la lanterne du bonhomme,
 * la fenêtre du clocher, le feu du phare, la lanterne de l'escalier et celle de la montgolfière.
 * La lune n'en a pas : elle éclaire tout. Le cheval non plus : son ruban n'est pas une lampe.
 */
const LAMPES_DES_ETRANGES: Readonly<Record<NomEtrange, readonly number[]>> = {
  lune: [],
  'grande-roue': [14, 60],
  barque: [15, 6],
  manege: [24, 15],
  roulotte: [14, 17, 32, 19],
  porte: [25, 30],
  cheval: [],
  bonhomme: [32, 15],
  clocher: [41, 46],
  phare: [36, 15],
  escalier: [56, 7],
  montgolfiere: [30, 37],
};

/** Une chose étrange, prête à poser : son image et ses lampes. */
export interface ChoseEtrange extends Lutin {
  lampes: Int16Array;
}

/**
 * La montgolfière flotte seule dans le ciel : Gemini l'a posée sur un banc de nuage, coupé droit en bas, qu'on enlève.
 * À partir de la ligne `depuis`, on ne garde que le chaud (la nacelle de bois, sa lanterne), et l'image s'arrête là.
 */
export function sansSonNuage(img: ImageEnCouleurs, depuis: number): ImageEnCouleurs {
  const px = img.px.slice();
  let h = depuis;
  for (let y = depuis; y < img.h; y++)
    for (let x = 0; x < img.l; x++) {
      const i = y * img.l + x;
      if (px[i] >>> 24 < 128) continue;
      if (((px[i] >>> 16) & 255) >= 140) px[i] = 0;
      else h = y + 1;
    }
  return { l: img.l, h, px: px.subarray(0, img.l * h) };
}

/** Les choses dont on rogne le nuage : la ligne où il commence. */
const NUAGE_A_ROGNER: Partial<Record<NomEtrange, number>> = { montgolfiere: 35 };

/** Les choses étranges dont l'image est là. */
export function etrangesEnImages(images: Partial<Record<NomEtrange, ImageEnCouleurs>>): Partial<Record<NomEtrange, ChoseEtrange>> {
  const choses: Partial<Record<NomEtrange, ChoseEtrange>> = {};
  for (const nom of NOMS_ETRANGES) {
    const brute = images[nom];
    const rogne = NUAGE_A_ROGNER[nom];
    const img = brute && rogne !== undefined ? sansSonNuage(brute, rogne) : brute;
    const t = img ? toileDe(img) : null;
    if (!t) continue;
    const lampes = LAMPES_DES_ETRANGES[nom].filter((v, i) => v < (i % 2 === 0 ? t.toile.l : t.toile.h));
    choses[nom] = { toile: t.toile, teintes: t.teintes, lampes: Int16Array.from(lampes) };
  }
  return choses;
}
