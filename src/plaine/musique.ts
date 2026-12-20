/**
 * La musique de la plaine (docs/plaine.md) : ce que partagent les deux morceaux (src/music/plaine.ts)
 * et l'écran de la plaine (src/scenes/PlaineScene.ts). Sans Phaser et sans son : testé.
 *
 * Deux morceaux au même tempo (75 noires par minute) et à la même mesure (6/8, deux mesures par motif),
 * qui partagent la même unité de 4,8 secondes par motif :
 * - « La plaine, la nuit » (24 motifs, 115,2 s en boucle), en la mineur modal, entre boîte à musique,
 *   nappes de Shadow of the Beast et flûte de Pan ; elle cite l'air de la route en berceuse.
 * - « La plaine, l'aube » (8 motifs, 38,4 s en boucle), qui s'ouvre en do majeur lumineux quand le jour se lève.
 *
 * La mémoire : un pas de la plaine ne crée aucun objet ; les consignes renvoyées sont figées d'avance.
 * Sans import : Node lit ce fichier en écrivant les .mod (scripts/exporter-musique.ts).
 */

/** Les deux morceaux (music/). */
export const MORCEAUX = { nuit: 'plaine-nuit.mod', aube: 'plaine-aube.mod' } as const;
export type MorceauDeLaPlaine = keyof typeof MORCEAUX;

/**
 * Une autre couleur pour la nuit, à comparer à la première (src/music/plaineEtrange.ts) : même tempo, même plan,
 * même durée, motif pour motif. Le jeu la joue à la place de la nuit avec l'adresse terminée par `?nuit=etrange#plaine`.
 */
export const NUIT_ETRANGE = 'plaine-nuit-etrange.mod';

/** Le morceau de la nuit à jouer, d'après la fin de l'adresse (`?nuit=etrange`). */
export function nuitChoisie(recherche: string): string {
  return new URLSearchParams(recherche).get('nuit') === 'etrange' ? NUIT_ETRANGE : MORCEAUX.nuit;
}

/** 75 noires par minute (la moitié des 150 de la route), vitesse 6 : une ligne dure 0,2 s. */
export const TEMPO = 75;
export const VITESSE = 6;
/** Durée d'une ligne, en secondes. */
export const LIGNE = (2.5 * VITESSE) / TEMPO;
/** En 6/8 de berceuse : une croche dure 2 lignes, une mesure 12 lignes (2,4 s). */
export const LIGNES_PAR_MESURE = 12;
/** Un motif : deux mesures de 6/8, arrêté à sa 24e ligne (effet D00) : 4,8 s. */
export const LIGNES_PAR_MOTIF = 24;
export const DUREE_DU_MOTIF = LIGNES_PAR_MOTIF * LIGNE;

/** La nuit : 24 motifs (115,2 s). L'aube : 8 motifs (38,4 s). */
export const MOTIFS_NUIT = 24;
export const DUREE_NUIT = MOTIFS_NUIT * DUREE_DU_MOTIF;
export const MOTIFS_AUBE = 8;
export const DUREE_AUBE = MOTIFS_AUBE * DUREE_DU_MOTIF;

/**
 * Le motif où en est un morceau de la plaine qui joue depuis `position` secondes (0 s'il ne joue pas).
 * Par défaut sur la longueur de la nuit (`MOTIFS_NUIT`).
 */
export function ordreA(position: number | null, motifs = MOTIFS_NUIT): number {
  if (position === null || !Number.isFinite(position) || position < 0) return 0;
  return Math.floor(position / DUREE_DU_MOTIF + 1e-9) % motifs;
}

/** Le début du motif `ordre`, en secondes depuis le début du morceau. */
export function tempsDeLOrdre(ordre: number): number {
  return ordre * DUREE_DU_MOTIF;
}

/**
 * Les fondus, en secondes : la nuit s'installe doucement ; l'aube s'ouvre sans heurter ;
 * à la défaite, la plaine s'efface sous le piano de l'écran « Guru Meditation » ; à la reprise, la nuit revient.
 */
export const FONDUS = { entree: 2.5, aube: 3.5, defaite: 1.2, reprise: 2, fin: 1.5 } as const;

/** Où en est la musique de la plaine. */
export interface EtatMusiqueDeLaPlaine {
  morceau: MorceauDeLaPlaine;
  /** La plaine se tait : l'écran de défaite joue son piano, ou l'épreuve est finie. */
  silence: boolean;
}

/** Ce que l'écran doit faire de la musique à ce pas : enchaîner un morceau, l'arrêter en fondu, ou rien. */
export type ConsigneDeLaPlaine = { readonly jouer: MorceauDeLaPlaine; readonly fondu: number } | { readonly arreter: number } | null;

/** Consignes pré-allouées : `avancerLaMusique` n'alloue aucun objet à chaque pas. */
export const CONSIGNE_ENTREE: ConsigneDeLaPlaine = Object.freeze({ jouer: 'nuit', fondu: FONDUS.entree });
export const CONSIGNE_AUBE: ConsigneDeLaPlaine = Object.freeze({ jouer: 'aube', fondu: FONDUS.aube });
export const CONSIGNE_REPRISE: ConsigneDeLaPlaine = Object.freeze({ jouer: 'nuit', fondu: FONDUS.reprise });
export const CONSIGNE_DEFAITE: ConsigneDeLaPlaine = Object.freeze({ arreter: FONDUS.defaite });
export const CONSIGNE_FIN: ConsigneDeLaPlaine = Object.freeze({ arreter: FONDUS.fin });

export function musiqueNeuve(): EtatMusiqueDeLaPlaine {
  return { morceau: 'nuit', silence: false };
}

/**
 * Un pas fixe de la plaine. `evenements` : ceux du pas (src/plaine/plaine.ts).
 * À l'aube, la musique s'ouvre en majeur (`CONSIGNE_AUBE`). Au réveil de l'enfant ou à la défaite, elle s'efface
 * pour laisser place à « Méditation ». À la fin, elle s'éteint avec l'image.
 */
export function avancerLaMusique(
  m: EtatMusiqueDeLaPlaine,
  evenements: { contient(e: 'aube' | 'reveil' | 'defaite' | 'fini'): boolean },
): ConsigneDeLaPlaine {
  if (m.silence) return null;
  if (evenements.contient('fini')) {
    m.silence = true;
    return CONSIGNE_FIN;
  }
  if (evenements.contient('reveil') || evenements.contient('defaite')) {
    m.silence = true;
    m.morceau = 'nuit';
    return CONSIGNE_DEFAITE;
  }
  if (evenements.contient('aube') && m.morceau !== 'aube') {
    m.morceau = 'aube';
    return CONSIGNE_AUBE;
  }
  return null;
}

/** Après l'écran de défaite : la veille reprend, la nuit revient au motif où elle s'était tue. */
export function reprendreLaMusique(m: EtatMusiqueDeLaPlaine): ConsigneDeLaPlaine {
  m.silence = false;
  m.morceau = 'nuit';
  return CONSIGNE_REPRISE;
}
