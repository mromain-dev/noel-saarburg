import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { sotb } from '../audio/mod/sotb.ts';
import { LIGNES_PAR_MESURE, LIGNES_PAR_MOTIF, MOTIFS, TEMPO } from '../etangs/musique.ts';
import { type NoteReelle, ecriteSur, hauteurReelle } from './plaine.ts';
import { accordEchantillonne, raccourci } from './route.ts';
import { accorder } from './ville.ts';

/**
 * « La valse des étangs » (docs/etangs.md, « Le son ») : une valse pour patiner, en do majeur, à 3/4.
 *
 * Dans l'esprit des musiques d'écran titre de l'Amiga vers 1990, celles de Martin Walker (Spindizzy Worlds) :
 * un air qui chante, des arpèges qui ruissellent en continu, des accords de septième majeure, une basse ronde
 * de synthé FM, une boîte à musique qui scintille, un écho fait main. Rien n'est repris du jeu d'origine :
 * l'air et les accords sont écrits pour ce jeu, et la valse cite l'air de la route.
 *
 * La citation : l'air de la route (AIR_A et AIR_B, src/music/route.ts), en la mineur, passé en do majeur
 * degré pour degré (la devient do, do devient mi, sol dièse devient si) : on le reconnaît, mais il est devenu
 * clair. Sur la route, l'air finissait en suspens ; ici aussi, jusqu'à la fin du morceau, où il se pose sur do.
 *
 * À 144 noires par minute (vitesse 6), quatre lignes par temps : une mesure dure 1,25 s, un motif de quatre
 * mesures 5 s (arrêté par D00 à sa 48e ligne). Seize motifs, 64 mesures, 80 s, en boucle :
 *
 * | Mesures | Temps     | Musique |
 * | 1 à 8   | 0 à 10 s  | La glace : la harpe ruisselle seule, la nappe gonfle, la boîte à musique scintille au loin |
 * | 9 à 16  | 10 à 20 s | L'air des étangs, à la boîte à musique ; la harpe tourne dessous |
 * | 17 à 24 | 20 à 30 s | Sa suite, à la flûte de Pan |
 * | 25 à 32 | 30 à 40 s | L'air de la route, en majeur, à la flûte de Pan ; il reste en suspens sur sol |
 * | 33 à 40 | 40 à 50 s | Sa seconde moitié, à la boîte à musique |
 * | 41 à 48 | 50 à 60 s | Le pont de la lune : de longues notes de flûte, la boîte à musique en écho, la harpe se tait à demi |
 * | 49 à 56 | 60 à 70 s | L'air des étangs, à la flûte de Pan, la boîte à musique au-dessus |
 * | 57 à 64 | 70 à 80 s | La fin de l'air de la route, qui se pose enfin sur do ; la harpe remonte vers le début |
 *
 * Les voies (docs/composer.md : 1 et 4 à gauche, 2 et 3 à droite) :
 *   1. (gauche) la basse FM ronde (DXBass, mes-sons) : la fondamentale au premier temps, la quinte au troisième ;
 *      porte le tempo, le filtre (E01, éteint : le cristal de la boîte à musique) et la fin de chaque motif ;
 *   2. (droite) la nappe de cordes (la note de cordes de Shadow of the Beast II en accord échantillonné, majeur ou
 *      mineur), qui gonfle à chaque mesure et respire avant l'accord suivant ;
 *   3. (droite) la harpe (DigiHarp, ST-01) en croches qui montent et descendent l'accord ; au pont, l'écho ;
 *   4. (gauche) le chant : la boîte à musique (Glockenspiel, ST-02) ou la flûte de Pan (PanFlute, ST-01).
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE = 'la valse des etangs';

const BASSE = 0;
const NAPPE = 1;
const HARPE = 2;
const CHANT = 3;

/**
 * Hauteur MIDI jouée sur `C-2` par chaque son :
 * - DXBass (mes-sons) : do 2 sur C-3, donc do 1 sur C-2 ;
 * - cordes (ii-jeu-bis-1 réaccordée −26 cents) : un accord de ré 3 ;
 * - DigiHarp, Glockenspiel, PanFlute : do 5.
 */
