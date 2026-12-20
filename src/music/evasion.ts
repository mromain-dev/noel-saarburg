import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { sotb } from '../audio/mod/sotb.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import { basseGalop, type Instrument } from '../audio/mod/instruments.ts';
import {
  LIGNES_PAR_MESURE,
  LIGNES_PAR_MOTIF,
  MESURES_PAR_MOTIF,
  MOTIFS,
  REPRISE,
  SECTIONS,
  TEMPO,
  premiereMesure,
} from '../evasion/musique.ts';
import { ecriteSur } from './plaine.ts';
import { AIR_A, AIR_B, PLAN as PLAN_DE_LA_ROUTE, SECTIONS as SECTIONS_DE_LA_ROUTE, accordEchantillonne, hauteur, raccourci } from './route.ts';
import { accordDePuissance } from './studio.ts';

/**
 * « Le vol » : la grande musique du jeu (docs/evasion.md, partie B, « Le son »). Composition originale.
 * L'enfant pilote la navette ; les barreaux sautent ; ils volent au-dessus de la Sarre, des sapins, puis des nuages.
 * La musique cite l'air de la route (AIR_A et AIR_B, src/music/route.ts), en entier, et en majeur :
 * sur l'accord de la, le do devient do dièse ; les accords de fa et de sol restent (fa, sol, la : la cadence des victoires).
 * Sur la route, l'air finissait toujours en suspens, sur mi. Ici, au bout des sapins, il se pose enfin sur la.
 *
 * À 4/4, 144 noires par minute (vitesse 6) : une ligne dure 5/48 s, une mesure 16 lignes (5/3 s),
 * un motif trois mesures (5 s). 46 motifs, 230 s : la durée exacte du vol. Le minutage commun : src/evasion/musique.ts.
 *
 *   La sortie (mesures 1 à 18, 0 à 30 s) : un roulement de timbales ; les barreaux sautent sur le coup de cymbale (0,42 s) ;
 *     les cuivres appellent le début de l'air, en grand, au ralenti ; la batterie entre à demi-vitesse, puis en entier ;
 *     les accords montent (fa, sol, mi, mi), la caisse claire roule, un silence, et la Sarre.
 *   La Sarre (mesures 19 à 66, 30 à 110 s) : l'entrée (coups de cuivres et guitare), l'air A et l'air B une octave plus bas,
 *     comme un cor, puis l'air A à sa hauteur avec le chœur, le pont (la boîte à musique égrène les accords, comme
 *     les guirlandes du sapin suspendu), l'air B, et une fanfare qui redescend sur mi.
 *   Les sapins (mesures 67 à 114, 110 à 190 s) : taikos et toms ; l'air de la route tel qu'il était, en la mineur, en bas,
 *     mais courageux ; puis une montée, et l'air en la majeur, en entier, en haut, avec le chœur et les timbales ;
 *     au bout, fa, sol, la : l'air se pose sur la.
 *   Le ciel (mesures 115 à 138, 190 à 230 s) : l'air seul, à la boîte à musique, sur une nappe en quinte ; puis à la flûte
 *     de Pan, et son écho ; puis presque rien : la nappe, quelques notes. Au bout, le morceau tourne sur ce presque rien.
 *
 * Les quatre voies (docs/composer.md : deux à gauche, deux à droite) :
 *   1. (gauche) la basse : au galop, ou la basse profonde de Shadow of the Beast sous les accords tenus ; elle porte
 *      les commandes de chaque motif (tempo, filtre, fin du motif) ;
 *   2. (droite) la batterie, les timbales et les taikos ; dans le ciel, la nappe ;
 *   3. (droite) le chant, aux cuivres (HallBrass de ST-01, adouci) ; les coups de cuivres ; la boîte à musique du pont ;
 *      dans le ciel, l'écho de la flûte ;
 *   4. (gauche) les accords : la guitare en accords de puissance, ou le chœur ; dans le ciel, la boîte à musique et la flûte.
 * Le filtre « LED » de l'Amiga est allumé (E00) jusqu'au ciel : le son est rond, un peu feutré. Dans le ciel, il s'éteint (E01) :
 * la boîte à musique et la flûte sonnent clair, la lumière entre.
 * L'équilibre (npm run ecoute, docs/composer.md) : l'air chantait haut, et ses harmoniques faisaient 18 % d'aigus. La première
 * fois, il chante une octave plus bas ; les cuivres sont adoucis au-dessus de 4 kHz : 13 à 14 % d'aigus, 30 % de corps.
 * Les sons de Shadow of the Beast sont utilisés seuls (avec autorisation), jamais leurs mélodies.
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE = 'le vol';

/** Les voies. */
const BASSE = 0;
const BATTERIE = 1;
const CHANT = 2;
const ACCORDS = 3;

/**
 * La hauteur de chaque son sur C-2, en demi-tons (la 4 = 69), mesurée (docs/composer.md, « La hauteur des sons ») :
 * la basse du galop, la guitare do 2 ; le chœur et la nappe en quinte do 3 ; les cuivres do 4 ;
 * la boîte à musique et la flûte de Pan do 5 ; la basse profonde la 0 ; la timbale do dièse 2.
 */
const SUR_C2 = { galop: 36, profonde: 21, guitare: 36, choeur: 48, quintes: 48, cuivres: 60, boite: 72, flute: 72, timbale: 37 } as const;

/** La fondamentale (0 : do … 11 : si) et la tierce (3 : mineure, 4 : majeure) de chaque accord. */
const ACCORD: Record<string, { fondamentale: number; tierce: number }> = {
  A: { fondamentale: 9, tierce: 4 },
  Am: { fondamentale: 9, tierce: 3 },
  F: { fondamentale: 5, tierce: 4 },
  C: { fondamentale: 0, tierce: 4 },
  G: { fondamentale: 7, tierce: 4 },
  E: { fondamentale: 4, tierce: 4 },
  Em: { fondamentale: 4, tierce: 3 },
};

/** La place d'une fondamentale dans un registre : la plus basse à partir de `bas` (en demi-tons). */
function dansLeRegistre(classe: number, bas: number): number {
  return bas + ((((classe - bas) % 12) + 12) % 12);
}

