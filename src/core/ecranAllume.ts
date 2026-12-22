/**
 * L'écran reste allumé pendant tout le jeu : ni veille, ni économiseur d'écran, même pendant une séquence qu'on regarde
 * sans rien toucher, ou à la manette (que le téléphone ne compte pas comme un geste).
 *
 * Le navigateur reprend cette permission dès que la page se cache : on la redemande au retour. Il peut aussi la refuser
 * (batterie faible, pas encore de geste) : on la redemande au geste suivant. Un navigateur qui ne connaît pas cette
 * demande garde sa veille ordinaire, sans erreur.
 */

/** Ce que le navigateur prête : un verrou, qu'il peut reprendre. */
interface Verrou {
  addEventListener(type: 'release', suite: () => void): void;
}
export interface Veilleur {
  request(type: 'screen'): Promise<Verrou>;
}

const GESTES = ['pointerup', 'touchend', 'click', 'keydown'] as const;

export function garderLEcranAllume(
  veilleur: Veilleur | undefined = (navigator as { wakeLock?: Veilleur }).wakeLock,
  page: Pick<Document, 'visibilityState' | 'addEventListener'> = document,
): void {
  if (!veilleur) return;
  let tenu = false;
  let demande = false;
  const demander = async () => {
    if (tenu || demande || page.visibilityState !== 'visible') return;
    demande = true;
    try {
      const verrou = await veilleur.request('screen');
      tenu = true;
      verrou.addEventListener('release', () => (tenu = false));
    } catch {
      // Refusé : le prochain geste redemande.
    }
    demande = false;
  };
  page.addEventListener('visibilitychange', () => void demander());
  for (const geste of GESTES) page.addEventListener(geste, () => void demander(), { capture: true, passive: true });
  void demander();
}
