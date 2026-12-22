/**
 * L'image de la route, du fond vers l'avant (PLAN_ROUTE.md, « L'image ») :
 * 1. le ciel copper, à l'heure de l'horloge ; 2. le lointain, deux plans qui glissent selon la somme des virages ;
 * 3. la route, tronçon par tronçon, du plus lointain au plus proche (un peintre : ce qui est devant recouvre,
 *    une côte cache donc ce qui est derrière) ; 4. les lutins de chaque tronçon, posés avec lui ;
 * 5. la voiture de Peter ; 7. la lumière ; 8. le brouillard par paliers ; 9. le haut de l'écran et la bande de la voix.
 *
 * Tout se dessine d'abord en indices de palette, avec, pour chaque pixel, son palier de brouillard, sa sorte
 * (le sol, ce qui est debout, les parois du tunnel), sa profondeur en mètres et, pour ce qui est rond, le côté où il regarde.
 * Puis une passe finale donne les couleurs : le ciel ligne par ligne ; le reste par la table de l'heure (l'ambiance),
 * à laquelle s'ajoutent, là où ils portent, le soleil, les phares et les lampes (src/route/lumiere.ts).
 * Tout éteint, l'image est exactement celle des tables.
 */

import { H, W } from '../config';
import type { Rgb } from '../gfx/copper';
import { type EnvoiDeLaRoute, RANG, airDuTemps, forceDeLaSortie, forceDesFaisceaux, lisser, mielDesPhares, soleilALEcran, tableDeCeQuiBrille, tourDuGyrophare } from '../gpu/route/envoi';
import { pointsDuGlyphe } from '../gfx/glyphs';
import { LUMIERE_MAX, type Normales, PALIERS as PALIERS_DE_LUMIERE } from '../gfx/lumiere';
import { bayer, rgb } from '../gfx/palette';
import { Memoire, ouvrirLeNoyau } from '../noyaux/noyau';
import { NOYAU_ROUTE } from '../noyaux/route.wasm';
import { ETOILES, type Reperes, ambiance, ambianceDans, auPalier, couleurDuCielDans, nuit, plier, reperesDans, soleil } from './ciel';
import { sensDe } from './circulation';
import { ligneDuCode } from './code';
import { EPOQUES, MOTEUR_SEUL } from './musique';
import { traceEnCours } from './conduite';
import { PASSAGE, TRAIN, barrieresBaissees, feuxDuPassage, railsDe, sensDuTrain, teteDuTrain } from './dangers';
import { C, type Dessin, type Dessins, GRANDE_MAISON, LARGEUR_DU_LOINTAIN, PALETTE, VIDE, cretes, dessins } from './dessins';
import { type CielDesFlocons, NeigeQuiFile } from './effets';
import { PREMIERE_ETAPE_D_AUTREFOIS, virerLaPose } from './images';
import { PAS_PAR_SECONDE, type EtatDeLaRoute } from './etat';
import {
  AMBIANCE_DU_TUNNEL,
  FALLOFF_NUIT,
  GENRE,
  GYROPHARE,
  LAMPADAIRE,
  LAMPE_DU_TUNNEL,
  couleurDesPhares,
  phares,
  pharesDans,
} from './lumiere';
import { EFFETS, type EffetsDuTemps, effetsDuMoment, partDeLAnnonce, souffle } from './meteo';
import { FIN, LA_GRANDE_MAISON, etapeDeLaNoire, fenetreAllumee, maisonDe, partDuNoir } from './poursuite';
import { CAMERA_H, type Camera, FOCALE, HORIZON, RECUL, RouteProjetee, VUE_H, cameraDerriere, ligneAPlat } from './projection';
import { PARAMETRES_CONDUITE } from './physique';
import { DEMI_ROUTE, ETAPES, type PassagePose, TRONCON, type Trace, courbureA, premierApres } from './trace';
import { lettresEcrites, texteDeLaVoix } from './voix';

/** Les paliers du brouillard : l'air au loin se fond dans le ciel par marches, comme dans la ville. */
export const PALIERS = 8;

/** La hauteur du tunnel, en mètres, et sa demi-largeur, en demi-largeurs de route. */
const TUNNEL_H = 5.5;
const TUNNEL_L = 1.3;
/** La hauteur de la montagne au-dessus de l'entrée du tunnel, en mètres. */
const MONTAGNE_H = 40;
/** Le portique d'un point de contrôle : sa poutre, en mètres au-dessus de la route. */
const POUTRE = [5.2, 6] as const;
/** La profondeur donnée au lointain (les montagnes, la neige à perte de vue) : aucune lampe n'y porte. */
const LOIN = 5000;
/** Au-delà, en mètres, ni les phares ni les lampes n'éclairent plus rien (leur palier tombe à zéro). */
export const PORTEE_DES_LUMIERES = 160;
/** Le plus grand rayon d'une lampe, en mètres. */
const RAYON_MAX = Math.max(LAMPE_DU_TUNNEL.rayon, LAMPADAIRE.rayon, GYROPHARE.rayon);
/** Les couleurs des trois sortes de lampes, dans l'ordre où leur lumière s'ajoute : le gyrophare, le tunnel, le lampadaire. */
const COULEURS_DES_LAMPES: readonly Rgb[] = [GYROPHARE.couleur, LAMPE_DU_TUNNEL.couleur, LAMPADAIRE.couleur];
/** Les lueurs (phares, feux, gyrophare) se voient jusqu'à tant de mètres. */
const PORTEE_DES_LUEURS = 420;
/** Les barrières levées se dressent au bord, à tant de demi-largeurs du milieu ; baissées, elles couvrent une moitié. */
const BORD_DES_BARRIERES = 1.3;
const MILIEU_DES_BARRIERES = 0.6;
/** Les feux du passage à niveau, sur le poteau : à tant de mètres du sol (levée) ou de la barre (baissée). */
const FEUX_DU_PASSAGE = { levee: 2.05, baissee: 1.0 } as const;
/** Les feux de la croix du passage (son image) : leur hauteur, en mètres, et leur écart au poteau, en demi-largeurs de route. */
const FEUX_DE_LA_CROIX = { hauteur: 1.75, ecart: 0.105 } as const;
/** L'éblouissement en sortant du tunnel, le jour : sa force, et sur combien de mètres il passe. */
const SORTIE_DU_TUNNEL = { force: 0.55, metres: 45 } as const;
/** L'éblouissement des phares d'en face, la nuit : sa force au plus près, et d'où il commence, en mètres. */
const PHARES_D_EN_FACE = { force: 0.22, distance: 30 } as const;
/** La force du soleil sur ce qui est debout, et l'ombre la plus sombre qu'il laisse (une part de l'ambiance). */
const SOLEIL = { force: 0.7, seuil: 0.2, ombre: 0.65 } as const;

/** La voiture de Peter montre son flanc quand le volant passe `tourne`, davantage au-delà de `fort` (les images ont cette pose). */
export const VOLANT = { tourne: 0.3, fort: 0.75 } as const;

/**
 * Les crans du virage (6 décembre 2026, Mathieu : « le sprite tourne beaucoup trop, il manque des étapes ») : passé
 * chaque seuil du volant, la pose droite tourne d'un cran de plus, son haut glissant de `decalage` pixels par cran.
 * Les poses tournées de Gemini ne servent plus qu'aux grandes glissades (`glisse`).
 * Les étapes dessinées (9 décembre 2026 : sept poses, de dos jusqu'au flanc) ont leurs propres seuils, `etapes`, un par pose
 * après la première : plus serrés au début, où la voiture tourne à peine. Les deux dernières poses sont gardées pour le dérapage.
 */
export const VIRAGE = { seuils: [0.12, 0.35, 0.6, 0.85], etapes: [0.1, 0.22, 0.36, 0.52, 0.7, 0.88], decalage: 2, glisse: 0.6 } as const;

/** La pose de la voiture de Peter, et de combien de crans la tourner (négatif : à gauche). */
export interface PoseDeLaVoiture {
  pose: Dessin;
  cran: number;
}

/**
 * La pose de la voiture de Peter pour ce volant (de −1 à 1) et cette glissade (de 0 à 1). En virage, la pose droite
 * tourne cran par cran ; quand la voiture glisse fort, le flanc se montre du côté où elle tourne (les poses de Gemini).
 */
export function poseDuVolant(poses: Dessins['voitures'][number], volant: number, glisse = 0): PoseDeLaVoiture {
  const crans = VIRAGE.seuils.filter((s) => Math.abs(volant) >= s).length;
  // Les étapes dessinées du virage, s'il y en a : une pose par cran.
  // Les deux dernières ne viennent qu'avec la glissade : la voiture montre son flanc quand elle dérape (verglas, neige).
  if (poses.virage) {
    const suite = poses.virage[volant < 0 ? 'gauche' : 'droite'];
    const etapes = VIRAGE.etapes.filter((s) => Math.abs(volant) >= s).length;
    const dernier = suite.length - 1;
    const maxCran = glisse >= 0.85 ? dernier : glisse >= VIRAGE.glisse ? dernier - 1 : dernier - 2;
    return { pose: suite[Math.max(0, Math.min(etapes, maxCran))], cran: 0 };
  }
  if (glisse >= VIRAGE.glisse) {
    if (volant < -VOLANT.fort && poses['gauche-fort']) return { pose: poses['gauche-fort'], cran: 0 };
    if (volant > VOLANT.fort && poses['droite-fort']) return { pose: poses['droite-fort'], cran: 0 };
    if (volant < -VOLANT.tourne) return { pose: poses.gauche, cran: 0 };
    if (volant > VOLANT.tourne) return { pose: poses.droite, cran: 0 };
  }
  return { pose: poses['tout-droit'], cran: crans === 0 ? 0 : Math.sign(volant) * crans };
}

/**
 * L'ombre sous la voiture de Peter : sa force au plus sombre ; sous le bas de la silhouette, sa hauteur et ce qu'elle déborde sur les côtés,
 * en pixels ; l'ombre large, sa demi-hauteur au-dessus du sol (en pixels) et sa force au milieu (au-delà de 1, pleine sur une plage).
 */
export const OMBRE_DE_LA_VOITURE = { force: 0.85, dessous: 5, debord: 4, large: 8, douce: 1.2 } as const;

/** Les réglages du rendu, à allumer et éteindre (le banc de la route, « ?banc#route »). */
export interface ReglagesDuRendu {
  /** Le brouillard de l'air au loin. */
  brouillard: boolean;
  /** Le soleil (ou la lune) sur ce qui est debout. */
  soleil: boolean;
  /** Les phares de Peter, la nuit et dans le tunnel. */
  phares: boolean;
  /** Les lampes du tunnel et les lampadaires des villages. */
  lampes: boolean;
  /** La météo à l'écran : les flocons, le ciel couvert, la route qui blanchit, les plaques de verglas, les faisceaux dans le brouillard. */
  meteo: boolean;
  /** L'ombre sous la voiture de Peter, qui la pose sur la route. */
  ombre: boolean;
  /** Une heure imposée (de 0 à 1,5), ou null : celle de la course. */
  heure: number | null;
}

export const REGLAGES_DU_JEU: Readonly<ReglagesDuRendu> = { brouillard: true, soleil: true, phares: true, lampes: true, meteo: true, ombre: true, heure: null };

/** La teinte d'un ciel tout gris (la neige, le brouillard), de jour : la nuit, l'ambiance l'assombrit. */
const GRIS: Rgb = [196, 202, 218];
/** La teinte d'un flocon. */
const FLOCON: Rgb = [238, 238, 255];

/** Le seuil de `enPaliers` (src/gfx/lumiere.ts) sur chaque case de la trame de Bayer : la case (x & 3, y & 3) est à 4 × (y & 3) + (x & 3). */
const SEUILS_DE_BAYER = Float64Array.from({ length: 16 }, (_, k) => 0.38 + bayer(k & 3, k >> 2) * 0.24);
/** Les faisceaux se voient dans l'air quand le voile dépasse ce seuil (le brouillard, la grosse neige). */
const VOILE_DES_FAISCEAUX = 0.7;
/** Les distances (en mètres) où l'on prend la lumière des phares, le long du regard de chaque pixel. */
const PRISES_DES_FAISCEAUX = [6.5, 9, 12, 16, 21, 27, 35, 45, 58] as const;
/** La part de l'écran où les faisceaux se voient dans l'air. */
const FAISCEAUX_X0 = 60;
const FAISCEAUX_X1 = W - 60;
const FAISCEAUX_Y0 = HORIZON - 30;
const FAISCEAUX_Y1 = 212;
const PAGE_DES_FAISCEAUX = (FAISCEAUX_Y1 - FAISCEAUX_Y0) * (FAISCEAUX_X1 - FAISCEAUX_X0);
let faisceaux: Float64Array | null = null;
/**
 * La lumière des phares le long du regard de chaque pixel, cumulée prise après prise : une page par prise, et sur la page k,
 * pour le pixel (x, y), la somme des k premières. (Une ligne de sol est toute à la même distance : elle se lit d'un trait, sur une page.) Elle ne dépend ni de l'heure ni de la course
 * (les phares restent fixes devant la caméra) : faite une fois, elle évite à chaque image des centaines de milliers de calculs,
 * et la mémoire qu'ils jetaient, qui faisait hoqueter l'image.
 */
export function tableDesFaisceaux(): Float64Array {
  if (faisceaux) return faisceaux;
  const n = PRISES_DES_FAISCEAUX.length;
  const t = new Float64Array(PAGE_DES_FAISCEAUX * (n + 1));
  let o = 0;
  for (let y = FAISCEAUX_Y0; y < FAISCEAUX_Y1; y++) {
    const cy = (y + 0.5 - HORIZON) / FOCALE;
    for (let x = FAISCEAUX_X0; x < FAISCEAUX_X1; x++) {
      let somme = 0;
      let avant = 4.5;
      let q = o++;
      for (const Z of PRISES_DES_FAISCEAUX) {
        const X = ((x + 0.5 - W / 2) * Z) / FOCALE;
        somme += phares(X, CAMERA_H - cy * Z, Z, 0, 0, -1) * (Z - avant);
        avant = Z;
        t[(q += PAGE_DES_FAISCEAUX)] = somme;
      }
    }
  }
  return (faisceaux = t);
}

/**
 * Les forces de ce que la puce graphique ajoute (src/gpu/route/) : le volume des phares dans l'air, ce qu'ils donnent aux flocons,
 * le soleil bas dans l'air du lointain, le jour qui entre par la bouche du tunnel, ce qui brille et déborde. Réglées à l'œil.
 */
const VOLUME = { phares: 0.38, flocons: 3, soleil: 0.26, sortie: 1.6, lueur: 1.4 } as const;
/** L'ampoule des lampadaires en images, relevée dans l'image : ses mètres à côté de la lampe qui éclaire (`poserLesLampes`). */
const AMPOULE = { aujourdhui: { x: 0.16, y: -0.16 }, autrefois: { x: 0.48, y: -0.7 } } as const;
const orange = (c: Rgb): Rgb => [255 * c[0], 255 * c[1], 255 * c[2]];

/** Les teintes qui brillent seules : la lumière ne les change pas. */
export const BRILLE: ReadonlySet<number> = new Set([C.fenetre, C.feu, C.lampe, C.phare, C.phareJaune, C.gyro]);

/**
 * Ce qui s'allume : la nuit, les vitres des maisons deviennent des fenêtres allumées ; la nuit ou dans le tunnel,
 * les feux de la voiture s'allument. Rend, pour chaque indice, celui qui le remplace (dans `r`, s'il est donné).
 */
export function allumees(n: number, voitureAuTunnel: boolean, r: Uint8Array = new Uint8Array(256)): Uint8Array {
  for (let i = 0; i < 256; i++) r[i] = i;
  if (n > 0.4) r[C.vitre] = C.fenetre;
  if (n > 0.4 || voitureAuTunnel) r[C.feuEteint] = C.feu;
  return r;
}

/** Le gyrophare tourne : allumé un huitième de seconde sur deux (environ trois éclats par seconde). */
export function gyrophareAllume(pas: number): boolean {
  return (pas >> 3) % 2 === 0;
}

/** Les autres voitures allument leurs phares la nuit, dans le tunnel, et par mauvais temps (le brouillard, la grosse neige). */
export function pharesDesAutres(n: number, voitureAuTunnel: boolean, voile: number): boolean {
  return n > 0.25 || voitureAuTunnel || voile >= 0.8;
}

/**
 * Tout ce qui s'allume sur la route : les fenêtres et les feux (`allumees`), les phares des autres (jaunes avant 1993),
 * le gyrophare qui tourne, les deux feux du passage à niveau qui clignotent chacun leur tour.
 */
export function allumeesSurLaRoute(e: EtatDeLaRoute, n: number, voitureAuTunnel: boolean, voile: number, r: Uint8Array = new Uint8Array(256)): Uint8Array {
  allumees(n, voitureAuTunnel, r);
  if (pharesDesAutres(n, voitureAuTunnel, voile)) {
    r[C.phareEteint] = e.annee < 1993 ? C.phareJaune : C.phare;
    r[C.feuEteint] = C.feu;
  }
  if (gyrophareAllume(e.pas)) r[C.gyroEteint] = C.gyro;
  if (fenetreAllumee(e)) r[C.fenetreDuHaut] = C.fenetre;
  const f = feuxDuPassage(e);
  if (f === 1) r[C.signalA] = C.feu;
  if (f === 2) r[C.signalB] = C.feu;
  return r;
}

/** Le nom de la station s'affiche deux secondes après chaque appui sur le bouton de la radio, sous le temps. */
export const NOM_DE_LA_STATION = { duree: 100, x: 76, y: 14 } as const;

/** Les noms des stations de musique, faits une fois (l'image les écrit sans faire de chaîne). */
const NOMS_DES_RADIOS = EPOQUES.map((annee) => `RADIO ${annee}`);

/** Les codes du losange (un point de contrôle passé) et du point (un à passer), en haut de l'écran. */
const LOSANGE = '♦'.charCodeAt(0);
const POINT_MEDIAN = '·'.charCodeAt(0);

/** Le tunnel du tracé, s'il en a un (sans fonction jetée à chaque image). */
function tunnelDe(t: Trace): PassagePose | undefined {
  for (let i = 0; i < t.passages.length; i++) if (t.passages[i].type === 'tunnel') return t.passages[i];
  return undefined;
}

/** Le passage à niveau du tracé, s'il y en a un (comme `passageANiveau`, sans fonction créée à chaque appel). */
function passageANiveauDe(t: Trace): PassagePose | undefined {
  for (let i = 0; i < t.passages.length; i++) if (t.passages[i].type === 'passage-a-niveau') return t.passages[i];
  return undefined;
}

/** Le nombre de chiffres d'un entier positif (0 en a un). */
function chiffresDe(n: number): number {
  let c = 1;
  for (let v = Math.abs(Math.trunc(n)); v >= 10; v = Math.floor(v / 10)) c++;
  return c;
}

/** Le nom de la station : l'année de sa musique, ou le moteur seul ; rien s'il ne s'affiche pas. */
export function nomDeLaStation(e: EtatDeLaRoute): string | null {
  if (e.pas - e.stationPas >= NOM_DE_LA_STATION.duree) return null;
  return e.station === MOTEUR_SEUL ? 'MOTEUR SEUL' : NOMS_DES_RADIOS[(e.etape + e.station) % EPOQUES.length];
}

/** La hauteur, dans le noir de la fin, de la ligne du code de la course. */
export const CODE_DANS_LE_NOIR = 124;

/** Le code de la course s'écrit dans le noir de la fin, avec la cloche. */
export function codeAffiche(e: EtatDeLaRoute): boolean {
  return e.finPas >= FIN.cloche;
}