/** Les accords de l'air de la route, mesure par mesure : A (la m, fa, do, sol, la m, fa, sol, mi) et B. */
const ACCORDS_A_MINEUR = PLAN_DE_LA_ROUTE.slice(SECTIONS_DE_LA_ROUTE.a, SECTIONS_DE_LA_ROUTE.a + 8);
const ACCORDS_B_MINEUR = PLAN_DE_LA_ROUTE.slice(SECTIONS_DE_LA_ROUTE.b, SECTIONS_DE_LA_ROUTE.b + 8);
/** En majeur, la mineur devient la majeur ; le reste ne bouge pas. */
const enAccordsMajeurs = (accords: readonly string[]) => accords.map((a) => (a === 'Am' ? 'A' : a));
const ACCORDS_A = enAccordsMajeurs(ACCORDS_A_MINEUR);
const ACCORDS_B = enAccordsMajeurs(ACCORDS_B_MINEUR);

/** L'air en majeur : sur l'accord de la, le do devient do dièse. Le reste de l'air ne change pas. */
export function enMajeur(air: readonly string[], accords: readonly string[]): string[] {
  return air.map((mesure, i) => (accords[i] === 'Am' ? mesure.replace(/\bC(\d)/g, 'C#$1') : mesure));
}
export const AIR_A_MAJEUR = enMajeur(AIR_A, ACCORDS_A_MINEUR);
export const AIR_B_MAJEUR = enMajeur(AIR_B, ACCORDS_B_MINEUR);

/** Les accords du morceau, mesure par mesure (138 mesures). */
export const PLAN: readonly string[] = [
  // La sortie : l'envol (deux fois), la cascade, le pont, la montée.
  ...['A', 'A', 'F', 'G', 'A', 'A', 'F', 'G'],
  ...['A', 'F', 'C', 'G', 'F', 'G', 'E', 'E'],
  ...['E', 'E'],
  // La Sarre : l'entrée, A, B, A, le pont, B, la fanfare.
  ...['A', 'F', 'G', 'E'],
  ...ACCORDS_A,
  ...ACCORDS_B,
  ...ACCORDS_A,
  ...['F', 'G', 'E', 'E'],
  ...ACCORDS_B,
  ...['A', 'F', 'G', 'E', 'F', 'G', 'E', 'E'],
  // Les sapins : la forêt, A et B en mineur, la montée, A et B en majeur, la fin de l'air.
  ...['Am', 'Am', 'F', 'G'],
  ...ACCORDS_A_MINEUR,
  ...ACCORDS_B_MINEUR,
  ...['F', 'G', 'Am', 'Am', 'F', 'G', 'E', 'E'],
  ...ACCORDS_A,
  ...ACCORDS_B,
  ...['F', 'G', 'A', 'A'],
  // Le ciel : A, B, la fin, puis presque rien.
  ...ACCORDS_A,
  ...ACCORDS_B,
  ...['A', 'A'],
  ...['A', 'A', 'A', 'A', 'A', 'A'],
];

/** Les premières mesures de chaque partie, comptées depuis le début du morceau. */
const SORTIE = premiereMesure('sortie');
const SARRE = premiereMesure('sarre');
const SAPINS = premiereMesure('sapins');
const CIEL = premiereMesure('ciel');
/** Dans la Sarre, dans les sapins et dans le ciel : où chante chaque air. */
export const AIRS = {
  sarre: { a: SARRE + 4, b: SARRE + 12, a2: SARRE + 20, pont: SARRE + 28, b2: SARRE + 32, fanfare: SARRE + 40 },
  sapins: { a: SAPINS + 4, b: SAPINS + 12, montee: SAPINS + 20, a2: SAPINS + 28, b2: SAPINS + 36, fin: SAPINS + 44 },
  ciel: { a: CIEL, b: CIEL + 8, fin: CIEL + 16, presqueRien: CIEL + 18 },
} as const;

/** La première ligne de la mesure `mesure` (comptée depuis le début du morceau), plus `croches` et `doubles`. */
function L(mesure: number, croches = 0, doubles = 0): number {
  return mesure * LIGNES_PAR_MESURE + croches * 2 + doubles;
}

/** Une partition de 46 motifs de 48 lignes, écrite sur une seule ligne de temps. */
class Partition {
  readonly motifs = Array.from({ length: MOTIFS }, () => new PatternWriter());

  /** La case de la ligne `ligne`, voie `voie`. Une seule note et un seul effet par case. */
  put(ligne: number, voie: number, note: string | null, inst: number, effet = 0, param = 0): void {
    const m = Math.floor(ligne / LIGNES_PAR_MOTIF);
    if (m < 0 || m >= MOTIFS) throw new Error(`Ligne hors du morceau : ${ligne}`);
    const r = ligne % LIGNES_PAR_MOTIF;
    const c = this.motifs[m].cells[r][voie];
    if (note && c.period) throw new Error(`Deux notes à la ligne ${ligne} (mesure ${Math.floor(ligne / 16) + 1}), voie ${voie + 1}`);
    if ((effet || param) && (c.effect || c.param)) throw new Error(`Deux effets à la ligne ${ligne} (mesure ${Math.floor(ligne / 16) + 1}), voie ${voie + 1}`);
    this.motifs[m].put(r, voie, note, inst, effet, param);
  }

  /** Une note, avec son volume si la case n'a pas déjà un effet (les commandes, sur la voie de la basse). */
  note(ligne: number, voie: number, note: string, inst: number, volume?: number): void {
    const m = Math.floor(ligne / LIGNES_PAR_MOTIF);
    const c = this.motifs[m]?.cells[ligne % LIGNES_PAR_MOTIF][voie];
    if (volume === undefined || !c || c.effect || c.param) this.put(ligne, voie, note, inst);
    else this.put(ligne, voie, note, inst, 0xc, volume);
  }

  /** Un effet, s'il y a la place (les commandes passent avant). */
  effet(ligne: number, voie: number, effet: number, param: number): void {
    const m = Math.floor(ligne / LIGNES_PAR_MOTIF);
    const c = this.motifs[m]?.cells[ligne % LIGNES_PAR_MOTIF][voie];
    if (c && !c.effect && !c.param) this.put(ligne, voie, null, 0, effet, param);
  }

  /** Les commandes de chaque motif, sur la voie de la basse : le tempo, le filtre (allumé, éteint dans le ciel), la fin du motif à 48 lignes. */
  commandes(): void {
    for (let m = 0; m < MOTIFS; m++) {
      const l = m * LIGNES_PAR_MOTIF;
      this.put(l, BASSE, null, 0, 0xf, TEMPO);
      this.put(l + 1, BASSE, null, 0, 0xe, m < SECTIONS.ciel.debut ? 0x00 : 0x01);
      this.put(l + LIGNES_PAR_MOTIF - 1, BASSE, null, 0, 0xd, 0x00);
    }
  }
}

