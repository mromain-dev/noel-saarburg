/**
 * La voix de l'enfant (docs/route.md, « La voix ») : le poste posé à l'avant grésille, puis une ligne s'écrit en bas,
 * lettre à lettre. Elle annonce la météo qui vient, les virages durs, le danger de l'étape ; elle réagit aux chocs et
 * aux dérapages. Elle dit « tu ».
 *
 * Jamais deux lignes en cinq secondes. Une même annonce ne revient pas dans l'étape (sa clé reste dans `annonces`),
 * sauf celles qui valent pour un moment (le temps qui vient, la voiture noire perdue) : leur clé s'oublie avec lui.
 * Pas de hasard : ce que la voix dit ne dépend que de la course.
 */

import { PAS_PAR_SECONDE, W } from '../config';
import { LONGUEUR_VOITURE } from './circulation';
import type { EtatDeLaRoute } from './etat';
import { type Meteo, effetsDuMoment } from './meteo';
import { TRONCON, type Trace } from './trace';

/** Les durées de la voix, en pas : une ligne reste tant ; deux lignes jamais plus près ; une lettre s'écrit en tant. */
export const VOIX = {
  duree: Math.round(4.5 * PAS_PAR_SECONDE),
  silence: 5 * PAS_PAR_SECONDE,
  lettre: 2,
  /** Le plus de lettres d'une ligne : la largeur de l'écran (`W` pixels, 6 par lettre). */
  largeur: Math.floor((W - 2) / 6),
} as const;

/** À moins de tant de mètres du bout d'une étape, la voix voit la lueur. */
export const LUEUR_A = 300;

/** Un virage aussi serré, ou plus, est « dur » : la voix prévient. */
export const VIRAGE_DUR = 0.6;

/** Ce que dit l'enfant. Une apostrophe droite ; l'écran écrit tout en capitales. */
export const LIGNES = {
  debut: [
    "Tu m'entends ? Suis la route ! Le chat sait où.",
    'Le soir tombe sur les crêtes !',
    "Il fait nuit. On n'y voit rien !",
    'La tempête ! Tout est blanc !',
    'La vallée ! Tu y es presque !',
  ],
  meteo: {
    eclaircie: "Le ciel s'ouvre ! Tu vas voir loin !",
    neige: 'Il va neiger. Doucement !',
    'grosse-neige': 'Une tempête arrive ! Tiens bien le volant !',
    vent: 'Le vent se lève, il va te pousser !',
    brouillard: 'Le brouillard arrive ! Ouvre grand les yeux !',
    verglas: 'Il gèle ! Attention, ça va glisser !',
  } satisfies Record<Meteo, string>,
  virage: { gauche: 'Ça tourne fort à gauche !', droite: 'Ça tourne fort à droite !' },
  tronc: ['Un arbre est tombé sur la route !', 'Encore un arbre en travers !', 'Attention, un tronc devant !'],
  congere: ['Un gros tas de neige ! Passe à côté !', 'Encore de la neige en tas !'],
  plaque: ['Ça brille par terre ! Ça glisse !', 'Encore du verglas ! Doucement !', 'Du verglas ! Ne tourne pas trop !'],
  tunnel: 'Un tunnel, allume tes yeux !',
  sortie: 'La sortie ! Ça va éblouir !',
  chasseNeige: 'Une lumière orange... le chasse-neige !',
  sonnerie: 'Ça sonne ! Le train va passer !',
  noire: 'La voiture noire ! Ne la perds pas !',
  perdue: "Elle s'éloigne ! Plus vite !",
  derape: 'Attention, ça glisse !',
  choc: ['Aïe !', 'Ouille ! Doucement !', 'Ça va ? Repars vite !'],
  touche: 'Hé ! Attention aux autres !',
  presse: 'Vite, le temps file !',
  /** Le bout d'une étape : là-bas, une lueur (PLAN_NARRATION.md). À la dernière, c'est la grande maison. */
  lueur: 'Là-bas ! Ça brille !',
  arrivee: "C'est là ! La grande maison !",
} as const;

/** Toutes les lignes, à plat (pour les tests). */
export function toutesLesLignes(): string[] {
  const out: string[] = [];
  const ajouter = (v: unknown): void => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach(ajouter);
    else if (v && typeof v === 'object') Object.values(v).forEach(ajouter);
  };
  ajouter(LIGNES);
  return out;
}

/** Une ligne à dire, et la clé qui l'empêche de revenir (aucune : elle peut revenir). */
interface ADire {
  texte: string;
  cle?: string;
}

/** Le nombre d'annonces déjà faites qui commencent par `prefixe`. */
function combien(e: EtatDeLaRoute, prefixe: string): number {
  return e.annonces.filter((a) => a.startsWith(prefixe)).length;
}

