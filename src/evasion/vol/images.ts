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

import type { Bande, DecorDuVol } from './dessins';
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