/** Volumes de chaque son (0 à 64) ; les nuances se donnent note par note (effet C). */
const VOLUMES = {
  galop: 34,
  profonde: 40,
  grosseCaisse: 50,
  caisse: 44,
  charleston: 30,
  cymbale: 36,
  tom: 50,
  timbale: 56,
  taiko: 52,
  cuivres: 56,
  guitare: 52,
  choeur: 48,
  coups: 50,
  quintes: 40,
  boite: 46,
  flute: 44,
};

/**
 * Le même son, adouci : un filtre passe-bas du second ordre, coupé à `coupure` Hz quand le son est joué sur C-2.
 * Joué plus haut, la coupure monte avec la note. Sur la boucle, le filtre repart de ce qu'il était à la fin de la boucle :
 * pas de clic au raccord.
 */
export function adouci(inst: Instrument, nom: string, volume: number, coupure: number): Instrument {
  const { data, loopStart, loopLength } = inst;
  const a = 1 - Math.exp((-2 * Math.PI * coupure) / 8287);
  const y = new Float32Array(data.length);
  let y1 = 0;
  let y2 = 0;
  const pas = (i: number) => {
    y1 += a * (data[i] - y1);
    y2 += a * (y1 - y2);
    return y2;
  };
  for (let i = 0; i < data.length; i++) y[i] = pas(i);
  if (loopLength > 2) for (let i = loopStart; i < loopStart + loopLength; i++) y[i] = pas(i);
  let pic = 1e-9;
  for (const v of y) pic = Math.max(pic, Math.abs(v));
  const sortie = Int8Array.from(y, (v) => Math.round((v / pic) * 124));
  return { ...inst, name: nom, volume, data: sortie };
}

/** Les sons du morceau. */
function instruments(s: SongBuilder) {
  return {
    galop: s.add({ ...basseGalop(), volume: VOLUMES.galop }),
    profonde: s.add(sotb('basse-profonde', VOLUMES.profonde)),
    grosseCaisse: s.add(disquette('mes-sons/RoomKick', VOLUMES.grosseCaisse)),
    caisse: s.add(disquette('st-02/Snare7', VOLUMES.caisse)),
    charleston: s.add(raccourci(disquette('mes-sons/ClosedHiHat', VOLUMES.charleston), 2400)),
    ouvert: s.add(raccourci(disquette('mes-sons/OpenHiHat', VOLUMES.charleston), 6000)),
    cymbale: s.add(disquette('st-02/Cymbal1', VOLUMES.cymbale)),
    tom: s.add(disquette('st-01/ElecTom', VOLUMES.tom)),
    timbale: s.add(disquette('st-02/Perc-Timpani', VOLUMES.timbale)),
    taiko: s.add(disquette('st-02/Perc-Taiko', VOLUMES.taiko)),
    // Les cuivres, adoucis au-dessus de 1 200 Hz sur C-2 (4 kHz sur la 5) : l'air chante haut, ses harmoniques piquaient.
    cuivres: s.add(adouci(disquette('st-01/HallBrass', 64, { boucle: true }), 'HallBrass adouci', VOLUMES.cuivres, 1200)),
    guitare: s.add(accordDePuissance(disquette('st-02/ElecGuitar', 64, { boucle: true }), 'accord ElecGuitar', VOLUMES.guitare)),
    choeur: s.add(echantillon('choeur', VOLUMES.choeur)),
    coupMajeur: s.add(accordEchantillonne(disquette('st-01/HallBrass', 64, { boucle: true }), 'coup majeur', VOLUMES.coups, [0, 4, 7], false, 0.45)),
    coupMineur: s.add(accordEchantillonne(disquette('st-01/HallBrass', 64, { boucle: true }), 'coup mineur', VOLUMES.coups, [0, 3, 7], false, 0.45)),
    quintes: s.add(disquette('mes-sons/BeautifulFifths', VOLUMES.quintes, { boucle: true, avant: 24000 })),
    boite: s.add(disquette('st-02/Glockenspiel', VOLUMES.boite)),
    flute: s.add(disquette('st-01/PanFlute', VOLUMES.flute, { boucle: true, avant: 3900 })),
  };
}
type Sons = ReturnType<typeof instruments>;

/** La note à écrire pour entendre `note` (« A4 », ou une hauteur en demi-tons) sur un son qui sonne `surC2` sur C-2. */
function n(note: string | number, surC2: number): string {
  return ecriteSur(typeof note === 'number' ? note : hauteur(note), surC2);
}

/* ------------------------------------------------------------------ */
/* La batterie                                                         */
/* ------------------------------------------------------------------ */

type Frappe = { inst: number; note: string; volume: number };

function kit(ins: Sons): Record<string, Frappe> {
  return {
    K: { inst: ins.grosseCaisse, note: 'C#3', volume: 0x40 },
    k: { inst: ins.grosseCaisse, note: 'C#3', volume: 0x2c },
    S: { inst: ins.caisse, note: 'C-3', volume: 0x3c },
    s: { inst: ins.caisse, note: 'C-3', volume: 0x1c },
    h: { inst: ins.charleston, note: 'C-3', volume: 0x22 },
    H: { inst: ins.ouvert, note: 'C-3', volume: 0x1e },
    c: { inst: ins.cymbale, note: 'C#3', volume: 0x3c },
    t: { inst: ins.tom, note: 'D-3', volume: 0x34 },
    m: { inst: ins.tom, note: 'A-2', volume: 0x38 },
    b: { inst: ins.tom, note: 'E-2', volume: 0x3c },
    // La timbale : la et mi (elle sonne do dièse 2 sur C-2).
    T: { inst: ins.timbale, note: n('A2', SUR_C2.timbale), volume: 0x38 },
    e: { inst: ins.timbale, note: n('E2', SUR_C2.timbale), volume: 0x3a },
    y: { inst: ins.taiko, note: 'F-2', volume: 0x3c },
  };
}

