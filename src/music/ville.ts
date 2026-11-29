import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import type { Instrument } from '../audio/mod/instruments.ts';
import { sotb } from '../audio/mod/sotb.ts';
import { LIGNES_PAR_MESURE, LIGNES_PAR_MOTIF, LIGNES_PAR_TEMPS, MOTIFS, TEMPO } from '../ville/musique.ts';

/**
 * Les deux musiques du premier niveau, la ville la nuit (PLAN_LEVEL_1.md, partie 4) : « La ville, la nuit » pour marcher,
 * « La ville, danger » quand un corbeau plonge ou que le chien grogne. Dans l'esprit des musiques d'ambiance des jeux de rôle
 * de 1993 à 1995 : lentes, sombres, des nappes graves, peu de mélodie. Compositions originales.
 *
 * En ré mineur, à 4/4, 60 noires par minute : une ligne dure 0,25 s, une mesure 16 lignes (4 s).
 * Seize motifs de deux mesures (8 s), un accord chacun, puis la boucle : 2 min 8 s.
 * Le minutage commun avec l'écran de la ville est dans src/ville/musique.ts.
 *
 *   motifs  1 à  4  ré m, si bémol 7+, sol m, la m : la basse et la nappe seules ; une cloche au loin, au premier ;
 *   motifs  5 à  8  les mêmes accords ; une flûte, loin, et son écho de l'autre côté ;
 *   motifs  9 à 12  ré m, fa 7+, do 7+, la m : une cloche au loin ; une nappe de cordes descend, la, sol, mi ;
 *   motifs 13 à 16  ré m, si bémol 7+, sol m, la m : la flûte encore, un peu plus haut ; elle finit sur la, sans conclure.
 *
 * Les deux morceaux ont la même basse et la même nappe, case pour case (voies 1 et 2) : on passe de l'un à l'autre
 * au début d'un motif, sur le même accord. Le danger remplace la flûte et la cloche par des percussions sourdes :
 * un cœur qui bat (le battement sourd, à chaque temps), un grand tambour au début de chaque mesure, des toms en fin de motif.
 *
 * Les quatre voies (docs/composer.md : deux à gauche, deux à droite) :
 *   1. (gauche) la basse profonde, la fondamentale de chaque accord ;
 *   2. (droite) la nappe : un accord enregistré d'un bloc (quinte à vide et tierce mineure), qui gonfle puis respire ;
 *   3. (droite) la nuit : l'écho de la flûte, la cloche ; le danger : le grand tambour et les toms ;
 *   4. (gauche) la nuit : la flûte, la nappe de cordes ; le danger : le cœur.
 * Les accords majeurs (si bémol 7+, fa 7+, do 7+) sont la nappe mineure posée sur une autre basse : ré m sur si bémol,
 * la m sur fa, mi m sur do. Une couleur des musiques de l'époque.
 * Le filtre « LED » de l'Amiga est allumé (E00) : un son feutré, des percussions sourdes.
 * Chaque motif redonne le tempo (F) et le filtre, et s'arrête à sa 32e ligne (D00) : on peut commencer à n'importe lequel.
 *
 * Instruments de Shadow of the Beast (assets/sotb/, avec autorisation ; les sons seuls, jamais les mélodies) :
 * la basse profonde (`basse-profonde`, la 0 sur C-2), la nappe (`chateau-7`, la mineur sur C-2), la flûte douce
 * (`arbre-4`, la 3 sur C-2), la nappe de cordes de Shadow of the Beast II (`ii-jeu-bis-1`, ré 3 sur C-2, réaccordée de
 * 20 cents), le battement sourd (`battement`), le grand tambour (`chateau-3`), le tom (`ii-jeu-bis-3`).
 * La cloche tubulaire est un enregistrement libre (CC0, assets/sons/ : do 5 sur C-3).
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE_NUIT = 'la ville, la nuit';
export const TITRE_DANGER = 'la ville, danger';

/** Une note : la note écrite (ou « . » pour un silence) et sa durée en lignes. */
export type Note = readonly [string, number];

/** Les voies. */
const BASSE = 0;
const NAPPE = 1;
const DROITE = 2;
const GAUCHE = 3;

/**
 * Le plan, motif par motif : la basse (basse profonde : C-2 sonne la 0) et la nappe (C-2 sonne la mineur, la 3 en haut).
 * Ré 1 (F-2) est la note la plus grave ; les autres basses restent entre sol 1 et do 2.
 */
