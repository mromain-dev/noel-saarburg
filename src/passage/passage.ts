/**
 * Le passage d'une halte à la suivante (docs/progression.md, « Le passage, toujours le même »), sans Phaser.
 *
 * De la route vers une épreuve : le poste grésille, une ligne de l'enfant, la cloche, puis l'écran
 * « Insère la disquette » : une petite main tend la disquette, on appuie, elle entre dans le lecteur, le noir.
 * D'une épreuve vers la route : la cloche, le regard sur la chambre (trois secondes, sauté tant que la chambre
 * n'existe pas), le noir. Sinon : un simple fondu au noir.
 *
 * Tout se compte en pas fixes de 1/50 de seconde. Pas de hasard : le même passage donne les mêmes événements
 * aux mêmes pas. L'image est dans rendu.ts ; l'écran dans src/scenes/PassageScene.ts.
 */
import { PAS_PAR_SECONDE } from '../config';
import { type Halte, disquette, epreuveDe, etapeDeLaRoute } from '../jeu/progression';
import { VOIX_DU_PASSAGE } from './textes';

/** Les temps d'un passage. */
export type NomDuTemps = 'gresille' | 'voix' | 'cloche' | 'disquette' | 'insere' | 'regard' | 'noir';

export interface Temps {
  nom: NomDuTemps;
  /** Sa durée en pas. La disquette n'en a pas : elle attend un appui. */
  duree: number;
}

/** Ce que le passage demande à l'écran : un son, ou la suite. */
export type Evenement = 'gresille' | 'voix' | 'cloche' | 'disquette' | 'insere' | 'regard' | 'fini';

const S = PAS_PAR_SECONDE;

/** Les durées, en pas. */
export const DUREES = {
  gresille: Math.round(0.6 * S),
  /** Une lettre de la voix s'écrit en tant de pas, comme sur la route. */
  lettre: 2,
  /** La ligne écrite reste encore tant, pour la lire. */
  lecture: 2 * S,
  cloche: Math.round(1.6 * S),
  /** La main arrive avec la disquette. */
  arrivee: Math.round(0.7 * S),
  /** L'enfant commence à tracer l'étiquette, et met tant de pas à la finir. */
  debutDuTrace: 25,
  trace: Math.round(1.8 * S),
  /** La disquette attend un appui, mais pas avant une seconde : on ne la passe pas sans l'avoir vue. */
  garde: S,
  /** La disquette descend dans le lecteur, le moteur tourne, la tête lit : le temps du bruit du lecteur (DUREE_DU_LECTEUR, src/audio/audio.ts). */
  insere: Math.round(3.2 * S),
  /** Le regard sur la chambre. */
  regard: 3 * S,
  noir: Math.round(0.6 * S),
} as const;

export interface PlanDuPassage {
  de: Halte;
  vers: Halte;
  temps: Temps[];
  /** Le numéro sur la disquette, ou null s'il n'y a pas de disquette. */
  disquette: number | null;
  /** La ligne de l'enfant, ou null. */
  voix: string | null;
}

export interface OptionsDuPassage {
  /** Dit si une halte a son écran : la disquette se compte d'après lui. */
  existe: (halte: Halte) => boolean;
}

/** La suite des temps d'un passage, de la halte `de` à la halte `vers`. */
export function planDuPassage(de: Halte, vers: Halte, { existe }: OptionsDuPassage): PlanDuPassage {
  const epreuve = epreuveDe(vers);
  const deLaRoute = etapeDeLaRoute(de) !== null;
  if (epreuve) {
    const voix = VOIX_DU_PASSAGE[epreuve];
    const temps: Temps[] = [];
    // Le poste grésille quand on vient de la route ; avant le parc, l'enfant est là : pas de poste.
    if (deLaRoute) temps.push({ nom: 'gresille', duree: DUREES.gresille });
    temps.push({ nom: 'voix', duree: [...voix].length * DUREES.lettre + DUREES.lecture });
    temps.push({ nom: 'cloche', duree: DUREES.cloche });
    temps.push({ nom: 'disquette', duree: Infinity });
    temps.push({ nom: 'insere', duree: DUREES.insere });
    temps.push({ nom: 'noir', duree: DUREES.noir });
    return { de, vers, temps, disquette: disquette(epreuve, existe), voix };
  }
  if (epreuveDe(de) && etapeDeLaRoute(vers) !== null) {
    const temps: Temps[] = [{ nom: 'cloche', duree: DUREES.cloche }];
    if (existe('chambre')) temps.push({ nom: 'regard', duree: DUREES.regard });
    temps.push({ nom: 'noir', duree: DUREES.noir });
    return { de, vers, temps, disquette: null, voix: null };
  }
  return { de, vers, temps: [{ nom: 'noir', duree: DUREES.noir }], disquette: null, voix: null };
}

