import { H, W } from '../config.ts';
import { AVANT_LA_SIGNATURE, BLOCS, type Bloc, EN_TETE, EQUIPE, MOT_DE_LA_FIN, type Role, STUDIO } from './credits.ts';
import { FIN_DU_DEFILEMENT, ligneEnBasA } from './generique.ts';
import { AVANCE_PETITE, LIGNE_GRANDE, LIGNE_PETITE, couper, largeurGrande, largeurPetite } from './lettres.ts';
import { AVANT_LA_LISTE, JEUX_DU_MUR, type JeuDuMur } from './mur.ts';
import { DEBUT_DE_LA_LISTE, debutDuBloc, tempsDeLaMesure } from './musique.ts';

/**
 * La mise en page du générique : où va chaque chose sur une grande bande qui monte (assets/generique/README.md, « Ce qu'on voit »).
 * Trois colonnes invisibles : la capture à gauche, les rôles au centre, la photo à droite, 30 lignes plus bas que la capture.
 * La bande est calée sur la musique (musique.ts) : chaque bloc est posé là où il entre en bas de l'écran au début de sa phrase,
 * la liste des jeux au début de la sienne.
 * Sans Phaser, testée : les tests vérifient que tout tient dans sa colonne, que rien ne se chevauche, et que chaque bloc tient
 * dans ses mesures.
 */

/** Les trois colonnes, en pixels de l'écran. */
export const COLONNES = {
  capture: { x: 4, l: 160 },
  centre: { x: 168, l: 120 },
  photo: { x: 292, l: 160 },
} as const;

/** Le cadre d'une image : la moitié d'un écran de l'Amiga (les images sont converties à cette taille au plus). */
export const CADRE = { l: 160, h: 128 } as const;
/** La photo commence 30 lignes plus bas que la capture : les deux montent l'une après l'autre, la photo deux temps plus tard. */
export const DECALAGE_DE_LA_PHOTO = 30;
/** Au moins cela entre deux blocs (sinon le bloc suivant est poussé, et quitte sa phrase : un test le refuse). */
export const ENTRE_DEUX_BLOCS = 16;
/** Entre deux rôles d'un même bloc. */
export const ENTRE_DEUX_ROLES = 12;
/** La liste des jeux du mur : deux colonnes, sur toute la largeur. */
export const COLONNES_DE_LA_LISTE = [
  { x: 6, l: 220 },
  { x: 232, l: 220 },
] as const;

/** La teinte d'une ligne de petites lettres. */
export type Ton = 'role' | 'precision' | 'titre' | 'credit';

export type Element =
  /** Une image, posée dans son coin haut gauche ; `cle` absente du jeu : un cadre vide de `l` × `h`. */
  | { readonly sorte: 'image'; readonly cle: string; readonly x: number; readonly y: number; readonly l: number; readonly h: number; readonly vide: boolean }
  | { readonly sorte: 'petit'; readonly texte: string; readonly x: number; readonly y: number; readonly ton: Ton }
  | { readonly sorte: 'grand'; readonly texte: string; readonly x: number; readonly y: number };

export interface MiseEnPage {
  readonly elements: readonly Element[];
  /** La hauteur de la bande. */
  readonly hauteur: number;
  /** La ligne de la bande où est le milieu du mot de la fin : le défilement s'arrête quand elle est au milieu de l'écran. */
  readonly milieuDuStudio: number;
  /** Le premier élément du mot de la fin (le reste de la bande est au-dessus). */
  readonly debutDeLaFin: number;
}

/** La taille d'une image chargée, ou rien si elle manque. */
export type Tailles = (cle: string) => { readonly l: number; readonly h: number } | null;

/** Le haut des petites lettres est le haut de leur case ; celui des grandes, le haut de leur contour. */
const HAUT_DU_NOM = 3;

