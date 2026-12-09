/**
 * Le tracé de la route : une suite de tronçons de 3 mètres, chacun avec sa courbure et son altitude.
 * Il est tiré de la graine et des réglages de l'étape, comme un générateur de circuits à réglages :
 * tant de virages, si serrés ; tant de côtes, si hautes ; tant de dangers. Les passages voulus par l'histoire
 * (le tunnel, le village, le passage à niveau, le pont, Saarburg) sont posés à leur place.
 * Le même code donne le même tracé (voir docs/route.md et PLAN_ROUTE.md).
 *
 * Les unités : `z` en mètres depuis le départ de l'étape ; `x` en demi-largeurs de route (−1 et 1 : les deux bords).
 */

import { generateur, melange } from '../core/hasard';
import type { Meteo } from './meteo';

/** La longueur d'un tronçon, en mètres. Les bandes de la route alternent à chaque tronçon. */
export const TRONCON = 3;

/** La demi-largeur de la route, en mètres : x = 1 est à 4 mètres du milieu. */
export const DEMI_ROUTE = 4;

/**
 * À la dernière étape, le dernier point de contrôle est à tant de mètres du bout : après lui, la fin se joue toute seule,
 * la voiture noire et la grande maison (`poursuite.ts`).
 */
export const APRES_LE_DERNIER_CONTROLE = 240;

/** La grande maison, au bout de la dernière étape : à tant de mètres du bout, de ce côté (en demi-largeurs de route). */
export const LA_GRANDE_MAISON = { avantLeBout: 70, x: 2.6 } as const;

/** Les tronçons d'une rampe : un virage entre et sort en douceur sur cette longueur. */
export const RAMPE = 10;

/** Les tronçons tout droits au départ et à l'arrivée d'une étape : le changement d'étape se fait en ligne droite. */
const DROIT_AUX_BOUTS = 40;

/** L'écart le plus court entre deux virages, en tronçons. */
const ECART_MIN = 8;

export type Decor = 'foret' | 'cretes' | 'collines' | 'plateau' | 'vallee';

export type TypeDePassage = 'tunnel' | 'village' | 'passage-a-niveau' | 'pont' | 'saarburg';

/** Un passage voulu par l'histoire : où il commence (en part de l'étape), sa longueur, s'il est tout droit. */
export interface Passage {
  type: TypeDePassage;
  /** Son début, de 0 à 1 : la part de l'étape déjà faite. */
  a: number;
  /** Sa longueur en mètres ; 0 : jusqu'au bout de l'étape. */
  longueur: number;
  /** Tout droit et à plat (le passage à niveau, le pont). */
  droit: boolean;
}

/** Ce que le tirage du tracé respecte, étape par étape. */
export interface ReglagesDEtape {
  annee: number;
  /** La longueur de l'étape, en mètres. */
  longueur: number;
  /** `serre` : de 0 à 1. */
  virages: { nombre: number; serre: number };
  /** `hauteur` : en mètres. */
  cotes: { nombre: number; hauteur: number };
  dangers: { troncs: number; congeres: number; plaques: number; chasseNeige: number };
  /** Voitures par kilomètre, dans notre sens et en face. */
  circulation: { meme: number; face: number };
  decor: Decor;
  /** En secondes : le temps donné au départ de l'étape, et à chaque point de contrôle. */
  temps: { depart: number; parControle: number };
  /** Le nombre de points de contrôle, de 6 à 8 ; le dernier est au bout de l'étape. */
  controles: number;
  /** Les temps qu'il peut faire. */
  meteos: readonly Meteo[];
  imposes: readonly Passage[];
  /** La pente moyenne de l'étape (négative : la route descend vers la vallée). */
  pente: number;
}

