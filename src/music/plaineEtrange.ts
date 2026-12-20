import type { ModSong } from '../audio/mod/format.ts';
import type { Instrument } from '../audio/mod/instruments.ts';
import { SongBuilder } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import { sotb } from '../audio/mod/sotb.ts';
import { LIGNES_PAR_MESURE, MOTIFS_NUIT } from '../plaine/musique.ts';
import type { NoteReelle } from './plaine.ts';
import { CITATION_ROUTE_A, CITATION_ROUTE_B, CITATION_ROUTE_BOITE, CITATION_ROUTE_SUITE, PONT_LUNE, Partition, ecriteSur, hauteurReelle } from './plaine.ts';
import { accordEchantillonne, raccourci } from './route.ts';
import { accorder } from './ville.ts';

/**
 * « La plaine, la nuit étrange » : une autre couleur pour la nuit de la plaine, à comparer à la première (src/music/plaine.ts).
 * Demandée par Mathieu le 20 décembre 2026 : un croisement entre Shadow of the Beast et l'Étrange Noël de Monsieur Jack.
 * On reprend des couleurs, jamais des airs : la valse lente, le chœur, le célesta, les pincements, le tuba,
 * les notes de travers (sol dièse, accords diminués et augmentés, la basse qui descend demi-ton par demi-ton) ;
 * et, de Shadow of the Beast, ses sons seuls (avec autorisation) : la basse profonde, la nappe du château, la flûte de l'arbre,
 * le grand tambour et le tom.
 * De l'étrange qui fait sourire, jamais qui fait peur : tout reste doux, une berceuse qui danse.
 *
 * Même tempo, même mesure, même durée que la première nuit (24 motifs de 24 lignes, 115,2 s, 6/8 à 75 noires par minute) :
 * l'écran peut jouer l'une ou l'autre sans rien changer d'autre. Le même plan, aux mêmes minutages :
 *
 *   mesures  1 à  8  (0:00)   la boîte à musique déréglée : la basse descend (la, sol dièse, sol, fa dièse, fa, mi),
 *                              la nappe du château tient la mineur au-dessus ;
 *   mesures  9 à 16  (0:19)   la valse des flocons : basse profonde et tuba, marimba pincé, chœur, un air neuf au célesta ;
 *   mesures 17 à 24  (0:38)   l'air de la route en berceuse, à la flûte de Pan, sur la valse ;
 *   mesures 25 à 28  (0:58)   la boîte à musique seule chante la suite, jusqu'à un accord augmenté ;
 *   mesures 29 à 32  (1:07)   le célesta finit la phrase (sol 7, mi majeur, mi mineur) ;
 *   mesures 33 à 40  (1:17)   la grande lune, le cœur Shadow of the Beast : basse tenue, nappe, tambour et tom, la flûte de l'arbre ;
 *   mesures 41 à 48  (1:36)   le retour : la valse, l'air de la route (sa deuxième moitié) ; la boîte à musique relance la boucle.
 *
 * Les quatre voies (docs/composer.md : deux à gauche, deux à droite) :
 *   1. (gauche) la basse : la basse profonde sur le premier temps, le tuba sur le quatrième ; tient les commandes ;
 *   2. (droite) la nappe : le château de Shadow of the Beast, ou le chœur en accords échantillonnés ;
 *   3. (droite) les pincements du marimba sur les temps faibles, la boîte à musique, les tambours de la lune ;
 *   4. (gauche) le chant : célesta, flûte de Pan, boîte à musique, flûte de l'arbre ; la cloche du début.
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE_NUIT_ETRANGE = 'plaine, nuit etrange';

const BASSE = 0;
const NAPPE = 1;
const DROITE = 2;
const CHANT = 3;

/** Hauteur MIDI jouée sur C-2 par chaque son (mesurée : docs/composer.md, « La hauteur des sons »). */
const SUR_C2 = {
  basse: 21,
  tuba: 48,
  chateau: 57,
  choeur: 48,
  celesta: 60,
  marimba: 60,
  boite: 72,
  flute: 72,
  arbre: 57,
  tambour: 21,
  tom: 42,
  cloche: 56,
} as const;

