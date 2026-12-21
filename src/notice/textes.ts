/**
 * Les textes des notices : l'écran montré avant chaque épreuve (docs/notice.md). Tout est ici, pour les relire d'un coup.
 *
 * Les règles (CLAUDE.md, « Écriture » ; docs/progression.md, « Vécu, jamais dit ») :
 * - le jeu dit « tu » ; l'enfant n'a pas de nom ; aucun nom de jeu d'autrefois ;
 * - on dit les faits de l'histoire et les gestes, rien de plus : jamais ce qu'ils veulent dire, jamais la suite ;
 * - court : une notice se lit en dix secondes.
 *
 * Une ligne tient en `LETTRES` lettres (tests/notice.test.ts le vérifie). Une apostrophe droite ; l'écran écrit tout en capitales.
 * L'histoire : trois lignes au plus. Le but : trois lignes au plus. Les touches : cinq lignes au plus (la pause s'y ajoute seule).
 */

/** Les cinq façons de jouer qui ont leur notice. */
export type Jeu = 'ville' | 'route' | 'etangs' | 'plaine' | 'evasion';

/** Ce que le joueur tient. */
export type Facon = 'clavier' | 'manette' | 'doigt';

/** Une ligne des touches : la touche (en or), et ce qu'elle fait. */
export interface LigneDeTouche {
  touche: string;
  fait: string;
}

export interface TexteDeNotice {
  /** Le nom du lieu. */
  titre: string;
  histoire: readonly string[];
  but: readonly string[];
  touches: Readonly<Record<Facon, readonly LigneDeTouche[]>>;
}

/** Les noms des trois rubriques, et l'invite du bas. */
export const RUBRIQUES = { histoire: "L'histoire", but: 'Le but', touches: 'Les touches' } as const;
export const INVITE: Readonly<Record<Facon, string>> = {
  clavier: 'Appuie sur Entrée pour commencer',
  manette: 'Appuie sur un bouton pour commencer',
  doigt: "Touche l'écran pour commencer",
};

/** La pause, la dernière ligne des touches de chaque notice (src/scenes/pause.ts). */
export const PAUSE: Readonly<Record<Facon, LigneDeTouche>> = {
  clavier: { touche: 'Échap ou P', fait: 'la pause' },
  manette: { touche: 'Start', fait: 'la pause' },
  doigt: { touche: 'Les deux barres', fait: 'la pause' },
};

