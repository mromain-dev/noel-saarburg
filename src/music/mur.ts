import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { sotb } from '../audio/mod/sotb.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import { basseGalop } from '../audio/mod/instruments.ts';
import { LIGNES_PAR_MESURE, LIGNES_PAR_MOTIF, MOTIFS, MOTIFS_DE_L_ENTREE, REPRISE, TEMPO } from '../generique/musique.ts';
import { AIR_A_MAJEUR, adouci } from './evasion.ts';
import { ecriteSur } from './plaine.ts';
import { AIR_A, AIR_B, PLAN as PLAN_DE_LA_ROUTE, SECTIONS as SECTIONS_DE_LA_ROUTE, accordEchantillonne, hauteur, raccourci } from './route.ts';
import { accordDePuissance } from './studio.ts';

/**
 * « Le mur » : la musique de la fin du générique, sous le mur des jeux et le défilé (assets/generique/README.md).
 * Composition originale. Elle reprend l'air du jeu (AIR_A et AIR_B, src/music/route.ts), en la mineur, en grand :
 * épique et puissante, avec une pointe de mélancolie douce. Elle tourne sans fin : le joueur peut la laisser jouer.
 *
 * À 4/4, 120 noires par minute (vitesse 6) : une ligne dure 1/8 s, une mesure 16 lignes (2 s), un motif quatre mesures (8 s).
 * Le minutage commun avec l'écran : src/generique/musique.ts.
 *
 *   L'entrée (mesures 1 à 4, une seule fois) : elle prend le sol où se pose la bande du générique (src/music/generique.ts,
 *     qui joue ce morceau à sa suite, dans le même module) ; les timbales et le chœur montent, sol, sol, fa, mi ;
 *     les cuivres appellent, comme un cor ; la caisse claire roule ; un silence.
 *   La boucle (mesures 5 à 52, 96 s) :
 *     l'appel : l'air éclate en la mineur, au ralenti, sur un coup de cymbale (le défilé commence) ;
 *     l'air A puis l'air B, une octave plus bas, comme un cor ; la guitare, puis le chœur ;
 *     le souvenir : la boîte à musique chante l'air en majeur, doucement, sur la harpe et une nappe en quinte ;
 *       c'est la pointe de mélancolie : la musique de l'enfance, entendue de loin ;
 *     l'air A en haut, avec le chœur et les timbales ; l'air B en bas ; fa, sol, mi : la fin qui suspend, et l'appel revient.
 *
 * Les quatre voies (docs/composer.md : deux à gauche, deux à droite) :
 *   1. (gauche) la basse, au galop ou profonde ; elle porte les commandes de chaque motif (tempo, filtre) ;
 *   2. (droite) la batterie, les timbales et les taikos ; dans le souvenir, la harpe ;
 *   3. (droite) le chant, aux cuivres (HallBrass de ST-01, adouci) ; dans le souvenir, la boîte à musique ;
 *   4. (gauche) les accords : la guitare en accords de puissance, ou le chœur ; dans le souvenir, la nappe.
 * Les sons de Shadow of the Beast sont utilisés seuls (avec autorisation), jamais leurs mélodies.
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE = 'le mur';

/** Les voies. */
const BASSE = 0;
const BATTERIE = 1;
const CHANT = 2;
const ACCORDS = 3;

/** La hauteur de chaque son sur C-2, en demi-tons (comme dans src/music/evasion.ts, mesurée). */
const SUR_C2 = { galop: 36, profonde: 21, guitare: 36, choeur: 48, quintes: 48, cuivres: 60, boite: 72, harpe: 72, timbale: 37 } as const;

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

/** Les accords de l'air de la route, mesure par mesure. */
const ACCORDS_A_MINEUR = PLAN_DE_LA_ROUTE.slice(SECTIONS_DE_LA_ROUTE.a, SECTIONS_DE_LA_ROUTE.a + 8);
const ACCORDS_B_MINEUR = PLAN_DE_LA_ROUTE.slice(SECTIONS_DE_LA_ROUTE.b, SECTIONS_DE_LA_ROUTE.b + 8);
const ACCORDS_A_MAJEUR = ACCORDS_A_MINEUR.map((a) => (a === 'Am' ? 'A' : a));

