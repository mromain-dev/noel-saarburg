import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import { souffle, variant } from '../audio/mod/instruments.ts';
import { sotb } from '../audio/mod/sotb.ts';
import { LIGNES_PAR_MESURE, LIGNES_PAR_MOTIF, ORDRE_DU_MENU, ORDRE_DU_MENU_COURT, RENDEZ_VOUS, TEMPO, TRANCHES } from '../ouverture/musique.ts';

/**
 * « Sapin de Saarburg » : l'air traditionnel « O Tannenbaum » (domaine public), arrangé pour l'intro
 * dans l'esprit des musiques Amiga de David Whittaker et Tim Wright. Quatrième version, du 29 novembre 2026 :
 * la musique suit l'image, plan par plan, puis tourne en boucle sous l'écran titre. Retouchée le même jour après
 * une écoute de Gemini (docs/composer.md) : filtre éteint, boîte à musique plus haut, minuit creusé sous les cloches,
 * montée progressive, silences plus longs, flûte et cordes qui respirent.
 *
 * En fa majeur, à 3/4, 80 noires par minute : une noire vaut 4 lignes, une mesure 12 (2,25 s).
 * Le minutage commun avec les écrans est dans src/ouverture/musique.ts : les écrans se recalent sur la musique.
 *
 *   mesures  1 à  8  le crépuscule (ré mineur) ; l'appel de la flûte ; la cloche de la fonderie (mesure 5), la harpe lui répond ;
 *   mesures  9 à 16  la marche : l'air, deux fois, à la flûte ; la seconde fois, son écho à droite ;
 *   mesures 17 à 20  le regard vers la fenêtre : « Du grünst nicht nur zur Sommerzeit », le chœur en contre-chant ;
 *   mesures 21 à 22  la montée : arpèges qui grimpent, souffle, timbales en crescendo, puis un silence franc ;
 *   mesures 23 à 30  la fenêtre : la boîte à musique, puis la flûte et son écho à la boîte à musique ;
 *   mesures 31 à 32  l'étoile filante (une pluie de notes qui tombe), le vœu, un silence ;
 *   mesures 33 à 44  minuit, un coup par mesure : l'air en grands accords ; au neuvième coup, il monte en sol majeur
 *                    (la cloche sonne ré, la quinte de sol), la flûte doublée à l'octave ;
 *   mesures 45 à 48  le calme : l'accord final, puis le retour en fa ; la boîte à musique pendant que le titre s'écrit ;
 *   mesures 49 à 64  l'écran titre : l'air entier (boîte à musique, flûte, chœur), en boucle.
 *
 * Les quatre voies de l'Amiga, deux à gauche, deux à droite (docs/composer.md) :
 *   1. (gauche) les cordes, avec la basse profonde de Shadow of the Beast sous chaque accord ;
 *   2. (droite) la harpe, ou l'accompagnement de la boîte à musique ; le chœur dans l'apogée ;
 *   3. (droite) l'écho, le chœur, les cloches, le souffle, l'étoile filante, la flûte à l'octave ;
 *   4. (gauche) la mélodie : la flûte de Pan, ou la boîte à musique ; les timbales de la montée.
 * L'écho et le chœur sont à l'opposé de la mélodie et des cordes.
 * Le filtre de l'Amiga reste éteint (E01) : allumé dans la pièce, il étouffait la boîte à musique et noyait minuit
 * sous les cloches (écoute de Gemini, 29 novembre 2026). La pièce se fait feutrée par les nuances.
 *
 * Instruments : la flûte de Pan (st-01/PanFlute, do 5 sur C-2), la boîte à musique (st-02/Glockenspiel, do 5 sur C-2,
 * écrite une octave plus haut que la flûte : do 6, le registre d'un vrai peigne)
 * et les timbales (st-02/Perc-Timpani) des disquettes ST ; de vrais enregistrements libres (CC0) passés en 8 bits
 * (assets/sons/ : harpe, cordes, cloche tubulaire, chœur) ; le battement sourd de Shadow of the Beast (avec autorisation) ;
 * le souffle, calculé. La harpe et les cordes sont enregistrées une octave plus haut : la harpe s'écrit une octave
 * au-dessus de ce qu'on entend (C-3 sonne do 4). Un accord de cordes joué un ton plus haut (D-3) donne l'accord
 * un ton au-dessus : fa devient sol, do devient ré, ré mineur devient mi mineur, comme dans un tracker.
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE = 'sapin de saarburg';

/** Une note de mélodie : la note (ou « . » pour un silence) et sa durée en lignes. */
export type Note = readonly [string, number];

