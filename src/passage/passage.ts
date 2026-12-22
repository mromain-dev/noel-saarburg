/**
 * Le passage d'une halte à la suivante (docs/progression.md, « Le passage, toujours le même »), sans Phaser.
 *
 * De la route vers une épreuve : le poste grésille, une ligne de l'enfant, la cloche, puis l'écran
 * « Insère la disquette » : une petite main tend la disquette, on appuie, elle entre dans le lecteur, le noir.
 * D'une épreuve vers la route : la cloche, le regard sur la chambre (trois secondes ; en image fixe pour Noël,
 * src/passage/regard.ts ; sauté s'il n'y a ni la chambre ni son image), le noir. Sinon : un simple fondu au noir.
 *
 * Tout se compte en pas fixes de 1/50 de seconde. Pas de hasard : le même passage donne les mêmes événements
 * aux mêmes pas. L'image est dans rendu.ts ; l'écran dans src/scenes/PassageScene.ts.
 */
import { PAS_PAR_SECONDE } from '../config';
import { type Halte, disquette, epreuveDe, etapeDeLaRoute } from '../jeu/progression';
import type { Point, Trait } from '../vectoriel/moteur';
import { A_PLAT, AU_LECTEUR, type Pose, projeter } from './disquette3d';
import { type EtatDuTrace, etatDuTrace, traitsDeLEtiquette } from './etiquette';
import { VOIX_DU_PASSAGE } from './textes';

/** Les temps d'un passage. */
export type NomDuTemps = 'gresille' | 'voix' | 'cloche' | 'disquette' | 'insere' | 'regard' | 'noir';

export interface Temps {
  nom: NomDuTemps;
  /** Sa durée en pas. La disquette n'en a pas : elle attend un appui. */
  duree: number;
}

/** Ce que le passage demande à l'écran : un son, ou la suite. */
export type Evenement = 'gresille' | 'voix' | 'cloche' | 'disquette' | 'crayon' | 'envol' | 'pose' | 'insere' | 'regard' | 'fini';

const S = PAS_PAR_SECONDE;

/** Les durées, en pas. */
export const DUREES = {
  gresille: Math.round(0.6 * S),
  /** Une lettre de la voix s'écrit en tant de pas, comme sur la route. */
  lettre: 2,
  /** La ligne écrite reste encore tant, pour la lire. */
  lecture: 2 * S,
  cloche: Math.round(1.6 * S),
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
  /** Ce que l'enfant dessine sur l'étiquette (vide sans disquette). */
  etiquette: Trait[];
}

export interface OptionsDuPassage {
  /** Dit si une halte a son écran : la disquette se compte d'après lui. */
  existe: (halte: Halte) => boolean;
  /**
   * La chambre ne se joue pas encore, mais on la voit en image fixe (assets/chambre/, src/passage/regard.ts) :
   * le regard a lieu. Pour Noël (PLAN_NOEL.md, session N10).
   */
  chambreEnImage?: boolean;
}

/** La suite des temps d'un passage, de la halte `de` à la halte `vers`. */
export function planDuPassage(de: Halte, vers: Halte, { existe, chambreEnImage = false }: OptionsDuPassage): PlanDuPassage {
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
    const numero = disquette(epreuve, existe);
    return { de, vers, temps, disquette: numero, voix, etiquette: traitsDeLEtiquette(numero) };
  }
  if (epreuveDe(de) && etapeDeLaRoute(vers) !== null) {
    const temps: Temps[] = [{ nom: 'cloche', duree: DUREES.cloche }];
    if (existe('chambre') || chambreEnImage) temps.push({ nom: 'regard', duree: DUREES.regard });
    temps.push({ nom: 'noir', duree: DUREES.noir });
    return { de, vers, temps, disquette: null, voix: null, etiquette: [] };
  }
  return { de, vers, temps: [{ nom: 'noir', duree: DUREES.noir }], disquette: null, voix: null, etiquette: [] };
}