/** Les premières mesures de chaque partie. */
export const PARTIES = { entree: 0, appel: 4, a: 8, b: 16, souvenir: 24, a2: 32, b2: 40, fin: 48 } as const;

/** Les accords du morceau, mesure par mesure (52 mesures). */
export const PLAN: readonly string[] = [
  ...['G', 'G', 'F', 'E'],
  ...['Am', 'Am', 'F', 'G'],
  ...ACCORDS_A_MINEUR,
  ...ACCORDS_B_MINEUR,
  ...ACCORDS_A_MAJEUR,
  ...ACCORDS_A_MINEUR,
  ...ACCORDS_B_MINEUR,
  ...['F', 'G', 'E', 'E'],
];

/** La première ligne de la mesure `mesure`, plus `croches` et `doubles`. */
function L(mesure: number, croches = 0, doubles = 0): number {
  return mesure * LIGNES_PAR_MESURE + croches * 2 + doubles;
}

/** Une partition de motifs de 64 lignes, écrite sur une seule ligne de temps. */
class Partition {
  readonly motifs = Array.from({ length: MOTIFS }, () => new PatternWriter());

  put(ligne: number, voie: number, note: string | null, inst: number, effet = 0, param = 0): void {
    const m = Math.floor(ligne / LIGNES_PAR_MOTIF);
    if (m < 0 || m >= MOTIFS) throw new Error(`Ligne hors du morceau : ${ligne}`);
    const c = this.motifs[m].cells[ligne % LIGNES_PAR_MOTIF][voie];
    const ou = `ligne ${ligne} (mesure ${Math.floor(ligne / LIGNES_PAR_MESURE) + 1}), voie ${voie + 1}`;
    if (note && c.period) throw new Error(`Deux notes à la ${ou}`);
    if ((effet || param) && (c.effect || c.param)) throw new Error(`Deux effets à la ${ou}`);
    this.motifs[m].put(ligne % LIGNES_PAR_MOTIF, voie, note, inst, effet, param);
  }

  /** Une note, avec son volume si la case n'a pas déjà un effet (les commandes, sur la voie de la basse). */
  note(ligne: number, voie: number, note: string, inst: number, volume?: number): void {
    const c = this.motifs[Math.floor(ligne / LIGNES_PAR_MOTIF)]?.cells[ligne % LIGNES_PAR_MOTIF][voie];
    if (volume === undefined || !c || c.effect || c.param) this.put(ligne, voie, note, inst);
    else this.put(ligne, voie, note, inst, 0xc, volume);
  }

  /** Un effet, s'il y a la place (les commandes passent avant). */
  effet(ligne: number, voie: number, effet: number, param: number): void {
    const c = this.motifs[Math.floor(ligne / LIGNES_PAR_MOTIF)]?.cells[ligne % LIGNES_PAR_MOTIF][voie];
    if (c && !c.effect && !c.param) this.put(ligne, voie, null, 0, effet, param);
  }

  /**
   * Les commandes de chaque motif, sur la voie de la basse : le tempo, et le filtre « LED » de l'Amiga,
   * allumé (le son rond, un peu feutré), éteint dans le souvenir (la boîte à musique sonne clair).
   */
  commandes(): void {
    const souvenir = [PARTIES.souvenir / 4, PARTIES.souvenir / 4 + 1];
    for (let m = 0; m < MOTIFS; m++) {
      const l = m * LIGNES_PAR_MOTIF;
      this.put(l, BASSE, null, 0, 0xf, TEMPO);
      this.put(l + 1, BASSE, null, 0, 0xe, souvenir.includes(m) ? 0x01 : 0x00);
    }
  }
}

