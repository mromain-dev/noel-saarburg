import { type PlanDuMontage, aCle, debutsDesPlans, planAuTemps } from '../vectoriel/moteur';
import { FEUILLE, LIGNES_PAR_DESSIN, type MiseEnPage, hautDeLigne, mettreEnPage } from './lettre';
import { TEMPS_QUAI } from './peter';

/**
 * La séquence de la bouteille, la première du jeu une fois lancé (docs/bouteille.md).
 * Quatre plans : la bouteille qui flotte sur la Sarre (gros plan), Peter qui pose son sapin et s'accroupit au bord des marches
 * (plan large), sa main qui saisit la bouteille (gros plan), puis la lettre, tenue entre ses mains, qu'on lit.
 * Temps en secondes depuis le début de la séquence.
 */

export type NomDuPlan = 'riviere' | 'quai' | 'main' | 'lettre';

export const MISE_EN_PAGE: MiseEnPage = mettreEnPage();

/**
 * La lecture de la lettre, en secondes depuis le début du plan. Resserrée le 21 décembre 2026 (PLAN_NARRATION.md) :
 * la séquence passe de 83 à 58 secondes. Le texte reste entier : le chalet et le grand-père comptent pour la fin.
 */
export const LECTURE = {
  /** La feuille se déroule. */
  deroule: 1.8,
  /** La feuille glisse d'un arrêt au suivant. */
  glisse: 1.2,
  /** Le temps passé sur chaque arrêt, glissement compris (le premier n'a pas de glissement). */
  arrets: [4.5, 6.5, 6.5, 6.5, 7] as readonly number[],
  /** Un dessin commence à se tracer peu après l'arrivée sur son arrêt, et met ce temps à se tracer. */
  departDuDessin: 0.6,
  dureeDuDessin: 2.6,
  /** Après le dernier arrêt : les mains baissent la lettre, la cascade apparaît, puis le noir. */
  baisse: 2.2,
  cascade: 3.2,
  noir: 1.6,
} as const;

if (LECTURE.arrets.length !== MISE_EN_PAGE.arrets.length) throw new Error('Un temps par arrêt de la lecture.');

/** Le début de chaque arrêt, en secondes depuis le début du plan de la lettre. */
export const DEBUTS_DES_ARRETS: readonly number[] = LECTURE.arrets.map((_, i) => LECTURE.deroule + LECTURE.arrets.slice(0, i).reduce((s, d) => s + d, 0));
const FIN_DES_ARRETS = DEBUTS_DES_ARRETS[DEBUTS_DES_ARRETS.length - 1] + LECTURE.arrets[LECTURE.arrets.length - 1];
export const TEMPS_LETTRE = {
  baisse: FIN_DES_ARRETS,
  cascade: FIN_DES_ARRETS + LECTURE.baisse,
  noir: FIN_DES_ARRETS + LECTURE.baisse + LECTURE.cascade,
  fin: FIN_DES_ARRETS + LECTURE.baisse + LECTURE.cascade + LECTURE.noir,
} as const;

export const PLANS: readonly PlanDuMontage<NomDuPlan>[] = [
  { nom: 'riviere', duree: 4.6 },
  { nom: 'quai', duree: TEMPS_QUAI.fin },
  { nom: 'main', duree: 4.6 },
  { nom: 'lettre', duree: TEMPS_LETTRE.fin },
];
export const DEBUTS = debutsDesPlans(PLANS);
export const DUREE_BOUTEILLE = PLANS.reduce((s, p) => s + p.duree, 0);

export const plan = (t: number) => planAuTemps(PLANS, t);

/** Dans le gros plan de la main, en secondes depuis le début du plan. */
export const TEMPS_MAIN = { descend: 0.8, touche: 2.2, ferme: 2.6, monte: 2.9, sortie: 4.3 } as const;

/** Où en est la lecture : l'arrêt en cours (-1 pendant le déroulement) et le temps depuis son début. */
export function arretDeLaLecture(tau: number): { arret: number; t: number } {
  let arret = -1;
  for (let i = 0; i < DEBUTS_DES_ARRETS.length; i++) if (tau >= DEBUTS_DES_ARRETS[i]) arret = i;
  return { arret, t: arret < 0 ? tau : tau - DEBUTS_DES_ARRETS[arret] };
}

/** Le haut de la feuille à l'écran : chaque arrêt met sa première ligne en haut de l'écran ; la feuille glisse de l'un à l'autre. */
export function hautDeLaFeuille(tau: number): number {
  const cible = (i: number) => 14 - hautDeLigne(MISE_EN_PAGE.arrets[i]);
  const { arret, t } = arretDeLaLecture(tau);
  if (arret <= 0) return cible(0);
  const u = Math.min(1, t / LECTURE.glisse);
  return Math.round(cible(arret - 1) + (cible(arret) - cible(arret - 1)) * u * u * (3 - 2 * u));
}

/** Combien de la feuille est déroulé, en pixels depuis son haut : le rouleau descend jusqu'en bas de l'écran, puis tout est ouvert. */
export function deroule(tau: number): number {
  if (tau >= LECTURE.deroule) return Infinity;
  return Math.round(aCle([[0, 10], [LECTURE.deroule, 262]], tau));
}

/** Combien d'un dessin est déjà tracé (0 à 1). */
export function traceDuDessin(tau: number, arretDuDessin: number): number {
  const { arret, t } = arretDeLaLecture(tau);
  if (arret < arretDuDessin) return 0;
  if (arret > arretDuDessin) return 1;
  const depart = (arret > 0 ? LECTURE.glisse : 0) + LECTURE.departDuDessin;
  return Math.min(1, Math.max(0, (t - depart) / LECTURE.dureeDuDessin));
}

/** Les mains baissent la lettre : de combien de pixels elle descend. */
export function baisseDeLaLettre(tau: number): number {
  const u = Math.min(1, Math.max(0, (tau - TEMPS_LETTRE.baisse) / LECTURE.baisse));
  return Math.round(u * u * 300);
}

/** La mise au point sur la cascade (0 : flou des lumières, 1 : la ville nette), pendant que la lettre descend. */
export function miseAuPoint(tau: number): number {
  return Math.min(1, Math.max(0, (tau - TEMPS_LETTRE.baisse - 0.6) / 1.8));
}

/** Le noir final (0 à 1). */
export function noirFinal(tau: number): number {
  return Math.min(1, Math.max(0, (tau - TEMPS_LETTRE.noir) / LECTURE.noir));
}

/**
 * Où mène un appui du joueur : au plan suivant, à l'arrêt suivant de la lecture, puis à la fin.
 * Rend le nouveau temps de la séquence.
 */
export function apresUnAppui(t: number): number {
  const p = plan(t);
  if (p.nom !== 'lettre') return DEBUTS[PLANS[p.index + 1].nom];
  const debut = DEBUTS.lettre;
  const tau = t - debut;
  const prochain = [...DEBUTS_DES_ARRETS, TEMPS_LETTRE.baisse, TEMPS_LETTRE.noir, TEMPS_LETTRE.fin].find((d) => d > tau + 0.01);
  return debut + (prochain ?? TEMPS_LETTRE.fin);
}

/** La hauteur de la feuille, en pixels. */
export const HAUTEUR_DE_LA_FEUILLE = hautDeLigne(MISE_EN_PAGE.hauteurEnLignes);
export const HAUTEUR_D_UN_DESSIN = LIGNES_PAR_DESSIN * FEUILLE.interligne;
