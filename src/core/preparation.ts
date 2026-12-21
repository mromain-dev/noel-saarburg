/**
 * Préparer l'écran suivant pendant l'écran d'avant, sans que rien ne se voie.
 *
 * Entrer dans un écran demande du calcul : lire ses images, tirer leur relief, peindre ses fonds. Fait d'un bloc, ce calcul
 * gèle le jeu : jusqu'à une seconde et demie pour la ville sur un petit téléphone. Sur l'Amiga, on travaillait pendant que le
 * faisceau de l'écran remontait. Ici, on travaille dans ce qui reste de chaque image d'un écran calme (la notice, la montée,
 * l'écran titre) : une tranche, puis on rend la main.
 *
 * Un travail est un générateur : il fait un morceau, puis `yield`, autant de fois qu'il veut, et rend son résultat à la fin.
 * Couper le travail ne change rien à ce qu'il donne : l'écran reçoit la même chose, calculée plus tôt.
 * Si l'écran s'ouvre avant la fin, `recolter` finit ce qui manque ; s'il n'a rien été annoncé, il fait tout, comme avant.
 */

/** Un travail qui se fait par morceaux. */
export type Travail<T> = Generator<void, T>;

/** Fait un travail jusqu'au bout, d'un trait. */
export function dUnTrait<T>(travail: Travail<T>): T {
  let r = travail.next();
  while (!r.done) r = travail.next();
  return r.value;
}

/** Le temps, depuis le début d'une image, après lequel on ne commence plus de morceau, en millisecondes : à 60 images par seconde, elle en a 16,7. */
export const TEMPS_DE_L_IMAGE = 10;

export class Preparation {
  private cle: string | null = null;
  private travail: Travail<unknown> | null = null;
  private pret: { valeur: unknown } | null = null;

  constructor(private readonly maintenant: () => number = () => performance.now()) {}

  /** L'écran `cle` viendra sans doute ensuite. Un seul à la fois : le dernier annoncé remplace l'autre. Déjà annoncé, il continue. */
  annoncer(cle: string, faire: () => Travail<unknown>): void {
    if (this.cle === cle) return;
    this.oublier();
    this.cle = cle;
    this.travail = faire();
  }

  /** Travaille jusqu'à l'heure dite, morceau par morceau. Le dernier morceau commencé se finit : il peut dépasser un peu. */
  avancer(jusqua: number): void {
    while (this.travail && this.maintenant() < jusqua) {
      try {
        const r = this.travail.next();
        if (r.done) {
          this.pret = { valeur: r.value };
          this.travail = null;
        }
      } catch {
        // Un travail qui échoue ici ne casse pas l'écran calme : l'écran suivant refera tout lui-même, et dira pourquoi.
        this.oublier();
      }
    }
  }

  /** Ce que l'écran `cle` attend : prêt, à finir, ou à faire en entier. Donné une seule fois : revenir à cet écran repart de zéro. */
  recolter<T>(cle: string, faire: () => Travail<T>): T {
    const { travail, pret } = this;
    const pourMoi = this.cle === cle;
    this.oublier();
    if (pourMoi && pret) return pret.valeur as T;
    if (pourMoi && travail) return dUnTrait(travail as Travail<T>);
    return dUnTrait(faire());
  }

  /** Laisse tomber ce qui était annoncé. */
  oublier(): void {
    this.cle = null;
    this.travail = null;
    this.pret = null;
  }

  /** Reste-t-il quelque chose à faire ? */
  get occupee(): boolean {
    return this.travail !== null;
  }
}

/** Celle du jeu : `src/main.ts` la fait avancer à la fin de chaque image, les écrans l'annoncent et la récoltent (src/scenes/preparer.ts). */
export const preparation = new Preparation();