/** Les cinq étapes, une par décennie : la forêt, la nuit des crêtes, le brouillard, la tempête, la vallée. */
export const ETAPES: readonly ReglagesDEtape[] = [
  {
    annee: 2026,
    longueur: 3600,
    virages: { nombre: 9, serre: 0.6 },
    cotes: { nombre: 4, hauteur: 12 },
    dangers: { troncs: 5, congeres: 4, plaques: 0, chasseNeige: 0 },
    circulation: { meme: 5, face: 4 },
    decor: 'foret',
    temps: { depart: 32, parControle: 15 },
    controles: 7,
    meteos: ['eclaircie', 'neige'],
    imposes: [],
    pente: -0.025,
  },
  {
    annee: 2016,
    longueur: 3900,
    virages: { nombre: 10, serre: 0.75 },
    cotes: { nombre: 5, hauteur: 16 },
    dangers: { troncs: 0, congeres: 3, plaques: 2, chasseNeige: 0 },
    circulation: { meme: 4, face: 7 },
    decor: 'cretes',
    // Une seconde de plus que les autres : beaucoup de voitures en face, et le tunnel, où l'on double mal.
    temps: { depart: 35, parControle: 17 },
    controles: 7,
    meteos: ['eclaircie', 'neige', 'vent'],
    imposes: [{ type: 'tunnel', a: 0.42, longueur: 600, droit: false }],
    pente: -0.01,
  },
  {
    annee: 2006,
    longueur: 3600,
    virages: { nombre: 11, serre: 0.55 },
    cotes: { nombre: 6, hauteur: 10 },
    dangers: { troncs: 0, congeres: 2, plaques: 3, chasseNeige: 2 },
    circulation: { meme: 5, face: 5 },
    decor: 'collines',
    temps: { depart: 30, parControle: 13 },
    controles: 8,
    meteos: ['brouillard', 'neige', 'eclaircie'],
    imposes: [{ type: 'village', a: 0.48, longueur: 420, droit: false }],
    pente: 0,
  },
  {
    annee: 1996,
    longueur: 3300,
    virages: { nombre: 7, serre: 0.5 },
    cotes: { nombre: 3, hauteur: 8 },
    dangers: { troncs: 0, congeres: 6, plaques: 8, chasseNeige: 0 },
    circulation: { meme: 3, face: 3 },
    decor: 'plateau',
    temps: { depart: 34, parControle: 17 },
    controles: 6,
    meteos: ['grosse-neige', 'vent', 'verglas'],
    imposes: [],
    pente: 0,
  },
  {
    annee: 1986,
    longueur: 4200,
    virages: { nombre: 9, serre: 0.6 },
    cotes: { nombre: 4, hauteur: 10 },
    dangers: { troncs: 0, congeres: 2, plaques: 2, chasseNeige: 0 },
    circulation: { meme: 6, face: 6 },
    decor: 'vallee',
    temps: { depart: 34, parControle: 16 },
    controles: 8,
    meteos: ['eclaircie', 'neige'],
    imposes: [
      { type: 'passage-a-niveau', a: 0.3, longueur: 60, droit: true },
      { type: 'village', a: 0.5, longueur: 300, droit: false },
      { type: 'pont', a: 0.74, longueur: 120, droit: true },
      { type: 'saarburg', a: 0.9, longueur: 0, droit: false },
    ],
    pente: -0.01,
  },
];

/** Ce qui borde la route. Le dessin dépend aussi de l'année (un lampadaire de 1986 n'est pas celui de 2026). */
export type TypeDeBord =
  | 'sapin'
  | 'petit-sapin'
  | 'piquet'
  | 'panneau-virage'
  | 'chalet'
  | 'bouleau'
  | 'rocher'
  | 'poteau'
  | 'lampadaire'
  | 'abri'
  | 'panneau'
  | 'borne'
  | 'maison'
  | 'portique';

/** Un objet du bord : où, quelle largeur (en demi-largeurs de route), s'il arrête la voiture. */
export interface ObjetDuBord {
  z: number;
  x: number;
  type: TypeDeBord;
  largeur: number;
  dur: boolean;
}

export type TypeDeDanger = 'tronc' | 'congere' | 'plaque' | 'chasse-neige';