export const PLAN: readonly { accord: string; basse: string; nappe: string }[] = [
  { accord: 'Dm', basse: 'F-2', nappe: 'F-2' },
  { accord: 'Bb7+', basse: 'C#3', nappe: 'F-2' },
  { accord: 'Gm', basse: 'A#2', nappe: 'A#1' },
  { accord: 'Am', basse: 'C-3', nappe: 'C-2' },
  { accord: 'Dm', basse: 'F-2', nappe: 'F-2' },
  { accord: 'Bb7+', basse: 'C#3', nappe: 'F-2' },
  { accord: 'Gm', basse: 'A#2', nappe: 'A#1' },
  { accord: 'Am', basse: 'C-3', nappe: 'C-2' },
  { accord: 'Dm', basse: 'F-2', nappe: 'F-2' },
  { accord: 'F7+', basse: 'G#2', nappe: 'C-2' },
  { accord: 'C7+', basse: 'D#3', nappe: 'G-1' },
  { accord: 'Am', basse: 'C-3', nappe: 'C-2' },
  { accord: 'Dm', basse: 'F-2', nappe: 'F-2' },
  { accord: 'Bb7+', basse: 'C#3', nappe: 'F-2' },
  { accord: 'Gm', basse: 'A#2', nappe: 'A#1' },
  { accord: 'Am', basse: 'C-3', nappe: 'C-2' },
];

/**
 * La flûte, au loin (flûte douce : C-3 sonne la 4). Deux phrases de quatre motifs, écrites ici, originales :
 * une montée d'une quarte (la, ré), un pas vers fa, puis la descente vers la, qui reste en suspens.
 * Chaque motif : la ligne de départ dans le motif, puis les notes.
 */
export const FLUTE: Record<number, readonly [number, readonly Note[]]> = {
  4: [8, [['C-3', 4], ['F-3', 12], ['G-3', 4], ['G#3', 4]]],
  5: [0, [['G#3', 12], ['G-3', 4], ['F-3', 16]]],
  6: [8, [['F-3', 4], ['D#3', 4], ['C#3', 12], ['C-3', 4]]],
  7: [0, [['C-3', 24], ['.', 8]]],
  12: [8, [['C-3', 4], ['F-3', 8], ['G-3', 4], ['G#3', 8]]],
  13: [0, [['A#3', 12], ['G#3', 4], ['F-3', 16]]],
  14: [8, [['D#3', 4], ['C#3', 4], ['C-3', 8], ['A#2', 8]]],
  15: [0, [['C-3', 20], ['.', 12]]],
};

/** La nappe de cordes (réaccordée : C-2 sonne ré 3), une note par motif : la 4, sol 4, mi 4. */
export const CORDES: Record<number, string> = { 9: 'G-3', 10: 'F-3', 11: 'D-3' };

/** La cloche tubulaire (D-2 sonne ré 4), au loin : rare, deux fois par tour. */
export const CLOCHES: readonly number[] = [0, 8];

/** Volume de chaque instrument (0 à 64) ; les nuances se donnent note par note (effet C). */
const VOLUMES = { basse: 44, nappe: 40, flute: 40, cordes: 40, cloche: 40, battement: 64, tambour: 64, tom: 64 };

/** La nappe gonfle sur ses quatre premières lignes (de 24 à 44), puis respire avant l'accord suivant. */
const NAPPE_DEPART = 0x18;
const NAPPE_GONFLE = 4;

/**
 * Réaccorde un son : `cents` au-dessus (ou au-dessous, si négatif). Les échantillons sont relus plus vite ou plus lentement
 * (interpolation linéaire), la boucle suit. Le jeu ne lit pas le réglage fin des modules : on l'applique au son.
 */
export function accorder(inst: Instrument, cents: number): Instrument {
  const r = Math.pow(2, cents / 1200);
  const n = Math.round(inst.data.length / r / 2) * 2;
  const fin = inst.loopLength ? inst.loopStart + inst.loopLength : inst.data.length;
  const lire = (j: number) => (j < fin ? inst.data[j] : inst.loopLength ? inst.data[inst.loopStart + ((j - fin) % inst.loopLength)] : 0);
  const data = new Int8Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * r;
    const j = Math.floor(p);
    data[i] = Math.max(-128, Math.min(127, Math.round(lire(j) + (lire(j + 1) - lire(j)) * (p - j))));
  }
  const loopStart = inst.loopLength ? Math.min(n - 2, Math.round(inst.loopStart / r / 2) * 2) : 0;
  return { ...inst, data, loopStart, loopLength: inst.loopLength ? n - loopStart : 0 };
}