/** Volumes de chaque son (0 à 64), ceux du vol (src/music/evasion.ts), qui sonnaient juste ; les nuances se donnent note par note. */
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
  quintes: 40,
  boite: 46,
  harpe: 44,
};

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
    cuivres: s.add(adouci(disquette('st-01/HallBrass', 64, { boucle: true }), 'HallBrass adouci', VOLUMES.cuivres, 1200)),
    guitare: s.add(accordDePuissance(disquette('st-02/ElecGuitar', 64, { boucle: true }), 'accord ElecGuitar', VOLUMES.guitare)),
    choeur: s.add(echantillon('choeur', VOLUMES.choeur)),
    coupMineur: s.add(accordEchantillonne(disquette('st-01/HallBrass', 64, { boucle: true }), 'coup mineur', 50, [0, 3, 7], false, 0.45)),
    quintes: s.add(disquette('mes-sons/BeautifulFifths', VOLUMES.quintes, { boucle: true, avant: 24000 })),
    boite: s.add(disquette('st-02/Glockenspiel', VOLUMES.boite)),
    harpe: s.add(disquette('st-01/DigiHarp', VOLUMES.harpe)),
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
    c: { inst: ins.cymbale, note: 'C#3', volume: 0x40 },
    t: { inst: ins.tom, note: 'D-3', volume: 0x34 },
    m: { inst: ins.tom, note: 'A-2', volume: 0x38 },
    b: { inst: ins.tom, note: 'E-2', volume: 0x3c },
    // La timbale : la et mi (elle sonne do dièse 2 sur C-2).
    T: { inst: ins.timbale, note: n('A2', SUR_C2.timbale), volume: 0x3a },
    e: { inst: ins.timbale, note: n('E2', SUR_C2.timbale), volume: 0x3c },
    y: { inst: ins.taiko, note: 'F-2', volume: 0x3c },
  };
}

/** Les grilles de la batterie, une lettre par ligne (seize par mesure). */
const GRILLES = {
  // L'appel : au ralenti, les taikos et la timbale.
  appel: 'K...y...T...y...',
  appelFin: 'K...y...S.m.b.bb',
  // L'air A : à demi-vitesse, lourd ; la caisse claire sur le troisième temps.
  lourd: 'K.h.h.hkS.h.h.y.',
  lourdFin: 'K.h.h.hkS.h.mmbb',
  // L'air B : ça avance.
  avance: 'K.h.S.h.K.KhS.hH',
  avanceFin: 'K.h.S.h.K.S.mmbb',
  // L'air A en haut, et B : la timbale sur chaque premier temps.
  triomphe: 'T.h.S.h.K.KhS.h.',
  triompheFin: 'T.h.S.h.K.S.tmbb',
} as const;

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
    const v = Math.round(depuis + (0x40 - depuis) * u) - ((l - debut) % 2 ? 4 : 0);
    p.put(l, BATTERIE, 'C-3', ins.caisse, 0xc, Math.max(4, Math.min(0x40, v)));
  }
}

/* ------------------------------------------------------------------ */
/* La basse et les accords                                             */
/* ------------------------------------------------------------------ */

const BAS_DE_LA_BASSE = hauteur('A1');

function noteDeBasse(accord: string, octave = 0): string {
  return n(dansLeRegistre(ACCORD[accord].fondamentale, BAS_DE_LA_BASSE) + 12 * octave, SUR_C2.galop);
}

/** La basse profonde, tenue : de mi 1 à ré dièse 2. */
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

function noteDeGuitare(accord: string): string {
  return n(dansLeRegistre(ACCORD[accord].fondamentale, hauteur('A2')), SUR_C2.guitare);
}

/** La guitare en « trois, trois, deux », coupée juste avant le coup suivant. */
function guitareTroisTroisDeux(p: Partition, mesure: number, accord: string, ins: Sons, volume = 0x40): void {
  const note = noteDeGuitare(accord);
  for (const [k, fin] of [[0, 5], [6, 11], [12, 15]] as const) {
    p.put(L(mesure) + k, ACCORDS, note, ins.guitare, 0xc, k === 0 ? volume : volume - 6);
    p.put(L(mesure) + fin, ACCORDS, null, 0, 0xc, 0);
  }
}

