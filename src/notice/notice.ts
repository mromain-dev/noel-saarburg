import { H, W } from '../config';
import { CELL_W } from '../gfx/glyphs';
import { type Halte, etapeDeLaRoute } from '../jeu/progression';
import { type Facon, HISTOIRES_DE_LA_ROUTE, INVITE, type Jeu, type LigneDeTouche, NOTICES, PAUSE, RUBRIQUES } from './textes';

/**
 * La notice, sans Phaser (testée) : l'écran montré avant chaque épreuve du fil. Il dit où en est l'histoire,
 * le but, et les touches de ce que le joueur tient (clavier, manette ou doigt). Un appui lance l'épreuve.
 * Les textes : ./textes.ts ; l'image : ./rendu.ts ; l'écran : src/scenes/NoticeScene.ts. Voir docs/notice.md.
 */

// ——— Quelle notice pour quelle halte ———

/** La façon de jouer d'une halte, ou null si elle n'a pas de notice (la chambre, la fin, une halte sans écran). */
export function jeuDe(halte: Halte): Jeu | null {
  if (etapeDeLaRoute(halte) !== null) return 'route';
  return halte === 'ville' || halte === 'etangs' || halte === 'plaine' || halte === 'evasion' ? halte : null;
}

/** Une image déjà dans le jeu (assets/<dossier>/<nom>.png, chargée par BootScene sous la clé `<dossier>-<nom>`). */
export interface Vignette {
  dossier: string;
  nom: string;
  /** Sa taille dans le fichier (un test la vérifie). */
  l: number;
  h: number;
  /** Agrandie par un nombre entier. */
  echelle: number;
  /** Sa place dans le petit tableau : le bord gauche, et de combien son pied est levé au-dessus du sol. */
  x: number;
  leve: number;
}

/** La clé de l'image d'une vignette, dans le jeu. */
export function cleDe(v: Vignette): string {
  return `${v.dossier}-${v.nom}`;
}

/** La taille de la voiture de Peter, vue de dos, à chaque époque (assets/route/peter-<année>-tout-droit.png). */
const VOITURES: readonly { annee: number; l: number; h: number }[] = [
  { annee: 2026, l: 66, h: 44 },
  { annee: 2016, l: 64, h: 44 },
  { annee: 2006, l: 62, h: 45 },
  { annee: 1996, l: 66, h: 46 },
  { annee: 1986, l: 68, h: 45 },
];

/** Le petit tableau de chaque notice : une ou deux images du jeu, posées sur un peu de neige (`sol`), ou en l'air. */
const TABLEAUX: Readonly<Record<Exclude<Jeu, 'route'>, { sol: boolean; vignettes: readonly Vignette[] }>> = {
  ville: { sol: true, vignettes: [{ dossier: 'ville', nom: 'grande-maison', l: 96, h: 166, echelle: 1, x: 0, leve: 0 }] },
  etangs: {
    sol: true,
    vignettes: [
      { dossier: 'etangs', nom: 'iso-lanterne', l: 13, h: 26, echelle: 2, x: 0, leve: 0 },
      { dossier: 'etangs', nom: 'enfant-s', l: 11, h: 16, echelle: 3, x: 40, leve: 0 },
    ],
  },
  plaine: {
    sol: true,
    vignettes: [
      { dossier: 'plaine', nom: 'dinosaure-marche-1', l: 95, h: 72, echelle: 1, x: 0, leve: 0 },
      { dossier: 'plaine', nom: 'peter-debout', l: 11, h: 41, echelle: 1, x: 92, leve: 0 },
    ],
  },
  evasion: { sol: false, vignettes: [{ dossier: 'evasion', nom: 'navette-roulis-3', l: 48, h: 27, echelle: 2, x: 0, leve: 0 }] },
};

export interface Notice {
  jeu: Jeu;
  titre: string;
  histoire: readonly string[];
  but: readonly string[];
  touches: Readonly<Record<Facon, readonly LigneDeTouche[]>>;
  sol: boolean;
  vignettes: readonly Vignette[];
}

/** La notice d'une halte, ou null. Pour la route : l'histoire et la voiture de son étape. */
export function noticeDe(halte: Halte): Notice | null {
  const jeu = jeuDe(halte);
  if (jeu === null) return null;
  const t = NOTICES[jeu];
  if (jeu !== 'route') return { jeu, ...t, ...TABLEAUX[jeu] };
  const etape = etapeDeLaRoute(halte) ?? 0;
  const v = VOITURES[etape];
  return {
    jeu,
    ...t,
    histoire: HISTOIRES_DE_LA_ROUTE[etape],
    sol: true,
    vignettes: [
      { dossier: 'route', nom: 'sapin', l: 45, h: 80, echelle: 1, x: 0, leve: 3 },
      { dossier: 'route', nom: `peter-${v.annee}-tout-droit`, l: v.l, h: v.h, echelle: 1, x: 34, leve: 0 },
    ],
  };
}

