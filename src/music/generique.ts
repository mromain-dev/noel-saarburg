import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import { sotb } from '../audio/mod/sotb.ts';
import {
  DEBUT_DE_LA_LISTE,
  DEBUT_DU_MONTAGE,
  DEBUT_DU_MUR_EN_LIGNES,
  LIGNES_DE_LA_BANDE,
  LIGNES_PAR_MESURE_DE_LA_BANDE,
  LIGNES_PAR_MOTIF_DE_LA_BANDE,
  MESURES_DE_LA_LISTE,
  MESURES_DES_BLOCS,
  MESURES_DU_MONTAGE,
  MOTIFS_DE_LA_BANDE,
  NOMBRE_DE_VIGNETTES,
  OUVERTURE,
  TEMPO_DE_LA_BANDE,
  VOL_EN_LIGNES,
  debutDuBloc,
  departEnLignes,
} from '../generique/musique.ts';
import { adouci } from './evasion.ts';
import { musiqueDuMur } from './mur.ts';
import { A1, A2, A3, A4_FIN, A4_REPRISE, A4_VERS_B, B1, B2, B3, B4_REPRISE, B4_TENU, LEVEE, type Note } from './noel.ts';

/**
 * La musique du générique, d'une seule pièce (src/generique/musique.ts) : la bande, puis le mur.
 * Recomposée le 20 décembre 2026, à la demande de Mathieu : la bande montait sur la musique de l'intro, faite pour d'autres
 * images ; ses silences (avant la cloche, la montée, le vœu) et minuit, creusé pour les cloches qu'on n'entendait plus,
 * faisaient des trous. Celle-ci est écrite pour le générique, mesure par mesure, et ne se tait jamais.
 *
 * La bande : « O Tannenbaum » (domaine public), le même air et les mêmes sons que l'intro, à 3/4, 80 noires par minute.
 * Chaque bloc du générique entre sur le début d'une phrase, la photo deux temps plus tard ; chaque bloc a sa couleur,
 * et l'air passe d'un bloc à l'autre comme une seule chanson :
 *
 *   l'ouverture (3 mesures)  les cordes et la harpe, la cloche tubulaire, la levée de la flûte ; l'en-tête monte ;
 *   1. la route              fa majeur : l'air à la flûte, la harpe qui monte ; son écho à la boîte à musique ;
 *   2. le relais             l'air deux fois : la flûte et son écho, la harpe qui balance ; puis la boîte à musique, le chœur dessous ;
 *   3. le chalet             « Du grünst » à la flûte, le chœur en contre-chant ; l'écho à la flûte et à la boîte à musique ;
 *   4. les étangs            la boîte à musique chante, comme sur la glace ; une étoile filante dans l'écho ;
 *   5. la plaine             ré mineur, la nuit : la flûte sur la basse profonde de Shadow of the Beast et le chœur ;
 *                            puis sol mineur, ré majeur, les timbales qui roulent : l'air monte en sol ;
 *   6. l'évasion             sol majeur : les cuivres, comme un cor, et les timbales ; puis la flûte, doublée à l'octave ;
 *   7. le parc               « Du grünst » à la boîte à musique, la flûte dessous ; l'écho à la flûte ;
 *   8. (Another World)       l'air à la flûte, le chœur qui monte ; puis la boîte à musique en écho ;
 *   9. (Lemmings)            « Du grünst » à la flûte, le chœur qui descend ; l'air à la boîte à musique ;
 *   la liste (13 mesures)    l'air en grand : les cuivres, puis la flûte sur les cuivres, puis tout le monde ; la harpe monte ;
 *   le montage (6 mesures)   le mur se monte : à chaque vignette qui se pose, une note de la harpe, puis de la boîte à musique,
 *                            à la noire, à la croche, à la double croche ; les cuivres montent d'un degré par mesure,
 *                            les timbales roulent ; la dernière vignette se pose sur ré, et le mot de la fin s'arrête sur sol.
 *
 * Puis le mur (src/music/mur.ts), écrit à la suite : son entrée naît sur ce sol ; huit secondes plus tard, l'air du jeu éclate.
 *
 * Les quatre voies de la bande (docs/composer.md : 1 et 4 à gauche, 2 et 3 à droite) :
 *   1. (gauche) les cordes, un accord par mesure, qui respirent avant le suivant ;
 *   2. (droite) la harpe, ou la basse profonde dans la plaine, ou les notes du montage ;
 *   3. (droite) l'écho, le chœur, la cloche, les timbales, les cuivres sous la flûte ;
 *   4. (gauche) le chant : la flûte de Pan, la boîte à musique, ou les cuivres.
 * Le filtre de l'Amiga reste éteint (E01) jusqu'au mur, qui l'allume.
 *
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE = 'generique';

/** Les voies. */
const CORDES = 0;
const HARPE = 1;
const AUTRE = 2;
const CHANT = 3;

