/**
 * Par où le jeu commence. D'ordinaire, par le logo du studio. Une adresse terminée par « #titre », « #bouteille »…
 * ouvre directement cet écran : pratique pour revoir un seul passage.
 */

/** Les écrans du jeu, dans l'ordre où ils s'enchaînent (voir docs/ecran-titre.md). */
export const ECRANS = ['titre', 'marche', 'montee', 'ouverture', 'menu', 'bouteille'] as const;
export type Ecran = (typeof ECRANS)[number];

/**
 * Les noms qu'on écrit dans une adresse. Attention : « titre » est le nom, dans le code, de la séquence titre du studio
 * (TitreScene, reprise telle quelle d'un jeu à l'autre) ; dans une adresse, « #titre » veut dire l'écran titre du jeu.
 */
const NOMS: Record<string, Ecran> = { titre: 'menu', studio: 'titre', fenetre: 'ouverture', intro: 'marche' };

/** Le premier écran, d'après la fin de l'adresse (« #titre »). Un nom inconnu : on commence au studio. */
export function premierEcran(hash: string): Ecran {
  const nom = hash.replace(/^#/, '').toLowerCase();
  if (NOMS[nom]) return NOMS[nom];
  return (ECRANS as readonly string[]).includes(nom) ? (nom as Ecran) : 'titre';
}
