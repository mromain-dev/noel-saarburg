/**
 * Le fil du jeu : l'ordre des haltes, et où en est le joueur. Commun à tout le jeu, sans Phaser.
 * La route est le fil rouge : après chacune de ses cinq étapes, une épreuve. Voir docs/progression.md.
 *
 * Une halte, c'est un morceau du jeu qui se finit : la ville, la chambre, une étape de la route, une épreuve.
 * La partie tient en un nombre : le rang de la halte à jouer. C'est tout ce que la sauvegarde garde.
 */

/** Les six épreuves, dans l'ordre où on les joue. */
export const EPREUVES = ['relais', 'chalet', 'etangs', 'plaine', 'evasion', 'parc'] as const;
export type Epreuve = (typeof EPREUVES)[number];

/** Les haltes, dans l'ordre. La dernière, « fin », n'est pas un écran : y être, c'est avoir fini le jeu. */
export const FIL = [
  'ville',
  'chambre',
  'route-1',
  'relais',
  'route-2',
  'chalet',
  'route-3',
  'etangs',
  'route-4',
  'plaine',
  'route-5',
  'evasion',
  'parc',
  'fin',
] as const;
export type Halte = (typeof FIL)[number];

/**
 * Le numéro de la disquette demandée avant une épreuve. Il se compte (décidé pour Noël, PLAN_NOEL.md, partie 2) :
 * la ville et la route tiennent sur la première ; puis chaque épreuve qui a son écran prend le numéro suivant.
 * Avec toutes les épreuves : 2 à 7. À Noël, avec les étangs, la plaine et le vol : 2, 3, 4.
 * `existe` dit si une halte a son écran. L'épreuve demandée compte toujours : sa disquette porte au moins le 2.
 */
export function disquette(epreuve: Epreuve, existe: (halte: Halte) => boolean = () => true): number {
  let numero = 1;
  for (const e of EPREUVES) {
    if (existe(e) || e === epreuve) numero++;
    if (e === epreuve) break;
  }
  return numero;
}

/** Ce qu'on touche dans la chambre, et la halte où chacun mène une fois le jeu fini. Le poste mène à la route entière. */
export const JOUETS = {
  chat: 'ville',
  poste: 'route-1',
  micro: 'relais',
  boule: 'chalet',
  toupie: 'etangs',
  dinosaure: 'plaine',
  navette: 'evasion',
  fenetre: 'parc',
} as const satisfies Record<string, Halte>;
export type Jouet = keyof typeof JOUETS;

/**
 * Les choses de la chambre qui passent du noir et blanc à la couleur (docs/hub.md, « Les couleurs qui reviennent »).
 * La première, la vue par la fenêtre, est toujours en couleur. Leur rang sert de numéro dans la carte des choses
 * (assets/chambre/choses.png) : ne pas changer l'ordre sans refaire la carte (scripts/maquette-chambre.ts).
 */
export const CHOSES = [
  'vue', 'chat', 'parquet', 'poste', 'coffre', 'chevets', 'boule', 'litGauche', 'armoire', 'toupie', 'tapis',
  'afficheDino', 'dinosaure', 'lampes', 'papier', 'afficheFusee', 'navette', 'fenetre', 'litDroit',
] as const;
export type Chose = (typeof CHOSES)[number];

/**
 * Ce qui reprend ses couleurs quand chaque halte est finie, dans l'ordre du fil. La route (le temps de l'adulte) colore
 * le cadre de la chambre, du sol vers le plafond ; chaque épreuve (le monde de l'enfant), son jouet et ce qui console.
 */
export const RETOURS: readonly (readonly [Halte, readonly Chose[]])[] = [
  ['ville', ['chat']],
  ['route-1', ['parquet']],
  ['relais', ['poste']],
  ['route-2', ['coffre', 'chevets']],
  ['chalet', ['boule', 'litDroit']],
  ['route-3', ['armoire']],
  ['etangs', ['toupie', 'tapis']],
  ['route-4', ['afficheDino']],
  ['plaine', ['dinosaure', 'lampes']],
  ['route-5', ['papier', 'afficheFusee']],
  ['evasion', ['navette']],
  ['parc', ['fenetre', 'litGauche']],
];

/** Les choses en couleur une fois la halte `halte` finie (et toutes celles d'avant, même sautées). La vue l'est toujours. */
export function chosesEnCouleur(halte: Halte): Set<Chose> {
  const rang = FIL.indexOf(halte);
  const en = new Set<Chose>(['vue']);
  for (const [h, choses] of RETOURS) if (FIL.indexOf(h) <= rang) for (const c of choses) en.add(c);
  return en;
}

/**
 * L'état d'un jouet dans la chambre :
 * - endormi : sa halte n'est pas faite, il est là, immobile ;
 * - appelle : le poste, tant que le jeu n'est pas fini : c'est par lui qu'on repart sur la route ;
 * - eveille : sa halte est faite, il porte sa trace, mais on ne rejoue pas encore ;
 * - ouvert : le jeu est fini, le toucher mène droit à sa halte.
 */
export type EtatDuJouet = 'endormi' | 'appelle' | 'eveille' | 'ouvert';

export interface Progression {
  /** Le rang, dans le fil, de la halte à jouer. Au dernier rang (« fin »), le jeu est fini. */
  rang: number;
}