/** Un danger sur la route : un tronc, une congère (ils arrêtent), une plaque de verglas, le départ d'un chasse-neige. */
export interface Danger {
  type: TypeDeDanger;
  z: number;
  x: number;
  largeur: number;
  /** En mètres (une plaque de verglas est longue ; un tronc, non). */
  longueur: number;
}

/** Un passage posé dans le tracé, en mètres. */
export interface PassagePose {
  type: TypeDePassage;
  debut: number;
  fin: number;
  droit: boolean;
}

/** Le tracé d'une étape. */
export interface Trace {
  etape: number;
  reglages: ReglagesDEtape;
  /** En mètres. */
  longueur: number;
  troncons: number;
  /** La courbure de chaque tronçon, de −1 (à gauche) à 1 (à droite). */
  courbure: Float32Array;
  /** L'altitude au début de chaque tronçon, en mètres (un de plus que de tronçons). */
  altitude: Float32Array;
  passages: readonly PassagePose[];
  /** Les points de contrôle, en mètres, croissants ; le dernier est au bout de l'étape. */
  controles: readonly number[];
  /** Les objets du bord, rangés par distance. */
  bord: readonly ObjetDuBord[];
  /** Les dangers, rangés par distance. */
  dangers: readonly Danger[];
  /** Ce qui a été posé, pour les tests : les virages (début, fin en tronçons, courbure), les côtes. */
  virages: readonly { debut: number; fin: number; courbure: number }[];
  cotes: readonly { debut: number; fin: number; hauteur: number }[];
}

/** Les usages du hasard : chacun a sa suite, pour qu'un réglage changé ne bouscule pas les autres. */
const USAGE = { virages: 1, cotes: 2, controles: 3, bord: 4, dangers: 5 } as const;