/** Un accord de guitare tenu, qui s'éteint doucement. */
function guitareTenue(p: Partition, ligne: number, accord: string, ins: Sons, volume = 0x38): void {
  p.put(ligne, ACCORDS, noteDeGuitare(accord), ins.guitare, 0xc, volume);
}

/** Le chœur : une note tenue par mesure, qui enfle doucement puis respire avant la suivante. */
function choeur(p: Partition, mesure: number, note: string, ins: Sons, depart = 0x1c, enfle = 4): void {
  p.put(L(mesure), ACCORDS, n(note, SUR_C2.choeur), ins.choeur, 0xc, depart);
  for (let k = 2; k <= 2 * enfle; k += 2) p.put(L(mesure) + k, ACCORDS, null, 0, 0xa, 0x10);
  p.put(L(mesure) + 15, ACCORDS, null, 0, 0xa, 0x02);
}

/** La voix du chœur sur chaque accord : des notes proches les unes des autres, entre sol dièse 3 et si 3. */
const VOIX_DU_CHOEUR: Record<string, string> = { A: 'A3', Am: 'A3', F: 'A3', C: 'G3', G: 'B3', E: 'G#3', Em: 'G3' };

/* ------------------------------------------------------------------ */
/* Le chant                                                            */
/* ------------------------------------------------------------------ */

interface Voix {
  voie: number;
  inst: number;
  surC2: number;
  volume: number | ((note: string) => number);
  /** Le vibrato des notes longues (0 : aucun). */
  vibrato: number;
  octave?: number;
}

/** Chante un air écrit en croches (« A4 » : la 4 ; « . » tient ; « - » coupe), huit croches par mesure. */
function chanter(p: Partition, v: Voix, air: readonly string[], mesure: number): void {
  const jetons = air.flatMap((m) => m.trim().split(/\s+/));
  const debut = L(mesure);
  jetons.forEach((j, k) => {
    if (j === '.') return;
    const l = debut + 2 * k;
    if (j === '-') {
      p.put(l, v.voie, null, 0, 0xc, 0);
      return;
    }
    const h = hauteur(j) + 12 * (v.octave ?? 0);
    p.put(l, v.voie, n(h, v.surC2), v.inst, 0xc, typeof v.volume === 'number' ? v.volume : v.volume(j));
    let duree = 2;
    while (jetons[k + duree / 2] === '.') duree += 2;
    if (v.vibrato && duree >= 6)
      for (let d = 3; d < duree; d++) p.put(l + d, v.voie, null, 0, d === 3 ? 0x4 : 0x6, d === 3 ? v.vibrato : d % 3 === 0 ? 0x01 : 0);
  });
}

/* ------------------------------------------------------------------ */
/* Les parties                                                         */
/* ------------------------------------------------------------------ */

/** Une partie : la batterie, la basse et les accords sous l'air, mesure par mesure. */
function accompagner(
  p: Partition,
  k: Record<string, Frappe>,
  debut: number,
  mesures: number,
  grille: string,
  fin: string,
  basse: (m: number, accord: string) => void,
  accords: (m: number, accord: string) => void,
): void {
  for (let i = 0; i < mesures; i++) {
    const m = debut + i;
    const g = i % 4 === 3 ? fin : grille;
    // Le coup de cymbale du début, à la place de la première frappe.
    frapper(p, m, i === 0 ? 'c' + g.slice(1) : g, k);
    basse(m, PLAN[m]);
    accords(m, PLAN[m]);
  }
}

