import * as Phaser from 'phaser';
import { audio } from './audio/audio';
import { musique } from './audio/music';
import { H, W } from './config';
import { BootScene } from './scenes/BootScene';
import { BouteilleScene } from './scenes/BouteilleScene';
import { DisquetteScene } from './scenes/DisquetteScene';
import { MarcheScene } from './scenes/MarcheScene';
import { MonteeScene } from './scenes/MonteeScene';
import { OuvertureScene } from './scenes/OuvertureScene';
import { StudioScene } from './scenes/StudioScene';

/**
 * This Old Dream (titre provisoire) : un jeu hommage aux jeux Amiga, pour Pierre.
 */

// Les navigateurs n'autorisent le son qu'après un geste du joueur.
for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown']) {
  window.addEventListener(ev, () => audio.debloquer(), { passive: true, capture: true });
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  // Le canevas a la taille de l'image Amiga ; l'agrandissement est fait par le navigateur, sans lissage.
  width: W,
  height: H,
  backgroundColor: '#000011',
  pixelArt: true,
  banner: false,
  scale: {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    autoRound: false,
  },
  input: {
    activePointers: 3,
  },
  scene: [BootScene, DisquetteScene, StudioScene, MarcheScene, MonteeScene, OuvertureScene, BouteilleScene],
});

// Pour les essais automatiques (adresse terminée par ?test).
if (new URLSearchParams(window.location.search).has('test')) Object.assign(window, { __game: game, __audio: audio, __musique: musique });

/**
 * Agrandissement par un nombre entier de pixels de l'écran : chaque pixel du jeu devient un carré net
 * de 2 × 2, 3 × 3, 4 × 4… pixels réels, sans pixels plus gros que d'autres.
 * Sur un écran trop petit pour cela, on se contente de remplir l'écran.
 */
function cadrer(): void {
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  const dpr = window.devicePixelRatio || 1;
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const entier = Math.floor(Math.min((vw * dpr) / W, (vh * dpr) / H));
  const zoom = entier >= 2 ? entier / dpr : Math.min(vw / W, vh / H);
  game.scale.setZoom(zoom);
  game.scale.refresh();
}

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
