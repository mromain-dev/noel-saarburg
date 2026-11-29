import * as Phaser from 'phaser';
import { audio } from './audio/audio';
import { cadrerLeJeu } from './core/cadrage';
import { musique } from './audio/music';
import { H, W } from './config';
import { BootScene } from './scenes/BootScene';
import { BouteilleScene } from './scenes/BouteilleScene';
import { DisquetteScene } from './scenes/DisquetteScene';
import { MarcheScene } from './scenes/MarcheScene';
import { MonteeScene } from './scenes/MonteeScene';
import { OuvertureScene } from './scenes/OuvertureScene';
import { StudioScene } from './scenes/StudioScene';
import { VilleScene } from './scenes/VilleScene';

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
  scene: [BootScene, DisquetteScene, StudioScene, MarcheScene, MonteeScene, OuvertureScene, BouteilleScene, VilleScene],
});

// Pour les essais automatiques (adresse terminée par ?test).
if (new URLSearchParams(window.location.search).has('test')) Object.assign(window, { __game: game, __audio: audio, __musique: musique });

cadrerLeJeu(game);