/** L'entrée : sur l'accord de sol de l'intro, tout monte ; un silence ; et l'air éclate. */
function entree(p: Partition, ins: Sons): void {
  const m0 = PARTIES.entree;
  const timbale = (note: string) => n(note, SUR_C2.timbale);
  // Sol : la basse profonde et le chœur prennent le sol où la bande du générique s'est posée, sans le laisser retomber ;
  // la timbale sur le premier et le troisième temps.
  p.put(L(m0), BASSE, noteProfonde('G'), ins.profonde, 0, 0); // la ligne 0 de la basse porte les commandes du motif
  p.effet(L(m0) + 1, BASSE, 0xc, 0x2c);
  p.put(L(m0), ACCORDS, n('B3', SUR_C2.choeur), ins.choeur, 0xc, 0x24);
  for (let d = 4; d < 32; d += 4) p.put(L(m0) + d, ACCORDS, null, 0, 0xa, 0x10);
  p.put(L(m0), BATTERIE, timbale('G2'), ins.timbale, 0xc, 0x2c);
  p.put(L(m0, 4), BATTERIE, timbale('G2'), ins.timbale, 0xc, 0x24);
  // Sol, encore : la timbale à chaque temps, de plus en plus fort ; les cuivres appellent, comme un cor.
  [0x22, 0x28, 0x2e, 0x34].forEach((v, t) => p.put(L(m0 + 1) + 4 * t, BATTERIE, timbale(t % 2 ? 'D2' : 'G2'), ins.timbale, 0xc, v));
  const cor: Voix = { voie: CHANT, inst: ins.cuivres, surC2: SUR_C2.cuivres, volume: 0x30, vibrato: 0x34 };
  chanter(p, cor, ['D4 . . . G4 . B4 .', 'C5 . . . A4 . F4 .', 'E4 . . . G#4 . B4 -'], m0 + 1);
  // Fa : la basse et le chœur descendent ; la timbale en croches, et les toms.
  p.put(L(m0 + 2), BASSE, noteProfonde('F'), ins.profonde, 0xc, 0x30);
  p.put(L(m0 + 2), ACCORDS, n('A3', SUR_C2.choeur), ins.choeur, 0xc, 0x24);
  for (let d = 4; d <= 12; d += 4) p.put(L(m0 + 2) + d, ACCORDS, null, 0, 0xa, 0x10);
  frapper(p, m0 + 2, 'e.e.e.e.e.e.m.b.', {
    e: { inst: ins.timbale, note: timbale('F2'), volume: 0x34 },
    m: { inst: ins.tom, note: 'A-2', volume: 0x38 },
    b: { inst: ins.tom, note: 'E-2', volume: 0x3c },
  });
  // Mi : la timbale, la caisse claire qui roule, et un silence franc avant l'appel.
  p.put(L(m0 + 3), BASSE, noteProfonde('E'), ins.profonde, 0xc, 0x3c);
  p.put(L(m0 + 3), ACCORDS, n('G#3', SUR_C2.choeur), ins.choeur, 0xc, 0x2c);
  for (let d = 4; d <= 12; d += 4) p.put(L(m0 + 3) + d, ACCORDS, null, 0, 0xa, 0x10);
  p.put(L(m0 + 3), BATTERIE, timbale('E2'), ins.timbale, 0xc, 0x40);
  rouler(p, L(m0 + 3) + 2, L(m0 + 3) + 14, ins, 0x18);
  p.put(L(m0 + 3) + 14, BASSE, null, 0, 0xc, 0);
  p.put(L(m0 + 3) + 14, ACCORDS, null, 0, 0xc, 0);
}

/** L'appel : l'air éclate, au ralenti ; la cymbale, la basse profonde et la guitare tenues ; les cuivres en cor. */
function appel(p: Partition, ins: Sons, k: Record<string, Frappe>): void {
  const m0 = PARTIES.appel;
  for (let i = 0; i < 4; i++) {
    const m = m0 + i;
    frapper(p, m, i === 0 ? 'c' + GRILLES.appel.slice(1) : i === 3 ? GRILLES.appelFin : GRILLES.appel, k);
    if (i === 0 || PLAN[m] !== PLAN[m - 1]) {
      p.note(L(m), BASSE, noteProfonde(PLAN[m]), ins.profonde);
      guitareTenue(p, L(m), PLAN[m], ins, i === 0 ? 0x3c : 0x36);
    }
  }
  // Le coup de cuivres du début, avec la cymbale.
  p.put(L(m0), CHANT, n(dansLeRegistre(ACCORD.Am.fondamentale, hauteur('F3')), SUR_C2.cuivres), ins.coupMineur, 0xc, 0x34);
  const cor: Voix = { voie: CHANT, inst: ins.cuivres, surC2: SUR_C2.cuivres, volume: 0x34, vibrato: 0x34, octave: -1 };
  chanter(p, cor, ['. . A4 . C5 E5 A5 .', '. . . . G5 . E5 .', 'F5 . . . . . E5 C5', 'D5 . . . . . B4 .'], m0);
}

