import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { type Instrument, chip } from '../audio/mod/instruments.ts';
import { EPOQUES, LIGNES_PAR_MESURE, LIGNES_PAR_MOTIF, MOTIFS, TEMPO } from '../route/musique.ts';

/**
 * La radio de la route (PLAN_ROUTE.md, partie 4) : un seul air, rapide, en cinq couleurs, une par époque.
 * Composition originale. Chaque morceau sonne comme la radio de son année, avec les sons de l'Amiga :
 *
 *   2026  l'électro d'aujourd'hui : une dent de scie au chant (SawLead), une basse en dent de scie épaisse en octaves
 *         (NoisySawBassDeluxe), des arpèges carrés en doubles croches ;
 *   2016  l'électro des années 2010 : une harpe pincée au chant, une nappe à effet phaser qui « pompe » sur chaque temps
 *         (FazerPad), la basse FM (DXBass), des claquements de mains (80sClap) ;
 *   2006  le rock : des accords de guitare saturée en croches étouffées (CityGuitar), des cuivres au chant (HornyBrass),
 *         la basse FM ;
 *   1996  la dance : la grosse caisse sur chaque temps, une basse acide entre les temps (Rez), des coups de cuivres en accords
 *         (HornyBrass), un lead doublé à l'octave au chant (OctaveLead) ;
 *   1986  la pop des synthétiseurs : une onde carrée au chant, des accords en arpège rapide (effet 0xy), la basse FM au galop,
 *         la caisse claire « gated » des années 80, des toms électroniques.
 * La batterie de tous : les enregistrements de Mathieu (RoomKick, AtomicSnare, ClosedHiHat, OpenHiHat), et la crash de ST-02.
 * Les sons de Mathieu sont tous en do : do 4 sur C-3 pour les leads et les nappes, do 2 pour les basses (mesuré).
 *
 * En la mineur, à 4/4, 150 noires par minute : une ligne dure 0,1 s, une mesure 16 lignes (1,6 s).
 * Vingt motifs de deux mesures (3,2 s), puis la boucle : 64 s. Le minutage commun avec l'écran : src/route/musique.ts.
 *
 *   mesures  1 à  4  l'entrée : la m, fa, sol, mi ; les accords et la batterie, la basse à la troisième mesure ;
 *   mesures  5 à 12  A : la m, fa, do, sol, la m, fa, sol, mi ; l'air monte d'un arpège de la mineur ;
 *   mesures 13 à 20  B : fa, sol, mi m, la m, fa, sol, la m, mi ; l'air chante plus haut ;
 *   mesures 21 à 28  A, encore ;
 *   mesures 29 à 32  le pont : fa, sol, mi, mi ; sans chant, la batterie se tait, puis roule ;
 *   mesures 33 à 40  B, et la boucle repart sur l'entrée.
 *
 * Les cinq morceaux ont le même plan et les mêmes accords, motif par motif : la radio passe de l'un à l'autre
 * au début d'un motif, et le même air continue.
 *
 * Les quatre voies (docs/composer.md : deux à gauche, deux à droite) :
 *   1. (gauche) la basse (et, en 1996, la grosse caisse sur les temps). Jamais d'effet : les commandes y sont ;
 *   2. (droite) la batterie ;
 *   3. (droite) le chant ;
 *   4. (gauche) les accords : arpèges, nappe, guitare ou cuivres.
 * Le filtre de l'Amiga est éteint (E01) : la radio sonne clair. Chaque motif redonne le tempo (F) et le filtre,
 * et s'arrête à sa 32e ligne (D00) : on peut commencer à n'importe lequel.
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRES = EPOQUES.map((an) => `la radio, ${an}`);

/** Les voies. */
const BASSE = 0;
const BATTERIE = 1;
const CHANT = 2;
const ACCORDS = 3;

/** Les accords du plan, mesure par mesure (40 mesures, 20 motifs). */
export const PLAN: readonly string[] = [
  ...['Am', 'F', 'G', 'E'],
  ...['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E'],
  ...['F', 'G', 'Em', 'Am', 'F', 'G', 'Am', 'E'],
  ...['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E'],
  ...['F', 'G', 'E', 'E'],
  ...['F', 'G', 'Em', 'Am', 'F', 'G', 'Am', 'E'],
];