/** Une annonce par danger d'un type, au plus `max` dans l'étape, quand il est entre `de` et `a` mètres devant le nez. */
function unDanger(e: EtatDeLaRoute, t: Trace, type: 'tronc' | 'congere' | 'plaque', lignes: readonly string[], de: number, a: number, max: number): ADire | null {
  const n = combien(e, `${type}:`);
  if (n >= max) return null;
  const nez = e.z + LONGUEUR_VOITURE;
  for (let i = 0; i < t.dangers.length; i++) {
    const d = t.dangers[i];
    if (d.type !== type) continue;
    const loin = d.z - nez;
    if (loin < de || loin > a) continue;
    const cle = `${type}:${i}`;
    if (e.annonces.includes(cle)) return null;
    return { texte: lignes[n % lignes.length], cle };
  }
  return null;
}

/** Le danger de l'étape, s'il est devant (chaque étape a le sien, docs/route.md « Les cinq étapes »). */
function leDanger(e: EtatDeLaRoute, t: Trace): ADire | null {
  const nez = e.z + LONGUEUR_VOITURE;
  switch (e.etape) {
    case 0:
      return unDanger(e, t, 'tronc', LIGNES.tronc, 40, 140, 3);
    case 1: {
      const tunnel = t.passages.find((p) => p.type === 'tunnel');
      if (!tunnel) return null;
      const avant = tunnel.debut - nez;
      if (avant > 60 && avant < 180 && !e.annonces.includes('tunnel')) return { texte: LIGNES.tunnel, cle: 'tunnel' };
      const sortie = tunnel.fin - nez;
      if (e.z > tunnel.debut && sortie > 20 && sortie < 120 && !e.annonces.includes('sortie')) return { texte: LIGNES.sortie, cle: 'sortie' };
      return null;
    }
    case 2: {
      const cle = `chasse:${e.chasseNeige}`;
      if (e.annonces.includes(cle)) return null;
      const vu = e.vehicules.some((v) => v.sorte === 'chasse-neige' && !v.range && v.z - nez > 0 && v.z - nez < 150);
      return vu ? { texte: LIGNES.chasseNeige, cle } : null;
    }
    case 3:
      return (
        (effetsDuMoment(e).verglas > 0.5 ? unDanger(e, t, 'plaque', LIGNES.plaque, 0, 80, 3) : null) ?? unDanger(e, t, 'congere', LIGNES.congere, 40, 120, 2)
      );
    default:
      return null;
  }
}

/** Le prochain virage dur, s'il commence entre 40 et 140 mètres devant. */
function leVirage(e: EtatDeLaRoute, t: Trace): ADire | null {
  const nez = e.z + LONGUEUR_VOITURE;
  for (let i = 0; i < t.virages.length; i++) {
    const v = t.virages[i];
    const loin = v.debut * TRONCON - nez;
    if (loin < 40) continue;
    if (loin > 140) return null;
    if (Math.abs(v.courbure) < VIRAGE_DUR) continue;
    const cle = `virage:${i}`;
    if (e.annonces.includes(cle)) return null;
    // Une courbure positive tourne à droite (la poussée du virage va vers la gauche).
    return { texte: v.courbure > 0 ? LIGNES.virage.droite : LIGNES.virage.gauche, cle };
  }
  return null;
}

/** Ce que la voix dirait maintenant, du plus pressé au moins pressé ; `ev` : ce qui vient d'arriver à ce pas. */
export function aDire(e: EtatDeLaRoute, t: Trace, ev: readonly string[]): ADire | null {
  const pas = (cle: string) => !e.annonces.includes(cle);
  if (e.mode === 'arrivee') return pas('arrivee') ? { texte: LIGNES.arrivee, cle: 'arrivee' } : null;
  if (e.passage === 'alerte' && pas('sonnerie')) return { texte: LIGNES.sonnerie, cle: 'sonnerie' };
  const n = e.noire;
  if (n?.perdue && pas('perdue')) return { texte: LIGNES.perdue, cle: 'perdue' };
  if (n?.vue && pas('noire')) return { texte: LIGNES.noire, cle: 'noire' };
  if (e.mode === 'course' && e.etape < 4 && e.z > t.longueur - LUEUR_A && pas('lueur')) return { texte: LIGNES.lueur, cle: 'lueur' };
  if (e.suivante && pas(`meteo:${e.suivante}`)) return { texte: LIGNES.meteo[e.suivante], cle: `meteo:${e.suivante}` };
  const danger = e.mode === 'course' ? leDanger(e, t) : null;
  if (danger) return danger;
  if (e.mode === 'course' && e.z < 400 && pas('debut')) return { texte: LIGNES.debut[e.etape] ?? LIGNES.debut[0], cle: 'debut' };
  const virage = e.mode === 'course' ? leVirage(e, t) : null;
  if (virage) return virage;
  if (ev.includes('choc')) return { texte: LIGNES.choc[e.pas % LIGNES.choc.length] };
  if (ev.includes('touche')) return { texte: LIGNES.touche };
  if (ev.includes('derape')) return { texte: LIGNES.derape };
  const presse = `presse:${e.controles}`;
  if (e.mode === 'course' && e.temps < 8 * PAS_PAR_SECONDE && pas(presse)) return { texte: LIGNES.presse, cle: presse };
  return null;
}