/** Les lignes des touches d'une notice, la pause à la fin. */
export function touchesDe(n: Notice, facon: Facon): readonly LigneDeTouche[] {
  return [...n.touches[facon], PAUSE[facon]];
}

// ——— Ce que le joueur tient ———

/** Au doigt d'abord (pas de clavier sur un téléphone), puis la manette si elle vient de servir, sinon le clavier. */
export function faconDe(auDoigt: boolean, manette: boolean): Facon {
  return auDoigt ? 'doigt' : manette ? 'manette' : 'clavier';
}

// ——— Le temps ———

/** Le temps, en pas de 1/50 de seconde. */
export const DUREES_DE_LA_NOTICE = {
  /** L'image monte du noir. */
  entree: 20,
  /** Une demi-seconde sans qu'aucun appui compte : celui qui a passé l'écran d'avant ne saute pas celui-ci. */
  garde: 25,
  /** L'image s'éteint au noir, puis l'épreuve commence. */
  sortie: 20,
} as const;

export interface EtatDeLaNotice {
  /** Les pas depuis l'ouverture. */
  pas: number;
  /** Le joueur a appuyé : l'image s'éteint. */
  parti: boolean;
  /** Les pas depuis cet appui. */
  pasDeSortie: number;
}

export function noticeNeuve(): EtatDeLaNotice {
  return { pas: 0, parti: false, pasDeSortie: 0 };
}

/** Un pas de la notice. `appui` : le joueur vient d'appuyer (une touche, un bouton, un doigt). Rend true au pas où il part. */
export function avancerLaNotice(e: EtatDeLaNotice, appui: boolean): boolean {
  e.pas++;
  if (e.parti) {
    e.pasDeSortie++;
    return false;
  }
  if (!appui || e.pas <= DUREES_DE_LA_NOTICE.garde) return false;
  e.parti = true;
  return true;
}

/** L'appui compte-t-il déjà ? L'invite du bas ne se montre qu'à ce moment. */
export function gardeFinie(e: EtatDeLaNotice): boolean {
  return e.pas > DUREES_DE_LA_NOTICE.garde;
}

/** La notice est finie : l'écran lance l'épreuve. */
export function noticeFinie(e: EtatDeLaNotice): boolean {
  return e.parti && e.pasDeSortie >= DUREES_DE_LA_NOTICE.sortie;
}

/** La clarté de l'image, de 0 (noir) à 1 : elle monte à l'entrée, elle tombe à la sortie. */
export function clarte(e: EtatDeLaNotice): number {
  const entree = Math.min(1, e.pas / DUREES_DE_LA_NOTICE.entree);
  return e.parti ? entree * Math.max(0, 1 - e.pasDeSortie / DUREES_DE_LA_NOTICE.sortie) : entree;
}

// ——— La mise en page, en pixels du jeu ———

export interface Cadre {
  x: number;
  y: number;
  l: number;
  h: number;
}

/** Le cadre doré, autour de tout. */
export const CADRE: Readonly<Cadre> = { x: 8, y: 6, l: W - 16, h: H - 12 };
/** La colonne de l'image, à gauche. */
export const COLONNE_IMAGE: Readonly<Cadre> = { x: CADRE.x + 12, y: 44, l: 108, h: 172 };
/** La colonne du texte, à droite. */
export const COLONNE_TEXTE: Readonly<Cadre> = { x: COLONNE_IMAGE.x + COLONNE_IMAGE.l + 12, y: 44, l: CADRE.x + CADRE.l - 12 - (COLONNE_IMAGE.x + COLONNE_IMAGE.l + 12), h: 172 };
/** Le plus de lettres d'une ligne de texte. */
export const LETTRES = Math.floor(COLONNE_TEXTE.l / CELL_W);
/** Le plus de lignes de chaque rubrique (la pause comprise, pour les touches). */
export const LIGNES_MAX = { histoire: 3, but: 3, touches: 6 } as const;

