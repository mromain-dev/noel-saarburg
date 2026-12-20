import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { sotb } from '../audio/mod/sotb.ts';
import { LIGNES_PAR_MOTIF, MOTIFS_AUBE, MOTIFS_NUIT, TEMPO } from '../plaine/musique.ts';
import { accordEchantillonne } from './route.ts';
import { accorder } from './ville.ts';

/**
 * Les deux musiques de la plaine (docs/plaine.md) :
 * - « la plaine, la nuit » : berceuse lente et étrange en la mineur modal (24 motifs de 24 lignes = 115,2 s),
 *   entre boîte à musique, nappes graves de Shadow of the Beast, flûte de Pan et flûte fantomatique ;
 *   elle cite l'air de la route (AIR_A et AIR_B de src/music/route.ts) ralenti de moitié en 6/8.
 * - « la plaine, l'aube » : ouverture lumineuse en do majeur (8 motifs de 24 lignes = 38,4 s) quand le jour
 *   se lève sur le chalet et que le dinosaure se couche autour de la capsule.
 *
 * À 6/8, 75 noires par minute (vitesse 6) : une ligne dure 0,2 s, une mesure de 6 croches vaut 12 lignes (2,4 s),
 * un motif de deux mesures 24 lignes (4,8 s, arrêté par D00 à la 24e ligne).
 *
 * Les quatre voies (docs/composer.md : deux à gauche, deux à droite) :
 *   1. (gauche) la basse profonde (sotb/basse-profonde) ; tient les commandes (tempo, filtre E01, D00) ;
 *   2. (droite) la nappe (sotb/chateau-7 pour les mineurs/7e maj ; cordes majeures de sotb/ii-jeu-bis-1 à l'aube) ;
 *   3. (droite) la boîte à musique (st-02/Glockenspiel), l'écho des flûtes, la cloche lointaine (sotb/ii-jeu-bis-8) ;
 *   4. (gauche) le chant : flûte de Pan (st-01/PanFlute), flûte douce (sotb/arbre-4), boîte à musique en solo.
 *
 * Le filtre « LED » de l'Amiga reste éteint (E01) pour garder le cristal du peigne de boîte à musique.
 * Tous les sons de Shadow of the Beast sont utilisés seuls (avec autorisation), jamais leurs mélodies.
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE_NUIT = 'la plaine, la nuit';
export const TITRE_AUBE = 'la plaine, l aube';

/** Une note écrite en notation réelle (« A4 », « C6 », ou « . » pour couper) et sa durée en lignes. */
export type NoteReelle = readonly [string, number];

/** Les voies. */
const BASSE = 0;
const NAPPE = 1;
const DROITE = 2;
const GAUCHE = 3;