/** L'air A puis l'air B, en bas, comme un cor : la guitare et la basse en croches, puis le chœur et le galop. */
function airsEnBas(p: Partition, ins: Sons, k: Record<string, Frappe>): void {
  const cor: Voix = { voie: CHANT, inst: ins.cuivres, surC2: SUR_C2.cuivres, volume: 0x38, vibrato: 0x34, octave: -1 };
  accompagner(p, k, PARTIES.a, 8, GRILLES.lourd, GRILLES.lourdFin, (m, a) => croches(p, m, a, ins), (m, a) => guitareTroisTroisDeux(p, m, a, ins));
  chanter(p, cor, AIR_A, PARTIES.a);
  accompagner(p, k, PARTIES.b, 8, GRILLES.avance, GRILLES.avanceFin, (m, a) => galop(p, m, a, ins), (m, a) => choeur(p, m, VOIX_DU_CHOEUR[a], ins));
  chanter(p, cor, AIR_B, PARTIES.b);
}

/**
 * Le souvenir : la batterie se tait ; la boîte à musique chante l'air en majeur, haut et doux, sur la harpe et une nappe
 * en quinte ; la basse profonde tient. Puis la caisse claire roule, et l'air revient en haut.
 */
function souvenir(p: Partition, ins: Sons): void {
  const m0 = PARTIES.souvenir;
  for (let i = 0; i < 8; i++) {
    const m = m0 + i;
    const accord = PLAN[m];
    // La nappe en quinte, à gauche.
    p.put(L(m), ACCORDS, n(dansLeRegistre(ACCORD[accord].fondamentale, hauteur('A2')), SUR_C2.quintes), ins.quintes, 0xc, 0x20);
    for (let d = 2; d <= 8; d += 2) p.put(L(m) + d, ACCORDS, null, 0, 0xa, 0x10);
    // La basse profonde, douce, à chaque changement d'accord.
    if (i === 0 || accord !== PLAN[m - 1]) p.note(L(m), BASSE, noteProfonde(accord), ins.profonde, 0x24);
    // La harpe égrène l'accord, à droite (six mesures ; la caisse claire prend la place ensuite).
    if (i < 6) {
      const f = dansLeRegistre(ACCORD[accord].fondamentale, hauteur('E4'));
      const notes = [f, f + ACCORD[accord].tierce, f + 7, f + 12];
      for (let c = 0; c < 8; c++) p.put(L(m, c), BATTERIE, n(notes[[0, 1, 2, 3, 2, 1, 2, 3][c]], SUR_C2.harpe), ins.harpe, 0xc, c % 4 === 0 ? 0x26 : 0x1c);
    }
  }
  // L'air en majeur, à la boîte à musique, une octave au-dessus : la musique de l'enfance, de loin.
  chanter(p, { voie: CHANT, inst: ins.boite, surC2: SUR_C2.boite, octave: 1, vibrato: 0, volume: (j) => (hauteur(j) >= hauteur('G5') ? 0x30 : 0x38) }, AIR_A_MAJEUR, m0);
  // Les deux dernières mesures : la timbale sur sol, puis sur mi, et la caisse claire qui roule ; un silence.
  p.put(L(m0 + 6), BATTERIE, n('G2', SUR_C2.timbale), ins.timbale, 0xc, 0x2c);
  p.put(L(m0 + 6, 4), BATTERIE, n('D2', SUR_C2.timbale), ins.timbale, 0xc, 0x30);
  p.put(L(m0 + 7), BATTERIE, n('E2', SUR_C2.timbale), ins.timbale, 0xc, 0x3c);
  rouler(p, L(m0 + 7) + 2, L(m0 + 7) + 14, ins, 0x14);
  p.put(L(m0 + 7) + 14, BASSE, null, 0, 0xc, 0);
  p.put(L(m0 + 7) + 14, ACCORDS, null, 0, 0xc, 0);
}

