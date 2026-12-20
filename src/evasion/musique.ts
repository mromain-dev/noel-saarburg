/**
 * La musique du vol (docs/evasion.md, partie B, « Le son ») : ce que partagent le morceau (src/music/evasion.ts)
 * et l'écran du vol (src/scenes/EvasionScene.ts). Sans Phaser et sans son : testé.
 *
 * Un seul morceau, « evasion-vol.mod », qui suit le vol temps par temps : ses sections ont la durée exacte des temps
 * du vol (src/evasion/vol/vagues.ts, `DUREE`). La sortie 30 s, la Sarre 80 s, les sapins 80 s, le ciel 40 s.
 * À 144 noires par minute, une mesure dure 5/3 s ; un motif de trois mesures dure 5 s, et chaque temps commence
 * au début d'un motif. Joué d'un bout à l'autre, le morceau passe d'un temps à l'autre en même temps que le vol :
 * les passages sont écrits dans la musique (un roulement, un silence, le coup de cymbale), pas faits en fondu.
 *
 * L'écran n'a qu'à suivre les consignes de `avancerLaMusique`, une fois par pas fixe :
 * - au départ (`demarrerLaMusique`), le morceau part au début du temps où commence le vol ;
 * - à chaque début de motif, si la musique et le vol se sont écartés (un onglet caché, une image très lente),
 *   la musique saute au motif où en est le vol ;
 * - à la défaite, elle s'efface sous le piano de l'écran « Guru Meditation » ; à la reprise (`reprendreLaMusique`),
 *   elle repart au début du temps, comme le vol ;
 * - au bout du ciel, elle s'éteint avec l'image.
 * Le looping n'interrompt pas la musique : c'est un bruitage, une volée de harpe et de boîte à musique faite des sons
 * du morceau (`LOOPING`), sur des notes qui vont avec tout le ciel.
 *
 * La mémoire : un pas ne crée aucun objet ; la consigne renvoyée est toujours la même, réécrite.
 * Sans autre import qu'un type : Node lit ce fichier en écrivant les .mod (scripts/exporter-musique.ts).
 */

import type { Temps } from './vol/vagues.ts';

/** Le morceau (music/). */
export const MORCEAU = 'evasion-vol.mod';

/** 144 noires par minute, vitesse 6 : une ligne dure 5/48 s (0,104 s). */
export const TEMPO = 144;
export const VITESSE = 6;
/** Durée d'une ligne, en secondes. */
export const LIGNE = (2.5 * VITESSE) / TEMPO;
/** À 4/4, une noire vaut 4 lignes, une mesure 16 (5/3 s). */
export const LIGNES_PAR_TEMPS = 4;
export const LIGNES_PAR_MESURE = 16;
/** Un motif : trois mesures, 48 lignes (5 s), arrêté à sa 48e ligne (effet D00). */
export const MESURES_PAR_MOTIF = 3;
export const LIGNES_PAR_MOTIF = MESURES_PAR_MOTIF * LIGNES_PAR_MESURE;
export const DUREE_DU_MOTIF = LIGNES_PAR_MOTIF * LIGNE;

/** Un pas fixe de la logique (src/core/pasFixe.ts). */
export const PAS = 1 / 50;

/** Les temps du vol, dans l'ordre (comme `LES_TEMPS`, src/evasion/vol/vagues.ts). */
export const TEMPS_DU_VOL: readonly Temps[] = ['sortie', 'sarre', 'sapins', 'ciel'];

/** Les sections du morceau, une par temps du vol : le premier motif et le nombre de motifs. */
export const SECTIONS: Readonly<Record<Temps, { readonly debut: number; readonly motifs: number }>> = {
  sortie: { debut: 0, motifs: 6 },
  sarre: { debut: 6, motifs: 16 },
  sapins: { debut: 22, motifs: 16 },
  ciel: { debut: 38, motifs: 8 },
};

/** 46 motifs : 230 s, la durée du vol sans défaite. */
export const MOTIFS = 46;
export const DUREE = MOTIFS * DUREE_DU_MOTIF;