/** Volumes d'instrument (0 à 64) ; les nuances se donnent note par note (effet C), sauf la basse profonde. */
const VOLUMES = {
  basse: 40,
  tuba: 36,
  chateau: 40,
  choeur: 40,
  celesta: 44,
  marimba: 40,
  boite: 46,
  flute: 44,
  arbre: 42,
  tambour: 44,
  tom: 40,
  cloche: 36,
} as const;

type Couleur = 'mineur' | 'majeur' | 'diminue' | 'augmente';

/** Ce que joue chaque voie de l'accompagnement sur un accord de la valse. */
interface AccordDeLaValse {
  /** La basse profonde, sur le premier temps. */
  fond: string;
  /** Le tuba, sur le quatrième temps : la quinte, en dessous du chœur. */
  pom: string;
  /** Les deux notes pincées du marimba, sur les temps faibles. */
  pince: readonly [string, string];
  /** Le chœur : sa couleur et la note du bas de l'accord. */
  choeur: readonly [Couleur, string];
}

const ACCORDS = {
  Am: { fond: 'A1', pom: 'E2', pince: ['C4', 'E4'], choeur: ['mineur', 'A2'] },
  Dm: { fond: 'D2', pom: 'A2', pince: ['D4', 'F4'], choeur: ['mineur', 'D3'] },
  E: { fond: 'E1', pom: 'B2', pince: ['G#3', 'B3'], choeur: ['majeur', 'E3'] },
  E7: { fond: 'E1', pom: 'B2', pince: ['G#3', 'D4'], choeur: ['majeur', 'E3'] },
  Eaug: { fond: 'E1', pom: 'C3', pince: ['G#3', 'C4'], choeur: ['augmente', 'E3'] },
  Em: { fond: 'E1', pom: 'B2', pince: ['G3', 'B3'], choeur: ['mineur', 'E3'] },
  F: { fond: 'F1', pom: 'C3', pince: ['A3', 'C4'], choeur: ['majeur', 'F3'] },
  Fmaj7: { fond: 'F1', pom: 'C3', pince: ['A3', 'E4'], choeur: ['mineur', 'A2'] },
  C: { fond: 'C2', pom: 'G2', pince: ['E4', 'G4'], choeur: ['majeur', 'C3'] },
  G: { fond: 'G1', pom: 'D2', pince: ['B3', 'D4'], choeur: ['majeur', 'G2'] },
  G7: { fond: 'G1', pom: 'D2', pince: ['B3', 'F4'], choeur: ['majeur', 'G2'] },
  Bdim: { fond: 'B1', pom: 'F2', pince: ['B3', 'F4'], choeur: ['diminue', 'B2'] },
} as const satisfies Record<string, AccordDeLaValse>;

/** Les accords des mesures qui dansent : une mesure (12 lignes) chacun, `null` où la valse se tait. */
export const PLAN_ETRANGE: readonly (AccordDeLaValse | null)[] = [
  // I. La boîte à musique déréglée (mesures 0 à 7) : pas de valse.
  null, null, null, null, null, null, null, null,
  // II. La valse des flocons (mesures 8 à 15).
  ACCORDS.Am, ACCORDS.Am, ACCORDS.Dm, ACCORDS.E7, ACCORDS.F, ACCORDS.Dm, ACCORDS.Bdim, ACCORDS.E7,
  // III. L'air de la route (mesures 16 à 23).
  ACCORDS.Am, ACCORDS.Am, ACCORDS.F, ACCORDS.F, ACCORDS.C, ACCORDS.C, ACCORDS.G, ACCORDS.G7,
  // La boîte à musique seule, jusqu'à l'accord augmenté (mesures 24 à 27), puis le célesta (28 à 31).
  ACCORDS.Am, ACCORDS.Am, ACCORDS.Dm, ACCORDS.Eaug, ACCORDS.Dm, ACCORDS.G7, ACCORDS.E, ACCORDS.Em,
  // IV. La grande lune (mesures 32 à 39) : pas de valse.
  null, null, null, null, null, null, null, null,
  // V. Le retour (mesures 40 à 46), puis la boîte à musique relance la boucle (47).
  ACCORDS.F, ACCORDS.Dm, ACCORDS.Bdim, ACCORDS.C, ACCORDS.Dm, ACCORDS.Am, ACCORDS.E7, null,
];