export interface EtatDuPassage {
  plan: PlanDuPassage;
  /** Le joueur a appuyé avant que la disquette soit prête : le rituel va trois fois plus vite. */
  vite: boolean;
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
  return { plan, rang: 0, pas: 0, total: 0, commence: false, fini: false, vite: false };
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

/**
 * Le rituel de la disquette, en pas depuis le début de son temps. La disquette est posée dans le vide, à plat :
 * on n'en voit que la tranche. La main de l'enfant arrive avec un crayon, dessine sur l'étiquette, repart.
 * La disquette décolle, se redresse en tournant et vole jusqu'au-dessus du lecteur, où elle attend un appui.
 */
export const RITUEL = {
  /** La main est arrivée, le crayon se pose. */
  dessin: 28,
  /** Le dessin est fini, la main repart. */
  finDuDessin: 148,
  /** La main est sortie de l'écran. */
  mainPartie: 172,
  /** La disquette décolle. */
  envol: 160,
  /** Elle est au-dessus du lecteur. */
  auLecteur: 224,
  /** Elle accepte un appui. */
  pret: 238,
} as const;

/** La disquette accepte-t-elle un appui ? Seulement une fois au-dessus du lecteur. */
export function disquettePrete(e: EtatDuPassage): boolean {
  return !e.fini && tempsEnCours(e).nom === 'disquette' && e.pas >= RITUEL.pret;
}

/** Le dessin de l'étiquette à ce moment : ce qui est tracé, la pointe du crayon, levé ou non. */
export function etatDuDessin(e: EtatDuPassage): EtatDuTrace {
  return etatDuTrace(e.plan.etiquette, partDuTrace(e));
}

/** A-t-on franchi le pas `cible` en passant de `avant` à `apres` ? */
const franchi = (avant: number, apres: number, cible: number) => avant < cible && apres >= cible;

/** Avance le passage d'un pas. `appui` : le joueur vient d'appuyer (touche, bouton, doigt). */
export function avancer(e: EtatDuPassage, appui: boolean): Evenement[] {
  const evenements: Evenement[] = [];
  if (e.fini) return evenements;
  if (!e.commence) {
    e.commence = true;
    annoncer(e.plan.temps[0], evenements);
  }
  const t = tempsEnCours(e);
  if (t.nom === 'disquette' && appui) {
    if (disquettePrete(e)) {
      e.total++;
      passer(e, evenements);
      return evenements;
    }
    // Trop tôt : le rituel se presse, sans rien sauter.
    e.vite = true;
  }
  const avant = e.pas;
  e.pas = t.nom === 'disquette' && e.vite ? Math.min(Math.max(avant + 1, RITUEL.pret), avant + 3) : avant + 1;
  e.total++;
  if (t.nom === 'disquette') {
    if (e.pas > RITUEL.dessin && e.pas <= RITUEL.finDuDessin && Math.floor(avant / 4) !== Math.floor(e.pas / 4) && !etatDuDessin(e).leve) evenements.push('crayon');
    if (franchi(avant, e.pas, RITUEL.envol)) evenements.push('envol');
    if (franchi(avant, e.pas, RITUEL.auLecteur)) evenements.push('pose');
  }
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

const lisse = (k: number) => Math.max(0, Math.min(1, k)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, k)));
/** Dépasse un peu son but, puis y revient : la disquette se redresse avec un petit élan. */
const elan = (u: number) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;

/** Où en est la main de l'enfant : elle arrive, dessine, repart ; puis elle n'est plus là. */
export type MomentDeLaMain = 'arrive' | 'dessine' | 'repart' | 'partie';

export function momentDeLaMain(e: EtatDuPassage): MomentDeLaMain {
  if (tempsEnCours(e).nom !== 'disquette' || e.fini) return 'partie';
  if (e.pas < RITUEL.dessin) return 'arrive';
  if (e.pas < RITUEL.finDuDessin) return 'dessine';
  if (e.pas < RITUEL.mainPartie) return 'repart';
  return 'partie';
}