export const NOTICES: Readonly<Record<Jeu, TexteDeNotice>> = {
  // Après la bouteille. Les touches : src/input/actions.ts, docs/ville.md.
  ville: {
    titre: 'Saarburg',
    histoire: [
      'Tu as trouvé une bouteille dans la Sarre.',
      'Dedans, une lettre du 25 décembre 1986 :',
      'un enfant appelle au secours.',
    ],
    but: ['Trouve la grande maison, devant la cascade.', 'Parle aux habitants : ils savent des choses.'],
    touches: {
      clavier: [
        { touche: 'Flèches', fait: 'avancer, reculer, tourner' },
        { touche: 'Q et D', fait: 'un pas de côté' },
        { touche: 'Espace', fait: 'agir : parler, prendre, ouvrir' },
        { touche: 'F', fait: "te servir de l'objet en main" },
        { touche: '1 à 8', fait: 'choisir un objet' },
      ],
      manette: [
        { touche: 'Croix ou stick', fait: 'avancer, reculer, tourner' },
        { touche: 'L1 et R1', fait: 'un pas de côté' },
        { touche: 'Bouton du bas', fait: 'agir : parler, prendre, ouvrir' },
        { touche: 'Bouton de gauche', fait: "te servir de l'objet en main" },
        { touche: 'Bouton du haut', fait: 'choisir un objet, avec la croix' },
      ],
      doigt: [
        { touche: 'Les flèches', fait: 'marcher, tourner, pas de côté' },
        { touche: 'Toucher la vue', fait: 'agir : parler, prendre, ouvrir' },
        { touche: 'Toucher un objet', fait: 'le prendre en main' },
        { touche: "L'objet en main", fait: "le toucher : t'en servir" },
      ],
    },
  },

  // Avant chaque étape. L'histoire change d'une étape à l'autre : HISTOIRES_DE_LA_ROUTE. Les touches : src/input/conduite.ts.
  route: {
    titre: 'La route',
    histoire: [],
    but: ["Arrive au bout de l'étape avant la fin du temps.", 'Chaque point de contrôle rend du temps.'],
    touches: {
      clavier: [
        { touche: 'Flèches gauche, droite', fait: 'tourner' },
        { touche: 'Flèche haut ou Espace', fait: 'accélérer' },
        { touche: 'Flèche bas', fait: 'freiner' },
        { touche: 'R', fait: 'changer de station' },
      ],
      manette: [
        { touche: 'Croix ou stick', fait: 'tourner' },
        { touche: 'Bouton du bas', fait: 'accélérer' },
        { touche: 'Bouton de gauche', fait: 'freiner' },
        { touche: 'Bouton du haut', fait: 'changer de station' },
      ],
      doigt: [
        { touche: 'Les deux flèches', fait: 'tourner' },
        { touche: 'GAZ', fait: 'accélérer' },
        { touche: 'FREIN', fait: 'freiner' },
        { touche: 'RADIO', fait: 'changer de station' },
      ],
    },
  },

  // Les touches : src/etangs/commandes.ts.
  etangs: {
    titre: 'Les étangs gelés',
    histoire: [
      'La nuit est claire sur les étangs gelés.',
      "L'enfant a chaussé ses patins.",
      'Des étoiles sont tombées sur la glace.',
    ],
    but: [
      'Guide-le sur la glace et ramasse les étoiles.',
      'Pas de frein : la neige et les berges arrêtent.',
      'Rien ne presse.',
    ],
    touches: {
      clavier: [
        { touche: 'Flèches', fait: 'pousser, virer' },
        { touche: 'Espace', fait: 'tournoyer' },
      ],
      manette: [
        { touche: 'Stick ou croix', fait: 'pousser, virer' },
        { touche: 'Bouton du bas', fait: 'tournoyer' },
      ],
      doigt: [
        { touche: 'La croix', fait: 'pousser, virer' },
        { touche: 'TOURNE', fait: 'tournoyer' },
        { touche: 'Toucher la glace', fait: "l'enfant va vers ton doigt" },
      ],
    },
  },

  // Les touches : src/plaine/commandes.ts.
  plaine: {
    titre: 'La plaine',
    histoire: [
      "L'enfant s'est endormi dans une bulle de verre,",
      'sur le dos de son dinosaure. La nuit est longue,',
      'et des ombres viennent sur la plaine.',
    ],
    but: ["Garde les ombres loin de lui jusqu'à l'aube.", 'Tes boules de neige les changent en flocons.'],
    touches: {
      clavier: [
        { touche: 'Flèches gauche, droite', fait: 'marcher' },
        { touche: 'Espace', fait: 'lancer une boule de neige' },
        { touche: 'Flèche bas', fait: 'ramasser de la neige' },
      ],
      manette: [
        { touche: 'Croix ou stick', fait: 'marcher' },
        { touche: 'Bouton du bas', fait: 'lancer une boule de neige' },
        { touche: 'Croix vers le bas', fait: 'ramasser de la neige' },
      ],
      doigt: [
        { touche: 'Les deux flèches', fait: 'marcher' },
        { touche: 'LANCER', fait: 'lancer une boule de neige' },
        { touche: 'RAMASSER', fait: 'ramasser de la neige' },
      ],
    },
  },

  // Les touches : src/evasion/vol/commandes.ts.
  evasion: {
    titre: "L'évasion",
    histoire: [
      "La voiture noire t'a mené à la grande maison.",
      "Dans la pièce aux barreaux, l'enfant t'attend,",
      'aux commandes de sa navette.',
    ],
    but: ["Vole jusqu'au matin, au-dessus de la Sarre.", 'Tire sur ce qui te barre le ciel, ou évite-le.'],
    touches: {
      clavier: [
        { touche: 'Flèches', fait: 'voler' },
        { touche: 'Espace', fait: 'tirer' },
      ],
      manette: [
        { touche: 'Croix ou stick', fait: 'voler' },
        { touche: 'Bouton du bas', fait: 'tirer' },
      ],
      doigt: [
        { touche: 'La croix', fait: 'voler' },
        { touche: 'TIRER', fait: 'tirer' },
        { touche: 'Toucher le ciel', fait: 'la navette suit ton doigt' },
      ],
    },
  },
};

/**
 * L'histoire avant chaque étape de la route (de la première, en 2026, à la cinquième, en 1986).
 * Chaque étape dit son année et son temps : elle se lit seule, quelle que soit l'épreuve d'avant.
 */
export const HISTOIRES_DE_LA_ROUTE: readonly (readonly string[])[] = [
  [
    "Dans la grande maison, il ne restait qu'un chat",
    "en peluche. Il t'a ouvert une chambre d'enfant.",
    "Dans le poste radio, une voix t'appelle.",
  ],
  ['La voix du poste te guide.', "Tu as rattrapé dix ans : c'est 2016.", 'La nuit tombe sur les crêtes.'],
  ['La voix passe de mieux en mieux.', "Tu as rattrapé vingt ans : c'est 2006.", 'Le brouillard monte sur le plateau.'],
  ["Tu as rattrapé trente ans : c'est 1996.", 'La tempête se lève sur la route.'],
  ["Tu as rattrapé quarante ans : c'est 1986.", 'Voici la vallée de la Sarre.', 'La grande maison est au bout de la route.'],
];