// La mélodie, mesure par mesure (12 lignes chacune), écrite pour la flûte de Pan (C-2 sonne do 5).
export const LEVEE: readonly Note[] = [['C-2', 4]];
export const A1: readonly Note[] = [['F-2', 3], ['F-2', 1], ['F-2', 6], ['G-2', 2]];
export const A2: readonly Note[] = [['A-2', 3], ['A-2', 1], ['A-2', 6], ['A-2', 2]];
export const A3: readonly Note[] = [['G-2', 2], ['A-2', 2], ['A#2', 4], ['E-2', 4]];
export const A4_REPRISE: readonly Note[] = [['G-2', 4], ['F-2', 4], ['C-2', 4]];
export const A4_VERS_B: readonly Note[] = [['G-2', 4], ['F-2', 4], ['C-3', 4]];
export const A4_FIN: readonly Note[] = [['G-2', 4], ['F-2', 8]];
export const B1: readonly Note[] = [['C-3', 3], ['A-2', 1], ['D-3', 6], ['C-3', 2]];
export const B2: readonly Note[] = [['C-3', 3], ['A#2', 1], ['A#2', 6], ['A#2', 2]];
export const B3: readonly Note[] = [['A#2', 3], ['G-2', 1], ['C-3', 6], ['A#2', 2]];
export const B4_REPRISE: readonly Note[] = [['A#2', 3], ['A-2', 1], ['A-2', 4], ['C-2', 4]];
/** Avant la montée : le la tenu, sans levée. */
export const B4_TENU: readonly Note[] = [['A#2', 3], ['A-2', 1], ['A-2', 8]];
/** Avant le passage en sol majeur : la levée monte d'un ton (ré, la quinte de sol). */
export const B4_VERS_SOL: readonly Note[] = [['A#2', 3], ['A-2', 1], ['A-2', 4], ['D-2', 4]];

const NOMS = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
/** Rang d'une note dans les trois octaves du ProTracker (C-1 vaut 0, B-3 vaut 35). */
const rang = (note: string) => NOMS.indexOf(note.slice(0, 2)) + 12 * (Number(note[2]) - 1);
function nom(r: number): string {
  if (r < 0 || r > 35) throw new Error(`Note hors des trois octaves : ${r}`);
  return NOMS[r % 12] + String(1 + Math.floor(r / 12));
}
const transposer = (notes: readonly Note[], demiTons: number): Note[] => notes.map(([n, d]) => [n === '.' ? n : nom(rang(n) + demiTons), d]);
const octave = (notes: readonly Note[], o: number) => transposer(notes, 12 * o);

/** Les voies. */
const CORDES = 0;
const HARPE = 1;
const AUTRE = 2;
const CHANT = 3;

/** La première ligne de la mesure `m` (à partir de 1), au temps `temps` (1 à 3), plus `sous` lignes. */
const L = (m: number, temps = 1, sous = 0) => (m - 1) * LIGNES_PAR_MESURE + (temps - 1) * 4 + sous;

/** Les accords de cordes : l'échantillon, et la note qui le joue. Un ton plus haut (D-3), l'accord monte d'un ton. */
const ACCORDS: Record<string, readonly [string, string]> = {
  F: ['F', 'C-3'],
  Dm: ['Dm', 'C-3'],
  C: ['C', 'C-3'],
  Bb: ['Bb', 'C-3'],
  Gm: ['Gm', 'C-3'],
  G: ['F', 'D-3'],
  Em: ['Dm', 'D-3'],
  D: ['C', 'D-3'],
};
/** Les notes de chaque accord (fondamentale, tierce, quinte), en demi-tons au-dessus de do. */
const TONS: Record<string, readonly number[]> = {
  F: [5, 9, 0],
  Dm: [2, 5, 9],
  C: [0, 4, 7],
  Bb: [10, 2, 5],
  Gm: [7, 10, 2],
  G: [7, 11, 2],
  Em: [4, 7, 11],
  D: [2, 6, 9],
};

/** Volume de chaque instrument (0 à 64) ; les nuances se donnent note par note (effet C). */
const VOLUMES = { flute: 40, harpe: 56, boite: 44, cloche: 20, choeur: 48, cordes: 40, battement: 64, timbale: 56, souffle: 36 };

/** Les timbales sonnent do dièse sur C-2 : on écrit le demi-ton du dessous (do : B-1, sol : F#2). */
const TIMBALE = { do: 'B-1', sol: 'F#2' };