/** Les sections : la première mesure de chacune, et l'air qu'elle chante. */
export const SECTIONS = { entree: 0, a: 4, b: 12, a2: 20, pont: 28, b2: 32 } as const;

/** Les sections chantées commencent sur un coup de cymbale. */
const DEBUTS_DE_SECTION: readonly number[] = [SECTIONS.a, SECTIONS.b, SECTIONS.a2, SECTIONS.b2];

/** La fondamentale (0 : do … 11 : si) et la tierce (3 : mineure, 4 : majeure) de chaque accord. */
const ACCORD: Record<string, { fondamentale: number; tierce: number }> = {
  Am: { fondamentale: 9, tierce: 3 },
  F: { fondamentale: 5, tierce: 4 },
  C: { fondamentale: 0, tierce: 4 },
  G: { fondamentale: 7, tierce: 4 },
  E: { fondamentale: 4, tierce: 4 },
  Em: { fondamentale: 4, tierce: 3 },
};

/** Les notes d'un accord, en demi-tons depuis do : fondamentale, tierce, quinte. */
export function notesDeLAccord(accord: string): number[] {
  const a = ACCORD[accord];
  return [a.fondamentale, (a.fondamentale + a.tierce) % 12, (a.fondamentale + 7) % 12];
}

/**
 * L'air, en croches (deux lignes) : une note (« A4 » : la 4, « G#5 » : sol dièse 5), « . » la tient, « - » la coupe.
 * Huit croches par mesure. Il va de sol 4 à si 5 : sous la limite des cuivres (si 5, docs/composer.md).
 */
export const AIR_A: readonly string[] = [
  'A4 . C5 E5 A5 . G5 E5',
  'F5 . E5 C5 A4 . C5 .',
  'G4 . C5 E5 G5 . F5 E5',
  'D5 . . B4 G4 . . .',
  'A4 . C5 E5 A5 . B5 .',
  'A5 . G5 F5 E5 . C5 .',
  'D5 . E5 F5 G5 . F5 D5',
  'E5 . . . G#5 . B5 .',
];
export const AIR_B: readonly string[] = [
  'C5 . . A4 C5 . F5 .',
  'D5 . . B4 D5 . G5 .',
  'E5 . G5 . B5 . A5 G5',
  'A5 . . . E5 . . .',
  'F5 . E5 . F5 . A5 .',
  'G5 . F5 . G5 . B5 .',
  'A5 . B5 A5 E5 . C5 .',
  'B4 . . . G#4 . . .',
];