/** Une partition de seize motifs de 32 lignes, écrite sur une seule ligne de temps. */
class Partition {
  readonly motifs = Array.from({ length: MOTIFS }, () => new PatternWriter());

  /** La case de la ligne `ligne` (comptée depuis le début du morceau), voie `voie`. Une seule note et un seul effet par case. */
  put(ligne: number, voie: number, note: string | null, inst: number, effet = 0, param = 0): void {
    const m = Math.floor(ligne / LIGNES_PAR_MOTIF) % MOTIFS;
    const r = ligne % LIGNES_PAR_MOTIF;
    const c = this.motifs[m].cells[r][voie];
    if (note && c.period) throw new Error(`Deux notes à la ligne ${ligne}, voie ${voie + 1}`);
    if ((effet || param) && (c.effect || c.param)) throw new Error(`Deux effets à la ligne ${ligne}, voie ${voie + 1}`);
    this.motifs[m].put(r, voie, note, inst, effet, param);
  }

  /**
   * Une mélodie à partir de la ligne `depart` : chaque note avec son volume ; un silence coupe la note. Sur les notes
   * longues, un vibrato léger n'arrive qu'à la quatrième ligne, puis la note retombe doucement (effet 6, comme « Sapin »).
   */
  chanter(voie: number, inst: number, notes: readonly Note[], depart: number, volume: number, vibrato = 0): void {
    let l = depart;
    for (const [note, duree] of notes) {
      if (note === '.') this.put(l, voie, null, 0, 0xc, 0);
      else {
        this.put(l, voie, note, inst, 0xc, volume);
        if (vibrato && duree >= 8) for (let k = 3; k < duree; k++) this.put(l + k, voie, null, 0, k === 3 ? 0x4 : 0x6, k === 3 ? vibrato : k % 3 === 0 ? 0x01 : 0);
      }
      l += duree;
    }
  }

  /** Les commandes de chaque motif sur la voie de la basse : le tempo, le filtre de l'Amiga, la fin du motif à 32 lignes. */
  commandes(): void {
    for (const p of this.motifs) {
      p.put(0, BASSE, null, 0, 0xf, TEMPO);
      p.put(1, BASSE, null, 0, 0xe, 0x00);
      p.put(LIGNES_PAR_MOTIF - 1, BASSE, null, 0, 0xd, 0x00);
    }
  }
}

/** Les sons partagés : la basse et la nappe, ajoutés dans le même ordre dans les deux morceaux. */
function fond(s: SongBuilder) {
  return { basse: s.add(sotb('basse-profonde', VOLUMES.basse)), nappe: s.add(sotb('chateau-7', VOLUMES.nappe)) };
}

/**
 * La basse et la nappe : les voies 1 et 2, les mêmes dans les deux morceaux. La basse tient tout le motif.
 * La nappe gonfle (A10 : un cran par tic) puis respire sur les deux dernières lignes (A02), comme un archet qui change.
 */
function ecrireLeFond(p: Partition, ins: { basse: number; nappe: number }): void {
  PLAN.forEach(({ basse, nappe }, m) => {
    const l = m * LIGNES_PAR_MOTIF;
    p.put(l, BASSE, basse, ins.basse);
    p.put(l, NAPPE, nappe, ins.nappe, 0xc, NAPPE_DEPART);
    for (let k = 1; k <= NAPPE_GONFLE; k++) p.put(l + k, NAPPE, null, 0, 0xa, 0x10);
    p.put(l + LIGNES_PAR_MOTIF - 2, NAPPE, null, 0, 0xa, 0x02);
    p.put(l + LIGNES_PAR_MOTIF - 1, NAPPE, null, 0, 0xa, 0x02);
  });
  p.commandes();
}

/** Les seize motifs dans l'ordre, puis la boucle. Le tempo est déjà au début de chaque motif (`commandes`). */
function construire(s: SongBuilder, p: Partition): ModSong {
  s.patterns.push(...p.motifs.map((m) => m.cells));
  s.order = p.motifs.map((_, i) => i);
  s.restart = 0;
  return s.build();
}

