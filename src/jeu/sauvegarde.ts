/**
 * La partie gardée dans le navigateur. Sans Phaser. Tout est protégé : sans stockage (fenêtre privée),
 * ou avec un stockage qui refuse ou qui rend n'importe quoi, le jeu marche, sans rien garder.
 */
import { depuisLeTexte, enTexte, partieNeuve, type Progression } from './progression';

/** Ce qu'on demande au stockage : celui du navigateur, ou un faux pour les tests. */
export type Coffre = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const CLE = 'this-old-dream:partie';

function coffreDuNavigateur(): Coffre | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Garde la partie. Rend false si rien n'a pu être gardé. */
export function garder(progression: Progression, coffre: Coffre | null = coffreDuNavigateur()): boolean {
  try {
    if (!coffre) return false;
    coffre.setItem(CLE, enTexte(progression));
    return true;
  } catch {
    return false;
  }
}

/** La partie gardée, ou une partie neuve. */
export function reprendre(coffre: Coffre | null = coffreDuNavigateur()): Progression {
  try {
    return depuisLeTexte(coffre?.getItem(CLE));
  } catch {
    return partieNeuve();
  }
}

/** Y a-t-il une partie commencée à reprendre ? L'écran titre n'offre CONTINUER que dans ce cas. */
export function partieCommencee(coffre: Coffre | null = coffreDuNavigateur()): boolean {
  return reprendre(coffre).rang > 0;
}

/** Oublie la partie gardée. */
export function effacer(coffre: Coffre | null = coffreDuNavigateur()): void {
  try {
    coffre?.removeItem(CLE);
  } catch {
    // Rien à faire : il n'y avait rien à effacer.
  }
}