/** I. La basse qui descend, une note par mesure, tenue (la basse profonde) ; `null` : la note d'avant continue. */
const LAMENTO: readonly (string | null)[] = ['A1', null, 'G#1', 'G1', 'F#1', 'F1', 'E1', null];

/** I. La boîte à musique, six croches par mesure, sur la basse qui descend ; « . » : elle se tait. */
const BOITE_DEREGLEE: readonly (readonly string[])[] = [
  ['E5', 'A5', 'B5', 'C6', 'B5', 'A5'],
  ['E5', 'A5', 'B5', 'E6', 'C6', 'B5'],
  ['E5', 'G#5', 'B5', 'C6', 'B5', 'G#5'],
  ['E5', 'G5', 'A5', 'C6', 'A5', 'G5'],
  ['F#5', 'A5', 'C6', 'E6', 'C6', 'A5'],
  ['F5', 'A5', 'C6', 'E6', 'C6', 'A5'],
  ['E5', 'G#5', 'B5', 'E6', 'B5', 'G#5'],
  ['E5', 'G#5', 'B5', 'D6', '.', '.'],
];

/** V. La boîte à musique qui relance la boucle (mesure 47), comme la première mesure. */
const BOITE_RELANCE: readonly string[] = ['E5', 'A5', 'B5', 'C6', 'B5', 'A5'];

/**
 * II. L'air de la valse des flocons, au célesta (mesures 8 à 15). Composition originale :
 * une broderie de sol dièse autour du la, le fa qui frotte sur mi 7, le triton de si diminué qui monte au sol dièse.
 */
export const VALSE_DES_FLOCONS: readonly NoteReelle[] = [
  ['A4', 2], ['C5', 2], ['E5', 2], ['A5', 6],
  ['G#5', 2], ['A5', 2], ['E5', 2], ['C5', 6],
  ['F5', 2], ['E5', 2], ['F5', 2], ['A5', 6],
  ['G#5', 4], ['F5', 2], ['E5', 2], ['D5', 2], ['B4', 2],
  ['A4', 2], ['C5', 2], ['F5', 2], ['E5', 6],
  ['D5', 2], ['F5', 2], ['D5', 2], ['A4', 6],
  ['B4', 2], ['D5', 2], ['F5', 2], ['G#5', 4], ['F5', 2],
  ['E5', 6], ['G#4', 2], ['B4', 2], ['D5', 2],
];

/** IV. La grande lune : la basse profonde tenue et la nappe du château, par mesure (`null` : on tient). */
const LUNE: readonly (readonly [string | null, string | null])[] = [
  ['F1', 'A3'], [null, null], ['G1', 'E3'], [null, null], ['A1', 'A3'], [null, null], ['E1', 'E3'], ['A1', 'A3'],
];

/** La mesure `m` commence à cette ligne. */
const M = (m: number) => m * LIGNES_PAR_MESURE;

interface SonsEtranges {
  basse: number;
  tuba: number;
  chateau: number;
  choeur: Record<Couleur, number>;
  celesta: number;
  marimba: number;
  boite: number;
  flute: number;
  arbre: number;
  tambour: number;
  tom: number;
  cloche: number;
}

