/**
 * Décide, à chaque image de l'écran, s'il faut redessiner le jeu.
 *
 * La logique avance par pas de 1/50 de seconde (`PasFixe`). L'écran, lui, bat à 60, 90, 120 ou 144 images par seconde.
 * Une image de l'écran où aucun pas n'a été joué montrerait la même image du jeu : la recalculer ne sert à rien.
 * Sur un écran à 120 Hz, c'est plus d'une image sur deux : le jeu coûtait deux fois trop cher pour rien.
 *
 * - Un écran qui ne glisse pas entre deux pas (une séquence, un menu) ne se redessine que si un pas a été joué :
 *   l'image aurait été la même, au pixel près.
 * - Un écran qui glisse entre deux pas (`lisse` : la route, la ville) se redessine aussi sans pas joué, pour rester
 *   fluide, mais seulement s'il en a le temps : si la dernière image date de 15 ms au moins (un écran à 60 Hz, comme avant),
 *   ou si le dessin est assez léger pour tenir largement dans une image de l'écran (un écran rapide, un jeu léger).
 */
export class Cadence {
  private premiere = true;
  /** Le temps passé depuis la dernière image dessinée, en millisecondes. */
  private depuis = 0;
  /** Le coût moyen d'un dessin, en millisecondes. */
  private cout = 0;

  /** Sans image depuis ce temps, un écran lissé se redessine même sans pas joué (un écran à 60 Hz : 16,7 ms). */
  static readonly ATTENTE = 15;
  /** Un dessin qui prend moins que cette part d'une image de l'écran peut se refaire à chaque image. */
  static readonly PART = 1 / 3;

  constructor(
    /** L'écran glisse entre deux pas (il se sert de `PasFixe.fraction`). */
    private readonly lisse = false,
    private readonly maintenant: () => number = () => performance.now(),
  ) {}

  /** Faut-il dessiner cette image ? `pas` : les pas joués pendant cette image de l'écran ; `delta` : sa durée, en millisecondes. */
  faut(pas: number, delta: number): boolean {
    if (this.premiere) return true;
    this.depuis += delta;
    if (pas > 0) return true;
    if (!this.lisse) return false;
    return this.depuis >= Cadence.ATTENTE || this.cout < delta * Cadence.PART;
  }

  /** Dessine si c'est utile. Rend vrai si l'image a été dessinée. */
  image(pas: number, delta: number, dessiner: () => void): boolean {
    if (!this.faut(pas, delta)) return false;
    const t0 = this.maintenant();
    dessiner();
    const cout = this.maintenant() - t0;
    this.cout = this.premiere ? cout : this.cout * 0.9 + cout * 0.1;
    this.premiere = false;
    this.depuis = 0;
    return true;
  }

  /** La prochaine image sera dessinée quoi qu'il arrive (l'écran vient de changer hors d'un pas). */
  forcer(): void {
    this.premiere = true;
  }
}
