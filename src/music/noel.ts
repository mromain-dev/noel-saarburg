import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import { LIGNES_PAR_MESURE, LIGNES_PAR_MOTIF, MESURES_COURTES, ORDRE_DU_MENU, ORDRE_DU_MENU_COURT, RENDEZ_VOUS, TEMPO } from '../ouverture/musique.ts';

/**
 * « Sapin de Saarburg » : l'air traditionnel « O Tannenbaum » (domaine public), arrangé pour l'intro
 * dans l'esprit des musiques Amiga de David Whittaker et Tim Wright. Cinquième version, du 22 décembre 2026 :
 * un seul air, joué d'un trait (Mathieu : « trop de parties différentes de manière trop abrupte, besoin d'homogénéité »).
 *
 * La règle : un tapis de harpe et de cordes, au même pas et au même volume, ne s'arrête jamais. Au-dessus, l'air passe
 * d'un instrument à l'autre, en se chevauchant. Aucun silence, aucun changement de ton, aucun roulement : ce qui change
 * avec l'image, c'est qui chante, et combien ils sont. Un test le mesure (tests/musique.test.ts, « se joue d'un trait »).
 *
 * En fa majeur, à 3/4, 80 noires par minute : une noire vaut 4 lignes, une mesure 12 (2,25 s).
 * Le minutage commun avec les écrans est dans src/ouverture/musique.ts : les écrans se recalent sur la musique.
 *
 * L'intro entière :
 *   mesures  1 à  4  le crépuscule : le tapis s'installe, la boîte à musique donne au loin les premières notes de l'air ;
 *   mesures  5 à 12  la marche : le couplet, deux fois, à la flûte ; la cloche de la fonderie (mesure 5) sonne dans l'accord ;
 *   mesures 13 à 16  le pont de l'air, le chœur entre ;
 *   mesures 17 à 20  le regard vers la fenêtre : le couplet, la boîte à musique répond ;
 *   mesures 21 à 24  la montée : la harpe grimpe ; la flûte s'efface pendant que la boîte à musique grandit ;
 *   mesures 25 à 32  la pièce : la boîte à musique mène ; la flûte la rejoint avec le garçon ; l'étoile filante dévale la gamme ;
 *   mesures 33 à 44  minuit, un coup par mesure : le couplet avec le chœur, puis avec la boîte à musique, puis le pont, le plus haut ;
 *   mesures 45 à 48  le calme : le couplet s'apaise pendant que le titre s'écrit ;
 *   mesures 49 à 64  l'écran titre : l'air entier (boîte à musique, flûte, chœur), en boucle.
 * L'intro courte, seize mesures : l'air une fois, en entier (couplet, couplet, pont, couplet), puis la même boucle.
 *
 * Les quatre voies de l'Amiga, deux à gauche, deux à droite (docs/composer.md) :
 *   1. (gauche) les cordes, avec la basse profonde de Shadow of the Beast sous chaque accord ;
 *   2. (droite) la harpe, en croches, du début à la fin ;
 *   3. (droite) celui qui accompagne l'air : l'écho, le chœur, la boîte à musique, l'étoile filante ;
 *   4. (gauche) l'air : la flûte de Pan, ou la boîte à musique.
 * Le filtre de l'Amiga reste éteint (E01) : allumé, il étouffait la boîte à musique (écoute de Gemini, 29 novembre 2026).
 *
 * Instruments : la flûte de Pan (st-01/PanFlute, do 5 sur C-2) et la boîte à musique (st-02/Glockenspiel, do 5 sur C-2,
 * écrite une octave plus haut que la flûte : do 6, le registre d'un vrai peigne) des disquettes ST ; de vrais
 * enregistrements libres (CC0) passés en 8 bits (assets/sons/ : harpe, cordes, cloche tubulaire, chœur). La harpe et les
 * cordes sont enregistrées une octave plus haut : la harpe s'écrit une octave au-dessus de ce qu'on entend (C-3 sonne do 4).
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
/** Le la tenu, sans levée (le générique s'en sert, src/music/generique.ts). */
export const B4_TENU: readonly Note[] = [['A#2', 3], ['A-2', 1], ['A-2', 8]];

