import { CHANNELS, ROWS, type ModSong } from '../audio/mod/format.ts';
import { SongBuilder, type PatternWriter } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import { type Instrument, basseGalop, chip, nappe, souffle, variant } from '../audio/mod/instruments.ts';
import { ECLAT, IMPACTS, LIGNES_DU_RAPPEL, TEMPO } from '../titre/minutage.ts';

/**
 * « Infinite Mega Stars », le thème du studio : la marque de fabrique des jeux de Mathieu (docs/titre.md).
 * En fa lydien (fa, sol, la, si, do, ré, mi) : le si naturel, quarte augmentée, donne l'émerveillement.
 * Le motif : fa, do, si, do, puis le saut vers sol — une quinte qui monte, le si lydien, un envol.
 * 105 battements par minute, vitesse 6 : un temps fait 4 lignes, une mesure 16, un motif 4 mesures.
 *
 * Les quatre voies de l'Amiga, réparties pour équilibrer la gauche et la droite :
 *   1. (gauche) basse au galop et grosse caisse sur les temps forts ;
 *   2. (droite) batterie : charleston, caisse claire, toms, cymbale, timbales, taiko ; arpèges dans la respiration ;
 *   3. (droite) la mélodie aux cuivres, vibrato retardé sur les notes longues ;
 *   4. (gauche) la guitare saturée en accords de puissance ; le chœur en contre-chant dans l'apogée et la respiration.
 * Le filtre « LED » de l'Amiga est allumé (E00) : il adoucit les aigus du 8 bits.
 *
 * Sons : cuivres (HallBrass, ST-01), guitare (ElecGuitar, ST-02) et percussions des disquettes ST-01 et ST-02 ;
 * le chœur, enregistrement libre (CC0) ; la basse, la nappe, le souffle et les arpèges sont calculés.
 * La guitare joue un accord de puissance échantillonné (fondamentale, quinte, octave mêlées en un son),
 * comme les accords échantillonnés de l'époque : l'arpège 0-7-12 bourdonnait sur un son saturé.
 *
 * Deux modules : le jingle seul (le logo qui arrive, 18 secondes, puis le silence),
 * et le jingle suivi de la version longue, qui tourne en boucle (environ deux minutes).
 * Retouché le 29 novembre 2026 après une écoute de Gemini (docs/titre.md).
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE_DU_THEME = 'infinite mega stars';
const MESURE = 16;
/** Les voies. */
const BASSE = 0;
const BATTERIE = 1;
const MELODIE = 2;
const ACCORDS_V = 3;

/** Une note de mélodie : la note (ou « . » pour un silence), sa durée en lignes, et « p » pour y glisser (portamento). */
type Note = readonly [string, number, string?];

interface Accord {
  /** Basse grave et basse une octave au-dessus. */
  basse: readonly [string, string];
  /** La fondamentale de l'accord de puissance, à la guitare. */
  guitare: string;
  /** La fondamentale et l'arpège des synthés (047 majeur, 037 mineur). */
  arpege: readonly [string, number];
}

/**
 * Les accords du morceau. « G/F » : l'accord de sol sur une basse de fa, la couleur du mode lydien.
 * La guitare le joue une octave plus haut que les autres : un sol grave frotterait contre le fa de la basse.
 */
const ACCORDS: Record<string, Accord> = {
  F: { basse: ['F-2', 'F-3'], guitare: 'F-2', arpege: ['F-2', 0x47] },
  'G/F': { basse: ['F-2', 'F-3'], guitare: 'G-3', arpege: ['G-2', 0x47] },
  G: { basse: ['G-2', 'G-3'], guitare: 'G-2', arpege: ['G-2', 0x47] },
  Am: { basse: ['A-2', 'A-3'], guitare: 'A-2', arpege: ['A-2', 0x37] },
  Dm: { basse: ['D-2', 'D-3'], guitare: 'D-2', arpege: ['D-2', 0x37] },
  Em: { basse: ['E-2', 'E-3'], guitare: 'E-2', arpege: ['E-2', 0x37] },
  C: { basse: ['C-2', 'C-3'], guitare: 'C-3', arpege: ['C-2', 0x47] },
  Bb: { basse: ['A#1', 'A#2'], guitare: 'A#2', arpege: ['A#1', 0x47] },
  Db: { basse: ['C#2', 'C#3'], guitare: 'C#3', arpege: ['C#2', 0x47] },
  Eb: { basse: ['D#2', 'D#3'], guitare: 'D#2', arpege: ['D#2', 0x47] },
};