/** La lucarne de la grande maison s'allume : sa lueur monte en tant de pas, jusqu'à cette force, de ce rayon (mètres). */
/**
 * La lueur au bout d'une étape (PLAN_NARRATION.md, « Le fil, avec ses fragments ») : une lumière dorée posée au-dessus
 * de la route, au dernier point de contrôle des étapes 1 à 4. La voix la voit (« Là-bas ! Ça brille ! ») ; elle grandit
 * quand on approche et respire doucement. À la cinquième étape, c'est la lucarne de la grande maison qui s'allume.
 */
export const LUEUR_DU_BOUT = { portee: 600, hauteur: 8, taille: 9, force: 0.95, souffle: 90 } as const;

/** La force de la lueur du bout (0 : on ne la voit pas), d'après ce qui reste à rouler dans l'étape. */
export function forceDeLaLueurDuBout(etape: number, reste: number, pas: number): number {
  if (etape >= 4 || reste <= 0 || reste >= LUEUR_DU_BOUT.portee) return 0;
  const proche = 1 - reste / LUEUR_DU_BOUT.portee;
  return LUEUR_DU_BOUT.force * (0.35 + 0.65 * proche) * (0.88 + 0.12 * Math.sin((pas / LUEUR_DU_BOUT.souffle) * 2 * Math.PI));
}

export const FENETRE_QUI_S_ALLUME = { debut: FIN.fenetre, duree: 25, force: 0.7, taille: 1.4 } as const;