/** Les grilles de la batterie, une lettre par ligne (seize par mesure). */
const GRILLES = {
  // La sortie : la batterie entre à demi-vitesse, puis en entier.
  demi: 'K.h.h.h.S.h.h.h.',
  demiFin: 'K.h.h.h.S.h.m.bb',
  // La Sarre : le rock qui avance.
  sarre: 'K.h.S.h.K.KhS.hH',
  sarreFin: 'K.h.S.h.K.S.mmbb',
  // Les sapins : la grosse caisse, puis le taiko sur le troisième temps.
  foret: 'y...m...y.m.b...',
  foretFin: 'y...m...y.mmbbbb',
  sapins: 'K.h.S.h.y.h.S.hh',
  sapinsFin: 'K.h.S.h.y.m.S.bb',
  // La montée : les seize doubles croches de la caisse claire, sur deux mesures.
  triomphe: 'T.h.S.h.K.KhS.hH',
  triompheFin: 'T.h.S.h.K.S.tmbb',
} as const;

/** La batterie d'une mesure, d'après une grille d'une lettre par ligne. */
function frapper(p: Partition, mesure: number, grille: string, k: Record<string, Frappe>): void {
  [...grille].forEach((c, i) => {
    const f = k[c];
    if (f) p.put(L(mesure) + i, BATTERIE, f.note, f.inst, 0xc, f.volume);
  });
}

/** Un roulement de caisse claire de `debut` à `fin` (lignes) : noires, croches, puis doubles croches, de plus en plus fort. */
function rouler(p: Partition, debut: number, fin: number, ins: Sons, depuis = 0x14): void {
  const n0 = fin - debut;
  for (let l = debut; l < fin; l++) {
    const u = (l - debut) / n0;
    const pas = u < 0.25 ? 4 : u < 0.5 ? 2 : 1;
    if ((l - debut) % pas) continue;
    // La main droite et la main gauche : une frappe sur deux un peu plus douce.
    const v = Math.round(depuis + (0x40 - depuis) * u) - ((l - debut) % 2 ? 4 : 0);
    p.put(l, BATTERIE, 'C-3', ins.caisse, 0xc, Math.max(4, Math.min(0x40, v)));
  }
}

/* ------------------------------------------------------------------ */
/* La basse et les accords                                             */
/* ------------------------------------------------------------------ */

/** La basse du galop : de la 1 à sol dièse 2 (plus bas, elle mangeait tout le grave). */
const BAS_DE_LA_BASSE = hauteur('A1');

function noteDeBasse(accord: string, octave = 0): string {
  return n(dansLeRegistre(ACCORD[accord].fondamentale, BAS_DE_LA_BASSE) + 12 * octave, SUR_C2.galop);
}

/** La basse profonde, tenue : de mi 1 à ré dièse 2 (elle sonne la 0 sur C-2). */
function noteProfonde(accord: string): string {
  return n(dansLeRegistre(ACCORD[accord].fondamentale, hauteur('E1')), SUR_C2.profonde);
}

/** Le galop : une croche, deux doubles croches, à chaque temps ; la deuxième double à l'octave. */
function galop(p: Partition, mesure: number, accord: string, ins: Sons): void {
  for (let t = 0; t < 4; t++) for (const k of [0, 2, 3]) p.note(L(mesure) + 4 * t + k, BASSE, noteDeBasse(accord, k === 3 ? 1 : 0), ins.galop);
}

/** La basse en croches, la fondamentale, et l'octave sur la dernière croche de chaque temps. */
function croches(p: Partition, mesure: number, accord: string, ins: Sons): void {
  for (let k = 0; k < 8; k++) p.note(L(mesure, k), BASSE, noteDeBasse(accord, k % 2), ins.galop);
}

/** La basse en doubles croches, toujours la fondamentale : ça pousse. */
function doubles(p: Partition, mesure: number, accord: string, ins: Sons): void {
  for (let k = 0; k < 16; k++) p.note(L(mesure) + k, BASSE, noteDeBasse(accord, k % 8 === 6 ? 1 : 0), ins.galop);
}

/** La guitare : l'accord de puissance de do 2 à si 3 ; de la 2 à sol dièse 3. */
function noteDeGuitare(accord: string): string {
  return n(dansLeRegistre(ACCORD[accord].fondamentale, hauteur('A2')), SUR_C2.guitare);
}

/** La guitare en « trois, trois, deux » : sur la première, la quatrième et la septième croche ; coupée juste avant le coup suivant. */
function guitareTroisTroisDeux(p: Partition, mesure: number, accord: string, ins: Sons, volume = 0x40): void {
  const note = noteDeGuitare(accord);
  for (const [k, fin] of [[0, 5], [6, 11], [12, 15]] as const) {
    p.put(L(mesure) + k, ACCORDS, note, ins.guitare, 0xc, k === 0 ? volume : volume - 6);
    p.put(L(mesure) + fin, ACCORDS, null, 0, 0xc, 0);
  }
}

/** La guitare en croches étouffées : le premier coup de chaque demi-mesure sonne, les autres sont coupés après une ligne. */
function guitareEtouffee(p: Partition, mesure: number, accord: string, ins: Sons): void {
  const note = noteDeGuitare(accord);
  for (let k = 0; k < 16; k += 2) {
    const sonne = k % 8 === 0;
    p.put(L(mesure) + k, ACCORDS, note, ins.guitare, 0xc, sonne ? 0x40 : 0x34);
    if (!sonne) p.put(L(mesure) + k + 1, ACCORDS, null, 0, 0xc, 0);
  }
}

/** Un accord de guitare tenu toute la mesure (ou plus), qui s'éteint doucement. */
function guitareTenue(p: Partition, ligne: number, accord: string, ins: Sons, volume = 0x38): void {
  p.put(ligne, ACCORDS, noteDeGuitare(accord), ins.guitare, 0xc, volume);
}

/** Les coups de cuivres (un accord en un seul son) : la fondamentale de fa 3 à mi 4. */
function coup(p: Partition, ligne: number, voie: number, accord: string, ins: Sons, volume: number): void {
  const a = ACCORD[accord];
  p.put(ligne, voie, n(dansLeRegistre(a.fondamentale, hauteur('F3')), SUR_C2.cuivres), a.tierce === 3 ? ins.coupMineur : ins.coupMajeur, 0xc, volume);
}