// Le thème, seize mesures : deux phrases de huit. Notes écrites pour HallBrass (C-2 sonne do 4).
// Sur les accords G/F (mesures 2, 4, 10), la mélodie chante sol, si ou ré : un fa tenu y frottait.
const THEME: readonly (readonly Note[])[] = [
  [['F-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['G-3', 4]],
  [['D-3', 8], ['C-3', 2], ['B-2', 2], ['G-2', 4]],
  [['A-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['E-3', 4]],
  [['D-3', 12], ['C-3', 2], ['B-2', 2]],
  [['A-2', 6], ['D-3', 2], ['F-3', 4], ['E-3', 4]],
  [['E-3', 6], ['C-3', 2], ['A-2', 4], ['C-3', 4]],
  [['B-2', 4], ['D-3', 4], ['G-3', 4], ['F-3', 2], ['E-3', 2]],
  [['E-3', 12], ['D-3', 2], ['C-3', 2]],
  [['F-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['G-3', 4]],
  [['B-3', 8], ['A-3', 2], ['G-3', 2], ['D-3', 4]],
  [['E-3', 4], ['G-3', 4], ['B-3', 4], ['A-3', 2], ['G-3', 2]],
  [['A-3', 12], ['G-3', 2], ['E-3', 2]],
  [['F-3', 6], ['E-3', 2], ['D-3', 4], ['A-2', 4]],
  [['B-2', 6], ['C-3', 2], ['D-3', 4], ['G-3', 4]],
  [['G-3', 8], ['F-3', 2], ['E-3', 2], ['D-3', 2], ['E-3', 2]],
  [['F-3', 16]],
];
const ACCORDS_DU_THEME = ['F', 'G/F', 'F', 'G/F', 'Dm', 'Am', 'G', 'C', 'F', 'G/F', 'Em', 'Am', 'Dm', 'G', 'C', 'F'];

// Le contre-chant du chœur, dans l'apogée : des notes de l'accord, en blanches et en rondes, sous la mélodie.
// Le chœur sonne fa 3 sur F-2 : on écrit une octave sous le son entendu.
const CONTRE_CHANT: readonly (readonly Note[])[] = [
  [['A-2', 8], ['C-3', 8]],
  [['B-2', 16]],
  [['C-3', 8], ['A-2', 8]],
  [['B-2', 8], ['D-3', 8]],
  [['A-2', 8], ['F-2', 8]],
  [['E-2', 8], ['A-2', 8]],
  [['B-2', 8], ['D-3', 8]],
  [['C-3', 16]],
  [['A-2', 16]],
  [['B-2', 16]],
  [['G-2', 8], ['B-2', 8]],
  [['C-3', 8], ['A-2', 8]],
  [['F-2', 8], ['A-2', 8]],
  [['G-2', 8], ['B-2', 8]],
  [['C-3', 8], ['G-2', 8]],
  [['A-2', 16]],
];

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

// L'introduction de la version longue : un appel du motif, un silence où son écho répond, un second appel.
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

// La respiration : les arpèges et le chœur, le motif très doux.
const RESPIRATION: readonly (readonly Note[])[] = [
  [['.', 16]],
  [['.', 16]],
  [['F-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['G-3', 4]],
  [['D-3', 16]],
  [['.', 16]],
  [['A-2', 4], ['C-3', 4], ['B-2', 2], ['C-3', 2], ['E-3', 4]],
  [['D-3', 16]],
  [['C-3', 8], ['B-2', 4], ['C-3', 4]],
];
const ACCORDS_DE_LA_RESPIRATION = ['F', 'G/F', 'F', 'G/F', 'Dm', 'Am', 'G', 'C'];
const CHOEUR_DE_LA_RESPIRATION = ['A-2', 'B-2', 'A-2', 'B-2', 'A-2', 'C-3', 'B-2', 'G-2'];

/** Volume de chaque instrument (0 à 64). */
const VOLUMES = { basse: 46, grosseCaisse: 50, guitare: 40, cuivres: 56, caisse: 42, charleston: 28, cymbale: 24, tom: 48, timbale: 56, taiko: 52, nappe: 44, souffle: 36, arpege: 16, choeur: 50 };

const pair = (n: number) => n - (n % 2);

/**
 * Un accord de puissance échantillonné : la note, sa quinte et son octave mêlées en un seul son
 * (la quinte et l'octave lues plus vite dans le même échantillon), tenu par une boucle fondue sans clic.
 */
export function accordDePuissance(source: Instrument, nom: string, volume: number): Instrument {
  const sr = 8287;
  const n = pair(Math.floor(1.3 * sr));
  const { data, loopStart, loopLength } = source;
  const lire = (position: number) => {
    let p = position;
    if (loopLength > 2 && p >= loopStart + loopLength) p = loopStart + ((p - loopStart) % loopLength);
    if (p >= data.length - 1) return 0;
    const i = Math.floor(p);
    const f = p - i;
    return data[i] * (1 - f) + data[i + 1] * f;
  };
  const quinte = Math.pow(2, 7 / 12);
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) mix[i] = lire(i) + 0.75 * lire(i * quinte) + 0.55 * lire(i * 2);
  const boucle = pair(Math.floor(0.45 * sr));
  const fondu = Math.floor(0.2 * sr);
  for (let k = 0; k < fondu; k++) {
    const a = k / fondu;
    mix[n - fondu + k] = mix[n - fondu + k] * (1 - a) + mix[boucle - fondu + k] * a;
  }
  let pic = 1e-9;
  for (const v of mix) pic = Math.max(pic, Math.abs(v));
  const sortie = new Int8Array(n);
  for (let i = 0; i < n; i++) sortie[i] = Math.round((mix[i] / pic) * 124);
  return { name: nom, data: sortie, volume, loopStart: boucle, loopLength: n - boucle };
}

/**
 * `noel` : le jingle arrangé pour This Old Dream. Après la fanfare, un rappel du thème du jeu (« Sapin de Saarburg »,
 * l'air de « O Tannenbaum », domaine public), avec ses instruments : la flûte de Pan, la harpe, les cordes, la cloche.
 */
export function theme(avecVersionLongue: boolean, noel = false): ModSong {
  const s = new SongBuilder(TITRE_DU_THEME);
  const ins = {
    basse: s.add(basseGalop()),
    grosseCaisse: s.add(disquette('st-02/BassDrum5', VOLUMES.grosseCaisse)),
    guitare: s.add(accordDePuissance(disquette('st-02/ElecGuitar', 64, { boucle: true }), 'accord ElecGuitar', VOLUMES.guitare)),
    cuivres: s.add(disquette('st-01/HallBrass', VOLUMES.cuivres, { boucle: true })),
    caisse: s.add(disquette('st-02/Snare7', VOLUMES.caisse)),
    charleston: s.add(disquette('st-02/HiHat3', VOLUMES.charleston)),
    cymbale: s.add(disquette('st-02/Cymbal1', VOLUMES.cymbale)),
    tom: s.add(disquette('st-01/ElecTom', VOLUMES.tom)),
    timbale: s.add(disquette('st-02/Perc-Timpani', VOLUMES.timbale)),
    taiko: s.add(disquette('st-02/Perc-Taiko', VOLUMES.taiko)),
    nappe: s.add(variant(nappe(), 'nappe', VOLUMES.nappe)),
    souffle: s.add(variant(souffle(), 'souffle', VOLUMES.souffle)),
    arpege: s.add(variant(chip(), 'arpege', VOLUMES.arpege)),
    choeur: s.add(echantillon('choeur', VOLUMES.choeur)),
  };

  /** La timbale sonne do dièse sur C-2 : pour entendre une note, on écrit le demi-ton du dessous. */
  const TIMBALE: Record<string, string> = { C2: 'B-1', D2: 'C#2', E2: 'D#2', F2: 'E-2', G2: 'F#2', A2: 'G#2', B2: 'A#2', C3: 'B-2' };
  /** La basse qui suit la timbale, note pour note (basse : do 2 sur C-2). */
  const BASSE_DE_TIMBALE: Record<string, string> = { C2: 'C-2', F2: 'F-2', G2: 'G-2', A2: 'A-2', B2: 'B-2' };
  const KIT = {
    // Charleston et cymbale trois demi-tons plus haut : sous le filtre de l'Amiga, ils restaient sourds.
    h: { inst: ins.charleston, note: 'C#3', volume: 0x24 },
    H: { inst: ins.charleston, note: 'C#3', volume: 0x2a },
    s: { inst: ins.caisse, note: 'A#2', volume: 0x2c },
    S: { inst: ins.caisse, note: 'A#2', volume: 0x3c },
    r: { inst: ins.caisse, note: 'A#2', volume: 0x18 },
    c: { inst: ins.cymbale, note: 'C#3', volume: 0x3c },
    t: { inst: ins.tom, note: 'D-3', volume: 0x34 },
    m: { inst: ins.tom, note: 'A-2', volume: 0x38 },
    b: { inst: ins.tom, note: 'E-2', volume: 0x3c },
    T: { inst: ins.taiko, note: 'F-2', volume: 0x40 },
  };

  /** Une mélodie, à partir de la ligne `depart` : vibrato après trois lignes sur les notes longues. */
  const melodie = (p: PatternWriter, voie: number, inst: number, notes: readonly Note[], depart: number, volume?: number) => {
    let ligne = depart;
    for (const [note, duree, option] of notes) {
      if (note !== '.') {
        if (option === 'p') p.put(ligne, voie, note, inst, 0x3, 0x20);
        else p.put(ligne, voie, note, inst, volume !== undefined ? 0xc : 0, volume ?? 0);
        if (duree >= 6) for (let k = 3; k < duree; k++) p.put(ligne + k, voie, null, 0, 0x4, k === 3 ? 0x35 : 0x00);
      }
      ligne += duree;
    }
  };

  /** L'écho fait main : la même mélodie, plus douce, trois lignes plus tard. */
  const echo = (p: PatternWriter, voie: number, inst: number, notes: readonly Note[], depart: number, volume: number) => {
    let ligne = depart + 3;
    for (const [note, duree] of notes) {
      if (note !== '.' && ligne < depart + MESURE) p.put(ligne, voie, note, inst, 0xc, volume);
      ligne += duree;
    }
  };

  /** Sur les notes tenues d'une voie d'accompagnement, le volume baisse d'un cran toutes les deux lignes (effet EB1). */
  const effacer = (p: PatternWriter, voie: number, notes: readonly Note[], depart: number) => {
    let ligne = depart;
    for (const [note, duree] of notes) {
      if (note !== '.' && duree >= 6) for (let k = 2; k < duree; k += 2) p.put(ligne + k, voie, null, 0, 0xe, 0xb1);
      ligne += duree;
    }
  };

  /** Le galop de la basse : sur chaque temps, une croche puis deux doubles ; la grosse caisse sur les temps 1 et 3. */
  const galop = (p: PatternWriter, accord: string, depart: number) => {
    const [bas, haut] = ACCORDS[accord].basse;
    for (let temps = 0; temps < 4; temps++) {
      const l = depart + temps * 4;
      if (temps % 2 === 0) p.put(l, BASSE, 'A#2', ins.grosseCaisse);
      else p.put(l, BASSE, bas, ins.basse, 0xc, 0x40);
      p.put(l + 2, BASSE, bas, ins.basse, 0xc, 0x30);
      p.put(l + 3, BASSE, haut, ins.basse, 0xc, 0x36);
    }
  };

  /**
   * La guitare : l'accord frappé aux lignes `coups` de la mesure, chaque coup coupé `tenue` lignes plus tard
   * (de l'air entre les coups) ; le premier coup plus fort.
   */
  const guitare = (p: PatternWriter, accord: string, depart: number, coups: readonly number[], tenue: number) => {
    const note = ACCORDS[accord].guitare;
    coups.forEach((c, i) => {
      p.put(depart + c, ACCORDS_V, note, ins.guitare, 0xc, i === 0 ? 0x30 : 0x26);
      const fin = c + tenue;
      if (fin < MESURE && !coups.includes(fin)) p.put(depart + fin, ACCORDS_V, null, 0, 0xc, 0);
    });
  };
  /** Le rythme de la guitare dans le thème : 3 + 3 + 2, deux fois par mesure, qui pousse en avant. */
  const SYNCOPE = [0, 3, 6, 8, 11, 14];

  /** Les arpèges du synthé : l'accord égrené à chaque tic, relancé chaque temps. */
  const arpeges = (p: PatternWriter, accord: string, depart: number, voie: number) => {
    const [note, arp] = ACCORDS[accord].arpege;
    for (let k = 0; k < MESURE; k++) p.put(depart + k, voie, k % 4 === 0 ? note : null, k % 4 === 0 ? ins.arpege : 0, 0x0, arp);
  };

  /** Un motif de quatre mesures ; `ecrire` reçoit chaque mesure (son numéro et sa première ligne). */
  const motif = (ecrire: (p: PatternWriter, mesure: number, depart: number) => void) =>
    s.pattern((p) => {
      for (let m = 0; m < ROWS / MESURE; m++) ecrire(p, m, m * MESURE);
    });

  // ——— Le jingle : le logo arrive lettre à lettre (src/titre/minutage.ts). ———
  const jingle1 = s.pattern((p) => {
    // Le filtre de l'Amiga, allumé pour tout le morceau.
    p.put(0, BASSE, null, 0, 0xe, 0x00);
    // Première mesure : le souffle monte, la nappe enfle sur un fa grave, la timbale roule de plus en plus fort,
    // en alternant fa et do et en variant la frappe (un roulement à la main, pas une mitraillette).
    p.put(0, ACCORDS_V, 'C-2', ins.souffle);
    p.put(0, MELODIE, 'F-1', ins.nappe, 0xc, 0x10);
    for (let l = 1; l < MESURE; l++) p.put(l, MELODIE, null, 0, 0xa, 0x10);
    for (let l = 0; l < MESURE; l += l < 8 ? 2 : 1) {
      const frappe = 0x0c + l * 2 + (l % 3 === 0 ? 6 : 0) + (l % 2 ? -3 : 0);
      p.put(l, BATTERIE, l % 2 ? TIMBALE.C2 : TIMBALE.F2, ins.timbale, 0xc, Math.max(4, Math.min(0x34, frappe)));
    }
    // INFINITE : à chaque lettre, un coup de timbale (fa et do, puis la montée fa, sol, la, si), la grosse caisse,
    // la basse qui suit la timbale, et l'accord de fa coupé juste avant le coup suivant : le choc ressort.
    const timbales = ['F2', 'C2', 'F2', 'C2', 'F2', 'G2', 'A2', 'B2'];
    IMPACTS.slice(0, 8).forEach((l, i) => {
      p.put(l, BATTERIE, TIMBALE[timbales[i]], ins.timbale, 0xc, 0x40);
      p.put(l, BASSE, 'A#2', ins.grosseCaisse);
      p.put(l + 2, BASSE, BASSE_DE_TIMBALE[timbales[i]], ins.basse, 0xc, 0x38);
      p.put(l, ACCORDS_V, 'F-2', ins.guitare, 0xc, 0x2c);
      p.put(l + 3, ACCORDS_V, null, 0, 0xc, 0);
    });
    // Les cuivres tiennent fa, puis sol, en enflant.
    p.put(16, MELODIE, 'F-2', ins.cuivres, 0xc, 0x18);
    for (let l = 17; l < 32; l++) p.put(l, MELODIE, null, 0, 0xa, 0x10);
    p.put(32, MELODIE, 'G-2', ins.cuivres, 0xc, 0x20);
    for (let l = 33; l < 48; l++) p.put(l, MELODIE, null, 0, 0xa, 0x10);
    // MEGA, une lettre par croche : le taiko sur les temps, le tom entre deux ; l'accord G/F ; les cuivres montent au la, puis au si lydien.
    IMPACTS.slice(8, 12).forEach((l) => {
      if (l % 4 === 0) p.put(l, BATTERIE, KIT.T.note, ins.taiko, 0xc, 0x40);
      else p.put(l, BATTERIE, KIT.m.note, ins.tom, 0xc, 0x3c);
      p.put(l, BASSE, l % 4 === 0 ? 'A#2' : 'F-2', l % 4 === 0 ? ins.grosseCaisse : ins.basse);
      p.put(l, ACCORDS_V, ACCORDS['G/F'].guitare, ins.guitare, 0xc, 0x28);
      p.put(l + 1, ACCORDS_V, null, 0, 0xc, 0);
    });
    melodie(p, MELODIE, ins.cuivres, [['A-2', 8], ['B-2', 8]], 48);
    // Puis la caisse claire roule, en crescendo, frappe main droite, main gauche.
    for (let l = 56; l < 64; l++) p.put(l, BATTERIE, 'A#2', ins.caisse, 0xc, 0x10 + (l - 56) * 4 + (l % 2 ? -4 : 0));
    p.put(56, BASSE, 'F-2', ins.basse);
    p.put(60, BASSE, 'F-3', ins.basse);
    p.put(56, ACCORDS_V, ACCORDS['G/F'].guitare, ins.guitare, 0xc, 0x20);
  });
  const jingle2 = s.pattern((p) => {
    // STAR, une lettre par croche, sur l'accord de do ; les cuivres tiennent do.
    IMPACTS.slice(12, 16).forEach((l) => {
      const r = l - 64;
      if (r % 4 === 0) p.put(r, BATTERIE, KIT.T.note, ins.taiko, 0xc, 0x40);
      else p.put(r, BATTERIE, KIT.m.note, ins.tom, 0xc, 0x3c);
      p.put(r, BASSE, r % 4 === 0 ? 'A#2' : 'C-2', r % 4 === 0 ? ins.grosseCaisse : ins.basse);
      p.put(r, ACCORDS_V, 'C-3', ins.guitare, 0xc, 0x2c);
      p.put(r + 1, ACCORDS_V, null, 0, 0xc, 0);
    });
    melodie(p, MELODIE, ins.cuivres, [['C-3', 16]], 0);
    // Les toms dévalent jusqu'au dernier S.
    p.drums(BATTERIE, 'tttmmmbb', KIT, 8);
    p.put(8, BASSE, 'C-2', ins.basse);
    p.put(12, BASSE, 'C-3', ins.basse);
    p.put(8, ACCORDS_V, 'C-3', ins.guitare, 0xc, 0x28);
    p.put(15, ACCORDS_V, null, 0, 0xc, 0);
    // Le dernier S : le thème éclate.
    const e = ECLAT - 64;
    p.drums(BATTERIE, 'c.h.S.h.H.h.S.h.c.h.S.h.H.h.S.H.', KIT, e);
    galop(p, 'F', e);
    galop(p, 'G/F', e + MESURE);
    guitare(p, 'F', e, SYNCOPE, 2);
    guitare(p, 'G/F', e + MESURE, SYNCOPE, 2);
    melodie(p, MELODIE, ins.cuivres, THEME[0], e);
    melodie(p, MELODIE, ins.cuivres, THEME[1], e + MESURE);
    // Dernière mesure : l'accord de fa tenu qui s'éteint, la cymbale, la timbale qui roule et s'éteint.
    const f = e + 2 * MESURE;
    melodie(p, MELODIE, ins.cuivres, [['A-2', 2], ['B-2', 2], ['C-3', 4], ['F-3', 8]], f);
    p.put(f, BASSE, 'F-2', ins.basse);
    p.put(f + 8, BASSE, 'F-2', ins.basse, 0xc, 0x28);
    p.put(f, ACCORDS_V, 'F-2', ins.guitare, 0xc, 0x2c);
    for (let l = f + 4; l < ROWS; l++) p.put(l, ACCORDS_V, null, 0, 0xa, 0x02);
    p.put(f, BATTERIE, 'C#3', ins.cymbale, 0xc, 0x34);
    for (let l = f + 4; l < ROWS; l++) p.put(l, BATTERIE, l % 2 ? TIMBALE.C2 : TIMBALE.F2, ins.timbale, 0xc, Math.max(4, 0x2c - (l - f - 4) * 3));
  });

  const ordre = [jingle1, jingle2];
  let reprise = 0;

  if (noel) {
    // ——— Le rappel de Noël : le début de « O Tannenbaum », comme dans « Sapin de Saarburg » (src/music/noel.ts). ———
    // Mêmes sons, mêmes notes, mêmes volumes que là-bas : fa majeur, puis ré mineur, où commence la musique de l'intro.
    const flute = s.add(disquette('st-01/PanFlute', 40, { boucle: true, avant: 3900 }));
    const harpe = s.add(echantillon('harpe', 56));
    const cloche = s.add(echantillon('cloche', 30));
    const cordesF = s.add(echantillon('cordes-F', 40));
    const cordesDm = s.add(echantillon('cordes-Dm', 40));
    ordre.push(
      s.pattern((p) => {
        // La flûte, à droite : la levée (do), « O Tan-nen-baum » (fa, fa, fa, sol), « o Tan-nen-baum » (la, la, la tenu).
        melodie(p, MELODIE, flute, [['C-2', 4], ['F-2', 3], ['F-2', 1], ['F-2', 6], ['G-2', 2], ['A-2', 3], ['A-2', 1], ['A-2', 12]], 0, 0x38);
        // Les cordes, à gauche : fa majeur, puis ré mineur sous le la tenu ; elles s'éteignent à la fin.
        p.put(0, ACCORDS_V, 'C-3', cordesF, 0xc, 0x40);
        p.put(16, ACCORDS_V, 'C-3', cordesDm, 0xc, 0x40);
        p.put(28, ACCORDS_V, 'C-3', cordesDm, 0xc, 0x38);
        for (let l = 32; l < LIGNES_DU_RAPPEL; l++) p.put(l, ACCORDS_V, null, 0, 0xa, 0x06);
        // La harpe, à droite : l'accord brisé en croches, doux ; puis la cloche de la fonderie, un fa qui sonne seul.
        const arpeges = ['F-2', 'A-2', 'C-3', 'F-3', 'C-3', 'A-2', 'F-2', 'A-2', 'D-2', 'A-2', 'D-3', 'F-3', 'D-3', 'A-2'];
        arpeges.forEach((note, i) => p.put(i * 2, BATTERIE, note, harpe, 0xc, 0x20));
        p.put(28, BATTERIE, 'F-2', cloche, 0xc, 0x20);
        // La basse, à gauche : un fa grave, puis un ré.
        p.put(0, BASSE, 'F-2', ins.basse, 0xc, 0x34);
        p.put(16, BASSE, 'D-2', ins.basse, 0xc, 0x34);
        for (let l = 30; l < LIGNES_DU_RAPPEL; l++) p.put(l, BASSE, null, 0, 0xa, 0x04);
        for (let l = 34; l < LIGNES_DU_RAPPEL; l++) p.put(l, MELODIE, null, 0, 0xa, 0x06);
        // Le rappel s'arrête là : saut au motif suivant, le silence.
        p.put(LIGNES_DU_RAPPEL - 1, BATTERIE, null, 0, 0xd, 0);
      }),
    );
  }

  if (!avecVersionLongue) {
    // Le jingle seul : puis le silence, qui tourne en boucle.
    const silence = s.pattern((p) => {
      for (let v = 0; v < CHANNELS; v++) p.put(0, v, null, 0, 0xc, 0);
    });
    ordre.push(silence);
    reprise = ordre.length - 1;
  } else {
    // ——— La version longue ———
    // L'introduction : pédale de fa, accords tenus à la guitare, tambours de guerre ; puis l'appel du motif et son écho.
    const intro = (moitie: number) =>
      motif((p, m, d) => {
        const n = moitie * 4 + m;
        const accord = ACCORDS_DE_L_APPEL[n];
        const [bas, haut] = ACCORDS[accord].basse;
        p.put(d, BASSE, 'A#2', ins.grosseCaisse);
        p.put(d + 6, BASSE, bas, ins.basse, 0xc, 0x38);
        p.put(d + 8, BASSE, 'A#2', ins.grosseCaisse);
        p.put(d + 11, BASSE, bas, ins.basse, 0xc, 0x30);
        p.put(d + 14, BASSE, haut, ins.basse, 0xc, 0x34);
        guitare(p, accord, d, n < 4 ? [0] : [0, 8], n < 4 ? 14 : 6);
        p.drums(BATTERIE, n === 3 || n === 5 ? 'T...T...tttmmbbb' : 'T.....T.T...m.b.', KIT, d);
        if (n === 0) {
          p.put(d, BATTERIE, 'C#3', ins.cymbale, 0xc, 0x30);
          // La nappe fait le lien avec l'accord final du jingle, puis s'efface sous l'appel.
          p.put(d, MELODIE, 'F-2', ins.nappe, 0xc, 0x30);
        }
        if (n < 3) for (let l = n === 0 ? 1 : 0; l < MESURE; l++) p.put(d + l, MELODIE, null, 0, 0xa, n === 2 ? 0x02 : 0x00);
        melodie(p, MELODIE, ins.cuivres, APPEL[n], d);
        if (n === 5) echo(p, MELODIE, ins.cuivres, APPEL[4], d, 0x14);
      });
    // Le thème : galop, guitare syncopée, charleston en croches, caisse claire sur 2 et 4, toms en fin de phrase.
    const phraseA = (quart: number) =>
      motif((p, m, d) => {
        const n = quart * 4 + m;
        galop(p, ACCORDS_DU_THEME[n], d);
        guitare(p, ACCORDS_DU_THEME[n], d, SYNCOPE, 2);
        melodie(p, MELODIE, ins.cuivres, THEME[n], d);
        // Charleston en croches, fort sur les temps, faible entre deux.
        p.drums(BATTERIE, m === 3 ? 'H.h.S.h.S.ttmmbb' : 'H.h.S.h.H.h.S.h.', KIT, d);
        if (m === 0) p.put(d, BATTERIE, 'C#3', ins.cymbale, 0xc, 0x3c);
      });
    // L'apogée : le thème repris, le chœur en contre-chant à gauche, la batterie plus dense, une cymbale toutes les deux mesures.
    const phraseB = (quart: number) =>
      motif((p, m, d) => {
        const n = quart * 4 + m;
        galop(p, ACCORDS_DU_THEME[n], d);
        // La mélodie devant (pleine puissance), le chœur derrière : plus doux, et il s'efface un peu sur ses tenues.
        melodie(p, MELODIE, ins.cuivres, THEME[n], d, 0x40);
        melodie(p, ACCORDS_V, ins.choeur, CONTRE_CHANT[n], d, 0x2a);
        effacer(p, ACCORDS_V, CONTRE_CHANT[n], d);
        p.drums(BATTERIE, m === 3 ? 'H.h.S.hsS.ttmmbb' : 'H.hhS.h.H.hhS.hs', KIT, d);
        if (m % 2 === 0) p.put(d, BATTERIE, 'C#3', ins.cymbale, 0xc, m === 0 ? 0x3c : 0x2c);
      });
    // Le pont : basse en blanches, accords tenus, tambours en marche, roulement à la fin.
    const pont = (moitie: number) =>
      motif((p, m, d) => {
        const n = moitie * 4 + m;
        const accord = ACCORDS_DU_PONT[n];
        const [bas, haut] = ACCORDS[accord].basse;
        p.put(d, BASSE, 'A#2', ins.grosseCaisse);
        p.put(d + 2, BASSE, bas, ins.basse, 0xc, 0x3c);
        p.put(d + 8, BASSE, 'A#2', ins.grosseCaisse);
        p.put(d + 10, BASSE, haut, ins.basse, 0xc, 0x34);
        guitare(p, accord, d, n >= 4 ? [0, 4, 8, 12] : [0, 8], n >= 4 ? 3 : 7);
        melodie(p, MELODIE, ins.cuivres, PONT[n], d);
        if (n === 7) for (let l = 0; l < MESURE; l++) p.put(d + l, BATTERIE, 'A#2', ins.caisse, 0xc, 0x10 + l * 2 + (l % 2 ? -3 : 0));
        else p.drums(BATTERIE, n >= 4 ? 'T.h.S.h.T.T.S.h.' : 'T.h.h.h.T.h.S.h.', KIT, d);
        if (m === 0) p.put(d, BATTERIE, 'C#3', ins.cymbale, 0xc, 0x3c);
      });
    // La respiration : arpèges à droite, chœur et nappe grave à gauche ; le motif très doux.
    // Les deux dernières mesures relancent : la timbale roule en crescendo, puis le souffle monte et les toms dévalent ;
    // trois lignes avant le retour du thème, un silence franc (la nappe, la mélodie et le souffle se taisent).
    const respiration = (moitie: number) =>
      motif((p, m, d) => {
        const n = moitie * 4 + m;
        const accord = ACCORDS_DE_LA_RESPIRATION[n];
        p.put(d, BASSE, ACCORDS[accord].basse[1], ins.nappe, 0xc, 0x30);
        melodie(p, MELODIE, ins.cuivres, RESPIRATION[n], d, 0x24);
        if (n < 6) arpeges(p, accord, d, BATTERIE);
        if (n < 7) p.put(d, ACCORDS_V, CHOEUR_DE_LA_RESPIRATION[n], ins.choeur, 0xc, 0x30);
        if (n === 6) {
          for (let l = 0; l < MESURE; l += l < 8 ? 2 : 1) p.put(d + l, BATTERIE, l % 2 ? TIMBALE.C2 : TIMBALE.F2, ins.timbale, 0xc, 0x18 + l + (l % 2 ? -2 : 0));
        }
        if (n === 7) {
          p.put(d, BATTERIE, 'C-2', ins.souffle);
          p.drums(ACCORDS_V, 'r.r.s.s.ttmmbbSS', KIT, d);
          for (const v of [BASSE, MELODIE, BATTERIE]) p.put(d + 13, v, null, 0, 0xc, 0);
        }
      });

    ordre.push(intro(0), intro(1));
    reprise = ordre.length;
    ordre.push(phraseA(0), phraseA(1), phraseA(2), phraseA(3), pont(0), pont(1), phraseB(0), phraseB(1), phraseB(2), phraseB(3), respiration(0), respiration(1));
  }
  return s.sequence(ordre, reprise, TEMPO).build();
}

export const jingleDuStudio = () => theme(false);
export const themeDuStudio = () => theme(true);
/** Le jingle arrangé pour This Old Dream : la fanfare du studio, puis le rappel de « O Tannenbaum ». */
export const jingleDeNoel = () => theme(false, true);
