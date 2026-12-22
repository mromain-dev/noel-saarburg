import * as Phaser from 'phaser';
import { audio } from './audio/audio';
import { cadrerLeJeu } from './core/cadrage';
import { garderLEcranAllume } from './core/ecranAllume';
import { TEMPS_DE_L_IMAGE, preparation } from './core/preparation';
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
import { NOYAUX } from './noyaux/noyau';

/**
 * This Old Dream (titre provisoire) : un jeu hommage aux jeux Amiga, pour Pierre.
 */

// Les navigateurs n'autorisent le son qu'après un geste du joueur.
for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown']) {
  window.addEventListener(ev, () => audio.debloquer(), { passive: true, capture: true });
}

// Ni veille ni économiseur d'écran pendant le jeu.
garderLEcranAllume();

// Le moteur calcule chaque pixel lui-même : Phaser n'a qu'une image à poser à l'écran. Le rendu « canvas » la pose
// telle quelle ; le rendu WebGL devait d'abord l'envoyer à la carte graphique à chaque image, ce qui coûte plus cher
// qu'il ne rapporte ici (et bien plus sur un appareil sans accélération). « ?webgl » dans l'adresse le remet, pour comparer.
const adresse = new URLSearchParams(window.location.search);
const rendu = adresse.has('webgl') ? Phaser.AUTO : Phaser.CANVAS;

// « ?sansnoyau » : tout se calcule en TypeScript, sans les noyaux WebAssembly (src/noyaux/), pour comparer sur un vrai téléphone.
if (adresse.has('sansnoyau')) NOYAUX.actifs = false;

const game = new Phaser.Game({
  type: rendu,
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

// Ce qui reste du temps d'une image sert à préparer l'écran suivant (src/core/preparation.ts) : on n'attend pas à l'entrée d'une épreuve.
let debutDeLImage = 0;
game.events.on(Phaser.Core.Events.PRE_STEP, () => {
  debutDeLImage = performance.now();
});
game.events.on(Phaser.Core.Events.POST_RENDER, () => preparation.avancer(debutDeLImage + TEMPS_DE_L_IMAGE));

// Pour les essais automatiques (adresse terminée par ?test).
if (new URLSearchParams(window.location.search).has('test')) Object.assign(window, { __game: game, __audio: audio, __musique: musique });

// La manette à l'écran, dans les bandes noires autour de l'image, pour jouer au doigt (src/input/manetteAEcranPage.ts).
const manette = installerLaManetteAEcran(game);
manette.brancher(cadrerLeJeu(game, { manette: manette.montree, apres: manette.apres }));
