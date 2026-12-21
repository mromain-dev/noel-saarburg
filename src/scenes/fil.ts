import type * as Phaser from 'phaser';
import { type Halte, etapeDeLaRoute, finirJusqua, halteEnCours, sauter, suivante } from '../jeu/progression';
import { garder, reprendre } from '../jeu/sauvegarde';
import { jeuDe } from '../notice/notice';

/**
 * Le fil branché sur les écrans (PLAN_FIL.md, lot 1). Le seul endroit qui sait quel écran joue quelle halte.
 * Une halte à null n'a pas encore son écran : le fil la saute, sans disquette.
 * Une épreuve qui a son écran ajoute ici sa ligne, et rien d'autre.
 */
export const SCENES: Readonly<Record<Halte, string | null>> = {
  ville: 'ville',
  // S1, l'arrivée (PLAN_NARRATION.md, lot P2) : jouée par SequenceScene entre la ville et la route.
  chambre: 'sequence',
  'route-1': 'route',
  relais: null,
  'route-2': 'route',
  chalet: null,
  'route-3': 'route',
  etangs: 'etangs',
  'route-4': 'route',
  plaine: 'plaine',
  'route-5': 'route',
  evasion: 'evasion',
  parc: null,
  // S8, la fin entière (PLAN_NARRATION.md, lot P4) : inclut la seconde lettre (src/fin/) puis mène au générique.
  fin: 'sequence',
};

/** Cette halte a-t-elle son écran ? */
export function existe(halte: Halte): boolean {
  return SCENES[halte] !== null;
}

/**
 * Démarre une halte du fil. Une épreuve qui a sa notice (src/notice/, docs/notice.md) la montre d'abord :
 * la notice lance ensuite l'épreuve, par `lancerLEpreuve`. Une épreuve ouverte par son adresse, ou reprise après
 * une défaite, ne passe pas par ici : elle n'a pas de notice.
 */
export function lancer(scene: Phaser.Scene, halte: Halte): void {
  if (jeuDe(halte) !== null) scene.scene.start('notice', { halte });
  else lancerLEpreuve(scene, halte);
}

/** Démarre l'écran d'une halte, sans notice. Pour la route : l'étape voulue, une seule (le lot 2 s'y arrêtera). */
export function lancerLEpreuve(scene: Phaser.Scene, halte: Halte): void {
  const etape = etapeDeLaRoute(halte);
  if (etape !== null) scene.scene.start('route', { etape, uneSeule: true });
  else if (halte === 'chambre') scene.scene.start('sequence', { nom: 'arrivee', halte: 'chambre' });
  else if (halte === 'fin') scene.scene.start('sequence', { nom: 'fin', suite: 'generique' });
  else scene.scene.start(SCENES[halte] ?? 'hub');
}

/**
 * Une halte vient d'être finie : la partie avance (en sautant ce qui n'a pas d'écran), elle est gardée,
 * puis le passage mène à la halte suivante. La route courue d'une traite finit toutes ses étapes.
 */
export function halteFinie(scene: Phaser.Scene, halte: Halte, capture?: Uint8ClampedArray): void {
  const avant = reprendre();
  const apres = finirJusqua(avant, halte, existe);
  if (apres.rang !== avant.rang) garder(apres);
  scene.scene.start('passage', { de: halte, vers: suivante(halte, existe), capture });
}

/** CONTINUER, à l'écran titre : reprend la partie gardée, à la première halte qui a son écran. */
export function continuer(scene: Phaser.Scene): void {
  lancer(scene, halteEnCours(sauter(reprendre(), existe)));
}
