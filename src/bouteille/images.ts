import { type ImageIndexee, indexer } from '../gfx/cycle';
import { type Lutin, type PointDuLutin, lutin } from '../gfx/lutin';
import pointsDesObjets from '../../assets/bouteille/objets.points.json';
import pointsDePeter from '../../assets/bouteille/peter.points.json';

/**
 * Les images qui bougent dans la séquence de la bouteille, tirées des planches faites avec Canva (docs/bouteille.md) :
 * la bouteille et ses poses penchées, la main gantée, les mains qui tiennent la lettre (palette des objets),
 * Peter et son sapin (palette de la marche, comme le porteur). Leurs points (goulot, pieds…) viennent de la conversion.
 */

export const NOMS_DES_OBJETS = [
  'bouteille',
  'bouteille-p2',
  'bouteille-p4',
  'bouteille-m2',
  'bouteille-m4',
  'bouteille-m26',
  'bouteille-m52',
  'bouteille-m78',
  'petite-bouteille',
  'main-1',
  'main-2',
  'main-3',
  'main-lettre',
  'main-lettre-droite',
] as const;

export const NOMS_DE_PETER = [
  'peter-marche-1',
  'peter-marche-2',
  'peter-marche-3',
  'peter-marche-4',
  'peter-arret',
  'peter-regarde',
  'peter-pose',
  'peter-baisse',
  'peter-accroupi',
  'sapin-plante',
] as const;

export type NomDObjet = (typeof NOMS_DES_OBJETS)[number];
export type NomDePeter = (typeof NOMS_DE_PETER)[number];
export type LutinsDeLaBouteille = Record<NomDObjet | NomDePeter, Lutin>;

/** Une image lue (par le navigateur ou par les tests), en RGBA. */
export interface ImageLue {
  rgba: ArrayLike<number>;
  largeur: number;
  hauteur: number;
}

/** Le milieu des bottes de Peter dans les images de son pas, en pixels depuis le bord gauche. */
const MILIEU_DU_PAS = 12.5;

const POINTS: Readonly<Record<string, Readonly<Record<string, PointDuLutin>>>> = {
  ...(pointsDesObjets as unknown as Record<string, Record<string, PointDuLutin>>),
  ...(pointsDePeter as unknown as Record<string, Record<string, PointDuLutin>>),
};

/** Les lutins de la séquence. `lire` rend une image par son nom ; `strict` : une couleur hors palette est une erreur (les tests). */
export function lutinsDeLaBouteille(
  lire: (nom: NomDObjet | NomDePeter) => ImageLue,
  paletteDesObjets: readonly string[],
  paletteDePeter: readonly string[],
  strict = false,
): LutinsDeLaBouteille {
  const faire = (nom: NomDObjet | NomDePeter, palette: readonly string[]): Lutin => {
    const { rgba, largeur, hauteur } = lire(nom);
    const image: ImageIndexee = indexer(rgba, largeur, hauteur, palette, strict);
    return lutin(image, POINTS[nom] ?? {});
  };
  const lutins = {} as LutinsDeLaBouteille;
  for (const nom of NOMS_DES_OBJETS) lutins[nom] = faire(nom, paletteDesObjets);
  for (const nom of NOMS_DE_PETER) {
    const l = faire(nom, paletteDePeter);
    // Les images du pas (la planche du porteur) n'ont pas de point relevé : le milieu de ses deux bottes,
    // d'une image à l'autre, tombe à 12,5 pixels du bord gauche.
    lutins[nom] = l.points.pieds || nom === 'sapin-plante' ? l : { ...l, points: { ...l.points, pieds: [MILIEU_DU_PAS, l.image.hauteur] } };
  }
  return lutins;
}