function sonsEtranges(s: SongBuilder): SonsEtranges {
  const voix = echantillon('choeur', 64);
  const choeur = (couleur: Couleur, intervalles: readonly number[]) =>
    s.add(accordEchantillonne(voix, `choeur ${couleur}`, VOLUMES.choeur, intervalles, true, 1.2));
  return {
    basse: s.add(sotb('basse-profonde', VOLUMES.basse)),
    tuba: s.add(disquette('st-02/fatbrass', VOLUMES.tuba)),
    chateau: s.add(sotb('chateau-7', VOLUMES.chateau)),
    choeur: {
      mineur: choeur('mineur', [0, 3, 7]),
      majeur: choeur('majeur', [0, 4, 7]),
      diminue: choeur('diminue', [0, 3, 6]),
      augmente: choeur('augmente', [0, 4, 8]),
    },
    // Le célesta s'éteint vite et sonne deux fois moins fort que la flûte : on le fait sonner plus longtemps (`soutenu`).
    // L'adoucir n'enlève pas ses aigus (essayé : 36 % au-dessus de 2 kHz même coupé à 350 Hz) : ils viennent de la lecture
    // en 8 bits, sans lissage, comme sur l'Amiga. On les dose par le volume.
    celesta: s.add(soutenu(disquette('st-01/Celeste', VOLUMES.celesta), 'celesta')),
    // Un pincement court, comme un pizzicato : le marimba coupé à 0,6 s.
    marimba: s.add(raccourci(disquette('st-01/Marimba', VOLUMES.marimba), 5000)),
    boite: s.add(disquette('st-02/Glockenspiel', VOLUMES.boite)),
    flute: s.add(disquette('st-01/PanFlute', VOLUMES.flute, { boucle: true, avant: 3900 })),
    arbre: s.add(accorder(sotb('arbre-4', VOLUMES.arbre), -12)),
    tambour: s.add(raccourci(sotb('chateau-3', VOLUMES.tambour), 6000)),
    tom: s.add(accorder(sotb('ii-jeu-bis-3', VOLUMES.tom), 27)),
    cloche: s.add(raccourci(accorder(sotb('ii-jeu-bis-8', VOLUMES.cloche), -20), 7000)),
  };
}

/**
 * Le même son, qui tient plus longtemps : sa fin, qui s'éteint, est remontée (jusqu’à deux fois et demie),
 * comme un célesta joué avec la pédale ; puis le tout est porté au plus fort sans saturer.
 */
export function soutenu(inst: Instrument, nom: string): Instrument {
  const { data } = inst;
  const fenetre = 160;
  const enveloppe = new Float32Array(data.length);
  let pic = 1e-9;
  for (let i = 0; i < data.length; i += fenetre) {
    let e = 0;
    const fin = Math.min(data.length, i + fenetre);
    for (let j = i; j < fin; j++) e = Math.max(e, Math.abs(data[j]));
    for (let j = i; j < fin; j++) enveloppe[j] = e;
    pic = Math.max(pic, e);
  }
  const mix = Float32Array.from(data, (v, i) => v * Math.min(2.5, Math.sqrt(pic / Math.max(1, enveloppe[i]))));
  let haut = 1e-9;
  for (const v of mix) haut = Math.max(haut, Math.abs(v));
  // Les dernières 20 ms s'éteignent : pas de clic.
  const fondu = Math.min(mix.length, 160);
  for (let k = 0; k < fondu; k++) mix[mix.length - 1 - k] *= k / fondu;
  return { ...inst, name: nom, data: Int8Array.from(mix, (v) => Math.round((v / haut) * 124)) };
}

/** Une note réelle (« A4 ») écrite pour le son `surC2`. */
const n = (note: string, surC2: number) => ecriteSur(hauteurReelle(note), surC2);

/** Nuance de la boîte à musique en 6/8 : la première croche appuyée, la quatrième un peu, les autres retombent. */
function accent(croche: number, base: number): number {
  if (croche === 0) return base + 6;
  if (croche === 3) return base + 2;
  return base - 3;
}

/** La boîte à musique : six croches dans la mesure `m` (voie de droite). */
function boiteDansLaMesure(p: Partition, ins: SonsEtranges, m: number, notes: readonly string[], base: number): void {
  notes.forEach((note, k) => {
    if (note === '.') {
      if (k === 0 || notes[k - 1] !== '.') p.put(M(m) + 2 * k, DROITE, null, 0, 0xc, 0);
      return;
    }
    p.put(M(m) + 2 * k, DROITE, n(note, SUR_C2.boite), ins.boite, 0xc, accent(k, base));
  });
}

/**
 * La valse sur la mesure `m` : la basse profonde sur le premier temps (sans effet : la voie tient les commandes),
 * le tuba sur le quatrième, le marimba pincé sur les croches 2, 3, 5 et 6.
 */
