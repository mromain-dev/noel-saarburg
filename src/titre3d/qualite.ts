/**
 * La fluidité avant tout : si la puce graphique ne tient pas la cadence, la scène se calcule un peu plus petite,
 * et l'image finale reste à la taille de l'écran. Sans WebGPU ici, tout se teste.
 */
export class Qualite {
  /** Les parts possibles de la définition de l'écran, de la plus fine à la plus légère. */
  static readonly ECHELLES = [0.72, 0.62, 0.53, 0.45, 0.38];
  private intervalles: number[] = [];
  private travail = 0;
  /** Les images qui suivent un changement ne comptent pas. */
  private garde = 20;

  constructor(private cran = 0) {}

  get echelle(): number {
    return Qualite.ECHELLES[this.cran];
  }

  /** Avant le départ : `ms` est la durée mesurée d'une image lourde. Rend `true` s'il faut mesurer encore, un cran plus bas. */
  etalonner(ms: number): boolean {
    const dernier = Qualite.ECHELLES.length - 1;
    if (ms < 14 || this.cran === dernier) return false;
    this.cran = ms > 50 ? dernier : this.cran + 1;
    return true;
  }

  /** Le temps que la puce a mis pour une image, en millisecondes, quand on le connaît. */
  mesurer(ms: number): void {
    this.travail += (ms - this.travail) * 0.15;
  }

  /** L'écart entre deux images, en millisecondes. Rend `true` si l'échelle vient de changer. */
  image(ecart: number): boolean {
    if (this.garde > 0) {
      this.garde--;
      return false;
    }
    // Un arrêt franc (onglet caché, appel) ne dit rien de la puce.
    if (ecart > 250) return false;
    this.intervalles.push(ecart);
    if (this.intervalles.length < 24) return false;
    const milieu = this.intervalles.sort((a, b) => a - b)[14];
    this.intervalles = [];
    // En mode économie d'énergie, l'iPhone bride les pages à 30 images par seconde : la puce, elle, a fini depuis longtemps.
    const debordee = milieu > 18.5 && this.travail > milieu * 0.6;
    if (!debordee || this.cran === Qualite.ECHELLES.length - 1) return false;
    this.cran++;
    this.garde = 20;
    return true;
  }
}