/**
 * Au bout du morceau, la musique repart ici : le « presque rien » du ciel (les deux derniers motifs, 10 s),
 * une nappe en quinte et quelques notes de boîte à musique. Si le vol dure plus que la musique, elle ne rejoue pas la sortie.
 */
export const REPRISE = 44;
export const DEBUT_DE_LA_REPRISE = REPRISE * DUREE_DU_MOTIF;

/** Les mesures où commence chaque temps (pour écrire la partition). */
export function premiereMesure(temps: Temps): number {
  return SECTIONS[temps].debut * MESURES_PAR_MOTIF;
}

/** Le début du temps `temps` dans le morceau, en secondes. */
export function debutDuTemps(temps: Temps): number {
  return SECTIONS[temps].debut * DUREE_DU_MOTIF;
}

/** Le début du motif `ordre`, en secondes depuis le début du morceau. */
export function tempsDeLOrdre(ordre: number): number {
  return ordre * DUREE_DU_MOTIF;
}

/**
 * Où en est le morceau, en secondes, quand il joue depuis `position` secondes : au-delà de la fin,
 * il tourne sur la reprise (le presque rien du ciel).
 */
export function tempsDansLeMorceau(position: number): number {
  if (!Number.isFinite(position) || position < 0) return 0;
  if (position < DUREE) return position;
  return DEBUT_DE_LA_REPRISE + ((position - DUREE) % (DUREE - DEBUT_DE_LA_REPRISE));
}

/** Le motif où en est le morceau qui joue depuis `position` secondes (0 s'il ne joue pas). */
export function ordreA(position: number | null): number {
  if (position === null) return 0;
  return Math.min(MOTIFS - 1, Math.floor(tempsDansLeMorceau(position) / DUREE_DU_MOTIF + 1e-9));
}

/** Le temps du vol que joue le motif `ordre`. */
export function tempsDuMotif(ordre: number): Temps {
  for (let i = TEMPS_DU_VOL.length - 1; i > 0; i--) if (ordre >= SECTIONS[TEMPS_DU_VOL[i]].debut) return TEMPS_DU_VOL[i];
  return 'sortie';
}

/** Le motif que le vol devrait entendre : le temps `temps`, `pasDuTemps` pas après son début. */
export function motifDuVol(temps: Temps, pasDuTemps: number): number {
  const s = SECTIONS[temps];
  const dans = Math.floor((Math.max(0, pasDuTemps) * PAS) / DUREE_DU_MOTIF + 1e-9);
  return s.debut + Math.min(s.motifs - 1, dans);
}

/** Les fondus, en secondes. Le départ et les sauts sont très courts : la musique tombe juste sur le vol. */
export const FONDUS = { depart: 0.05, saut: 0.12, defaite: 1.2, reprise: 0.3, fin: 2.5 } as const;

/**
 * L'écart permis entre la musique et le vol, en secondes, avant qu'elle saute pour le rattraper.
 * Le son part un peu après l'ordre (le lecteur se prépare) et un saut se fait en fondu : quelques centièmes.
 */
export const ECART_PERMIS = 0.4;

/**
 * Le bruitage du looping (src/audio/audio.ts, `audio.son(LOOPING.nom, 1, LOOPING.volume)`, à l'événement `looping`) :
 * une volée de harpe de deux secondes, qui monte et redescend comme la navette, et trois notes de boîte à musique.
 * Seulement la, si et mi : ces notes vont sur tous les accords du ciel. Fabriqué par `npm run musique`
 * (`loopingDuVol`, src/music/evasion.ts ; assets/bruitages/looping.wav). À 0,4, il passe un peu au-dessus de la musique du ciel.
 */
export const LOOPING = { nom: 'looping', volume: 0.4 } as const;