function valse(p: Partition, ins: SonsEtranges, m: number, a: AccordDeLaValse, pince: number): void {
  const l = M(m);
  p.put(l, BASSE, n(a.fond, SUR_C2.basse), ins.basse);
  p.put(l + 6, BASSE, n(a.pom, SUR_C2.tuba), ins.tuba, 0xc, 0x2c);
  const [bas, haut] = a.pince;
  p.put(l + 2, DROITE, n(bas, SUR_C2.marimba), ins.marimba, 0xc, pince);
  p.put(l + 4, DROITE, n(haut, SUR_C2.marimba), ins.marimba, 0xc, pince - 4);
  p.put(l + 8, DROITE, n(bas, SUR_C2.marimba), ins.marimba, 0xc, pince);
  p.put(l + 10, DROITE, n(haut, SUR_C2.marimba), ins.marimba, 0xc, pince - 4);
}

/**
 * Une note de nappe (château ou chœur) qui part à `depart`, gonfle sur `gonfle` lignes,
 * et respire sur les deux dernières lignes avant la note suivante (`fin`, la ligne où elle s'arrête).
 */
function nappe(p: Partition, ligne: number, note: string, inst: number, depart: number, gonfle: number, fin: number): void {
  p.put(ligne, NAPPE, note, inst, 0xc, depart);
  for (let k = 1; k <= gonfle; k++) p.put(ligne + k, NAPPE, null, 0, 0xa, 0x10);
  p.put(fin - 2, NAPPE, null, 0, 0xa, 0x02);
  p.put(fin - 1, NAPPE, null, 0, 0xa, 0x02);
}

/** Le chœur sur les mesures `de` à `a` (exclue) : un accord à chaque changement, qui gonfle puis respire. */
function choeurDeLaValse(p: Partition, ins: SonsEtranges, de: number, a: number, depart: number): void {
  let m = de;
  while (m < a) {
    const accord = PLAN_ETRANGE[m];
    if (!accord) {
      m++;
      continue;
    }
    let fin = m + 1;
    while (fin < a && PLAN_ETRANGE[fin] && sonDuChoeur(PLAN_ETRANGE[fin]!) === sonDuChoeur(accord)) fin++;
    const [couleur, bas] = accord.choeur;
    nappe(p, M(m), n(bas, SUR_C2.choeur), ins.choeur[couleur], depart, 2, M(fin));
    m = fin;
  }
}

const sonDuChoeur = (a: AccordDeLaValse) => `${a.choeur[0]} ${a.choeur[1]}`;

/** Le grand tambour et le tom de la lune, sur la mesure `m` ; la dernière roule doucement vers le retour. */
function tambours(p: Partition, ins: SonsEtranges, m: number, roule: boolean): void {
  const l = M(m);
  p.put(l, DROITE, n('A1', SUR_C2.tambour), ins.tambour, 0xc, 0x2c);
  if (!roule) {
    p.put(l + 6, DROITE, n('E2', SUR_C2.tom), ins.tom, 0xc, 0x1a);
    p.put(l + 10, DROITE, n('A2', SUR_C2.tom), ins.tom, 0xc, 0x10);
    return;
  }
  // Un roulement qui monte note à note, sans palier, en alternant deux hauteurs (docs/composer.md, « Percussions »).
  [[4, 'A2', 0x12], [6, 'E2', 0x16], [8, 'A2', 0x1a], [10, 'E2', 0x1e]].forEach(([k, note, v]) =>
    p.put(l + (k as number), DROITE, n(note as string, SUR_C2.tom), ins.tom, 0xc, v as number),
  );
}