const MIDI_C2 = { basse: 24, cordes: 50, harpe: 72, boite: 72, flute: 72 } as const;

/** Un accord : sa fondamentale (0 : do … 11 : si), majeur ou mineur, et ce que la harpe égrène, en demi-tons. */
interface Accord {
  fondamentale: number;
  mineur: boolean;
  arpege: readonly [number, number, number, number];
}

const ACCORDS: Record<string, Accord> = {
  C: { fondamentale: 0, mineur: false, arpege: [0, 4, 7, 12] },
  Cmaj7: { fondamentale: 0, mineur: false, arpege: [0, 4, 7, 11] },
  Dm7: { fondamentale: 2, mineur: true, arpege: [0, 3, 7, 10] },
  Em7: { fondamentale: 4, mineur: true, arpege: [0, 3, 7, 10] },
  F: { fondamentale: 5, mineur: false, arpege: [0, 4, 7, 12] },
  Fmaj7: { fondamentale: 5, mineur: false, arpege: [0, 4, 7, 11] },
  G: { fondamentale: 7, mineur: false, arpege: [0, 4, 7, 12] },
  G6: { fondamentale: 7, mineur: false, arpege: [0, 4, 7, 9] },
  G7: { fondamentale: 7, mineur: false, arpege: [0, 4, 7, 10] },
  Am: { fondamentale: 9, mineur: true, arpege: [0, 3, 7, 12] },
  Am7: { fondamentale: 9, mineur: true, arpege: [0, 3, 7, 10] },
};

/** Les accords, mesure par mesure (64 mesures). */
export const PLAN: readonly string[] = [
  // La glace (1 à 8)
  'Cmaj7', 'Am7', 'Fmaj7', 'G6', 'Cmaj7', 'Am7', 'Dm7', 'G',
  // L'air des étangs (9 à 16)
  'Cmaj7', 'Em7', 'Fmaj7', 'G6', 'Am7', 'Dm7', 'G7', 'C',
  // Sa suite (17 à 24)
  'Cmaj7', 'Em7', 'Fmaj7', 'Em7', 'Dm7', 'G', 'Fmaj7', 'C',
  // L'air de la route, en majeur (25 à 32)
  'C', 'Am', 'Em7', 'G7', 'C', 'Am7', 'Dm7', 'G',
  // Sa seconde moitié (33 à 40)
  'Am', 'Dm7', 'Em7', 'Am7', 'Fmaj7', 'G', 'C', 'G',
  // Le pont de la lune (41 à 48)
  'Fmaj7', 'Em7', 'Dm7', 'G6', 'Fmaj7', 'Em7', 'Dm7', 'G',
  // L'air des étangs, à la flûte (49 à 56)
  'Cmaj7', 'Em7', 'Fmaj7', 'G6', 'Am7', 'Dm7', 'G7', 'C',
  // La fin de l'air de la route, posée (57 à 64)
  'C', 'Am7', 'Dm7', 'G', 'Fmaj7', 'G', 'C', 'Cmaj7',
];

/** La première ligne de la mesure `m` (à partir de 1). */
const L = (m: number) => (m - 1) * LIGNES_PAR_MESURE;

/** L'air des étangs, écrit pour le jeu (mesures 9 à 16, puis 49 à 56). Douze lignes par mesure. */
export const AIR_DES_ETANGS: readonly NoteReelle[] = [
  ['E5', 4], ['G5', 2], ['B5', 4], ['A5', 2],
  ['G5', 6], ['E5', 2], ['D5', 2], ['E5', 2],
  ['C5', 4], ['F5', 2], ['A5', 4], ['G5', 2],
  ['E5', 8], ['D5', 4],
  ['C5', 4], ['E5', 2], ['A5', 4], ['B5', 2],
  ['C6', 6], ['A5', 2], ['F5', 2], ['A5', 2],
  ['B5', 4], ['A5', 2], ['G5', 2], ['F5', 2], ['D5', 2],
  ['E5', 10], ['.', 2],
];

