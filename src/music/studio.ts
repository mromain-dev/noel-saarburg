import { CHANNELS, ROWS, type ModSong } from '../audio/mod/format.ts';
import { SongBuilder, type PatternWriter } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import { basseGalop, chip, nappe, souffle, variant } from '../audio/mod/instruments.ts';
import { ECLAT, IMPACTS, TEMPO } from '../titre/minutage.ts';

/**
 * « Infinite Mega Stars », le thème du studio : la marque de fabrique des jeux de Mathieu (docs/titre.md).
 * En fa lydien (fa, sol, la, si, do, ré, mi) : le si naturel, quarte augmentée, donne l'émerveillement.
 * Le motif : fa, do, si, do, puis le saut vers sol — une quinte qui monte, le si lydien, un envol.
 * 105 battements par minute, vitesse 6 : un temps fait 4 lignes, une mesure 16, un motif 4 mesures.
 *
 * Les quatre voies de l'Amiga (1 et 4 à gauche, 2 et 3 à droite) :
 *   1. basse au galop (croche, deux doubles) et grosse caisse sur les temps forts ;
 *   2. guitare saturée en accords de puissance (arpège 0-7-12) ; arpèges de synthé dans la respiration ;
 *   3. la mélodie aux cuivres, vibrato retardé sur les notes longues ;
 *   4. percussions : timbales, taiko, caisse claire, toms, cymbale ; le chœur dans la respiration.
 * Sons : cuivres, guitare et percussions des disquettes ST-01 et ST-02 ; le chœur, enregistrement libre (CC0) ;
 * la basse, la nappe, le souffle et les arpèges sont calculés (src/audio/mod/instruments.ts).
 *
 * Deux modules : le jingle seul (le logo qui arrive, 18 secondes, puis le silence),
 * et le jingle suivi de la version longue, qui tourne en boucle (environ deux minutes).
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE_DU_THEME = 'infinite mega stars';
const MESURE = 16;

/** Une note de mélodie : la note (ou « . » pour un silence), sa durée en lignes, et « p » pour y glisser (portamento). */
type Note = readonly [string, number, string?];

interface Accord {
  /** Basse grave et basse une octave au-dessus. */
  basse: readonly [string, string];
  /** La fondamentale de l'accord de puissance, à la guitare. */
  guitare: string;
  /** La fondamentale et l'arpège des synthés (047 majeur, 037 mineur). */
  arpege: readonly [string, number];
  /** La note tenue par le chœur. */
  choeur: string;
}

/** Les accords du morceau. « G/F » : l'accord de sol sur une basse de fa, la couleur du mode lydien. */
const ACCORDS: Record<string, Accord> = {
  F: { basse: ['F-2', 'F-3'], guitare: 'F-2', arpege: ['F-2', 0x47], choeur: 'A-2' },
  'G/F': { basse: ['F-2', 'F-3'], guitare: 'G-2', arpege: ['G-2', 0x47], choeur: 'B-2' },
  G: { basse: ['G-2', 'G-3'], guitare: 'G-2', arpege: ['G-2', 0x47], choeur: 'B-2' },
  Am: { basse: ['A-2', 'A-3'], guitare: 'A-2', arpege: ['A-2', 0x37], choeur: 'C-3' },
  Dm: { basse: ['D-2', 'D-3'], guitare: 'D-2', arpege: ['D-2', 0x37], choeur: 'A-2' },
  Em: { basse: ['E-2', 'E-3'], guitare: 'E-2', arpege: ['E-2', 0x37], choeur: 'B-2' },
  C: { basse: ['C-2', 'C-3'], guitare: 'C-3', arpege: ['C-2', 0x47], choeur: 'G-2' },
  Bb: { basse: ['A#1', 'A#2'], guitare: 'A#2', arpege: ['A#1', 0x47], choeur: 'A#2' },
  Db: { basse: ['C#2', 'C#3'], guitare: 'C#3', arpege: ['C#2', 0x47], choeur: 'G#2' },
  Eb: { basse: ['D#2', 'D#3'], guitare: 'D#2', arpege: ['D#2', 0x47], choeur: 'A#2' },
};

