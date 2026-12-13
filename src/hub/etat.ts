/**
 * La chambre d'enfant, d'où partent les niveaux (docs/hub.md, PLAN_HUB.md). Sans Phaser : un état, une fonction
 * `avancer`, des événements. L'écran les joue. Une suite d'actions rejoue toujours la même visite.
 *
 * Version de la maquette (13 décembre 2026) : neuf choses, le poste fait partir sans gros plan, pas encore de musique.
 */
import { type Halte, type Jouet, JOUETS, type Progression, estFaite, etatDuJouet, halteEnCours, heure, jeuFini } from '../jeu/progression';

/** Les neuf choses à toucher, de gauche à droite : l'ordre du curseur et des touches 1 à 9. */
export const CHOSES = ['litGauche', 'toupie', 'dinosaure', 'poste', 'fenetre', 'navette', 'litDroit', 'chat', 'armoire'] as const;
export type Chose = (typeof CHOSES)[number];

export interface Rect {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

/** Le rectangle de chaque chose, sur l'image dessinée par code (à relever à nouveau sur l'image finale). */
export const RECTS: Readonly<Record<Chose, Rect>> = {
  litGauche: { x: 2, y: 106, largeur: 110, hauteur: 104 },
  toupie: { x: 118, y: 195, largeur: 20, hauteur: 22 },
  dinosaure: { x: 96, y: 158, largeur: 60, hauteur: 46 },
  poste: { x: 143, y: 93, largeur: 46, hauteur: 44 },
  fenetre: { x: 108, y: 16, largeur: 104, hauteur: 88 },
  navette: { x: 162, y: 172, largeur: 68, hauteur: 34 },
  litDroit: { x: 204, y: 106, largeur: 58, hauteur: 98 },
  chat: { x: 222, y: 124, largeur: 30, hauteur: 38 },
  armoire: { x: 262, y: 2, largeur: 58, hauteur: 212 },
};

/** Sous le doigt, l'objet passe avant le meuble : le chat avant le lit, la navette avant le tapis. */
const DEVANT: readonly Chose[] = ['chat', 'toupie', 'navette', 'dinosaure', 'poste', 'armoire', 'fenetre', 'litDroit', 'litGauche'];

/** La chose sous un point de l'écran, ou null. `rects` : ceux du plan montré (par code, ou en images). */
export function choseEn(x: number, y: number, rects: Readonly<Record<Chose, Rect>> = RECTS): Chose | null {
  for (const c of DEVANT) {
    const r = rects[c];
    if (x >= r.x && y >= r.y && x < r.x + r.largeur && y < r.y + r.hauteur) return c;
  }
  return null;
}

/** Ce que le joueur fait dans la chambre : bouger le curseur, toucher la chose sous lui, ou en toucher une droit. */
export type ActionDeLaChambre = 'gauche' | 'droite' | 'agir' | { toucher: Chose };

export type ModeDeLaChambre = 'arrivee' | 'chambre' | 'depart' | 'retour' | 'parti' | 'quitte';

export type EvenementDeLaChambre = 'cloche' | 'curseur' | 'regarde' | 'voix' | 'depart' | 'parti' | 'retour' | 'quitte';

/** Les durées, en pas de 1/50 de seconde. */
export const DUREES_DE_LA_CHAMBRE = {
  /** La chambre sort du blanc, de la fenêtre vers les bords. */
  arrivee: 150,
  /** La seconde ligne du journal, à l'arrivée. */
  secondeLigne: 110,
  /** L'éclat blanc gagne l'écran, depuis le poste (ou le jouet). */
  depart: 70,
  /** Le noir, quand on prend le chat dans ses bras. */
  retour: 60,
} as const;

export interface EtatDeLaChambre {
  mode: ModeDeLaChambre;
  /** Le rang, dans CHOSES, de la chose sous le curseur. */
  curseur: number;
  progression: Progression;
  /** Quelles haltes ont leur écran (src/scenes/fil.ts). */
  existe: (halte: Halte) => boolean;
  /** Les pas depuis le début de la visite. */
  pas: number;
  /** Les pas passés dans le mode en cours. */
  depuis: number;
  /** Les deux dernières lignes du journal. */
  journal: string[];
  /** Le poste a parlé : le toucher encore fait partir. */
  voixEntendue: boolean;
  /** Le chat a été touché une fois : une seconde fois, on rentre. */
  chatTouche: boolean;
  /** La chose d'où part l'éclat, et la halte où l'on va. */
  depart: { chose: Chose; halte: Halte } | null;
}

/** Le plus de lettres d'une ligne du journal : 320 pixels, 6 par lettre. */
export const LETTRES = 53;

/** Les lignes du journal (docs/hub.md, « Les textes »). Le jeu dit « tu ». Aucun prénom, aucune marque. */
export const TEXTES = {
  arrivee: 'Une chambre. Deux lits. Dehors, il neige sur le parc.',
  arriveeEnsuite: 'Sur le coffre, un petit poste grésille.',
  retourDansLaChambre: 'La chambre. Le petit poste grésille toujours.',
  matin: "La chambre, au matin. Tout a repris ses couleurs.",
  litDroit: 'Un petit lit. La couette est encore tiède.',
  litGauche: 'Un autre lit, tout pareil. Il est fait au carré.',
  chat: "Le chat en peluche. Il a l'air tout neuf.",
  chatEncore: 'Tu le prends dans tes bras.',
  fenetreLaNuit: 'Un parc sous la neige. Une balançoire, deux sièges.',
  fenetreNuitClaire: 'La neige a cessé. La lune est sur le parc.',
  fenetreAube: 'Le ciel rosit derrière la balançoire.',
  fenetreLeMatin: 'Le soleil se lève sur le parc.',
  dinosaure: 'Un dinosaure. Sur son dos, une cabine vide.',
  navette: 'Une navette blanche. Personne aux commandes.',
  armoire: 'Une grande armoire. Elle est fermée à clé.',
  toupie: "Une toupie. Elle attend qu'on la lance.",
  eveille: "Il a l'air content.",
  toupieEveillee: 'Elle tourne encore, tout doucement.',
  pasEncore: "Il dort encore. Ce sera pour plus tard.",
  // La voix dans le poste, hachée par le grésillement tant que le relais n'est pas fait (docs/hub.md, « Le poste, de près »).
  voixHachee: "... tu m'ent... ? ... la route... viens...",
  voix: 'Tu es là ? Tourne le bouton. Je te guide.',
  tourner: 'Tu tournes le bouton.',
} as const;

/** `halte` : pour les essais, la halte où l'on en est. `arrivee` : on vient de la ville, la chambre sort du blanc. */
export function etatDeLaChambre(progression: Progression, existe: (halte: Halte) => boolean, arrivee = false): EtatDeLaChambre {
  const e: EtatDeLaChambre = {
    mode: arrivee ? 'arrivee' : 'chambre',
    curseur: CHOSES.indexOf('poste'),
    progression,
    existe,
    pas: 0,
    depuis: 0,
    journal: [],
    voixEntendue: false,
    chatTouche: false,
    depart: null,
  };
  if (!arrivee) ecrire(e, jeuFini(progression) ? TEXTES.matin : TEXTES.retourDansLaChambre);
  return e;
}

function ecrire(e: EtatDeLaChambre, ligne: string): void {
  e.journal.push(ligne);
  if (e.journal.length > 2) e.journal.shift();
}

function changer(e: EtatDeLaChambre, mode: ModeDeLaChambre): void {
  e.mode = mode;
  e.depuis = 0;
}

/** Le jouet d'une chose, si elle mène à une halte. Les lits et l'armoire ne mènent nulle part. */
function jouetDe(chose: Chose): Jouet | null {
  return chose in JOUETS ? (chose as Jouet) : null;
}

/** La halte où le poste fait partir : celle où l'on en est ; le jeu fini, la route entière. */
export function halteDuPoste(e: EtatDeLaChambre): Halte {
  return jeuFini(e.progression) ? JOUETS.poste : halteEnCours(e.progression);
}

function partir(e: EtatDeLaChambre, chose: Chose, halte: Halte, ev: EvenementDeLaChambre[]): void {
  e.depart = { chose, halte };
  changer(e, 'depart');
  ev.push('depart', 'cloche');
}

function toucher(e: EtatDeLaChambre, chose: Chose, ev: EvenementDeLaChambre[]): void {
  e.curseur = CHOSES.indexOf(chose);
  if (chose !== 'chat') e.chatTouche = false;
  const fini = jeuFini(e.progression);
  if (chose === 'poste') {
    // Une première fois, la voix ; une seconde, on tourne le bouton.
    if (!e.voixEntendue) {
      e.voixEntendue = true;
      // Hachée pendant l'étape 1 de la route, nette ensuite (PLAN_NOEL.md, partie 2).
      ecrire(e, estFaite(e.progression, 'route-1') ? TEXTES.voix : TEXTES.voixHachee);
      ev.push('voix');
      return;
    }
    ecrire(e, TEXTES.tourner);
    partir(e, 'poste', halteDuPoste(e), ev);
    return;
  }
  if (chose === 'chat') {
    if (!e.chatTouche) {
      e.chatTouche = true;
      ecrire(e, TEXTES.chat);
      ev.push('regarde');
      return;
    }
    ecrire(e, TEXTES.chatEncore);
    // Le jeu fini, le chat rouvre la ville ; avant, il ramène au présent : l'écran titre, la partie gardée.
    if (fini) partir(e, 'chat', JOUETS.chat, ev);
    else {
      changer(e, 'retour');
      ev.push('retour');
    }
    return;
  }
  const jouet = jouetDe(chose);
  if (jouet && jouet !== 'fenetre') {
    const etat = etatDuJouet(e.progression, jouet);
    const halte = JOUETS[jouet];
    if (etat === 'ouvert' && e.existe(halte)) {
      partir(e, chose, halte, ev);
      return;
    }
    if (etat === 'ouvert') ecrire(e, TEXTES.pasEncore);
    else if (etat === 'eveille') ecrire(e, chose === 'toupie' ? TEXTES.toupieEveillee : TEXTES.eveille);
    else ecrire(e, TEXTES[chose as 'toupie' | 'dinosaure' | 'navette']);
    ev.push('regarde');
    return;
  }
  if (chose === 'fenetre') {
    const h = heure(e.progression);
    ecrire(e, [TEXTES.fenetreLaNuit, TEXTES.fenetreNuitClaire, TEXTES.fenetreAube, TEXTES.fenetreLeMatin][h]);
  } else ecrire(e, TEXTES[chose as 'litGauche' | 'litDroit' | 'armoire']);
  ev.push('regarde');
}

/** Avance d'un pas. `action` : ce que le joueur fait à ce pas, ou null. Rend ce qui est arrivé. */
export function avancer(e: EtatDeLaChambre, action: ActionDeLaChambre | null): EvenementDeLaChambre[] {
  const ev: EvenementDeLaChambre[] = [];
  e.pas++;
  e.depuis++;
  if (e.mode === 'arrivee') {
    if (e.depuis === 1) {
      ev.push('cloche');
      ecrire(e, TEXTES.arrivee);
    }
    if (e.depuis === DUREES_DE_LA_CHAMBRE.secondeLigne) ecrire(e, TEXTES.arriveeEnsuite);
    if (e.depuis >= DUREES_DE_LA_CHAMBRE.arrivee) changer(e, 'chambre');
    return ev;
  }
  if (e.mode === 'depart') {
    if (e.depuis >= DUREES_DE_LA_CHAMBRE.depart) {
      changer(e, 'parti');
      ev.push('parti');
    }
    return ev;
  }
  if (e.mode === 'retour') {
    if (e.depuis >= DUREES_DE_LA_CHAMBRE.retour) {
      changer(e, 'quitte');
      ev.push('quitte');
    }
    return ev;
  }
  if (e.mode !== 'chambre' || action === null) return ev;
  if (action === 'gauche' || action === 'droite') {
    e.curseur = (e.curseur + (action === 'gauche' ? CHOSES.length - 1 : 1)) % CHOSES.length;
    e.chatTouche = false;
    ev.push('curseur');
  } else if (action === 'agir') toucher(e, CHOSES[e.curseur], ev);
  else toucher(e, action.toucher, ev);
  return ev;
}