const NOMS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** La hauteur d'une note écrite « A4 » ou « G#5 », en demi-tons (la 4 = 69, comme en MIDI). */
export function hauteur(note: string): number {
  const m = /^([A-G]#?)(-?\d)$/.exec(note);
  if (!m) throw new Error(`Note illisible : ${note}`);
  return NOMS.indexOf(m[1]) + 12 * (Number(m[2]) + 1);
}

/**
 * La note à écrire dans le module pour entendre `h` (en demi-tons), sur un son qui sonne do `reference` sur C-2
 * (do 4 pour les cuivres et la dent de scie, do 5 pour la flûte de Pan et la harpe…).
 */
export function ecrite(h: number, reference: number): string {
  const i = h - 12 * (reference + 1) + 24;
  const octave = Math.floor(i / 12);
  if (octave < 1 || octave > 3) throw new Error(`Hors tessiture : ${h} sur un son en do ${reference}`);
  const nom = NOMS[i % 12];
  return nom.length === 1 ? `${nom}-${octave}` : `${nom}${octave}`;
}

/** La place d'une fondamentale dans un registre : la plus basse à partir de `bas` (en demi-tons). */
function dansLeRegistre(classe: number, bas: number): number {
  return bas + ((((classe - bas) % 12) + 12) % 12);
}

/** La basse : de mi 1 à ré dièse 2. */
const BAS_DE_LA_BASSE = hauteur('E1');

/**
 * Un accord échantillonné : la note, sa tierce et sa quinte mêlées en un seul son (les intervalles lus plus vite
 * dans le même échantillon), comme les accords échantillonnés de l'époque (`accordDePuissance` pour la guitare).
 * `tenu` : une boucle fondue, sans clic ; sinon le son s'éteint seul, sur `duree` secondes au plus.
 */
export function accordEchantillonne(source: Instrument, nom: string, volume: number, intervalles: readonly number[], tenu: boolean, duree = 1.3): Instrument {
  const sr = 8287;
  const { data, loopStart, loopLength } = source;
  const fin = loopLength > 2 ? Infinity : data.length;
  const n = pair(Math.floor(Math.min(duree * sr, tenu ? Infinity : fin)));
  const lire = (position: number) => {
    let p = position;
    if (loopLength > 2 && p >= loopStart + loopLength) p = loopStart + ((p - loopStart) % loopLength);
    if (p >= data.length - 1) return 0;
    const i = Math.floor(p);
    const f = p - i;
    return data[i] * (1 - f) + data[i + 1] * f;
  };
  const mix = new Float32Array(n);
  intervalles.forEach((d, k) => {
    const r = Math.pow(2, d / 12);
    const poids = k === 0 ? 1 : 0.8;
    for (let i = 0; i < n; i++) mix[i] += poids * lire(i * r);
  });
  let boucle = 0;
  if (tenu) {
    boucle = pair(Math.floor(0.45 * sr));
    const fondu = Math.floor(0.2 * sr);
    for (let k = 0; k < fondu; k++) {
      const a = k / fondu;
      mix[n - fondu + k] = mix[n - fondu + k] * (1 - a) + mix[boucle - fondu + k] * a;
    }
  } else {
    // Le son s'éteint sur ses 20 dernières millisecondes : pas de clic à la fin.
    const fondu = Math.min(n, Math.floor(0.02 * sr));
    for (let k = 0; k < fondu; k++) mix[n - 1 - k] *= k / fondu;
  }
  let pic = 1e-9;
  for (const v of mix) pic = Math.max(pic, Math.abs(v));
  const sortie = new Int8Array(n);
  for (let i = 0; i < n; i++) sortie[i] = Math.round((mix[i] / pic) * 124);
  return { name: nom, data: sortie, volume, loopStart: tenu ? boucle : 0, loopLength: tenu ? n - boucle : 0 };
}

/**
 * Le même son, recentré sur zéro. L'onde carrée à 25 % (`chip`) n'est pas centrée : à chaque note qui part ou s'arrête,
 * ce décalage fait un coup sourd, mesuré comme des graves (27 % sous 150 Hz pour une mélodie autour de 600 Hz).
 */
export function sansContinu(inst: Instrument, nom: string, volume: number): Instrument {
  const { data, loopStart, loopLength } = inst;
  const debut = loopLength > 2 ? loopStart : 0;
  const fin = loopLength > 2 ? loopStart + loopLength : data.length;
  let somme = 0;
  for (let i = debut; i < fin; i++) somme += data[i];
  const moyenne = somme / (fin - debut);
  let pic = 1e-9;
  for (const v of data) pic = Math.max(pic, Math.abs(v - moyenne));
  const sortie = Int8Array.from(data, (v) => Math.round(((v - moyenne) / pic) * 124));
  return { ...inst, name: nom, volume, data: sortie };
}

/** Le même son une octave plus haut (une valeur sur deux, moyennées) : la tessiture de ProTracker s'arrête à si 3. */
export function octaveAuDessus(inst: Instrument, nom: string, volume: number): Instrument {
  const { data, loopStart, loopLength } = inst;
  const n = pair(Math.floor(data.length / 2));
  const sortie = new Int8Array(n);
  for (let i = 0; i < n; i++) sortie[i] = Math.round((data[2 * i] + data[Math.min(2 * i + 1, data.length - 1)]) / 2);
  const debut = pair(Math.floor(loopStart / 2));
  const longueur = loopLength > 2 ? Math.min(n - debut, pair(Math.floor(loopLength / 2))) : 0;
  return { name: nom, data: sortie, volume, loopStart: longueur ? debut : 0, loopLength: longueur };
}

/** Le son coupé à `n` octets, qui s'éteint sur ses derniers 15 % : un module léger. */
export function raccourci(inst: Instrument, n: number): Instrument {
  if (inst.data.length <= n) return inst;
  const data = Int8Array.from(inst.data.subarray(0, pair(n)));
  const fondu = Math.floor(data.length * 0.15);
  for (let k = 0; k < fondu; k++) data[data.length - 1 - k] = Math.round((data[data.length - 1 - k] * k) / fondu);
  return { ...inst, data, loopStart: 0, loopLength: 0 };
}

function pair(n: number): number {
  return n - (n % 2);
}

/** Une partition de vingt motifs de 32 lignes, écrite sur une seule ligne de temps. */
class Partition {
  readonly motifs = Array.from({ length: MOTIFS }, () => new PatternWriter());

  /** La case de la ligne `ligne` (comptée depuis le début du morceau), voie `voie`. Une seule note et un seul effet par case. */
  put(ligne: number, voie: number, note: string | null, inst: number, effet = 0, param = 0): void {
    const m = Math.floor(ligne / LIGNES_PAR_MOTIF) % MOTIFS;
    const r = ligne % LIGNES_PAR_MOTIF;
    const c = this.motifs[m].cells[r][voie];
    if (note && c.period) throw new Error(`Deux notes à la ligne ${ligne}, voie ${voie + 1}`);
    if ((effet || param) && (c.effect || c.param)) throw new Error(`Deux effets à la ligne ${ligne}, voie ${voie + 1}`);
    if (voie === BASSE && (effet || param) && !(r === 0 && effet === 0xf) && !(r === 1 && effet === 0xe) && !(r === LIGNES_PAR_MOTIF - 1 && effet === 0xd))
      throw new Error(`Un effet sur la voie de la basse, ligne ${ligne} : elle garde les commandes`);
    this.motifs[m].put(r, voie, note, inst, effet, param);
  }

  /** Les commandes de chaque motif, sur la voie de la basse : le tempo, le filtre éteint, la fin du motif à 32 lignes. */
  commandes(): void {
    for (let m = 0; m < MOTIFS; m++) {
      const l = m * LIGNES_PAR_MOTIF;
      this.put(l, BASSE, null, 0, 0xf, TEMPO);
      this.put(l + 1, BASSE, null, 0, 0xe, 0x01);
      this.put(l + LIGNES_PAR_MOTIF - 1, BASSE, null, 0, 0xd, 0x00);
    }
  }
}

/** Une frappe de la batterie : le son, la note, le volume. */
type Frappe = { inst: number; note: string; volume: number };

/** Ce qui change d'une époque à l'autre. */
interface Couleur {
  /** La batterie, une lettre par ligne (seize par mesure) : la mesure ordinaire, et celle qui finit une phrase de quatre. */
  grille: string;
  remplissage: string;
  kit: Record<string, Frappe>;
  /** La lettre de la frappe qui roule à la fin du pont (caisse claire, ou claquements de mains). */
  roulement: string;
  /** Le chant : le son, sa hauteur (do `reference` sur C-2), le vibrato des notes longues (0 : aucun). */
  chant: { inst: number; reference: number; vibrato: number };
  /** La hauteur de la basse : do `refBasse` sur C-2. */
  refBasse: number;
  /** La basse, mesure par mesure, et les accords. */
  basse: (p: Partition, l: number, accord: string, mesure: number) => void;
  accords: (p: Partition, l: number, accord: string, mesure: number) => void;
}

/** Écrit l'air `air` à partir de la mesure `mesure` : vibrato après trois lignes sur les notes longues. */
function chanter(p: Partition, couleur: Couleur, air: readonly string[], mesure: number): void {
  const jetons = air.flatMap((m) => m.split(' '));
  const debut = mesure * LIGNES_PAR_MESURE;
  jetons.forEach((j, k) => {
    if (j === '.') return;
    const l = debut + 2 * k;
    if (j === '-') {
      p.put(l, CHANT, null, 0, 0xc, 0);
      return;
    }
    p.put(l, CHANT, ecrite(hauteur(j), couleur.chant.reference), couleur.chant.inst);
    let duree = 2;
    while (jetons[k + duree / 2] === '.') duree += 2;
    if (couleur.chant.vibrato && duree >= 6) for (let d = 3; d < duree; d++) p.put(l + d, CHANT, null, 0, 0x4, d === 3 ? couleur.chant.vibrato : 0);
  });
}

/** La batterie d'une mesure, d'après une grille d'une lettre par ligne. */
function frapper(p: Partition, l: number, grille: string, kit: Record<string, Frappe>): void {
  [...grille].forEach((c, k) => {
    const f = kit[c];
    if (f) p.put(l + k, BATTERIE, f.note, f.inst, 0xc, f.volume);
  });
}

/** Le morceau d'une époque, d'après sa couleur. */
function construire(s: SongBuilder, couleur: Couleur): ModSong {
  const p = new Partition();
  PLAN.forEach((accord, mesure) => {
    const l = mesure * LIGNES_PAR_MESURE;
    const entree = mesure < SECTIONS.a;
    const pont = mesure >= SECTIONS.pont && mesure < SECTIONS.b2;
    // La basse entre à la troisième mesure ; pendant le pont, une seule note par mesure.
    if (pont && mesure < SECTIONS.pont + 2) p.put(l, BASSE, ecrite(dansLeRegistre(ACCORD[accord].fondamentale, BAS_DE_LA_BASSE) + 12 * Math.max(0, couleur.refBasse - 2), couleur.refBasse), BASSE_INST);
    else if (!entree || mesure >= 2) couleur.basse(p, l, accord, mesure);
    couleur.accords(p, l, accord, mesure);

    // La batterie : la grosse caisse et le charleston seuls pour commencer ; une phrase de quatre mesures finit sur un remplissage.
    const finDePhrase = mesure % 4 === 3;
    let grille = finDePhrase ? couleur.remplissage : couleur.grille;
    if (entree && mesure < 2) grille = [...couleur.grille].map((c) => ('Kkh'.includes(c) ? c : '.')).join('');
    if (pont && mesure < SECTIONS.pont + 2) grille = 'K.......h.......';
    if (mesure === SECTIONS.b2 - 1) {
      // Le roulement de la fin du pont : les noires, puis les doubles croches, de plus en plus fort.
      const r = couleur.kit[couleur.roulement];
      for (let k = 0; k < LIGNES_PAR_MESURE; k++)
        if (k < 8 ? k % 4 === 0 : true) p.put(l + k, BATTERIE, r.note, r.inst, 0xc, Math.min(0x40, 0x1c + k * 3));
    } else {
      // Le coup de cymbale au début des sections.
      if (DEBUTS_DE_SECTION.includes(mesure)) grille = 'c' + grille.slice(1);
      frapper(p, l, grille, couleur.kit);
    }
  });
  // Le chant : A, B, A, B ; il se tait pendant l'entrée et le pont.
  chanter(p, couleur, AIR_A, SECTIONS.a);
  chanter(p, couleur, AIR_B, SECTIONS.b);
  chanter(p, couleur, AIR_A, SECTIONS.a2);
  chanter(p, couleur, AIR_B, SECTIONS.b2);
  for (const m of [SECTIONS.entree, SECTIONS.pont]) p.put(m * LIGNES_PAR_MESURE, CHANT, null, 0, 0xc, 0);
  p.commandes();
  s.patterns.push(...p.motifs.map((m) => m.cells));
  s.order = p.motifs.map((_, i) => i);
  s.restart = 0;
  return s.build();
}

/** La basse est toujours le premier son ajouté : `BASSE_INST`. */
const BASSE_INST = 1;

/** Volumes de chaque son (0 à 64). */
const VOLUMES = { basse: 30, grosseCaisse: 50, caisse: 40, charleston: 30, mains: 40, cymbale: 34, tom: 52 };

/** RoomKick sonne autour de sol dièse 1 : sur C#3, la, la tonique. */
const GROSSE_CAISSE = 'C#3';

/** La batterie commune : grosse caisse, caisse claire, charleston fermé et ouvert, cymbale ; ajoutés dans cet ordre, après la basse. */
function kitCommun(s: SongBuilder) {
  const k = s.add(disquette('mes-sons/RoomKick', VOLUMES.grosseCaisse));
  const c = s.add(raccourci(disquette('mes-sons/AtomicSnare', VOLUMES.caisse), 6000));
  const h = s.add(raccourci(disquette('mes-sons/ClosedHiHat', VOLUMES.charleston), 2400));
  const o = s.add(raccourci(disquette('mes-sons/OpenHiHat', VOLUMES.charleston), 6000));
  const y = s.add(disquette('st-02/Cymbal1', VOLUMES.cymbale));
  return {
    K: { inst: k, note: GROSSE_CAISSE, volume: 0x40 },
    k: { inst: k, note: GROSSE_CAISSE, volume: 0x30 },
    S: { inst: c, note: 'C-3', volume: 0x3c },
    s: { inst: c, note: 'C-3', volume: 0x22 },
    h: { inst: h, note: 'C-3', volume: 0x24 },
    H: { inst: o, note: 'C-3', volume: 0x20 },
    c: { inst: y, note: 'C#3', volume: 0x3c },
  };
}

/** Les claquements de mains (2016, 1996). */
function mains(s: SongBuilder) {
  const m = s.add(raccourci(disquette('mes-sons/80sClap', VOLUMES.mains), 5000));
  return { C: { inst: m, note: 'C-3', volume: 0x3c }, X: { inst: m, note: 'C-3', volume: 0x2c } };
}

/** Les basses de Mathieu, une octave plus haut : do 2 sur C-2, comme la basse du galop. */
function basseFM(volume: number): Instrument {
  return octaveAuDessus(disquette('mes-sons/DXBass', 64), 'DXBass', volume);
}

/** La basse (do `ref` sur C-2) : la fondamentale de l'accord, de mi 1 à ré dièse 2, ou son octave. */
function noteDeBasse(accord: string, octave = 0, ref = 2): string {
  return ecrite(dansLeRegistre(ACCORD[accord].fondamentale, BAS_DE_LA_BASSE) + 12 * octave, ref);
}

/** Les accords pour les arpèges et les nappes : la fondamentale à partir de `bas`, puis la tierce, la quinte, l'octave. */
function voicing(accord: string, bas: number): number[] {
  const a = ACCORD[accord];
  const f = dansLeRegistre(a.fondamentale, bas);
  return [f, f + a.tierce, f + 7, f + 12];
}

/** 2026 : l'électro d'aujourd'hui. */
export function radio2026(): ModSong {
  const s = new SongBuilder(TITRES[0]);
  s.add(octaveAuDessus(raccourci(disquette('mes-sons/NoisySawBassDeluxe', 64), 7000), 'NoisySawBass', VOLUMES.basse + 4));
  const kit = kitCommun(s);
  const chant = s.add(octaveAuDessus(disquette('mes-sons/SawLead', 64, { boucle: true, avant: 9000 }), 'SawLead', 50));
  const arpege = s.add(sansContinu(chip(), 'arpeges', 28));
  return construire(s, {
    grille: 'K.h.S.h.K.hKS.hH',
    remplissage: 'K.h.S.h.KhS.SSSS',
    kit,
    roulement: 'S',
    chant: { inst: chant, reference: 4, vibrato: 0x34 },
    refBasse: 2,
    // La basse en octaves, en croches : en bas sur le temps, en haut entre les temps.
    basse: (p, l, accord) => {
      for (let k = 0; k < LIGNES_PAR_MESURE; k += 2) p.put(l + k, BASSE, noteDeBasse(accord, k % 4 === 0 ? 0 : 1), BASSE_INST);
    },
    // Les arpèges carrés en doubles croches, qui montent : fondamentale, tierce, quinte, octave.
    accords: (p, l, accord) => {
      const notes = voicing(accord, hauteur('E3'));
      for (let k = 0; k < LIGNES_PAR_MESURE; k++) p.put(l + k, ACCORDS, ecrite(notes[k % 4], 4), arpege);
    },
  });
}

/** 2016 : l'électro des années 2010. */
export function radio2016(): ModSong {
  const s = new SongBuilder(TITRES[1]);
  s.add(basseFM(VOLUMES.basse + 10));
  const kit = { ...kitCommun(s), ...mains(s) };
  const chant = s.add(disquette('st-01/DigiHarp', 60));
  const phaser = disquette('mes-sons/FazerPad', 64);
  const mineur = s.add(accordEchantillonne(phaser, 'FazerPad mineur', 64, [0, 3, 7], true, 1));
  const majeur = s.add(accordEchantillonne(phaser, 'FazerPad majeur', 64, [0, 4, 7], true, 1));
  return construire(s, {
    grille: 'K.h.C.h.K.h.C.hh',
    remplissage: 'K.h.C.h.KhC.C.CC',
    kit,
    roulement: 'C',
    chant: { inst: chant, reference: 5, vibrato: 0 },
    refBasse: 2,
    // La basse en « trois, trois, deux » : sur la première, la quatrième et la septième croche.
    basse: (p, l, accord) => {
      for (const k of [0, 6, 12]) p.put(l + k, BASSE, noteDeBasse(accord, k === 12 ? 1 : 0), BASSE_INST);
    },
    // La nappe qui pompe : à chaque temps, elle retombe (C08) et remonte en trois lignes (A40).
    accords: (p, l, accord) => {
      const a = ACCORD[accord];
      const note = ecrite(dansLeRegistre(a.fondamentale, hauteur('E3')), 3);
      for (let t = 0; t < LIGNES_PAR_MESURE; t += 4) {
        p.put(l + t, ACCORDS, t === 0 ? note : null, a.tierce === 3 ? mineur : majeur, 0xc, 0x10);
        for (let k = 1; k < 4; k++) p.put(l + t + k, ACCORDS, null, 0, 0xa, 0x40);
      }
    },
  });
}

/** 2006 : le rock. */
export function radio2006(): ModSong {
  const s = new SongBuilder(TITRES[2]);
  s.add(basseFM(VOLUMES.basse));
  const kit = kitCommun(s);
  const chant = s.add(octaveAuDessus(disquette('mes-sons/HornyBrass', 64, { boucle: true, avant: 12000 }), 'HornyBrass', 44));
  const guitare = s.add(disquette('mes-sons/CityGuitar', 56, { boucle: true, avant: 9000 }));
  return construire(s, {
    grille: 'K.h.S.h.K.KhS.h.',
    remplissage: 'K.h.S.h.K.S.SSSS',
    kit,
    roulement: 'S',
    chant: { inst: chant, reference: 4, vibrato: 0x35 },
    refBasse: 2,
    // La basse suit la guitare, en croches.
    basse: (p, l, accord) => {
      for (let k = 0; k < LIGNES_PAR_MESURE; k += 2) p.put(l + k, BASSE, noteDeBasse(accord), BASSE_INST);
    },
    // La guitare en croches étouffées (coupées après une ligne) ; le premier temps de chaque demi-mesure sonne.
    accords: (p, l, accord) => {
      // CityGuitar est déjà un accord de puissance, en do 4 sur C-3 : de la 2 à sol dièse 3.
      const note = ecrite(dansLeRegistre(ACCORD[accord].fondamentale, hauteur('A2')), 3);
      for (let k = 0; k < LIGNES_PAR_MESURE; k += 2) {
        const sonne = k % 8 === 0;
        p.put(l + k, ACCORDS, note, guitare, 0xc, sonne ? 0x40 : 0x34);
        if (!sonne) p.put(l + k + 1, ACCORDS, null, 0, 0xc, 0);
      }
    },
  });
}

/** 1996 : la dance. */
export function radio1996(): ModSong {
  const s = new SongBuilder(TITRES[3]);
  s.add(raccourci(disquette('mes-sons/Rez', VOLUMES.basse + 14), 5000));
  const kit = { ...kitCommun(s), ...mains(s) };
  const chant = s.add(octaveAuDessus(disquette('mes-sons/OctaveLead', 64, { boucle: true, avant: 9000 }), 'OctaveLead', 44));
  const cuivres = disquette('mes-sons/HornyBrass', 64);
  const mineur = s.add(accordEchantillonne(cuivres, 'coup mineur', 64, [0, 3, 7], false, 0.5));
  const majeur = s.add(accordEchantillonne(cuivres, 'coup majeur', 64, [0, 4, 7], false, 0.5));
  return construire(s, {
    grille: '..h.C.h...h.C.hH',
    remplissage: '..h.C.h...C.CCCC',
    kit,
    roulement: 'C',
    chant: { inst: chant, reference: 4, vibrato: 0x33 },
    // Rez sonne do 4 sur C-3 : do 3 sur C-2.
    refBasse: 3,
    // La grosse caisse sur chaque temps, la basse acide entre les temps, à l'octave : la même voie.
    basse: (p, l, accord) => {
      for (let k = 0; k < LIGNES_PAR_MESURE; k += 2) p.put(l + k, BASSE, k % 4 === 0 ? GROSSE_CAISSE : noteDeBasse(accord, 1, 3), k % 4 === 0 ? kit.K.inst : BASSE_INST);
    },
    // Les coups de cuivres entre les temps.
    accords: (p, l, accord) => {
      const a = ACCORD[accord];
      // HornyBrass sonne do 4 sur C-3, do 3 sur C-2 : les accords de mi 3 à ré dièse 4.
      const note = ecrite(dansLeRegistre(a.fondamentale, hauteur('E3')), 3);
      for (let k = 2; k < LIGNES_PAR_MESURE; k += 4) p.put(l + k, ACCORDS, note, a.tierce === 3 ? mineur : majeur);
    },
  });
}

/** 1986 : la pop des synthétiseurs. */
export function radio1986(): ModSong {
  const s = new SongBuilder(TITRES[4]);
  s.add(basseFM(VOLUMES.basse));
  const kit = kitCommun(s);
  const tom = s.add(disquette('st-01/ElecTom', VOLUMES.tom));
  const chant = s.add(sansContinu(chip(), 'onde carree', 30));
  const arpege = s.add(sansContinu(chip(), 'arpege', 24));
  return construire(s, {
    grille: 'K.h.S.hKK.h.S.h.',
    remplissage: 'K.h.S.h.t.t.m.bb',
    kit: {
      ...kit,
      t: { inst: tom, note: 'D-3', volume: 0x34 },
      m: { inst: tom, note: 'A-2', volume: 0x38 },
      b: { inst: tom, note: 'E-2', volume: 0x3c },
    },
    roulement: 'S',
    chant: { inst: chant, reference: 4, vibrato: 0x44 },
    refBasse: 2,
    // La basse au galop : une croche, deux doubles croches, à chaque temps.
    basse: (p, l, accord) => {
      for (let t = 0; t < LIGNES_PAR_MESURE; t += 4) for (const k of [0, 2, 3]) p.put(l + t + k, BASSE, noteDeBasse(accord, k === 3 ? 1 : 0), BASSE_INST);
    },
    // L'accord en arpège rapide (effet 0xy : la tierce et la quinte, à chaque tic), relancé à chaque temps.
    accords: (p, l, accord) => {
      const a = ACCORD[accord];
      const note = ecrite(dansLeRegistre(a.fondamentale, hauteur('G3')), 4);
      for (let k = 0; k < LIGNES_PAR_MESURE; k++) p.put(l + k, ACCORDS, k % 4 === 0 ? note : null, arpege, 0x0, a.tierce * 16 + 7);
    },
  });
}

/** Les cinq morceaux, dans l'ordre des époques. */
export const RADIOS: readonly (() => ModSong)[] = [radio2026, radio2016, radio2006, radio1996, radio1986];