const NOMS = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
/** Rang d'une note dans les trois octaves du ProTracker (C-1 vaut 0, B-3 vaut 35). */
const rang = (note: string) => NOMS.indexOf(note.slice(0, 2)) + 12 * (Number(note[2]) - 1);
function nom(r: number): string {
  if (r < 0 || r > 35) throw new Error(`Note hors des trois octaves : ${r}`);
  return NOMS[r % 12] + String(1 + Math.floor(r / 12));
}
const transposer = (notes: readonly Note[], demiTons: number): Note[] => notes.map(([n, d]) => [n === '.' ? n : nom(rang(n) + demiTons), d]);
const octave = (notes: readonly Note[], o: number) => transposer(notes, 12 * o);
/** En sol majeur : un ton plus haut. */
const enSol = (notes: readonly Note[]) => transposer(notes, 2);
/**
 * En ré mineur, le relatif de fa majeur, degré pour degré, comme « Méditation » (src/music/meditation.ts) :
 * fa devient ré, la devient fa, do devient la, mi devient do dièse (la sensible).
 */
const enRe = (notes: readonly Note[]): Note[] =>
  notes.map(([n, d]) => {
    if (n === '.') return [n, d];
    const classe = rang(n) % 12;
    return [nom(rang(n) - (classe === 9 || classe === 2 ? 4 : 3)), d];
  });
/** La boîte à musique chante une octave au-dessus de la flûte (le registre d'un peigne), si l'air y tient ; sinon à sa hauteur. */
const pourLaBoite = (notes: readonly Note[]) => (notes.every(([n]) => n === '.' || rang(n) + 12 <= 35) ? octave(notes, 1) : [...notes]);

/** Les accords de cordes : l'échantillon, et la note qui le joue. Plus haut d'un ton (D-3), l'accord monte d'un ton. */
const ACCORDS: Record<string, readonly [string, string]> = {
  F: ['F', 'C-3'],
  Dm: ['Dm', 'C-3'],
  C: ['C', 'C-3'],
  Bb: ['Bb', 'C-3'],
  Gm: ['Gm', 'C-3'],
  G: ['F', 'D-3'],
  Em: ['Dm', 'D-3'],
  D: ['C', 'D-3'],
  Am: ['Gm', 'D-3'],
  A: ['F', 'E-3'],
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
  Am: [9, 0, 4],
  A: [9, 1, 4],
};

/** Les timbales sonnent do dièse sur C-2 : on écrit le demi-ton du dessous. */
const TIMBALE: Record<string, string> = { do: 'B-1', re: 'C#2', mi: 'D#2', fa: 'E-2', sol: 'F#2', la: 'G#2' };
/** La basse profonde de Shadow of the Beast sonne la 0 sur C-2 : ré 2 s'écrit F-3, si bémol 1 C#3, la 1 C-3, sol 1 A#2. */
const PROFONDE: Record<string, string> = { Dm: 'F-3', Bb: 'C#3', A: 'C-3', Gm: 'A#2', D: 'F-3' };

/** Volume de chaque son (0 à 64). Ceux qu'utilise aussi le mur ont le sien : le morceau ne les garde qu'une fois. */
const VOLUMES = { flute: 40, harpe: 56, boite: 46, cloche: 20, choeur: 48, cordes: 40, timbale: 56, cuivres: 56, profonde: 40 };

/** La première ligne de la mesure `m` (à partir de 1), au temps `temps` (1 à 3), plus `sous` lignes. */
const L = (m: number, temps = 1, sous = 0) => (m - 1) * LIGNES_PAR_MESURE_DE_LA_BANDE + (temps - 1) * 4 + sous;

