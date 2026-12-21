import * as Phaser from 'phaser';
import { audio } from './audio/audio';
import { cadrerLeJeu } from './core/cadrage';
import { installerLaManetteAEcran } from './input/manetteAEcranPage';
import { musique } from './audio/music';
import { H, W } from './config';
import { BootScene } from './scenes/BootScene';
import { BouteilleScene } from './scenes/BouteilleScene';
import { GuruScene } from './scenes/GuruScene';
import { MarcheScene } from './scenes/MarcheScene';
import { MenuScene } from './scenes/MenuScene';
import { MonteeScene } from './scenes/MonteeScene';
import { OuvertureScene } from './scenes/OuvertureScene';
import { TitreScene } from './scenes/TitreScene';
import { VilleScene } from './scenes/VilleScene';
import { HubScene } from './scenes/HubScene';
import { RouteScene } from './scenes/RouteScene';
import { EtangsScene } from './scenes/EtangsScene';
import { PassageScene } from './scenes/PassageScene';
import { PlaineScene } from './scenes/PlaineScene';
import { EvasionScene } from './scenes/EvasionScene';
import { LettreScene } from './scenes/LettreScene';
import { SequenceScene } from './scenes/SequenceScene';
import { GeneriqueScene } from './scenes/GeneriqueScene';
import { PauseScene } from './scenes/PauseScene';
import { NoticeScene } from './scenes/NoticeScene';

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
  scene: [BootScene, TitreScene, MarcheScene, MonteeScene, OuvertureScene, MenuScene, BouteilleScene, VilleScene, RouteScene, EtangsScene, PlaineScene, EvasionScene, GuruScene, HubScene, PassageScene, NoticeScene, SequenceScene, LettreScene, GeneriqueScene, PauseScene],
});

// Pour les essais automatiques (adresse terminée par ?test).
if (new URLSearchParams(window.location.search).has('test')) Object.assign(window, { __game: game, __audio: audio, __musique: musique });

// La manette à l'écran, dans les bandes noires autour de l'image, pour jouer au doigt (src/input/manetteAEcranPage.ts).
const manette = installerLaManetteAEcran(game);
manette.brancher(cadrerLeJeu(game, { manette: manette.montree, apres: manette.apres }));