const DERNIER = FIL.length - 1;

/** Une partie neuve : tout commence par la ville. */
export function partieNeuve(): Progression {
  return { rang: 0 };
}

/** La halte à jouer. */
export function halteEnCours(progression: Progression): Halte {
  return FIL[borner(progression.rang)];
}

/** Le jeu est fini : la chambre est ouverte, chaque jouet mène à sa halte. */
export function jeuFini(progression: Progression): boolean {
  return borner(progression.rang) === DERNIER;
}

/** Cette halte est derrière nous. */
export function estFaite(progression: Progression, halte: Halte): boolean {
  return FIL.indexOf(halte) < borner(progression.rang);
}

/**
 * Une halte vient d'être finie. On n'avance que si c'était la halte en cours :
 * rejouer une halte déjà faite, ou en finir une ouverte par son adresse, ne change rien.
 */
export function finir(progression: Progression, halte: Halte): Progression {
  if (halte === 'fin' || halte !== halteEnCours(progression)) return progression;
  return { rang: borner(progression.rang) + 1 };
}

/**
 * Saute les haltes qui n'existent pas encore : le jeu se joue du début à la fin à tout moment du chantier.
 * `existe` dit si une halte a son écran. La « fin » existe toujours.
 */
export function sauter(progression: Progression, existe: (halte: Halte) => boolean): Progression {
  let rang = borner(progression.rang);
  while (rang < DERNIER && !existe(FIL[rang])) rang++;
  return rang === progression.rang ? progression : { rang };
}

/** La première halte après `halte` qui a son écran (ou la « fin ») : là où mène le passage. */
export function suivante(halte: Halte, existe: (halte: Halte) => boolean): Halte {
  let rang = FIL.indexOf(halte) + 1;
  while (rang < DERNIER && !existe(FIL[rang])) rang++;
  return FIL[Math.min(rang, DERNIER)];
}

/**
 * Une halte vient d'être finie, peut-être plus loin que la halte en cours : la route courue d'une traite finit
 * toutes ses étapes à la fois. On avance tant que la halte en cours est une étape de la route (ou n'a pas d'écran),
 * jusqu'à `halte` comprise. Une épreuve qui a son écran, rencontrée en chemin, arrête l'avance : elle reste à jouer.
 * Une halte qui n'est ni en cours ni devant (ouverte par son adresse) ne change rien.
 */
export function finirJusqua(progression: Progression, halte: Halte, existe: (halte: Halte) => boolean): Progression {
  const cible = FIL.indexOf(halte);
  if (halte === 'fin' || cible < 0) return progression;
  let p = sauter(progression, existe);
  const avance = () => !jeuFini(p) && p.rang <= cible && (p.rang === cible || etapeDeLaRoute(halteEnCours(p)) !== null);
  // Rien n'a avancé (une halte rejouée, ou ouverte par son adresse) : la partie reste telle quelle, la sauvegarde aussi.
  if (!avance()) return progression;
  while (avance()) p = sauter(finir(p, halteEnCours(p)), existe);
  return p;
}

/** L'étape de la route d'une halte, de 0 à 4 ; null si ce n'est pas la route. */
export function etapeDeLaRoute(halte: Halte): number | null {
  const trouve = /^route-([1-5])$/.exec(halte);
  return trouve ? Number(trouve[1]) - 1 : null;
}

/** L'épreuve d'une halte ; null si ce n'en est pas une. */
export function epreuveDe(halte: Halte): Epreuve | null {
  return (EPREUVES as readonly string[]).includes(halte) ? (halte as Epreuve) : null;
}

/**
 * L'heure à la fenêtre de la chambre, de 0 à 3 : la nuit de Noël sous la neige, la nuit claire (le chalet fait),
 * l'aube (la plaine faite), le matin de Noël (l'évasion faite). Voir docs/hub.md.
 */
export function heure(progression: Progression): 0 | 1 | 2 | 3 {
  if (estFaite(progression, 'evasion')) return 3;
  if (estFaite(progression, 'plaine')) return 2;
  if (estFaite(progression, 'chalet')) return 1;
  return 0;
}

/** L'état d'un jouet de la chambre. */
export function etatDuJouet(progression: Progression, jouet: Jouet): EtatDuJouet {
  if (jeuFini(progression)) return 'ouvert';
  if (jouet === 'poste') return 'appelle';
  return estFaite(progression, JOUETS[jouet]) ? 'eveille' : 'endormi';
}

const MARQUE = 'fil1:';

/** La partie, en texte, pour la garder. */
export function enTexte(progression: Progression): string {
  return MARQUE + halteEnCours(progression);
}

/**
 * La partie, relue. On garde le nom de la halte, pas son rang : si le fil change un jour, une partie gardée
 * retombe sur la bonne halte. Un texte vide, abîmé ou d'une halte inconnue rend une partie neuve.
 */
export function depuisLeTexte(texte: string | null | undefined): Progression {
  if (typeof texte !== 'string' || !texte.startsWith(MARQUE)) return partieNeuve();
  const rang = (FIL as readonly string[]).indexOf(texte.slice(MARQUE.length));
  return rang < 0 ? partieNeuve() : { rang };
}

function borner(rang: number): number {
  return Number.isInteger(rang) ? Math.max(0, Math.min(DERNIER, rang)) : 0;
}