/** Le décalage de la main et du bras, en pixels : ils glissent depuis la gauche, et y repartent. */
export function decalageDeLaMain(e: EtatDuPassage): Point {
  const m = momentDeLaMain(e);
  const loin: Point = [-200, -36];
  if (m === 'arrive') {
    const k = 1 - lisse(e.pas / RITUEL.dessin);
    return [loin[0] * k, loin[1] * k];
  }
  if (m === 'repart') {
    const k = lisse((e.pas - RITUEL.finDuDessin) / (RITUEL.mainPartie - RITUEL.finDuDessin));
    return [loin[0] * k, loin[1] * k];
  }
  return m === 'partie' ? loin : [0, 0];
}

/**
 * La main à l'écran : la pointe du crayon sur l'étiquette de la disquette posée, un peu au-dessus quand il se lève, et sa couleur.
 * `null` quand elle n'est pas là.
 */
export function placeDeLaMain(e: EtatDuPassage): { x: number; y: number; couleur: string } | null {
  if (momentDeLaMain(e) === 'partie') return null;
  const dessin = etatDuDessin(e);
  const [x, y] = projeter(A_PLAT, dessin.pointe[0], dessin.pointe[1]);
  const [dx, dy] = decalageDeLaMain(e);
  return { x: Math.round(x + dx), y: Math.round(y + dy - (dessin.leve ? 3 : 0)), couleur: dessin.couleur };
}

/** La part de l'étiquette déjà tracée par l'enfant (0 à 1). */
export function partDuTrace(e: EtatDuPassage): number {
  const t = tempsEnCours(e);
  if (t.nom === 'disquette' && !e.fini) return Math.max(0, Math.min(1, (e.pas - RITUEL.dessin) / (RITUEL.finDuDessin - RITUEL.dessin)));
  return t.nom === 'insere' || t.nom === 'noir' || e.fini ? 1 : 0;
}

/** Ce que la disquette fait : posée dans le vide, en vol, au-dessus du lecteur, dans le lecteur. */
export type MomentDeLaDisquette = 'posee' | 'vol' | 'attend' | 'insere';

export function momentDeLaDisquette(e: EtatDuPassage): MomentDeLaDisquette {
  const t = tempsEnCours(e);
  if (t.nom === 'insere' || t.nom === 'noir' || e.fini) return 'insere';
  if (t.nom !== 'disquette' || e.pas < RITUEL.envol) return 'posee';
  return e.pas < RITUEL.auLecteur ? 'vol' : 'attend';
}

/** De combien la disquette est descendue dans la fente du lecteur, en pixels. */
export const DESCENTE = 95;

/** La pose de la disquette pendant son vol, à un pas du rituel. */
export function poseEnVol(pas: number): Pose {
  const u = (pas - RITUEL.envol) / (RITUEL.auLecteur - RITUEL.envol);
  const v = lisse(u);
  // Une courbe : elle monte d'abord, puis vient vers nous et descend sur le lecteur.
  const haut = { x: 178, y: 30, z: 45 };
  const b = (a: number, c: number, d: number) => (1 - v) * (1 - v) * a + 2 * (1 - v) * v * c + v * v * d;
  return {
    x: b(A_PLAT.x, haut.x, AU_LECTEUR.x),
    y: b(A_PLAT.y, haut.y, AU_LECTEUR.y),
    z: b(A_PLAT.z, haut.z, AU_LECTEUR.z),
    tangage: -90 * (1 - elan(Math.min(1, u * 1.15))),
    lacet: 360 * v,
    roulis: 14 * Math.sin(u * Math.PI * 2) * (1 - u),
  };
}

/** La pose de la disquette dans l'espace (src/passage/disquette3d.ts). */
export function poseDeLaDisquette(e: EtatDuPassage): Pose {
  const m = momentDeLaDisquette(e);
  if (m === 'posee') return A_PLAT;
  if (m === 'vol') return poseEnVol(e.pas);
  if (m === 'attend') {
    const s = (e.pas - RITUEL.auLecteur) / 50;
    return { ...AU_LECTEUR, y: AU_LECTEUR.y + Math.sin(s * 2.4) * 1.5, lacet: 6 * Math.sin(s * 1.3) * Math.min(1, s) };
  }
  const k = tempsEnCours(e).nom === 'insere' && !e.fini ? Math.min(1, e.pas / 24) : 1;
  return { ...AU_LECTEUR, y: AU_LECTEUR.y + DESCENTE * k * k };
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
