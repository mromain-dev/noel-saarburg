import { CELL_W } from '../gfx/glyphs';
import { CARREAU_CENTRAL } from '../ouverture/carreaux';
import { EMPREINTE, TEMPS } from '../ouverture/sequence';

/**
 * L'écran titre (docs/ecran-titre.md), sans Phaser : la fenêtre givrée où le titre vient de s'écrire, et un menu
 * dans le grand carreau. Ici : les choix, leur place, le déplacement, l'invite et les durées.
 * L'image est dans rendu.ts ; l'écran (clavier, manette, tactile) dans src/scenes/MenuScene.ts.
 */

export type Choix = 'continuer' | 'jouer' | 'intro' | 'plein-ecran';

export interface Option {
  choix: Choix;
  texte: string;
}

/**
 * Les choix du menu. CONTINUER n'est proposé qu'avec une partie gardée (src/jeu/sauvegarde.ts), et vient en premier :
 * c'est lui qu'on veut d'ordinaire. Le plein écran n'est proposé que là où le navigateur le permet (pas sur iPhone).
 */
export function optionsDuMenu(pleinEcranPossible: boolean, enPleinEcran: boolean, partieGardee = false): Option[] {
  const options: Option[] = [];
  if (partieGardee) options.push({ choix: 'continuer', texte: 'CONTINUER' });
  options.push({ choix: 'jouer', texte: 'JOUER' }, { choix: 'intro', texte: "REVOIR L'INTRO" });
  if (pleinEcranPossible) options.push({ choix: 'plein-ecran', texte: enPleinEcran ? 'FENÊTRE' : 'PLEIN ÉCRAN' });
  return options;
}

/** La mise en page, en pixels du jeu : tout tient dans le grand carreau, entre le titre et l'empreinte de la main. */
export const MISE_EN_PAGE = {
  /** Haut des lettres du premier choix, et l'écart entre deux choix. */
  haut: 98,
  pas: 16,
  /** L'invite qui clignote, sous les choix. */
  invite: 164,
  /** Le pied : une ou deux petites lignes, sous l'empreinte. */
  pied: 224,
  pasDuPied: 11,
} as const;

/** Le plus long texte qui tient dans le grand carreau, en lettres (avec les deux marques du choix en cours). */
export const LETTRES_MAX = Math.floor((CARREAU_CENTRAL.w - 4) / CELL_W);

export interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** La zone de chaque choix : toute la largeur du carreau, une bande par choix. On la touche du doigt, ou on la survole. */
export function zonesDesOptions(nombre: number): Zone[] {
  return Array.from({ length: nombre }, (_, i) => ({
    x: CARREAU_CENTRAL.x,
    y: MISE_EN_PAGE.haut - 5 + i * MISE_EN_PAGE.pas,
    w: CARREAU_CENTRAL.w,
    h: MISE_EN_PAGE.pas,
  }));
}

/** Le choix sous le point (x, y), ou -1. */
export function optionSous(x: number, y: number, nombre: number): number {
  return zonesDesOptions(nombre).findIndex((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
}

/** Monte (-1) ou descend (+1) d'un choix ; après le dernier, on revient au premier. */
export function deplacer(selection: number, nombre: number, sens: -1 | 1): number {
  return (selection + sens + nombre) % nombre;
}

export type Commande = 'clavier' | 'tactile' | 'manette';

/** L'invite, selon ce que le joueur a en main. `bouton` : le nom du bouton de sa manette (A, CROIX…). */
export function invite(commande: Commande, bouton = 'A'): string {
  if (commande === 'tactile') return 'TOUCHE POUR CHOISIR';
  if (commande === 'manette') return `${bouton} : CHOISIR`;
  return 'ENTRÉE : CHOISIR';
}

/** Le pied de l'écran : le studio ; sur iPhone, le moyen d'avoir le plein écran. */
export function pied(iphone: boolean): string[] {
  return iphone ? ['PLEIN ÉCRAN : PARTAGER', "PUIS ÉCRAN D'ACCUEIL"] : ['INFINITE MEGA STARS'];
}

export const DUREES = {
  /** Le menu apparaît en tramage. */
  apparition: 0.8,
  /** Venu d'ailleurs que de la fenêtre (intro passée, fin d'une séquence) : l'écran sort du noir en tramage. */
  entree: 0.6,
  /** Les appuis ne comptent pas tout de suite : celui qui a passé l'intro ne lance pas le jeu. */
  garde: 0.3,
  /** Le menu s'efface quand on le quitte. */
  effacement: 0.6,
  /** Le givre recouvre le titre et l'empreinte, puis l'écran suivant commence. */
  sortie: TEMPS.fin - TEMPS.regivrage,
  /** Sans un geste pendant ce temps, l'intro repasse, comme sur les jeux de l'époque. */
  veille: 60,
} as const;

/** Le bas du menu (invite comprise) reste au-dessus de l'empreinte de la main. */
export const BAS_DU_MENU = MISE_EN_PAGE.invite + 7;
export const HAUT_DE_L_EMPREINTE = EMPREINTE.y;