/** Des lignes de petites lettres, centrées sur `milieu`, à partir de `y` ; rend le bas. */
function petites(sortie: Element[], texte: string, milieu: number, largeur: number, y: number, ton: Ton): number {
  for (const ligne of couper(texte, largeur, largeurPetite)) {
    sortie.push({ sorte: 'petit', texte: ligne, x: Math.round(milieu - largeurPetite(ligne) / 2), y, ton });
    y += LIGNE_PETITE;
  }
  return y;
}

/** Des lignes de petites lettres, collées à gauche en `x`. */
function petitesAGauche(sortie: Element[], texte: string, x: number, largeur: number, y: number, ton: Ton): number {
  for (const ligne of couper(texte, largeur, largeurPetite)) {
    sortie.push({ sorte: 'petit', texte: ligne, x, y, ton });
    y += LIGNE_PETITE;
  }
  return y;
}

/** Un nom en grandes lettres, centré, coupé entre les mots s'il le faut ; rend le bas. */
function grandes(sortie: Element[], texte: string, milieu: number, largeur: number, y: number): number {
  for (const ligne of couper(texte, largeur, largeurGrande)) {
    sortie.push({ sorte: 'grand', texte: ligne, x: Math.round(milieu - largeurGrande(ligne) / 2), y: y - HAUT_DU_NOM });
    y += LIGNE_GRANDE;
  }
  return y;
}

/** Un rôle : le rôle en or, sa précision en bleu pâle, puis le nom en grandes lettres. Rend le bas. */
function role(sortie: Element[], r: Role, milieu: number, largeur: number, y: number): number {
  y = petites(sortie, r.role, milieu, largeur, y, 'role');
  if (r.precision) y = petites(sortie, r.precision, milieu, largeur, y, 'precision');
  return grandes(sortie, r.nom, milieu, largeur, y + 4);
}

/** Une image dans sa colonne : centrée en largeur, en haut à `y`. Rend le bas de l'image (ou du cadre vide). */
function image(sortie: Element[], cle: string, colonne: { x: number; l: number }, y: number, tailles: Tailles): number {
  const t = tailles(cle);
  const l = t ? Math.min(t.l, CADRE.l) : CADRE.l;
  const h = t ? Math.min(t.h, CADRE.h) : CADRE.h;
  sortie.push({ sorte: 'image', cle, x: colonne.x + Math.floor((colonne.l - l) / 2), y, l, h, vide: t === null });
  return y + h;
}

/** Un bloc à partir de `y` ; rend son bas. */
function bloc(sortie: Element[], b: Bloc, y: number, tailles: Tailles): number {
  const { capture, centre, photo } = COLONNES;
  // À gauche : la capture, puis son titre et son studio.
  let bas = image(sortie, b.capture, capture, y, tailles) + 4;
  bas = petitesAGauche(sortie, b.titre, capture.x, capture.l, bas, 'titre');
  bas = petitesAGauche(sortie, `${b.studio}, ${b.annee}`, capture.x, capture.l, bas, 'credit');
  // À droite : la photo, 30 lignes plus bas, puis son photographe.
  let basDeLaPhoto = image(sortie, b.photo, photo, y + DECALAGE_DE_LA_PHOTO, tailles) + 4;
  basDeLaPhoto = petitesAGauche(sortie, b.creditPhoto, photo.x, photo.l, basDeLaPhoto, 'credit');
  // Au centre : les rôles.
  let basDesRoles = y;
  const milieu = centre.x + centre.l / 2;
  b.roles.forEach((r, i) => {
    basDesRoles = role(sortie, r, milieu, centre.l, basDesRoles + (i ? ENTRE_DEUX_ROLES : 0));
  });
  return Math.max(bas, basDeLaPhoto, basDesRoles);
}

/**
 * Un jeu de la liste : son titre en blanc, puis son studio et son année en gris, sur la même ligne s'ils y tiennent,
 * sinon sur la ligne d'en dessous, un peu en retrait. Rend le bas.
 */