/** Sa suite (mesures 17 à 24). */
export const SUITE_DES_ETANGS: readonly NoteReelle[] = [
  ['E5', 4], ['G5', 2], ['B5', 4], ['A5', 2],
  ['G5', 6], ['B5', 2], ['D6', 4],
  ['C6', 4], ['A5', 2], ['F5', 4], ['E5', 2],
  ['G5', 8], ['E5', 4],
  ['F5', 4], ['A5', 2], ['C6', 4], ['B5', 2],
  ['D6', 6], ['B5', 2], ['G5', 2], ['A5', 2],
  ['A5', 4], ['G5', 2], ['E5', 4], ['D5', 2],
  ['C5', 10], ['.', 2],
];

/**
 * L'air de la route (AIR_A, src/music/route.ts), passé en do majeur degré pour degré, à trois temps (mesures 25 à 32).
 * Sur la route : la do mi la sol mi / fa mi do la do / sol do mi sol fa mi / ré si sol… Ici : do mi sol do si sol…
 */
export const ROUTE_A_EN_MAJEUR: readonly NoteReelle[] = [
  ['C5', 4], ['E5', 2], ['G5', 2], ['C6', 2], ['B5', 1], ['G5', 1],
  ['A5', 4], ['G5', 2], ['E5', 2], ['C5', 2], ['E5', 2],
  ['B4', 4], ['E5', 2], ['G5', 2], ['B5', 2], ['A5', 1], ['G5', 1],
  ['F5', 6], ['D5', 2], ['B4', 4],
  ['C5', 4], ['E5', 2], ['G5', 2], ['C6', 2], ['D6', 2],
  ['C6', 4], ['B5', 2], ['A5', 2], ['G5', 2], ['E5', 2],
  ['F5', 4], ['G5', 2], ['A5', 2], ['B5', 2], ['A5', 1], ['F5', 1],
  ['G5', 6], ['B5', 2], ['D6', 4],
];

/** L'air B de la route, en do majeur degré pour degré (mesures 33 à 40) ; il reste en suspens sur sol. */
export const ROUTE_B_EN_MAJEUR: readonly NoteReelle[] = [
  ['E5', 6], ['C5', 2], ['E5', 2], ['A5', 2],
  ['F5', 6], ['D5', 2], ['F5', 2], ['B5', 2],
  ['G5', 2], ['B5', 2], ['D6', 4], ['C6', 2], ['B5', 2],
  ['C6', 8], ['G5', 4],
  ['A5', 4], ['G5', 2], ['A5', 2], ['C6', 4],
  ['B5', 4], ['A5', 2], ['B5', 2], ['D6', 4],
  ['C6', 4], ['D6', 2], ['C6', 2], ['G5', 2], ['E5', 2],
  ['D5', 6], ['B4', 6],
];

/** Le pont de la lune (mesures 41 à 48) : de longues notes, une par mesure ou presque. */
export const PONT_DE_LA_LUNE: readonly NoteReelle[] = [
  ['A5', 12],
  ['G5', 8], ['B5', 4],
  ['A5', 8], ['F5', 4],
  ['E5', 12],
  ['C6', 8], ['A5', 4],
  ['B5', 8], ['G5', 4],
  ['A5', 6], ['F5', 6],
  ['D5', 10], ['.', 2],
];