/** Le chœur : une note tenue par mesure, qui enfle doucement puis respire avant la suivante. */
function choeur(p: Partition, mesure: number, note: string, ins: Sons, depart = 0x1c, enfle = 4): void {
  p.put(L(mesure), ACCORDS, n(note, SUR_C2.choeur), ins.choeur, 0xc, depart);
  for (let k = 2; k <= 2 * enfle; k += 2) p.put(L(mesure) + k, ACCORDS, null, 0, 0xa, 0x10);
  p.put(L(mesure) + 15, ACCORDS, null, 0, 0xa, 0x02);
}

/** La voix du chœur sur chaque accord : des notes proches les unes des autres, entre mi 3 et si 3. */
const VOIX_DU_CHOEUR: Record<string, string> = { A: 'A3', Am: 'A3', F: 'A3', C: 'G3', G: 'B3', E: 'G#3', Em: 'G3' };

/* ------------------------------------------------------------------ */
/* Le chant                                                            */
/* ------------------------------------------------------------------ */

interface Voix {
  voie: number;
  inst: number;
  surC2: number;
  /** Le volume de chaque note, ou une fonction de la note. */
  volume: number | ((note: string) => number);
  /** Le vibrato des notes longues (0 : aucun) : il arrive à la quatrième ligne, puis la note retombe doucement. */
  vibrato: number;
  /** Décalage, en lignes (l'écho). */
  decalage?: number;
  /** Une octave plus haut (la boîte à musique). */
  octave?: number;
  /** Ne rien écrire à partir de cette ligne (l'écho s'arrête avant la section suivante). */
  jusqua?: number;
}

/**
 * Chante un air écrit en croches (« A4 » : la 4 ; « . » tient ; « - » coupe), à partir de la mesure `mesure`.
 * Huit croches par mesure, comme l'air de la route.
 */
function chanter(p: Partition, v: Voix, air: readonly string[], mesure: number): void {
  const jetons = air.flatMap((m) => m.trim().split(/\s+/));
  const debut = L(mesure) + (v.decalage ?? 0);
  jetons.forEach((j, k) => {
    if (j === '.') return;
    const l = debut + 2 * k;
    if (v.jusqua !== undefined && l >= v.jusqua) return;
    if (j === '-') {
      p.put(l, v.voie, null, 0, 0xc, 0);
      return;
    }
    const h = hauteur(j) + 12 * (v.octave ?? 0);
    const volume = typeof v.volume === 'number' ? v.volume : v.volume(j);
    p.put(l, v.voie, n(h, v.surC2), v.inst, 0xc, volume);
    let duree = 2;
    while (jetons[k + duree / 2] === '.') duree += 2;
    if (v.vibrato && duree >= 6)
      for (let d = 3; d < duree; d++) {
        if (v.jusqua !== undefined && l + d >= v.jusqua) break;
        p.put(l + d, v.voie, null, 0, d === 3 ? 0x4 : 0x6, d === 3 ? v.vibrato : d % 3 === 0 ? 0x01 : 0);
      }
  });
}

/* ------------------------------------------------------------------ */
/* Les parties                                                         */
/* ------------------------------------------------------------------ */

/** La sortie : les barreaux sautent, on sort par la fenêtre, au-dessus de la cascade, puis le pont (0 à 30 s). */
function sortie(p: Partition, ins: Sons, k: Record<string, Frappe>): void {
  const m0 = SORTIE;
  // Un roulement de timbales, et les barreaux sautent sur le coup de cymbale (ligne 4 : 0,42 s ; les barreaux, 0,5 s).
  [0x18, 0x22, 0x2c, 0x36].forEach((v, i) => p.put(L(m0) + i, BATTERIE, i % 2 ? k.e.note : k.T.note, ins.timbale, 0xc, v));
  p.put(L(m0) + 4, BATTERIE, k.c.note, ins.cymbale, 0xc, 0x40);
  p.put(L(m0) + 4, BASSE, noteProfonde('A'), ins.profonde);
  guitareTenue(p, L(m0) + 4, 'A', ins, 0x3c);
  // L'envol : de grands coups de timbales, la basse profonde et la guitare tenues, les cuivres appellent le début de l'air.
  for (let i = 1; i < 8; i++) {
    const m = m0 + i;
    const accord = PLAN[m];
    if (i < 4) frapper(p, m, i === 3 ? 'T.......e...m.b.' : 'T.......e.......', k);
    else frapper(p, m, i === 7 ? GRILLES.demiFin : i === 4 ? 'c' + GRILLES.demi.slice(1) : GRILLES.demi, k);
    if (i < 4) {
      if (PLAN[m] !== PLAN[m - 1]) {
        p.put(L(m), BASSE, noteProfonde(accord), ins.profonde);
        guitareTenue(p, L(m), accord, ins, 0x36);
      }
    } else {
      croches(p, m, accord, ins);
      guitareTroisTroisDeux(p, m, accord, ins, 0x3a);
    }
  }
  const cuivres: Voix = { voie: CHANT, inst: ins.cuivres, surC2: SUR_C2.cuivres, volume: 0x30, vibrato: 0x34 };
  chanter(p, { ...cuivres, octave: -1, volume: 0x30 }, ['. . . . A4 . C#5 E5', 'A5 . . . . . G5 E5', 'F5 . . . . . E5 C5', 'D5 . . . . . . .'], m0);
  chanter(p, cuivres, ['A4 . C#5 E5 A5 . B5 .', 'A5 . . . E5 . . .', 'A5 . G5 F5 E5 . C5 .', 'D5 . E5 F5 G5 . F5 D5'], m0 + 4);
  // La cascade : la batterie en entier, le galop, la guitare ; les cuivres en coups, sur les deuxième et quatrième temps.
  p.put(L(m0 + 8), CHANT, null, 0, 0xc, 0);
  for (let i = 8; i < 12; i++) {
    const m = m0 + i;
    const accord = PLAN[m];
    frapper(p, m, i === 11 ? GRILLES.sarreFin : i === 8 ? 'c' + GRILLES.sarre.slice(1) : GRILLES.sarre, k);
    galop(p, m, accord, ins);
    guitareTroisTroisDeux(p, m, accord, ins);
    coup(p, L(m, 2), CHANT, accord, ins, 0x2c);
    coup(p, L(m, 6), CHANT, accord, ins, 0x2c);
  }
  // Le pont : les accords montent (fa, sol, mi, mi), les cuivres aussi ; le chœur tient.
  chanter(p, cuivres, ['C5 . . . . . A4 C5', 'D5 . . . . . B4 D5', 'E5 . . . . . . .', 'G#5 . . . . . B5 .', 'B5 . . . . . . .', '. . . . . . - .'], m0 + 12);
  for (let i = 12; i < 16; i++) {
    const m = m0 + i;
    const accord = PLAN[m];
    frapper(p, m, ['K.h.S.h.K.h.S.h.', 'K.h.S.h.K.h.S.hh', 'K.m.S.m.K.b.S.b.', 'K.mmS.mmK.bbS.bb'][i - 12], k);
    galop(p, m, accord, ins);
    choeur(p, m, VOIX_DU_CHOEUR[accord], ins, 0x20);
  }
  // La montée : la timbale sur mi, la caisse claire roule, la guitare tient ; un silence franc, et la Sarre.
  const m16 = m0 + 16;
  p.put(L(m16), BATTERIE, k.e.note, ins.timbale, 0xc, 0x40);
  rouler(p, L(m16) + 4, L(m16 + 1) + 12, ins);
  p.put(L(m16), BASSE, noteProfonde('E'), ins.profonde);
  p.put(L(m16 + 1) + 12, BASSE, null, 0, 0xc, 0);
  guitareTenue(p, L(m16), 'E', ins, 0x34);
  for (let d = 2; d <= 12; d += 2) p.put(L(m16 + 1) + d - 2, ACCORDS, null, 0, 0xa, 0x20);
  p.put(L(m16 + 1) + 12, ACCORDS, null, 0, 0xc, 0);
}

