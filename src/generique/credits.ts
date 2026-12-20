/**
 * Les lignes du générique (assets/generique/README.md) : neuf blocs, dans l'ordre des épreuves du jeu.
 * Chaque bloc : la capture d'un jeu de l'époque, à gauche, et son crédit ; des rôles imaginaires au centre ;
 * la photo de quelqu'un qui a fait ce jeu-là, à droite, 30 lignes plus bas, et le nom de son photographe ;
 * le premier rôle est le sien. Proposés par Claude et validés par Mathieu le 20 décembre 2026 ; chaque photo
 * accordée à son jeu le même jour, à la demande de Mathieu (assets/generique/README.md, « Les photos »).
 *
 * Les noms des jeux de l'époque ne s'écrivent qu'ici (CLAUDE.md, « Droits »).
 */

export interface Role {
  /** Le rôle, en lettres d'or. */
  readonly role: string;
  /** Une précision, en petit, sous le rôle. */
  readonly precision?: string;
  /** Le nom, en grosses lettres chromées. */
  readonly nom: string;
}

export interface Bloc {
  /** La capture, `assets/generique/<capture>.png` ; absente, un cadre vide. */
  readonly capture: string;
  readonly titre: string;
  readonly studio: string;
  readonly annee: string;
  /** La photo, `assets/generique/<photo>.png`. */
  readonly photo: string;
  /** L'auteur et la licence de la photo, écrits sous elle (les licences libres le demandent). */
  readonly creditPhoto: string;
  readonly roles: readonly Role[];
}

/** La première chose qui monte, avant les blocs : le titre en grandes lettres, l'aveu en petit (Mathieu, 20 décembre 2026). */
export const EN_TETE = {
  titre: 'Ont participé à ce jeu',
  aveu: '(en fait non, mais on aurait bien aimé)',
} as const;