const NOMS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Hauteur MIDI d'une note réelle (« A4 » = 69). */
export function hauteurReelle(note: string): number {
  const m = /^([A-G]#?)(-?\d)$/.exec(note);
  if (!m) throw new Error(`Note illisible : ${note}`);
  return NOMS.indexOf(m[1]) + 12 * (Number(m[2]) + 1);
}

/**
 * Note ProTracker à écrire pour entendre la hauteur MIDI `h` sur un instrument dont la hauteur sur `C-2`
 * (rang 12) vaut `midiSurC2`.
 */
export function ecriteSur(h: number, midiSurC2: number): string {
  const i = h - midiSurC2 + 12;
  if (i < 0 || i > 35) throw new Error(`Note hors tessiture ProTracker : MIDI ${h} (ref ${midiSurC2})`);
  const nom = NOMS[i % 12];
  return nom.length === 1 ? `${nom}-${1 + Math.floor(i / 12)}` : `${nom}${1 + Math.floor(i / 12)}`;
}

/**
 * Hauteurs MIDI jouées sur `C-2` (8287 Hz), mesurées par transformée fine et alignées :
 * - basse-profonde : la 0 (-8 c)
 * - chateau-7 : accord Am (la 3 en haut)
 * - cordes majeures (ii-jeu-bis-1 réaccordée -26 c) : accord ré 3 majeur (-6 c)
 * - PanFlute / Glockenspiel : do 5 (-12 c / -6 c)
 * - arbre-4 réaccordée -12 c : la 3 (-6 c)
 * - ii-jeu-bis-8 réaccordée -20 c : sol# 3 (-6 c)
 */
const MIDI_C2 = {
  basse: 21,
  nappeAm: 57,
  cordesMaj: 50,
  panFlute: 72,
  boite: 72,
  arbre: 57,
  cloche: 56,
} as const;

/** Accords disponibles : note de basse réelle et accord de nappe (sur `chateau-7` en mineur, ou `cordes-maj` à l'aube). */
export interface AccordDeLaPlaine {
  nom: string;
  basse: string;
  nappe: string;
  majeure?: boolean;
}

const ACCORDS_PLAN = {
  Am: { nom: 'Am', basse: 'A1', nappe: 'A3' },
  Am9: { nom: 'Am9', basse: 'A1', nappe: 'A3' },
  Fmaj7: { nom: 'Fmaj7', basse: 'F1', nappe: 'A3' },
  'Fmaj7#11': { nom: 'Fmaj7#11', basse: 'F1', nappe: 'E3' },
  Dm9: { nom: 'Dm9', basse: 'D2', nappe: 'D3' },
  Dm9_Am: { nom: 'Dm9', basse: 'D2', nappe: 'A3' },
  Em7: { nom: 'Em7', basse: 'E1', nappe: 'E3' },
  G6: { nom: 'G6', basse: 'G1', nappe: 'E3' },
  Cmaj7: { nom: 'Cmaj7', basse: 'C2', nappe: 'E3' },
  C: { nom: 'C', basse: 'C2', nappe: 'C3', majeure: true },
  F: { nom: 'F', basse: 'F1', nappe: 'F3', majeure: true },
  G: { nom: 'G', basse: 'G1', nappe: 'G3', majeure: true },
} as const satisfies Record<string, AccordDeLaPlaine>;

/** Les 24 motifs de « la plaine, la nuit » (115,2 s) : uniquement des touches blanches (la mineur modal). */
export const PLAN_NUIT: readonly AccordDeLaPlaine[] = [
  // I. La boîte à musique sous la neige (0:00 -> 0:19,2)
  ACCORDS_PLAN.Am9, ACCORDS_PLAN.Fmaj7, ACCORDS_PLAN.Dm9, ACCORDS_PLAN.Em7,
  // II. Le chant de la plaine (0:19,2 -> 0:38,4)
  ACCORDS_PLAN.Am, ACCORDS_PLAN.Fmaj7, ACCORDS_PLAN.G6, ACCORDS_PLAN.Em7,
  // IIIa. La berceuse de la route, 1re moitié (0:38,4 -> 0:57,6)
  ACCORDS_PLAN.Am, ACCORDS_PLAN.Fmaj7, ACCORDS_PLAN.Cmaj7, ACCORDS_PLAN.G6,
  // IIIb. La berceuse de la route, 2e moitié (0:57,6 -> 1:16,8)
  ACCORDS_PLAN.Am, ACCORDS_PLAN.Fmaj7, ACCORDS_PLAN.Dm9, ACCORDS_PLAN.Em7,
  // IV. La grande lune / l'étrange, cœur Shadow of the Beast (1:16,8 -> 1:36,0)
  ACCORDS_PLAN['Fmaj7#11'], ACCORDS_PLAN.Cmaj7, ACCORDS_PLAN.Dm9_Am, ACCORDS_PLAN.Am,
  // V. Le retour apaisé (1:36,0 -> 1:55,2)
  ACCORDS_PLAN.Fmaj7, ACCORDS_PLAN.G6, ACCORDS_PLAN.Dm9, ACCORDS_PLAN.Am,
];

/** Les 8 motifs de « la plaine, l'aube » (38,4 s) : do majeur radieux, cadence plagale finale. */
export const PLAN_AUBE: readonly AccordDeLaPlaine[] = [
  ACCORDS_PLAN.C, ACCORDS_PLAN.F, ACCORDS_PLAN.G, ACCORDS_PLAN.C,
  ACCORDS_PLAN.Fmaj7, ACCORDS_PLAN.C, ACCORDS_PLAN.F, ACCORDS_PLAN.C,
];

/** Ostinato hypnotique de boîte à musique en 6/8 (24 lignes par motif). */
const OSTINATO_BOITE: Record<number, readonly string[]> = {
  0: ['E5', 'A5', 'B5', 'C6', 'B5', 'A5', 'E5', 'A5', 'B5', 'E6', 'C6', 'B5'],
  1: ['E5', 'A5', 'B5', 'C6', 'B5', 'A5', 'E5', 'A5', 'B5', 'C6', 'B5', 'A5'],
  2: ['D5', 'A5', 'E6', 'F6', 'E6', 'C6', 'D5', 'A5', 'B5', 'C6', 'A5', 'E5'],
  3: ['E5', 'B5', 'D6', 'E6', 'D6', 'B5', 'E5', 'G5', 'B5', '.', '.', '.'],
  23: ['E5', 'A5', 'B5', 'C6', 'B5', 'A5', 'E5', 'A5', 'B5', 'E6', 'C6', 'B5'],
};

/** Boîte à musique aérée à droite sous la flûte de Pan (8 temps choisis dans les 24 lignes). */
const BOITE_AEREE: Record<number, readonly (readonly [number, string])[]> = {
  4: [[0, 'E5'], [4, 'C6'], [6, 'B5'], [10, 'A5'], [12, 'E5'], [16, 'C6'], [18, 'B5'], [22, 'A5']],
  5: [[0, 'F5'], [4, 'C6'], [6, 'E5'], [10, 'A5'], [12, 'F5'], [16, 'C6'], [18, 'B5'], [22, 'A5']],
  6: [[0, 'D5'], [4, 'B5'], [6, 'G5'], [10, 'B5'], [12, 'D5'], [16, 'B5'], [18, 'G5'], [22, 'B5']],
  7: [[0, 'E5'], [4, 'B5'], [6, 'G5'], [10, 'B5'], [12, 'E5'], [16, 'B5'], [18, 'G5']],
  14: [[0, 'D5'], [4, 'A5'], [6, 'F5'], [10, 'C6'], [12, 'D5'], [16, 'A5'], [18, 'F5'], [22, 'A5']],
  15: [[0, 'E5'], [4, 'B5'], [6, 'G5'], [10, 'B5'], [12, 'E5'], [16, 'B5'], [18, 'G5']],
  20: [[0, 'C5'], [4, 'A5'], [6, 'F5'], [10, 'E5'], [12, 'C5'], [16, 'A5'], [18, 'F5'], [22, 'E5']],
  21: [[0, 'D5'], [4, 'B5'], [6, 'G5'], [10, 'D5'], [12, 'D5'], [16, 'B5'], [18, 'G5'], [22, 'B5']],
  22: [[0, 'D5'], [4, 'A5'], [6, 'F5'], [10, 'C6'], [12, 'D5'], [16, 'A5'], [18, 'F5'], [22, 'E5']],
};

/** Thème original de la plaine (motifs 4 à 7) : flûte de Pan. */
export const THEME_PLAINE: readonly NoteReelle[] = [
  ['A4', 4], ['E5', 8], ['G5', 4], ['F5', 2], ['E5', 6],
  ['E5', 4], ['C5', 2], ['A4', 6], ['B4', 6], ['C5', 6],
  ['D5', 4], ['G5', 8], ['E5', 4], ['D5', 2], ['B4', 6],
  ['E5', 6], ['D5', 4], ['B4', 2], ['B4', 10], ['.', 2],
];

/**
 * Citation de `AIR_A` (src/music/route.ts : A4 C5 E5 A5 G5 E5 / F5 E5 C5 A4 C5 / G4 C5 E5 G5 F5 E5 / D5 B4 G4),
 * ralentie de moitié en berceuse 6/8 (motifs 8 à 11).
 */
export const CITATION_ROUTE_A: readonly NoteReelle[] = [
  ['A4', 4], ['C5', 2], ['E5', 6], ['A5', 4], ['G5', 2], ['E5', 6],
  ['F5', 4], ['E5', 2], ['C5', 6], ['A4', 4], ['C5', 8],
  ['G4', 4], ['C5', 2], ['E5', 6], ['G5', 4], ['F5', 2], ['E5', 6],
  ['D5', 6], ['B4', 6], ['G4', 10], ['.', 2],
];

/** Deuxième moitié de la citation (motifs 12 à 13 à la boîte à musique solo, puis 14 à 15 à la flûte de Pan). */
export const CITATION_ROUTE_BOITE: readonly NoteReelle[] = [
  ['A5', 4], ['C6', 2], ['E6', 6], ['A6', 6], ['B6', 6],
  ['A6', 4], ['G6', 2], ['F6', 6], ['E6', 6], ['C6', 6],
];
export const CITATION_ROUTE_SUITE: readonly NoteReelle[] = [
  ['D5', 4], ['E5', 2], ['F5', 6], ['G5', 4], ['F5', 2], ['D5', 6],
  ['E5', 12], ['G5', 4], ['E5', 6], ['.', 2],
];

/** Pont étrange de la lune (motifs 16 à 19) : flûte douce de Shadow of the Beast (`arbre-4`). */
export const PONT_LUNE: readonly NoteReelle[] = [
  ['B4', 6], ['C5', 6], ['E5', 12],
  ['G5', 6], ['E5', 6], ['D5', 6], ['C5', 6],
  ['E5', 6], ['F5', 4], ['E5', 2], ['C5', 6], ['A4', 6],
  ['B4', 6], ['A4', 14], ['.', 4],
];

/** Retour apaisé (motifs 20 à 23), inspiré de `AIR_B` (C5 A4 C5 F5 / D5 B4 D5 G5 / F5 E5 D5 C5 A4 / B4 A4). */
export const CITATION_ROUTE_B: readonly NoteReelle[] = [
  ['C5', 6], ['A4', 4], ['C5', 2], ['F5', 6], ['E5', 6],
  ['D5', 6], ['B4', 4], ['D5', 2], ['G5', 6], ['E5', 6],
  ['F5', 4], ['E5', 2], ['D5', 6], ['C5', 6], ['A4', 6],
  ['B4', 4], ['A4', 12], ['.', 8],
];

/** L'aube (motifs 0 à 3 à la flûte de Pan, puis 4 à 7 en berceuse pure à la boîte à musique). */
export const AUBE_FLUTE: readonly NoteReelle[] = [
  ['G4', 4], ['C5', 2], ['E5', 6], ['G5', 4], ['E5', 2], ['C5', 6],
  ['A5', 4], ['G5', 2], ['F5', 6], ['E5', 6], ['C5', 6],
  ['D5', 4], ['E5', 2], ['G5', 6], ['B5', 4], ['A5', 2], ['G5', 6],
  ['E5', 6], ['D5', 6], ['C5', 10], ['.', 2],
];
export const AUBE_BOITE: readonly NoteReelle[] = [
  ['A5', 4], ['G5', 2], ['F5', 6], ['E5', 6], ['C5', 6],
  ['G5', 4], ['C6', 2], ['E6', 6], ['G6', 4], ['E6', 2], ['C6', 6],
  ['F5', 4], ['A5', 2], ['C6', 6], ['A5', 4], ['G5', 2], ['F5', 6],
  ['E6', 6], ['D6', 6], ['C6', 10], ['.', 2],
];

/** Volumes d'instruments (0 à 64) ; les nuances se donnent note par note (effet C). */
const VOLUMES = {
  basse: 39,
  basseDouce: 29,
  nappeAm: 40,
  cordesMaj: 46,
  boite: 46,
  flute: 44,
  arbre: 42,
  cloche: 36,
} as const;

/** Une partition écrite sur une ligne de temps continue, coupée en motifs de 24 lignes. */
export class Partition {
  readonly motifs: PatternWriter[];
  private readonly nombre: number;

  constructor(motifs: number) {
    this.nombre = motifs;
    this.motifs = Array.from({ length: motifs }, () => new PatternWriter());
  }

  put(ligne: number, voie: number, note: string | null, inst: number, effet = 0, param = 0): void {
    const m = Math.floor(ligne / LIGNES_PAR_MOTIF);
    if (m < 0 || m >= this.nombre) throw new Error(`Ligne hors du morceau : ${ligne}`);
    const r = ligne % LIGNES_PAR_MOTIF;
    const c = this.motifs[m].cells[r][voie];
    if (note && c.period) throw new Error(`Deux notes à la ligne ${ligne}, voie ${voie + 1}`);
    if ((effet || param) && (c.effect || c.param)) throw new Error(`Deux effets à la ligne ${ligne}, voie ${voie + 1}`);
    this.motifs[m].put(r, voie, note, inst, effet, param);
  }

  /** Chante une suite de notes réelles sur un instrument de référence `midiSurC2`. */
  chanter(
    voie: number,
    inst: number,
    midiSurC2: number,
    notes: readonly NoteReelle[],
    depart: number,
    volume: number | ((note: string, ligne: number) => number),
    vibrato = 0,
    maxLigne = Infinity,
  ): void {
    let l = depart;
    for (const [note, duree] of notes) {
      if (l >= maxLigne) break;
      const fin = Math.min(l + duree, maxLigne);
      const effDuree = fin - l;
      if (note === '.') {
        this.put(l, voie, null, 0, 0xc, 0);
      } else {
        const v = typeof volume === 'function' ? volume(note, l) : volume;
        this.put(l, voie, ecriteSur(hauteurReelle(note), midiSurC2), inst, 0xc, v);
        if (vibrato && effDuree >= 6) {
          for (let k = 3; k < effDuree; k++) {
            this.put(l + k, voie, null, 0, k === 3 ? 0x4 : 0x6, k === 3 ? vibrato : k % 3 === 0 ? 0x01 : 0);
          }
        }
      }
      l += duree;
    }
  }

  /** Commandes de chaque motif sur la voie 1 (basse) : tempo, filtre LED éteint, arrêt à la 24e ligne. */
  commandes(): void {
    for (const p of this.motifs) {
      p.put(0, BASSE, null, 0, 0xf, TEMPO);
      p.put(1, BASSE, null, 0, 0xe, 0x01);
      p.put(LIGNES_PAR_MOTIF - 1, BASSE, null, 0, 0xd, 0x00);
    }
  }
}

/** Pose la basse profonde (voie 1) et la nappe (voie 2) qui gonfle doucement puis respire avant l'accord suivant. */
function ecrireFond(
  p: Partition,
  plan: readonly AccordDeLaPlaine[],
  ins: { basse: number; basseDouce?: number; nappeAm: number; cordesMaj?: number },
  volumeNappe: (motif: number) => { depart: number; gonfle: number; douce?: boolean },
): void {
  plan.forEach((accord, m) => {
    const l = m * LIGNES_PAR_MOTIF;
    const { depart, gonfle, douce } = volumeNappe(m);
    const instBasse = douce && ins.basseDouce ? ins.basseDouce : ins.basse;
    p.put(l, BASSE, ecriteSur(hauteurReelle(accord.basse), MIDI_C2.basse), instBasse);
    const instNappe = accord.majeure && ins.cordesMaj ? ins.cordesMaj : ins.nappeAm;
    const refNappe = accord.majeure && ins.cordesMaj ? MIDI_C2.cordesMaj : MIDI_C2.nappeAm;
    p.put(l, NAPPE, ecriteSur(hauteurReelle(accord.nappe), refNappe), instNappe, 0xc, depart);
    for (let k = 1; k <= gonfle; k++) p.put(l + k, NAPPE, null, 0, 0xa, 0x10);
    p.put(l + LIGNES_PAR_MOTIF - 2, NAPPE, null, 0, 0xa, 0x02);
    p.put(l + LIGNES_PAR_MOTIF - 1, NAPPE, null, 0, 0xa, 0x02);
  });
  p.commandes();
}

function construire(s: SongBuilder, p: Partition): ModSong {
  s.patterns.push(...p.motifs.map((m) => m.cells));
  s.order = p.motifs.map((_, i) => i);
  s.restart = 0;
  return s.build();
}

/** Crée les instruments communs aux deux morceaux de la plaine. */
function instrumentsDeLaPlaine(s: SongBuilder, avecCordesMaj = false) {
  return {
    basse: s.add(sotb('basse-profonde', VOLUMES.basse)),
    basseDouce: s.add({ ...sotb('basse-profonde', VOLUMES.basseDouce), name: 'basse douce' }),
    nappeAm: s.add(sotb('chateau-7', VOLUMES.nappeAm)),
    cordesMaj: avecCordesMaj
      ? s.add(accordEchantillonne(accorder(sotb('ii-jeu-bis-1', 64), -26), 'cordes majeures', VOLUMES.cordesMaj, [0, 4, 7], true, 1.3))
      : undefined,
    boite: s.add(disquette('st-02/Glockenspiel', VOLUMES.boite)),
    flute: s.add(disquette('st-01/PanFlute', VOLUMES.flute, { boucle: true, avant: 3900 })),
    arbre: s.add(accorder(sotb('arbre-4', VOLUMES.arbre), -12)),
    cloche: s.add(accorder(sotb('ii-jeu-bis-8', VOLUMES.cloche), -20)),
  };
}

/** Nuance ternaire de boîte à musique en 6/8 : premier et quatrième huitièmes appuyés, retombée douce. */
function accent68(pas: number, base: number): number {
  const dansMesure = pas % 6;
  if (dansMesure === 0) return base + 6;
  if (dansMesure === 3) return base + 2;
  if (dansMesure === 2 || dansMesure === 5) return Math.max(10, base - 2);
  return base - 4;
}

/** « La plaine, la nuit » : berceuse douce et étrange en la mineur modal (24 motifs, 115,2 s). */
export function plaineNuit(): ModSong {
  const s = new SongBuilder(TITRE_NUIT);
  const ins = instrumentsDeLaPlaine(s, false);
  const p = new Partition(MOTIFS_NUIT);

  // Basse et nappe : retenues sous la boîte à musique seule (m0..3, m12..13), plus pleines sous la flûte.
  ecrireFond(p, PLAN_NUIT, ins, (m) => {
    if (m <= 3 || m === 12 || m === 13) return { depart: 0x13, gonfle: 3, douce: true };
    if (m >= 16 && m <= 19) return { depart: 0x1a, gonfle: 4 };
    return { depart: 0x18, gonfle: 4 };
  });

  // — I et V (m0..3 et m23) : l'ostinato hypnotique de boîte à musique à droite —
  for (const [mStr, notes] of Object.entries(OSTINATO_BOITE)) {
    const m = Number(mStr);
    const l0 = m * LIGNES_PAR_MOTIF;
    const base = m <= 3 ? 0x22 : 0x1e;
    notes.forEach((n, k) => {
      const l = l0 + k * 2;
      if (n === '.') {
        if (k === 9) p.put(l, DROITE, null, 0, 0xc, 0);
      } else {
        p.put(l, DROITE, ecriteSur(hauteurReelle(n), MIDI_C2.boite), ins.boite, 0xc, accent68(k, base));
      }
    });
  }

  // — Cloches lointaines de la nuit : douces, toutes sur des notes de la mineur (C5 et G4) —
  p.put(0, GAUCHE, ecriteSur(hauteurReelle('C5'), MIDI_C2.cloche), ins.cloche, 0xc, 0x16);
  p.put(3 * LIGNES_PAR_MOTIF, GAUCHE, ecriteSur(hauteurReelle('G4'), MIDI_C2.cloche), ins.cloche, 0xc, 0x14);
  p.put(16 * LIGNES_PAR_MOTIF, DROITE, ecriteSur(hauteurReelle('C5'), MIDI_C2.cloche), ins.cloche, 0xc, 0x16);

  // — II (m4..7) : le chant de la plaine (flûte de Pan à gauche, boîte aérée à droite) —
  p.chanter(GAUCHE, ins.flute, MIDI_C2.panFlute, THEME_PLAINE, 4 * LIGNES_PAR_MOTIF, 0x26, 0x23);

  // — IIIa (m8..11) : citation de la route (AIR_A) en berceuse à la flûte de Pan + écho trois lignes plus tard à droite —
  p.chanter(GAUCHE, ins.flute, MIDI_C2.panFlute, CITATION_ROUTE_A, 8 * LIGNES_PAR_MOTIF, 0x28, 0x23);
  p.chanter(DROITE, ins.flute, MIDI_C2.panFlute, CITATION_ROUTE_A, 8 * LIGNES_PAR_MOTIF + 3, 0x10, 0, 12 * LIGNES_PAR_MOTIF - 1);
  p.put(11 * LIGNES_PAR_MOTIF + LIGNES_PAR_MOTIF - 1, DROITE, null, 0, 0xc, 0);

  // — IIIb (m12..15) : le peigne de la boîte à musique en solo (m12..13), puis reprise de la flûte de Pan (m14..15) —
  p.chanter(
    GAUCHE,
    ins.boite,
    MIDI_C2.boite,
    CITATION_ROUTE_BOITE,
    12 * LIGNES_PAR_MOTIF,
    // Doux dans l'aigu extrême (A6/B6) pour rester velouté sans percer au-dessus de 2 kHz.
    (note) => (hauteurReelle(note) >= 92 ? 0x25 : 0x2d),
  );
  const accBoiteSolo: readonly (readonly [number, readonly string[]])[] = [
    [12, ['A4', 'E5', 'C5', 'E5', 'A4', 'E5', 'A4', 'C5']],
    [13, ['F4', 'C5', 'A4', 'C5', 'F4', 'C5', 'A4', 'C5']],
  ];
  const tempsAerés = [0, 4, 6, 10, 12, 16, 18, 22];
  for (const [m, notes] of accBoiteSolo) {
    const l0 = m * LIGNES_PAR_MOTIF;
    notes.forEach((n, i) => p.put(l0 + tempsAerés[i], DROITE, ecriteSur(hauteurReelle(n), MIDI_C2.boite), ins.boite, 0xc, i % 4 === 0 ? 0x1f : 0x1a));
  }
  p.chanter(GAUCHE, ins.flute, MIDI_C2.panFlute, CITATION_ROUTE_SUITE, 14 * LIGNES_PAR_MOTIF, 0x26, 0x23);

  // — Boîte à musique aérée sous les sections II, IIIb (fin) et V —
  for (const [mStr, coups] of Object.entries(BOITE_AEREE)) {
    const l0 = Number(mStr) * LIGNES_PAR_MOTIF;
    coups.forEach(([pos, n], idx) =>
      p.put(l0 + pos, DROITE, ecriteSur(hauteurReelle(n), MIDI_C2.boite), ins.boite, 0xc, idx % 4 === 0 ? 0x1c : 0x16),
    );
  }

  // — IV (m16..19) : la grande lune, cœur Shadow of the Beast (`arbre-4` à gauche et son écho à droite) —
  p.chanter(GAUCHE, ins.arbre, MIDI_C2.arbre, PONT_LUNE, 16 * LIGNES_PAR_MOTIF, 0x24, 0x22);
  // L'écho part à +3 lignes (l=3 de m16), donc ne touche pas la cloche à l=0 de m16 ; coupé à la dernière ligne de m19.
  p.chanter(DROITE, ins.arbre, MIDI_C2.arbre, PONT_LUNE, 16 * LIGNES_PAR_MOTIF + 3, 0x0f, 0, 20 * LIGNES_PAR_MOTIF - 1);
  p.put(19 * LIGNES_PAR_MOTIF + LIGNES_PAR_MOTIF - 1, DROITE, null, 0, 0xc, 0);

  // — V (m20..23) : le retour apaisé, inspiré d'AIR_B ; au m23, l'ostinato retrouve le motif 0 —
  p.chanter(GAUCHE, ins.flute, MIDI_C2.panFlute, CITATION_ROUTE_B, 20 * LIGNES_PAR_MOTIF, 0x25, 0x23);

  return construire(s, p);
}

/** « La plaine, l'aube » : ouverture radieuse en do majeur (8 motifs, 38,4 s). */
export function plaineAube(): ModSong {
  const s = new SongBuilder(TITRE_AUBE);
  const ins = instrumentsDeLaPlaine(s, true);
  const p = new Partition(MOTIFS_AUBE);

  ecrireFond(p, PLAN_AUBE, ins, (m) => (m < 4 ? { depart: 0x1c, gonfle: 4 } : { depart: 0x11, gonfle: 3, douce: true }));

  // — Motifs 0 à 3 : flûte de Pan en do majeur, arpèges doux de boîte à musique à droite —
  p.chanter(GAUCHE, ins.flute, MIDI_C2.panFlute, AUBE_FLUTE, 0, 0x28, 0x23);
  const arpegesAube: readonly (readonly string[])[] = [
    ['C5', 'E5', 'G5', 'B5', 'G5', 'E5', 'C5', 'E5', 'G5', 'B5', 'G5', 'E5'],
    ['F5', 'A5', 'C6', 'E6', 'C6', 'A5', 'F5', 'A5', 'C6', 'E6', 'C6', 'A5'],
    ['G5', 'B5', 'D6', 'F6', 'D6', 'B5', 'G5', 'B5', 'D6', 'F6', 'D6', 'B5'],
    ['E5', 'G5', 'C6', 'E6', 'C6', 'G5', 'E5', 'G5', 'C6', 'E6', 'C6', 'G5'],
  ];
  arpegesAube.forEach((notes, m) => {
    const l0 = m * LIGNES_PAR_MOTIF;
    notes.forEach((n, k) => p.put(l0 + k * 2, DROITE, ecriteSur(hauteurReelle(n), MIDI_C2.boite), ins.boite, 0xc, accent68(k, 0x18)));
  });

  // — Motifs 4 à 7 : berceuse finale à la boîte à musique solo, le dinosaure s'endort —
  p.chanter(
    GAUCHE,
    ins.boite,
    MIDI_C2.boite,
    AUBE_BOITE,
    4 * LIGNES_PAR_MOTIF,
    (note) => (hauteurReelle(note) >= 88 ? 0x26 : 0x2e),
  );
  const accAubeFinale: readonly (readonly (readonly [number, string])[])[] = [
    [[0, 'F4'], [4, 'C5'], [8, 'A4'], [12, 'F4'], [16, 'C5'], [20, 'A4']],
    [[0, 'C5'], [4, 'G5'], [8, 'E5'], [12, 'C5'], [16, 'G5'], [20, 'E5']],
    [[0, 'F4'], [4, 'C5'], [8, 'A4'], [12, 'F4'], [16, 'C5'], [20, 'A4']],
    [[4, 'G5'], [8, 'E5'], [12, 'C5'], [16, 'G5'], [20, 'E5']],
  ];
  accAubeFinale.forEach((coups, idx) => {
    const l0 = (4 + idx) * LIGNES_PAR_MOTIF;
    coups.forEach(([pos, n]) =>
      p.put(l0 + pos, DROITE, ecriteSur(hauteurReelle(n), MIDI_C2.boite), ins.boite, 0xc, pos % 12 === 0 ? 0x20 : 0x1a),
    );
  });
  // Une cloche de paix, douce, au dernier motif de l'aube.
  p.put(7 * LIGNES_PAR_MOTIF, DROITE, ecriteSur(hauteurReelle('C5'), MIDI_C2.cloche), ins.cloche, 0xc, 0x16);

  return construire(s, p);
}
