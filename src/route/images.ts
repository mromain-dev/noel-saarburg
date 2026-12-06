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

import { indexer } from '../gfx/cycle';
import { carteDeRelief, normalesDe, normalesDuRelief } from '../gfx/lumiere';
import { rgb } from '../gfx/palette';
import { type Dessin, type Dessins, PALETTE, VIDE, dessins } from './dessins';
import type { TypeDeBord } from './trace';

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

/** Les dessins de la route avec les images reçues à la place des leurs, et la palette qui va avec. */
export function dessinsAvecImages(images: ImagesDeLaRoute, paletteDesImages: readonly string[]): { dessins: Dessins; palette: string[] } {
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
    const { registres } = indexer(im.rgba, im.largeur, im.hauteur, paletteDesImages, false);
    const px = new Uint8Array(im.largeur * im.hauteur);
    const avecVitres = AUX_VITRES.has(nom);
    for (let i = 0; i < px.length; i++) {
      const r = registres[i];
      px[i] = r === VIDE ? VIDE : voiture && rouges[r] ? feux.copie(r) : avecVitres && bleus[r] ? vitres.copie(r) : debut + r;
    }
    const normales = im.relief
      ? normalesDuRelief(carteDeRelief(im.relief, im.largeur, im.hauteur), RELIEF_DE_LA_ROUTE)
      : normalesDe({ largeur: im.largeur, hauteur: im.hauteur, registres: px, palette }, RELIEF_DE_LA_ROUTE);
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
      return im ? enDessin(`peter-${an}-${p}`, parPixel * im.hauteur, 'rond', true) : null;
    };
    const tout = pose('tout-droit') as Dessin;
    d.voitures[e] = {
      'tout-droit': tout,
      gauche: pose('gauche') ?? tout,
      droite: pose('droite') ?? tout,
      'gauche-fort': pose('gauche-fort') ?? undefined,
      'droite-fort': pose('droite-fort') ?? undefined,
    };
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
  d.congere = aLaPlace('congere', d.congere);

  if (palette.length > VIDE) throw new Error(`La palette de la route a ${palette.length} couleurs : ${VIDE} au plus (la dernière est le vide).`);
  d.feux = [...feux.copies.values()];
  d.vitres = [...vitres.copies.values()];
  return { dessins: d, palette };
}