/** Une partie chantée : la batterie, la basse et les accords sous l'air, mesure par mesure. */
function accompagner(
  p: Partition,
  ins: Sons,
  k: Record<string, Frappe>,
  debut: number,
  mesures: number,
  options: {
    grille: string;
    fin: string;
    basse: (p: Partition, m: number, accord: string, ins: Sons) => void;
    accords: (m: number, accord: string) => void;
    cymbale?: boolean;
  },
): void {
  for (let i = 0; i < mesures; i++) {
    const m = debut + i;
    const accord = PLAN[m];
    const grille = i % 4 === 3 ? options.fin : options.grille;
    // Le coup de cymbale du début, à la place de la première frappe.
    frapper(p, m, i === 0 && options.cymbale !== false ? 'c' + grille.slice(1) : grille, k);
    options.basse(p, m, accord, ins);
    options.accords(m, accord);
  }
}

/** La Sarre : la rivière, les toits sous la neige, le sapin suspendu ; l'air en entier, en majeur (30 à 110 s). */
function sarre(p: Partition, ins: Sons, k: Record<string, Frappe>): void {
  const a = AIRS.sarre;
  const cuivres: Voix = { voie: CHANT, inst: ins.cuivres, surC2: SUR_C2.cuivres, volume: (j) => (hauteur(j) >= hauteur('A5') ? 0x30 : 0x34), vibrato: 0x34 };
  // La première fois, l'air chante une octave plus bas, comme un cor : chaud ; la deuxième fois, en haut, il brille.
  const bas: Voix = { ...cuivres, octave: -1, volume: 0x38 };
  const guitare = (m: number, accord: string) => guitareTroisTroisDeux(p, m, accord, ins);
  const sarreRock = { grille: GRILLES.sarre, fin: GRILLES.sarreFin, basse: galop, accords: guitare };
  // L'entrée : la guitare et les coups de cuivres ensemble, en « trois, trois, deux ».
  accompagner(p, ins, k, SARRE, 4, sarreRock);
  for (let i = 0; i < 4; i++) {
    const m = SARRE + i;
    for (const c of i === 3 ? [0, 6] : [0, 3, 6]) coup(p, L(m, c), CHANT, PLAN[m], ins, c === 0 ? 0x36 : 0x2e);
  }
  // L'air A, puis B : les cuivres chantent, la guitare et le galop poussent.
  accompagner(p, ins, k, a.a, 8, sarreRock);
  chanter(p, bas, AIR_A_MAJEUR, a.a);
  accompagner(p, ins, k, a.b, 8, sarreRock);
  chanter(p, bas, AIR_B_MAJEUR, a.b);
  // L'air A encore, et le chœur sous lui, à la place de la guitare.
  accompagner(p, ins, k, a.a2, 8, { ...sarreRock, grille: 'K.h.S.h.K.KhS.hH', accords: (m, accord) => choeur(p, m, VOIX_DU_CHOEUR[accord], ins) });
  chanter(p, cuivres, AIR_A_MAJEUR, a.a2);
  // Le pont : la boîte à musique égrène les accords, comme les guirlandes du sapin suspendu ; la batterie se fait légère, puis roule.
  for (let i = 0; i < 4; i++) {
    const m = a.pont + i;
    const accord = PLAN[m];
    const f = dansLeRegistre(ACCORD[accord].fondamentale, hauteur('E5'));
    const notes = [f, f + ACCORD[accord].tierce, f + 7, f + 12];
    for (let c = 0; c < 8; c++) p.put(L(m, c), CHANT, n(notes[[0, 1, 2, 3, 2, 1, 2, 3][c]], SUR_C2.boite), ins.boite, 0xc, c % 4 === 0 ? 0x2c : 0x22);
    p.put(L(m), BASSE, noteProfonde(accord), ins.profonde);
    choeur(p, m, VOIX_DU_CHOEUR[accord], ins, 0x18, 3);
    if (i < 3) frapper(p, m, i === 2 ? 'K.h.K.h.K.h.K.h.' : 'K...h...K...h...', k);
  }
  rouler(p, L(a.pont + 3), L(a.pont + 3) + 14, ins, 0x10);
  p.put(L(a.pont + 3) + 14, BASSE, null, 0, 0xc, 0);
  p.put(L(a.pont + 3) + 14, ACCORDS, null, 0, 0xc, 0);
  // L'air B, encore.
  accompagner(p, ins, k, a.b2, 8, sarreRock);
  chanter(p, cuivres, AIR_B_MAJEUR, a.b2);
  // La fanfare : le début de l'air, puis il monte, et redescend sur mi ; le chœur sous les deux dernières mesures.
  accompagner(p, ins, k, a.fanfare, 6, sarreRock);
  chanter(p, cuivres, ['A4 . C#5 E5 A5 . . .', 'A5 . G5 F5 C5 . . .', 'B4 . D5 G5 B5 . . .', 'B5 . A5 G#5 E5 . . .', 'F5 . . . A5 . . .', 'G5 . . . B5 . . .', 'G#5 . . . . . . .', '. . . . . . - .'], a.fanfare);
  // Les deux mesures de mi : les toms et la timbale, puis un silence franc avant la forêt.
  const m = a.fanfare + 6;
  frapper(p, m, 'e...b...e...b.b.', k);
  frapper(p, m + 1, 'e.b.e.b.bbbb....', k);
  p.put(L(m), BASSE, noteProfonde('E'), ins.profonde);
  p.put(L(m + 1) + 12, BASSE, null, 0, 0xc, 0);
  choeur(p, m, 'G#3', ins, 0x20);
  choeur(p, m + 1, 'B3', ins, 0x24);
  p.put(L(m + 1) + 12, ACCORDS, null, 0, 0xc, 0);
}