/** « La plaine, la nuit étrange » (24 motifs, 115,2 s), même plan et même tempo que la première nuit. */
export function plaineNuitEtrange(): ModSong {
  const s = new SongBuilder(TITRE_NUIT_ETRANGE);
  const ins = sonsEtranges(s);
  const p = new Partition(MOTIFS_NUIT);

  // — I (mesures 0 à 7) : la boîte à musique déréglée sur la basse qui descend, la nappe du château au-dessus —
  LAMENTO.forEach((note, m) => {
    if (note) p.put(M(m), BASSE, n(note, SUR_C2.basse), ins.basse);
  });
  nappe(p, M(0), n('A3', SUR_C2.chateau), ins.chateau, 0x12, 3, M(6));
  nappe(p, M(6), n('E3', SUR_C2.chateau), ins.chateau, 0x16, 2, M(8));
  BOITE_DEREGLEE.forEach((notes, m) => boiteDansLaMesure(p, ins, m, notes, 0x22));
  // Deux cloches lointaines : la au début, mi quand la basse arrive en bas.
  p.put(M(0), CHANT, n('A4', SUR_C2.cloche), ins.cloche, 0xc, 0x16);
  p.put(M(6), CHANT, n('E4', SUR_C2.cloche), ins.cloche, 0xc, 0x12);

  // — La valse (mesures 8 à 31, puis 40 à 46) : basse profonde, tuba, marimba ; le chœur au-dessus —
  PLAN_ETRANGE.forEach((accord, m) => {
    if (accord) valse(p, ins, m, accord, m >= 24 && m < 28 ? 0x18 : 0x1e);
  });
  choeurDeLaValse(p, ins, 8, 16, 0x20);
  choeurDeLaValse(p, ins, 16, 32, 0x1a);
  choeurDeLaValse(p, ins, 40, 47, 0x1e);

  // — II (mesures 8 à 15) : l'air de la valse des flocons, au célesta —
  p.chanter(CHANT, ins.celesta, SUR_C2.celesta, VALSE_DES_FLOCONS, M(8), (_note, l) => ((l - M(8)) % LIGNES_PAR_MESURE === 0 ? 0x30 : 0x2a));

  // — III (mesures 16 à 23) : l'air de la route en berceuse, à la flûte de Pan —
  p.chanter(CHANT, ins.flute, SUR_C2.flute, CITATION_ROUTE_A, M(16), 0x28, 0x23);
  // (mesures 24 à 27) : la boîte à musique seule chante la suite, doucement dans l'aigu extrême.
  p.chanter(CHANT, ins.boite, SUR_C2.boite, CITATION_ROUTE_BOITE, M(24), (note) => (hauteurReelle(note) >= 92 ? 0x25 : 0x2d));
  // (mesures 28 à 31) : le célesta finit la phrase.
  p.chanter(CHANT, ins.celesta, SUR_C2.celesta, CITATION_ROUTE_SUITE, M(28), (_note, l) => ((l - M(28)) % LIGNES_PAR_MESURE === 0 ? 0x2e : 0x28));

  // — IV (mesures 32 à 39) : la grande lune, le cœur Shadow of the Beast —
  LUNE.forEach(([basse, haut], k) => {
    const m = 32 + k;
    if (basse) p.put(M(m), BASSE, n(basse, SUR_C2.basse), ins.basse);
    if (haut) {
      let fin = k + 1;
      while (fin < LUNE.length && !LUNE[fin][1]) fin++;
      nappe(p, M(m), n(haut, SUR_C2.chateau), ins.chateau, 0x1a, 3, M(32 + fin));
    }
    tambours(p, ins, m, k === LUNE.length - 1);
  });
  p.chanter(CHANT, ins.arbre, SUR_C2.arbre, PONT_LUNE, M(32), 0x26, 0x22);

  // — V (mesures 40 à 47) : le retour, l'air de la route (sa deuxième moitié) à la flûte de Pan —
  p.chanter(CHANT, ins.flute, SUR_C2.flute, CITATION_ROUTE_B, M(40), 0x25, 0x23);
  // La dernière mesure : la basse profonde tenue, la nappe du château revient, la boîte à musique relance la boucle.
  p.put(M(47), BASSE, n('A1', SUR_C2.basse), ins.basse);
  nappe(p, M(47), n('A3', SUR_C2.chateau), ins.chateau, 0x10, 3, M(48));
  boiteDansLaMesure(p, ins, 47, BOITE_RELANCE, 0x1e);

  p.commandes();
  s.patterns.push(...p.motifs.map((motif) => motif.cells));
  s.order = p.motifs.map((_, i) => i);
  s.restart = 0;
  return s.build();
}

