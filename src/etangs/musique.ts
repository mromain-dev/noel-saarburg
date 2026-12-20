/**
 * La musique des étangs (docs/etangs.md, « Le son ») : ce que partagent le morceau (src/music/etangs.ts)
 * et l'écran des étangs (src/scenes/EtangsScene.ts). Sans Phaser et sans son : testé.
 *
 * Une valse pour patiner, en do majeur, à 3/4, 144 noires par minute (vitesse 6) : une ligne dure 1/48 de mesure
 * à quatre lignes par temps, soit 0,104 s ; une mesure, 12 lignes (1,25 s) ; un motif, quatre mesures (5 s).
 * Seize motifs, 80 s, en boucle. On ne peut pas perdre aux étangs : la valse tourne tant qu'on patine,
 * puis s'efface avec le voile blanc de la fin.
 *
 * Les étoiles tintent sur les notes de la gamme du morceau : en les ramassant, on joue par-dessus la valse.
 * Sans import : Node lit ce fichier en écrivant les .mod (scripts/exporter-musique.ts).
 */

/** Le morceau (music/). */
export const MORCEAU = 'etangs.mod';

export const TEMPO = 144;
export const VITESSE = 6;
/** Durée d'une ligne, en secondes. */
export const LIGNE = (2.5 * VITESSE) / TEMPO;
/** Une noire : quatre lignes ; une mesure de 3/4 : douze. */
export const LIGNES_PAR_TEMPS = 4;
export const LIGNES_PAR_MESURE = 12;
/** Un motif : quatre mesures, arrêté à sa 48e ligne (D00). */
export const MESURES_PAR_MOTIF = 4;
export const LIGNES_PAR_MOTIF = LIGNES_PAR_MESURE * MESURES_PAR_MOTIF;
export const DUREE_DU_MOTIF = LIGNES_PAR_MOTIF * LIGNE;
export const MOTIFS = 16;
export const DUREE = MOTIFS * DUREE_DU_MOTIF;

/**
 * Les fondus, en secondes : la valse monte doucement à l'arrivée sur la glace ; à la fin, elle s'efface
 * pendant la vue d'ensemble (9 s, `DUREE_DE_LA_FIN`), et s'est tue quand le voile blanc couvre tout.
 */
export const FONDUS = { entree: 2, fin: 7, sortie: 0.5 } as const;

/**
 * Les notes des étoiles, en hertz : la gamme de do majeur, de sol 5 à la 6, sans fa (la quarte, qui frotterait
 * sur les accords de do et de sol de la valse). Une étoile ramassée sonne une de ces notes (sa place, 0 à 7).
 */
export const NOTES_DES_ETOILES: readonly number[] = [784, 880, 988, 1047, 1175, 1319, 1568, 1760];

/** La note de la fin, quand la dernière étoile est prise : do 5, la tonique, sous la valse qui se pose. */
export const NOTE_DE_LA_FIN = 523;

/** Où en est la valse : elle s'est tue à la fin (elle ne repart plus, sauf si l'étang recommence). */
export interface EtatDeLaValse {
  eteinte: boolean;
}

export function valseNeuve(): EtatDeLaValse {
  return { eteinte: false };
}

/**
 * Ce que l'écran doit faire de la valse à ce pas : la lancer (au premier pas, ou dès que le son se débloque),
 * l'éteindre (la dernière étoile est prise : la vue d'ensemble commence), ou rien.
 * `fini` : la partie est finie ; `courant` : le morceau qui joue (null s'il n'y en a pas).
 */
export function suivreLaValse(v: EtatDeLaValse, fini: boolean, courant: string | null): 'jouer' | 'eteindre' | null {
  if (v.eteinte) return null;
  if (fini) {
    v.eteinte = true;
    return 'eteindre';
  }
  return courant === MORCEAU ? null : 'jouer';
}
