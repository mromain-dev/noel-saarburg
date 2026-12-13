import type * as Phaser from 'phaser';
import { FIL, type Halte, epreuveDe, etapeDeLaRoute, finirJusqua, halteEnCours, jeuFini, sauter, suivante } from '../jeu/progression';
import { garder, reprendre } from '../jeu/sauvegarde';

/**
 * Le fil branché sur les écrans (PLAN_FIL.md, lot 1). Le seul endroit qui sait quel écran joue quelle halte.
 * Une halte à null n'a pas encore son écran : le fil la saute, sans disquette.
 * Une épreuve qui a son écran ajoute ici sa ligne, et rien d'autre.
 */
export const SCENES: Readonly<Record<Halte, string | null>> = {
  ville: 'ville',
  // La chambre d'enfant, dessinée par code (src/hub/).
  chambre: 'chambre',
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
  // Tant que la fin n'existe pas : l'écran « À suivre ».
  fin: 'hub',
};

/** Cette halte a-t-elle son écran ? */
export function existe(halte: Halte): boolean {
  return SCENES[halte] !== null;
}

/**
 * Démarre l'écran d'une halte. Pour la route : l'étape voulue, une seule ; `entiere` : les cinq d'affilée
 * (le poste, une fois le jeu fini).
 */
export function lancer(scene: Phaser.Scene, halte: Halte, entiere = false): void {
  const etape = etapeDeLaRoute(halte);
  if (etape !== null) scene.scene.start('route', { etape, uneSeule: !entiere });
  else scene.scene.start(SCENES[halte] ?? 'hub');
}

/**
 * Une halte vient d'être finie : la partie avance (en sautant ce qui n'a pas d'écran), elle est gardée,
 * puis le passage mène à la halte suivante. La route courue d'une traite finit toutes ses étapes.
 * Le jeu fini, une halte rejouée ramène à la chambre.
 */
export function halteFinie(scene: Phaser.Scene, halte: Halte): void {
  const avant = reprendre();
  if (jeuFini(avant) && existe('chambre')) {
    scene.scene.start('chambre');
    return;
  }
  const apres = finirJusqua(avant, halte, existe);
  if (apres.rang !== avant.rang) garder(apres);
  scene.scene.start('passage', { de: halte, vers: suivante(halte, existe) });
}

/**
 * CONTINUER, à l'écran titre : reprend la partie gardée. Passé la ville, on revient par la chambre : le poste y
 * reprend le fil où on l'a laissé.
 */
export function continuer(scene: Phaser.Scene): void {
  const halte = halteEnCours(sauter(reprendre(), existe));
  if (halte !== 'ville' && existe('chambre')) scene.scene.start('chambre');
  else lancer(scene, halte);
}

/**
 * On quitte la chambre pour une halte (src/hub/etat.ts). Pendant le jeu, c'est la halte en cours : la chambre elle-même
 * à l'arrivée (elle est finie, le fil avance), une épreuve (sa disquette d'abord), ou une étape de la route.
 * Le jeu fini, on rejoue ce que le jouet ouvre ; le poste, la route entière.
 */
export function partirDeLaChambre(scene: Phaser.Scene, halte: Halte): void {
  if (jeuFini(reprendre())) lancer(scene, halte, true);
  else if (halte === 'chambre') halteFinie(scene, 'chambre');
  else if (epreuveDe(halte)) scene.scene.start('passage', { de: FIL[FIL.indexOf(halte) - 1], vers: halte });
  else lancer(scene, halte);
}
