import * as Phaser from 'phaser';
import { type PlaceDeLaManette, choisirLeCadre } from './cadre';

/**
 * Agrandissement par un nombre entier de pixels de l'écran : chaque pixel du jeu devient un carré net
 * de 2 × 2, 3 × 3, 4 × 4… pixels réels, sans pixels plus gros que d'autres.
 * Sur un écran trop petit pour cela, on se contente de remplir l'écran.
 * Commun à toutes les pages (le jeu, la séquence titre du studio). Les calculs sont dans src/core/cadre.ts (testés).
 *
 * Quand la manette à l'écran est montrée (`manette`), l'image laisse de la place à côté d'elle ou dessous ;
 * `apres` est appelé une fois l'image posée, pour placer la manette autour. Rend de quoi recadrer tout de suite.
 */
export function cadrerLeJeu(game: Phaser.Game, options: { manette?: () => boolean; apres?: (place: PlaceDeLaManette | null) => void } = {}): () => void {
  const cadrer = () => {
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    const dpr = window.devicePixelRatio || 1;
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const cadre = choisirLeCadre(vw, vh, dpr, options.manette?.() ?? false);
    // L'image se centre dans ce qui reste au-dessus de la manette, quand elle est dessous.
    const parent = game.canvas?.parentElement;
    if (parent) parent.style.height = cadre.hauteur < vh ? `${cadre.hauteur}px` : '100%';
    game.scale.setZoom(cadre.zoom);
    game.scale.refresh();
    options.apres?.(cadre.place);
  };
  const cadrerBientot = () => {
    cadrer();
    for (const ms of [120, 400, 900]) window.setTimeout(cadrer, ms);
  };
  for (const ev of ['resize', 'orientationchange']) window.addEventListener(ev, cadrerBientot);
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, cadrerBientot);
  window.visualViewport?.addEventListener('resize', cadrerBientot);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) cadrerBientot();
  });
  game.events.once(Phaser.Core.Events.READY, cadrerBientot);
  return cadrerBientot;
}