function jeuDeLaListe(sortie: Element[], j: JeuDuMur, colonne: { x: number; l: number }, y: number): number {
  const credit = `${j.studio}, ${j.annee}`;
  sortie.push({ sorte: 'petit', texte: j.titre, x: colonne.x, y, ton: 'titre' });
  const apres = colonne.x + largeurPetite(j.titre) + 1 + AVANCE_PETITE;
  if (apres + largeurPetite(credit) <= colonne.x + colonne.l) {
    sortie.push({ sorte: 'petit', texte: credit, x: apres, y, ton: 'credit' });
    return y + LIGNE_PETITE;
  }
  return petitesAGauche(sortie, credit, colonne.x + 2 * AVANCE_PETITE, colonne.l - 2 * AVANCE_PETITE, y + LIGNE_PETITE, 'credit');
}

/** La liste des jeux du mur qu'aucun bloc n'a crédités : la ligne d'or, puis deux colonnes. Rend le bas. */
function listeDuMur(sortie: Element[], y: number): number {
  y = petites(sortie, AVANT_LA_LISTE.titre, W / 2, W - 16, y, 'role');
  y = petites(sortie, AVANT_LA_LISTE.precision, W / 2, W - 16, y, 'precision') + 10;
  const jeux = JEUX_DU_MUR.filter((j) => !j.dejaCredite);
  const moitie = Math.ceil(jeux.length / 2);
  let bas = y;
  for (const [c, part] of [jeux.slice(0, moitie), jeux.slice(moitie)].entries()) {
    let yc = y;
    for (const j of part) yc = jeuDeLaListe(sortie, j, COLONNES_DE_LA_LISTE[c], yc);
    bas = Math.max(bas, yc);
  }
  return bas;
}

/** La ligne de la bande qui entre en bas de l'écran au premier temps de la mesure `m`. */
export function ligneDeLaMesure(m: number): number {
  return ligneEnBasA(tempsDeLaMesure(m));
}

/**
 * Toute la bande : l'en-tête, les blocs, l'équipe du jeu, la liste des jeux du mur, puis le mot de la fin, signé du studio.
 * Chaque bloc et la liste sont posés sur leur mesure (musique.ts) ; le mot de la fin, là où il s'arrête au milieu de l'écran
 * au bout de la bande : pendant que le mur se monte, l'écran est vide ; puis il monte devant lui.
 */
export function miseEnPage(tailles: Tailles, blocs: readonly Bloc[] = BLOCS, equipe: readonly Role[] = EQUIPE): MiseEnPage {
  const elements: Element[] = [];
  // L'en-tête, sur toute la largeur : « Ont participé à ce jeu », et l'aveu, en petit, dessous.
  let y = grandes(elements, EN_TETE.titre, W / 2, W - 16, HAUT_DU_NOM);
  y = petites(elements, EN_TETE.aveu, W / 2, W - 16, y + 4, 'precision');
  blocs.forEach((b, i) => {
    y = bloc(elements, b, Math.max(y + ENTRE_DEUX_BLOCS, ligneDeLaMesure(debutDuBloc(i))), tailles);
  });
  // L'équipe du jeu, sur toute la largeur.
  for (const r of equipe) y = role(elements, r, W / 2, W - 16, y + ENTRE_DEUX_ROLES);
  // Les jeux du mur, en liste.
  listeDuMur(elements, Math.max(y + ENTRE_DEUX_BLOCS, ligneDeLaMesure(DEBUT_DE_LA_LISTE)));
  // Le mot de la fin, signé du studio : son milieu au milieu de l'écran quand la bande s'arrête.
  const milieuDuStudio = ligneEnBasA(FIN_DU_DEFILEMENT / 50) - H / 2;
  const hauteurDeLaFin = MOT_DE_LA_FIN.length * LIGNE_GRANDE + AVANT_LA_SIGNATURE + LIGNE_PETITE;
  const debutDeLaFin = elements.length;
  y = milieuDuStudio - Math.round(hauteurDeLaFin / 2);
  for (const ligne of MOT_DE_LA_FIN) y = grandes(elements, ligne, W / 2, W - 16, y);
  y = petites(elements, STUDIO, W / 2, W - 16, y + AVANT_LA_SIGNATURE, 'role');
  return { elements, hauteur: y + 160, milieuDuStudio, debutDeLaFin };
}