/** Les annonces d'un moment s'oublient quand il est passé : le temps est venu, la voiture noire est retrouvée. */
function oublier(e: EtatDeLaRoute): void {
  e.annonces = e.annonces.filter(
    (a) => !((a.startsWith('meteo:') && a !== `meteo:${e.suivante}`) || (a === 'perdue' && !e.noire?.perdue) || (a === 'sonnerie' && e.passage === 'loin')),
  );
}

/**
 * Un pas de la voix, après celui de la course (`ev` : ce qui vient d'arriver). La ligne en cours vieillit ; si la voix
 * s'est tue depuis assez longtemps et qu'il y a quelque chose à dire, une nouvelle ligne commence : rend vrai
 * (le grésillement du poste).
 */
export function parler(e: EtatDeLaRoute, t: Trace, ev: readonly string[]): boolean {
  if (e.voix && ++e.voix.pas >= VOIX.duree) e.voix = null;
  e.silence++;
  if (ev.includes('annee')) e.annonces = [];
  if (e.mode !== 'course' && e.mode !== 'choc' && e.mode !== 'arrivee') return false;
  oublier(e);
  if (e.silence < VOIX.silence) return false;
  const l = aDire(e, t, ev);
  if (!l) return false;
  if (l.cle) e.annonces.push(l.cle);
  e.voix = { texte: l.texte, pas: 0 };
  e.silence = 0;
  return true;
}

/** Les mots qui ne se hachent jamais : ceux qui disent où aller, et celui qui y mène. */
const MOTS_GARDES = new Set(['gauche', 'droite', 'chat']);

/** La part des mots hachés, à peu près, dans une ligne de l'étape 1. */
const PART_HACHEE = 0.35;

/** Un nombre de 0 à 1, toujours le même pour un mot et sa ligne (pas de hasard : la même ligne se hache pareil). */
function empreinte(ligne: string, rang: number): number {
  let h = 2166136261 ^ rang;
  for (let i = 0; i < ligne.length; i++) h = Math.imul(h ^ ligne.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * La ligne telle qu'elle passe à l'étape 1, hachée par le grésillement (docs/route.md, « La voix change ») :
 * des mots deviennent des points, lettre pour lettre (la ligne garde sa longueur, elle ne bouge pas à l'écran).
 * Toujours les mêmes mots pour la même ligne. Les mots de moins de trois lettres et ceux qui disent où aller restent ;
 * au moins un mot est haché, jamais plus de la moitié, pour que la ligne reste comprise. Une ligne d'un seul mot reste entière.
 */
export function hacher(ligne: string): string {
  const mots = [...ligne.matchAll(/\p{L}+/gu)].filter((m) => [...m[0]].length >= 3 && !MOTS_GARDES.has(m[0].toLowerCase()));
  if (mots.length < 2) return ligne;
  const notes = mots.map((m, i) => ({ m, n: empreinte(ligne, i) }));
  let choisis = notes.filter((x) => x.n < PART_HACHEE);
  const max = Math.floor(mots.length / 2);
  if (choisis.length === 0 || choisis.length > max) choisis = [...notes].sort((a, b) => a.n - b.n).slice(0, Math.max(1, Math.min(max, choisis.length)));
  const lettres = [...ligne];
  // Les places sont comptées en lettres (et non en unités UTF-16) : une lettre accentuée compte pour une.
  for (const { m } of choisis) {
    const debut = [...ligne.slice(0, m.index)].length;
    for (let i = 0; i < [...m[0]].length; i++) lettres[debut + i] = '.';
  }
  return lettres.join('');
}

/**
 * La voix est-elle hachée ? À l'étape 1 seulement : le relais, qui la rendait nette, attend après Noël
 * (PLAN_NOEL.md, partie 2) ; elle est donc nette dès l'étape 2.
 */
export function voixHachee(e: EtatDeLaRoute): boolean {
  return e.etape === 0;
}

/** La dernière ligne hachée, gardée : l'image la redemande à chaque fois, sans rien recalculer. */
const derniere = { ligne: '', hachee: '' };

/** Ce que la voix fait passer de la ligne en cours : hachée à l'étape 1, nette ensuite. */
export function texteDeLaVoix(e: EtatDeLaRoute): string {
  if (!e.voix) return '';
  if (!voixHachee(e)) return e.voix.texte;
  if (derniere.ligne !== e.voix.texte) {
    derniere.ligne = e.voix.texte;
    derniere.hachee = hacher(e.voix.texte);
  }
  return derniere.hachee;
}

/**
 * Combien de lettres de la ligne en cours sont déjà écrites (lettre à lettre), ou 0. Les lignes n'ont que des lettres
 * de la police (un test le vérifie), une unité de texte chacune : `length` les compte sans rien jeter.
 */
export function lettresEcrites(e: EtatDeLaRoute): number {
  if (!e.voix) return 0;
  return Math.min(e.voix.texte.length, Math.floor(e.voix.pas / VOIX.lettre) + 1);
}

/** Ce qui est déjà écrit de la ligne en cours (lettre à lettre), ou une chaîne vide. */
export function texteEcrit(e: EtatDeLaRoute): string {
  if (!e.voix) return '';
  return [...texteDeLaVoix(e)].slice(0, lettresEcrites(e)).join('');
}