/** Un bruit de 0 à 1, toujours le même pour une case. */
function bruit2(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** La pente de chaque pixel d'une image à relief (sa normale vers le haut, de −127 à 127) : calculée une fois par image. */
const PENTES = new WeakMap<Normales, Int8Array>();
function pentesDe(N: Normales): Int8Array {
  let p = PENTES.get(N);
  if (!p) {
    p = Int8Array.from(N.ny, (ny) => Math.round(-ny * 127));
    PENTES.set(N, p);
  }
  return p;
}

/** Pour chaque ligne d'un dessin, son premier et son dernier point plein (le premier vaut la largeur si elle est vide) : comptés une fois. */
const BORDS = new WeakMap<Uint8Array, Int16Array>();
function bordsDe(d: Dessin): Int16Array {
  let t = BORDS.get(d.px);
  if (!t) {
    const { px, largeur, hauteur } = d;
    t = new Int16Array(2 * hauteur);
    for (let y = 0; y < hauteur; y++) {
      let a = 0;
      let b = largeur - 1;
      while (a < largeur && px[y * largeur + a] === VIDE) a++;
      while (b > a && px[y * largeur + b] === VIDE) b--;
      t[2 * y] = a;
      t[2 * y + 1] = b;
    }
    BORDS.set(px, t);
  }
  return t;
}

/** Une table de 256 teintes par palier de brouillard, bout à bout : une vue sur chacune. */
const enPaliers = (t: Int32Array) => Array.from({ length: PALIERS }, (_, p) => t.subarray(256 * p, 256 * (p + 1)));

const emballer = (c: Rgb) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
const emballer3 = (r: number, g: number, b: number) =>
  (255 << 24) | (Math.min(255, Math.max(0, Math.round(b))) << 16) | (Math.min(255, Math.max(0, Math.round(g))) << 8) | Math.min(255, Math.max(0, Math.round(r)));

/** La mémoire du noyau de la route (src/noyaux/route.c), en octets : les tableaux de l'image, ses tables, les faisceaux (quatre), les images posées. */
const MEMOIRE_DU_NOYAU = 12 * 1024 * 1024;
/** Le noyau reçoit au plus tant de lampes ; au-delà (jamais vu), l'image se calcule en TypeScript. */
const LAMPES_DU_NOYAU = 128;

/** Une lampe de l'image : où elle est, vue de la caméra, et sa sorte (0 : le tunnel, 1 : un lampadaire, 2 : un gyrophare). */
interface LampeVue {
  X: number;
  Y: number;
  Z: number;
  sorte: 0 | 1 | 2;
}

/** Nombre de points d'historique 3D par feu arrière pour la pseudo-physique des traînées lumineuses. */
const TRAINEE_POINTS = 22;

export class RenduDeLaRoute {
  /** Le noyau de la passe finale (src/noyaux/route.c), s'il s'ouvre : les tableaux de l'image sont alors rangés dans sa mémoire, il les lit sur place. */
  private readonly noyau = ouvrirLeNoyau(NOYAU_ROUTE, MEMOIRE_DU_NOYAU);
  private readonly memoire = this.noyau?.memoire ?? new Memoire();
  /** Ancrage écran exact (en pixels) des deux feux arrière [gauche, droite] du sprite de Peter. */
  private readonly feuxEcranX = new Float32Array(2);
  private readonly feuxEcranY = new Float32Array(2);
  /** Historique 3D (caméra) des deux traînées de feux arrière (zéro allocation par image). */
  private readonly traineeX = new Float32Array(2 * TRAINEE_POINTS);
  private readonly traineeY = new Float32Array(2 * TRAINEE_POINTS);
  private readonly traineeZ = new Float32Array(2 * TRAINEE_POINTS);
  private readonly traineeForce = new Float32Array(2 * TRAINEE_POINTS);
  private readonly traineeProjX = new Float32Array(TRAINEE_POINTS);
  private readonly traineeProjY = new Float32Array(TRAINEE_POINTS);
  private readonly traineeProjF = new Float32Array(TRAINEE_POINTS);
  private readonly traineeTampon = new Uint8Array(W * VUE_H);
  private traineeCompte = 0;
  private traineeDx = 0;
  private traineeDy = 0;
  private traineeDz = 0;
  private dernierPasTrainee = -1;
  private derniereEtapeTrainee = -1;
  private derniereGraineTrainee = -1;
  /** L'indice de palette de chaque pixel. */
  private readonly ib = this.memoire.octets(W * H);
  /** Le palier de brouillard de chaque pixel. */
  private readonly palier = this.memoire.octets(W * H);
  /** La sorte de chaque pixel, pour la lumière (GENRE). */
  private readonly genre = this.memoire.octets(W * H);
  /** La profondeur de chaque pixel, en mètres devant la caméra. */
  private readonly prof = this.memoire.virgules(W * H);
  /** Pour ce qui est rond : de −127 (son bord gauche) à 127 (son bord droit). */
  private readonly cote = this.memoire.signes(W * H);
  /** Pour ce qui est rond, la pente où il regarde, de −127 (vers le bas) à 127 (vers le haut) : le relief des images. */
  private readonly pente = this.memoire.signes(W * H);
  /** L'ombre posée sur chaque pixel, de 0 (aucune) à 255 (la plus sombre) : celle sous la voiture de Peter. */
  private readonly ombrage = this.memoire.octets(W * H);
  /**
   * Les lignes unies : tout leur sol a la même profondeur et le même palier, et l'ombre de la voiture n'y tombe pas (1). C'est
   * presque toutes. `sol` et `fond` le notent en les peignant ; la passe finale y va au plus court (`couleursDeLaLigne`).
   * Qui peint du sol (`GENRE.sol`) d'une autre profondeur sur une partie de ligne doit remettre 0.
   */
  private readonly unie = this.memoire.octets(VUE_H);
  /** Le temps (en secondes) entre le dernier pas et cette image : les véhicules y glissent comme la caméra. */
  private dtFrac = 0;
  /** Les poses tournées de la voiture, faites une fois : par pose droite, par cran. */
  private readonly virees = new Map<Dessin, Map<number, Dessin>>();
  private readonly route = new RouteProjetee();
  private readonly d: Dessins;
  private readonly palette: readonly Rgb[];
  private readonly ciel = this.memoire.entiers(H);
  private readonly teintes: Int32Array[] = enPaliers(this.memoire.entiers(256 * PALIERS));
  private readonly teintesDuTunnel: Int32Array[] = enPaliers(this.memoire.entiers(256 * PALIERS));
  private readonly estBrille = this.memoire.octets(256);
  private readonly estFeu = new Uint8Array(256);
  private readonly remap = allumees(0, false, this.memoire.octets(256));
  private readonly cretes = new Map<string, ReturnType<typeof cretes>>();
  private readonly cumuls = new WeakMap<Trace, Float32Array>();
  private camera: Camera = { z: 0, x: 0, y: CAMERA_H };
  /** Le glissement du ciel (les étoiles, la lune) dans les virages, en pixels. */
  private glisseDuCiel = 0;
  private readonly lampes: LampeVue[] = [];
  /** Pour chaque mètre de profondeur (décalé de RAYON_MAX), la première lampe qui peut y porter. */
  private readonly premiereLampe = this.memoire.courts(PORTEE_DES_LUMIERES + 2 * RAYON_MAX + 4);
  /** Les effets de la météo dans l'image en cours, et la neige sur la route. */
  private effets: EffetsDuTemps = EFFETS.eclaircie;
  private blanc = 0;
  /** La teinte du brouillard, et la part de ciel couvert. */
  private readonly brume: [number, number, number] = [0, 0, 0];
  /** L'ombre sous la voiture : le bas de sa silhouette, le sol sous elle, l'enveloppe de ses roues (gardés d'une image à l'autre). */
  private pied = new Int16Array(W);
  private solSousLaVoiture = new Float32Array(W);
  private coque = new Int16Array(W);
  /** L'ombre des lettres. */
  private readonly ombreDuTexte: number;
  /** Le tronçon où `lutins` pose ses dessins : son rang, son début, le palier de brouillard. */
  private tronconK = 0;
  private tronconZ = 0;
  private tronconPalier = 0;
  /**
   * La place du dessin à poser (`dessin`) : x, y (le bas), la hauteur en pixels, la profondeur en mètres. Passées par
   * ce tableau gardé plutôt qu'en arguments : un nombre à virgule passé à une fonction est emballé, donc jeté.
   */
  private readonly place = new Float64Array(4);
  /** Pour `dessin` : la colonne de l'image lue par chaque colonne de l'écran. */
  private readonly colonneLue = new Int16Array(W);
  /** Ce qui a fait les teintes de la dernière image (l'heure au palier, le ciel couvert, l'annonce, le voile) : elles ne se refont que s'il change. */
  private readonly cleDesTeintes = new Float64Array(5).fill(Number.NaN);
  /** De quoi faire les teintes sans rien jeter : les repères de l'heure, l'ambiance du jour et du tunnel, le gris des nuages, une teinte. */
  private readonly reperesDuCiel: Reperes = { a: 'jour', b: 'soir', f: 0 };
  private readonly ambianceDuJour = new Float64Array(3);
  private readonly ambianceDuTunnel = new Float64Array([plier(AMBIANCE_DU_TUNNEL[0]), plier(AMBIANCE_DU_TUNNEL[1]), plier(AMBIANCE_DU_TUNNEL[2])]);
  private readonly gris = new Float64Array(3);
  private readonly teinte = new Float64Array(3);
  private pas = 0;
  /** Les flocons : nés de la graine de la course. */
  private neige: NeigeQuiFile | null = null;
  /** L'envoi à la puce graphique, quand c'est elle qui fait la lumière de l'air et la neige ; sinon null. */
  private puce: EnvoiDeLaRoute | null = null;
  /** L'état dessiné (les véhicules, le passage à niveau). */
  private etat: EtatDeLaRoute | null = null;
  /** L'éblouissement de l'image, de 0 à 1 : la sortie du tunnel, les phares d'en face. */
  private eblouir = 0;
  private graineDeLaNeige = -1;
  /** La lumière reçue des trois sortes de lampes, sur le pixel en cours (gyrophare, tunnel, lampadaire). */
  private readonly recuDesLampes = new Float64Array(3);
  /** La lumière reçue par le pixel en cours, avant d'être pliée (voir `couleurs`). */
  private readonly lumiereDuPixel = new Float64Array(3);
  /** La couleur du flocon en cours (voir `lesFlocons`). */
  private readonly teinteDuFlocon = new Float64Array(3);
  /** La ligne de sol en cours : son milieu, sa demi-largeur, sa place sur la route, sa profondeur (voir `sol`). */
  private readonly ligne = new Float64Array(4);
  /** Le point où l'on demande la lumière des phares, et sa réponse (`pharesDans`). */
  private readonly pointDesPhares = new Float64Array(9);
  private readonly cielDesFlocons: CielDesFlocons = { vitesse: 0, densite: 0, traits: 0, vent: 0 };
  reglages: ReglagesDuRendu = { ...REGLAGES_DU_JEU };

  constructor(d: Dessins = dessins(), palette: readonly string[] = PALETTE) {
    this.d = d;
    this.palette = palette.map(rgb);
    this.ombreDuTexte = emballer(this.palette[C.noir]);
    for (const i of BRILLE) this.estBrille[i] = 1;
    this.estFeu[C.feuEteint] = 1;
    for (const i of d.feux) this.estFeu[i] = 1;
    this.brancherLeNoyau();
  }

  /** Les nombres de l'image, ses lampes et sa sortie, dans la mémoire du noyau ; null sans noyau. */
  private branche: {
    readonly reglages: Float64Array;
    readonly lampes: Float64Array;
    readonly sortie: Int32Array;
    readonly faisceaux: Float64Array;
    readonly prises: Float64Array;
    /** La teinte qui remplace chacune quand les feux sont allumés. */
    readonly feux: Uint8Array;
  } | null = null;
  /** L'adresse de chaque image rangée dans la mémoire du noyau ; 0 : il n'y avait plus de place, elle se pose en TypeScript. */
  private readonly ranges = new Map<Dessin | Uint8Array, number>();

  /** Donne au noyau l'adresse de chaque tableau, une fois pour toutes. L'ordre est celui d'`Adresses` (src/noyaux/route.c). */
  private brancherLeNoyau(): void {
    const { noyau, memoire: m } = this;
    if (!noyau) return;
    const palette = m.doubles(4 * 256);
    this.palette.forEach((c, i) => palette.set(c, 4 * i));
    const lampes = m.doubles(4 * LAMPES_DU_NOYAU);
    const sortes = m.doubles(8 * 3);
    [LAMPE_DU_TUNNEL, LAMPADAIRE, GYROPHARE].forEach((l, sorte) => sortes.set([l.rayon, l.force, ...l.couleur], 8 * sorte));
    const trame = m.doubles(16);
    trame.set(SEUILS_DE_BAYER);
    // Quatre de plus au bout : le noyau écrit quatre pixels à la fois.
    const sortie = m.entiers(W * VUE_H + 4).subarray(0, W * VUE_H);
    const { ib, palier, genre, prof, cote, pente, ombrage, unie, ciel, teintes, teintesDuTunnel, estBrille, remap, premiereLampe } = this;
    const tableaux = [ib, palier, genre, prof, cote, pente, ombrage, unie, ciel, teintes[0], teintesDuTunnel[0], estBrille, remap, palette, premiereLampe, lampes, sortes, trame, sortie];
    new Int32Array(noyau.tampon, noyau.appeler.adresses(), tableaux.length).set(tableaux.map((t) => t.byteOffset));
    const prises = m.doubles(PRISES_DES_FAISCEAUX.length);
    prises.set(PRISES_DES_FAISCEAUX);
    const faisceaux = m.doubles(PAGE_DES_FAISCEAUX * (PRISES_DES_FAISCEAUX.length + 1));
    const feux = m.octets(256);
    for (let i = 0; i < 256; i++) feux[i] = this.estFeu[i] ? C.feu : i;
    this.branche = { prises, faisceaux, feux, reglages: new Float64Array(noyau.tampon, noyau.appeler.reglages(), 64), lampes, sortie };
  }

  /** L'adresse dans la mémoire du noyau d'une image ; elle y est rangée la première fois. 0 : sans noyau, ou sans place. */
  private rangee(image: Dessin | Uint8Array, ranger: (m: Memoire) => number): number {
    if (!this.noyau) return 0;
    let ou = this.ranges.get(image);
    if (ou === undefined) {
      try {
        ou = ranger(this.memoire);
      } catch {
        ou = 0;
      }
      this.ranges.set(image, ou);
    }
    return ou;
  }

  /** Range un dessin et son relief dans la mémoire du noyau. L'ordre est celui d'`Image` (src/noyaux/route.c). */
  private rangerLeDessin(m: Memoire, d: Dessin): number {
    const copie = <T extends { set(t: T): void }>(ou: T, t: T): T => {
      ou.set(t);
      return ou;
    };
    const n = d.px.length;
    const N = d.normales;
    const px = copie(m.octets(n), d.px).byteOffset;
    const bords = copie(m.courts(2 * d.hauteur), bordsDe(d)).byteOffset;
    // Ce qui est plat regarde là où sa normale regarde, sans la forme : son côté, une fois pour toutes (comme dans `dessin`).
    const cotes = N ? Int8Array.from(N.nx, (c) => ((Math.min(1, Math.max(-1, c)) * 127 + 128.5) | 0) - 128) : null;
    const relief = N && cotes ? [copie(m.virgules(n), N.nx), copie(m.virgules(n), N.nz), copie(m.signes(n), pentesDe(N)), copie(m.signes(n), cotes)].map((t) => t.byteOffset) : [0, 0, 0, 0];
    return copie(m.entiers(9), Int32Array.from([d.largeur, d.hauteur, d.forme === 'rond' ? 1 : 0, px, bords, ...relief])).byteOffset;
  }

  /** Les indices de palette de la dernière image (pour les tests). */
  get indices(): Uint8Array {
    return this.ib;
  }

  /** La sorte de chaque pixel de la dernière image (pour les tests). */
  get genres(): Uint8Array {
    return this.genre;
  }

  /** Le côté où regarde chaque pixel rond de la dernière image, de −127 à 127 (pour les tests). */
  get cotes(): Int8Array {
    return this.cote;
  }

  /** La pente où regarde chaque pixel rond de la dernière image, de −127 à 127 (pour les tests). */
  get pentes(): Int8Array {
    return this.pente;
  }

  /** La profondeur de chaque pixel de la dernière image, en mètres (pour les tests). */
  get profondeurs(): Float32Array {
    return this.prof;
  }

  /** Ce qui s'allume dans la dernière image (pour les tests). */
  get remplacements(): Uint8Array {
    return this.remap;
  }

  /** L'heure que montre l'image : celle de la course, ou celle du banc. */
  heureDe(e: EtatDeLaRoute): number {
    return this.reglages.heure ?? e.heure;
  }

  /** La somme des virages jusqu'à chaque tronçon : de quoi faire glisser le lointain. */
  private cumul(t: Trace): Float32Array {
    let c = this.cumuls.get(t);
    if (!c) {
      c = new Float32Array(t.troncons + 1);
      for (let i = 0; i < t.troncons; i++) c[i + 1] = c[i] + t.courbure[i];
      this.cumuls.set(t, c);
    }
    return c;
  }

  /**
   * Dessine l'état `e` dans `rgba` (456 × 256). `fraction` : la part du pas entamée, pour glisser entre deux pas.
   * `puce` : la puce graphique est là (src/gpu/route/). Les flocons, les halos et les faisceaux dans l'air ne se peignent alors pas ici :
   * ils se rangent dans cet envoi, et l'habillage se pose à la profondeur 0, contre la vitre, où aucune lumière ne passe devant.
   */
  dessiner(e: EtatDeLaRoute, fraction: number, rgba: Uint8ClampedArray | Uint8Array, puce: EnvoiDeLaRoute | null = null): void {
    this.puce = puce;
    puce?.recommencer();
    const t = traceEnCours(e);
    const roule = e.mode === 'course' || e.mode === 'arrivee';
    const dtFrac = roule ? fraction / PAS_PAR_SECONDE : 0;
    this.dtFrac = dtFrac;
    const z = Math.min(t.longueur - 0.01, e.z + e.vitesse * dtFrac);
    const xVisuel = e.x + e.vx * dtFrac;
    const decVisuel = Math.max(
      -PARAMETRES_CONDUITE.decalageCameraMax,
      Math.min(
        PARAMETRES_CONDUITE.decalageCameraMax,
        e.decalageCamera + (e.vx - PARAMETRES_CONDUITE.rappelCamera * e.decalageCamera) * dtFrac,
      ),
    );
    this.camera = cameraDerriere(t, z, xVisuel - decVisuel);
    this.route.projeter(t, this.camera);
    const heure = this.heureDe(e);
    const tunnel = tunnelDe(t);
    const voitureAuTunnel = !!tunnel && e.z >= tunnel.debut && e.z < tunnel.fin;
    this.etat = e;
    this.effets = this.reglages.meteo ? effetsDuMoment(e) : EFFETS.eclaircie;
    // La même table d'une image à l'autre, refaite en place : rien de jeté.
    allumeesSurLaRoute(e, nuit(heure), voitureAuTunnel, this.effets.voile, this.remap);
    // Les feux arrière des images de voitures et les vitres des images de maisons s'allument avec ceux des dessins.
    if (this.remap[C.feuEteint] === C.feu) for (const i of this.d.feux) this.remap[i] = C.feu;
    if (this.remap[C.vitre] === C.fenetre) for (const i of this.d.vitres) this.remap[i] = C.fenetre;
    // En sortant du tunnel, le jour : l'œil n'est pas encore fait à la lumière.
    const apres = tunnel ? z - tunnel.fin : -1;
    this.eblouir =
      this.reglages.lampes && apres >= 0 && apres < SORTIE_DU_TUNNEL.metres ? SORTIE_DU_TUNNEL.force * (1 - nuit(heure)) * (1 - apres / SORTIE_DU_TUNNEL.metres) ** 2 : 0;
    this.blanc = this.reglages.meteo ? e.neigeAuSol : 0;
    this.pas = e.pas;

    this.preparerLesTeintes(heure, e);
    this.fond(t, z, heure);
    this.laRoute(t, this.camera.z);
    this.laVoiture(e, decVisuel);
    this.mettreAJourTrainees(e, t, z);

    const sortie = new Int32Array(rgba.buffer, rgba.byteOffset, W * H);
    const niveauNuit = nuit(heure);
    this.couleurs(sortie, e, t, heure, voitureAuTunnel, decVisuel);
    this.leCiel(sortie, e, heure);
    if (this.reglages.lampes) this.lesLueurs(sortie, e, t, niveauNuit, voitureAuTunnel, fraction);
    if (puce) this.pourLaPuce(puce, e, t, heure, voitureAuTunnel, decVisuel, fraction);
    else if (this.reglages.meteo) this.lesFlocons(sortie, e, t, heure, voitureAuTunnel);
    this.laBande(sortie, e);
    this.leHaut(sortie, e);
    this.leNoir(sortie, e);
  }

  /** Les flocons de la course `e`, nés de sa graine. */
  private flocons(e: EtatDeLaRoute): NeigeQuiFile {
    if (!this.neige || this.graineDeLaNeige !== e.graine) {
      this.neige = new NeigeQuiFile(e.graine);
      this.graineDeLaNeige = e.graine;
    }
    return this.neige;
  }

  /** Un pas des effets de la météo (les flocons bougent par pas fixes, comme la course). */
  pasDesEffets(e: EtatDeLaRoute): void {
    const t = traceEnCours(e);
    const tunnel = tunnelDe(t);
    const effets = effetsDuMoment(e);
    const roule = e.mode === 'course' || e.mode === 'arrivee';
    // Dans le tunnel, il ne neige pas : les flocons qui restent finissent leur course, aucun ne naît.
    const abrite = !!tunnel && e.z >= tunnel.debut && e.z < tunnel.fin;
    // Le temps des flocons, réglé en place : le même objet d'un pas à l'autre.
    const c = this.cielDesFlocons;
    c.vitesse = roule ? e.vitesse : 0;
    c.densite = abrite ? 0 : effets.flocons;
    c.traits = effets.traits;
    c.vent = souffle(e);
    this.flocons(e).regler(c);
    this.flocons(e).pas();
  }

  /** Le ciel, ligne par ligne, et les teintes de chaque palier de brouillard, sous l'ambiance de l'heure et sous celle du tunnel. */
  private preparerLesTeintes(heure: number, e: EtatDeLaRoute): void {
    const ef = this.effets;
    const couvert = ef.couvert;
    const annonce = this.reglages.meteo ? partDeLAnnonce(e) : 0;
    const couvertQuiVient = e.suivante ? EFFETS[e.suivante].couvert : couvert;
    const force = this.reglages.brouillard ? ef.voile : 0;
    // L'heure avance par paliers (les repères ne voient qu'eux), le temps change rarement : le plus souvent, les teintes
    // de l'image d'avant valent encore. Pendant l'annonce d'un temps, seul le ciel change : les tables de la palette restent.
    const cle = this.cleDesTeintes;
    const palierDeLHeure = auPalier(heure);
    const tablesAJour = cle[0] === palierDeLHeure && cle[1] === couvert && cle[4] === force;
    if (tablesAJour && cle[2] === couvertQuiVient && cle[3] === annonce) return;
    cle[0] = palierDeLHeure;
    cle[1] = couvert;
    cle[2] = couvertQuiVient;
    cle[3] = annonce;
    cle[4] = force;
    const rep = reperesDans(heure, this.reperesDuCiel);
    const amb = this.ambianceDuJour;
    ambianceDans(rep, amb);
    // Le ciel couvert : la brume prend le gris des nuages (assombri la nuit) ; pendant l'annonce, le ciel change d'abord au loin.
    const gris = this.gris;
    for (let k = 0; k < 3; k++) gris[k] = GRIS[k] * plier(amb[k]);
    const horizon = this.teinte;
    couleurDuCielDans(rep, HORIZON, horizon);
    const brume = this.brume;
    for (let k = 0; k < 3; k++) brume[k] = horizon[k] + (gris[k] - horizon[k]) * couvert;
    this.cielDesLignes();
    if (!tablesAJour) this.tablesDesPaliers();
  }

  /**
   * La couleur du ciel sur chaque ligne de l'écran, d'après la clé des teintes (le ciel couvert, celui qui vient,
   * l'annonce) et les repères de l'heure. Les couleurs sont arrondies et emballées sur place : rien de jeté.
   */
  private cielDesLignes(): void {
    const cle = this.cleDesTeintes;
    const couvert = cle[1];
    const couvertQuiVient = cle[2];
    const annonce = cle[3];
    const rep = this.reperesDuCiel;
    const gris = this.gris;
    const c = this.teinte;
    for (let y = 0; y < H; y++) {
      couleurDuCielDans(rep, y, c);
      const v = Math.min(1, y / HORIZON);
      const k = (couvert + (couvertQuiVient - couvert) * annonce * v * v) * (0.35 + 0.65 * v);
      const r = Math.min(255, Math.max(0, Math.round(c[0] + (gris[0] - c[0]) * k)));
      const g = Math.min(255, Math.max(0, Math.round(c[1] + (gris[1] - c[1]) * k)));
      const b = Math.min(255, Math.max(0, Math.round(c[2] + (gris[2] - c[2]) * k)));
      this.ciel[y] = (255 << 24) | (b << 16) | (g << 8) | r;
    }
  }

  /** Les teintes de la palette à chaque palier de brouillard, de jour et dans le tunnel, d'après l'ambiance et la brume. */
  private tablesDesPaliers(): void {
    const force = this.cleDesTeintes[4];
    const amb = this.ambianceDuJour;
    const brume = this.brume;
    // L'ambiance pliée, du jour et du tunnel.
    for (let k = 0; k < 3; k++) amb[k] = plier(amb[k]);
    for (let p = 0; p < PALIERS; p++) {
      const k = (force * p) / (PALIERS - 1);
      for (let s = 0; s < 2; s++) {
        const tbl = (s === 0 ? this.teintes : this.teintesDuTunnel)[p];
        const l = s === 0 ? amb : this.ambianceDuTunnel;
        for (let i = 0; i < this.palette.length; i++) {
          const c = this.palette[i];
          // Ce qui brille seul garde sa couleur (multipliée par 1 : les trois restent des nombres à virgule, rien d'emballé).
          const b = this.estBrille[i];
          let r = Math.round(c[0] * (b ? 1 : l[0]));
          let g = Math.round(c[1] * (b ? 1 : l[1]));
          let bl = Math.round(c[2] * (b ? 1 : l[2]));
          if (k > 0) {
            r += (brume[0] - r) * k;
            g += (brume[1] - g) * k;
            bl += (brume[2] - bl) * k;
          }
          tbl[i] = (255 << 24) | (Math.min(255, Math.max(0, Math.round(bl))) << 16) | (Math.min(255, Math.max(0, Math.round(g))) << 8) | Math.min(255, Math.max(0, Math.round(r)));
        }
      }
    }
  }

  /** Le palier de brouillard au bord proche du tronçon k (sa profondeur lue sur place : rien à passer, rien de jeté). */
  private palierDuTroncon(k: number): number {
    return this.palierA(this.route.d[k]);
  }

  /** Le palier de brouillard à la profondeur d (en mètres) : la météo dit où l'air commence à voiler, et où il voile tout. */
  private palierA(d: number): number {
    const debut = this.effets.vueDebut;
    const fin = this.effets.vueFin;
    if (d <= debut) return 0;
    return Math.min(PALIERS - 1, Math.floor(((d - debut) / (fin - debut)) * PALIERS));
  }

  /** Le ciel, le lointain et la neige à perte de vue sous l'horizon. */
  private fond(t: Trace, z: number, heure: number): void {
    const { ib, palier, genre, prof } = this;
    ib.fill(C.ciel, 0, HORIZON * W);
    palier.fill(0, 0, HORIZON * W);
    genre.fill(GENRE.ciel, 0, HORIZON * W);
    ib.fill(C.neigeLoin, HORIZON * W, VUE_H * W);
    palier.fill(PALIERS - 1, HORIZON * W, VUE_H * W);
    genre.fill(GENRE.sol, HORIZON * W, H * W);
    prof.fill(LOIN, 0, H * W);
    this.cote.fill(0);
    this.ombrage.fill(0);
    this.pente.fill(0);
    let cr = this.cretes.get(t.reglages.decor);
    if (!cr) {
      cr = cretes(t.reglages.decor);
      this.cretes.set(t.reglages.decor, cr);
    }
    const cumul = this.cumul(t);
    const pos = Math.max(0, Math.min(t.troncons, z / TRONCON));
    const i = Math.min(t.troncons - 1, Math.floor(pos));
    const f = pos - i;
    const glisse = cumul[i] + (cumul[i + 1] - cumul[i]) * f;
    const L = LARGEUR_DU_LOINTAIN;
    const offLoin = Math.round(glisse * 0.6);
    const offPres = Math.round(glisse * 1.4);
    this.glisseDuCiel = Math.round(glisse * 0.3);
    const loin = (x: number) => cr.loin[(((x + offLoin) % L) + L) % L];
    const pres = (x: number) => cr.pres[(((x + offPres) % L) + L) % L];
    // Le lointain en image : un panorama posé sur l'horizon, répété en miroir (ses deux bords ne se raccordent pas).
    const panorama = this.d.lointains[t.reglages.decor];
    // Sous l'horizon, la neige à perte de vue ; au-dessus, un panorama n'a qu'un palier, les montagnes dessinées en mêlent deux.
    this.unie.fill(panorama ? 1 : 0, 0, HORIZON);
    this.unie.fill(1, HORIZON);
    if (panorama) {
      const { largeur: pl, hauteur: ph, px } = panorama;
      const off = Math.round(glisse * 0.8);
      const range = this.rangee(px, (m) => {
        const ou = m.octets(px.length);
        ou.set(px);
        return ou.byteOffset;
      });
      if (range !== 0 && this.noyau) {
        const v0 = Math.max(0, ph - HORIZON);
        this.noyau.appeler.panorama(range, pl, ph, v0, HORIZON - ph + v0, ((off % (2 * pl)) + 2 * pl) % (2 * pl), PALIERS - 2);
        return;
      }
      const colonne = this.colonneLue;
      for (let x = 0; x < W; x++) {
        const k = (((x + off) % (2 * pl)) + 2 * pl) % (2 * pl);
        colonne[x] = k < pl ? k : 2 * pl - 1 - k;
      }
      // Ligne par ligne, dans l'ordre de la mémoire : colonne par colonne, chaque pixel allait en chercher une autre.
      for (let v = Math.max(0, ph - HORIZON); v < ph; v++) {
        const lu = v * pl;
        for (let x = 0, j = (HORIZON - ph + v) * W; x < W; x++, j++) {
          const c = px[lu + colonne[x]];
          if (c === VIDE) continue;
          ib[j] = c;
          palier[j] = PALIERS - 2;
          genre[j] = GENRE.sol;
        }
      }
      return;
    }
    // Les ombres des montagnes tombent à l'opposé du soleil (ou de la lune).
    const sens = soleil(heure).vers[0] >= 0 ? 1 : -1;
    for (let x = 0; x < W; x++) {
      // Les montagnes : le versant tourné vers le soleil est clair, l'autre à l'ombre ; la neige sur les sommets.
      const hl = loin(x);
      const ligneDeNeige = 22 + 3 * Math.sin((x + offLoin) * 0.21) + 2 * Math.sin((x + offLoin) * 0.53);
      for (let y = Math.max(0, HORIZON - hl); y < HORIZON; y++) {
        const j = y * W + x;
        const altitude = HORIZON - y;
        // À l'ombre si la montagne, du côté du soleil bas, cache le ciel : des ombres en biais, comme des arêtes.
        let ombre = false;
        for (let k = 2; k <= 12 && !ombre; k += 2) if (loin(x + sens * k) > altitude + k * 0.9) ombre = true;
        const neige = altitude > ligneDeNeige;
        ib[j] = neige ? (ombre ? C.neigeOmbre : C.neige) : ombre ? C.montagneOmbre : C.montagne;
        palier[j] = PALIERS - 2;
        genre[j] = GENRE.sol;
      }
      // La forêt plus près : une lisière en dents de sapins.
      const u = (((x + offPres) % 5) + 5) % 5;
      const hp = pres(x) + (u === 2 ? 2 : u === 1 || u === 3 ? 1 : 0);
      for (let y = Math.max(0, HORIZON - hp); y < HORIZON; y++) {
        const j = y * W + x;
        ib[j] = y < HORIZON - hp + 2 ? C.foretLoin : C.foretLoinOmbre;
        palier[j] = PALIERS - 4;
        genre[j] = GENRE.sol;
      }
    }
  }

  /** La route, du plus lointain au plus proche, avec ses lutins. */
  private laRoute(t: Trace, zCamera: number): void {
    const r = this.route;
    const n = r.combien;
    const tunnel = tunnelDe(t);
    for (let k = n - 2; k >= 0; k--) {
      const j = r.troncon[k];
      const zA = j * TRONCON;
      const passage = this.passageDe(t, zA);
      // Dans le tunnel, pas d'air au loin : rien ne se fond dans le ciel.
      const p = this.reglages.brouillard && passage?.type !== 'tunnel' ? this.palierDuTroncon(k) : 0;
      // L'entrée du tunnel vue du dehors : la montagne, percée.
      if (tunnel && zCamera < tunnel.debut && Math.abs(zA + TRONCON - tunnel.debut) < 0.01) this.montagneDuTunnel(k + 1, p);
      this.sol(k, j, passage, p);
      this.plaques(t, k, zA);
      if (passage?.type === 'tunnel') this.voute(k, j, p);
      // Les points de contrôle : la poutre du portique, en travers.
      for (let i = 0; i < t.controles.length; i++) {
        const c = t.controles[i];
        if (c >= zA && c < zA + TRONCON) this.poutre(k, (c - zA) / TRONCON, p);
      }
      this.lutins(t, k, zA, p);
    }
  }

  private passageDe(t: Trace, z: number): PassagePose | undefined {
    for (const p of t.passages) if (z >= p.debut && z < p.fin) return p;
    return undefined;
  }

  /** La profondeur à la part f entre deux bords de profondeurs da et db (à l'écran, c'est l'inverse de la profondeur qui varie en ligne droite). */
  private static entre(da: number, db: number, f: number): number {
    return 1 / (1 / da + (1 / db - 1 / da) * f);
  }

  /** Le sol d'un tronçon : la neige, le bourrelet, la chaussée, ses lignes. */
  private sol(k: number, j: number, passage: PassagePose | undefined, p: number): void {
    const r = this.route;
    const ya = r.y[k];
    const yb = r.y[k + 1];
    if (ya <= yb) return; // vu de dos, derrière une crête
    const { ib, palier, genre, prof } = this;
    const pair = j % 2 === 0;
    const tiret = j % 4 < 2;
    const bas = Math.min(VUE_H, Math.ceil(ya));
    for (let y = Math.max(0, Math.ceil(yb)); y < bas; y++) {
      const f = (ya - y) / (ya - yb);
      const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
      const dm = r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f;
      const d = RenduDeLaRoute.entre(r.d[k], r.d[k + 1], f);
      const o = y * W;
      this.unie[y] = passage?.type === 'tunnel' ? 0 : 1;
      // La ligne en cours, pour `remplir` et `blanchir` : lue sur place plutôt que passée (rien d'emballé).
      const ligne = this.ligne;
      ligne[0] = cx;
      ligne[1] = dm;
      // Dehors : la neige ; sous le pont, la rivière. Dans le tunnel, seulement entre les parois (dehors, c'est la montagne).
      if (passage?.type === 'tunnel') {
        const x0 = Math.max(0, Math.round(cx - TUNNEL_L * dm));
        const x1 = Math.min(W, Math.round(cx + TUNNEL_L * dm));
        if (x1 > x0) {
          palier.fill(p, o + x0, o + x1);
          genre.fill(GENRE.sol, o + x0, o + x1);
          for (let i = o + x0; i < o + x1; i++) prof[i] = d;
        }
      } else {
        ib.fill(passage?.type === 'pont' ? C.eau : C.neige, o, o + W);
        palier.fill(p, o, o + W);
        genre.fill(GENRE.sol, o, o + W);
        for (let i = o; i < o + W; i++) prof[i] = d;
      }
      // Le bourrelet de neige chassée, au bord : ses bandes alternent, c'est lui qui fait la vitesse sur les côtés.
      if (!passage || (passage.type !== 'tunnel' && passage.type !== 'pont')) {
        this.remplir(o, -1.35, -1, pair ? C.neigeOmbre : C.neigeCreux);
        this.remplir(o, 1, 1.35, pair ? C.neigeOmbre : C.neigeCreux);
      } else {
        this.remplir(o, -TUNNEL_L, -1, passage.type === 'pont' ? C.metal : C.paroi);
        this.remplir(o, 1, TUNNEL_L, passage.type === 'pont' ? C.metal : C.paroi);
      }
      this.remplir(o, -1, 1, pair ? C.route : C.route2);
      if (dm > 6) {
        this.remplir(o, -0.93, -0.88, C.ligne);
        this.remplir(o, 0.88, 0.93, C.ligne);
        if (tiret) this.remplir(o, -0.025, 0.025, C.ligne);
      }
      // La neige sur la route (dans le tunnel, la route est sèche).
      if (this.blanc > 0 && passage?.type !== 'tunnel') {
        ligne[2] = (j - 1 + f) * TRONCON;
        ligne[3] = d;
        this.blanchir(o);
      }
      // Le passage à niveau : deux rails en travers.
      if (passage?.type === 'passage-a-niveau' && (j * TRONCON - passage.debut) % 30 < TRONCON && (j * TRONCON - passage.debut) >= 27 && f > 0.3 && f < 0.6)
        this.remplir(o, -1.6, 1.6, C.metalSombre);
    }
  }

  /** Remplit la ligne o de l'image entre cx + a·dm et cx + b·dm avec la couleur c : une bande du sol (cx et dm : `ligne`). */
  private remplir(o: number, a: number, b: number, c: number): void {
    const cx = this.ligne[0];
    const dm = this.ligne[1];
    const x0 = Math.max(0, Math.round(cx + a * dm));
    const x1 = Math.min(W, Math.round(cx + b * dm));
    if (x1 > x0) this.ib.fill(c, o + x0, o + x1);
  }

  /**
   * La neige sur une ligne de chaussée : elle la blanchit par taches posées sur la route (elles défilent avec elle),
   * d'autant plus que la neige au sol monte ; les ornières des voitures passées restent plus sombres.
   * La ligne (son milieu, sa demi-largeur, sa place sur la route et sa profondeur) est dans `ligne`.
   */
  private blanchir(o: number): void {
    const cx = this.ligne[0];
    const dm = this.ligne[1];
    const z = this.ligne[2];
    const d = this.ligne[3];
    const s = this.blanc;
    const x0 = Math.max(0, Math.round(cx - dm));
    const x1 = Math.min(W, Math.round(cx + dm));
    // Le grain fait environ deux pixels, de près comme de loin : ses cases se comptent par puissances de deux,
    // les lignes voisines partagent les mêmes.
    const nu = 1 << Math.max(4, Math.min(8, Math.round(Math.log2(Math.max(1, dm / 2)))));
    const lignesParMetre = (FOCALE * CAMERA_H) / Math.max(1, d * d);
    const nz = 1 << Math.max(0, Math.min(6, Math.round(Math.log2(Math.max(1, lignesParMetre / 2)))));
    const zg = Math.floor(z * nz);
    const zt = z * 0.12;
    if (this.noyau) {
      const yi = Math.floor(zt);
      const fy = zt - yi;
      if (x1 > x0) this.noyau.appeler.blanchir(o + x0, x0, x1 - x0, cx, dm, s, nu, zg, yi, fy * fy * (3 - 2 * fy), C.routeBlanche, C.neigeOmbre);
      return;
    }
    const ib = this.ib;
    // Un bruit lisse, de 0 à 1 : des taches douces, lues entre les quatre coins d'une case ; un grain, lu dans la sienne : plusieurs pixels
    // de suite sont dans la même. Les coins et le grain ne se tirent donc qu'en changeant de case.
    const yi = Math.floor(zt);
    const fy = zt - yi;
    const sy = fy * fy * (3 - 2 * fy);
    let caseLisse = Number.NaN;
    let ca = 0;
    let cb = 0;
    let cc = 0;
    let cd = 0;
    let caseDuGrain = Number.NaN;
    let grain = 0;
    for (let x = x0; x < x1; x++) {
      const u = (x - cx) / dm;
      const a = Math.abs(u);
      // Les ornières : deux traces par voie, où la neige est tassée.
      const t1 = (a - 0.28) / 0.08;
      const t2 = (a - 0.72) / 0.08;
      const creux = Math.max(0, 1 - t1 * t1) + Math.max(0, 1 - t2 * t2);
      const seuil = s * 1.15 - creux * 0.75;
      if (seuil <= 0) continue;
      // De larges taches douces, et un grain fin par-dessus.
      const X = u * 3 + 40;
      const xi = Math.floor(X);
      if (xi !== caseLisse) {
        caseLisse = xi;
        ca = bruit2(xi, yi);
        cb = bruit2(xi + 1, yi);
        cc = bruit2(xi, yi + 1);
        cd = bruit2(xi + 1, yi + 1);
      }
      const g = Math.floor(u * nu);
      if (g !== caseDuGrain) {
        caseDuGrain = g;
        grain = bruit2(g + nu * 31, zg);
      }
      const fx = X - xi;
      const sx = fx * fx * (3 - 2 * fx);
      const b = 0.65 * (ca + (cb - ca) * sx + (cc - ca) * sy + (ca - cb - cc + cd) * sx * sy) + 0.35 * grain;
      if (b < seuil - 0.1) ib[o + x] = C.routeBlanche;
      else if (b < seuil) ib[o + x] = C.neigeOmbre;
    }
  }

  /** Les plaques de verglas d'un tronçon : elles ont leur place dans le tracé, et ne se voient que quand il gèle. */
  private plaques(t: Trace, k: number, zA: number): void {
    const presence = this.effets.verglas;
    const r = this.route;
    if (presence <= 0 || k + 1 >= r.combien) return;
    const zB = zA + TRONCON;
    const { ib } = this;
    const ya = r.y[k];
    const yb = r.y[k + 1];
    if (ya <= yb) return;
    for (let i = premierApres(t.dangers, zA - 80); i < t.dangers.length && t.dangers[i].z < zB; i++) {
      const g = t.dangers[i];
      if (g.type !== 'plaque' || g.z + g.longueur <= zA) continue;
      const f0 = Math.max(0, (g.z - zA) / TRONCON);
      const f1 = Math.min(1, (g.z + g.longueur - zA) / TRONCON);
      const bas = Math.min(VUE_H, Math.ceil(ya + (yb - ya) * f0));
      for (let y = Math.max(0, Math.ceil(ya + (yb - ya) * f1)); y < bas; y++) {
        const f = (ya - y) / (ya - yb);
        const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
        const dm = r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f;
        const zc = Math.floor((zA + f * TRONCON) * 2);
        // Des bords irréguliers, toujours les mêmes pour une plaque.
        const bord = (bruit2(zc, i) - 0.5) * 0.25;
        const x0 = Math.max(0, Math.round(cx + Math.max(-1.02, g.x - g.largeur / 2 + bord) * dm));
        const x1 = Math.min(W, Math.round(cx + Math.min(1.02, g.x + g.largeur / 2 - bord) * dm));
        const o = y * W;
        for (let x = x0; x < x1; x++) {
          if (bayer(x, y) >= presence) continue;
          // Des éclats qui scintillent : posés sur la plaque, ils défilent avec elle.
          const eclat = bruit2(Math.floor(((x - cx) / dm) * 14) + 7, zc * 31 + (this.pas >> 3)) > 0.95;
          ib[o + x] = eclat ? C.glace : C.verglas;
        }
      }
    }
  }

  /** Les parois et la voûte du tunnel sur un tronçon, et ses lampes. */
  private voute(k: number, j: number, p: number): void {
    const r = this.route;
    const { ib, palier, genre, prof } = this;
    const ya = r.y[k];
    const yb = r.y[k + 1];
    const ta = ya - TUNNEL_H * r.echelle[k];
    const tb = yb - TUNNEL_H * r.echelle[k + 1];
    for (const cote of [-1, 1]) {
      const xa = r.x[k] + cote * TUNNEL_L * r.demi[k];
      const xb = r.x[k + 1] + cote * TUNNEL_L * r.demi[k + 1];
      const x0 = Math.max(0, Math.ceil(Math.min(xa, xb)));
      const x1 = Math.min(W - 1, Math.floor(Math.max(xa, xb)));
      const g = cote < 0 ? GENRE.paroiGauche : GENRE.paroiDroite;
      for (let x = x0; x <= x1; x++) {
        const f = xb === xa ? 0 : (x - xa) / (xb - xa);
        const haut = Math.max(0, Math.ceil(ta + (tb - ta) * f));
        const bas = Math.min(VUE_H, Math.ceil(ya + (yb - ya) * f));
        const d = RenduDeLaRoute.entre(r.d[k], r.d[k + 1], Math.max(0, Math.min(1, f)));
        const c = cote < 0 ? (j % 2 ? C.paroiOmbre : C.voute) : j % 2 ? C.paroi : C.paroiOmbre;
        for (let y = haut; y < bas; y++) {
          const i = y * W + x;
          ib[i] = c;
          palier[i] = p;
          genre[i] = g;
          prof[i] = d;
        }
      }
    }
    // La voûte.
    const haut = Math.max(0, Math.ceil(ta));
    const bas = Math.min(VUE_H, Math.ceil(tb));
    for (let y = haut; y < bas; y++) {
      const f = (y - ta) / (tb - ta);
      const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
      const dm = (r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f) * TUNNEL_L;
      const d = RenduDeLaRoute.entre(r.d[k], r.d[k + 1], Math.max(0, Math.min(1, f)));
      const x0 = Math.max(0, Math.round(cx - dm));
      const x1 = Math.min(W, Math.round(cx + dm));
      const lampe = j % 5 === 0 && f > 0.4;
      for (let x = x0; x < x1; x++) {
        const i = y * W + x;
        ib[i] = lampe && Math.abs(x - cx) < dm * 0.12 ? C.lampe : C.voute;
        palier[i] = p;
        genre[i] = GENRE.voute;
        prof[i] = d;
      }
    }
  }

  /** La montagne autour de l'entrée du tunnel, vue du dehors, au bord k : une pente enneigée, l'arche de pierre. */
  private montagneDuTunnel(k: number, p: number): void {
    const r = this.route;
    if (k >= r.combien) return;
    const { ib, palier, genre, prof } = this;
    const y = r.y[k];
    const e = r.echelle[k];
    const cx = r.x[k];
    const demi = r.demi[k] * TUNNEL_L;
    const trou = y - TUNNEL_H * e;
    // Juste devant l'entrée : la montagne est dehors, à la lumière du jour.
    const d = r.d[k] - 0.05;
    // L'image de l'entrée, si elle est là : son trou a la largeur du tunnel, posé sur la route.
    const entree = this.d.entreeDuTunnel;
    const im = entree?.image;
    const creux = entree?.trou;
    const s = im && creux ? (2 * demi) / (creux.x1 - creux.x0) : 0;
    const ix0 = im && creux ? cx - ((creux.x0 + creux.x1) / 2) * s : 0;
    const iy0 = im ? y - im.hauteur * s : 0;
    /** Le pixel de l'image sous le point de l'écran, ou -1. */
    const dansLImage = (x: number, yy: number) => {
      if (!im) return -1;
      const u = Math.floor((x + 0.5 - ix0) / s);
      const v = Math.floor((yy + 0.5 - iy0) / s);
      return u >= 0 && u < im.largeur && v >= 0 && v < im.hauteur ? v * im.largeur + u : -1;
    };
    for (let x = 0; x < W; x++) {
      // La pente : haute au-dessus du trou, qui descend vers les côtés (en demi-largeurs de route).
      const u = Math.abs(x - cx) / r.demi[k];
      const h = MONTAGNE_H * Math.max(0, 1 - (u / 22) ** 1.2) + 1.5 * Math.sin(u * 1.3) * (u > 2 ? 1 : 0);
      if (h <= 0.2) continue;
      const haut = Math.max(0, Math.ceil(y - h * e));
      for (let yy = haut; yy < Math.min(VUE_H, Math.ceil(y)); yy++) {
        const dx = Math.abs(x - cx);
        if (im && creux) {
          const q = dansLImage(x, yy);
          if (q >= 0 && creux.dedans[q]) {
            // Le trou de l'image : on voit dedans. Plus haut que la voûte, c'est le noir du rocher.
            if (yy < y - TUNNEL_H * e) this.peindre(yy * W + x, C.noir, p, d);
            continue;
          }
          if (q >= 0 && im.px[q] !== VIDE) {
            this.peindre(yy * W + x, im.px[q], p, d);
            continue;
          }
        }
        const dansLeTrou = !im && yy >= trou && dx < demi;
        // L'arche : les coins du haut arrondis.
        const coin = yy < trou + demi * 0.35 && dx > demi * (0.65 + (0.35 * (yy - trou)) / (demi * 0.35));
        if (dansLeTrou && !coin) continue;
        const arche = dx < demi * 1.3 && yy > trou - demi * 0.3;
        const ombre = x < cx;
        let c: number;
        if (arche) c = ((x >> 2) + (yy >> 1)) % 3 === 0 ? C.pierreSombre : ((x >> 3) + (yy >> 2)) % 2 ? C.pierre : C.pierreClaire;
        else if (bruit2(x >> 1, yy >> 1) < 0.05 && yy - haut > 4) c = C.pierreSombre;
        else c = ombre ? C.neigeOmbre : C.neige;
        const i = yy * W + x;
        ib[i] = c;
        palier[i] = p;
        genre[i] = GENRE.plat;
        prof[i] = d;
      }
    }
  }

  /** Un pixel de décor plat, à la profondeur d. */
  private peindre(i: number, c: number, p: number, d: number): void {
    this.ib[i] = c;
    this.palier[i] = p;
    this.genre[i] = GENRE.plat;
    this.prof[i] = d;
  }

  /** La poutre d'un portique de point de contrôle, en travers de la route, à la part f du tronçon k. */
  private poutre(k: number, f: number, p: number): void {
    const r = this.route;
    if (k + 1 >= r.combien) return;
    const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
    const dm = r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f;
    const y = r.y[k] + (r.y[k + 1] - r.y[k]) * f;
    const e = r.echelle[k] + (r.echelle[k + 1] - r.echelle[k]) * f;
    const d = r.d[k] + (r.d[k + 1] - r.d[k]) * f;
    const y0 = Math.max(0, Math.round(y - POUTRE[1] * e));
    const y1 = Math.min(VUE_H, Math.round(y - POUTRE[0] * e));
    // La poutre sortie de l'image (par le haut, juste avant de passer dessous) : rien à tracer, pas même une ligne.
    if (y1 <= 0 || y0 >= VUE_H) return;
    const x0 = Math.max(0, Math.round(cx - 1.25 * dm));
    const x1 = Math.min(W, Math.round(cx + 1.25 * dm));
    for (let yy = y0; yy < Math.min(VUE_H, Math.max(y1, y0 + 1)); yy++)
      for (let x = x0; x < x1; x++) {
        const case_ = Math.floor((x - cx) / Math.max(1, dm * 0.12)) + (yy - y0 > (y1 - y0) / 2 ? 1 : 0);
        const i = yy * W + x;
        this.ib[i] = yy === y0 ? C.neige : case_ % 2 ? C.or : C.rouge;
        this.palier[i] = p;
        this.genre[i] = GENRE.plat;
        this.prof[i] = d;
      }
  }

  /** Les lutins d'un tronçon : les objets du bord, les troncs, les congères, les véhicules, le passage à niveau. */
  private lutins(t: Trace, k: number, zA: number, p: number): void {
    const r = this.route;
    if (k + 1 >= r.combien) return;
    this.tronconK = k;
    this.tronconZ = zA;
    this.tronconPalier = p;
    for (let i = premierApres(t.dangers, zA - 4); i < t.dangers.length && t.dangers[i].z < zA + TRONCON; i++) {
      const g = t.dangers[i];
      if (g.z < zA) continue;
      if (g.type === 'tronc') this.poserSurLeTroncon(g.z, g.x, this.d.tronc);
      else if (g.type === 'congere') this.poserSurLeTroncon(g.z, g.x, this.d.congere);
    }
    const fin = premierApres(t.bord, zA + TRONCON);
    const autrefois = (this.etat?.etape ?? 0) >= PREMIERE_ETAPE_D_AUTREFOIS;
    // Du plus loin du milieu au plus près : à la même distance, rien ne se cache, mais l'ordre reste stable.
    for (let i = premierApres(t.bord, zA); i < fin; i++) {
      const o = t.bord[i];
      const d = o.type === 'panneau-virage' && o.x > 0 ? this.d.panneauGauche : (autrefois && this.d.bordAutrefois[o.type]) || this.d.bord[o.type];
      this.poserSurLeTroncon(o.z, o.x, d);
    }
    const e = this.etat;
    if (!e) return;
    // Les véhicules : de dos ceux qu'on suit, de face ceux qu'on croise, au modèle de l'année.
    const autres = this.d.autres[e.etape] ?? this.d.autres[0];
    for (let iv = 0; iv < e.vehicules.length; iv++) {
      const v = e.vehicules[iv];
      const vz = this.zVu(v);
      if (vz < zA || vz >= zA + TRONCON) continue;
      // De dos et de face n'ont pas toujours autant de modèles (une image en remplace cinq) : chacun compte les siens.
      const modeles = autres[sensDe(v) > 0 ? 'dos' : 'face'];
      this.poserSurLeTroncon(vz, v.x, v.sorte === 'chasse-neige' ? this.d.chasseNeige : modeles[v.couleur % modeles.length]);
    }
    // La voiture noire, et, au bout de la dernière étape, la grande maison.
    const n = e.noire;
    const nz = n ? this.zVu(n) : 0;
    if (n && nz >= zA && nz < zA + TRONCON) this.poserSurLeTroncon(nz, n.x, this.d.noire);
    if (etapeDeLaNoire(e.etape)) {
      const zm = maisonDe(t);
      if (zm >= zA && zm < zA + TRONCON) this.poserSurLeTroncon(zm, LA_GRANDE_MAISON.x, this.d.grandeMaison);
    }
    this.lePassage(t, e, zA);
  }

  /** Pose un dessin à la place (z, x) du tronçon en cours (`tronconK`, `tronconZ`, `tronconPalier`). */
  private poserSurLeTroncon(z: number, x: number, d: Dessin): void {
    const r = this.route;
    const k = this.tronconK;
    const f = (z - this.tronconZ) / TRONCON;
    const cx = r.x[k] + (r.x[k + 1] - r.x[k]) * f;
    const dm = r.demi[k] + (r.demi[k + 1] - r.demi[k]) * f;
    const y = r.y[k] + (r.y[k + 1] - r.y[k]) * f;
    const e = r.echelle[k] + (r.echelle[k + 1] - r.echelle[k]) * f;
    const place = this.place;
    place[0] = cx + x * dm;
    place[1] = y;
    place[2] = d.metres * e;
    place[3] = z - this.camera.z;
    this.dessin(d, this.tronconPalier);
  }

  /** Le passage à niveau dans ce tronçon : la barrière d'en face, le train sur les rails, la barrière de notre côté. */
  private lePassage(t: Trace, e: EtatDeLaRoute, zA: number): void {
    const p = passageANiveauDe(t);
    if (!p) return;
    const rails = railsDe(p);
    const zB = zA + TRONCON;
    const loin = rails + PASSAGE.barriere;
    const pres = rails - PASSAGE.barriere;
    // Le plus souvent, le passage n'est pas dans ce tronçon : rien d'autre à calculer.
    if (pres >= zB || loin + 0.5 < zA) return;
    const baissees = barrieresBaissees(e);
    if (loin >= zA && loin < zB) {
      const b = this.d.barrieres.gauche;
      this.poserSurLeTroncon(loin, baissees ? -MILIEU_DES_BARRIERES : -BORD_DES_BARRIERES, baissees ? b.baissee : b.levee);
    }
    const tete = teteDuTrain(e);
    if (tete !== null && rails >= zA && rails < zB) {
      const sens = sensDuTrain(e.graine);
      // La locomotive devant, les wagons derrière elle ; chacun à sa place le long des rails, en travers de la route.
      let avant = tete;
      for (let i = 0; i <= TRAIN.wagons; i++) {
        const piece = i === 0 ? this.d.locomotive[sens > 0 ? 'droite' : 'gauche'] : this.d.wagon;
        // Chaque pièce garde sa longueur dessinée ; celle du jeu (`TRAIN`) la suit.
        const longueur = (piece.metres * piece.largeur) / piece.hauteur;
        const x = (sens * (avant - longueur / 2)) / DEMI_ROUTE;
        if (Math.abs(x) < 40) this.poserSurLeTroncon(rails, x, piece);
        avant -= longueur;
      }
    }
    // La croix, plantée derrière le boîtier de chaque barrière, au bord de la route.
    const croix = this.d.croix;
    if (croix) {
      if (loin + 0.5 >= zA && loin + 0.5 < zB) this.poserSurLeTroncon(loin + 0.5, -BORD_DES_BARRIERES - 0.25, croix);
      if (pres + 0.5 >= zA && pres + 0.5 < zB) this.poserSurLeTroncon(pres + 0.5, BORD_DES_BARRIERES + 0.25, croix);
    }
    if (pres >= zA && pres < zB) {
      const b = this.d.barrieres.droite;
      this.poserSurLeTroncon(pres, baissees ? MILIEU_DES_BARRIERES : BORD_DES_BARRIERES, baissees ? b.baissee : b.levee);
    }
  }

  /**
   * Pose un dessin, réduit au plus proche pixel, à sa `place` : centré en x, posé sur la ligne y, haut de `hauteur`
   * pixels, à la profondeur `profondeur` (en mètres), avec sa forme pour la lumière ; `p` : son palier de brouillard.
   */
  private dessin(d: Dessin, p: number, feuxAllumes = false): void {
    const x = this.place[0];
    const y = this.place[1];
    const hauteur = this.place[2];
    const profondeur = this.place[3];
    if (hauteur < 1) return;
    const largeur = (hauteur * d.largeur) / d.hauteur;
    const x0 = Math.round(x - largeur / 2);
    const y0 = Math.round(y - hauteur);
    const lp = Math.max(1, Math.round(largeur));
    const hp = Math.max(1, Math.round(hauteur));
    if (x0 >= W || x0 + lp <= 0 || y0 >= VUE_H || y0 + hp <= 0) return;
    const range = this.ranges.get(d) ?? this.rangee(d, (m) => this.rangerLeDessin(m, d));
    if (range !== 0 && this.noyau && this.branche) {
      this.noyau.appeler.dessin(range, x0, y0, lp, hp, VUE_H, p, feuxAllumes ? this.branche.feux.byteOffset : 0, profondeur);
      return;
    }
    const { ib, palier, genre, prof, cote, pente, estFeu } = this;
    const rond = d.forme === 'rond';
    // Une image a son relief : il se pose sur sa forme, et ce qui est plat regarde alors de côté par endroits.
    const N = d.normales;
    const pentes = N ? pentesDe(N) : null;
    const g = rond || N ? GENRE.rond : GENRE.plat;
    const { px, largeur: dl, hauteur: dh } = d;
    const ombrage = this.ombrage;
    // La colonne de l'image lue par chaque colonne de l'écran : une seule fois par dessin, pas une division par pixel.
    const colonne = this.colonneLue;
    const i0 = Math.max(0, -x0);
    const i1 = Math.min(lp, W - x0);
    for (let i = i0; i < i1; i++) colonne[i - i0] = Math.min(dl - 1, Math.floor((i * dl) / lp));
    const bords = bordsDe(d);
    let syVu = -1;
    let a = 0;
    let b = lp - 1;
    for (let j = Math.max(0, -y0); j < hp && y0 + j < VUE_H; j++) {
      const sy = Math.min(dh - 1, Math.floor((j * dh) / hp));
      const premier = bords[2 * sy];
      if (premier === dl) continue; // une ligne sans rien
      const ligne = sy * dl;
      // Où la silhouette commence et finit sur cette ligne, à la taille de l'écran : seul ce qui est entre les deux est parcouru.
      // Ce qui est rond l'est aussi d'un bord à l'autre de cette silhouette (un sapin est un cône, pas un cylindre).
      if (sy !== syVu) {
        syVu = sy;
        a = Math.floor((premier * lp) / dl);
        b = Math.min(lp - 1, Math.ceil(((bords[2 * sy + 1] + 1) * lp) / dl));
        while (a < b && px[ligne + Math.min(dl - 1, Math.floor((a * dl) / lp))] === VIDE) a++;
        while (b > a && px[ligne + Math.min(dl - 1, Math.floor((b * dl) / lp))] === VIDE) b--;
      }
      const de = a > i0 ? a : i0;
      const fin = b + 1 < i1 ? b + 1 : i1;
      let q = (y0 + j) * W + x0 + de;
      for (let i = de; i < fin; i++, q++) {
        const s = ligne + colonne[i - i0];
        const raw = px[s];
        if (raw === VIDE) continue;
        ib[q] = feuxAllumes && estFeu[raw] ? C.feu : raw;
        palier[q] = p;
        genre[q] = g;
        prof[q] = profondeur;
        ombrage[q] = 0;
        const bx = rond ? ((i - a + 0.5) / (b - a + 1)) * 2 - 1 : 0;
        if (N && pentes) {
          // La normale de l'image (x à droite, y en bas, z vers nous), tournée comme la forme à cet endroit (autour de l'axe vertical).
          const cz = rond ? Math.sqrt(1 - bx * bx) : 1;
          const c = N.nx[s] * cz + N.nz[s] * bx;
          // Un arrondi (`Math.round`) sans appel : décalé de 128, le nombre est positif, il suffit de le couper.
          cote[q] = ((((c > 1 ? 1 : c < -1 ? -1 : c) * 127 + 128.5) | 0) - 128) | 0;
          pente[q] = pentes[s];
        } else {
          cote[q] = Math.round(bx * 127);
          pente[q] = 0;
        }
      }
    }
  }

  /** La voiture de Peter, posée sur l'essieu arrière, avec retard latéral de caméra et tremblement sur vibreurs/glisse. */
  private laVoiture(e: EtatDeLaRoute, decVisuel: number): void {
    const jeuPoses = this.d.voitures[e.etape] ?? this.d.voitures[0];
    const choix = poseDuVolant(jeuPoses, e.penche, e.glisse);
    const pose = this.tournee(choix.pose, choix.cran);
    const droite = jeuPoses.virage ? jeuPoses.virage.droite[0] : jeuPoses['tout-droit'];
    const bas = Math.round(ligneAPlat(RECUL));
    const envol = e.hauteur > 0 ? Math.round((e.hauteur * FOCALE) / RECUL) : 0;
    const rebond = e.hauteur > 0 ? 0 : Math.round(e.tassement * 2.5);
    const enSecousse = e.hauteur <= 0 && e.vitesse > 2 && (e.hors || e.vibre || e.glisse > 0.35);
    const ampVibre = e.hors || e.glisse > 0.65 ? 2 : 1;
    const vibre = enSecousse && (e.pas >> 1) % 2 === 0 ? ampVibre : 0;
    const chocSecoue = e.mode === 'choc' && e.attente > 80 ? (e.pas % 2) * 2 - 1 : 0;
    const hauteur = Math.round((pose.metres * FOCALE) / RECUL);
    const largeurPose = (hauteur * pose.largeur) / pose.hauteur;
    const hauteurDroite = Math.round((droite.metres * FOCALE) / RECUL);
    const largeurDroite = (hauteurDroite * droite.largeur) / droite.hauteur;
    const signePose = e.penche === 0 ? 0 : Math.sign(e.penche);
    const ancreArriere = e.mode === 'choc' || choix.cran !== 0 ? 0 : signePose * Math.max(0, largeurPose - largeurDroite) * 0.5;
    const deportCamera = e.mode === 'choc' ? 0 : decVisuel * DEMI_ROUTE * (FOCALE / RECUL);
    const x = Math.round(W / 2 + deportCamera + ancreArriere) + chocSecoue;
    const y = bas - envol + rebond + (e.mode === 'choc' ? 0 : vibre);
    const x0 = Math.round(x - largeurPose / 2);
    const y0 = Math.round(y - hauteur);
    const lp = Math.max(1, Math.round(largeurPose));
    const hp = Math.max(1, Math.round(hauteur));
    const ancreFeux = pose.feux ?? [
      [0.18, 0.52],
      [0.82, 0.52],
    ];
    this.feuxEcranX[0] = x0 + ancreFeux[0][0] * lp;
    this.feuxEcranY[0] = y0 + ancreFeux[0][1] * hp;
    this.feuxEcranX[1] = x0 + ancreFeux[1][0] * lp;
    this.feuxEcranY[1] = y0 + ancreFeux[1][1] * hp;
    // L'ombre reste au sol, sous les roues : en saut, la voiture s'en détache.
    if (this.reglages.ombre) this.ombreSous(pose, x, bas, hauteur);
    const freine = (e.mode === 'course' || e.mode === 'arrivee') && e.freine > 0.05;
    const place = this.place;
    place[0] = x;
    place[1] = y;
    place[2] = hauteur;
    place[3] = RECUL;
    this.dessin(pose, 0, freine);
  }

  /** La pose droite tournée de `cran` crans (faite une fois). */
  private tournee(pose: Dessin, cran: number): Dessin {
    if (cran === 0) return pose;
    let parCran = this.virees.get(pose);
    if (!parCran) this.virees.set(pose, (parCran = new Map()));
    let d = parCran.get(cran);
    if (!d) parCran.set(cran, (d = virerLaPose(pose, cran * VIRAGE.decalage)));
    return d;
  }

  /**
   * L'ombre sous la voiture, qui suit le bas de sa silhouette colonne par colonne : sous chaque roue, même celle de devant
   * qui monte quand la voiture tourne, et sous la caisse entre les roues. Elle déborde un peu sur les côtés.
   */
  private ombreSous(d: Dessin, x: number, y: number, hauteur: number): void {
    const o = OMBRE_DE_LA_VOITURE;
    const lp = Math.max(1, Math.round((hauteur * d.largeur) / d.hauteur));
    const hp = Math.max(1, Math.round(hauteur));
    const x0 = Math.round(x - (hauteur * d.largeur) / d.hauteur / 2);
    const y0 = Math.round(y - hauteur);
    // Le bas de la silhouette, colonne par colonne (-1 : colonne vide). Les tableaux servent d'une image à l'autre.
    if (this.pied.length < lp) {
      this.pied = new Int16Array(lp);
      this.solSousLaVoiture = new Float32Array(lp);
      this.coque = new Int16Array(lp);
    }
    const pied = this.pied;
    pied.fill(-1, 0, lp);
    for (let i = 0; i < lp; i++) {
      const sx = Math.min(d.largeur - 1, Math.floor((i * d.largeur) / lp));
      for (let j = hp - 1; j >= 0; j--) {
        const sy = Math.min(d.hauteur - 1, Math.floor((j * d.hauteur) / hp));
        if (d.px[sy * d.largeur + sx] !== VIDE) {
          pied[i] = y0 + j;
          break;
        }
      }
    }
    let premier = 0;
    while (premier < lp && pied[premier] < 0) premier++;
    if (premier >= lp) return;
    let dernier = lp - 1;
    while (pied[dernier] < 0) dernier--;
    // Pour les colonnes vides au milieu, le bas d'une voisine.
    for (let i = premier; i <= dernier; i++) if (pied[i] < 0) pied[i] = pied[i - 1];
    // Le sol sous la voiture : l'enveloppe des points les plus bas (les roues), d'une roue à l'autre. L'ombre remplit le creux
    // entre elles : sous le flanc, la route ne se voit plus entre les roues, la voiture ne décolle pas.
    const sol = this.solSousLaVoiture;
    sol.fill(0, 0, lp);
    const coque = this.coque;
    let nc = 0;
    for (let i = premier; i <= dernier; i++) {
      while (nc >= 2) {
        const a = coque[nc - 2];
        const b = coque[nc - 1];
        // b est sous la droite de a à i (en y vers le bas : plus grand) ? Sinon, il sort de l'enveloppe.
        if ((pied[b] - pied[a]) * (i - a) < (pied[i] - pied[a]) * (b - a)) nc--;
        else break;
      }
      coque[nc++] = i;
    }
    for (let n = 0; n < nc - 1; n++) {
      const a = coque[n];
      const b = coque[n + 1];
      for (let i = a; i <= b; i++) sol[i] = pied[a] + ((pied[b] - pied[a]) * (i - a)) / Math.max(1, b - a);
    }
    if (nc === 1) sol[coque[0]] = pied[coque[0]];
    // Une ombre large et douce d'abord, une ellipse couchée sur ce sol, de la largeur de la voiture : la voiture pèse sur la route.
    const cx = x0 + (premier + dernier + 1) / 2;
    const rx = (dernier - premier + 1) / 2 + o.debord;
    for (let i = premier - o.debord; i <= dernier + o.debord; i++) {
      const sx = x0 + i;
      if (sx < 0 || sx >= W) continue;
      const k = Math.max(premier, Math.min(dernier, i));
      const dx = (sx + 0.5 - cx) / rx;
      // Des lignes comptées en entiers (`| 0`) : un compteur à virgule serait emballé à chaque tour.
      for (let sy = (Math.round(sol[k]) - o.large) | 0; sy <= sol[k] + o.large / 2; sy++) {
        if (sy < 0 || sy >= VUE_H) continue;
        const dy = (sy - sol[k]) / (sy < sol[k] ? o.large : o.large / 2);
        const t = (1 - dx * dx - dy * dy) * o.douce;
        if (t <= 0) continue;
        const q = sy * W + sx;
        this.ombrage[q] = Math.max(this.ombrage[q], Math.round(255 * Math.min(1, t)));
        this.unie[sy] = 0;
      }
    }
    for (let i = premier - o.debord; i <= dernier + o.debord; i++) {
      const sx = x0 + i;
      if (sx < 0 || sx >= W) continue;
      // Hors de la silhouette, l'ombre reprend le sol du bord le plus proche et s'efface.
      const k = Math.max(premier, Math.min(dernier, i));
      const bord = i < premier ? (premier - i) / (o.debord + 1) : i > dernier ? (i - dernier) / (o.debord + 1) : 0;
      const haut = (i === k ? pied[k] + 1 : Math.round(sol[k]) - 1) | 0;
      const fond = sol[k] + o.dessous;
      for (let sy = haut; sy <= fond; sy++) {
        if (sy < 0 || sy >= VUE_H) continue;
        // Pleine jusqu'au sol, puis qui s'efface en dessous.
        const sous = sy - sol[k];
        const t = (sous <= 0 ? 1 : 1 - sous / (o.dessous + 1)) * (1 - bord);
        if (t <= 0) continue;
        const q = sy * W + sx;
        this.ombrage[q] = Math.max(this.ombrage[q], Math.round(255 * t));
        this.unie[sy] = 0;
      }
    }
  }

  /** Où l'on voit un véhicule : sa place au dernier pas, plus le chemin fait depuis (l'écran va plus vite que la logique). */
  private zVu(v: { z: number; v: number }): number {
    return v.z + v.v * this.dtFrac;
  }

  /** Le milieu de la route (X) et le sol (Y), en mètres vus de la caméra, à la distance z du départ de l'étape. */
  private ouEstLaRoute(z: number): [number, number] {
    const r = this.route;
    const jj = z / TRONCON;
    const k = Math.floor(jj) - r.troncon[0];
    const a = Math.max(0, Math.min(r.combien - 1, k));
    const b = Math.max(0, Math.min(r.combien - 1, k + 1));
    const f = k < 0 ? 0 : jj - Math.floor(jj);
    const xm = r.xMonde[a] + (r.xMonde[b] - r.xMonde[a]) * f;
    const ym = r.yMonde[a] + (r.yMonde[b] - r.yMonde[a]) * f;
    return [xm - this.camera.x, ym - (this.camera.y - CAMERA_H)];
  }

  /** Les lampes allumées près de la caméra : celles du tunnel, et la nuit les lampadaires ; rangées par profondeur. */
  private poserLesLampes(t: Trace, n: number): void {
    const L = this.lampes;
    L.length = 0;
    if (!this.reglages.lampes) return;
    const camZ = this.camera.z;
    const fin = camZ + PORTEE_DES_LUMIERES + RAYON_MAX;
    const tunnel = tunnelDe(t);
    if (tunnel) {
      // Une lampe tous les cinq tronçons, comme sous la voûte dessinée (aux deux tiers du tronçon).
      let j = Math.ceil(Math.max(tunnel.debut, camZ - RAYON_MAX - TRONCON) / TRONCON / 5) * 5;
      for (; j * TRONCON < Math.min(tunnel.fin, fin); j += 5) {
        const z = j * TRONCON + 0.7 * TRONCON;
        const [X, Y] = this.ouEstLaRoute(z);
        L.push({ X, Y: Y + LAMPE_DU_TUNNEL.hauteur, Z: z - camZ, sorte: 0 });
      }
    }
    if (n > 0.4)
      for (let i = premierApres(t.bord, camZ - RAYON_MAX); i < t.bord.length && t.bord[i].z < fin; i++) {
        const o = t.bord[i];
        if (o.type !== 'lampadaire') continue;
        const [X, Y] = this.ouEstLaRoute(o.z);
        L.push({ X: X + o.x * DEMI_ROUTE + 0.5, Y: Y + LAMPADAIRE.hauteur, Z: o.z - camZ, sorte: 1 });
      }
    // Le gyrophare du chasse-neige éclaire la neige autour de lui, la nuit et par mauvais temps.
    const e = this.etat;
    if (e && gyrophareAllume(e.pas) && (n > 0.25 || this.effets.voile >= 0.8))
      for (const v of e.vehicules) {
        const vz = this.zVu(v);
        if (v.sorte !== 'chasse-neige' || vz < camZ - RAYON_MAX || vz > fin) continue;
        const [X, Y] = this.ouEstLaRoute(vz);
        L.push({ X: X + v.x * DEMI_ROUTE, Y: Y + GYROPHARE.hauteur, Z: vz - camZ, sorte: 2 });
      }
    L.sort((a, b) => a.Z - b.Z);
    // Pour chaque mètre de profondeur m (décalé de RAYON_MAX), la première lampe dont le rayon peut l'atteindre.
    const T = this.premiereLampe;
    let i = 0;
    for (let m = 0; m < T.length; m++) {
      const z = m - RAYON_MAX;
      while (i < L.length && L[i].Z < z - RAYON_MAX) i++;
      T[m] = i;
    }
  }

  /**
   * La passe finale : chaque pixel prend sa couleur. Le ciel, ligne par ligne ; ce qui brille seul, sa couleur ;
   * le reste, sa couleur sous l'ambiance (la table de l'heure), plus le soleil, les phares et les lampes là où ils portent,
   * la lumière pliée (jamais plus que la couleur du dessin), puis le brouillard par paliers.
   */
  private couleurs(sortie: Int32Array, e: EtatDeLaRoute, t: Trace, heure: number, voitureAuTunnel: boolean, decVisuel: number): void {
    const reg = this.reglages;
    const n = nuit(heure);
    const astre = soleil(heure);
    const tunnel = tunnelDe(t);
    const allumerPhares = reg.phares && (n > 0.25 || voitureAuTunnel);
    const pc = couleurDesPhares(e.annee);
    this.poserLesLampes(t, n);
    void decVisuel;
    // Ce que l'image donne à chacune de ses lignes : la passe se fait ligne par ligne, par une fonction appelée une fois par
    // ligne. Appelée une seule fois par image avec ses deux boucles, elle n'était jamais tout à fait compilée par le navigateur
    // (il la reprenait en cours de boucle, puis la quittait, deux fois par image).
    const L = this.pourLesLignes;
    L.sortie = sortie;
    L.n = n;
    L.amb = ambiance(heure);
    L.vx = astre.vers[0];
    L.vy = astre.vers[1];
    L.vz = astre.vers[2];
    L.sc = astre.couleur;
    L.sf = astre.force * SOLEIL.force;
    L.tDebut = tunnel ? tunnel.debut : Number.POSITIVE_INFINITY;
    L.tFin = tunnel ? tunnel.fin : Number.NEGATIVE_INFINITY;
    L.camZ = this.camera.z;
    L.allumerPhares = allumerPhares;
    L.pc = pc;
    L.force = reg.brouillard ? this.effets.voile : 0;
    L.forceNuit = voitureAuTunnel ? 1 : n <= 0.25 ? 0 : Math.min(1, (n - 0.25) / 0.75);
    L.intensiteDeLaNuit = Math.min(1, (n - 0.25) / 0.75);
    // Dans le brouillard et la grosse neige, les faisceaux se voient dans l'air : leur force, ou 0.
    const voile = this.effets.voile;
    // Avec la puce graphique, c'est elle qui leur donne un volume : rien ici.
    const dansLAir = !this.puce && allumerPhares && reg.meteo && reg.brouillard && voile > VOILE_DES_FAISCEAUX ? (voile - VOILE_DES_FAISCEAUX) / (1 - VOILE_DES_FAISCEAUX) : 0;
    if (!this.parLeNoyau(sortie, dansLAir)) {
      for (let y = 0; y < VUE_H; y++) this.couleursDeLaLigne(y);
      if (dansLAir > 0) this.faisceauxDansLAir(sortie, pc, dansLAir);
    }
    L.sortie = null;
  }

  /** La passe finale par le noyau, faisceaux compris : la même image, au bit près. Rend faux s'il n'y en a pas : elle se fait alors en TypeScript. */
  private parLeNoyau(sortie: Int32Array, dansLAir: number): boolean {
    const { noyau, branche, lampes, brume } = this;
    if (!noyau || !branche || lampes.length > LAMPES_DU_NOYAU) return false;
    const L = this.pourLesLignes;
    for (let k = 0; k < lampes.length; k++) {
      const l = lampes[k];
      branche.lampes[4 * k] = l.X;
      branche.lampes[4 * k + 1] = l.Y;
      branche.lampes[4 * k + 2] = l.Z;
      branche.lampes[4 * k + 3] = l.sorte;
    }
    // L'ordre est celui de `Reglages` (src/noyaux/route.c).
    const r = branche.reglages;
    let k = 0;
    r[k++] = W;
    r[k++] = VUE_H;
    r[k++] = FOCALE;
    r[k++] = HORIZON;
    r[k++] = CAMERA_H;
    r[k++] = PORTEE_DES_LUMIERES;
    r[k++] = RAYON_MAX;
    r[k++] = PALIERS;
    r[k++] = PALIERS_DE_LUMIERE;
    r[k++] = LUMIERE_MAX;
    r[k++] = C.glace;
    r[k++] = C.verglas;
    r[k++] = this.reglages.soleil ? 1 : 0;
    r[k++] = L.allumerPhares ? 1 : 0;
    r[k++] = lampes.length;
    r[k++] = L.n;
    r[k++] = L.camZ;
    r[k++] = L.tDebut;
    r[k++] = L.tFin;
    r[k++] = L.forceNuit;
    r[k++] = L.intensiteDeLaNuit;
    r[k++] = L.force;
    r[k++] = L.vx;
    r[k++] = L.vy;
    r[k++] = L.vz;
    for (let c = 0; c < 3; c++) r[k++] = L.sc[c];
    r[k++] = L.sf;
    r[k++] = SOLEIL.seuil;
    r[k++] = SOLEIL.ombre;
    for (let c = 0; c < 3; c++) r[k++] = L.pc[c];
    r[k++] = FALLOFF_NUIT.debut;
    r[k++] = FALLOFF_NUIT.portee;
    r[k++] = FALLOFF_NUIT.fin;
    r[k++] = FALLOFF_NUIT.chaleur;
    r[k++] = FALLOFF_NUIT.ombreLoin;
    for (let c = 0; c < 3; c++) r[k++] = L.amb[c];
    for (let c = 0; c < 3; c++) r[k++] = AMBIANCE_DU_TUNNEL[c];
    for (let c = 0; c < 3; c++) r[k++] = brume[c];
    r[k++] = OMBRE_DE_LA_VOITURE.force;
    noyau.appeler.couleurs(0, VUE_H);
    if (dansLAir > 0) {
      const { faisceaux: table, prises } = branche;
      if (table[table.length - 1] === 0) table.set(tableDesFaisceaux());
      const pc = L.pc;
      const cible = (q: number) => 255 * Math.min(1, pc[q]);
      noyau.appeler.faisceaux(table.byteOffset, prises.byteOffset, prises.length, FAISCEAUX_X0, FAISCEAUX_X1, FAISCEAUX_Y0, FAISCEAUX_Y1, dansLAir, cible(0), cible(1), cible(2));
    }
    sortie.set(branche.sortie);
    return true;
  }

  /** Ce que la passe finale d'une image donne à chacune de ses lignes (`couleursDeLaLigne`). */
  private readonly pourLesLignes = {
    sortie: null as Int32Array | null,
    n: 0,
    amb: [0, 0, 0] as readonly number[],
    vx: 0,
    vy: 0,
    vz: 0,
    sc: [0, 0, 0] as readonly number[],
    sf: 0,
    tDebut: 0,
    tFin: 0,
    camZ: 0,
    allumerPhares: false,
    pc: [0, 0, 0] as readonly number[],
    force: 0,
    forceNuit: 0,
    intensiteDeLaNuit: 0,
  };

  /**
   * La palette de la ligne, comme le Copper de l'Amiga en changeait une à chaque ligne : sans lampe à portée, la couleur d'un
   * pixel du sol ne dépend que de sa teinte, de sa profondeur et de son palier, pas de sa place. Elle se calcule une fois, puis
   * se relit : cinquante mille pixels du sol par image, un millier de calculs. `sceau` : le numéro de la ligne où la teinte a
   * été calculée ; `d`, `p`, `couleur` : pour quelle profondeur, quel palier, et le résultat.
   */
  private readonly memo = { ligne: 0, sceau: new Int32Array(256), d: new Float32Array(256), p: new Uint8Array(256), couleur: new Int32Array(256) };

  /** Les pixels de la ligne en cours qui restent à calculer (leur colonne) ; la dernière place sert à une teinte du sol toute neuve. */
  private readonly aCalculer = new Int16Array(W + 1);

  /**
   * La passe finale sur la ligne `y` (voir `couleurs`), en deux temps. D'abord une boucle courte, qui relit : le ciel, et le sol
   * dont la teinte est déjà dans la palette de la ligne. Puis le calcul entier (`calculerLesPixels`), sur les seuls pixels qui restent.
   */
  private couleursDeLaLigne(y: number): void {
    const { ib, palier, genre, prof, ombrage, aCalculer } = this;
    const { sceau, d, p, couleur } = this.memo;
    const sortie = this.pourLesLignes.sortie as Int32Array;
    const ligne = ++this.memo.ligne;
    const ciel = this.ciel[y];
    let n = 0;
    if (this.unie[y] === 1) {
      // Une ligne unie : la teinte suffit. Une couleur jamais nulle (elle est opaque) ; zéro : pas encore calculée.
      couleur.fill(0);
      for (let x = 0, j = y * W; x < W; x++, j++) {
        const g = genre[j];
        if (g === GENRE.sol) {
          const c = couleur[ib[j]];
          if (c !== 0) sortie[j] = c;
          else {
            aCalculer[W] = x;
            this.calculerLesPixels(y, W, W + 1);
          }
        } else if (g === GENRE.ciel) sortie[j] = ciel;
        else aCalculer[n++] = x;
      }
      if (n > 0) this.calculerLesPixels(y, 0, n);
      return;
    }
    for (let x = 0, j = y * W; x < W; x++, j++) {
      const g = genre[j];
      if (g === GENRE.ciel) {
        sortie[j] = ciel;
        continue;
      }
      if (g === GENRE.sol && ombrage[j] === 0) {
        const q = ib[j];
        if (sceau[q] !== ligne || d[q] !== prof[j] || p[q] !== palier[j]) {
          // Une teinte du sol toute neuve : calculée tout de suite, les pixels suivants la reliront.
          aCalculer[W] = x;
          this.calculerLesPixels(y, W, W + 1);
          continue;
        }
        sortie[j] = couleur[q];
        continue;
      }
      aCalculer[n++] = x;
    }
    if (n > 0) this.calculerLesPixels(y, 0, n);
  }

  /** La couleur des pixels de la ligne `y` rangés dans `aCalculer`, de `de` à `a` (exclu) : le calcul entier. */
  private calculerLesPixels(y: number, de: number, a: number): void {
    const { ib, palier, genre, prof, cote, pente, ombrage, remap, estBrille, teintes, teintesDuTunnel, palette, lampes, premiereLampe, aCalculer } = this;
    const reg = this.reglages;
    const { n, amb, vx, vy, vz, sc, sf, tDebut, tFin, camZ, allumerPhares, pc, force, forceNuit, intensiteDeLaNuit } = this.pourLesLignes;
    const sortie = this.pourLesLignes.sortie as Int32Array;
    const lt = LAMPE_DU_TUNNEL;
    const ll = LAMPADAIRE;
    const gy = GYROPHARE;
    const nbLampes = lampes.length;
    const brume = this.brume;
    const o = y * W;
    const cy = (y + 0.5 - HORIZON) / FOCALE;
    for (let m = de; m < a; m++) {
      const x = aCalculer[m];
      const j = o + x;
      const g = genre[j];
      const q = ib[j];
      const om = ombrage[j];
      // Une teinte du sol à découvert se garde pour le reste de la ligne, si aucune lampe ne la touche.
      let aGarder = g === GENRE.sol && om === 0;
      // Un éclat de verglas ne brille que s'il renvoie une lumière : le jour, ou dans les phares ; sinon, c'est la plaque.
      const eclat = q === C.glace;
      const i = eclat ? C.verglas : remap[q];
      const p = palier[j];
      if (estBrille[i]) {
        sortie[j] = teintes[p][i];
        continue;
      }
      let couleur = 0;
      let reflet = eclat && reg.soleil ? 1 - n : 0;
      const d = prof[j];
      const zAbs = camZ + d;
      const dansLeTunnel = (g >= GENRE.paroiGauche && g <= GENRE.voute) || (zAbs >= tDebut && zAbs < tFin);
      // La normale du pixel (voir `normale` dans src/route/lumiere.ts).
      let nx = 0;
      let ny = 0;
      let nz = -1;
      if (g === GENRE.sol) {
        ny = 1;
        nz = 0;
      } else if (g === GENRE.rond) {
        nx = cote[j] / 127;
        ny = pente[j] / 127;
        nz = -Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      } else if (g === GENRE.paroiGauche) {
        nx = 1;
        nz = 0;
      } else if (g === GENRE.paroiDroite) {
        nx = -1;
        nz = 0;
      } else if (g === GENRE.voute) {
        ny = -1;
        nz = 0;
      }
      let lr = 0;
      let lg = 0;
      let lb = 0;
      let ombre = 1;
      // Le soleil, ou la lune, sur ce qui est debout : le côté tourné vers lui s'éclaire de sa couleur, l'autre passe à l'ombre.
      if (reg.soleil && !dansLeTunnel && (g === GENRE.rond || g === GENRE.plat)) {
        const terme = sf * (nx * vx + ny * vy + nz * vz - SOLEIL.seuil);
        if (terme > 0) {
          lr += sc[0] * terme;
          lg += sc[1] * terme;
          lb += sc[2] * terme;
        } else ombre = Math.max(SOLEIL.ombre, 1 + terme);
      }
      // Éclairage par segments (Distance Falloff / Night Fog) façon Lotus Turbo Challenge :
      // les segments proches gardent leur clarté devant le véhicule, puis s'assombrissent vers la nuit à l'horizon.
      if (allumerPhares) {
        if (g === GENRE.sol && d < FALLOFF_NUIT.fin) {
          // `eclairageDistanceNuit` (src/route/lumiere.ts), écrite ici comme les autres calculs de ce pixel : appelée pour
          // chaque pixel, une fonction que le moteur ne recopie pas dans `couleurs` emballerait ses nombres, donc les jetterait.
          let devant = 1;
          if (d > FALLOFF_NUIT.debut) {
            const u = (d - FALLOFF_NUIT.debut) / (FALLOFF_NUIT.fin - FALLOFF_NUIT.debut);
            const q = (d - FALLOFF_NUIT.debut) / FALLOFF_NUIT.portee;
            devant = (1 - u * u * (3 - 2 * u)) / (1 + q * q);
          }
          const proche = devant * FALLOFF_NUIT.chaleur * forceNuit;
          if (proche > 0) {
            lr += pc[0] * proche;
            lg += pc[1] * proche;
            lb += pc[2] * proche;
            if (eclat) reflet = Math.max(reflet, proche);
          }
        }
        // `assombrissementDistanceNuit` (src/route/lumiere.ts), écrite ici.
        if (!dansLeTunnel && d > 16 && n > 0.25) {
          const u = Math.min(1, (d - 16) / 95);
          ombre *= 1 - FALLOFF_NUIT.ombreLoin * intensiteDeLaNuit * u * u * (3 - 2 * u);
        }
      }
      if (d < PORTEE_DES_LUMIERES) {
        const X = ((x + 0.5 - W / 2) * d) / FOCALE;
        const Y = CAMERA_H - cy * d;
        if (nbLampes > 0) {
          let vt = 0;
          let vl = 0;
          let vg = 0;
          const fin = d + RAYON_MAX;
          for (let k = premiereLampe[Math.floor(d) + RAYON_MAX]; k < nbLampes && lampes[k].Z < fin; k++) {
            aGarder = false;
            const l = lampes[k];
            const dx = l.X - X;
            const dy = l.Y - Y;
            const dz = l.Z - d;
            const d2 = dx * dx + dy * dy + dz * dz;
            const rayon = l.sorte === 0 ? lt.rayon : l.sorte === 1 ? ll.rayon : gy.rayon;
            if (d2 >= rayon * rayon) continue;
            const a = 1 - d2 / (rayon * rayon);
            const cos = (dx * nx + dy * ny + dz * nz) / (Math.sqrt(d2) || 1);
            if (cos <= 0) continue;
            if (l.sorte === 0) vt += lt.force * a * a * cos;
            else if (l.sorte === 1) vl += ll.force * a * a * cos;
            else vg += gy.force * a * a * cos;
          }
          // Le gyrophare, les lampes du tunnel, les lampadaires, dans cet ordre, chacun ramené à ses paliers : le calcul
          // d'`enPaliers` (src/gfx/lumiere.ts), écrit ici. Appelée pour chaque pixel, la fonction emballerait ses nombres.
          const recu = this.recuDesLampes;
          recu[0] = vg;
          recu[1] = vt;
          recu[2] = vl;
          for (let s = 0; s < 3; s++) {
            if (recu[s] <= 0) continue;
            const v = Math.min(1, Math.max(0, recu[s] / LUMIERE_MAX)) * PALIERS_DE_LUMIERE;
            const bas = Math.floor(v);
            const reste = v - bas;
            const haut = reste > 0.62 ? 1 : reste < 0.38 ? 0 : reste > SEUILS_DE_BAYER[((y & 3) << 2) | (x & 3)] ? 1 : 0;
            const q = (Math.min(PALIERS_DE_LUMIERE, bas + haut) / PALIERS_DE_LUMIERE) * LUMIERE_MAX;
            const c = COULEURS_DES_LAMPES[s];
            lr += c[0] * q;
            lg += c[1] * q;
            lb += c[2] * q;
          }
        }
      }
      // L'ombre sous la voiture assombrit tout ce qui tombe dessous, la lumière des phares comprise.
      if (om > 0) {
        const f = 1 - (OMBRE_DE_LA_VOITURE.force * om) / 255;
        ombre *= f;
        lr *= f;
        lg *= f;
        lb *= f;
        reflet = 0;
      }
      if (reflet > 0.35) couleur = teintes[p][C.glace];
      else if (lr === 0 && lg === 0 && lb === 0 && ombre === 1) couleur = (dansLeTunnel ? teintesDuTunnel : teintes)[p][i];
      else {
        // La lumière reçue, pliée (`plier`, src/route/ciel.ts), voilée de brume, puis la couleur arrondie et emballée
        // (`emballer3`) : écrits ici, une composante après l'autre, pour ne rien emballer ni jeter à chaque pixel.
        const base = dansLeTunnel ? AMBIANCE_DU_TUNNEL : amb;
        const c = palette[i];
        lr += base[0] * ombre;
        lg += base[1] * ombre;
        lb += base[2] * ombre;
        let r: number;
        let v: number;
        let b: number;
        if (lr <= 0.8) r = c[0] * (lr > 0 ? lr : 0);
        else {
          const u = lr < 1.4 ? 1 - (lr - 0.8) / 0.6 : 0;
          r = c[0] * (0.8 + 0.2 * (1 - u * u));
        }
        if (lg <= 0.8) v = c[1] * (lg > 0 ? lg : 0);
        else {
          const u = lg < 1.4 ? 1 - (lg - 0.8) / 0.6 : 0;
          v = c[1] * (0.8 + 0.2 * (1 - u * u));
        }
        if (lb <= 0.8) b = c[2] * (lb > 0 ? lb : 0);
        else {
          const u = lb < 1.4 ? 1 - (lb - 0.8) / 0.6 : 0;
          b = c[2] * (0.8 + 0.2 * (1 - u * u));
        }
        if (p > 0 && force > 0) {
          const kb = (force * p) / (PALIERS - 1);
          r += (brume[0] - r) * kb;
          v += (brume[1] - v) * kb;
          b += (brume[2] - b) * kb;
        }
        couleur =
          (255 << 24) |
          ((b < 0 ? 0 : b > 255 ? 255 : (b + 0.5) | 0) << 16) |
          ((v < 0 ? 0 : v > 255 ? 255 : (v + 0.5) | 0) << 8) |
          (r < 0 ? 0 : r > 255 ? 255 : (r + 0.5) | 0);
      }
      sortie[j] = couleur;
      if (aGarder) {
        const memo = this.memo;
        memo.sceau[q] = memo.ligne;
        memo.d[q] = d;
        memo.p[q] = p;
        memo.couleur[q] = couleur;
      }
    }
  }

  /**
   * Les faisceaux dans l'air : le long du regard de chaque pixel, jusqu'à ce qu'il touche quelque chose,
   * on additionne la lumière des phares qu'il traverse ; l'air la renvoie, le pixel s'éclaire de la couleur des phares.
   */
  private faisceauxDansLAir(sortie: Int32Array, pc: Rgb, densite: number): void {
    const { prof } = this;
    const table = tableDesFaisceaux();
    const cible0 = 255 * Math.min(1, pc[0]);
    const cible1 = 255 * Math.min(1, pc[1]);
    const cible2 = 255 * Math.min(1, pc[2]);
    const n = PRISES_DES_FAISCEAUX.length;
    let q = 0;
    for (let y = FAISCEAUX_Y0; y < FAISCEAUX_Y1; y++) {
      for (let x = FAISCEAUX_X0; x < FAISCEAUX_X1; x++, q++) {
        const j = y * W + x;
        const d = prof[j];
        // Combien de prises tombent avant ce que le regard touche : la somme de leur lumière est dans la table.
        let k = 0;
        while (k < n && PRISES_DES_FAISCEAUX[k] < d) k++;
        const somme = table[k * PAGE_DES_FAISCEAUX + q];
        if (somme <= 0) continue;
        const f = Math.min(0.4, somme * 0.0065 * densite);
        const s = sortie[j];
        const r = s & 255;
        const g = (s >> 8) & 255;
        const b = (s >> 16) & 255;
        // Entre deux teintes de 0 à 255 : jamais hors des bornes, il suffit d'arrondir.
        sortie[j] = (255 << 24) | ((b + (cible2 - b) * f + 0.5) << 16) | ((g + (cible1 - g) * f + 0.5) << 8) | (r + (cible0 - r) * f + 0.5);
      }
    }
  }

  /** Les flocons, en profondeur : ce qui est devant les cache ; chacun prend la lumière de l'endroit où il est. */
  private lesFlocons(sortie: Int32Array, e: EtatDeLaRoute, t: Trace, heure: number, voitureAuTunnel: boolean): void {
    const neige = this.flocons(e);
    const { prof, lampes } = this;
    const reg = this.reglages;
    const amb = ambiance(heure);
    const n = nuit(heure);
    const allumerPhares = reg.phares && (n > 0.25 || voitureAuTunnel);
    const pc = couleurDesPhares(e.annee);
    const tunnel = tunnelDe(t);
    const tDebut = tunnel ? tunnel.debut : Number.POSITIVE_INFINITY;
    const tFin = tunnel ? tunnel.fin : Number.NEGATIVE_INFINITY;
    const camZ = this.camera.z;
    const brume = this.brume;
    const voile = reg.brouillard ? this.effets.voile : 0;
    // Les points de l'image, lus sur place : ni fonction ni nombre emballé pour chacun d'eux.
    const { n: combien, x: px, y: py, presence: pp, flocon: pf } = neige.poserLesPoints();
    const { X: fx, Y: fy, Z: fz } = neige;
    let dernier = -1;
    const teinte = this.teinteDuFlocon;
    const vueDebut = this.effets.vueDebut;
    const vueFin = this.effets.vueFin;
    for (let k = 0; k < combien; k++) {
      const x = px[k];
      const y = py[k];
      if (x < 0 || x >= W || y < 0 || y >= VUE_H) continue;
      const f = pf[k];
      const Z = fz[f];
      const j = y * W + x;
      if (prof[j] <= Z) continue;
      const zAbs = camZ + Z;
      if (zAbs >= tDebut && zAbs < tFin) continue;
      if (f !== dernier) {
        dernier = f;
        const X = fx[f];
        const Y = fy[f];
        // La lumière du flocon : l'ambiance, les phares (il brille dans le faisceau), les lampadaires.
        let lr = amb[0];
        let lg = amb[1];
        let lb = amb[2];
        if (allumerPhares) {
          // Les phares, par leur tableau : rien d'emballé (voir `pharesDans`).
          const pt = this.pointDesPhares;
          pt[0] = X;
          pt[1] = Y;
          pt[2] = Z;
          pt[3] = 0;
          pt[4] = 0;
          pt[5] = -1;
          pt[6] = 0;
          pt[7] = 0;
          pharesDans(pt);
          const v = pt[8];
          lr += pc[0] * v;
          lg += pc[1] * v;
          lb += pc[2] * v;
        }
        for (let il = 0; il < lampes.length; il++) {
          const l = lampes[il];
          if (l.sorte !== 1) continue;
          const d2 = (l.X - X) ** 2 + (l.Y - Y) ** 2 + (l.Z - Z) ** 2;
          const r2 = LAMPADAIRE.rayon * LAMPADAIRE.rayon;
          if (d2 >= r2) continue;
          const a = (1 - d2 / r2) ** 2 * LAMPADAIRE.force;
          lr += LAMPADAIRE.couleur[0] * a;
          lg += LAMPADAIRE.couleur[1] * a;
          lb += LAMPADAIRE.couleur[2] * a;
        }
        // Au loin, le flocon se perd dans le brouillard comme le reste (le palier : `palierA`, écrite ici).
        const palier = Z <= vueDebut ? 0 : Math.min(PALIERS - 1, Math.floor(((Z - vueDebut) / (vueFin - vueDebut)) * PALIERS));
        const kb = (voile * palier) / (PALIERS - 1);
        // Sa couleur : la lumière pliée (`plier`, écrite ici), puis la brume ; gardée dans un tableau, rien d'emballé.
        const recue = this.lumiereDuPixel;
        recue[0] = lr;
        recue[1] = lg;
        recue[2] = lb;
        for (let q = 0; q < 3; q++) {
          const l = recue[q];
          let pliee: number;
          if (l <= 0.8) pliee = Math.max(0, l);
          else {
            const u = Math.min(1, (l - 0.8) / 0.6);
            pliee = 0.8 + 0.2 * (1 - (1 - u) * (1 - u));
          }
          const v = FLOCON[q] * pliee;
          teinte[q] = v + (brume[q] - v) * kb;
        }
      }
      // Le flocon posé sur l'image, à sa présence (`emballer3`, écrite ici).
      const presence = pp[k];
      const s = sortie[j];
      let couleur = 255 << 24;
      for (let q = 0; q < 3; q++) {
        const avant = (s >> (8 * q)) & 255;
        couleur |= Math.min(255, Math.max(0, Math.round(avant + (teinte[q] - avant) * presence))) << (8 * q);
      }
      sortie[j] = couleur;
    }
  }

  /**
   * Tout ce que la puce graphique doit savoir de cette image (src/gpu/route/envoi.ts) : l'air, les phares, le soleil bas,
   * la bouche du tunnel, les lampes et les flocons. Les halos des véhicules y sont déjà (`lesLueurs`).
   */
  private pourLaPuce(puce: EnvoiDeLaRoute, e: EtatDeLaRoute, t: Trace, heure: number, voitureAuTunnel: boolean, decVisuel: number, fraction: number): void {
    const reg = this.reglages;
    const { camera, effets, lampes } = this;
    const n = nuit(heure);
    // Devant la grande maison, l'air et les lampadaires se taisent : la fenêtre de l'enfant est la seule lumière qui s'allume.
    const la = puce.presence(e.pas) * (e.finPas < 0 ? 1 : 1 - 0.85 * lisser(0, FIN.fenetre, e.finPas));
    const air = la * airDuTemps(effets);
    const amb = ambiance(heure);
    const pc = couleurDesPhares(e.annee);
    const allumerPhares = reg.phares && (n > 0.25 || voitureAuTunnel);
    puce.mettre(RANG.voiture, decVisuel * DEMI_ROUTE, Math.sin(e.cap), Math.cos(e.cap), e.hauteur);
    puce.mettre(RANG.phares, pc[0], pc[1], pc[2], allumerPhares && reg.meteo && reg.brouillard ? VOLUME.phares * (voitureAuTunnel ? la : 1) * forceDesFaisceaux(air, n, voitureAuTunnel) : 0);
    const miel = mielDesPhares(e.annee);
    puce.mettre(RANG.miel, miel[0], miel[1], miel[2], 0);
    puce.faireDefilerLAir(camera.x, camera.z, e.pas / PAS_PAR_SECONDE, allumerPhares ? VOLUME.flocons * la : 0);
    if (reg.soleil && !voitureAuTunnel) {
      const s = soleilALEcran(soleil(heure).vers, n, effets.couvert);
      puce.mettre(RANG.soleil, s.x, s.y, VOLUME.soleil * la * s.force, 0);
      const c = soleil(heure).couleur;
      puce.mettre(RANG.couleurDuSoleil, c[0], c[1], c[2], 0);
    }
    const tunnel = tunnelDe(t);
    puce.mettre(RANG.tunnel, 1e9, 1e9, this.eclatBlanc(e), partDuNoir(e));
    if (tunnel) {
      puce.nombres[4 * RANG.tunnel] = tunnel.debut - camera.z;
      puce.nombres[4 * RANG.tunnel + 1] = tunnel.fin - camera.z;
      if (reg.lampes && camera.z >= tunnel.debut && camera.z < tunnel.fin) {
        // Le jour entre par la bouche : la neige du dehors, à cette heure.
        const [X, Y] = this.ouEstLaRoute(tunnel.fin);
        puce.mettre(RANG.sortie, X, Y + TUNNEL_H * 0.5, tunnel.fin - camera.z, VOLUME.sortie * la * forceDeLaSortie(tunnel.fin - camera.z, n));
        puce.mettre(RANG.couleurDeLaSortie, (FLOCON[0] / 255) * plier(amb[0]), (FLOCON[1] / 255) * plier(amb[1]), (FLOCON[2] / 255) * plier(amb[2]), 0);
      }
    }
    // Ce qui brille déborde ; le jour, une lueur se voit moins.
    puce.mettre(RANG.ambiance, amb[0], amb[1], amb[2], reg.lampes ? VOLUME.lueur * la * (voitureAuTunnel ? 1 : 0.3 + 0.7 * n) : 0);
    tableDeCeQuiBrille(this.remap, this.estBrille, (i) => (i === C.fenetre ? 1 : i === C.lampe ? 0.8 : 0.3), puce.brille);
    // Les lampes : leur halo dans l'air, et les flocons qu'elles allument.
    const ampoule = e.etape >= PREMIERE_ETAPE_D_AUTREFOIS ? AMPOULE.autrefois : AMPOULE.aujourdhui;
    for (let k = 0; k < lampes.length; k++) {
      const l = lampes[k];
      if (l.sorte === 0) puce.haloDansLeMonde(l.X, l.Y, l.Z, 1.3, 1, orange(LAMPE_DU_TUNNEL.couleur), 0.4 * la);
      else if (l.sorte === 1) {
        const X = l.X + ampoule.x;
        const Y = l.Y + ampoule.y;
        puce.haloDansLeMonde(X, Y, l.Z, 0.55, 1.5, orange(LAMPADAIRE.couleur), 0.75 * la, air);
        puce.haloDansLeMonde(X, Y - 0.4, l.Z, 2.6, 2, orange(LAMPADAIRE.couleur), 0.3 * air, air);
        puce.lampe(X, Y, l.Z, LAMPADAIRE.rayon, LAMPADAIRE.couleur, 1.6 * LAMPADAIRE.force);
      } else puce.lampe(l.X, l.Y, l.Z, GYROPHARE.rayon, GYROPHARE.couleur, GYROPHARE.force * tourDuGyrophare(e.pas, fraction));
    }
    if (!reg.meteo) return;
    const neige = this.flocons(e);
    const a = neige.allure;
    puce.mettre(RANG.vol, a.x, a.y, a.z, fraction / PAS_PAR_SECONDE);
    puce.mettre(RANG.brume, this.brume[0] / 255, this.brume[1] / 255, this.brume[2] / 255, reg.brouillard ? effets.voile : 0);
    puce.mettre(RANG.vue, effets.vueDebut, effets.vueFin, a.duree, puce.combienDeLampes);
    puce.combienDeFlocons = neige.ranger(puce.flocons);
    if (allumerPhares && !voitureAuTunnel) puce.poudrer(camera.x + decVisuel * DEMI_ROUTE, camera.y, camera.z, a, (e.pas + fraction) / PAS_PAR_SECONDE, effets.flocons, la * lisser(0.25, 0.75, n));
  }

  /** La nuit : les étoiles et la lune, dans le ciel seulement (devant, les montagnes les cachent). */
  private leCiel(sortie: Int32Array, e: EtatDeLaRoute, heure: number): void {
    // Sous les nuages, ni étoiles ni lune.
    const n = nuit(heure) * Math.max(0, 1 - this.effets.couvert * 1.6);
    if (n <= 0.3) return;
    const { ib, genre } = this;
    const etoile: Rgb = [238, 238, 255];
    const g = this.glisseDuCiel;
    const melerAu = (j: number, c: Rgb, k: number) => {
      const s = sortie[j];
      const r = s & 255;
      const v = (s >> 8) & 255;
      const b = (s >> 16) & 255;
      sortie[j] = emballer3(r + (c[0] - r) * k, v + (c[1] - v) * k, b + (c[2] - b) * k);
    };
    ETOILES.forEach((s, i) => {
      if (n <= s.seuil) return;
      const x = (((s.x - g) % W) + W) % W;
      const j = s.y * W + x;
      if (genre[j] !== GENRE.ciel || ib[j] !== C.ciel) return;
      // Elles scintillent, chacune à son rythme (le pas de la course : rien au hasard).
      const scintille = 0.7 + 0.3 * bruit2(i, e.pas >> 3);
      melerAu(j, etoile, Math.min(1, ((n - s.seuil) / (1 - s.seuil)) * s.clarte * scintille * 1.6));
    });
    // La lune, pleine, avec un halo ; elle glisse dans les virages comme les étoiles.
    if (n > 0.5) {
      const k = Math.min(1, (n - 0.5) * 2.5);
      const lune: Rgb = [244, 240, 220];
      const mx = ((((236 - g) % (W + 60)) + W + 60) % (W + 60)) - 30;
      const my = 24;
      for (let y = my - 10; y <= my + 10; y++)
        for (let x = mx - 10; x <= mx + 10; x++) {
          if (x < 0 || x >= W || y < 0) continue;
          const j = y * W + x;
          if (genre[j] !== GENRE.ciel) continue;
          const r2 = (x - mx) ** 2 + (y - my) ** 2;
          if (r2 <= 36) melerAu(j, (x - mx + 2) ** 2 + (y - my - 1) ** 2 < 5 ? [214, 210, 196] : lune, k);
          else if (r2 <= 100) melerAu(j, lune, k * 0.12);
        }
    }
  }

  /**
   * Pseudo-physique des deux traînées lumineuses des feux arrière : enregistre la trajectoire 3D (caméra)
   * des deux feux pas à pas en tenant compte de la vitesse, de la dérive latérale, du cap, de la courbure et des sauts.
   * Zéro allocation par image ; reste strictement déterministe quand un même pas est redessiné.
   */
  private mettreAJourTrainees(e: EtatDeLaRoute, t: Trace, z: number): void {
    if ((e.mode !== 'course' && e.mode !== 'arrivee') || e.vitesse < 1) {
      this.traineeCompte = 0;
      this.dernierPasTrainee = e.pas;
      this.derniereEtapeTrainee = e.etape;
      this.derniereGraineTrainee = e.graine;
      return;
    }
    const dt = 1 / PAS_PAR_SECONDE;
    const courbure = courbureA(t, z);
    const vRecul = e.vitesse * 0.085;
    const vLatTraj = e.vx * DEMI_ROUTE * 0.55 + e.vitesse * Math.sin(e.cap) * 0.85 + courbure * e.vitesse * 0.25;
    const dxPas = -vLatTraj * 0.20 * dt;
    const dyPas = -e.vy * 0.14 * dt;
    const dzPas = -vRecul * dt;
    this.traineeDx = dxPas;
    this.traineeDy = dyPas;
    this.traineeDz = dzPas;

    const virage = Math.min(1, Math.abs(e.cap) / 0.25 + Math.abs(e.vx) * 0.35 + Math.abs(courbure) * 0.5 + e.glisse * 0.7);
    const vitesseNorm = Math.min(1, Math.max(0, (e.vitesse - 5) / 28));
    const intensiteEmit = Math.min(1, (0.16 + 0.84 * virage) * vitesseNorm * (1 + 0.45 * e.freine));

    const X0 = ((this.feuxEcranX[0] - W / 2) * RECUL) / FOCALE;
    const Y0 = CAMERA_H - ((this.feuxEcranY[0] - HORIZON) * RECUL) / FOCALE;
    const X1 = ((this.feuxEcranX[1] - W / 2) * RECUL) / FOCALE;
    const Y1 = CAMERA_H - ((this.feuxEcranY[1] - HORIZON) * RECUL) / FOCALE;

    if (this.dernierPasTrainee === e.pas && this.derniereEtapeTrainee === e.etape && this.derniereGraineTrainee === e.graine) {
      return;
    }

    const deltaPas =
      this.derniereEtapeTrainee === e.etape && this.derniereGraineTrainee === e.graine ? e.pas - this.dernierPasTrainee : -1;
    this.dernierPasTrainee = e.pas;
    this.derniereEtapeTrainee = e.etape;
    this.derniereGraineTrainee = e.graine;

    if (deltaPas <= 0 || deltaPas > 20 || this.traineeCompte === 0) {
      this.traineeCompte = TRAINEE_POINTS;
      for (let i = 0; i < TRAINEE_POINTS; i++) {
        this.traineeX[i] = X0 + dxPas * i;
        this.traineeY[i] = Y0 + dyPas * i;
        this.traineeZ[i] = RECUL + dzPas * i;
        this.traineeForce[i] = intensiteEmit;
        const j = TRAINEE_POINTS + i;
        this.traineeX[j] = X1 + dxPas * i;
        this.traineeY[j] = Y1 + dyPas * i;
        this.traineeZ[j] = RECUL + dzPas * i;
        this.traineeForce[j] = intensiteEmit;
      }
      return;
    }

    for (let step = 0; step < deltaPas; step++) {
      const n = Math.min(TRAINEE_POINTS, this.traineeCompte + 1);
      for (let k = 0; k < 2; k++) {
        const base = k * TRAINEE_POINTS;
        for (let i = n - 1; i >= 1; i--) {
          const dst = base + i;
          const src = dst - 1;
          this.traineeX[dst] = this.traineeX[src] + dxPas;
          this.traineeY[dst] = this.traineeY[src] + dyPas;
          this.traineeZ[dst] = this.traineeZ[src] + dzPas;
          this.traineeForce[dst] = this.traineeForce[src];
        }
        this.traineeX[base] = k === 0 ? X0 : X1;
        this.traineeY[base] = k === 0 ? Y0 : Y1;
        this.traineeZ[base] = RECUL;
        this.traineeForce[base] = intensiteEmit;
      }
      this.traineeCompte = n;
    }
  }

  /**
   * Les lueurs : les phares de ceux qu'on croise, les feux de ceux qu'on suit, le gyrophare du chasse-neige,
   * les feux du passage à niveau. Elles bavent autour de la lampe (plus dans la brume), et une lampe cachée
   * (derrière une côte, une voiture) ne luit pas. La nuit, les phares d'en face éblouissent quand ils approchent.
   */
  private lesLueurs(sortie: Int32Array, e: EtatDeLaRoute, t: Trace, n: number, voitureAuTunnel: boolean, fraction: number): void {
    const ef = this.effets;
    const brume = this.reglages.meteo ? Math.max(0, Math.min(1, (ef.voile - 0.6) / 0.3)) : 0;
    const allumes = pharesDesAutres(n, voitureAuTunnel, ef.voile);
    const camZ = this.camera.z;
    const pc = couleurDesPhares(e.annee);
    const phare: Rgb = [255 * Math.min(1, pc[0]), 255 * pc[1], 255 * pc[2]];
    const rouge: Rgb = [255, 46, 30];
    const orange: Rgb = [255 * GYROPHARE.couleur[0], 255 * GYROPHARE.couleur[1], 255 * GYROPHARE.couleur[2]];
    // Le jour, une lueur se voit moins : le ciel est clair.
    const jour = 1 - 0.65 * (1 - Math.max(n, voitureAuTunnel ? 1 : 0, brume));
    for (const v of e.vehicules) {
      const vz = this.zVu(v);
      const d = vz - camZ;
      if (d < 1.5 || d > PORTEE_DES_LUEURS) continue;
      if (v.sorte === 'chasse-neige') {
        if (gyrophareAllume(e.pas)) this.lueur(sortie, vz, v.x, GYROPHARE.hauteur, d, orange, 0.95 * (this.puce ? tourDuGyrophare(e.pas, fraction) : 1), 0.55 + brume, brume, 2);
        if (allumes) for (const s of [-1, 1]) this.lueur(sortie, vz, v.x + s * 0.33, 0.7, d, rouge, 0.6 * jour, 0.16 + 0.14 * brume, brume, 1.5);
        continue;
      }
      if (!allumes) continue;
      if (sensDe(v) < 0) {
        for (const s of [-1, 1]) this.lueur(sortie, vz, v.x + s * 0.17, 0.6, d, phare, 0.95 * jour, 0.45 + 0.4 * brume, brume, 1.8);
        // Elle approche, en face, la nuit : on est ébloui (moins si elle est loin de notre axe).
        if (n > 0.25 && d < PHARES_D_EN_FACE.distance) {
          const axe = Math.max(0, 1 - Math.abs(v.x - e.x) / 1.5);
          this.eblouir = Math.max(this.eblouir, PHARES_D_EN_FACE.force * axe * (1 - d / PHARES_D_EN_FACE.distance));
        }
      } else for (const s of [-1, 1]) this.lueur(sortie, vz, v.x + s * 0.15, 0.6, d, rouge, 0.65 * jour, 0.15 + 0.14 * brume, brume, 1.5);
    }
    // La voiture noire : ses feux toujours allumés, qu'on suit dans la nuit.
    const noire = e.noire;
    if (noire) {
      const nz = this.zVu(noire);
      const d = nz - camZ;
      if (d >= 1.5 && d <= PORTEE_DES_LUEURS)
        for (const s of [-1, 1]) this.lueur(sortie, nz, noire.x + s * 0.15, 0.7, d, rouge, 0.8 * jour, 0.2 + 0.14 * brume, brume, 1.5);
    }
    // La lueur du bout de l'étape : un halo doré, et son cœur clair.
    const bout = forceDeLaLueurDuBout(e.etape, t.longueur - camZ, e.pas);
    if (bout > 0 && e.mode !== 'defaite') {
      // Posée juste avant le bout : le dernier tronçon dessiné.
      const zBout = t.longueur - 2 * TRONCON;
      const d = zBout - camZ;
      const g = LUEUR_DU_BOUT;
      if (d >= 1.5) {
        this.lueur(sortie, zBout, 0, g.hauteur, d, [255, 196, 96], bout, g.taille, brume * 0.5, 10);
        this.lueur(sortie, zBout, 0, g.hauteur, d, [255, 240, 200], bout, g.taille * 0.35, 0, 4);
      }
    }
    // La lucarne de la grande maison, quand elle s'allume : une lueur chaude.
    if (fenetreAllumee(e) && etapeDeLaNoire(e.etape)) {
      const zm = maisonDe(t);
      const d = zm - camZ;
      const g = GRANDE_MAISON;
      const x = LA_GRANDE_MAISON.x + ((g.fenetre.x + g.fenetre.l / 2 - g.largeur / 2) / g.hauteur) * (g.metres / DEMI_ROUTE);
      const h = ((g.hauteur - g.fenetre.y - g.fenetre.h / 2) / g.hauteur) * g.metres;
      const monte = Math.min(1, (e.finPas - FENETRE_QUI_S_ALLUME.debut) / FENETRE_QUI_S_ALLUME.duree);
      if (d >= 1.5) this.lueur(sortie, zm, x, h, d, [255, 196, 110], FENETRE_QUI_S_ALLUME.force * monte, FENETRE_QUI_S_ALLUME.taille, brume, 3);
    }
    // Les feux du passage à niveau, sur le poteau de chaque barrière, chacun son tour.
    const f = feuxDuPassage(e);
    const p = passageANiveauDe(t);
    if (f && p) {
      const rails = railsDe(p);
      const baissees = barrieresBaissees(e);
      const croix = !!this.d.croix;
      const h = croix ? FEUX_DE_LA_CROIX.hauteur : baissees ? FEUX_DU_PASSAGE.baissee : FEUX_DU_PASSAGE.levee;
      for (const [zb, cote] of [[rails - PASSAGE.barriere, 1], [rails + PASSAGE.barriere, -1]] as const) {
        const z = croix ? zb + 0.5 : zb;
        const d = z - camZ;
        if (d < 1.5 || d > PORTEE_DES_LUEURS) continue;
        // Les deux feux côte à côte : sur les bras de la croix, ou près du poteau de la barrière ; le premier, puis le second.
        const x = croix
          ? cote * (BORD_DES_BARRIERES + 0.25) + (f === 1 ? -1 : 1) * FEUX_DE_LA_CROIX.ecart
          : cote * (BORD_DES_BARRIERES - (f === 1 ? 0.06 : 0)) - cote * 0.04;
        this.lueur(sortie, z, x, h, d, rouge, 0.9 * jour, 0.35 + 0.4 * brume, brume, 1.5);
      }
    }
    // Les feux arrière de Peter : deux petits halos rouges verrouillés sur le sprite la nuit / au crépuscule / en tunnel,
    // qui gagnent en intensité et en taille lors du freinage, et deux traînées dans la continuité du mouvement.
    if (e.mode === 'course' || e.mode === 'arrivee') {
      const freine = e.freine > 0.05;
      const allumesNuit = n > 0.25 || voitureAuTunnel;
      if (freine || allumesNuit) {
        const intensiteFeux = freine ? (0.45 + 0.45 * e.freine) * (allumesNuit ? 1 : jour) : 0.35 * jour;
        const rayonPx = freine ? 5.2 + 2.0 * e.freine + 2.5 * brume : 3.2 + 1.8 * brume;
        this.lesTraineesDesFeux(sortie, intensiteFeux, fraction);
        for (let k = 0; k < 2; k++) {
          this.lueurEcran(sortie, this.feuxEcranX[k], this.feuxEcranY[k], rouge, intensiteFeux, rayonPx);
        }
      }
    }
  }

  /**
   * Deux rubans lumineux rouges continus derrière les deux feux arrière de Peter, dans la continuité du mouvement 3D.
   * Trace dans un tampon max-alpha préalloué pour éviter toute surbrillance aux raccords, puis additionne en une passe.
   */
  private lesTraineesDesFeux(sortie: Int32Array, intensiteFeux: number, fraction: number): void {
    const m = this.traineeCompte;
    if (m < 2) return;
    const { traineeX, traineeY, traineeZ, traineeForce, traineeProjX, traineeProjY, traineeProjF, traineeTampon } = this;
    const alphaBase = Math.min(1, (0.55 + 0.4 * intensiteFeux) * 1.5);
    let minX = W;
    let maxX = -1;
    let minY = VUE_H;
    let maxY = -1;

    for (let k = 0; k < 2; k++) {
      const base = k * TRAINEE_POINTS;
      traineeProjX[0] = this.feuxEcranX[k];
      traineeProjY[0] = this.feuxEcranY[k];
      traineeProjF[0] = traineeForce[base];
      let count = 1;
      for (let i = 1; i < m; i++) {
        const idx = base + i;
        const px3 = traineeX[idx] + this.traineeDx * fraction;
        const py3 = traineeY[idx] + this.traineeDy * fraction;
        const pz3 = traineeZ[idx] + this.traineeDz * fraction;
        if (pz3 <= 0.6) break;
        traineeProjX[count] = W / 2 + (px3 * FOCALE) / pz3;
        traineeProjY[count] = HORIZON + ((CAMERA_H - py3) * FOCALE) / pz3;
        traineeProjF[count] = traineeForce[idx];
        count++;
      }
      if (count < 2) continue;

      for (let i = 0; i < count - 1; i++) {
        const x0 = traineeProjX[i];
        const y0 = traineeProjY[i];
        const f0 = traineeProjF[i];
        const x1 = traineeProjX[i + 1];
        const y1 = traineeProjY[i + 1];
        const f1 = traineeProjF[i + 1];
        const dx = x1 - x0;
        const dy = y1 - y0;
        // Math.hypot ferait un tableau à chaque appel.
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.05) continue;
        const steps = Math.max(1, Math.ceil(dist));
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const t = (i + u) / (TRAINEE_POINTS - 1);
          const inv = 1 - t;
          const f = f0 + (f1 - f0) * u;
          const a = Math.min(1, alphaBase * f * Math.pow(inv, 1.15));
          if (a <= 0.015) continue;
          const px = x0 + dx * u;
          const py = y0 + dy * u;
          const rayon = 0.85 + 1.65 * inv;
          const xStart = Math.max(0, Math.floor(px - rayon));
          const xEnd = Math.min(W - 1, Math.ceil(px + rayon));
          const yStart = Math.max(0, Math.floor(py - rayon));
          const yEnd = Math.min(VUE_H - 1, Math.ceil(py + rayon));
          const r2 = rayon * rayon;
          for (let yy = yStart; yy <= yEnd; yy++) {
            const ddy = yy + 0.5 - py;
            const o = yy * W;
            for (let xx = xStart; xx <= xEnd; xx++) {
              const ddx = xx + 0.5 - px;
              const q = (ddx * ddx + ddy * ddy) / r2;
              if (q >= 1) continue;
              const val = Math.round(255 * a * (1 - q));
              if (val <= 0) continue;
              const idxPix = o + xx;
              if (val > traineeTampon[idxPix]) traineeTampon[idxPix] = val;
              if (xx < minX) minX = xx;
              if (xx > maxX) maxX = xx;
              if (yy < minY) minY = yy;
              if (yy > maxY) maxY = yy;
            }
          }
        }
      }
    }

    if (maxX < minX || maxY < minY) return;
    for (let yy = minY; yy <= maxY; yy++) {
      const o = yy * W;
      for (let xx = minX; xx <= maxX; xx++) {
        const idxPix = o + xx;
        const val = traineeTampon[idxPix];
        if (val === 0) continue;
        traineeTampon[idxPix] = 0;
        const a = val / 255;
        const cr = 255 * a * 1.5;
        const cg = (28 + 82 * a) * a * 1.4;
        const cb = (22 + 28 * a) * a * 1.3;
        const v = sortie[idxPix];
        sortie[idxPix] = emballer3((v & 255) + cr, ((v >> 8) & 255) + cg, ((v >> 16) & 255) + cb);
      }
    }
  }

  /** Un halo additif doux ancré directement sur une coordonnée écran (sx, sy), sans décalage avec le sprite. */
  private lueurEcran(sortie: Int32Array, sx: number, sy: number, c: Rgb, force: number, r: number): void {
    if (force <= 0.02 || r <= 0) return;
    if (this.puce) return this.puce.halo(sx, sy, r, RECUL, c, force);
    const x0 = Math.max(0, Math.floor(sx - r));
    const x1 = Math.min(W - 1, Math.ceil(sx + r));
    const y0 = Math.max(0, Math.floor(sy - r));
    const y1 = Math.min(VUE_H - 1, Math.ceil(sy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - sy;
      for (let xx = x0; xx <= x1; xx++) {
        const dx = xx + 0.5 - sx;
        const q = (dx * dx + dy * dy) / r2;
        if (q >= 1) continue;
        const a = force * (1 - q) * (1 - q);
        const o = y * W + xx;
        const v = sortie[o];
        sortie[o] = emballer3((v & 255) + c[0] * a, ((v >> 8) & 255) + c[1] * a, ((v >> 16) & 255) + c[2] * a);
      }
    }
  }

  /**
   * Une lueur en un point du monde (z, x en demi-largeurs, à `hauteur` mètres du sol), à la profondeur d :
   * un disque doux qui s'ajoute à l'image, de rayon `taille` mètres (au moins `minimum` pixels, qu'une lampe lointaine
   * scintille encore) ; la brume l'étale et l'éteint au loin.
   */
  private lueur(sortie: Int32Array, z: number, x: number, hauteur: number, d: number, c: Rgb, force: number, taille: number, brume: number, minimum: number): void {
    const s = this.route.surLaRoute(z, x, hauteur);
    if (!s) return;
    if (this.puce) {
      // La puce regarde elle-même ce qui cache la lampe ; un halo tout près peut y être plus grand.
      const loin = Math.min(1, d / Math.max(30, this.effets.vueFin));
      const r = Math.min(48, Math.max(minimum, taille * s.echelle * (1 + 1.5 * brume * loin)));
      return this.puce.halo(s.x, s.y, r, d, c, force * (1 - 0.75 * brume * loin), brume);
    }
    const cx = Math.round(s.x);
    const cy = Math.round(s.y);
    if (cx < 0 || cx >= W || cy < 0 || cy >= VUE_H) return;
    // Cachée par ce qui est devant elle : rien.
    const j = cy * W + cx;
    if (this.genre[j] !== GENRE.ciel && this.prof[j] < d - 2.5) return;
    // Au loin, dans la brume, elle pâlit et s'étale.
    const loin = Math.min(1, d / Math.max(30, this.effets.vueFin));
    const k = force * (1 - 0.75 * brume * loin);
    const r = Math.min(30, Math.max(minimum, taille * s.echelle * (1 + 1.5 * brume * loin)));
    if (k <= 0.02) return;
    const x0 = Math.max(0, Math.floor(s.x - r));
    const x1 = Math.min(W - 1, Math.ceil(s.x + r));
    const y0 = Math.max(0, Math.floor(s.y - r));
    const y1 = Math.min(VUE_H - 1, Math.ceil(s.y + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - s.y;
      for (let xx = x0; xx <= x1; xx++) {
        const dx = xx + 0.5 - s.x;
        const q = (dx * dx + dy * dy) / r2;
        if (q >= 1) continue;
        const a = k * (1 - q) * (1 - q);
        const o = y * W + xx;
        const v = sortie[o];
        sortie[o] = emballer3((v & 255) + c[0] * a, ((v >> 8) & 255) + c[1] * a, ((v >> 16) & 255) + c[2] * a);
      }
    }
  }

  /** L'éclat blanc du changement d'année, ou l'éblouissement (la sortie du tunnel, les phares d'en face) : le plus fort, de 0 à 1. */
  private eclatBlanc(e: EtatDeLaRoute): number {
    return Math.min(1, Math.max(e.eclat / 25, this.eblouir));
  }

  /** La bande de la voix, en bas, et l'éclat blanc par-dessus la vue. */
  private laBande(sortie: Int32Array, e: EtatDeLaRoute): void {
    const bande = emballer(this.palette[C.bande]);
    const bord = emballer(this.palette[C.bordDeBande]);
    sortie.fill(bord, VUE_H * W, (VUE_H + 1) * W);
    sortie.fill(bande, (VUE_H + 1) * W, H * W);
    // La voix : la ligne s'écrit lettre à lettre, au milieu de la bande (posée d'après sa longueur entière : elle ne bouge pas).
    if (e.voix) {
      const x = Math.round((W - e.voix.texte.length * 6) / 2);
      this.texte(sortie, texteDeLaVoix(e), x, VUE_H + 6, emballer(this.palette[C.neige]), 1, lettresEcrites(e));
    }
    const k = this.eclatBlanc(e);
    if (k > 0) {
      const u8 = new Uint8Array(sortie.buffer, sortie.byteOffset, W * VUE_H * 4);
      for (let i = 0; i < u8.length; i += 4) {
        u8[i] += (255 - u8[i]) * k;
        u8[i + 1] += (255 - u8[i + 1]) * k;
        u8[i + 2] += (255 - u8[i + 2]) * k;
      }
    }
  }

  /** La fin : le noir qui tombe sur tout l'écran. */
  private leNoir(sortie: Int32Array, e: EtatDeLaRoute): void {
    const k = partDuNoir(e);
    if (k <= 0) return;
    const u8 = new Uint8Array(sortie.buffer, sortie.byteOffset, W * H * 4);
    const garde = 1 - k;
    for (let i = 0; i < u8.length; i += 4) {
      u8[i] *= garde;
      u8[i + 1] *= garde;
      u8[i + 2] *= garde;
    }
    // Avec la cloche, le code de la course s'écrit dans le noir, pâle, au milieu.
    if (codeAffiche(e)) {
      const ligne = ligneDuCode(e.graine);
      this.texte(sortie, ligne, Math.round((W - (ligne.length * 6 - 1)) / 2), CODE_DANS_LE_NOIR, emballer(this.palette[C.metal]));
    }
  }

  /**
   * Écrit un texte en pixels, avec une ombre, à l'échelle `e` ; seulement ses `lettres` premières lettres, s'il est donné.
   * Les lettres viennent de `pointsDuGlyphe` (faites une fois) : rien n'est jeté.
   */
  private texte(sortie: Int32Array, texte: string, x: number, y: number, couleur: number, e = 1, lettres = texte.length): void {
    const n = Math.min(lettres, texte.length);
    for (let i = 0; i < n; i++) this.lettre(sortie, texte.charCodeAt(i), x + i * 6 * e, y, couleur, e);
  }

  /** Écrit un nombre entier, chiffre à chiffre, sans en faire une chaîne ; rend la largeur écrite, en pixels. */
  private nombre(sortie: Int32Array, n: number, x: number, y: number, couleur: number, e = 1): number {
    let v = Math.trunc(n);
    let i = 0;
    if (v < 0) {
      this.lettre(sortie, 45, x, y, couleur, e);
      v = -v;
      i++;
    }
    const chiffres = chiffresDe(v);
    for (let k = chiffres - 1, p = 10 ** k; k >= 0; k--, p /= 10) this.lettre(sortie, 48 + (Math.floor(v / p) % 10), x + (i++ * 6) * e, y, couleur, e);
    return i * 6 * e;
  }

  /** Une lettre (son code), son coin en (x, y), avec son ombre, à l'échelle `e`. */
  private lettre(sortie: Int32Array, code: number, x: number, y: number, couleur: number, e: number): void {
    const ombre = this.ombreDuTexte;
    const g = pointsDuGlyphe(code);
    for (let k = 0; k < g.length; k += 2) {
      const gx = g[k];
      const gy = g[k + 1];
      for (let a = 0; a < e; a++)
        for (let b = 0; b < e; b++) {
          const px = x + gx * e + a;
          const py = y + gy * e + b;
          if (px + 1 < W && py + 1 < H && px >= 0 && py >= 0) {
            sortie[(py + 1) * W + px + 1] = ombre;
            sortie[py * W + px] = couleur;
            if (this.puce) this.prof[(py + 1) * W + px + 1] = this.prof[py * W + px] = 0;
          }
        }
    }
  }

  /** Le haut de l'écran : l'année en grand, le temps, les points de contrôle, la vitesse, le rapport et le compte-tours ; le compte à rebours. */
  private leHaut(sortie: Int32Array, e: EtatDeLaRoute): void {
    const or = emballer(this.palette[C.or]);
    const blanc = emballer(this.palette[C.neige]);
    const rouge = emballer(this.palette[C.rouge]);
    const ombre = emballer(this.palette[C.noir]);
    const eteint = emballer(this.palette[C.metalSombre]);
    this.nombre(sortie, e.annee, 6, -2, or, 2);
    const secondes = Math.ceil(e.temps / PAS_PAR_SECONDE);
    const milieu = Math.round(W / 2);
    // « TEMPS 47 », « ♦♦♦···», « 86 KM/H » : écrits morceau par morceau, sans faire de chaîne à chaque image.
    const couleurDuTemps = secondes <= 5 && e.pas % 50 < 25 ? rouge : blanc;
    this.texte(sortie, 'TEMPS ', milieu - 68, 2, couleurDuTemps);
    this.nombre(sortie, secondes, milieu - 68 + 36, 2, couleurDuTemps);
    const total = ETAPES[e.etape].controles;
    for (let i = 0; i < total; i++) this.lettre(sortie, i < e.controles ? LOSANGE : POINT_MEDIAN, milieu + 12 + i * 6, 2, or, 1);
    const kmh = Math.round(e.vitesse * 3.6);
    const xv = W - 6 - (chiffresDe(kmh) + (kmh < 0 ? 1 : 0) + 5) * 6;
    this.texte(sortie, ' KM/H', xv + this.nombre(sortie, kmh, xv, 2, blanc), 2, blanc);
    // Rapport engagé et compte-tours en haut à droite, strictement au-dessus de y = 20 (SOUS_LE_HAUT).
    const tx = W - 6 - 49;
    this.nombre(sortie, e.rapport, tx - 8, 9, or);
    const crans = Math.max(1, Math.min(10, Math.round(e.regime * 10)));
    for (let k = 0; k < 10; k++) {
      const bx = tx + k * 5;
      const actif = k < crans;
      const col = !actif ? eteint : k >= 8 ? rouge : k >= 5 || e.turbo > 0.6 ? or : blanc;
      for (let y = 14; y < 18; y++) {
        for (let dx = 0; dx < 4; dx++) {
          sortie[(y + 1) * W + bx + dx + 1] = ombre;
          sortie[y * W + bx + dx] = col;
          if (this.puce) this.prof[(y + 1) * W + bx + dx + 1] = this.prof[y * W + bx + dx] = 0;
        }
      }
    }
    const station = nomDeLaStation(e);
    if (station) this.texte(sortie, station, NOM_DE_LA_STATION.x, NOM_DE_LA_STATION.y, or);
    if (e.mode === 'depart') {
      this.nombre(sortie, Math.ceil(e.attente / PAS_PAR_SECONDE), W / 2 - 12, 70, or, 4);
    }
  }
}