/** Une rampe douce, de 0 à 1. */
function douce(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

/** Les intervalles [début, fin[ en tronçons, triés et fondus. */
type Intervalles = [number, number][];

function libre(occupe: Intervalles, a: number, b: number): boolean {
  for (const [d, f] of occupe) if (a < f && b > d) return false;
  return true;
}

/**
 * Pose `nombre` morceaux de longueurs tirées dans [0, n[, sans toucher `occupe` (agrandi de `ecart`).
 * Les morceaux se posent l'un après l'autre, l'écart entre deux tiré autour de la place qui reste.
 * Rend les morceaux posés [début, fin[.
 */
function poser(n: number, nombre: number, occupe: Intervalles, longueurs: number[], ecart: number, h: () => number): Intervalles {
  const poses: Intervalles = [];
  const bloque = (a: number, b: number) => !libre(occupe, a - ecart, b + ecart) || !libre(poses, a - ecart, b + ecart);
  const placeLibre = (depuis: number) => {
    let total = 0;
    for (let i = depuis; i < n; i++) if (libre(occupe, i, i + 1)) total++;
    return total;
  };
  let z = DROIT_AUX_BOUTS;
  for (let k = 0; k < nombre; k++) {
    let l = longueurs[k];
    const reste = longueurs.slice(k).reduce((s, v) => s + v, 0);
    const marge = Math.max(0, placeLibre(z) - DROIT_AUX_BOUTS - reste);
    const moyen = marge / (nombre - k + 1);
    z += Math.round(moyen * (0.3 + 1.4 * h()));
    // Avance jusqu'à une place libre.
    let essais = 0;
    while (bloque(z, z + l) && z + l < n - DROIT_AUX_BOUTS) {
      z++;
      essais++;
      if (essais > n) break;
    }
    // Plus de place devant : on raccourcit, puis on cherche depuis le début.
    while (z + l > n - DROIT_AUX_BOUTS && l > 2 * RAMPE + 10) l -= 5;
    if (z + l > n - DROIT_AUX_BOUTS || bloque(z, z + l)) {
      let trouve = -1;
      for (let a = DROIT_AUX_BOUTS; a + l <= n - DROIT_AUX_BOUTS; a++)
        if (!bloque(a, a + l)) {
          trouve = a;
          break;
        }
      if (trouve < 0) continue;
      z = trouve;
    }
    poses.push([z, z + l]);
    z += l;
  }
  return poses.sort((a, b) => a[0] - b[0]);
}

/** Le tracé de l'étape `etape` pour cette graine. */
export function tracer(graine: number, etape: number): Trace {
  const r = ETAPES[etape];
  const n = Math.round(r.longueur / TRONCON);
  const longueur = n * TRONCON;

  // Les passages imposés, en tronçons.
  const passages: PassagePose[] = r.imposes.map((p) => {
    const debut = Math.round((p.a * longueur) / TRONCON) * TRONCON;
    const fin = p.longueur > 0 ? Math.min(longueur - DROIT_AUX_BOUTS * TRONCON, debut + p.longueur) : longueur;
    return { type: p.type, debut, fin, droit: p.droit };
  });
  const enTroncons = (p: PassagePose): [number, number] => [Math.floor(p.debut / TRONCON), Math.ceil(p.fin / TRONCON)];
  const droits: Intervalles = passages.filter((p) => p.droit).map(enTroncons);
  const tous: Intervalles = passages.map(enTroncons);

  // Les virages.
  const hv = generateur(melange(graine, etape, USAGE.virages));
  const courbure = new Float32Array(n);
  const nv = r.virages.nombre;
  const placeV = n - 2 * DROIT_AUX_BOUTS - droits.reduce((s, [a, b]) => s + b - a, 0);
  const longueursV = Array.from({ length: nv }, () => Math.max(2 * RAMPE + 20, Math.min(160, Math.round((placeV / nv) * (0.35 + 0.3 * hv())))));
  const posesV = poser(n, nv, droits, longueursV, ECART_MIN, hv);
  const virages: { debut: number; fin: number; courbure: number }[] = [];
  let signe = hv() < 0.5 ? -1 : 1;
  for (const [a, b] of posesV) {
    // Souvent l'inverse du précédent : des lacets.
    if (hv() < 0.65) signe = -signe;
    const c = signe * Math.min(1, 0.25 + 0.75 * r.virages.serre * (0.5 + 0.5 * hv()));
    for (let i = a; i < b; i++) {
      const t = Math.min(i - a + 1, b - i) / RAMPE;
      courbure[i] = c * douce(t);
    }
    virages.push({ debut: a, fin: b, courbure: c });
  }

  // Les côtes : des bosses (une côte cache la suite), parfois un creux.
  const hc = generateur(melange(graine, etape, USAGE.cotes));
  const altitude = new Float32Array(n + 1);
  const nc = r.cotes.nombre;
  const placeC = n - 2 * DROIT_AUX_BOUTS - tous.reduce((s, [a, b]) => s + b - a, 0);
  const longueursC = Array.from({ length: nc }, () => Math.max(60, Math.min(260, Math.round((placeC / nc) * (0.4 + 0.3 * hc())))));
  const posesC = poser(n, nc, tous, longueursC, 0, hc);
  const cotes: { debut: number; fin: number; hauteur: number }[] = [];
  for (let i = 0; i <= n; i++) altitude[i] = r.pente * i * TRONCON;
  for (const [a, b] of posesC) {
    const hauteur = (hc() < 0.8 ? 1 : -0.6) * r.cotes.hauteur * (0.6 + 0.4 * hc());
    for (let i = a; i <= b; i++) altitude[i] += (hauteur * (1 - Math.cos((2 * Math.PI * (i - a)) / (b - a)))) / 2;
    cotes.push({ debut: a, fin: b, hauteur });
  }
  // À plat dans les passages tout droits et dans le tunnel : l'altitude y reste celle de l'entrée.
  for (const p of passages)
    if (p.droit || p.type === 'tunnel') {
      const [a, b] = enTroncons(p);
      const avant = altitude[a];
      const apres = altitude[Math.min(n, b)];
      for (let i = a; i <= Math.min(n, b); i++) altitude[i] = avant + ((apres - avant) * (i - a)) / Math.max(1, b - a);
    }

  // Les points de contrôle : réguliers, un peu bousculés, jamais dans un passage ; le dernier au bout (à la dernière étape,
  // un peu avant : la fin se joue après lui).
  // On les répartit sur la route « sans les passages », puis on remet les passages : l'ordre et l'écart tiennent.
  const hk = generateur(melange(graine, etape, USAGE.controles));
  const interdits = passages.map((p) => [p.debut - 30, p.fin + 30] as const).sort((a, b) => a[0] - b[0]);
  const permis: [number, number][] = [];
  let depuis = 0;
  for (const [a, b] of interdits) {
    if (a > depuis) permis.push([depuis, Math.min(a, longueur)]);
    depuis = Math.max(depuis, b);
  }
  if (depuis < longueur) permis.push([depuis, longueur]);
  const totalPermis = permis.reduce((s, [a, b]) => s + b - a, 0);
  const versZ = (u: number) => {
    for (const [a, b] of permis) {
      if (u <= b - a) return a + u;
      u -= b - a;
    }
    return longueur;
  };
  const controles: number[] = [];
  for (let k = 1; k < r.controles; k++) {
    const u = ((k + (hk() - 0.5) * 0.4) * totalPermis) / r.controles;
    controles.push(Math.round(versZ(u) / TRONCON) * TRONCON);
  }
  controles.push(etape === ETAPES.length - 1 ? longueur - APRES_LE_DERNIER_CONTROLE : longueur);

  const dans = (z: number) => passages.find((p) => z >= p.debut && z < p.fin);

  // Les dangers : jamais dans un passage, ni au départ, ni sur un point de contrôle.
  const hd = generateur(melange(graine, etape, USAGE.dangers));
  const dangers: Danger[] = [];
  const zLibre = (z: number, l: number) =>
    z > 150 &&
    z + l < longueur - 60 &&
    !passages.some((p) => z + l > p.debut - 40 && z < p.fin + 40) &&
    !controles.some((k) => Math.abs(k - z) < 40) &&
    !dangers.some((d) => d.type !== 'chasse-neige' && z + l > d.z - 60 && z < d.z + d.longueur + 60);
  const tirerZ = (l: number) => {
    for (let essai = 0; essai < 200; essai++) {
      const z = Math.round((150 + hd() * (longueur - 260)) / TRONCON) * TRONCON;
      if (zLibre(z, l)) return z;
    }
    return -1;
  };
  for (let i = 0; i < r.dangers.troncs; i++) {
    // Un tronc couvre une moitié de la route : on passe par l'autre.
    const z = tirerZ(3);
    if (z >= 0) dangers.push({ type: 'tronc', z, x: hd() < 0.5 ? -0.5 : 0.5, largeur: 0.75, longueur: 3 });
  }
  for (let i = 0; i < r.dangers.congeres; i++) {
    const z = tirerZ(3);
    if (z >= 0) dangers.push({ type: 'congere', z, x: (hd() < 0.5 ? -1 : 1) * (0.62 + 0.15 * hd()), largeur: 0.45, longueur: 3 });
  }
  for (let i = 0; i < r.dangers.plaques; i++) {
    const l = Math.round((20 + 25 * hd()) / TRONCON) * TRONCON;
    const z = tirerZ(l);
    if (z >= 0) dangers.push({ type: 'plaque', z, x: (hd() - 0.5) * 0.8, largeur: 1.0 + 0.6 * hd(), longueur: l });
  }
  for (let i = 0; i < r.dangers.chasseNeige; i++) {
    const z = Math.round(((i + 0.3 + 0.4 * hd()) * longueur) / (r.dangers.chasseNeige + 0.5) / TRONCON) * TRONCON;
    dangers.push({ type: 'chasse-neige', z: Math.max(300, z), x: 0.45, largeur: 0.7, longueur: 8 });
  }
  dangers.sort((a, b) => a.z - b.z);

  let bord = poserLeBord(r, n, virages, controles, dans, generateur(melange(graine, etape, USAGE.bord)));
  // Au bout de la dernière étape, la grande maison a la place pour elle : pas d'autre maison, pas de lampadaire contre elle.
  if (etape === ETAPES.length - 1) {
    const zMaison = longueur - LA_GRANDE_MAISON.avantLeBout;
    bord = bord.filter((o) => !(o.x > 0 && (o.type === 'maison' || o.type === 'lampadaire' || o.type === 'abri') && Math.abs(o.z - zMaison) < 30));
  }

  return { etape, reglages: r, longueur, troncons: n, courbure, altitude, passages, controles, bord, dangers, virages, cotes };
}

/** La largeur et la dureté de chaque objet du bord (en demi-largeurs de route : 1 vaut 4 mètres). */
export const OBJETS: Readonly<Record<TypeDeBord, { largeur: number; dur: boolean }>> = {
  sapin: { largeur: 0.35, dur: true },
  'petit-sapin': { largeur: 0.22, dur: true },
  piquet: { largeur: 0.05, dur: false },
  'panneau-virage': { largeur: 0.16, dur: true },
  chalet: { largeur: 1.9, dur: true },
  bouleau: { largeur: 0.15, dur: true },
  rocher: { largeur: 0.48, dur: true },
  poteau: { largeur: 0.1, dur: true },
  lampadaire: { largeur: 0.1, dur: true },
  abri: { largeur: 0.7, dur: true },
  panneau: { largeur: 0.16, dur: true },
  borne: { largeur: 0.12, dur: true },
  maison: { largeur: 2.2, dur: true },
  portique: { largeur: 0.25, dur: true },
};

/** Ce qui pousse au bord, selon le décor : pour chaque type, sa chance par tronçon et de chaque côté, et sa distance au milieu. */
const FLORE: Readonly<Record<Decor, readonly { type: TypeDeBord; chance: number; x: [number, number] }[]>> = {
  foret: [
    { type: 'sapin', chance: 0.28, x: [1.5, 3.4] },
    { type: 'petit-sapin', chance: 0.12, x: [1.3, 2.2] },
    { type: 'sapin', chance: 0.25, x: [3.4, 6] },
    { type: 'chalet', chance: 0.004, x: [4.5, 6] },
  ],
  cretes: [
    { type: 'rocher', chance: 0.05, x: [1.4, 3] },
    { type: 'sapin', chance: 0.06, x: [1.6, 4] },
    { type: 'poteau', chance: 0.03, x: [1.6, 1.8] },
    { type: 'petit-sapin', chance: 0.05, x: [1.4, 3] },
  ],
  collines: [
    { type: 'bouleau', chance: 0.06, x: [1.4, 3.5] },
    { type: 'sapin', chance: 0.04, x: [2, 5] },
    { type: 'poteau', chance: 0.035, x: [1.6, 1.8] },
    { type: 'borne', chance: 0.012, x: [1.25, 1.3] },
  ],
  plateau: [
    { type: 'poteau', chance: 0.04, x: [1.7, 1.9] },
    { type: 'rocher', chance: 0.025, x: [1.5, 4] },
    { type: 'bouleau', chance: 0.015, x: [2, 5] },
  ],
  vallee: [
    { type: 'bouleau', chance: 0.05, x: [1.5, 3.5] },
    { type: 'sapin', chance: 0.03, x: [2, 5] },
    { type: 'poteau', chance: 0.03, x: [1.6, 1.8] },
    { type: 'borne', chance: 0.012, x: [1.25, 1.3] },
    { type: 'maison', chance: 0.006, x: [3.5, 5.5] },
  ],
};

function poserLeBord(
  r: ReglagesDEtape,
  n: number,
  virages: readonly { debut: number; fin: number; courbure: number }[],
  controles: readonly number[],
  dans: (z: number) => PassagePose | undefined,
  h: () => number,
): ObjetDuBord[] {
  const bord: ObjetDuBord[] = [];
  const mettre = (z: number, x: number, type: TypeDeBord) => bord.push({ z, x, type, ...OBJETS[type] });
  for (let i = 0; i < n; i++) {
    const z = i * TRONCON;
    const p = dans(z);
    // Les piquets à neige, en rythme, au ras de la route : ce sont eux qui font sentir la vitesse sur les côtés.
    if (!p || p.type === 'village' || p.type === 'saarburg') {
      if (i % 12 === 0) {
        mettre(z, -1.15, 'piquet');
        mettre(z, 1.15, 'piquet');
      }
    }
    if (p) {
      if (p.type === 'village' || p.type === 'saarburg') {
        // Le village : des maisons serrées, des lampadaires, un abri de bus.
        if (i % 9 === 0) mettre(z, (i % 18 === 0 ? -1 : 1) * (3 + h()), 'maison');
        if (i % 14 === 0) mettre(z, (i % 28 === 0 ? -1 : 1) * 1.35, 'lampadaire');
        if (i % 90 === 45) mettre(z, 1.6, 'abri');
      }
      // Le tunnel, le pont, le passage à niveau ont leur propre décor (dessiné à part).
      continue;
    }
    for (const f of FLORE[r.decor])
      for (const cote of [-1, 1]) {
        if (h() >= f.chance) continue;
        const x = cote * (f.x[0] + (f.x[1] - f.x[0]) * h());
        mettre(z, x, f.type);
      }
  }
  // Un panneau avant chaque virage, à l'extérieur : trente mètres avant.
  for (const v of virages) {
    const z = Math.max(0, (v.debut - 10) * TRONCON);
    if (!dans(z)) mettre(z, v.courbure > 0 ? -1.4 : 1.4, 'panneau-virage');
  }
  // Le portique de chaque point de contrôle (sauf le dernier, au bout : il a le sien, le même).
  for (const k of controles) {
    mettre(k, -1.25, 'portique');
    mettre(k, 1.25, 'portique');
  }
  return bord.sort((a, b) => a.z - b.z || a.x - b.x);
}

/** Les tracés déjà tirés : un tracé ne change jamais pour une graine et une étape. */
const memoire = new Map<string, Trace>();

/** Le tracé d'une étape, tiré une seule fois. */
export function traceDe(graine: number, etape: number): Trace {
  const cle = `${graine}:${etape}`;
  let t = memoire.get(cle);
  if (!t) {
    if (memoire.size > 20) memoire.clear();
    t = tracer(graine, etape);
    memoire.set(cle, t);
  }
  return t;
}

/** Le numéro du tronçon à la distance z (bornée au tracé). */
export function tronconA(t: Trace, z: number): number {
  return Math.max(0, Math.min(t.troncons - 1, Math.floor(z / TRONCON)));
}

/** La courbure à la distance z. */
export function courbureA(t: Trace, z: number): number {
  return t.courbure[tronconA(t, z)];
}

/** L'altitude à la distance z, mêlée entre les deux bouts du tronçon. */
export function altitudeA(t: Trace, z: number): number {
  const zz = Math.max(0, Math.min(t.longueur, z));
  const i = Math.min(t.troncons - 1, Math.floor(zz / TRONCON));
  const f = zz / TRONCON - i;
  return t.altitude[i] * (1 - f) + t.altitude[i + 1] * f;
}

/** La pente à la distance z (montée positive). */
export function penteA(t: Trace, z: number): number {
  const i = tronconA(t, z);
  return (t.altitude[i + 1] - t.altitude[i]) / TRONCON;
}

/** Le passage où l'on est à la distance z, s'il y en a un. */
export function passageA(t: Trace, z: number): PassagePose | undefined {
  return t.passages.find((p) => z >= p.debut && z < p.fin);
}

/** L'indice du premier élément d'une liste rangée par z dont le z est au moins `z` (recherche par moitiés). */
export function premierApres<T extends { z: number }>(liste: readonly T[], z: number): number {
  let a = 0;
  let b = liste.length;
  while (a < b) {
    const m = (a + b) >> 1;
    if (liste[m].z < z) a = m + 1;
    else b = m;
  }
  return a;
}