const NOMS = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
/** Rang d'une note dans les trois octaves du ProTracker (C-1 vaut 0, B-3 vaut 35). */
const rang = (note: string) => NOMS.indexOf(note.slice(0, 2)) + 12 * (Number(note[2]) - 1);
function nom(r: number): string {
  if (r < 0 || r > 35) throw new Error(`Note hors des trois octaves : ${r}`);
  return NOMS[r % 12] + String(1 + Math.floor(r / 12));
}
const transposer = (notes: readonly Note[], demiTons: number): Note[] => notes.map(([n, d]) => [n === '.' ? n : nom(rang(n) + demiTons), d]);
const octave = (notes: readonly Note[], o: number) => transposer(notes, 12 * o);

/** Un volume (0 à 64), ou deux : il glisse alors du premier au second, note après note. */
export type Volume = number | readonly [number, number];

/** Les voies. */
const CORDES = 0;
const HARPE = 1;
const AUTRE = 2;
const CHANT = 3;

/** La première ligne de la mesure `m` (à partir de 1), au temps `temps` (1 à 3), plus `sous` lignes. */
const L = (m: number, temps = 1, sous = 0) => (m - 1) * LIGNES_PAR_MESURE + (temps - 1) * 4 + sous;

/** Les notes de chaque accord (fondamentale, tierce, quinte), en demi-tons au-dessus de do. */
const TONS: Record<string, readonly number[]> = {
  F: [5, 9, 0],
  Dm: [2, 5, 9],
  C: [0, 4, 7],
  Bb: [10, 2, 5],
  Gm: [7, 10, 2],
};

/** Volume de chaque instrument (0 à 64) ; les nuances se donnent note par note (effet C). */
const VOLUMES = { flute: 40, harpe: 56, boite: 44, cloche: 20, choeur: 48, cordes: 40 };

/**
 * `courte` : l'intro du premier lancement, l'air une seule fois. Elle a sa propre partition : recoller des mesures de
 * l'intro entière faisait entendre chaque coupe. Les deux finissent par les mêmes huit mesures, puis la même boucle.
 */
