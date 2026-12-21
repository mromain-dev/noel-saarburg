import { bruit } from './effets.ts';
import type { CarteDeRelief } from './lumiere.ts';

/**
 * Le relief au-delà de la lumière : ce qu'une carte de relief dessinée (src/gfx/lumiere.ts, `CarteDeRelief`) permet encore.
 * Quatre effets, essayés sur le banc de la ville (adresse terminée par « ?banc#ville », docs/effets.md), tous gardés le 5 décembre 2026 ;
 * trois servent dans la ville :
 *
 * - **les creux** : ce qui est au fond d'un creux (un joint, l'intérieur d'une fenêtre) reçoit moins de lumière ;
 * - **la parallaxe** : quand on bouge, ce qui est en retrait glisse derrière ce qui avance ;
 * - **la neige qui tient** : sur les rebords (appuis, poutres, corniches), la neige s'entasse peu à peu.
 *
 * Le quatrième, **les ombres du relief** (ce qui avance cache la lampe à ce qui est derrière), a quitté la ville le 20 décembre 2026 :
 * il y était invisible (des points isolés au bord des pierres) et c'était le plus cher, jusqu'à 5 ms par image.
 * Sa fonction reste ici pour une lampe rasante, celles du tunnel de la route (docs/route.md).
 *
 * Tout se mesure en pixels de l'image : une hauteur de 0 à 1 sur la carte fait `profondeur` pixels de relief.
 * Ce qui ne dépend que de la carte (les creux, les rebords) se calcule une fois et se garde.
 */

/** Ce qui est allumé sur le banc du relief, et ses réglages. */
export interface ReglagesDuRelief {
  creux: boolean;
  parallaxe: boolean;
  neige: boolean;
  /** La profondeur du relief, en pixels de l'image, pour une hauteur de 0 à 1. */
  profondeur: number;
  /** Combien les creux assombrissent, de 0 à 1. */
  forceDesCreux: number;
  /** La neige tombée sur les rebords, de 0 à 1 ; null : elle s'entasse avec le temps passé dans la ville. */
  neigeTombee: number | null;
}

/** Tout éteint : le jeu sans le relief au-delà de la lumière (le repère des tests). */
export const RELIEF_ETEINT: Readonly<ReglagesDuRelief> = {
  creux: false,
  parallaxe: false,
  neige: false,
  profondeur: 8,
  forceDesCreux: 0.7,
  neigeTombee: null,
};

/** Le choix de Mathieu (5 décembre 2026) : tout allumé dans le jeu ; sans les ombres du relief depuis le 20 décembre 2026. */
export const RELIEF_DU_JEU: Readonly<ReglagesDuRelief> = { ...RELIEF_ETEINT, creux: true, parallaxe: true, neige: true };

/** Le temps qu'il faut à la neige pour s'entasser tout à fait sur les rebords, en secondes. */
export const DUREE_DE_LA_NEIGE = 120;

/** La neige la plus haute sur un rebord, en pixels de l'image. */
export const NEIGE_MAX = 4;

/** Ce qui se garde, par carte puis par réglage. */
function garde<T>(): (carte: CarteDeRelief, cle: number, calculer: () => T) => T {
  const memoire = new WeakMap<CarteDeRelief, Map<number, T>>();
  return (carte, cle, calculer) => {
    let parCle = memoire.get(carte);
    if (!parCle) memoire.set(carte, (parCle = new Map()));
    let v = parCle.get(cle);
    if (v === undefined) parCle.set(cle, (v = calculer()));
    return v;
  };
}

const NIVEAUX = garde<number>();
/** La hauteur du mur : la médiane des pixels pleins. C'est le plan qui ne bouge pas avec la parallaxe. */
export function niveauDuMur(carte: CarteDeRelief): number {
  return NIVEAUX(carte, 0, () => {
    // Un tableau typé se trie tout seul, en nombres : pas de fonction appelée à chaque comparaison.
    const pleins = new Float32Array(carte.hauteurs.length);
    let n = 0;
    for (let i = 0; i < pleins.length; i++) if (carte.pleins[i]) pleins[n++] = carte.hauteurs[i];
    return n ? pleins.subarray(0, n).sort()[n >> 1] : 0.5;
  });
}

const DIRECTIONS = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
].map(([x, y]) => [x / Math.hypot(x, y), y / Math.hypot(x, y)]);

