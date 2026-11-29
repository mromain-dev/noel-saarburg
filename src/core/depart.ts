/**
 * Par où le jeu commence. D'ordinaire, par le studio. Une adresse terminée par « #titre », « #bouteille »…
 * ouvre directement cet écran : pratique pour revoir un seul passage.
 */

/** Les écrans du jeu, dans l'ordre où ils s'enchaînent (voir docs/ecran-titre.md). */
export const ECRANS = ['studio', 'marche', 'montee', 'ouverture', 'menu', 'bouteille'] as const;
export type Ecran = (typeof ECRANS)[number];

/** D'autres noms pour le même écran, plus parlants dans une adresse. */
const AUTRES_NOMS: Record<string, Ecran> = { titre: 'menu', fenetre: 'ouverture', intro: 'marche' };

/** Le premier écran, d'après la fin de l'adresse (« #titre »). Un nom inconnu : on commence au studio. */
export function premierEcran(hash: string): Ecran {
  const nom = hash.replace(/^#/, '').toLowerCase();
  if ((ECRANS as readonly string[]).includes(nom)) return nom as Ecran;
  return AUTRES_NOMS[nom] ?? 'studio';
}
