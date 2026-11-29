/**
 * La musique de la ville (PLAN_LEVEL_1.md, partie 4) : ce que partagent les deux morceaux (src/music/ville.ts)
 * et l'écran de la ville (src/scenes/VilleScene.ts). Sans Phaser et sans son : testé.
 *
 * Deux morceaux, même tonalité (ré mineur), même tempo, même plan : « La ville, la nuit » pour marcher,
 * « La ville, danger » quand un corbeau plonge ou que le chien grogne. Ils ont les mêmes accords, motif par motif :
 * un motif dure deux mesures (8 s) et tient un seul accord. Pour passer de l'un à l'autre, le jeu lance le nouveau
 * au début du motif où en est l'ancien, en fondu enchaîné (`musique.enchainer`) : le même accord continue,
 * les percussions arrivent ou s'en vont.
 *
 * Un corbeau ne menace qu'une seconde et demie, puis se repose : sans délai, la musique changerait toutes les deux
 * secondes. La nuit ne revient qu'après `RETOUR` pas fixes sans danger.
 *
 * Sans import : Node lit ce fichier en écrivant les .mod (scripts/exporter-musique.ts).
 */

/** Les deux morceaux (music/). */
export const MORCEAUX = { nuit: 'ville-la-nuit.mod', danger: 'ville-danger.mod' } as const;
export type Morceau = keyof typeof MORCEAUX;

/** 60 noires par minute, vitesse 6 : une ligne dure 0,25 s. */
export const TEMPO = 60;
export const VITESSE = 6;
/** Durée d'une ligne, en secondes. */
export const LIGNE = (2.5 * VITESSE) / TEMPO;
/** À 4/4, une noire vaut 4 lignes, une mesure 16 (4 s). */
export const LIGNES_PAR_TEMPS = 4;
export const LIGNES_PAR_MESURE = 16;
/** Un motif : deux mesures, un accord. Il s'arrête à la 32e ligne (effet D00), au lieu des 64 d'un motif entier. */
export const LIGNES_PAR_MOTIF = 32;
export const DUREE_DU_MOTIF = LIGNES_PAR_MOTIF * LIGNE;
/** Seize motifs, joués dans l'ordre, puis la boucle repart au premier. */
export const MOTIFS = 16;
export const DUREE = MOTIFS * DUREE_DU_MOTIF;

/** Le motif où en est un morceau de la ville qui joue depuis `position` secondes (0 s'il ne joue pas). */
export function ordreA(position: number | null): number {
  if (position === null || !Number.isFinite(position) || position < 0) return 0;
  return Math.floor(position / DUREE_DU_MOTIF + 1e-9) % MOTIFS;
}

/** Le début du motif `ordre`, en secondes depuis le début du morceau. */
export function tempsDeLOrdre(ordre: number): number {
  return ordre * DUREE_DU_MOTIF;
}

/**
 * Les fondus, en secondes : le danger arrive vite, la nuit revient lentement.
 * À la défaite, la ville s'efface sous le piano de l'écran « Guru Meditation » ; à la reprise, la nuit revient.
 * À la fin, elle s'éteint avec l'image (l'éclat autour du chat, puis le noir).
 */
export const FONDUS = { entree: 3, danger: 1, retour: 3, defaite: 1.5, reprise: 2, fin: 3.5 } as const;

/** Pas fixes sans danger avant que la nuit revienne (5 s) : plus long que le repos d'un corbeau (2,4 s au plus). */
export const RETOUR = 250;

/** Où en est la bascule entre les deux morceaux. */
export interface Bascule {
  morceau: Morceau;
  /** Pas fixes écoulés depuis la fin du dernier danger ; null tant qu'un danger dure (ou en marchant tranquille). */
  calme: number | null;
  /** La ville se tait : l'écran de défaite joue sa musique, ou le niveau est fini. */
  silence: boolean;
}

/** Ce que l'écran doit faire de la musique à ce pas : enchaîner un morceau, l'arrêter en fondu, ou rien. */
export type Consigne = { jouer: Morceau; fondu: number } | { arreter: number } | null;

export function basculeNeuve(): Bascule {
  return { morceau: 'nuit', calme: null, silence: false };
}

/**
 * Un pas fixe de la ville. `evenements` : ceux que la partie vient de rendre (src/ville/deplacement.ts).
 * « danger » fait passer au danger tout de suite ; « calme » lance le compte : la nuit revient au bout de `RETOUR` pas,
 * si aucun danger ne recommence entre-temps. « defaite » : la ville s'efface sous l'écran « Guru Meditation » ;
 * « chat » : le niveau finit, la musique s'éteint avec l'image. Ensuite, plus rien jusqu'à `reprendreLaBascule`.
 */
export function avancerLaBascule(b: Bascule, evenements: readonly string[]): Consigne {
  if (b.silence) return null;
  if (evenements.includes('defaite') || evenements.includes('chat')) {
    b.silence = true;
    b.morceau = 'nuit';
    b.calme = null;
    return { arreter: evenements.includes('defaite') ? FONDUS.defaite : FONDUS.fin };
  }
  if (evenements.includes('danger')) {
    b.calme = null;
    if (b.morceau === 'danger') return null;
    b.morceau = 'danger';
    return { jouer: 'danger', fondu: FONDUS.danger };
  }
  if (b.morceau !== 'danger') return null;
  if (evenements.includes('calme')) b.calme = 0;
  else if (b.calme !== null) b.calme++;
  if (b.calme === null || b.calme < RETOUR) return null;
  b.morceau = 'nuit';
  b.calme = null;
  return { jouer: 'nuit', fondu: FONDUS.retour };
}

/** Après l'écran de défaite : Peter reprend sur la place, la nuit revient. */
export function reprendreLaBascule(b: Bascule): Consigne {
  b.silence = false;
  b.morceau = 'nuit';
  b.calme = null;
  return { jouer: 'nuit', fondu: FONDUS.reprise };
}