const CREUX = garde<Float32Array>();
/**
 * Les creux : pour chaque pixel, la part du ciel que ses voisins plus hauts lui cachent, de 0 (à découvert) à 1 (au fond d'un puits).
 * Huit directions, jusqu'à `rayon` pixels : dans chacune, le voisin qui monte le plus haut au-dessus de lui (le sinus de cet angle).
 */
export function creux(carte: CarteDeRelief, profondeur: number, rayon = 6): Float32Array {
  return CREUX(carte, profondeur * 100 + rayon, () => {
    const { largeur: L, hauteur: H, hauteurs, pleins } = carte;
    const sortie = new Float32Array(L * H);
    // Les hauteurs en pixels, dans un cadre de vide large de `rayon` : un voisin hors de l'image ou vide est un puits sans fond,
    // qui ne cache rien. Plus aucun bord à surveiller.
    const large = L + 2 * rayon;
    const h = new Float64Array(large * (H + 2 * rayon)).fill(Number.NEGATIVE_INFINITY);
    for (let y = 0; y < H; y++)
      for (let x = 0, i = y * L, j = (y + rayon) * large + rayon; x < L; x++, i++, j++) if (pleins[i]) h[j] = hauteurs[i] * profondeur;
    // Où regarder autour d'un pixel, direction par direction : les mêmes places pour tous, calculées une fois.
    const places = new Int32Array(DIRECTIONS.length * rayon);
    for (let d = 0; d < DIRECTIONS.length; d++)
      for (let r = 1; r <= rayon; r++) places[d * rayon + r - 1] = Math.round(DIRECTIONS[d][1] * r) * large + Math.round(DIRECTIONS[d][0] * r);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        if (!pleins[i]) continue;
        const j = (y + rayon) * large + x + rayon;
        const h0 = h[j];
        let somme = 0;
        for (let k = 0; k < places.length; ) {
          let pente = 0;
          for (let r = 1; r <= rayon; r++, k++) {
            const monte = h[j + places[k]] - h0;
            // Un voisin qui n'est pas plus haut ne cache rien : la plupart. La division n'est que pour les autres.
            if (monte > 0 && monte / r > pente) pente = monte / r;
          }
          if (pente > 0) somme += pente / Math.sqrt(1 + pente * pente);
        }
        sortie[i] = somme / DIRECTIONS.length;
      }
    return sortie;
  });
}

const NEIGES = garde<Float32Array>();
/**
 * La neige qui tient : pour chaque pixel, la neige tombée (de 0 à 1) à partir de laquelle il est couvert ; Infinity s'il ne l'est jamais.
 * Un rebord est un pixel plein dont le voisin du dessus est en retrait d'au moins trois quarts de pixel : un dessus qui regarde le ciel.
 * Il doit être au niveau du mur ou en avant : une étagère derrière une vitrine n'en est pas un.
 * La neige s'y entasse au-dessus, pixel par pixel, d'autant plus haut que le rebord avance (`NEIGE_MAX` au plus),
 * en petits tas : un bruit lisse, à graine, fait varier sa hauteur le long du rebord.
 */
export function neigeDesRebords(carte: CarteDeRelief, profondeur: number, graine = 11): Float32Array {
  return NEIGES(carte, profondeur * 1000 + graine, () => {
    const { largeur: L, hauteur: H, hauteurs, pleins } = carte;
    const seuils = new Float32Array(L * H).fill(Number.POSITIVE_INFINITY);
    const mur = niveauDuMur(carte) - 0.03;
    for (let y = 1; y < H; y++)
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        if (!pleins[i] || !pleins[i - L] || hauteurs[i] < mur) continue;
        const marche = (hauteurs[i] - hauteurs[i - L]) * profondeur;
        if (marche < 0.75) continue;
        // Le tas : plus haut là où le rebord avance, et qui ondule le long du rebord.
        const tas = 0.6 + 0.4 * (0.5 + 0.5 * bruit(x / 5 + y * 0.37, graine));
        const place = Math.min(NEIGE_MAX, Math.round(Math.min(marche, NEIGE_MAX) * tas));
        for (let k = 1; k <= place && y - k >= 0; k++) {
          const j = i - k * L;
          // Le k-ième pixel se couvre quand la neige tombée atteint k pixels sur NEIGE_MAX, un peu plus tôt ou plus tard d'un tas à l'autre.
          const seuil = Math.min(1, Math.max(0.02, (k - 0.6 + 0.5 * (0.5 + 0.5 * bruit(x / 3, graine + 1))) / NEIGE_MAX));
          if (seuil < seuils[j]) seuils[j] = seuil;
        }
      }
    return seuils;
  });
}