export interface EtatDuPassage {
  plan: PlanDuPassage;
  /** Le rang du temps en cours. */
  rang: number;
  /** Les pas passés dans le temps en cours. */
  pas: number;
  /** Les pas depuis le début du passage. */
  total: number;
  commence: boolean;
  fini: boolean;
}

export function etatDuPassage(plan: PlanDuPassage): EtatDuPassage {
  return { plan, rang: 0, pas: 0, total: 0, commence: false, fini: false };
}

/** Le temps en cours (le dernier, une fois fini). */
export function tempsEnCours(e: EtatDuPassage): Temps {
  return e.plan.temps[Math.min(e.rang, e.plan.temps.length - 1)];
}

const ANNONCE: Partial<Record<NomDuTemps, Evenement>> = {
  gresille: 'gresille',
  voix: 'voix',
  cloche: 'cloche',
  disquette: 'disquette',
  insere: 'insere',
  regard: 'regard',
};

function annoncer(t: Temps, evenements: Evenement[]): void {
  const ev = ANNONCE[t.nom];
  if (ev) evenements.push(ev);
}

function passer(e: EtatDuPassage, evenements: Evenement[]): void {
  e.rang++;
  e.pas = 0;
  if (e.rang >= e.plan.temps.length) {
    e.fini = true;
    evenements.push('fini');
  } else annoncer(e.plan.temps[e.rang], evenements);
}

/** La disquette accepte-t-elle un appui ? Seulement une fois là depuis une seconde. */
export function disquettePrete(e: EtatDuPassage): boolean {
  return !e.fini && tempsEnCours(e).nom === 'disquette' && e.pas >= DUREES.garde;
}

/** Avance le passage d'un pas. `appui` : le joueur vient d'appuyer (touche, bouton, doigt). */
export function avancer(e: EtatDuPassage, appui: boolean): Evenement[] {
  const evenements: Evenement[] = [];
  if (e.fini) return evenements;
  if (!e.commence) {
    e.commence = true;
    annoncer(e.plan.temps[0], evenements);
  }
  const t = tempsEnCours(e);
  if (t.nom === 'disquette' && appui && disquettePrete(e)) {
    e.total++;
    passer(e, evenements);
    return evenements;
  }
  e.pas++;
  e.total++;
  if (e.pas >= t.duree) passer(e, evenements);
  return evenements;
}

/** Ce qui est déjà écrit de la ligne de l'enfant (elle reste entière une fois écrite). */
export function voixEcrite(e: EtatDuPassage): string {
  const voix = e.plan.voix ?? '';
  const t = tempsEnCours(e);
  if (t.nom === 'gresille') return '';
  if (t.nom !== 'voix') return voix;
  return [...voix].slice(0, Math.floor(e.pas / DUREES.lettre)).join('');
}

/** La pose de la main qui tend la disquette : elle arrive, elle la tend, elle la lâche. */
export type PoseDeLaMain = 'arrive' | 'tend' | 'lache';

export function poseDeLaMain(e: EtatDuPassage): PoseDeLaMain {
  const t = tempsEnCours(e);
  if (t.nom === 'disquette') return e.pas < DUREES.arrivee ? 'arrive' : 'tend';
  return 'lache';
}

const lisse = (k: number) => k * k * (3 - 2 * k);

/**
 * L'angle de la disquette, en degrés (0 : de face). Elle arrive de profil, puis la main la tourne vers nous ;
 * pendant qu'elle attend, elle balance un peu, tenue par son bord. Lâchée, elle est de face.
 */
export function angleDeLaDisquette(e: EtatDuPassage): number {
  const t = tempsEnCours(e);
  if (t.nom !== 'disquette') return t.nom === 'insere' || t.nom === 'noir' ? 0 : 85;
  if (e.pas < 10) return 85;
  if (e.pas < 45) return 85 * (1 - lisse((e.pas - 10) / 35));
  const u = e.pas - 45;
  return 7 * Math.sin((u / 50) * 1.7) * Math.min(1, u / 40);
}

/** La part de l'étiquette déjà tracée par l'enfant (0 à 1) : il dessine pendant que la disquette se tourne vers nous. */
export function partDuTrace(e: EtatDuPassage): number {
  const t = tempsEnCours(e);
  if (t.nom === 'disquette') return Math.max(0, Math.min(1, (e.pas - DUREES.debutDuTrace) / DUREES.trace));
  return t.nom === 'insere' || t.nom === 'noir' || e.fini ? 1 : 0;
}

/** L'invite sous le lecteur, selon ce que le joueur a en main. `bouton` : le nom du bouton de sa manette. */
export function inviteDuPassage(commande: 'clavier' | 'tactile' | 'manette', bouton = 'A'): string {
  if (commande === 'tactile') return 'TOUCHE POUR INSÉRER';
  if (commande === 'manette') return `${bouton} : INSÉRER`;
  return 'ENTRÉE : INSÉRER';
}

/** Le texte du haut de l'écran de la disquette. */
export function texteDeLaDisquette(numero: number): string {
  return `INSÈRE LA DISQUETTE ${numero}`;
}