/** Les sapins : la forêt, les ombres qui tentent d'attraper ; l'air tel qu'il était, puis en majeur, en entier (110 à 190 s). */
function sapins(p: Partition, ins: Sons, k: Record<string, Frappe>): void {
  const a = AIRS.sapins;
  const cuivres: Voix = { voie: CHANT, inst: ins.cuivres, surC2: SUR_C2.cuivres, volume: (j) => (hauteur(j) >= hauteur('A5') ? 0x30 : 0x34), vibrato: 0x34 };
  // La première fois, l'air chante une octave plus bas, comme un cor : chaud ; la deuxième fois, en haut, il brille.
  const bas: Voix = { ...cuivres, octave: -1, volume: 0x38 };
  // La forêt : les taikos et les toms, la basse en doubles croches, la guitare étouffée.
  for (let i = 0; i < 4; i++) {
    const m = SAPINS + i;
    frapper(p, m, i === 3 ? GRILLES.foretFin : GRILLES.foret, k);
    doubles(p, m, PLAN[m], ins);
    guitareEtouffee(p, m, PLAN[m], ins);
  }
  const foret = { grille: GRILLES.sapins, fin: GRILLES.sapinsFin, basse: galop, accords: (m: number, accord: string) => guitareEtouffee(p, m, accord, ins) };
  // L'air de la route tel qu'il était, en la mineur : courageux.
  accompagner(p, ins, k, a.a, 8, foret);
  chanter(p, bas, AIR_A, a.a);
  accompagner(p, ins, k, a.b, 8, foret);
  chanter(p, bas, AIR_B, a.b);
  // La montée : le début de l'air, en marches, de plus en plus haut ; la basse en doubles croches ; le chœur.
  accompagner(p, ins, k, a.montee, 6, { ...foret, basse: doubles, accords: (m, accord) => choeur(p, m, VOIX_DU_CHOEUR[accord], ins, 0x20) });
  chanter(p, cuivres, ['A4 . C5 F5 A5 . . .', 'B4 . D5 G5 B5 . . .', 'C5 . E5 A5 . . . .', '. . . . E5 . A5 .', 'F5 . A5 . . . G5 F5', 'G5 . B5 . . . A5 G5', 'G#5 . . . B5 . . .', '. . . . . . - .'], a.montee);
  // Les deux mesures de mi : la timbale, la caisse claire qui roule, un silence ; et le majeur.
  const m = a.montee + 6;
  p.put(L(m), BATTERIE, k.e.note, ins.timbale, 0xc, 0x40);
  rouler(p, L(m) + 4, L(m + 1) + 12, ins);
  p.put(L(m), BASSE, noteProfonde('E'), ins.profonde);
  p.put(L(m + 1) + 12, BASSE, null, 0, 0xc, 0);
  choeur(p, m, 'G#3', ins, 0x24);
  choeur(p, m + 1, 'B3', ins, 0x28);
  p.put(L(m + 1) + 12, ACCORDS, null, 0, 0xc, 0);
  // L'air en majeur, en entier : la timbale sur chaque premier temps, le chœur sous les cuivres.
  const triomphe = {
    grille: GRILLES.triomphe,
    fin: GRILLES.triompheFin,
    basse: galop,
    accords: (mm: number, accord: string) => choeur(p, mm, VOIX_DU_CHOEUR[accord], ins, 0x24),
  };
  accompagner(p, ins, k, a.a2, 8, triomphe);
  chanter(p, { ...cuivres, volume: (j) => (hauteur(j) >= hauteur('A5') ? 0x34 : 0x38) }, AIR_A_MAJEUR, a.a2);
  accompagner(p, ins, k, a.b2, 8, triomphe);
  chanter(p, { ...cuivres, volume: (j) => (hauteur(j) >= hauteur('A5') ? 0x34 : 0x38) }, AIR_B_MAJEUR, a.b2);
  // La fin de l'air : fa, sol, la. L'air se pose sur la, tenu ; la cymbale ; tout s'éteint dans le ciel.
  const f = a.fin;
  accompagner(p, ins, k, f, 2, { ...triomphe, cymbale: false });
  chanter(p, { ...cuivres, volume: 0x38 }, ['C5 . F5 . A5 . . .', 'B4 . D5 . G5 . B5 .', 'A5 . . . . . . .', '. . . . . . . .'], f);
  p.put(L(f + 2), BATTERIE, k.c.note, ins.cymbale, 0xc, 0x40);
  p.put(L(f + 2) + 8, BATTERIE, k.T.note, ins.timbale, 0xc, 0x30);
  p.put(L(f + 3), BATTERIE, k.T.note, ins.timbale, 0xc, 0x20);
  p.put(L(f + 2), BASSE, noteProfonde('A'), ins.profonde);
  guitareTenue(p, L(f + 2), 'A', ins, 0x3a);
  // La note tenue s'éteint d'elle-même (le vibrato qui retombe) ; la guitare aussi, et la basse profonde dans la première mesure du ciel.
  for (let d = 0; d < 16; d += 2) p.effet(L(f + 3) + d, ACCORDS, 0xa, 0x01);
  for (let d = 2; d < 16; d += 2) p.effet(L(CIEL) + d, BASSE, 0xa, 0x01);
  p.put(L(CIEL + 1), BASSE, null, 0, 0xc, 0);
  p.put(L(CIEL), CHANT, null, 0, 0xc, 0);
}

