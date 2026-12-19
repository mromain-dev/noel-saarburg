/**
 * Plein écran, sur ordinateur, Android et iPad.
 *
 * Les navigateurs ne l'accordent que pendant un geste du joueur (doigt relevé, touche, clic).
 * Un toucher est lu par le jeu dès que le doigt se pose, trop tôt pour certains navigateurs :
 * une demande refusée est donc gardée, puis exécutée au geste suivant (le doigt qui se relève).
 *
 * L'iPhone ne met pas une page web en plein écran. La seule voie : « Partager », puis
 * « Sur l'écran d'accueil » ; le jeu s'ouvre alors sans les barres du navigateur.
 */

type FsDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type Lockable = ScreenOrientation & { lock?: (orientation: string) => Promise<void> };

const doc = () => document as FsDocument;

/** Vrai si le navigateur sait mettre la page en plein écran (faux sur iPhone, et dans un cadre qui l'interdit). */
export function fullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const d = doc();
  return !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
}

export function isFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const d = doc();
  return !!(d.fullscreenElement || d.webkitFullscreenElement);
}

/** Lancé depuis l'écran d'accueil : le jeu s'affiche déjà sans les barres du navigateur. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)').matches === true
  );
}

/** iPhone dans Safari : on y conseille l'ajout à l'écran d'accueil. */
export function needsHomeScreen(): boolean {
  if (typeof navigator === 'undefined') return false;
  return !fullscreenSupported() && /iPhone|iPod/.test(navigator.userAgent) && !isStandalone();
}

/** Ce qu'une demande refusée voulait : on le retente au prochain geste, seulement si ce n'est pas déjà fait. */
let pending: 'entrer' | 'sortir' | null = null;

async function apply(but: 'entrer' | 'sortir'): Promise<boolean> {
  const d = doc();
  try {
    if (but === 'sortir') {
      if (isFullscreen()) await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.());
      return true;
    }
    if (isFullscreen()) return true;
    const root = document.documentElement as FsElement;
    // La version moderne rend une promesse, refusée hors d'un geste ; l'ancienne version de Safari n'en rend pas.
    if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
    else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
    else return false;
    // Sur Android, l'écran reste ensuite à l'horizontale (ailleurs, la demande est simplement refusée).
    (screen.orientation as Lockable | undefined)?.lock?.('landscape').catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

/** Passe en plein écran, ou en sort. Si le navigateur refuse maintenant, réessaie au prochain geste. */
export function toggleFullscreen(): void {
  if (!fullscreenSupported()) return;
  const but = isFullscreen() ? 'sortir' : 'entrer';
  // Une nouvelle demande remplace l'ancienne.
  pending = null;
  void apply(but).then((ok) => {
    if (!ok) pending = but;
  });
}

if (typeof window !== 'undefined') {
  for (const ev of ['pointerup', 'touchend', 'keyup', 'click']) {
    window.addEventListener(
      ev,
      () => {
        if (!pending) return;
        const but = pending;
        pending = null;
        // Déjà fait entre-temps (par la touche F, par exemple) : rien à retenter.
        if ((but === 'entrer') === isFullscreen()) return;
        void apply(but);
      },
      { capture: true },
    );
  }
}
