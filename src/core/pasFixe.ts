/**
 * Fait avancer la logique par pas fixes, quelle que soit la fréquence de l'écran (60, 120, 144 Hz…).
 * Les mêmes entrées donnent donc toujours la même partie : c'est ce qui permet de rejouer
 * une partie enregistrée dans les tests.
 */
export class PasFixe {
  private reste = 0;
  private fini = false;

  /**
   * @param pas durée d'un pas, en secondes.
   * @param maxPas au plus ce nombre de pas par image : après une longue pause (onglet caché),
   *   le jeu repart au lieu de rattraper des minutes de retard.
   */
  constructor(
    private readonly pas: number,
    private readonly maxPas = 5,
  ) {}

  /** Ajoute `dt` secondes et appelle `pas()` autant de fois que nécessaire. Rend le nombre de pas joués. */
  avancer(dt: number, pas: () => void): number {
    if (!(dt > 0) || this.fini) return 0;
    this.reste += dt;
    let n = 0;
    // Petite marge pour les erreurs d'arrondi : 0,02 + 0,02 + 0,02 doit bien faire 3 pas de 0,02.
    while (this.reste + 1e-9 >= this.pas && n < this.maxPas && !this.fini) {
      pas();
      this.reste -= this.pas;
      n++;
    }
    if (n === this.maxPas) this.reste = 0;
    if (this.reste < 0) this.reste = 0;
    return n;
  }

  /**
   * Arrête l'horloge : plus aucun pas, même ceux qui restaient dans cette image. Un écran l'appelle quand il passe
   * la main à un autre (Phaser ne change d'écran qu'à la fin de l'image : sans cela, les pas restants
   * relanceraient la transition).
   */
  arreter(): void {
    this.fini = true;
  }

  /** Vrai une fois l'horloge arrêtée : l'écran est en train de passer la main. */
  get arretee(): boolean {
    return this.fini;
  }

  /** Part de pas entamée (0 à 1), pour lisser l'affichage entre deux pas. */
  get fraction(): number {
    return this.reste / this.pas;
  }
}