/** « La ville, la nuit » : l'exploration. */
export function villeLaNuit(): ModSong {
  const s = new SongBuilder(TITRE_NUIT);
  const ins = {
    ...fond(s),
    flute: s.add(sotb('arbre-4', VOLUMES.flute)),
    cordes: s.add(accorder(sotb('ii-jeu-bis-1', VOLUMES.cordes), -20)),
    cloche: s.add(echantillon('cloche', VOLUMES.cloche)),
  };
  const p = new Partition();
  ecrireLeFond(p, ins);

  // La flûte, au loin, à gauche ; son écho trois lignes plus tard, plus doux, à droite.
  for (const [m, [depart, notes]] of Object.entries(FLUTE)) {
    const l = Number(m) * LIGNES_PAR_MOTIF + depart;
    p.chanter(GAUCHE, ins.flute, notes, l, 0x1c, 0x23);
    p.chanter(DROITE, ins.flute, notes, l + 3, 0x0c);
  }

  // La nappe de cordes, une note par motif : elle gonfle lentement, tient, puis se tait avant la flûte.
  for (const [m, note] of Object.entries(CORDES)) {
    const l = Number(m) * LIGNES_PAR_MOTIF;
    p.put(l, GAUCHE, note, ins.cordes, 0xc, 0x08);
    for (let k = 1; k <= 8; k++) p.put(l + k, GAUCHE, null, 0, 0xa, 0x10);
    if (Number(m) === 11) for (let k = 20; k < LIGNES_PAR_MOTIF; k += 2) p.put(l + k, GAUCHE, null, 0, 0xa, 0x01);
  }

  // La cloche, au loin : ré 4, une fois au début du tour, une fois au milieu.
  for (const m of CLOCHES) p.put(m * LIGNES_PAR_MOTIF + LIGNES_PAR_TEMPS, DROITE, 'D-2', ins.cloche, 0xc, 0x18);

  return construire(s, p);
}

/** « La ville, danger » : la même nuit, avec des percussions sourdes. */
export function villeDanger(): ModSong {
  const s = new SongBuilder(TITRE_DANGER);
  const ins = {
    ...fond(s),
    battement: s.add(sotb('battement', VOLUMES.battement)),
    tambour: s.add(sotb('chateau-3', VOLUMES.tambour)),
    tom: s.add(sotb('ii-jeu-bis-3', VOLUMES.tom)),
  };
  const p = new Partition();
  ecrireLeFond(p, ins);

  for (let m = 0; m < MOTIFS; m++) {
    const l = m * LIGNES_PAR_MOTIF;
    // Le cœur, à gauche : deux coups à chaque temps, le second plus court, plus haut et plus doux (A#2 puis C-3).
    for (let t = 0; t < LIGNES_PAR_MOTIF; t += LIGNES_PAR_TEMPS) {
      p.put(l + t, GAUCHE, 'A#2', ins.battement, 0xc, t % LIGNES_PAR_MESURE === 0 ? 0x3c : 0x34);
      p.put(l + t + 1, GAUCHE, 'C-3', ins.battement, 0xc, 0x1c);
    }
    // Le grand tambour, à droite, au début de chaque mesure ; le premier du motif plus fort, suivi d'un coup à contretemps.
    p.put(l, DROITE, 'A#2', ins.tambour, 0xc, 0x40);
    p.put(l + 6, DROITE, 'A#2', ins.tambour, 0xc, 0x26);
    p.put(l + LIGNES_PAR_MESURE, DROITE, 'A#2', ins.tambour, 0xc, 0x34);
    // Les toms en fin de motif (C-2 sonne fa dièse 2 : D#3 sonne la 3, G#2 ré 3) : la et ré, en alternance, de plus en plus fort ; plus serrés avant le retour à ré mineur.
    const fin = PLAN[m].accord === 'Am';
    const toms: readonly [number, string, number][] = fin
      ? [[22, 'D#3', 0x1c], [24, 'G#2', 0x20], [26, 'D#3', 0x26], [28, 'G#2', 0x2c], [29, 'D#3', 0x32], [30, 'G#2', 0x38]]
      : [[24, 'D#3', 0x1c], [27, 'G#2', 0x22], [30, 'D#3', 0x28]];
    for (const [k, note, v] of toms) p.put(l + k, DROITE, note, ins.tom, 0xc, v);
  }

  return construire(s, p);
}