/** Ce que l'écran doit faire de la musique à ce pas. */
export interface ConsigneDuVol {
  /**
   * `jouer` : `musique.jouer(MORCEAU, fondu, true, ordre, temps)` ;
   * `sauter` : `musique.sauterA(ordre, temps, fondu)` ;
   * `arreter` : `musique.arreter(fondu)`.
   */
  genre: 'jouer' | 'sauter' | 'arreter';
  ordre: number;
  /** Le début du motif `ordre`, en secondes depuis le début du morceau. */
  temps: number;
  fondu: number;
}

/** Où en est la musique du vol. */
export interface EtatMusiqueDuVol {
  /** Elle se tait : l'écran de défaite joue son piano, ou le ciel est fini. */
  silence: boolean;
  /** Le dernier motif du vol où l'on a comparé la musique au vol (−1 : aucun). */
  motifVu: number;
  /** La consigne, réécrite à chaque fois : un pas ne crée rien. */
  readonly consigne: ConsigneDuVol;
}

export function musiqueNeuve(): EtatMusiqueDuVol {
  return { silence: false, motifVu: -1, consigne: { genre: 'jouer', ordre: 0, temps: 0, fondu: 0 } };
}

/** Ce que l'écran sait du vol (src/evasion/vol/etat.ts). */
export interface VolEcoute {
  readonly temps: Temps;
  readonly pasDuTemps: number;
}

/** Les événements du pas (src/evasion/vol/etat.ts) : seuls ceux-ci comptent pour la musique. */
export interface EvenementsEcoutes {
  contient(e: 'defaite' | 'fin'): boolean;
}

function ecrire(m: EtatMusiqueDuVol, genre: ConsigneDuVol['genre'], ordre: number, fondu: number): ConsigneDuVol {
  const c = m.consigne;
  c.genre = genre;
  c.ordre = ordre;
  c.temps = tempsDeLOrdre(ordre);
  c.fondu = fondu;
  return c;
}

/** Au début du vol (ou d'un essai qui commence plus loin, `?temps=`) : le morceau part au motif où en est le vol. */
export function demarrerLaMusique(m: EtatMusiqueDuVol, vol: VolEcoute): ConsigneDuVol {
  m.silence = false;
  m.motifVu = motifDuVol(vol.temps, vol.pasDuTemps);
  return ecrire(m, 'jouer', m.motifVu, FONDUS.depart);
}

/**
 * Un pas fixe du vol, après `avancer` (src/evasion/vol/vol.ts). `position` : où en est le morceau
 * (`musique.positionDe(MORCEAU)`), null s'il ne joue pas encore.
 */
export function avancerLaMusique(m: EtatMusiqueDuVol, vol: VolEcoute, evenements: EvenementsEcoutes, position: number | null): ConsigneDuVol | null {
  if (m.silence) return null;
  if (evenements.contient('defaite')) {
    m.silence = true;
    return ecrire(m, 'arreter', 0, FONDUS.defaite);
  }
  if (evenements.contient('fin')) {
    m.silence = true;
    return ecrire(m, 'arreter', 0, FONDUS.fin);
  }
  // On ne compare qu'au début de chaque motif du vol : un saut tombe toujours au début d'un motif, sur la mesure.
  const motif = motifDuVol(vol.temps, vol.pasDuTemps);
  if (motif === m.motifVu) return null;
  m.motifVu = motif;
  // Le son n'a pas encore démarré (le joueur n'a pas encore touché l'écran) : on le relance, sans effet s'il se prépare.
  if (position === null) return ecrire(m, 'jouer', motif, FONDUS.depart);
  const attendu = debutDuTemps(vol.temps) + vol.pasDuTemps * PAS;
  if (Math.abs(tempsDansLeMorceau(position) - attendu) <= ECART_PERMIS) return null;
  return ecrire(m, 'sauter', motif, FONDUS.saut);
}

/** Après l'écran de défaite : le vol reprend au début du temps, la musique aussi. */
export function reprendreLaMusique(m: EtatMusiqueDuVol, vol: VolEcoute): ConsigneDuVol {
  m.silence = false;
  m.motifVu = motifDuVol(vol.temps, vol.pasDuTemps);
  return ecrire(m, 'jouer', m.motifVu, FONDUS.reprise);
}