/** D'une ligne à la suivante ; et le vide entre deux rubriques. */
const INTERLIGNE = 11;
const ENTRE_RUBRIQUES = 7;
/** Le titre s'écrit deux fois plus grand. Le haut de ses lettres, et celui de l'invite. */
export const ECHELLE_DU_TITRE = 2;
export const Y_DU_TITRE = CADRE.y + 12;
export const Y_DE_L_INVITE = CADRE.y + CADRE.h - 19;

/** La largeur d'un texte écrit dans la police du jeu. */
export function largeurDuTexte(texte: string): number {
  return texte.length * CELL_W - 1;
}

/** La largeur du titre, écrit en grand. */
export function largeurDuTitre(texte: string): number {
  return largeurDuTexte(texte) * ECHELLE_DU_TITRE;
}

export type Teinte = 'titre' | 'or' | 'givre' | 'doux';

/** Un texte posé : (x, y) est le haut gauche de ses capitales. */
export interface Ecrit {
  texte: string;
  x: number;
  y: number;
  teinte: Teinte;
}

export interface VignettePosee {
  cle: string;
  x: number;
  y: number;
  l: number;
  h: number;
  echelle: number;
}

export interface Page {
  titre: Ecrit;
  /** Les rubriques et leurs lignes, de haut en bas. */
  ecrits: readonly Ecrit[];
  invite: Ecrit;
  vignettes: readonly VignettePosee[];
  /** Le peu de neige sous le tableau (son milieu, sa demi-largeur), ou null. */
  sol: { x: number; y: number; demi: number } | null;
}

const centre = (texte: string) => Math.round((W - largeurDuTexte(texte)) / 2);

/** Pose tout : le titre, les trois rubriques centrées en hauteur dans leur colonne, l'invite, le petit tableau. */
export function miseEnPage(n: Notice, facon: Facon): Page {
  const touches = touchesDe(n, facon);
  const lignes = 3 + n.histoire.length + n.but.length + touches.length;
  const hauteur = lignes * INTERLIGNE + 2 * ENTRE_RUBRIQUES;
  const x = COLONNE_TEXTE.x;
  // Trois lignes au-dessus de la première ligne, pour ses accents.
  let y = COLONNE_TEXTE.y + 3 + Math.max(0, Math.floor((COLONNE_TEXTE.h - 3 - hauteur) / 2));
  const ecrits: Ecrit[] = [];
  const ligne = (texte: string, teinte: Teinte, dx = 0) => ecrits.push({ texte, x: x + dx, y, teinte });

  ligne(RUBRIQUES.histoire, 'or');
  y += INTERLIGNE;
  for (const t of n.histoire) {
    ligne(t, 'givre');
    y += INTERLIGNE;
  }
  y += ENTRE_RUBRIQUES;
  ligne(RUBRIQUES.but, 'or');
  y += INTERLIGNE;
  for (const t of n.but) {
    ligne(t, 'givre');
    y += INTERLIGNE;
  }
  y += ENTRE_RUBRIQUES;
  ligne(RUBRIQUES.touches, 'or');
  y += INTERLIGNE;
  // Les touches sur deux colonnes : la touche, puis ce qu'elle fait, alignés.
  const large = Math.max(...touches.map((t) => t.touche.length));
  for (const t of touches) {
    ligne(t.touche, 'doux');
    ligne(t.fait, 'givre', (large + 2) * CELL_W);
    y += INTERLIGNE;
  }

  // Le petit tableau : au milieu de sa colonne.
  const l = Math.max(...n.vignettes.map((v) => v.x + v.l * v.echelle));
  const h = Math.max(...n.vignettes.map((v) => v.leve + v.h * v.echelle));
  const x0 = COLONNE_IMAGE.x + Math.floor((COLONNE_IMAGE.l - l) / 2);
  const bas = COLONNE_IMAGE.y + Math.floor((COLONNE_IMAGE.h + h) / 2);
  const vignettes = n.vignettes.map((v) => ({
    cle: cleDe(v),
    x: x0 + v.x,
    y: bas - v.leve - v.h * v.echelle,
    l: v.l,
    h: v.h,
    echelle: v.echelle,
  }));

  const invite = INVITE[facon];
  return {
    titre: { texte: n.titre, x: Math.round((W - largeurDuTitre(n.titre)) / 2), y: Y_DU_TITRE, teinte: 'titre' },
    ecrits,
    invite: { texte: invite, x: centre(invite), y: Y_DE_L_INVITE, teinte: 'or' },
    vignettes,
    sol: n.sol ? { x: x0 + Math.floor(l / 2), y: bas - 1, demi: Math.min(Math.floor(COLONNE_IMAGE.l / 2), Math.floor(l / 2) + 6) } : null,
  };
}