/** La fin (mesures 57 à 64) : la fin de l'air de la route, puis fa, sol, do : il se pose. */
export const FIN_POSEE: readonly NoteReelle[] = [
  ['C5', 4], ['E5', 2], ['G5', 2], ['C6', 2], ['D6', 2],
  ['C6', 4], ['B5', 2], ['A5', 2], ['G5', 2], ['E5', 2],
  ['F5', 4], ['G5', 2], ['A5', 2], ['B5', 2], ['A5', 1], ['F5', 1],
  ['G5', 6], ['B5', 2], ['D6', 4],
  ['A5', 6], ['C6', 6],
  ['B5', 6], ['D6', 6],
  ['C6', 12],
  ['.', 12],
];

/** Volumes d'instruments (0 à 64) ; les nuances se donnent note par note (Cxx), sauf la basse. */
const VOLUMES = { basse: 54, basseDouce: 36, cordes: 48, harpe: 40, boite: 46, flute: 44 } as const;

class Partition {
  readonly motifs = Array.from({ length: MOTIFS }, () => new PatternWriter());

  put(ligne: number, voie: number, note: string | null, inst: number, effet = 0, param = 0): void {
    const m = Math.floor(ligne / LIGNES_PAR_MOTIF);
    if (m < 0 || m >= MOTIFS) throw new Error(`Ligne hors du morceau : ${ligne}`);
    const r = ligne % LIGNES_PAR_MOTIF;
    const c = this.motifs[m].cells[r][voie];
    if (note && c.period) throw new Error(`Deux notes à la ligne ${ligne}, voie ${voie + 1}`);
    if ((effet || param) && (c.effect || c.param)) throw new Error(`Deux effets à la ligne ${ligne}, voie ${voie + 1}`);
    this.motifs[m].put(r, voie, note, inst, effet, param);
  }

  /** Une note réelle (« E5 »), sur un son qui joue `midiSurC2` sur C-2, au volume `v` (Cxx). */
  note(ligne: number, voie: number, note: string, inst: number, midiSurC2: number, v: number): void {
    this.put(ligne, voie, ecriteSur(hauteurReelle(note), midiSurC2), inst, 0xc, v);
  }

  /**
   * Chante une suite de notes. Sur une note longue, le vibrato n'arrive qu'à la quatrième ligne, puis s'adoucit
   * (docs/composer.md, « Phrasé »). `echo` : la même suite, sur une autre voie, `retard` lignes plus tard, plus douce.
   */
  chanter(
    voie: number,
    inst: number,
    midiSurC2: number,
    notes: readonly NoteReelle[],
    depart: number,
    volume: (note: string, place: number) => number,
    vibrato = 0,
    fin = Infinity,
  ): void {
    let l = depart;
    for (const [note, duree] of notes) {
      if (l >= fin) break;
      const place = (l - depart) % LIGNES_PAR_MESURE;
      if (note === '.') this.put(l, voie, null, 0, 0xc, 0);
      else {
        this.note(l, voie, note, inst, midiSurC2, volume(note, place));
        if (vibrato && duree >= 6) for (let k = 3; k < Math.min(duree, fin - l); k++) this.put(l + k, voie, null, 0, k === 3 ? 0x4 : 0x6, k === 3 ? vibrato : k % 3 === 0 ? 0x01 : 0);
      }
      l += duree;
    }
  }
}

/** La fondamentale d'un accord, la plus basse à partir de `bas` (MIDI). */
function dansLeRegistre(classe: number, bas: number): number {
  return bas + ((((classe - bas) % 12) + 12) % 12);
}

/** Un temps fort de valse : le premier appuyé, le deuxième léger, le troisième qui relance. */
function accentDeValse(place: number, base: number): number {
  if (place === 0) return base + 6;
  if (place === 8) return base + 2;
  if (place % 4 === 0) return base;
  return Math.max(8, base - 3);
}