/**
 * L'air A en haut, avec le chœur et les timbales : il brille. Puis l'air B en bas, comme un cor, la guitare revenue.
 * (En haut, les harmoniques des cuivres et le souffle du chœur piquent, docs/composer.md : l'air B en haut faisait
 * 17 % d'aigus pendant 16 s. Adoucir les cuivres davantage n'y changeait rien.)
 */
function airsEnHaut(p: Partition, ins: Sons, k: Record<string, Frappe>): void {
  const cuivres: Voix = { voie: CHANT, inst: ins.cuivres, surC2: SUR_C2.cuivres, volume: (j) => (hauteur(j) >= hauteur('A5') ? 0x2c : 0x32), vibrato: 0x34 };
  const cor: Voix = { voie: CHANT, inst: ins.cuivres, surC2: SUR_C2.cuivres, volume: 0x34, vibrato: 0x34, octave: -1 };
  accompagner(p, k, PARTIES.a2, 8, GRILLES.triomphe, GRILLES.triompheFin, (m, a) => galop(p, m, a, ins), (m, a) => choeur(p, m, VOIX_DU_CHOEUR[a], ins, 0x1c));
  chanter(p, cuivres, AIR_A, PARTIES.a2);
  accompagner(p, k, PARTIES.b2, 8, GRILLES.triomphe, GRILLES.triompheFin, (m, a) => galop(p, m, a, ins), (m, a) => guitareTroisTroisDeux(p, m, a, ins));
  chanter(p, cor, AIR_B, PARTIES.b2);
}

/** La fin : fa, sol, mi, mi. L'air monte et reste en suspens sur mi ; la timbale, la caisse claire ; un silence ; et l'appel revient. */
function fin(p: Partition, ins: Sons, k: Record<string, Frappe>): void {
  const m0 = PARTIES.fin;
  for (let i = 0; i < 2; i++) {
    const m = m0 + i;
    frapper(p, m, i === 0 ? 'c' + GRILLES.triomphe.slice(1) : GRILLES.triompheFin, k);
    galop(p, m, PLAN[m], ins);
    choeur(p, m, VOIX_DU_CHOEUR[PLAN[m]], ins, 0x26);
  }
  const cuivres: Voix = { voie: CHANT, inst: ins.cuivres, surC2: SUR_C2.cuivres, volume: 0x36, vibrato: 0x34 };
  chanter(p, cuivres, ['C5 . F5 . A5 . . .', 'B4 . D5 . G5 . B5 .', 'G#5 . . . . . . .', '. . . . . . - .'], m0);
  const m = m0 + 2;
  frapper(p, m, 'e...b...e...b.b.', k);
  p.put(L(m + 1), BATTERIE, k.e.note, ins.timbale, 0xc, 0x40);
  rouler(p, L(m + 1) + 2, L(m + 1) + 14, ins);
  p.note(L(m), BASSE, noteProfonde('E'), ins.profonde);
  p.put(L(m + 1) + 14, BASSE, null, 0, 0xc, 0);
  choeur(p, m, 'G#3', ins, 0x26);
  choeur(p, m + 1, 'B3', ins, 0x2a);
  p.put(L(m + 1) + 14, ACCORDS, null, 0, 0xc, 0);
}

/** « Le mur ». */
export function musiqueDuMur(): ModSong {
  const s = new SongBuilder(TITRE);
  const ins = instruments(s);
  const k = kit(ins);
  const p = new Partition();
  p.commandes();
  entree(p, ins);
  appel(p, ins, k);
  airsEnBas(p, ins, k);
  souvenir(p, ins);
  airsEnHaut(p, ins, k);
  fin(p, ins, k);
  s.patterns.push(...p.motifs.map((m) => m.cells));
  s.order = p.motifs.map((_, i) => i);
  s.restart = REPRISE;
  if (MOTIFS_DE_L_ENTREE !== 1) throw new Error("L'entrée tient en un motif");
  return s.build();
}