/** Le ciel : au-dessus des nuages, le jour se lève, plus rien ; l'air seul, puis presque rien (190 à 230 s). */
function ciel(p: Partition, ins: Sons): void {
  const a = AIRS.ciel;
  // La nappe en quinte (la fondamentale et sa quinte), à droite, sur chaque accord : de la 2 à sol dièse 3.
  const nappe = (m: number, accord: string, volume: number) => {
    p.put(L(m), BATTERIE, n(dansLeRegistre(ACCORD[accord].fondamentale, hauteur('A2')), SUR_C2.quintes), ins.quintes, 0xc, volume);
    for (let d = 2; d <= 8; d += 2) p.put(L(m) + d, BATTERIE, null, 0, 0xa, 0x10);
  };
  for (let m = a.a; m < a.fin; m++) nappe(m, PLAN[m], 0x18);
  // L'air seul : la boîte à musique, une octave au-dessus de la flûte (de la 5 à si 6), à gauche.
  chanter(p, { voie: ACCORDS, inst: ins.boite, surC2: SUR_C2.boite, octave: 1, vibrato: 0, volume: (j) => (hauteur(j) >= hauteur('G5') ? 0x38 : 0x40) }, AIR_A_MAJEUR, a.a);
  // Puis la flûte de Pan, à gauche, et son écho à droite, trois lignes plus tard.
  const flute: Voix = { voie: ACCORDS, inst: ins.flute, surC2: SUR_C2.flute, volume: 0x28, vibrato: 0x23 };
  const airB = [...AIR_B_MAJEUR.slice(0, 7), 'B4 . . . G#4 . . .'];
  chanter(p, flute, airB, a.b);
  chanter(p, { ...flute, voie: CHANT, volume: 0x12, vibrato: 0, decalage: 3, jusqua: L(a.fin) + 15 }, airB, a.b);
  // La fin : l'air se pose sur la, encore.
  chanter(p, flute, ['A4 . . . . . . .', '. . . . . . . -'], a.fin);
  nappe(a.fin, 'A', 0x16);
  p.put(L(a.fin + 1), BATTERIE, null, 0, 0xa, 0x01);
  // Presque rien : la nappe, et quelques notes de boîte à musique, et leur écho. Le morceau tourne ici.
  for (const m of [a.presqueRien, a.presqueRien + 3]) nappe(m, 'A', 0x16);
  const notes: readonly (readonly [number, number, string])[] = [
    [a.presqueRien, 0, 'A5'],
    [a.presqueRien + 1, 4, 'E6'],
    [a.presqueRien + 2, 2, 'B5'],
    [a.presqueRien + 3, 0, 'C#6'],
    [a.presqueRien + 4, 4, 'A5'],
    [a.presqueRien + 5, 2, 'E5'],
  ];
  for (const [m, c, note] of notes) {
    p.put(L(m, c), ACCORDS, n(note, SUR_C2.boite), ins.boite, 0xc, 0x26);
    p.put(L(m, c) + 3, CHANT, n(note, SUR_C2.boite), ins.boite, 0xc, 0x10);
  }
}

/** « Le vol ». */
export function evasionVol(): ModSong {
  const s = new SongBuilder(TITRE);
  const ins = instruments(s);
  const k = kit(ins);
  const p = new Partition();
  p.commandes();
  sortie(p, ins, k);
  sarre(p, ins, k);
  sapins(p, ins, k);
  ciel(p, ins);
  s.patterns.push(...p.motifs.map((m) => m.cells));
  s.order = p.motifs.map((_, i) => i);
  s.restart = REPRISE;
  return s.build();
}

/**
 * Le looping : la navette fait un tour sur elle-même, deux secondes (src/evasion/vol/vol.ts). Un bruitage, rendu une fois
 * par `npm run musique` dans assets/bruitages/looping.wav : la harpe monte avec la navette, en haut le carillon,
 * puis elle redescend et se pose. Seulement la, si et mi : ces trois notes vont sur tous les accords du ciel.
 */
export const NOTES_DU_LOOPING = ['A4', 'B4', 'E5', 'A5', 'B5', 'E6', 'A6', 'E6', 'B5', 'A5', 'E5', 'B4', 'A4'] as const;
/** 144 noires par minute, vitesse 3 : une ligne dure 5/96 s ; une note toutes les trois lignes, le tour en deux secondes. */
const VITESSE_DU_LOOPING = 3;
const LIGNES_DU_LOOPING = 40;
/** La durée du bruitage, en secondes : le tour, et la dernière note qui sonne encore un peu. */
export const DUREE_DU_LOOPING = 2.6;

export function loopingDuVol(): ModSong {
  const s = new SongBuilder('le looping');
  const harpe = s.add(disquette('st-01/DigiHarp', 64));
  const carillon = s.add(disquette('st-02/Glockenspiel', 64));
  const sur = 72;
  const w = new PatternWriter();
  w.put(0, 2, null, 0, 0xf, TEMPO);
  w.put(0, 3, null, 0, 0xf, VITESSE_DU_LOOPING);
  w.put(1, 0, null, 0, 0xe, 0x01);
  // La harpe, à gauche : sept notes qui montent en une seconde, six qui redescendent ; son écho à droite, plus doux.
  NOTES_DU_LOOPING.forEach((note, i) => {
    const ligne = i * 3;
    const volume = i === 6 ? 0x40 : 0x30 + 2 * Math.min(i, 12 - i);
    w.put(ligne, 0, n(note, sur), harpe, 0xc, volume);
    if (ligne + 2 < LIGNES_DU_LOOPING) w.put(ligne + 2, 2, n(note, sur), harpe, 0xc, Math.round(volume * 0.4));
  });
  // Le carillon, à droite : en bas, en haut, et quand la navette se pose ; son écho à gauche.
  for (const [ligne, note, volume] of [[0, 'A5', 0x28], [18, 'E6', 0x34], [36, 'A5', 0x2c]] as const) {
    w.put(ligne, 1, n(note, sur), carillon, 0xc, volume);
    if (ligne + 3 < LIGNES_DU_LOOPING) w.put(ligne + 3, 3, n(note, sur), carillon, 0xc, Math.round(volume * 0.35));
  }
  s.patterns.push(w.cells);
  s.order = [0];
  return s.build();
}

/** Contrôle : les sections du morceau tombent sur des motifs entiers. */
if (PLAN.length !== MOTIFS * MESURES_PAR_MOTIF || SECTIONS.ciel.debut + SECTIONS.ciel.motifs !== MOTIFS) throw new Error('Le plan du vol ne tombe pas juste');
