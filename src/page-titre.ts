import * as Phaser from 'phaser';
import { audio } from './audio/audio';
import { musique } from './audio/music';
import { H, W } from './config';
import { cadrerLeJeu } from './core/cadrage';
import { TitreScene } from './scenes/TitreScene';
import nebuleuse from '../assets/titre/nebuleuse.png';

/**
 * La séquence titre du studio, Infinite Mega Stars, sur une page à part (titre.html) : le logo animé et le thème,
 * à reprendre au début de chaque jeu du studio (docs/titre.md).
 */

const LETTRES = import.meta.glob<string>('../assets/titre/lettre-*.png', { eager: true, import: 'default' });

for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown']) {
  window.addEventListener(ev, () => audio.debloquer(), { passive: true, capture: true });
}

/** Charge la nébuleuse et les lettres, puis passe à la séquence. */
class ChargementDuTitre extends Phaser.Scene {
  constructor() {
    super('chargement-titre');
  }

  preload(): void {
    this.load.image('titre-nebuleuse', nebuleuse);
    for (const [chemin, url] of Object.entries(LETTRES)) this.load.image(`titre-${chemin.split('/').pop()}`, url);
  }

  create(): void {
    this.scene.start('titre');
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#02030c',
  pixelArt: true,
  banner: false,
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.CENTER_BOTH, autoRound: false },
  input: { activePointers: 3 },
  scene: [ChargementDuTitre, TitreScene],
});

if (new URLSearchParams(window.location.search).has('test')) Object.assign(window, { __game: game, __audio: audio, __musique: musique });

cadrerLeJeu(game);