/** « La valse des étangs » : 16 motifs, 80 s, en boucle. */
export function valseDesEtangs(): ModSong {
  const s = new SongBuilder(TITRE);
  // Les cordes : la note de Shadow of the Beast II, réaccordée, en accord majeur et mineur (un seul son chacun).
  const corde = accorder(sotb('ii-jeu-bis-1', 64), -26);
  const ins = {
    basse: s.add(raccourci(disquette('mes-sons/DXBass', VOLUMES.basse), 12_000)),
    basseDouce: s.add({ ...raccourci(disquette('mes-sons/DXBass', VOLUMES.basseDouce), 12_000), name: 'DXBass douce' }),
    majeur: s.add(accordEchantillonne(corde, 'cordes majeures', VOLUMES.cordes, [0, 4, 7], true, 1.3)),
    mineur: s.add(accordEchantillonne(corde, 'cordes mineures', VOLUMES.cordes, [0, 3, 7], true, 1.3)),
    harpe: s.add(disquette('st-01/DigiHarp', VOLUMES.harpe)),
    boite: s.add(disquette('st-02/Glockenspiel', VOLUMES.boite)),
    flute: s.add(disquette('st-01/PanFlute', VOLUMES.flute, { boucle: true, avant: 3900 })),
  };
  const p = new Partition();

  // — Les commandes de chaque motif, sur la voie de la basse : tempo, filtre éteint, fin à la 48e ligne —
  p.motifs.forEach((m) => {
    m.put(0, BASSE, null, 0, 0xf, TEMPO);
    m.put(1, BASSE, null, 0, 0xe, 0x01);
    m.put(LIGNES_PAR_MOTIF - 1, BASSE, null, 0, 0xd, 0x00);
  });

  PLAN.forEach((nom, i) => {
    const m = i + 1;
    const a = ACCORDS[nom];
    const l0 = L(m);
    const suivant = ACCORDS[PLAN[(i + 1) % PLAN.length]];

    // — 1. La basse : la fondamentale au premier temps (de mi 1 à ré dièse 2), la quinte, douce, au troisième —
    const racine = dansLeRegistre(a.fondamentale, hauteurReelle('E1'));
    p.put(l0, BASSE, ecriteSur(racine, MIDI_C2.basse), ins.basse);
    p.put(l0 + 8, BASSE, ecriteSur(racine + 7, MIDI_C2.basse), ins.basseDouce);

    // — 2. La nappe : l'accord à chaque mesure, qui gonfle puis respire avant un autre accord —
    const corde = dansLeRegistre(a.fondamentale, hauteurReelle('A2'));
    const intro = m <= 4;
    p.put(l0, NAPPE, ecriteSur(corde, MIDI_C2.cordes), a.mineur ? ins.mineur : ins.majeur, 0xc, intro ? 0x14 + m * 4 : 0x28);
    for (let k = 1; k <= 3; k++) p.put(l0 + k, NAPPE, null, 0, 0xa, 0x10);
    if (suivant !== a) {
      p.put(l0 + 10, NAPPE, null, 0, 0xa, 0x02);
      p.put(l0 + 11, NAPPE, null, 0, 0xa, 0x02);
    }

    // — 3. La harpe : l'accord monte et descend en croches, de do 4 à si 4 pour la fondamentale —
    // Au pont de la lune (41 à 48), elle laisse la place à l'écho : seulement au premier temps.
    const pont = m >= 41 && m <= 48;
    const base = dansLeRegistre(a.fondamentale, hauteurReelle('C4'));
    const ordre = [0, 1, 2, 3, 2, 1];
    const volumeHarpe = m <= 8 ? 0x20 : 0x1a;
    if (pont) {
      p.put(l0, HARPE, ecriteSur(base, MIDI_C2.harpe), ins.harpe, 0xc, 0x18);
      p.put(l0 + 2, HARPE, ecriteSur(base + a.arpege[1], MIDI_C2.harpe), ins.harpe, 0xc, 0x10);
    } else {
      ordre.forEach((k, j) => {
        const l = l0 + j * 2;
        // La toute dernière mesure remonte vers le début : l'accord, puis l'octave au-dessus.
        const note = m === 64 ? base + [0, 4, 7, 11, 12, 16][j] : base + a.arpege[k];
        p.put(l, HARPE, ecriteSur(note, MIDI_C2.harpe), ins.harpe, 0xc, accentDeValse(j * 2, volumeHarpe));
      });
    }
  });

  // — 4. La boîte à musique scintille au loin, au-dessus de la glace (mesures 1 à 8) : les notes hautes de l'accord —
  const scintillements: readonly (readonly [number, number, string])[] = [
    [2, 0, 'B6'], [2, 8, 'E6'], [3, 4, 'C6'], [4, 0, 'A6'], [4, 6, 'E6'],
    [5, 0, 'G6'], [5, 8, 'B6'], [6, 4, 'E6'], [7, 0, 'F6'], [7, 6, 'A6'], [8, 0, 'D6'], [8, 4, 'G6'], [8, 8, 'B6'],
  ];
  for (const [m, place, note] of scintillements) p.note(L(m) + place, CHANT, note, ins.boite, MIDI_C2.boite, place === 0 ? 0x1c : 0x14);

  /** La boîte à musique : appuyée au premier temps, un peu plus douce tout en haut (pas d'aigus qui percent). */
  const voixDeBoite = (base: number) => (note: string, place: number) => accentDeValse(place, base) - (hauteurReelle(note) >= 84 ? 4 : 0);
  /** La flûte : égale, à peine appuyée au premier temps. */
  const voixDeFlute = (base: number) => (_note: string, place: number) => (place === 0 ? base + 2 : base);

  // — 9 à 16 : l'air des étangs à la boîte à musique —
  p.chanter(CHANT, ins.boite, MIDI_C2.boite, AIR_DES_ETANGS, L(9), voixDeBoite(0x2c));
  // — 17 à 24 : sa suite à la flûte de Pan —
  p.chanter(CHANT, ins.flute, MIDI_C2.flute, SUITE_DES_ETANGS, L(17), voixDeFlute(0x20), 0x23);
  // — 25 à 32 : l'air de la route, en majeur, à la flûte de Pan —
  p.chanter(CHANT, ins.flute, MIDI_C2.flute, ROUTE_A_EN_MAJEUR, L(25), voixDeFlute(0x22), 0x23);
  // — 33 à 40 : sa seconde moitié, à la boîte à musique —
  p.chanter(CHANT, ins.boite, MIDI_C2.boite, ROUTE_B_EN_MAJEUR, L(33), voixDeBoite(0x2c));
  // — 41 à 48 : le pont de la lune, la flûte en longues notes, la boîte à musique en écho trois lignes plus tard sur la voie de la harpe —
  p.chanter(CHANT, ins.flute, MIDI_C2.flute, PONT_DE_LA_LUNE, L(41), voixDeFlute(0x24), 0x23);
  let l = L(41);
  for (const [note, duree] of PONT_DE_LA_LUNE) {
    if (note !== '.') {
      // L'écho, une octave plus haut, doux, trois lignes plus tard ; jamais sur les deux notes de harpe du premier temps.
      const haut = hauteurReelle(note) + 12;
      const e = l + 3;
      if (haut <= 95 && e % LIGNES_PAR_MESURE !== 0 && e % LIGNES_PAR_MESURE !== 2) p.put(e, HARPE, ecriteSur(haut, MIDI_C2.boite), ins.boite, 0xc, 0x12);
    }
    l += duree;
  }
  // — 49 à 56 : l'air des étangs à la flûte de Pan —
  p.chanter(CHANT, ins.flute, MIDI_C2.flute, AIR_DES_ETANGS, L(49), voixDeFlute(0x20), 0x23);
  // — 57 à 64 : la fin de l'air de la route, à la boîte à musique, qui se pose sur do —
  p.chanter(CHANT, ins.boite, MIDI_C2.boite, FIN_POSEE, L(57), voixDeBoite(0x2c));

  s.patterns.push(...p.motifs.map((m) => m.cells));
  s.order = p.motifs.map((_, i) => i);
  s.restart = 0;
  return s.build();
}