/**
 * La parallaxe : le pixel de l'image que l'œil voit vraiment, quand il regarde le point (u, v) du plan du mur (en pixels de l'image)
 * dans la direction (vu, vv), en pixels par pixel d'enfoncement. Ce qui est en retrait du mur (sous `niveauDuMur`) glisse dans le sens
 * du regard, ce qui avance glisse à l'inverse. Trois pas suffisent pour un relief de quelques pixels. Rend l'indice du pixel.
 * `reference` : le niveau du mur (`niveauDuMur`), à donner une fois par face plutôt qu'à chaque pixel.
 */
export function parallaxe(carte: CarteDeRelief, u: number, v: number, vu: number, vv: number, profondeur: number, reference = niveauDuMur(carte)): number {
  const { largeur: L, hauteur: H, hauteurs } = carte;
  let d = (reference - hauteurs[pixelSur(L, H, u, v)]) * profondeur;
  for (let pas = 0; pas < 2; pas++) d = 0.5 * (d + (reference - hauteurs[pixelSur(L, H, u + vu * d, v + vv * d)]) * profondeur);
  return pixelSur(L, H, u + vu * d, v + vv * d);
}

const DEMIS = garde<Float64Array>();
/**
 * La moitié de l'enfoncement de chaque pixel sous le niveau du mur, en pixels de l'image : ce que `parallaxe` recalcule à chaque pas,
 * fait une fois pour toute la carte. La ville s'en sert pour écrire `parallaxe` sur place (src/ville/rendu.ts), au nombre près.
 */
export function demiEnfoncements(carte: CarteDeRelief, profondeur: number): Float64Array {
  return DEMIS(carte, profondeur, () => {
    const mur = niveauDuMur(carte);
    return Float64Array.from(carte.hauteurs, (h) => 0.5 * ((mur - h) * profondeur));
  });
}

/** L'indice du pixel (x, y) d'une image de L × H, ramené dans l'image. */
function pixelSur(L: number, H: number, x: number, y: number): number {
  const sx = x < 0 ? 0 : x >= L ? L - 1 : x | 0;
  const sy = y < 0 ? 0 : y >= H ? H - 1 : y | 0;
  return sy * L + sx;
}

/**
 * Les ombres du relief : la part de la lampe que le relief cache au pixel (x, y) de l'image, de 0 à 1.
 * (du, dv) : la direction de la lampe, en pixels de l'image par pixel de hauteur gagné. On remonte vers elle sur la carte :
 * si un pixel plus haut que le rayon se trouve sur le chemin, il fait de l'ombre (doucement, sur un demi-pixel de hauteur).
 * Plus utilisée dans la ville (voir en tête) ; gardée pour la route.
 */
export function ombreDuRelief(carte: CarteDeRelief, x: number, y: number, du: number, dv: number, profondeur: number): number {
  const { largeur: L, hauteur: H, hauteurs } = carte;
  const etendue = Math.sqrt(du * du + dv * dv);
  if (etendue < 0.15) return 0;
  const pente = etendue > 4 ? 4 / etendue : 1;
  const pu = du * pente;
  const pv = dv * pente;
  const h0 = hauteurs[y * L + x] * profondeur;
  const monte = profondeur - h0;
  // Un pas d'un pixel au plus sur l'image.
  const dk = Math.min(1, 1 / (etendue * pente));
  let retenu = 0;
  for (let k = dk; k <= monte; k += dk) {
    const sx = Math.round(x + pu * k);
    const sy = Math.round(y + pv * k);
    if (sx < 0 || sy < 0 || sx >= L || sy >= H) break;
    const au = hauteurs[sy * L + sx] * profondeur - h0 - k;
    if (au > 0) {
      const r = au * 2;
      if (r >= 1) return 1;
      if (r > retenu) retenu = r;
    }
  }
  return retenu;
}

/** La neige tombée sur les rebords : celle du réglage, ou celle qui s'est entassée depuis `secondes` passées dans la ville. */
export function neigeTombee(reglages: Readonly<ReglagesDuRelief>, secondes: number): number {
  return reglages.neigeTombee ?? Math.min(1, secondes / DUREE_DE_LA_NEIGE);
}
