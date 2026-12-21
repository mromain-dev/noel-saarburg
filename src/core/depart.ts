import { LIGNES_DU_JINGLE, LIGNES_DU_RAPPEL } from '../titre/minutage';

/**
 * Par où le jeu commence. D'ordinaire, par le logo du studio. Une adresse terminée par « #titre », « #bouteille »…
 * ouvre directement cet écran : pratique pour revoir un seul passage.
 */

/**
 * Ce que le jeu demande à la séquence titre du studio : l'écran qui la suit, son jingle arrangé pour le jeu
 * (la fanfare, puis le rappel de « O Tannenbaum »), sa durée en lignes de partition, et la ligne où « PRÉSENTE »
 * commence à s'écrire : sur le premier « O Tannenbaum » de la flûte.
 */
export const STUDIO = {
  suite: 'marche',
  jingle: 'infinite-mega-stars-noel.mod',
  lignes: LIGNES_DU_JINGLE + LIGNES_DU_RAPPEL,
  presente: LIGNES_DU_JINGLE + 4,
} as const;

/**
 * Au premier lancement, l'intro est courte (PLAN_NARRATION.md) : le jingle du studio seul, sans le rappel.
 * « REVOIR L'INTRO » redonne `STUDIO`, et l'intro entière.
 */
export const STUDIO_COURT = { suite: 'marche' } as const;

/** Les écrans du jeu, dans l'ordre où ils s'enchaînent (voir docs/ecran-titre.md) ; la route vient après la chambre, puis les épreuves (ouvertes seules par leur adresse en attendant d'être dans le fil) ; « Guru Meditation » est la défaite ; « passage » relie deux haltes (la disquette) ; « notice » est le mode d'emploi montré avant une épreuve (« ?de=plaine#notice ») ; « generique » est la fin du jeu, en attendant la fin entière. */
export const ECRANS = ['titre', 'marche', 'montee', 'ouverture', 'menu', 'bouteille', 'ville', 'route', 'etangs', 'plaine', 'evasion', 'guru', 'passage', 'notice', 'sequence', 'lettre', 'generique'] as const;
export type Ecran = (typeof ECRANS)[number];

/**
 * Les noms qu'on écrit dans une adresse. Attention : « titre » est le nom, dans le code, de la séquence titre du studio
 * (TitreScene, reprise telle quelle d'un jeu à l'autre) ; dans une adresse, « #titre » veut dire l'écran titre du jeu.
 */
const NOMS: Record<string, Ecran> = { titre: 'menu', studio: 'titre', fenetre: 'ouverture', intro: 'marche', defaite: 'guru', course: 'route', vol: 'evasion', credits: 'generique', fin: 'sequence' };

/** Le premier écran, d'après la fin de l'adresse (« #titre »). Un nom inconnu : on commence au studio. */
export function premierEcran(hash: string): Ecran {
  const nom = hash.replace(/^#/, '').toLowerCase();
  if (Object.prototype.hasOwnProperty.call(NOMS, nom)) return NOMS[nom];
  return (ECRANS as readonly string[]).includes(nom) ? (nom as Ecran) : 'titre';
}
