/**
 * Types et constantes du moteur de séquences (PLAN_NARRATION.md, docs/sequences.md).
 * Pur TypeScript, sans Phaser : l'écran `SequenceScene` ne fait que jouer ce modèle.
 */

/** La bande peinte, façon intros Amiga : 456 × 168 centrée entre deux bandes noires. */
export const BANDE_DEFAUT = { haut: 24, hauteur: 168 } as const;

/** Limites du texte affiché dans la bande noire du bas. */
export const MAX_LETTRES_LIGNE = 53;
export const MAX_LIGNES = 2;

/** Une lettre toutes les deux images (25 lettres par seconde). */
export const PAS_PAR_LETTRE = 2;

/** Durée par défaut d'un fondu par la palette (0,5 s). */
export const DUREE_FONDU = 25;

/** Teintes du texte : le chat a une couleur dorée chaude bien distincte de celle de l'enfant. */
export const COULEURS_TEXTE = {
  chat: '#ffe088',
  enfant: '#eeeeff',
  recit: '#c8d0e8',
} as const;

export type Fondu = 'coupe' | 'noir' | 'blanc';
export type Locuteur = keyof typeof COULEURS_TEXTE;

export interface Couche {
  /** Clé d'image (ex. `arrivee/chambre`, `retours/etangs`). */
  image: string;
  x: number;
  y: number;
  /** Glissement linéaire sur la durée du plan. */
  glisse?: { dx: number; dy: number };
  profondeur?: number;
  /** Si vrai, remplace l'image par la dernière image capturée de l'épreuve quand elle est fournie. */
  capture?: boolean;
}

export interface MomentDeLutin {
  pas: number;
  /** Clé de lutin (ex. `chat/assis-face`). */
  pose: string;
  x?: number;
  y?: number;
}

export interface LutinDePlan {
  nom: string;
  ancre?: string;
  x: number;
  y: number;
  /** Indice de la couche dont ce lutin suit le glissement. */
  couche?: number;
  moments: readonly MomentDeLutin[];
}

export interface ZoneRect {
  x: number;
  y: number;
  l: number;
  h: number;
}

export interface CycleDePlan {
  nom: string;
  zone: ZoneRect;
  rampe: readonly string[];
  vitesse: number;
  /** Famille de teintes reprises dans la zone. */
  couleurs: 'chaudes' | 'bleues' | 'claires';
  /** Indice de couche (0 par défaut). */
  couche?: number;
}

export interface OeilDePaupiere {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export type EffetDePlan =
  | {
      type: 'neige';
      zone?: ZoneRect;
      densite?: number;
      vent?: number;
      souffle?: number;
      tient?: boolean;
      couche?: number;
      graine?: number;
    }
  | {
      type: 'lueur';
      x: number;
      y: number;
      xFin?: number;
      yFin?: number;
      debut?: number;
      fin?: number;
      rayon: number;
      rayonFin?: number;
      force?: number;
      respiration?: number;
      couche?: number;
      derriere?: boolean;
    }
  | {
      type: 'eclat';
      x: number;
      y: number;
      debut: number;
      duree: number;
      couche?: number;
    }
  | {
      type: 'phares';
      debut: number;
      duree: number;
      x1: number;
      x2: number;
      y: number;
    }
  | {
      type: 'paupiere';
      yeux: readonly OeilDePaupiere[];
      sens: 'ouvre' | 'ferme' | 'cligne';
      debut: number;
      duree: number;
      /** Couleur approximative du pelage (ramenée à la palette du plan). */
      couleurPeau?: string;
      /** Si vrai, l'œil reste ouvert un peu en retard sur le premier pour un réveil doux. */
      decale?: boolean;
      couche?: number;
    }
  | {
      type: 'couleurs';
      debut: number;
      duree: number;
      garderChaudes?: boolean;
    }
  | {
      type: 'ombres-neige';
      debut: number;
      duree: number;
      graine?: number;
    }
  | {
      type: 'seconde-lettre';
    };

export interface Ligne {
  pas: number;
  texte: string;
  qui?: Locuteur;
}

export interface SonDePlan {
  pas: number;
  son: 'cloche' | 'gresille' | 'papier' | 'crayon' | 'etoile';
  frequence?: number;
  volume?: number;
}

export interface Plan {
  nom: string;
  /** Durée en pas de 1/50 s ; `Infinity` attend un appui. */
  duree: number;
  entree: Fondu;
  sortie: Fondu;
  dureeEntree?: number;
  dureeSortie?: number;
  bande?: { haut: number; hauteur: number };
  couches: readonly Couche[];
  lutins?: readonly LutinDePlan[];
  cycles?: readonly CycleDePlan[];
  effets?: readonly EffetDePlan[];
  lignes?: readonly Ligne[];
  sons?: readonly SonDePlan[];
  /** Couleur de fond de la bande si aucune couche ne la couvre. */
  fond?: string;
  /** Délègue le dessin du plan au rendu vectoriel de la seconde lettre (src/fin/). */
  secondeLettre?: boolean;
}

export interface MusiqueDeSequence {
  fichier: string;
  ordre?: number;
  temps?: number;
  fondu?: number;
  volume?: number;
}

export interface Sequence {
  nom: string;
  musique?: MusiqueDeSequence;
  /** Si vrai, laisse l'air précédent s'éteindre doucement au lieu de le couper net. */
  musiqueContinue?: boolean;
  /** Seule S8 a le droit de nommer ce qui s'est passé (docs/sequences.md). */
  autoriseRevelation?: boolean;
  /**
   * Si vrai, deux appuis rapides ne sautent pas la séquence : le second ne compte pas. Un appui passe toujours au plan suivant.
   * Pour la fin : un joueur qui tapote ne doit pas perdre la seconde lettre.
   */
  sansSaut?: boolean;
  plans: readonly Plan[];
}
