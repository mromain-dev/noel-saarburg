import type * as Phaser from 'phaser';
import { type Travail, preparation } from '../core/preparation';
import { prechauffer } from './effets3d';

/** Un écran qui sait préparer d'avance ce qui lui demande du calcul (src/core/preparation.ts). */
interface EcranPreparable extends Phaser.Scene {
  preparer?(): Travail<unknown>;
}

/**
 * L'écran `cle` viendra sans doute ensuite : son calcul se fait dès maintenant, dans le temps qui reste à chaque image.
 * À appeler dans le `create()` d'un écran calme. Un écran qui ne sait rien préparer s'ouvre comme avant.
 */
export function annoncerLEcran(scene: Phaser.Scene, cle: string | null): void {
  prechauffer(cle);
  const ecran = cle === null ? null : (scene.scene.get(cle) as EcranPreparable | null);
  if (cle === null || !ecran?.preparer) return;
  preparation.annoncer(cle, () => ecran.preparer!());
}
