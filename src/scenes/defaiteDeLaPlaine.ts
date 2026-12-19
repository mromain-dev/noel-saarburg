import { vieDuReveil } from '../plaine/reveil';
import { IMAGE_DE_LA_DEFAITE, RECIT_DE_LA_DEFAITE } from '../plaine/textes';
import type { DonneesDuGuru } from './GuruScene';

/**
 * Ce que la plaine demande à l'écran de défaite : ses deux lignes, et l'image qui vit derrière (l'enfant réveillé, le chat qui veille).
 * Sert à la plaine, et à l'adresse terminée par « ?plaine#guru », qui ouvre cet écran seul.
 */
export function defaiteDeLaPlaine(defaites = 1): DonneesDuGuru {
  return {
    defaites,
    recit: RECIT_DE_LA_DEFAITE,
    fond: IMAGE_DE_LA_DEFAITE.cle,
    neige: false,
    vie: (pixels, largeur, hauteur, lire) => vieDuReveil(pixels, hauteur, IMAGE_DE_LA_DEFAITE.poses.map(lire), largeur),
    hautDuRecit: IMAGE_DE_LA_DEFAITE.hautDuRecit,
  };
}