// Le thème, seize mesures : deux phrases de huit. Notes écrites pour les cuivres de ST-02 (C-2 sonne do 4).
const THEME: readonly (readonly Note[])[] = [
  [['F-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['G-3', 4]],
  [['F-3', 8], ['E-3', 2], ['D-3', 2], ['B-2', 4]],
  [['A-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['E-3', 4]],
  [['D-3', 12], ['C-3', 2], ['B-2', 2]],
  [['A-2', 6], ['D-3', 2], ['F-3', 4], ['E-3', 4]],
  [['E-3', 6], ['C-3', 2], ['A-2', 4], ['C-3', 4]],
  [['B-2', 4], ['D-3', 4], ['G-3', 4], ['F-3', 2], ['E-3', 2]],
  [['E-3', 12], ['D-3', 2], ['C-3', 2]],
  [['F-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['G-3', 4]],
  [['A-3', 8], ['G-3', 2], ['F-3', 2], ['D-3', 4]],
  [['E-3', 4], ['G-3', 4], ['B-3', 4], ['A-3', 2], ['G-3', 2]],
  [['A-3', 12], ['G-3', 2], ['E-3', 2]],
  [['F-3', 6], ['E-3', 2], ['D-3', 4], ['A-2', 4]],
  [['B-2', 6], ['C-3', 2], ['D-3', 4], ['G-3', 4]],
  [['G-3', 8], ['F-3', 2], ['E-3', 2], ['D-3', 2], ['E-3', 2]],
  [['F-3', 16]],
];
const ACCORDS_DU_THEME = ['F', 'G/F', 'F', 'G/F', 'Dm', 'Am', 'G', 'C', 'F', 'G/F', 'Em', 'Am', 'Dm', 'G', 'C', 'F'];

// Le pont : on quitte le lydien. Ré mineur, puis si bémol (le si redevient bémol : la couleur change),
// puis la cadence de cinéma ré bémol, mi bémol, fa — et le do qui relance le thème.
const PONT: readonly (readonly Note[])[] = [
  [['D-3', 8], ['F-3', 4], ['A-3', 4]],
  [['G-3', 8, 'p'], ['F-3', 4], ['E-3', 4]],
  [['F-3', 8], ['D-3', 4], ['A#2', 4]],
  [['C-3', 12], ['D-3', 4]],
  [['F-3', 8], ['G#3', 8, 'p']],
  [['G-3', 8], ['A#3', 8, 'p']],
  [['A-3', 16]],
  [['G-3', 8], ['E-3', 4], ['D-3', 2], ['C-3', 2]],
];
const ACCORDS_DU_PONT = ['Dm', 'Dm', 'Bb', 'Bb', 'Db', 'Eb', 'F', 'C'];

// L'introduction de la version longue : un appel du motif, un silence où les tambours répondent, un second appel.
const APPEL: readonly (readonly Note[])[] = [
  [['.', 16]],
  [['.', 16]],
  [['.', 16]],
  [['.', 8], ['B-2', 4], ['C-3', 4]],
  [['F-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['G-3', 4]],
  [['.', 16]],
  [['F-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['A-3', 4]],
  [['G-3', 4], ['E-3', 4], ['D-3', 4], ['C-3', 4]],
];
const ACCORDS_DE_L_APPEL = ['F', 'F', 'G/F', 'G/F', 'F', 'G/F', 'Dm', 'C'];

// La respiration : les arpèges et le chœur, le motif très doux, avec son écho.
const RESPIRATION: readonly (readonly Note[])[] = [
  [['.', 16]],
  [['.', 16]],
  [['F-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['G-3', 4]],
  [['F-3', 16]],
  [['.', 16]],
  [['A-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['E-3', 4]],
  [['D-3', 16]],
  [['C-3', 8], ['B-2', 4], ['C-3', 4]],
];
const ACCORDS_DE_LA_RESPIRATION = ['F', 'G/F', 'F', 'G/F', 'Dm', 'Am', 'G', 'C'];

/** Volume de chaque instrument (0 à 64). Les graves et la guitare portent, les cuivres chantent par-dessus. */
const VOLUMES = { basse: 44, grosseCaisse: 50, guitare: 54, cuivres: 56, cuivresHauts: 50, caisse: 44, cymbale: 30, tom: 50, timbale: 56, taiko: 54, nappe: 44, souffle: 46, arpege: 26, choeur: 48 };

export function theme(avecVersionLongue: boolean): ModSong {
  const s = new SongBuilder(TITRE_DU_THEME);
  const ins = {
    basse: s.add(basseGalop()),
    grosseCaisse: s.add(disquette('st-02/BassDrum5', VOLUMES.grosseCaisse)),
    guitare: s.add(disquette('st-02/ElecGuitar', VOLUMES.guitare, { boucle: true })),
    cuivres: s.add(disquette('st-02/SqBrass', VOLUMES.cuivres, { boucle: true })),
    cuivresHauts: s.add(disquette('st-01/RoomBrass', VOLUMES.cuivresHauts, { boucle: true })),
    caisse: s.add(disquette('st-02/Snare7', VOLUMES.caisse)),
    cymbale: s.add(disquette('st-02/Cymbal1', VOLUMES.cymbale)),
    tom: s.add(disquette('st-01/ElecTom', VOLUMES.tom)),
    timbale: s.add(disquette('st-02/Perc-Timpani', VOLUMES.timbale)),
    taiko: s.add(disquette('st-02/Perc-Taiko', VOLUMES.taiko)),
    nappe: s.add(variant(nappe(), 'nappe', VOLUMES.nappe)),
    souffle: s.add(souffle()),
    arpege: s.add(variant(chip(), 'arpege', VOLUMES.arpege)),
    choeur: s.add(echantillon('choeur', VOLUMES.choeur)),
  };

  /** La timbale sonne do dièse sur C-2 : pour entendre une note, on écrit le demi-ton du dessous. */
  const TIMBALE: Record<string, string> = { F2: 'E-2', G2: 'F#2', A2: 'G#2', B2: 'A#2', C3: 'B-2', D3: 'C#3', E3: 'D#3', F3: 'E-3' };
  const KIT = {
    s: { inst: ins.caisse, note: 'C-3', volume: 0x30 },
    S: { inst: ins.caisse, note: 'C-3', volume: 0x40 },
    r: { inst: ins.caisse, note: 'C-3', volume: 0x18 },
    c: { inst: ins.cymbale, note: 'C-3', volume: 0x40 },
    t: { inst: ins.tom, note: 'D-3', volume: 0x38 },
    m: { inst: ins.tom, note: 'A-2', volume: 0x3c },
    b: { inst: ins.tom, note: 'E-2', volume: 0x40 },
    T: { inst: ins.taiko, note: 'F-2', volume: 0x40 },
    x: { inst: ins.timbale, note: TIMBALE.F2, volume: 0x40 },
    y: { inst: ins.timbale, note: TIMBALE.C3, volume: 0x38 },
  };

  /** La mélodie d'une mesure (ou d'un silence), à partir de la ligne `depart` : vibrato après trois lignes sur les notes longues. */
  const melodie = (p: PatternWriter, voie: number, inst: number, notes: readonly Note[], depart: number, volume?: number) => {
    let ligne = depart;
    for (const [note, duree, option] of notes) {
      if (note !== '.') {
        if (option === 'p') p.put(ligne, voie, note, inst, 0x3, 0x0c);
        else p.put(ligne, voie, note, inst, volume !== undefined ? 0xc : 0, volume ?? 0);
        if (duree >= 6) for (let k = 3; k < duree; k++) p.put(ligne + k, voie, null, 0, 0x4, k === 3 ? 0x35 : 0x00);
      }
      ligne += duree;
    }
  };

  /** L'écho fait main : la même mélodie, plus douce, trois lignes plus tard, sur une autre voie. */
  const echo = (p: PatternWriter, voie: number, inst: number, notes: readonly Note[], depart: number, volume: number) => {
    let ligne = depart + 3;
    for (const [note, duree] of notes) {
      if (note !== '.' && ligne < depart + MESURE) p.put(ligne, voie, note, inst, 0xc, volume);
      ligne += duree;
    }
  };

  /** Le galop de la basse : sur chaque temps, une croche puis deux doubles ; la grosse caisse sur les temps 1 et 3. */
  const galop = (p: PatternWriter, accord: string, depart: number, grosseCaisse = true) => {
    const [bas, haut] = ACCORDS[accord].basse;
    for (let temps = 0; temps < 4; temps++) {
      const l = depart + temps * 4;
      if (grosseCaisse && temps % 2 === 0) p.put(l, 0, 'A#2', ins.grosseCaisse);
      else p.put(l, 0, bas, ins.basse);
      p.put(l + 2, 0, bas, ins.basse, 0xc, 0x30);
      p.put(l + 3, 0, haut, ins.basse, 0xc, 0x34);
    }
  };

  /** La guitare : un accord de puissance (fondamentale, quinte, octave) frappé toutes les `pas` lignes et tenu entre deux. */
  const puissance = (p: PatternWriter, accord: string, depart: number, pas: number, lignes = MESURE) => {
    const note = ACCORDS[accord].guitare;
    for (let k = 0; k < lignes; k++) p.put(depart + k, 1, k % pas === 0 ? note : null, k % pas === 0 ? ins.guitare : 0, 0x0, 0x7c);
  };

  /** Les arpèges du synthé : l'accord majeur ou mineur égrené à chaque tic, relancé chaque temps. */
  const arpeges = (p: PatternWriter, accord: string, depart: number) => {
    const [note, arp] = ACCORDS[accord].arpege;
    for (let k = 0; k < MESURE; k++) p.put(depart + k, 1, k % 4 === 0 ? note : null, k % 4 === 0 ? ins.arpege : 0, 0x0, arp);
  };

  /** Un motif de quatre mesures ; `ecrire` reçoit chaque mesure (son numéro et sa première ligne). */
  const motif = (ecrire: (p: PatternWriter, mesure: number, depart: number) => void) =>
    s.pattern((p) => {
      for (let m = 0; m < ROWS / MESURE; m++) ecrire(p, m, m * MESURE);
    });

  // ——— Le jingle : le logo arrive lettre à lettre (src/titre/minutage.ts). ———
  const gamme = ['F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3'];
  const jingle1 = s.pattern((p) => {
    // Première mesure : le souffle monte, la nappe enfle sur un fa grave, la timbale roule de plus en plus fort.
    p.put(0, 1, 'C-2', ins.souffle);
    p.put(0, 2, 'F-1', ins.nappe, 0xc, 0x10);
    for (let l = 1; l < MESURE; l++) p.put(l, 2, null, 0, 0xa, 0x10);
    for (let l = 0; l < MESURE; l += l < 8 ? 2 : 1) p.put(l, 3, TIMBALE.F2, ins.timbale, 0xc, 0x10 + l * 3);
    // INFINITE : à chaque lettre, la timbale monte la gamme lydienne ; grosse caisse et accord de fa à la guitare.
    IMPACTS.slice(0, 8).forEach((l, i) => {
      p.put(l, 3, TIMBALE[gamme[i]], ins.timbale, 0xc, 0x40);
      p.put(l, 0, 'A#2', ins.grosseCaisse);
      p.put(l + 2, 0, 'F-1', ins.basse);
      p.put(l, 1, 'F-2', ins.guitare, 0x0, 0x7c);
      for (let k = 1; k < 4; k++) p.put(l + k, 1, null, 0, 0x0, 0x7c);
    });
    // Les cuivres tiennent fa, puis sol, en enflant.
    p.put(16, 2, 'F-2', ins.cuivres, 0xc, 0x18);
    for (let l = 17; l < 32; l++) p.put(l, 2, null, 0, 0xa, 0x10);
    p.put(32, 2, 'G-2', ins.cuivres, 0xc, 0x20);
    for (let l = 33; l < 48; l++) p.put(l, 2, null, 0, 0xa, 0x10);
    // MEGA, une lettre par croche : le taiko, l'accord de sol sur basse de fa ; les cuivres montent au la, puis au si lydien.
    IMPACTS.slice(8, 12).forEach((l) => {
      p.put(l, 3, KIT.T.note, ins.taiko, 0xc, 0x40);
      p.put(l, 0, l % 4 === 0 ? 'A#2' : 'F-2', l % 4 === 0 ? ins.grosseCaisse : ins.basse);
      p.put(l, 1, 'G-2', ins.guitare, 0x0, 0x7c);
      p.put(l + 1, 1, null, 0, 0x0, 0x7c);
    });
    melodie(p, 2, ins.cuivres, [['A-2', 8], ['B-2', 8]], 48);
    // Puis la caisse claire roule, de plus en plus fort.
    for (let l = 56; l < 64; l++) p.put(l, 3, 'C-3', ins.caisse, 0xc, 0x14 + (l - 56) * 5);
    p.put(56, 0, 'F-1', ins.basse);
    p.put(60, 0, 'F-2', ins.basse);
    p.put(56, 1, 'G-2', ins.guitare, 0x0, 0x7c);
    for (let l = 57; l < 64; l++) p.put(l, 1, null, 0, 0x0, 0x7c);
  });
  const jingle2 = s.pattern((p) => {
    // STAR, une lettre par croche, sur l'accord de do ; les cuivres tiennent do.
    IMPACTS.slice(12, 16).forEach((l) => {
      const r = l - 64;
      p.put(r, 3, KIT.T.note, ins.taiko, 0xc, 0x40);
      p.put(r, 0, r % 4 === 0 ? 'A#2' : 'C-2', r % 4 === 0 ? ins.grosseCaisse : ins.basse);
      p.put(r, 1, 'C-3', ins.guitare, 0x0, 0x7c);
      p.put(r + 1, 1, null, 0, 0x0, 0x7c);
    });
    melodie(p, 2, ins.cuivres, [['C-3', 16]], 0);
    // Les toms dévalent jusqu'au dernier S.
    p.drums(3, 'tttmmmbb', KIT, 8);
    p.put(8, 0, 'C-2', ins.basse);
    p.put(12, 0, 'C-3', ins.basse);
    p.put(8, 1, 'C-3', ins.guitare, 0x0, 0x7c);
    for (let l = 9; l < 16; l++) p.put(l, 1, null, 0, 0x0, 0x7c);
    // Le dernier S : le thème éclate, une octave au-dessus (les cuivres de ST-01, plus brillants).
    const e = ECLAT - 64;
    p.drums(3, 'c...S.......S...c...S.......S...', KIT, e);
    galop(p, 'F', e);
    galop(p, 'G/F', e + MESURE);
    puissance(p, 'F', e, 2);
    puissance(p, 'G/F', e + MESURE, 2);
    melodie(p, 2, ins.cuivresHauts, THEME[0], e);
    melodie(p, 2, ins.cuivresHauts, THEME[1], e + MESURE);
    // Dernière mesure : l'accord de fa tenu, la cymbale, la timbale qui roule et s'éteint.
    const f = e + 2 * MESURE;
    melodie(p, 2, ins.cuivresHauts, [['A-2', 2], ['B-2', 2], ['C-3', 4], ['F-3', 8]], f);
    p.put(f, 0, 'F-1', ins.basse);
    p.put(f + 8, 0, 'F-1', ins.basse, 0xc, 0x28);
    p.put(f, 1, 'F-2', ins.guitare, 0x0, 0x7c);
    for (let l = f + 1; l < ROWS; l++) p.put(l, 1, null, 0, l < f + 8 ? 0x0 : 0xa, l < f + 8 ? 0x7c : 0x02);
    p.put(f, 3, 'C-3', ins.cymbale, 0xc, 0x40);
    for (let l = f + 4; l < ROWS; l += 1) p.put(l, 3, TIMBALE.F2, ins.timbale, 0xc, Math.max(4, 0x30 - (l - f - 4) * 4));
  });

  const ordre = [jingle1, jingle2];
  let reprise = 0;

  if (!avecVersionLongue) {
    // Le jingle seul : puis le silence, qui tourne en boucle.
    const silence = s.pattern((p) => {
      for (let v = 0; v < CHANNELS; v++) p.put(0, v, null, 0, 0xc, 0);
    });
    ordre.push(silence);
    reprise = ordre.length - 1;
  } else {
    // ——— La version longue ———
    // L'introduction : pédale de fa, quintes à la guitare, tambours de guerre ; puis l'appel du motif.
    const intro = (moitie: number) =>
      motif((p, m, d) => {
        const n = moitie * 4 + m;
        const accord = ACCORDS_DE_L_APPEL[n];
        const [bas, haut] = ACCORDS[accord].basse;
        p.put(d, 0, 'A#2', ins.grosseCaisse);
        p.put(d + 6, 0, bas, ins.basse);
        p.put(d + 8, 0, 'A#2', ins.grosseCaisse);
        p.put(d + 11, 0, bas, ins.basse);
        p.put(d + 14, 0, haut, ins.basse);
        puissance(p, accord, d, n < 4 ? 16 : 8);
        p.drums(3, n === 3 || n === 5 ? 'T...T...tttmmbbb' : 'T.....T.T...m.b.', KIT, d);
        if (n === 0) p.put(d, 3, 'C-3', ins.cymbale, 0xc, 0x30);
        if (n < 4) {
          if (n === 0) p.put(d, 2, 'F-2', ins.nappe, 0xc, 0x20);
          if (n < 3) for (let l = n === 0 ? 1 : 0; l < MESURE; l++) p.put(d + l, 2, null, 0, 0xa, 0x01);
        }
        melodie(p, 2, ins.cuivres, APPEL[n], d);
        // Après le premier appel, son écho seul, plus doux, dans la mesure vide.
        if (n === 5) echo(p, 2, ins.cuivres, APPEL[4], d, 0x14);
      });
    // Le thème : galop, guitare en croches, caisse claire sur 2 et 4, cymbale au début de chaque phrase, toms en fin de phrase.
    const phrase = (quart: number, cuivres: number, pasDeGuitare: number) =>
      motif((p, m, d) => {
        const n = quart * 4 + m;
        galop(p, ACCORDS_DU_THEME[n], d);
        puissance(p, ACCORDS_DU_THEME[n], d, pasDeGuitare);
        melodie(p, 2, cuivres, THEME[n], d);
        const fin = m === 3;
        const batterie = fin ? '....S...S.ttmmbb' : pasDeGuitare === 1 ? '....S..s....S..s' : '....S.......S...';
        p.drums(3, batterie, KIT, d);
        if (m === 0) p.put(d, 3, 'C-3', ins.cymbale, 0xc, 0x40);
      });
    // Le pont : basse en blanches, guitare tenue, tambours en marche, roulement à la fin.
    const pont = (moitie: number) =>
      motif((p, m, d) => {
        const n = moitie * 4 + m;
        const accord = ACCORDS_DU_PONT[n];
        const [bas, haut] = ACCORDS[accord].basse;
        p.put(d, 0, 'A#2', ins.grosseCaisse);
        p.put(d + 2, 0, bas, ins.basse);
        p.put(d + 8, 0, 'A#2', ins.grosseCaisse);
        p.put(d + 10, 0, haut, ins.basse);
        puissance(p, accord, d, n >= 4 ? 4 : 8);
        melodie(p, 2, ins.cuivres, PONT[n], d);
        if (n === 7) for (let l = 0; l < MESURE; l++) p.put(d + l, 3, 'C-3', ins.caisse, 0xc, 0x10 + l * 3);
        else p.drums(3, n >= 4 ? 'T...S...T.T.S...' : 'T.......T...S...', KIT, d);
        if (m === 0) p.put(d, 3, 'C-3', ins.cymbale, 0xc, 0x38);
      });
    // La respiration : arpèges de synthé, chœur, nappe grave ; le motif très doux et son écho.
    const respiration = (moitie: number) =>
      motif((p, m, d) => {
        const n = moitie * 4 + m;
        const accord = ACCORDS_DE_LA_RESPIRATION[n];
        p.put(d, 0, ACCORDS[accord].basse[1], ins.nappe, 0xc, 0x30);
        arpeges(p, accord, d);
        melodie(p, 2, ins.cuivres, RESPIRATION[n], d, 0x24);
        p.put(d, 3, ACCORDS[accord].choeur, ins.choeur, 0xc, 0x30);
        if (n === 7) p.drums(3, '........r.r.s.S.', KIT, d);
      });

    const intro1 = intro(0);
    const intro2 = intro(1);
    const a = [0, 1, 2, 3].map((q) => phrase(q, ins.cuivres, 2));
    const pont1 = pont(0);
    const pont2 = pont(1);
    const b = [0, 1, 2, 3].map((q) => phrase(q, ins.cuivresHauts, 1));
    const resp1 = respiration(0);
    const resp2 = respiration(1);
    ordre.push(intro1, intro2);
    reprise = ordre.length;
    ordre.push(...a, pont1, pont2, ...b, resp1, resp2);
  }
  return s.sequence(ordre, reprise, TEMPO).build();
}

export const jingleDuStudio = () => theme(false);
export const themeDuStudio = () => theme(true);