/** La bande seule (sans le mur) : ses motifs, ses sons. */
export function bandeDuGenerique(): ModSong {
  const s = new SongBuilder(TITRE);
  const ins = {
    flute: s.add(disquette('st-01/PanFlute', VOLUMES.flute, { boucle: true, avant: 3900 })),
    harpe: s.add(echantillon('harpe', VOLUMES.harpe)),
    boite: s.add(disquette('st-02/Glockenspiel', VOLUMES.boite)),
    cloche: s.add(echantillon('cloche', VOLUMES.cloche)),
    choeur: s.add(echantillon('choeur', VOLUMES.choeur)),
    timbale: s.add(disquette('st-02/Perc-Timpani', VOLUMES.timbale)),
    cuivres: s.add(adouci(disquette('st-01/HallBrass', 64, { boucle: true }), 'HallBrass adouci', VOLUMES.cuivres, 1200)),
    profonde: s.add(sotb('basse-profonde', VOLUMES.profonde)),
    cordes: {} as Record<string, number>,
  };
  for (const accord of ['F', 'Dm', 'C', 'Bb', 'Gm']) ins.cordes[accord] = s.add(echantillon(`cordes-${accord}`, VOLUMES.cordes));

  const motifs = Array.from({ length: MOTIFS_DE_LA_BANDE }, () => new PatternWriter());
  const cellule = (ligne: number, voie: number) => {
    const p = motifs[Math.floor(ligne / LIGNES_PAR_MOTIF_DE_LA_BANDE)];
    if (!p || ligne < 0 || ligne >= LIGNES_DE_LA_BANDE) throw new Error(`Ligne hors de la bande : ${ligne}`);
    return { p, r: ligne % LIGNES_PAR_MOTIF_DE_LA_BANDE, c: p.cells[ligne % LIGNES_PAR_MOTIF_DE_LA_BANDE][voie] };
  };
  const put = (ligne: number, voie: number, note: string | null, inst: number, effet = 0, param = 0) => {
    const { p, r, c } = cellule(ligne, voie);
    const ou = `ligne ${ligne} (mesure ${Math.floor(ligne / 12) + 1}), voie ${voie + 1}`;
    if (note && c.period) throw new Error(`Deux notes à la ${ou}`);
    if ((effet || param) && (c.effect || c.param)) throw new Error(`Deux effets à la ${ou}`);
    p.put(r, voie, note, inst, effet, param);
  };
  const couper = (ligne: number, voie: number) => put(ligne, voie, null, 0, 0xc, 0);
  /** Un effet de nuance, seulement si la case est libre. */
  const nuance = (ligne: number, voie: number, effet: number, param: number) => {
    if (ligne < 0 || ligne >= LIGNES_DE_LA_BANDE) return;
    const { p, r, c } = cellule(ligne, voie);
    if (!c.period && !c.effect && !c.param) p.put(r, voie, null, 0, effet, param);
  };

  // ——— Les commandes, réservées avant tout : le tempo et le filtre éteint au début ; le bout de la bande (D00). ———
  put(0, CHANT, null, 0, 0xf, TEMPO_DE_LA_BANDE);
  put(0, AUTRE, null, 0, 0xe, 0x01);
  put(LIGNES_DE_LA_BANDE - 1, CORDES, null, 0, 0xd, 0);

  /**
   * Une mélodie à partir de la ligne `depart` ; un silence coupe la note. Sur les notes longues, le vibrato n'arrive qu'à
   * la quatrième ligne, puis la note retombe un peu (effet 6) ; ou elle s'efface (EB1 toutes les deux lignes).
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
  const flute = (notes: readonly Note[], depart: number, volume = 0x2c) => chanter(CHANT, ins.flute, notes, depart, volume, { vibrato: 0x24 });
  const boite = (notes: readonly Note[], depart: number, volume = 0x3c, voie = CHANT) => chanter(voie, ins.boite, pourLaBoite(notes), depart, volume);
  /** Les cuivres, comme un cor : écrits comme la flûte, ils sonnent une octave plus bas. */
  const cor = (notes: readonly Note[], depart: number, volume = 0x34, voie = CHANT) => chanter(voie, ins.cuivres, notes, depart, volume, { vibrato: 0x34 });
  /** L'écho fait main : la même mélodie, plus douce et sans vibrato, trois lignes plus tard, de l'autre côté. */
  const echo = (inst: number, notes: readonly Note[], depart: number, volume: number) => chanter(AUTRE, inst, notes, depart + 3, volume);
  /** Le chœur, des notes tenues qui s'effacent (il sonne fa 3 sur F-2 : rester entre C-2 et G-2). */
  const choeur = (notes: readonly Note[], depart: number, volume = 0x2c, voie = AUTRE) => chanter(voie, ins.choeur, notes, depart, volume, { effacer: true });

  /** Un accord de cordes, qui respire avant (A02 sur les deux lignes d'avant). */
  const cordes = (ligne: number, accord: string, volume: number) => {
    const [son, note] = ACCORDS[accord];
    put(ligne, CORDES, note, ins.cordes[son], 0xc, volume);
    nuance(ligne - 2, CORDES, 0xa, 0x02);
    nuance(ligne - 1, CORDES, 0xa, 0x02);
  };
  const nappe = (m: number, accords: readonly string[], volume: number) => accords.forEach((a, i) => cordes(L(m + i), a, volume));

  /** Un accord égrené sur une mesure : pour chaque pas, le degré (0, 1, 2) et l'octave ; `base`, l'octave de la fondamentale. */
  const egrener = (voie: number, inst: number, m: number, accord: string, forme: readonly (readonly [number, number] | null)[], volume: number, base = 2, pas = 2) => {
    const [f] = TONS[accord];
    const racine = f + 12 * (base - 1);
    forme.forEach((degre, i) => {
      if (!degre) return;
      const [d, o] = degre;
      let r = racine + ((TONS[accord][d] - f + 12) % 12) + 12 * o;
      if (r > 35) r -= 12;
      put(L(m) + i * pas, voie, nom(r), inst, 0xc, volume);
    });
  };
  /** La harpe en croches : fondamentale, tierce, quinte, octave, quinte, tierce. */
  const MONTANTE: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 0], [1, 0]];
  /** La harpe qui balance : la fondamentale en bas, puis la quinte et la tierce. */
  const VALSE: readonly (readonly [number, number])[] = [[0, -1], [2, 0], [1, 1], [2, 0], [1, 1], [2, 0]];
  /** En noires, lentement. */
  const NOIRES: readonly (readonly [number, number])[] = [[0, 0], [2, 0], [1, 1]];
  const harpe = (m: number, accords: readonly string[], volume: number, forme = MONTANTE) =>
    accords.forEach((a, i) => egrener(HARPE, ins.harpe, m + i, a, forme, volume));

  // ——— L'ouverture : la neige seule, puis l'en-tête. Les cordes et la harpe, la cloche au loin, la levée de la flûte. ———
  nappe(1, ['F', 'Bb', 'C'], 0x28);
  put(L(1), AUTRE, 'F-2', ins.cloche);
  egrener(HARPE, ins.harpe, 1, 'F', NOIRES, 0x24, 2, 4);
  egrener(HARPE, ins.harpe, 2, 'Bb', NOIRES, 0x26, 1, 4);
  egrener(HARPE, ins.harpe, 3, 'C', MONTANTE, 0x28, 2);
  choeur([['D-2', 12], ['E-2', 12]], L(2), 0x1c);
  flute(LEVEE, L(3, 3), 0x28);

  const debut = (i: number) => debutDuBloc(i);
  const phrase = (m: number) => m + 4;

  // ——— 1. La route (Lotus) : l'air à la flûte ; son écho à la boîte à musique. ———
  {
    const m = debut(0);
    flute([...A1, ...A2, ...A3, ...A4_FIN], L(m));
    nappe(m, ['F', 'Dm', 'C', 'F'], 0x30);
    harpe(m, ['F', 'Dm', 'C', 'F'], 0x2a);
    put(L(m), AUTRE, 'F-2', ins.cloche);
    // L'écho : « wie treu sind deine Blätter », à la boîte à musique ; la levée du bloc suivant.
    const e = phrase(m);
    boite([...A3, ...A4_REPRISE], L(e), 0x36);
    cordes(L(e), 'Gm', 0x2c);
    cordes(L(e, 3), 'C', 0x2c);
    cordes(L(e + 1), 'F', 0x2c);
    harpe(e, ['C', 'F'], 0x26, VALSE);
    choeur([['E-2', 12], ['F-2', 12]], L(e), 0x1c);
  }

  // ——— 2. Le relais (Les Voyageurs du Temps) : l'air, la flûte et son écho ; puis la boîte à musique, le chœur dessous. ———
  {
    const m = debut(1);
    const premiere = [...A1, ...A2, ...A3, ...A4_REPRISE];
    flute(premiere, L(m));
    echo(ins.flute, premiere.slice(0, -1), L(m), 0x10);
    nappe(m, ['F', 'Dm', 'C', 'F'], 0x32);
    harpe(m, ['F', 'Dm', 'C', 'F'], 0x2a, VALSE);
    const m2 = phrase(m);
    flute([...A1, ...A2, ...A3, ...A4_VERS_B], L(m2), 0x28);
    boite([...A1, ...A2, ...A3], L(m2) + 3, 0x1e, AUTRE);
    cordes(L(m2), 'F', 0x32);
    cordes(L(m2 + 1), 'Dm', 0x32);
    cordes(L(m2 + 2), 'Gm', 0x32);
    cordes(L(m2 + 2, 3), 'C', 0x32);
    cordes(L(m2 + 3), 'F', 0x32);
    harpe(m2, ['F', 'Dm', 'Gm', 'F'], 0x2a);
  }

  // ——— 3. Le chalet (Dune) : « Du grünst » à la flûte, le chœur en contre-chant ; l'écho à la flûte et à la boîte à musique. ———
  {
    const m = debut(2);
    flute([...B1, ...B2, ...B3, ...B4_TENU], L(m), 0x2a);
    choeur([['A-2', 12], ['A#2', 12], ['G-2', 6], ['E-2', 6], ['F-2', 12]], L(m), 0x2e);
    nappe(m, ['Dm', 'Bb', 'C', 'Bb'], 0x34);
    harpe(m, ['Dm', 'Bb', 'C', 'Bb'], 0x2c);
    const e = phrase(m);
    const fin = [...A3, ...A4_REPRISE];
    flute(fin, L(e), 0x2a);
    echo(ins.boite, octave(fin.slice(0, -1), 1), L(e), 0x1c);
    cordes(L(e), 'Gm', 0x30);
    cordes(L(e, 3), 'C', 0x30);
    cordes(L(e + 1), 'F', 0x30);
    harpe(e, ['C', 'F'], 0x28, VALSE);
  }

  // ——— 4. Les étangs (Spindizzy Worlds) : la boîte à musique chante, la harpe balance ; une étoile filante dans l'écho. ———
  {
    const m = debut(3);
    boite([...A1, ...A2, ...A3, ...A4_FIN], L(m), 0x3c);
    choeur([['C-2', 12], ['D-2', 12], ['E-2', 12], ['F-2', 12]], L(m), 0x24);
    nappe(m, ['F', 'Dm', 'C', 'F'], 0x28);
    harpe(m, ['F', 'Dm', 'C', 'F'], 0x28, VALSE);
    const e = phrase(m);
    flute([...A3, ...A4_REPRISE], L(e), 0x2a);
    // L'étoile filante : une pluie de notes de la boîte à musique, de plus en plus vite et de plus en plus douce.
    const etoile = ['A#3', 'G-3', 'E-3', 'C-3', 'A#2', 'G-2', 'E-2', 'C-2'];
    const chute = [0, 2, 4, 5, 6, 7, 8, 9];
    etoile.forEach((n, i) => put(L(e) + chute[i], AUTRE, n, ins.boite, 0xc, 0x30 - i * 4));
    cordes(L(e), 'C', 0x2c);
    cordes(L(e + 1), 'F', 0x2c);
    harpe(e, ['C', 'F'], 0x26);
    choeur([['F-2', 12]], L(e + 1), 0x1c);
  }

  // ——— 5. La plaine (Shadow of the Beast) : ré mineur, la nuit ; puis l'air monte en sol. ———
  {
    const m = debut(4);
    flute(enRe([...A1, ...A2, ...A3, ...A4_FIN]), L(m), 0x2c);
    nappe(m, ['Dm', 'Bb', 'A', 'Dm'], 0x2c);
    // La basse profonde de Shadow of the Beast, une par mesure, à la place de la harpe ; le chœur, sourd.
    ['Dm', 'Bb', 'A', 'Dm'].forEach((a, i) => put(L(m + i), HARPE, PROFONDE[a], ins.profonde, 0xc, 0x3c));
    choeur([['D-2', 12], ['D-2', 12], ['C#2', 12], ['D-2', 12]], L(m), 0x26);
    // Sol mineur, puis ré majeur : les timbales roulent, de plus en plus fort, et la levée part en sol.
    const e = phrase(m);
    cordes(L(e), 'Gm', 0x30);
    cordes(L(e + 1), 'D', 0x38);
    put(L(e), HARPE, PROFONDE.Gm, ins.profonde, 0xc, 0x38);
    put(L(e + 1), HARPE, PROFONDE.D, ins.profonde, 0xc, 0x3c);
    flute([['A#2', 8], ['A-2', 4], ['F#2', 8]], L(e), 0x2c);
    cor([['D-2', 4]], L(e + 1, 3), 0x30);
    const roulement = [0, 4, 8, 12, 14, 16, 18, 20, 21, 22, 23];
    roulement.forEach((d, k) => {
      const volume = 0x18 + Math.round((d / 23) * 0x24) - (d % 4 ? 0x08 : 0);
      put(L(e) + d, AUTRE, k % 2 ? TIMBALE.re : TIMBALE.sol, ins.timbale, 0xc, volume);
    });
  }

  // ——— 6. L'évasion (Turrican 2) : sol majeur, les cuivres et les timbales ; puis la flûte, doublée à l'octave. ———
  {
    const m = debut(5);
    cor(enSol([...A1, ...A2, ...A3, ...A4_REPRISE]), L(m), 0x36);
    nappe(m, ['G', 'Em', 'D', 'G'], 0x34);
    harpe(m, ['G', 'Em', 'D', 'G'], 0x2e);
    [TIMBALE.sol, TIMBALE.sol, TIMBALE.re, TIMBALE.sol].forEach((n, i) => put(L(m + i), AUTRE, n, ins.timbale, 0xc, 0x34));
    const m2 = phrase(m);
    const haut = enSol([...A1, ...A2, ...A3, ...A4_VERS_B]);
    flute(haut, L(m2), 0x34);
    cor(haut.slice(0, -1), L(m2), 0x26, AUTRE);
    cordes(L(m2), 'G', 0x36);
    cordes(L(m2 + 1), 'Em', 0x36);
    cordes(L(m2 + 2), 'Am', 0x36);
    cordes(L(m2 + 2, 3), 'D', 0x36);
    cordes(L(m2 + 3), 'G', 0x36);
    harpe(m2, ['G', 'Em', 'Am', 'G'], 0x2e, VALSE);
    couper(L(m2 + 3, 3), AUTRE);
  }

  // ——— 7. Le parc (Dyna Blaster) : « Du grünst » à la boîte à musique, la flûte dessous ; l'écho à la flûte. ———
  {
    const m = debut(6);
    boite(enSol([...B1, ...B2, ...B3, ...B4_TENU]), L(m), 0x3a);
    chanter(AUTRE, ins.flute, [['G-1', 12], ['G-1', 12], ['F#1', 12], ['E-1', 12]], L(m), 0x22, { vibrato: 0x24 });
    nappe(m, ['Em', 'C', 'D', 'C'], 0x32);
    harpe(m, ['Em', 'C', 'D', 'C'], 0x2a, VALSE);
    const e = phrase(m);
    const fin = enSol([...A3, ...A4_REPRISE]);
    flute(fin, L(e), 0x2e);
    echo(ins.boite, pourLaBoite(fin.slice(0, -1)), L(e), 0x1c);
    cordes(L(e), 'Am', 0x30);
    cordes(L(e, 3), 'D', 0x30);
    cordes(L(e + 1), 'G', 0x30);
    harpe(e, ['D', 'G'], 0x2a);
  }

  // ——— 8. Another World : l'air à la flûte, le chœur qui monte ; puis la flûte et la boîte à musique en écho. ———
  {
    const m = debut(7);
    flute(enSol([...A1, ...A2, ...A3, ...A4_REPRISE]), L(m), 0x2e);
    choeur([['D-2', 12], ['E-2', 12], ['F#2', 12], ['G-2', 12]], L(m), 0x2c);
    nappe(m, ['G', 'Em', 'D', 'G'], 0x32);
    harpe(m, ['G', 'Em', 'D', 'G'], 0x2c);
    const m2 = phrase(m);
    const seconde = enSol([...A1, ...A2, ...A3, ...A4_VERS_B]);
    flute(seconde, L(m2), 0x2c);
    echo(ins.boite, pourLaBoite(seconde.slice(0, -1)), L(m2), 0x1e);
    cordes(L(m2), 'G', 0x32);
    cordes(L(m2 + 1), 'Em', 0x32);
    cordes(L(m2 + 2), 'Am', 0x32);
    cordes(L(m2 + 2, 3), 'D', 0x32);
    cordes(L(m2 + 3), 'G', 0x32);
    harpe(m2, ['G', 'Em', 'Am', 'G'], 0x2c, VALSE);
  }

  // ——— 9. Lemmings : « Du grünst » à la flûte, le chœur qui descend ; l'air à la boîte à musique, la levée de la liste. ———
  {
    const m = debut(8);
    flute(enSol([...B1, ...B2, ...B3, ...B4_REPRISE]), L(m), 0x2c);
    choeur([['G-2', 12], ['G-2', 12], ['F#2', 12], ['F#2', 4], ['G-2', 8]], L(m), 0x2a);
    nappe(m, ['Em', 'C', 'D'], 0x34);
    cordes(L(m + 3), 'D', 0x34);
    cordes(L(m + 3, 2), 'G', 0x34);
    harpe(m, ['Em', 'C', 'D', 'G'], 0x2c);
    const m2 = phrase(m);
    boite(enSol([...A1, ...A2, ...A3, ...A4_REPRISE]), L(m2), 0x3c);
    chanter(AUTRE, ins.flute, [['B-1', 12], ['B-1', 12], ['A-1', 12], ['G-1', 8], ['.', 4]], L(m2), 0x22, { vibrato: 0x24 });
    nappe(m2, ['G', 'Em', 'D', 'G'], 0x32);
    harpe(m2, ['G', 'Em', 'D', 'G'], 0x2c, VALSE);
  }

  // ——— La liste des jeux : l'air en grand. Les cuivres ; puis la flûte sur les cuivres ; puis tout le monde. ———
  {
    const m = DEBUT_DE_LA_LISTE;
    cor(enSol([...A1, ...A2, ...A3, ...A4_VERS_B]), L(m), 0x38);
    choeur([['D-2', 12], ['E-2', 12], ['F#2', 12], ['G-2', 12]], L(m), 0x2c);
    nappe(m, ['G', 'Em', 'D', 'G'], 0x36);
    harpe(m, ['G', 'Em', 'D', 'G'], 0x2e);
    // « Du grünst » : la flûte en haut, les cuivres dessous, en notes tenues.
    const b = m + 4;
    flute(enSol([...B1, ...B2, ...B3, ...B4_REPRISE]), L(b), 0x36);
    cor([['G-2', 12], ['G-2', 12], ['F#2', 12], ['F#2', 4], ['G-2', 8]], L(b), 0x2a, AUTRE);
    nappe(b, ['Em', 'C', 'D'], 0x38);
    cordes(L(b + 3), 'D', 0x38);
    cordes(L(b + 3, 2), 'G', 0x38);
    harpe(b, ['Em', 'C', 'D', 'G'], 0x2e, VALSE);
    // L'air une dernière fois : la flûte, et les cuivres à l'octave dessous ; les timbales sur chaque mesure.
    const a = b + 4;
    const derniere = enSol([...A1, ...A2, ...A3, ...A4_FIN]);
    flute(derniere, L(a), 0x3c);
    cor(derniere, L(a), 0x2e, AUTRE);
    nappe(a, ['G', 'Em', 'Am'], 0x3c);
    cordes(L(a + 2, 3), 'D', 0x3c);
    cordes(L(a + 3), 'G', 0x3c);
    harpe(a, ['G', 'Em', 'Am', 'G'], 0x30);
    // La dernière mesure de la liste : sol tenu ; la harpe monte d'un trait ; une timbale roule, doucement, vers le montage.
    const f = a + 4;
    if (f !== DEBUT_DE_LA_LISTE + MESURES_DE_LA_LISTE - 1) throw new Error('La liste fait treize mesures');
    cordes(L(f), 'G', 0x30);
    ['G-1', 'B-1', 'D-2', 'G-2', 'B-2', 'D-3', 'G-3', 'B-3'].forEach((n, k) => put(L(f) + k, HARPE, n, ins.harpe, 0xc, 0x20 + 3 * k));
    put(L(f) + 9, HARPE, 'D-3', ins.harpe, 0xc, 0x1c);
    [0, 4, 8, 10].forEach((d, k) => put(L(f) + d, AUTRE, TIMBALE.sol, ins.timbale, 0xc, 0x18 + 4 * k));
    chanter(CHANT, ins.cuivres, [['D-2', 12]], L(f), 0x24, { vibrato: 0x34 });
  }

  // ——— Le montage du mur : une note à chaque vignette qui se pose ; les cuivres montent ; les timbales roulent. ———
  {
    const m = DEBUT_DU_MONTAGE;
    if (MESURES_DU_MONTAGE !== 6) throw new Error('Le montage fait six mesures');
    const accords = ['C', 'Am', 'Em', 'C', 'D', 'D'];
    [0x2c, 0x30, 0x34, 0x38, 0x3c, 0x34].forEach((v, i) => cordes(L(m + i), accords[i], v));
    // Les cuivres, un degré par mesure : sol, la, si, do, ré, puis mi et fa dièse ; le sol arrive avec le mur.
    const montee: Note[] = [['G-2', 12], ['A-2', 12], ['B-2', 12], ['C-3', 12], ['D-3', 12], ['E-3', 8], ['F#3', 4]];
    let l = L(m);
    montee.forEach(([n, d], k) => {
      put(l, CHANT, n, ins.cuivres, 0xc, Math.min(0x2c, 0x24 + 2 * k));
      for (let j = 3; j < d; j++) put(l + j, CHANT, null, 0, j === 3 ? 0x4 : 0x6, j === 3 ? 0x34 : j % 3 === 0 ? 0x01 : 0);
      l += d;
    });
    // Une note par vignette posée : la harpe, puis la boîte à musique dans l'aigu. Dans chaque mesure, des élans de quatre notes
    // qui montent sur l'accord, chacun partant une note plus haut que le précédent ; et chaque mesure part plus haut.
    const debutDuMur = L(m) + DEBUT_DU_MUR_EN_LIGNES;
    const poses = Array.from({ length: NOMBRE_DE_VIGNETTES }, (_, k) => debutDuMur + departEnLignes(k) + VOL_EN_LIGNES);
    /** Le plus bas de chaque élan : la harpe sonne une octave sous ce qu'on écrit ; la boîte à musique, do 5 sur C-2. */
    const DEPARTS = [12, 14, 16, 7, 9, 12];
    const dansLaMesure = new Map<number, number>();
    poses.forEach((ligne, k) => {
      const i = Math.floor((ligne - L(m)) / LIGNES_PAR_MESURE_DE_LA_BANDE);
      const q = dansLaMesure.get(i) ?? 0;
      dansLaMesure.set(i, q + 1);
      const tons = TONS[accords[i]];
      const notes: number[] = [];
      for (let r = 0; r <= 35; r++) if (tons.includes(r % 12)) notes.push(r);
      const premier = notes.findIndex((r) => r >= DEPARTS[i]);
      const r = notes[Math.min(notes.length - 1, premier + Math.floor(q / 4) + (q % 4))];
      const aigu = i >= 3;
      const volume = Math.min(0x40, 0x22 + Math.round((k / (NOMBRE_DE_VIGNETTES - 1)) * 0x1e));
      put(ligne, HARPE, nom(r), aigu ? ins.boite : ins.harpe, 0xc, aigu ? volume - 4 : volume);
    });
    // Les timbales : une par mesure, puis en croches sur ré, et un roulement qui s'éteint sous la dernière vignette.
    ['do', 'la', 'mi', 'do'].forEach((t, i) => put(L(m + i), AUTRE, TIMBALE[t], ins.timbale, 0xc, 0x24 + 4 * i));
    for (let d = 0; d < 12; d += 2) put(L(m + 4) + d, AUTRE, d % 4 ? TIMBALE.la : TIMBALE.re, ins.timbale, 0xc, 0x2c + d);
    for (let d = 0; d < 11; d++) put(L(m + 5) + d, AUTRE, d % 2 ? TIMBALE.la : TIMBALE.re, ins.timbale, 0xc, 0x3c - 2 * d);
  }

  s.patterns.push(...motifs.map((p) => p.cells));
  s.order = motifs.map((_, i) => i);
  s.restart = 0;
  return s.build();
}

