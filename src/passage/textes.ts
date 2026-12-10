/**
 * La ligne de la voix avant chaque épreuve : le poste grésille, l'enfant dit une phrase, puis la cloche.
 * Elles viennent des documents des épreuves (« Le passage »). Une apostrophe droite ; l'écran écrit tout en capitales.
 * 53 lettres au plus (la largeur de l'écran), « tu », aucun prénom (docs/progression.md, règles 6 et 7).
 */
import type { Epreuve } from '../jeu/progression';

export const VOIX_DU_PASSAGE: Readonly<Record<Epreuve, string>> = {
  // Hachée, comme pendant toute l'étape 1 : la voix ne passe pas encore (docs/relais.md).
  relais: "All... ? ... m'entends ? ... plus rien...",
  chalet: 'Il fait froid, ici. Chez nous, il y avait le poêle.',
  etangs: 'Tu sais patiner ? Moi oui. Regarde !',
  plaine: "J'ai sommeil. Tu restes là, dis ?",
  evasion: "C'est toi, en bas ? Je vois tes phares. Monte !",
  // Pas de voix dans le poste : l'enfant est là. Une ligne du journal (docs/parc.md).
  parc: "Le matin. Dehors, quelqu'un t'attend.",
};

/** Le plus de lettres d'une ligne : 320 pixels, 6 par lettre. */
export const LETTRES_DE_LA_VOIX = 53;
