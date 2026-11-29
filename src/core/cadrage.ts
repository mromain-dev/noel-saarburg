import * as Phaser from 'phaser';
import { H, W } from '../config';

/**
 * Agrandissement par un nombre entier de pixels de l'écran : chaque pixel du jeu devient un carré net
 * de 2 × 2, 3 × 3, 4 × 4… pixels réels, sans pixels plus gros que d'autres.
 * Sur un écran trop petit pour cela, on se contente de remplir l'écran.
 * Commun à toutes les pages (le jeu, la séquence titre du studio).
 */
export function cadrerLeJeu(game: Phaser.Game): void {
  const cadrer = () => {
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    const dpr = window.devicePixelRatio || 1;
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const entier = Math.floor(Math.min((vw * dpr) / W, (vh * dpr) / H));
    const zoom = entier >= 2 ? entier / dpr : Math.min(vw / W, vh / H);
    game.scale.setZoom(zoom);
    game.scale.refresh();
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
}
