import { W } from '../config';
import { CELL_W } from '../gfx/glyphs';
import { TEMPS } from '../ouverture/sequence';
import { PLAQUE, ZONE_LOGO } from './places';

/**
 * L'écran titre (docs/ecran-titre.md), sans Phaser : la fenêtre peinte, le logo « THIS OLD DREAM »
 * et le menu dans la plaque bleu nuit de l'appui.
 * Ici : les choix, leur mise en page (en rangée, ou sur deux lignes si quatre choix, ou en colonne),
 * les zones à toucher, le déplacement, l'invite et les durées.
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

export interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Largeur d'un texte dans la police 5 × 7 du jeu. */
export function largeurTexte(texte: string): number {
  return texte.length === 0 ? 0 : texte.length * CELL_W - 1;
}

/** La mise en page, en pixels du jeu (456 × 256). */
export const MISE_EN_PAGE = {
  /** Hauteur d'un cartouche dans la plaque (2 px au-dessus, 7 px de lettres, 2 px dessous). */
  hauteurCartouche: 11,
  /** Y de l'invite dans la plaque quand les choix tiennent sur une rangée. */
  inviteRangee: PLAQUE.y + 16,
  /** Y de l'invite sur l'appui, juste au-dessus de la plaque, quand quatre choix occupent deux rangées. */
  inviteDeuxRangees: PLAQUE.y - 11,
  /** Y de l'invite dans la plaque en mode colonne. */
  inviteColonne: PLAQUE.y + 9,
  /** Le pied (« INFINITE MEGA STARS » ou les deux lignes de l'iPhone), sous le logo. */
  pied: ZONE_LOGO.y + ZONE_LOGO.h + 1,
  pasDuPied: 9,
} as const;

/**
 * Place les cartouches sur une rangée centrée dans `plaque` ; renvoie null s'ils ne tiennent pas.
 */
function placerRangee(options: readonly Option[], y: number, marge: number, ecart: number): Zone[] | null {
  const largeurs = options.map((o) => largeurTexte(o.texte) + marge * 2);
  const total = largeurs.reduce((a, b) => a + b, 0) + ecart * Math.max(0, options.length - 1);
  if (total > PLAQUE.w) return null;
  let x = Math.round(PLAQUE.x + (PLAQUE.w - total) / 2);
  return largeurs.map((w) => {
    const z: Zone = { x, y, w, h: MISE_EN_PAGE.hauteurCartouche };
    x += w + ecart;
    return z;
  });
}

/** Vrai si les choix tiennent sur une seule rangée dans la plaque (2 ou 3 choix). */
export function tientSurUneRangee(options: readonly Option[]): boolean {
  return placerRangee(options, PLAQUE.y + 2, 4, 6) !== null || placerRangee(options, PLAQUE.y + 2, 2, 2) !== null;
}

/**
 * Les cartouches des choix :
 * - par défaut : en une rangée centrée dans la plaque bleu nuit si elle y tient, sinon en deux rangées de deux centrées dans la plaque ;
 * - en mode colonne (?colonne#titre) : centrés en colonne au bas du carreau central, pour comparer à l'œil.
 */
export function zonesDesOptions(options: readonly Option[], colonne = false): Zone[] {
  if (options.length === 0) return [];
  if (colonne) {
    const h = MISE_EN_PAGE.hauteurCartouche;
    const pas = 14;
    const w = Math.max(...options.map((o) => largeurTexte(o.texte))) + 10;
    const x = Math.round((W - w) / 2);
    const totalH = (options.length - 1) * pas + h;
    const y0 = 200 - totalH;
    return options.map((_, i) => ({ x, y: y0 + i * pas, w, h }));
  }
  const large = placerRangee(options, PLAQUE.y + 2, 4, 6);
  if (large) return large;
  const serree = placerRangee(options, PLAQUE.y + 2, 2, 2);
  if (serree) return serree;
  // Quatre choix (avec CONTINUER) : deux rangées de deux, centrées dans la plaque.
  const milieu = Math.ceil(options.length / 2);
  const haut = placerRangee(options.slice(0, milieu), PLAQUE.y + 1, 4, 8) ?? placerRangee(options.slice(0, milieu), PLAQUE.y + 1, 2, 4)!;
  const bas = placerRangee(options.slice(milieu), PLAQUE.y + 14, 4, 6) ?? placerRangee(options.slice(milieu), PLAQUE.y + 14, 2, 2)!;
  return [...haut, ...bas];
}

/** La hauteur Y où s'écrit l'invite, selon la disposition des choix. */
export function yDeLInvite(options: readonly Option[], colonne = false): number {
  if (colonne) return MISE_EN_PAGE.inviteColonne;
  return tientSurUneRangee(options) ? MISE_EN_PAGE.inviteRangee : MISE_EN_PAGE.inviteDeuxRangees;
}

/** Le choix sous le point (x, y), ou -1. */
export function optionSous(x: number, y: number, options: readonly Option[], colonne = false): number {
  return zonesDesOptions(options, colonne).findIndex((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
}

/** Recule (-1) ou avance (+1) d'un choix ; après le dernier, on revient au premier. */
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
  /** Après l'intro : la fenêtre givrée garde le titre 0,5 s, glisse au noir 0,5 s, puis le nouvel écran sort du noir 0,5 s. */
  maintienIntro: 0.5,
  fonduIntro: 0.5,
  entreeIntro: 0.5,
  transitionIntro: 1.5,
  /** Le menu apparaît doucement. */
  apparition: 0.8,
  /** Venu d'ailleurs que de la fenêtre (intro passée, fin d'une séquence) : l'écran sort du noir par la palette. */
  entree: 0.6,
  /** Les appuis ne comptent pas tout de suite : celui qui a passé l'intro ne lance pas le jeu. */
  garde: 0.3,
  /** Le menu s'efface quand on le quitte. */
  effacement: 0.6,
  /** Tout glisse vers le noir, puis l'écran suivant commence. */
  sortie: TEMPS.fin - TEMPS.regivrage,
  /** Sans un geste pendant ce temps, l'intro repasse, comme sur les jeux de l'époque. */
  veille: 60,
} as const;