/**
 * `tranches` : pour l'intro courte, les mesures gardées (src/ouverture/musique.ts, `TRANCHES`). La partition s'écrit
 * en entier, puis ces mesures sont recopiées bout à bout, et la boucle de l'écran titre à leur suite.
 */
export function sapinDeSaarburg(tranches?: readonly (readonly [number, number])[]): ModSong {
  const s = new SongBuilder(TITRE);
  const ins = {
    // Sa boucle se prend avant le vibrato enregistré : la partition décide seule du vibrato.
    flute: s.add(disquette('st-01/PanFlute', VOLUMES.flute, { boucle: true, avant: 3900 })),
    harpe: s.add(echantillon('harpe', VOLUMES.harpe)),
    boite: s.add(disquette('st-02/Glockenspiel', VOLUMES.boite)),
    cloche: s.add(echantillon('cloche', VOLUMES.cloche)),
    choeur: s.add(echantillon('choeur', VOLUMES.choeur)),
    battement: s.add(sotb('battement', VOLUMES.battement)),
    timbale: s.add(disquette('st-02/Perc-Timpani', VOLUMES.timbale)),
    souffle: s.add(variant(souffle(), 'souffle', VOLUMES.souffle)),
    cordes: {} as Record<string, number>,
  };
  for (const accord of ['F', 'Dm', 'C', 'Bb', 'Gm']) ins.cordes[accord] = s.add(echantillon(`cordes-${accord}`, VOLUMES.cordes));

  // Toute la partition s'écrit sur une seule ligne de temps, puis se coupe en motifs de 64 lignes.
  const MESURES = RENDEZ_VOUS.menu - 1 + 16;
  const motifs = Array.from({ length: (MESURES * LIGNES_PAR_MESURE) / LIGNES_PAR_MOTIF }, () => new PatternWriter());
  const put = (ligne: number, voie: number, note: string | null, inst: number, effet = 0, param = 0) => {
    const p = motifs[Math.floor(ligne / LIGNES_PAR_MOTIF)];
    if (!p) throw new Error(`Ligne hors du morceau : ${ligne}`);
    const r = ligne % LIGNES_PAR_MOTIF;
    const c = p.cells[r][voie];
    if (note && c.period) throw new Error(`Deux notes à la ligne ${ligne}, voie ${voie + 1}`);
    if ((effet || param) && (c.effect || c.param)) throw new Error(`Deux effets à la ligne ${ligne}, voie ${voie + 1}`);
    p.put(r, voie, note, inst, effet, param);
  };
  const couper = (ligne: number, voie: number) => put(ligne, voie, null, 0, 0xc, 0);
  /** Un effet de nuance, seulement si la case est libre (sinon on n'y touche pas). */
  const nuance = (ligne: number, voie: number, effet: number, param: number) => {
    const p = motifs[Math.floor(ligne / LIGNES_PAR_MOTIF)];
    if (ligne < 0 || !p) return;
    const c = p.cells[ligne % LIGNES_PAR_MOTIF][voie];
    if (!c.period && !c.effect && !c.param) p.put(ligne % LIGNES_PAR_MOTIF, voie, null, 0, effet, param);
  };

  /**
   * Une mélodie à partir de la ligne `depart` : chaque note avec son volume ; un silence coupe la note.
   * Sur les notes longues : `vibrato` (effet 4), qui n'arrive qu'à la quatrième ligne, puis la note retombe un peu
   * (effet 6 : le vibrato continue, le volume baisse de 5 toutes les trois lignes) ; ou `effacer` (effet EB1 toutes les deux lignes).
   */
  const chanter = (voie: number, inst: number, notes: readonly Note[], depart: number, volume: number, o: { vibrato?: number; effacer?: boolean } = {}) => {
    let l = depart;
    for (const [note, duree] of notes) {
      if (note === '.') couper(l, voie);
      else {
        put(l, voie, note, inst, 0xc, volume);
        if (duree >= 6 && o.vibrato) {
          for (let k = 3; k < duree; k++) put(l + k, voie, null, 0, k === 3 ? 0x4 : 0x6, k === 3 ? o.vibrato : k % 3 === 0 ? 0x01 : 0);
        }
        if (duree >= 6 && o.effacer) for (let k = 2; k < duree; k += 2) put(l + k, voie, null, 0, 0xe, 0xb1);
      }
      l += duree;
    }
    return l;
  };
  /** L'écho fait main : la même mélodie, plus douce et sans vibrato, trois lignes plus tard, de l'autre côté. */
  const echo = (inst: number, notes: readonly Note[], depart: number, volume: number) => chanter(AUTRE, inst, notes, depart + 3, volume);
  const flute = (notes: readonly Note[], depart: number, volume = 0x28) => chanter(CHANT, ins.flute, notes, depart, volume, { vibrato: 0x24 });

  /**
   * Un accord de cordes ; sans volume, celui de l'échantillon (la case garde son effet libre pour une commande).
   * Les cordes respirent avant chaque accord : le volume baisse sur les deux lignes d'avant (A02), comme un archet qui change.
   */
  const cordes = (ligne: number, accord: string, volume: number | null) => {
    const [son, note] = ACCORDS[accord];
    put(ligne, CORDES, note, ins.cordes[son], volume === null ? 0 : 0xc, volume ?? 0);
    nuance(ligne - 2, CORDES, 0xa, 0x02);
    nuance(ligne - 1, CORDES, 0xa, 0x02);
  };
  /** Les cordes d'une suite de mesures, une par mesure, à partir de la mesure `m`. */
  const nappe = (m: number, accords: readonly string[], volume: number) => accords.forEach((a, i) => cordes(L(m + i), a, volume));

  /**
   * Un accord égrené sur une mesure. `forme` donne, pour chaque pas, le degré (0 fondamentale, 1 tierce, 2 quinte)
   * et l'octave ; `base` l'octave écrite de la fondamentale (1 ou 2) ; `pas` la durée d'un pas en lignes.
   */
  const egrener = (voie: number, inst: number, m: number, accord: string, forme: readonly (readonly [number, number] | null)[], volume: number, base = 2, pas = 2) => {
    const [f] = TONS[accord];
    const racine = f + 12 * (base - 1);
    forme.forEach((degre, i) => {
      if (!degre) return;
      const [d, o] = degre;
      const ton = TONS[accord][d];
      let r = racine + ((ton - f + 12) % 12) + 12 * o;
      if (r > 35) r -= 12;
      put(L(m) + i * pas, voie, nom(r), inst, 0xc, volume);
    });
  };
  /** La harpe en croches : fondamentale, tierce, quinte, octave, quinte, tierce. */
  const MONTANTE: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 0], [1, 0]];
  /** La harpe qui balance, comme une valse : la fondamentale en bas, puis la quinte et la tierce. */
  const VALSE: readonly (readonly [number, number])[] = [[0, -1], [2, 0], [1, 1], [2, 0], [1, 1], [2, 0]];
  /** La boîte à musique qui accompagne : une note par temps. */
  const BOITE: readonly (readonly [number, number] | null)[] = [[0, 0], null, [1, 0], null, [2, 0], null];
  const harpe = (m: number, accords: readonly string[], volume: number, forme = MONTANTE) =>
    accords.forEach((a, i) => egrener(HARPE, ins.harpe, m + i, a, forme, volume));

  // ——— Mesures 1 à 8 : le crépuscule. Le porteur marche vers la fonderie, s'arrête, lève la tête ; la cloche sonne. ———
  // Les cordes en ré mineur ; une cloche tubulaire au loin ; la harpe en noires, lente.
  nappe(1, ['Dm', 'Dm', 'Bb'], 0x30);
  cordes(L(4), 'C', 0x2c);
  for (let l = L(4, 1, 2); l < L(4, 2, 2); l += 2) put(l, CORDES, null, 0, 0xe, 0xb1);
  // (La cloche tubulaire joue à son volume : la case garde son effet libre pour la commande du filtre et le tempo.)
  put(L(1), AUTRE, 'F-2', ins.cloche);
  egrener(HARPE, ins.harpe, 1, 'Dm', [[0, 0], [2, 0], [1, 1]], 0x24, 2, 4);
  egrener(HARPE, ins.harpe, 2, 'Dm', [[0, 0], [2, 0], [1, 1]], 0x24, 2, 4);
  egrener(HARPE, ins.harpe, 3, 'Bb', [[0, 0], [2, 0], [1, 1]], 0x24, 1, 4);
  put(L(4), HARPE, 'C-2', ins.harpe, 0xc, 0x20);
  // L'appel de la flûte : « O Tan-nen-baum… », puis le la tenu sur le si bémol (la couleur de Whittaker), et son écho à droite.
  const appel: Note[] = [...LEVEE, ...A1, ['A-2', 12], ['.', 4]];
  flute(appel, L(1, 3), 0x24);
  echo(ins.flute, appel, L(1, 3), 0x10);
  // Un silence franc (plus d'une seconde) avant la cloche de la fonderie (mesure 5), qui sonne seule.
  for (const v of [CORDES, HARPE]) couper(L(4, 2, 2), v);
  // Puis le si bémol entre sous la cloche ; la harpe lui répond (fa, ré, si bémol) ; le porteur repart.
  cordes(L(5, 2), 'Bb', 0x1c);
  egrener(HARPE, ins.harpe, 6, 'Bb', [[2, 1], [1, 1], [0, 1]], 0x1c, 1, 4);
  nappe(7, ['C', 'C'], 0x30);
  harpe(7, ['C', 'C'], 0x28);
  put(L(7), AUTRE, 'A#2', ins.battement, 0xc, 0x20);
  flute(LEVEE, L(8, 3));

  // ——— Mesures 9 à 16 : la marche le long de la Sarre. L'air, deux fois. ———
  flute([...A1, ...A2, ...A3, ...A4_REPRISE], L(9), 0x2c);
  nappe(9, ['F', 'Dm', 'C', 'F'], 0x34);
  harpe(9, ['F', 'Dm', 'C', 'F'], 0x2c);
  put(L(9), AUTRE, 'F-2', ins.cloche);
  // Un battement sourd, comme un pas, quand la cloche s'est tue.
  for (const m of [11, 12]) put(L(m), AUTRE, 'A#2', ins.battement, 0xc, 0x18);
  // La seconde fois, la harpe balance et l'écho répond à droite ; la levée monte vers le pont.
  const deuxieme = [...A1, ...A2, ...A3, ...A4_VERS_B];
  flute(deuxieme, L(13), 0x2c);
  echo(ins.flute, deuxieme.slice(0, -1), L(13), 0x10);
  nappe(13, ['F', 'Dm'], 0x34);
  cordes(L(15), 'Gm', 0x34);
  cordes(L(15, 3), 'C', 0x34);
  cordes(L(16), 'F', 0x34);
  harpe(13, ['F', 'Dm', 'C', 'F'], 0x2c, VALSE);

  // ——— Mesures 17 à 20 : le porteur lève les yeux vers la fenêtre. « Du grünst nicht nur zur Sommerzeit ». ———
  flute([...B1, ...B2, ...B3, ...B4_TENU], L(17), 0x2a);
  nappe(17, ['Dm', 'Bb'], 0x34);
  cordes(L(19), 'C', 0x36);
  cordes(L(20), 'Bb', 0x3a);
  harpe(17, ['Dm', 'Bb'], 0x2c);
  // Le contre-chant du chœur, sous la mélodie, à droite : il s'efface sur ses tenues (le chœur sonne fa 3 sur F-2).
  chanter(AUTRE, ins.choeur, [['A-2', 12], ['A#2', 12], ['G-2', 6], ['E-2', 6], ['F-2', 12]], L(17), 0x2e, { effacer: true });
  couper(L(21), AUTRE);

  // ——— Mesures 19 à 22 : la caméra monte le long de la façade. Les arpèges grimpent, de plus en plus vite et fort. ———
  // Des croches, puis des doubles croches ; le volume monte d'une note à l'autre, sans palier, jusqu'au silence.
  const SILENCE_DE_LA_MONTEE = L(22, 2, 1);
  const montee = (l: number) => (l - L(19)) / (SILENCE_DE_LA_MONTEE - L(19));
  const arpegesDeLaMontee: [number, number][] = [
    // Do : six croches.
    ...[0, 4, 7, 12, 16, 19].map((r, i): [number, number] => [L(19) + 2 * i, r]),
    // Si bémol : quatre croches, puis quatre doubles croches qui s'envolent.
    ...[5, 10, 14, 17].map((r, i): [number, number] => [L(20) + 2 * i, r]),
    ...[14, 17, 22, 26].map((r, i): [number, number] => [L(20, 3) + i, r]),
    // Sol mineur : trois élans de quatre doubles croches, chacun une note plus haut.
    ...[7, 10, 14, 19, 10, 14, 19, 22, 14, 19, 22, 26].map((r, i): [number, number] => [L(21) + i, r]),
    // Do : une seule course, jusqu'en haut, avant le silence.
    ...[16, 19, 24, 28, 31].map((r, i): [number, number] => [L(22) + i, r]),
  ];
  for (const [l, r] of arpegesDeLaMontee) put(l, HARPE, nom(r), ins.harpe, 0xc, 0x20 + Math.round(montee(l) * 0x20));
  cordes(L(21), 'Gm', 0x3e);
  cordes(L(22), 'C', 0x40);
  // Le souffle monte ; les timbales roulent, do et sol : des noires, des croches, puis des doubles croches,
  // fortes sur les temps, plus douces entre deux (main droite, main gauche).
  put(L(21, 2, 2), AUTRE, 'C-2', ins.souffle);
  [0, 4, 8, 10, 12, 13, 14, 15, 16].forEach((d, k) => {
    const l = L(21) + d;
    const volume = 0x18 + Math.round(montee(l) * 0x28) - (d % 4 ? 0x0c : 0);
    put(l, CHANT, k % 2 ? TIMBALE.sol : TIMBALE.do, ins.timbale, 0xc, volume);
  });
  // Le silence franc : l'image passe de l'autre côté de la vitre.
  for (const v of [CORDES, HARPE, AUTRE, CHANT]) couper(SILENCE_DE_LA_MONTEE, v);

  // ——— Mesures 23 à 30 : la fenêtre, vue de la pièce. Le son se fait feutré : cordes douces, la boîte à musique. ———
  // La boîte à musique : une note seule dans le silence, puis l'air, une octave au-dessus de la flûte (do 6, le registre
  // d'un peigne de boîte à musique) ; son accompagnement, une note par temps, une octave plus bas.
  const boite = (notes: readonly Note[], depart: number, volume = 0x40) => chanter(CHANT, ins.boite, octave(notes, 1), depart, volume);
  boite([...LEVEE, ...A1, ...A2, ...A3, ...A4_REPRISE], L(22, 3));
  ['F', 'Dm', 'C', 'F'].forEach((a, i) => egrener(HARPE, ins.boite, 23 + i, a, BOITE, 0x30, 2));
  nappe(23, ['F', 'Dm', 'C', 'F'], 0x22);
  // Le garçon apparaît : la flûte reprend l'air, plus intime ; la boîte à musique lui fait écho.
  const intime = [...A1, ...A2, ...A3, ...A4_FIN];
  flute(intime, L(27), 0x2c);
  echo(ins.boite, octave(intime.slice(0, -1), 1), L(27), 0x20);
  nappe(27, ['F', 'Dm'], 0x30);
  cordes(L(29), 'Gm', 0x30);
  cordes(L(29, 3), 'C', 0x30);
  cordes(L(30), 'F', 0x30);
  harpe(27, ['F', 'Dm', 'Gm', 'F'], 0x28);
  couper(L(31), CHANT);

  // ——— Mesures 31 et 32 : l'étoile filante tombe derrière le château ; le vœu ; le porteur lève la tête. ———
  // Une pluie de notes qui tombe sur un si bémol tenu, de plus en plus vite et de plus en plus douce, comme l'étoile qui plonge.
  // Deux voies à droite, une note sur deux : chaque note sonne encore quand la suivante tombe, ça scintille.
  couper(L(31), HARPE);
  const etoile = ['A#3', 'A-3', 'F-3', 'D-3', 'C-3', 'A#2', 'A-2', 'F-2', 'D-2', 'C-2'];
  const chute = [0, 2, 4, 5, 6, 7, 8, 9, 10, 11];
  etoile.forEach((n, i) => put(L(RENDEZ_VOUS.etoile) + chute[i], i % 2 ? HARPE : AUTRE, n, ins.boite, 0xc, 0x38 - i * 4));
  cordes(L(31), 'Bb', 0x24);
  cordes(L(32), 'C', 0x1c);
  put(L(32), AUTRE, 'G-2', ins.choeur, 0xc, 0x18);
  // L'accord du vœu s'éteint vite ; un temps de silence franc ; la levée de la flûte, seule ; le premier coup de minuit.
  for (let k = 1; k < 4; k++) for (const v of [CORDES, AUTRE]) put(L(32) + k, v, null, 0, 0xa, 0x02);
  for (const v of [CORDES, AUTRE]) couper(L(32, 2), v);
  flute(LEVEE, L(32, 3), 0x30);

  // ——— Mesures 33 à 44 : minuit. Un coup de cloche sur chaque mesure ; l'air en grands accords. ———
  // Coups 1 à 4 : l'air en fa ; le chœur monte doucement (do, ré, mi, fa) sous la mélodie.
  // Le chœur reste près de sa hauteur d'origine (fa 3) : plus haut, il devient criard.
  // Sous les cloches, la musique laisse le bas médium aux cloches (cordes douces) et chante par-dessus (flûte forte).
  flute([...A1, ...A2, ...A3, ...A4_VERS_B], L(33), 0x3c);
  nappe(33, ['F', 'Dm', 'C', 'F'], 0x24);
  harpe(33, ['F', 'Dm', 'C', 'F'], 0x24);
  chanter(AUTRE, ins.choeur, [['C-2', 12], ['D-2', 12], ['E-2', 12], ['F-2', 12]], L(33), 0x30, { effacer: true });
  // Coups 5 à 8 : le givre s'illumine ; « Du grünst » ; la boîte à musique scintille, le chœur en contre-chant.
  flute([...B1, ...B2, ...B3, ...B4_VERS_SOL], L(37), 0x34);
  nappe(37, ['Dm', 'Bb', 'C'], 0x24);
  cordes(L(40), 'Gm', 0x26);
  cordes(L(40, 2), 'D', 0x26);
  ['Dm', 'Bb', 'C'].forEach((a, i) => egrener(HARPE, ins.boite, 37 + i, a, MONTANTE, 0x14, 1));
  // Mesure 40 : sol mineur, puis ré majeur au deuxième temps (le si bémol frotterait contre le la de la flûte).
  egrener(HARPE, ins.boite, 40, 'Gm', [[0, 0], [1, 0], null, null, null, null], 0x14, 1);
  egrener(HARPE, ins.boite, 40, 'D', [null, null, [2, 0], [0, 1], [2, 0], [1, 0]], 0x14, 1);
  chanter(AUTRE, ins.choeur, [['A-2', 12], ['A#2', 12], ['G-2', 6], ['E-2', 6], ['G-2', 4], ['F#2', 8]], L(37), 0x30, { effacer: true });
  // Coups 9 à 12 : l'air monte en sol majeur ; la flûte doublée à l'octave, à droite ; le chœur monte (ré, mi, fa dièse, sol).
  // Le dernier « Blät- » se tient sur le douzième coup ; « -ter », la tonique, arrive avec le calme (mesure 45).
  const enSol: Note[] = [...transposer([...A1, ...A2, ...A3], 2), ['A-2', 12], ['G-2', 18]];
  flute(enSol, L(41), 0x40);
  chanter(AUTRE, ins.flute, octave(enSol, -1), L(41), 0x34, { vibrato: 0x24 });
  nappe(41, ['G', 'Em', 'D', 'D'], 0x28);
  chanter(HARPE, ins.choeur, [['D-2', 12], ['E-2', 12], ['F#2', 24], ['G-2', 12]], L(41), 0x30, { effacer: true });

  // ——— Mesures 45 à 48 : le calme ; le titre s'écrit dans le givre. Retour en fa pour l'écran titre. ———
  cordes(L(45), 'G', 0x36);
  for (let l = L(45, 1, 2); l < L(46); l += 2) put(l, CORDES, null, 0, 0xe, 0xb1);
  couper(L(46, 2, 2), CHANT);
  couper(L(46, 2, 2), AUTRE);
  nappe(46, ['C'], 0x24);
  harpe(46, ['C', 'C', 'F'], 0x22);
  // La boîte à musique : la dernière phrase, « wie treu sind deine Blätter », et la levée de l'écran titre.
  boite([['A-2', 2], ...A3, ...A4_REPRISE], L(46, 3, 2), 0x38);
  cordes(L(48), 'F', 0x28);

  // ——— Mesures 49 à 64 : l'écran titre. L'air entier, en boucle. ———
  const T = RENDEZ_VOUS.menu;
  // Première fois : la boîte à musique, la harpe, les cordes, une cloche tubulaire au loin.
  boite([...A1, ...A2, ...A3, ...A4_REPRISE.slice(0, 2)], L(T), 0x40);
  flute(LEVEE, L(T + 3, 3), 0x2c);
  ['F', 'Dm', 'C', 'F'].forEach((a, i) => egrener(HARPE, ins.harpe, T + i, a, MONTANTE, 0x2c));
  // (Cordes et cloche à leur volume : les cases gardent leur effet libre pour le tempo et le filtre.)
  cordes(L(T), 'F', null);
  nappe(T + 1, ['Dm', 'C', 'F'], 0x2e);
  put(L(T), AUTRE, 'F-2', ins.cloche);
  // Deuxième fois : la flûte, et l'écho de la boîte à musique.
  const menuA2 = [...A1, ...A2, ...A3, ...A4_VERS_B];
  flute(menuA2, L(T + 4), 0x2c);
  echo(ins.boite, octave(menuA2.slice(0, -1), 1), L(T + 4), 0x1e);
  nappe(T + 4, ['F', 'Dm'], 0x32);
  cordes(L(T + 6), 'Gm', 0x32);
  cordes(L(T + 6, 3), 'C', 0x32);
  cordes(L(T + 7), 'F', 0x32);
  harpe(T + 4, ['F', 'Dm', 'Gm', 'F'], 0x2c, VALSE);
  // Le pont, avec le chœur.
  flute([...B1, ...B2, ...B3, ...B4_REPRISE], L(T + 8), 0x2a);
  nappe(T + 8, ['Dm', 'Bb', 'C'], 0x36);
  cordes(L(T + 11), 'C', 0x36);
  cordes(L(T + 11, 2), 'F', 0x36);
  harpe(T + 8, ['Dm', 'Bb', 'C', 'F'], 0x2c);
  chanter(AUTRE, ins.choeur, [['A-2', 12], ['A#2', 12], ['G-2', 6], ['E-2', 6], ['F-2', 12]], L(T + 8), 0x2e, { effacer: true });
  // La dernière fois : le la tenu passe sous un si bémol ; la levée relance la boucle, à la boîte à musique.
  flute([...A1, ...A2, ...A3, ...A4_REPRISE.slice(0, 2)], L(T + 12), 0x2c);
  boite(LEVEE, L(T + 15, 3), 0x40);
  nappe(T + 12, ['F', 'Bb', 'C', 'F'], 0x32);
  harpe(T + 12, ['F', 'Bb', 'C', 'F'], 0x2c);
  couper(L(T + 12), AUTRE);

  // ——— Les commandes : le filtre de l'Amiga, éteint, et le tempo de la boucle. ———
  /** Une commande sur la première voie dont l'effet est libre à cette ligne. */
  const commande = (ligne: number, effet: number, param: number) => {
    const p = motifs[Math.floor(ligne / LIGNES_PAR_MOTIF)];
    const r = ligne % LIGNES_PAR_MOTIF;
    const v = p.cells[r].findIndex((c) => !c.effect && !c.param);
    if (v < 0) throw new Error(`Aucune voie libre pour une commande à la ligne ${ligne}`);
    p.put(r, v, null, 0, effet, param);
  };
  commande(0, 0xe, 0x01);
  // La boucle de l'écran titre peut se jouer seule (on y arrive sans l'intro) : elle donne son tempo et son filtre.
  commande(L(T), 0xe, 0x01);
  commande(L(T), 0xf, TEMPO);

  if (tranches) {
    const lignes = motifs.flatMap((p) => p.cells);
    const copie = (de: number, a: number) => lignes.slice(de, a).map((l) => l.map((c) => ({ ...c })));
    const courtes: typeof lignes = [];
    tranches.forEach(([a, b], i) => {
      const bloc = copie(L(a), L(b + 1));
      // À une coupe, une voie sans note nouvelle se tait : la note d'avant la coupe ne traîne pas sur un autre accord.
      if (i > 0) for (const c of bloc[0]) if (!c.period) Object.assign(c, { effect: 0xc, param: 0 });
      courtes.push(...bloc);
    });
    if (courtes.length !== ORDRE_DU_MENU_COURT * LIGNES_PAR_MOTIF) throw new Error(`L'intro courte fait ${courtes.length} lignes : pas un nombre entier de motifs.`);
    // Le filtre de l'Amiga, éteint dès que possible (la première ligne garde une voie libre pour le tempo).
    const libre = courtes.slice(1, LIGNES_PAR_MESURE).flat().find((c) => !c.effect && !c.param);
    if (libre) Object.assign(libre, { effect: 0xe, param: 0x01 });
    courtes.push(...copie(L(T), lignes.length));
    for (let l = 0; l < courtes.length; l += LIGNES_PAR_MOTIF) s.patterns.push(courtes.slice(l, l + LIGNES_PAR_MOTIF));
    return s.sequence(s.patterns.map((_, i) => i), ORDRE_DU_MENU_COURT, TEMPO).build();
  }
  s.patterns.push(...motifs.map((p) => p.cells));
  const ordre = motifs.map((_, i) => i);
  return s.sequence(ordre, ORDRE_DU_MENU, TEMPO).build();
}

/** L'intro courte, pour le premier lancement : les mêmes phrases, en trente-six secondes. */
export const sapinDeSaarburgCourt = (): ModSong => sapinDeSaarburg(TRANCHES);

/** Durée de l'intro et de la boucle de l'écran titre, en secondes. */
export function dureesDuMorceau(): { intro: number; boucle: number } {
  const ligne = (2.5 * 6) / TEMPO;
  return { intro: (RENDEZ_VOUS.menu - 1) * LIGNES_PAR_MESURE * ligne, boucle: 16 * LIGNES_PAR_MESURE * ligne };
}