/** Deux sons pareils (même nom, même volume, mêmes échantillons) : le même. */
function memeSon(a: ModSong['samples'][number], b: ModSong['samples'][number]): boolean {
  if (a.name !== b.name || a.volume !== b.volume || a.loopStart !== b.loopStart || a.loopLength !== b.loopLength || a.data.length !== b.data.length) return false;
  for (let i = 0; i < a.data.length; i++) if (a.data[i] !== b.data[i]) return false;
  return true;
}

/**
 * Le morceau du générique : la bande, puis le mur, à la suite, dans un seul module. Les sons communs aux deux ne sont gardés
 * qu'une fois. Au bout, le morceau reprend au début de la boucle du mur.
 */
export function musiqueDuGenerique(): ModSong {
  const bande = bandeDuGenerique();
  const mur = musiqueDuMur();
  const samples = [...bande.samples];
  const renvoi = mur.samples.map((son) => {
    const k = samples.findIndex((t) => memeSon(t, son));
    if (k >= 0) return k + 1;
    samples.push(son);
    return samples.length;
  });
  if (samples.length > 31) throw new Error(`Trop de sons : ${samples.length}`);
  const decale = bande.patterns.length;
  return {
    title: TITRE,
    samples,
    patterns: [...bande.patterns, ...mur.patterns.map((p) => p.map((rangee) => rangee.map((c) => ({ ...c, sample: c.sample ? renvoi[c.sample - 1] : 0 }))))],
    order: [...bande.order, ...mur.order.map((o) => o + decale)],
    restart: bande.order.length + mur.restart,
  };
}

/** Les mesures où chaque partie de la bande commence (pour les tests et l'écoute). */
export const PARTIES_DE_LA_BANDE = {
  ouverture: 1,
  blocs: MESURES_DES_BLOCS.map((_, i) => debutDuBloc(i)),
  liste: DEBUT_DE_LA_LISTE,
  montage: DEBUT_DU_MONTAGE,
} as const;
export { OUVERTURE };