export const BLOCS: readonly Bloc[] = [
  {
    capture: 'jeu-lotus-elan',
    titre: 'Lotus Turbo Challenge 2',
    studio: 'Magnetic Fields / Gremlin',
    annee: '1991',
    photo: 'dev-shaun-southern',
    creditPhoto: 'Photo : Amiga Germany Fanzine',
    roles: [
      { role: 'Cantonnier en chef', precision: 'virages, brouillard et neige compris', nom: 'Shaun Southern' },
      { role: 'Conseiller en conduite de nuit', precision: 'il parle, mais il ne klaxonne pas', nom: 'KITT' },
      { role: 'Responsable du recul des années', precision: '88 miles à l’heure, pas plus', nom: 'Doc Brown' },
    ],
  },
  {
    capture: 'jeu-voyageurs-du-temps',
    titre: 'Les Voyageurs du Temps',
    studio: 'Delphine Software',
    annee: '1989',
    photo: 'dev-paul-cuisset',
    creditPhoto: 'Photo : Abandonware France',
    roles: [
      { role: 'Horloger des allers-retours', precision: 'billet retour garanti', nom: 'Paul Cuisset' },
      { role: 'Régisseur de l’espace-temps', precision: 'décors de 1986 fournis', nom: 'le Docteur' },
      { role: 'Standardiste, ligne « maison »', nom: 'E.T.' },
      { role: 'Archéologue des disquettes', nom: 'Indiana Jones' },
    ],
  },
  {
    capture: 'jeu-dune',
    titre: 'Dune',
    studio: 'Cryo / Virgin Games',
    annee: '1992',
    photo: 'dev-philippe-ulrich',
    creditPhoto: 'Photo : Phil Ulrich, CC BY-SA 4.0',
    roles: [
      { role: 'Compositeur du vent dans les congères', nom: 'Philippe Ulrich' },
      { role: 'Ramoneur de la cheminée', precision: 'passage le 24 au soir', nom: 'le Père Noël' },
      { role: 'Préparateur des repas de Bruno Bonnel', precision: 'sangliers compris', nom: 'Obélix' },
    ],
  },
  {
    capture: 'jeu-spindizzy-worlds',
    titre: 'Spindizzy Worlds',
    studio: 'Activision',
    annee: '1990',
    photo: 'dev-paul-shirley',
    creditPhoto: 'Photo : Amstrad Computer User, 1987',
    roles: [
      { role: 'Terrassier des étangs gelés', precision: 'pentes et collines sur commande', nom: 'Paul Shirley' },
      { role: 'Polisseur de glace', nom: 'Snoopy' },
      { role: 'Compteur d’étoiles', precision: 'treize, on a recompté', nom: 'le Petit Prince' },
    ],
  },
  {
    capture: 'jeu-shadow-of-the-beast',
    titre: 'Shadow of the Beast',
    studio: 'Reflections / Psygnosis',
    annee: '1989',
    photo: 'dev-roger-dean',
    creditPhoto: 'Photo : Steve Knight, CC BY 2.0',
    roles: [
      { role: 'Peintre des montagnes au loin', precision: 'et du dinosaure, en plus gentil', nom: 'Roger Dean' },
      { role: 'Conseiller technique du dinosaure', nom: 'Casimir' },
      { role: 'Responsable des berceuses', precision: 'un morceau de sucre aide', nom: 'Mary Poppins' },
    ],
  },
  {
    capture: 'jeu-turrican-2',
    titre: 'Turrican 2',
    studio: 'Factor 5 / Rainbow Arts',
    annee: '1991',
    photo: 'dev-chris-huelsbeck',
    creditPhoto: 'Photo : Tim Bartel, CC BY-SA 2.0',
    roles: [
      { role: 'Chef d’orchestre à quatre voies', nom: 'Chris Hülsbeck' },
      { role: 'Pilote d’essai de la navette', precision: 'loopings compris', nom: 'Han Solo' },
      { role: 'Copilote', precision: 'poils sur les sièges', nom: 'Chewbacca' },
      { role: 'Pâtissier-artificier', precision: 'bonbons qui éclatent', nom: 'Willy Wonka' },
    ],
  },
  {
    capture: 'jeu-dyna-blaster',
    titre: 'Dyna Blaster',
    studio: 'Hudson Soft / Ubi Soft',
    annee: '1991',
    photo: 'dev-jun-chikuma',
    creditPhoto: 'Photo : June Chikuma, via Kotaku',
    roles: [
      { role: 'Musique des batailles de boules de neige', nom: 'Jun Chikuma' },
      { role: 'Logistique au sol', precision: 'il ne prend pas l’avion', nom: 'Barracuda' },
      { role: 'Régisseur du pont de Saarburg', precision: 'tout le monde passe', nom: 'Gandalf' },
    ],
  },
  {
    capture: 'jeu-another-world',
    titre: 'Another World',
    studio: 'Delphine Software',
    annee: '1991',
    photo: 'dev-eric-chahi',
    creditPhoto: 'Photo : Ceridwen, CC BY-SA 3.0',
    roles: [
      { role: 'Peintre des deux lunes', nom: 'Éric Chahi' },
      { role: 'Graphiste stagiaire, département marketing', nom: 'Gaston Lagaffe' },
      { role: 'Réparateur de la photocopieuse', precision: 'avec un trombone', nom: 'MacGyver' },
      { role: 'Directeur des opérations du bâtiment B', precision: 'le bâtiment A est en travaux depuis 1986', nom: 'Inspecteur Gadget' },
    ],
  },
  {
    capture: 'jeu-lemmings',
    titre: 'Lemmings',
    studio: 'DMA Design / Psygnosis',
    annee: '1991',
    photo: 'dev-mike-dailly',
    creditPhoto: 'Photo : Steve Hammond, CC BY-SA 2.0',
    roles: [
      { role: 'Berger des petits bonshommes', precision: 'aucun de perdu', nom: 'Mike Dailly' },
      { role: 'Surveillance de l’humidité après minuit', precision: 'rien à signaler', nom: 'Gizmo' },
      { role: 'Contrôle qualité', precision: 'encore une dernière chose', nom: 'Columbo' },
      { role: 'Gourou de la méditation', precision: 'sans numéro d’erreur', nom: 'Maître Yoda' },
    ],
  },
];

/**
 * L'équipe du jeu, après les blocs, une ligne sous l'autre (« Rôle », puis « Nom ») : à écrire par Mathieu.
 * Vide, le générique passe directement au nom du studio.
 */
export const EQUIPE: readonly Role[] = [];

/** Le studio qui présente le jeu : il signe le mot de la fin, en petites lettres d'or. */
export const STUDIO = 'Infinite Mega Stars';

/**
 * Le mot de la fin, au milieu de l'écran devant le mur, quand la musique de l'intro se pose, ligne par ligne,
 * en grandes lettres. Écrit par Mathieu le 20 décembre 2026, à la place du nom du studio seul.
 * C'est la seule ligne du jeu qui s'adresse à Pierre (voir CLAUDE.md, « Écriture ») : elle vient après le jeu, signée.
 */
export const MOT_DE_LA_FIN: readonly string[] = [
  'Merci à tous ces jeux',
  'qui ont bercé notre enfance.',
  'Joyeux Noël',
  'et bon anniversaire,',
  'mon frère.',
];
/** Entre le mot de la fin et la signature. */
export const AVANT_LA_SIGNATURE = 6;