export function sapinDeSaarburg(courte = false): ModSong {
  const s = new SongBuilder(TITRE);
  const ins = {
    // Sa boucle se prend avant le vibrato enregistré : la partition décide seule du vibrato.
    flute: s.add(disquette('st-01/PanFlute', VOLUMES.flute, { boucle: true, avant: 3900 })),
    harpe: s.add(echantillon('harpe', VOLUMES.harpe)),
    boite: s.add(disquette('st-02/Glockenspiel', VOLUMES.boite)),
    cloche: s.add(echantillon('cloche', VOLUMES.cloche)),
    choeur: s.add(echantillon('choeur', VOLUMES.choeur)),
    cordes: {} as Record<string, number>,
  };
  for (const accord of ['F', 'Dm', 'C', 'Bb', 'Gm']) ins.cordes[accord] = s.add(echantillon(`cordes-${accord}`, VOLUMES.cordes));

  // Toute la partition s'écrit sur une seule ligne de temps, puis se coupe en motifs de 64 lignes.
  /** La première mesure de l'écran titre. */
  const T = courte ? MESURES_COURTES + 1 : RENDEZ_VOUS.menu;
  const MESURES = T - 1 + 16;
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
   * `volume` : un seul, ou [de, à] : il glisse alors d'une note à l'autre, sans palier (un instrument passe la main à un autre).
   */
  const chanter = (voie: number, inst: number, notes: readonly Note[], depart: number, volume: Volume, o: { vibrato?: number; effacer?: boolean } = {}) => {
    const [de, a] = typeof volume === 'number' ? [volume, volume] : volume;
    const total = notes.reduce((n, [, duree]) => n + duree, 0) - notes[notes.length - 1][1];
    let l = depart;
    for (const [note, duree] of notes) {
      if (note === '.') couper(l, voie);
      else {
        put(l, voie, note, inst, 0xc, Math.round(de + (a - de) * (total ? (l - depart) / total : 0)));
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
  const flute = (notes: readonly Note[], depart: number, volume: Volume = 0x28) => chanter(CHANT, ins.flute, notes, depart, volume, { vibrato: 0x24 });

  /**
   * Un accord de cordes ; sans volume, celui de l'échantillon (la case garde son effet libre pour une commande).
   * Les cordes respirent avant chaque accord : le volume baisse sur les deux lignes d'avant (A02), comme un archet qui change.
   */
  const cordes = (ligne: number, accord: string, volume: number | null) => {
    put(ligne, CORDES, 'C-3', ins.cordes[accord], volume === null ? 0 : 0xc, volume ?? 0);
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
  const harpe = (m: number, accords: readonly string[], volume: number, forme = MONTANTE) =>
    accords.forEach((a, i) => egrener(HARPE, ins.harpe, m + i, a, forme, volume));

  /** Une phrase de l'air à la harpe et aux cordes : le tapis, qui ne s'arrête jamais. Un accord par mesure, ou deux (le second au troisième temps). */
  const tapis = (m: number, accords: readonly (string | readonly [string, string])[], corde: number, pince: number, forme = MONTANTE) =>
    accords.forEach((a, i) => {
      const [premier, second] = typeof a === 'string' ? [a, null] : a;
      cordes(L(m + i), premier, corde);
      if (second) cordes(L(m + i, 3), second, corde);
      egrener(HARPE, ins.harpe, m + i, premier, second ? forme.map((d, k) => (k < 4 ? d : null)) : forme, pince);
      if (second) egrener(HARPE, ins.harpe, m + i, second, forme.map((d, k) => (k < 4 ? null : d)), pince);
    });
  /** La harpe qui grimpe, en croches, de `de` à `a` : elle remplace celle du tapis, au même pas. */
  const grimper = (m: number, notes: readonly string[], de: number, a: number) =>
    notes.forEach((n, i) => put(L(m) + 2 * i, HARPE, n, ins.harpe, 0xc, Math.round(de + ((a - de) * i) / (notes.length - 1))));
  /** La boîte à musique qui mène, une octave au-dessus de la flûte (do 6, le registre d'un vrai peigne). */
  const boite = (notes: readonly Note[], depart: number, volume: Volume = 0x40) => chanter(CHANT, ins.boite, octave(notes, 1), depart, volume);
  /** La boîte à musique double l'air ou lui répond, à droite, une octave au-dessus de la flûte. */
  const boiteADroite = (notes: readonly Note[], depart: number, volume: Volume) => chanter(AUTRE, ins.boite, octave(notes, 1), depart, volume);
  const choeur = (notes: readonly Note[], depart: number, volume: Volume, voie = AUTRE) => chanter(voie, ins.choeur, notes, depart, volume, { effacer: true });
  const A = [...A1, ...A2, ...A3];

  /**
   * Les huit dernières mesures des deux intros : le pont, sous les derniers coups de minuit, le plus haut de l'air ;
   * puis le couplet, qui s'apaise pendant que le titre s'écrit, et passe la main à la boucle de l'écran titre.
   */
  const finale = (m: number) => {
    tapis(m, ['Dm', 'Bb', ['Gm', 'C'], ['Dm', 'C']], 0x32, 0x2c);
    flute([...B1, ...B2, ...B3, ...B4_REPRISE], L(m), 0x36);
    choeur([['A-2', 12], ['A#2', 12], ['G-2', 8], ['E-2', 4], ['F-2', 8], ['E-2', 4]], L(m), 0x2e);
    tapis(m + 4, ['F', 'Bb', 'C', 'F'], 0x32, 0x2c, VALSE);
    flute([...A, ...A4_FIN.slice(0, 1), ['F-2', 4]], L(m + 4), [0x30, 0x26]);
    boiteADroite([...A, ['G-2', 4]], L(m + 4) + 3, [0x1c, 0x18]);
    boite(LEVEE, L(m + 7, 3), 0x3c);
  };

  if (courte) {
    // ——— L'intro courte : l'air une fois, d'un bout à l'autre. Mesures 1 à 8 : les deux couplets. ———
    // Le porteur marche vers le pont : la flûte, la harpe, les cordes, une cloche tubulaire au loin.
    tapis(1, ['F', 'Dm', 'C', 'F'], 0x34, 0x2c);
    put(L(1), AUTRE, 'F-2', ins.cloche);
    flute([...A, ...A4_REPRISE], L(1), 0x2c);
    // Mesure 5, il lève les yeux ; 6 et 7, la caméra monte, et la harpe avec elle ; 8, le garçon apparaît.
    // La boîte à musique se glisse sous la flûte, et grandit : elle a pris sa place quand on est dans la pièce.
    tapis(5, ['Bb'], 0x34, 0x2c);
    [['Dm'], ['Gm', 'C']].forEach((mesure, i) => mesure.forEach((a, k) => cordes(L(6 + i, 1 + 2 * k), a, 0x34)));
    grimper(6, ['D-2', 'F-2', 'A-2', 'D-3', 'F-3', 'A-3', 'G-2', 'A#2', 'D-3', 'G-3', 'E-3', 'G-3'], 0x2c, 0x34);
    tapis(8, ['F'], 0x34, 0x2c);
    flute([...A, ...A4_VERS_B], L(5), 0x2c);
    boiteADroite([...A, ...A4_VERS_B.slice(0, 2)], L(5), [0x12, 0x2e]);
    // ——— Mesures 9 à 16 : le pont et ses trois coups de cloche, puis le titre. ———
    finale(9);
  } else {
    // ——— Mesures 1 à 4 : le crépuscule. Le tapis s'installe ; la boîte à musique, au loin, donne les premières notes de l'air. ———
    tapis(1, ['F', 'Dm', 'Bb', 'C'], 0x30, 0x2a);
    boiteADroite([...LEVEE, ...A1, ['A-2', 12]], L(1, 3), 0x20);
    flute(LEVEE, L(4, 3));

    // ——— Mesures 5 à 20 : la marche. L'air en entier, à la flûte. ———
    // Mesure 5, la cloche de la fonderie sonne si bémol : c'est l'accord de la musique, qui ne s'arrête pas pour elle.
    tapis(5, ['Bb', 'Dm', 'C', 'F'], 0x32, 0x2c, VALSE);
    flute([...A, ...A4_REPRISE], L(5), 0x2a);
    // Le second couplet : l'écho de la flûte répond à droite.
    tapis(9, ['F', 'Dm', ['Gm', 'C'], 'F'], 0x34, 0x2c);
    flute([...A, ...A4_VERS_B], L(9), 0x2c);
    echo(ins.flute, [...A, ...A4_VERS_B.slice(0, 2)], L(9), 0x10);
    // Le pont : le chœur entre, en contre-chant.
    tapis(13, ['Dm', 'Bb', 'C', 'F'], 0x32, 0x2c);
    flute([...B1, ...B2, ...B3, ...B4_REPRISE], L(13), 0x28);
    choeur([['A-2', 12], ['A#2', 12], ['G-2', 6], ['E-2', 6], ['F-2', 12]], L(13), 0x26);
    // Mesure 17, il lève les yeux vers la fenêtre : la boîte à musique revient, en écho.
    tapis(17, ['F', 'Dm', 'C', 'F'], 0x34, 0x2c, VALSE);
    flute([...A, ...A4_REPRISE], L(17), 0x2c);
    boiteADroite([...A, ['G-2', 4]], L(17) + 3, [0x14, 0x1c]);

    // ——— Mesures 21 à 32 : la montée, puis la pièce. La flûte passe l'air à la boîte à musique, sans couture. ———
    // Mesures 21 et 22, la caméra monte et la harpe grimpe avec elle ; mesure 23, le givre commence à fondre.
    cordes(L(21), 'Bb', 0x34);
    cordes(L(22), 'Dm', 0x34);
    grimper(21, ['A#1', 'D-2', 'F-2', 'A#2', 'D-3', 'F-3', 'D-2', 'F-2', 'A-2', 'D-3', 'F-3', 'A-3'], 0x2c, 0x34);
    tapis(23, [['Gm', 'C'], 'F'], 0x34, 0x2e);
    flute([...A, ...A4_REPRISE.slice(0, 2), ['.', 4]], L(21), [0x2c, 0x18]);
    boiteADroite([...A, ...A4_REPRISE], L(21), [0x20, 0x3c]);
    // La boîte à musique mène, sur un chœur très doux ; la flûte la rejoint quand le garçon apparaît (mesure 27).
    tapis(25, ['F', 'Dm', ['Gm', 'C'], 'F'], 0x36, 0x30, VALSE);
    boiteADroite([...A, ...A4_VERS_B.slice(0, 2)], L(25), 0x3c);
    choeur([['C-2', 12], ['D-2', 12]], L(25), 0x26, CHANT);
    flute([...A3, ...A4_VERS_B], L(27), [0x20, 0x28]);
    // Le pont. Mesure 31, l'étoile filante : la boîte à musique dévale l'accord de do pendant que l'air continue.
    tapis(29, ['Dm', 'Bb', 'C', 'F'], 0x34, 0x2c);
    flute([...B1, ...B2, ...B3, ...B4_REPRISE], L(29), 0x2a);
    choeur([['A-2', 12], ['A#2', 12]], L(29), 0x26);
    const etoile = ['A#3', 'G-3', 'E-3', 'C-3', 'A#2', 'G-2', 'E-2', 'C-2', 'A#1', 'G-1'];
    const chute = [0, 2, 4, 5, 6, 7, 8, 9, 10, 11];
    etoile.forEach((n, i) => put(L(RENDEZ_VOUS.etoile) + chute[i], AUTRE, n, ins.boite, 0xc, 0x34 - i * 3));
    choeur([['F-2', 12]], L(32), 0x22);

    // ——— Mesures 33 à 48 : minuit, un coup de cloche par mesure, puis le calme. L'air en entier, en fa jusqu'au bout. ———
    // Le chœur monte doucement sous la flûte ; mesure 37, le givre s'illumine : la boîte à musique double l'air ;
    // mesure 41, le pont, le plus haut ; mesure 45, le calme, le titre s'écrit.
    tapis(33, ['F', 'Dm', ['Gm', 'C'], 'F'], 0x32, 0x2c);
    flute([...A, ...A4_REPRISE], L(33), 0x32);
    choeur([['C-2', 12], ['D-2', 12], ['D-2', 8], ['E-2', 4], ['F-2', 12]], L(33), 0x28);
    tapis(37, ['Bb', 'Dm', ['Gm', 'C'], 'F'], 0x32, 0x2c, VALSE);
    flute([...A, ...A4_VERS_B], L(37), 0x34);
    boiteADroite([...A, ...A4_VERS_B.slice(0, 2)], L(37), 0x28);
    finale(41);
  }

  // ——— L'écran titre, à la suite (la mesure 49 de l'intro entière) : l'air entier, en boucle. ———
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
  // (À la première ligne de l'intro courte, tout joue : la seule case libre est pour le tempo.)
  commande(courte ? 1 : 0, 0xe, 0x01);
  // La boucle de l'écran titre peut se jouer seule (on y arrive sans l'intro) : elle donne son tempo et son filtre.
  commande(L(T), 0xe, 0x01);
  commande(L(T), 0xf, TEMPO);

  s.patterns.push(...motifs.map((p) => p.cells));
  const ordre = motifs.map((_, i) => i);
  return s.sequence(ordre, courte ? ORDRE_DU_MENU_COURT : ORDRE_DU_MENU, TEMPO).build();
}

/** L'intro courte, pour le premier lancement : l'air une fois, en trente-six secondes. */
export const sapinDeSaarburgCourt = (): ModSong => sapinDeSaarburg(true);

/** Durée de l'intro et de la boucle de l'écran titre, en secondes. */
export function dureesDuMorceau(): { intro: number; boucle: number } {
  const ligne = (2.5 * 6) / TEMPO;
  return { intro: (RENDEZ_VOUS.menu - 1) * LIGNES_PAR_MESURE * ligne, boucle: 16 * LIGNES_PAR_MESURE * ligne };
}
