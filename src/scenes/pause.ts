import * as Phaser from 'phaser';
import { audio } from '../audio/audio';
import { pollPads } from '../input/gamepad';
import { type DonneesDeLaPause, TOUCHES_DE_LA_PAUSE } from './PauseScene';

/**
 * Branche la pause sur une épreuve : Échap ou P au clavier, Start sur la manette, le bouton pause de la manette à l'écran,
 * ou la page qui se cache (un appel, une autre appli) la mettent en pause, et l'écran de la pause passe devant (PauseScene).
 * `peutPauser` : faux quand la pause n'a pas de sens (la défaite, la fin qui se joue déjà).
 * À appeler dans le `create()` de l'épreuve.
 */
export function brancherLaPause(scene: Phaser.Scene, peutPauser: () => boolean = () => true): void {
  let demande = false;
  // Un Start encore tenu en arrivant (ou en revenant de la pause) ne compte qu'une fois relâché.
  let startAvant = true;

  const ouvrir = () => {
    demande = false;
    if (!scene.scene.isActive() || !peutPauser()) return;
    audio.mettreEnPause(true);
    const donnees: DonneesDeLaPause = { reprendre: scene.scene.key };
    scene.scene.launch('pause', donnees);
    scene.scene.bringToTop('pause');
    scene.scene.pause();
  };
  const touche = (e: KeyboardEvent) => {
    if (e.repeat || !TOUCHES_DE_LA_PAUSE.includes(e.code) || !scene.scene.isActive()) return;
    e.preventDefault();
    demande = true;
  };
  // La page se cache : le jeu attend qu'on revienne, en pause.
  const cachee = () => {
    if (document.hidden) ouvrir();
  };
  const chaqueImage = () => {
    const start = pollPads().start;
    if (start && !startAvant) demande = true;
    startAvant = start;
    if (demande) ouvrir();
  };
  const reprise = () => {
    demande = false;
    startAvant = true;
  };
  const E = Phaser.Scenes.Events;
  window.addEventListener('keydown', touche);
  document.addEventListener('visibilitychange', cachee);
  scene.events.on(E.UPDATE, chaqueImage);
  scene.events.on(E.RESUME, reprise);
  scene.events.once(E.SHUTDOWN, () => {
    window.removeEventListener('keydown', touche);
    document.removeEventListener('visibilitychange', cachee);
    scene.events.off(E.UPDATE, chaqueImage);
    scene.events.off(E.RESUME, reprise);
  });
}
