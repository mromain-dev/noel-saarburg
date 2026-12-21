import { CELL_W } from '../gfx/glyphs';
import { H, W } from '../config';

/**
 * La pause, sans Phaser (testée) : le menu qui s'ouvre par-dessus une épreuve figée, ses deux choix,
 * où ils se posent, et le temps des fondus. L'écran : src/scenes/PauseScene.ts ; l'image : ./rendu.ts.
 *
 * Le jeu s'arrête, la neige continue de tomber devant. CONTINUER rend la main là où on l'avait laissée ;
 * ÉCRAN TITRE éteint l'image au noir et ramène à l'écran titre (la partie gardée y attend, sous CONTINUER).
 */

export type ChoixDeLaPause = 'continuer' | 'titre';

export const CHOIX_DE_LA_PAUSE: readonly { choix: ChoixDeLaPause; texte: string }[] = [
  { choix: 'continuer', texte: 'CONTINUER' },
  { choix: 'titre', texte: 'ÉCRAN TITRE' },
];

/** Le temps, en pas de 1/50 de seconde. */
export const DUREES_DE_LA_PAUSE = {
  /** Les premiers pas, aucun geste ne compte : l'appui qui a ouvert la pause ne la referme pas. */
  garde: 10,
  /** Le voile qui descend sur le jeu. */
  entree: 8,
  /** Le voile qui se lève, quand on continue. */
  retour: 6,
  /** L'image qui s'éteint au noir, vers l'écran titre. */
  versLeTitre: 40,
} as const;

export interface EtatDeLaPause {
  /** Les pas depuis l'ouverture. */
  pas: number;
  /** Le choix éclairé, dans CHOIX_DE_LA_PAUSE. */
  selection: number;
  /** Le choix pris, ou null tant qu'on n'a rien pris. */
  sortie: ChoixDeLaPause | null;
  /** Les pas depuis que le choix est pris. */
  pasDeSortie: number;
}

export function pauseNeuve(): EtatDeLaPause {
  return { pas: 0, selection: 0, sortie: null, pasDeSortie: 0 };
}

/**
 * Ce que fait le joueur à ce pas : monter ou descendre dans la liste, prendre le choix éclairé, refermer la pause
 * (Échap, P, Start, le bouton du retour), ou montrer un choix (la souris dessus : `{ montre }`) ou le prendre (le doigt : `{ prend }`).
 */
export type GesteDeLaPause = 'precedent' | 'suivant' | 'valider' | 'retour' | { montre: number } | { prend: number };

export type EvenementDeLaPause = 'bouge' | 'pris' | null;

/**
 * Un pas de la pause. `lache` : plus rien n'est tenu (ni touche, ni bouton, ni doigt). On ne rend la main au jeu
 * qu'à ce moment-là : un bouton encore tenu partirait sinon dans le jeu, comme un appui.
 */
export function avancerLaPause(e: EtatDeLaPause, geste: GesteDeLaPause | null, lache = true): EvenementDeLaPause {
  e.pas++;
  if (e.sortie !== null) {
    // Le voile ne finit de se lever que les mains libres ; le noir, lui, va jusqu'au bout.
    if (e.sortie === 'titre' || e.pasDeSortie < DUREES_DE_LA_PAUSE.retour || lache) e.pasDeSortie++;
    return null;
  }
  if (geste === null || e.pas <= DUREES_DE_LA_PAUSE.garde) return null;
  const n = CHOIX_DE_LA_PAUSE.length;
  if (geste === 'precedent' || geste === 'suivant') {
    e.selection = (e.selection + (geste === 'suivant' ? 1 : n - 1)) % n;
    return 'bouge';
  }
  if (geste === 'retour') return prendre(e, 0);
  if (geste === 'valider') return prendre(e, e.selection);
  if ('montre' in geste) {
    if (geste.montre < 0 || geste.montre >= n || geste.montre === e.selection) return null;
    e.selection = geste.montre;
    return 'bouge';
  }
  if (geste.prend < 0 || geste.prend >= n) return null;
  return prendre(e, geste.prend);
}

function prendre(e: EtatDeLaPause, i: number): EvenementDeLaPause {
  e.selection = i;
  e.sortie = CHOIX_DE_LA_PAUSE[i].choix;
  e.pasDeSortie = 0;
  return 'pris';
}

/** La pause est finie : l'écran rend la main au jeu (CONTINUER) ou passe à l'écran titre. */
export function pauseFinie(e: EtatDeLaPause): boolean {
  if (e.sortie === 'continuer') return e.pasDeSortie > DUREES_DE_LA_PAUSE.retour;
  if (e.sortie === 'titre') return e.pasDeSortie >= DUREES_DE_LA_PAUSE.versLeTitre;
  return false;
}

/** Combien le voile et le menu sont là, de 0 à 1 : ils arrivent, puis s'en vont quand on continue. */
export function presence(e: EtatDeLaPause): number {
  const arrivee = Math.min(1, e.pas / DUREES_DE_LA_PAUSE.entree);
  if (e.sortie !== 'continuer') return arrivee;
  return arrivee * Math.max(0, 1 - e.pasDeSortie / DUREES_DE_LA_PAUSE.retour);
}

/** Combien l'image est éteinte au noir, de 0 à 1 (vers l'écran titre). */
export function noir(e: EtatDeLaPause): number {
  return e.sortie === 'titre' ? Math.min(1, e.pasDeSortie / DUREES_DE_LA_PAUSE.versLeTitre) : 0;
}

// ——— La mise en page, en pixels du jeu ———

export interface Cadre {
  x: number;
  y: number;
  l: number;
  h: number;
}

/** La plaque, au milieu de l'écran. */
export const PLAQUE: Readonly<Cadre> = { l: 132, h: 82, x: Math.round((W - 132) / 2), y: Math.round((H - 82) / 2) };

/** Le haut des lettres du mot « PAUSE ». */
export const Y_DU_TITRE = PLAQUE.y + 12;

/** La largeur d'un texte écrit dans la police du jeu. */
export function largeurDuTexte(texte: string): number {
  return texte.length * CELL_W - 1;
}

/** Les cartouches des choix, l'un sous l'autre. Leur haut laisse la place des accents (É). */
export const CARTOUCHES: readonly Readonly<Cadre>[] = CHOIX_DE_LA_PAUSE.map((_, i) => ({
  l: 100,
  h: 15,
  x: Math.round((W - 100) / 2),
  y: PLAQUE.y + 32 + i * 21,
}));

/** Le choix sous ce point (un doigt, la souris), ou −1. Les cartouches se prennent un peu plus large qu'elles ne sont. */
export function choixSous(x: number, y: number): number {
  for (let i = 0; i < CARTOUCHES.length; i++) {
    const c = CARTOUCHES[i];
    if (x >= c.x - 8 && x < c.x + c.l + 8 && y >= c.y - 3 && y < c.y + c.h + 3) return i;
  }
  return -1;
}
