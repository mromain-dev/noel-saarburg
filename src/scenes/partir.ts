import type * as Phaser from 'phaser';
import type { PasFixe } from '../core/pasFixe';

/**
 * Passe à l'écran `cle`, une seule fois. Phaser ne change d'écran qu'à la fin de l'image, et une image peut jouer
 * plusieurs pas fixes : l'horloge s'arrête donc ici, et un second départ (un appui et la fin du temps dans la même
 * image) ne part plus.
 */
export function partir(scene: Phaser.Scene, horloge: PasFixe, cle: string, donnees?: object): void {
  if (horloge.arretee) return;
  horloge.arreter();
  scene.scene.start(cle, donnees);
}
