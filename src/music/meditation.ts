import type { ModSong } from '../audio/mod/format.ts';
import { PatternWriter, SongBuilder } from '../audio/mod/builder.ts';
import { ROWS } from '../audio/mod/format.ts';
import { echantillon } from '../audio/mod/echantillons.ts';

/**
 * « Méditation » : la musique de l'écran « Guru Meditation » (la défaite). Un piano seul, lent, mélancolique.
 * L'air de l'intro, « O Tannenbaum » (domaine public), passe en ré mineur, le relatif de fa majeur :
 * chaque degré garde sa place (fa devient ré, la devient fa, do devient la, mi devient do dièse, la sensible).
 * On le reconnaît, mais il a perdu sa lumière. Rien ne l'explique : ça s'entend.
 *
 * À 3/4, 60 noires par minute : une noire vaut 4 lignes, une mesure 12 (3 s). 18 mesures (54 s), en boucle.
 *
 *   mesures  1 et  2  la main gauche seule, en ré mineur ; la levée (la) à la fin de la deuxième ;
 *   mesures  3 à  6  l'air ;
 *   mesures  7 à 10  l'air encore, un peu plus fort ; le si bémol devient fa majeur, une éclaircie ; la levée monte au pont ;
 *   mesures 11 à 14  le pont, « Du grünst nicht nur zur Sommerzeit », le plus haut et le plus fort ;
 *   mesures 15 à 18  l'air une dernière fois, plus doux, comme un souvenir ; il finit sur ré, tenu,
 *                    et la main gauche repart seule : la boucle.
 *
 * Les quatre voies (docs/composer.md : deux à gauche, deux à droite) :
 *   1. (gauche) la basse, en octaves, une note par accord ;
 *   2. et 3. (droite) l'accompagnement égrené en croches, une note sur deux : chaque note sonne encore quand la suivante
 *      tombe, comme avec la pédale ;
 *   4. (gauche) la mélodie.
 * Le filtre de l'Amiga est allumé (E00) : un passe-bas à 3,3 kHz, un piano feutré.
 *
 * Instruments : le piano droit de VSCO 2 CE (CC0), en 8 bits par `npm run sons` : le grave, en octaves (C-2 sonne do 2
 * et do 1), le médium (C-2 sonne do 4) et l'aigu (C-2 sonne do 5). Tous accordés sur C-2 : un son doux, sans souffle aigu.
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE = 'meditation';

/** 60 noires par minute (à la vitesse 6 : une ligne dure 0,25 s). */
export const TEMPO = 60;
export const LIGNES_PAR_MESURE = 12;
export const MESURES = 18;
/** La durée de la boucle, en secondes. */
export const DUREE = (MESURES * LIGNES_PAR_MESURE * 2.5 * 6) / TEMPO;

/** Une note : la note écrite (ou « . » pour un silence) et sa durée en lignes. */
type Note = readonly [string, number];

// La mélodie, mesure par mesure, écrite pour le piano aigu (D-2 sonne ré 5).
const LEVEE: readonly Note[] = [['A-1', 4]];
const A1: readonly Note[] = [['D-2', 3], ['D-2', 1], ['D-2', 6], ['E-2', 2]];
const A2: readonly Note[] = [['F-2', 3], ['F-2', 1], ['F-2', 6], ['F-2', 2]];
const A3: readonly Note[] = [['E-2', 2], ['F-2', 2], ['G-2', 4], ['C#2', 4]];
const A4_REPRISE: readonly Note[] = [['E-2', 4], ['D-2', 4], ['A-1', 4]];
const A4_VERS_B: readonly Note[] = [['E-2', 4], ['D-2', 4], ['A-2', 4]];
const A4_FIN: readonly Note[] = [['E-2', 4], ['D-2', 8]];
const B1: readonly Note[] = [['A-2', 3], ['F-2', 1], ['A#2', 6], ['A-2', 2]];
const B2: readonly Note[] = [['A-2', 3], ['G-2', 1], ['G-2', 6], ['G-2', 2]];
const B3: readonly Note[] = [['G-2', 3], ['E-2', 1], ['A-2', 6], ['G-2', 2]];
const B4_REPRISE: readonly Note[] = [['G-2', 3], ['F-2', 1], ['F-2', 4], ['A-1', 4]];

const NOMS = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
/** Une note écrite d'après son rang (C-1 vaut 0, B-3 vaut 35). */
function nom(r: number): string {
  if (r < 0 || r > 35) throw new Error(`Note hors des trois octaves : ${r}`);
  return NOMS[r % 12] + String(1 + Math.floor(r / 12));
}

/**
 * Les accords, en notes réelles : la fondamentale (rang dans les trois octaves, do 1 = 0 pour le piano grave), puis
 * les intervalles de la tierce, de la quinte et, s'il y en a une, de la septième.
 */
const ACCORDS: Record<string, { racine: number; tons: readonly number[] }> = {
  Dm: { racine: 2, tons: [3, 7] },
  Bb: { racine: -2, tons: [4, 7] },
  Gm: { racine: -5, tons: [3, 7] },
  A: { racine: -3, tons: [4, 7] },
  A7: { racine: -3, tons: [4, 7, 10] },
  F: { racine: 5, tons: [4, 7] },
};

/** Les voies. */
const BASSE = 0;
const EGRENE = [1, 2] as const;
const CHANT = 3;

/** La première ligne de la mesure `m` (à partir de 1), au temps `temps` (1 à 3), plus `sous` lignes. */
const L = (m: number, temps = 1, sous = 0) => (m - 1) * LIGNES_PAR_MESURE + (temps - 1) * 4 + sous;

/** Volume de chaque instrument (0 à 64) ; les nuances se donnent note par note (effet C). */
const VOLUMES = { grave: 48, piano: 40, aigu: 48 };

/**
 * L'harmonie, mesure par mesure : un accord, ou deux (le second au temps donné).
 * Le si bémol de la deuxième mesure de l'air devient fa majeur la seconde fois : une éclaircie.
 */
const HARMONIE: Record<number, readonly (readonly [string, number])[]> = {
  1: [['Dm', 1]],
  2: [['Dm', 1]],
  3: [['Dm', 1]],
  4: [['Bb', 1]],
  5: [['Gm', 1], ['A', 3]],
  6: [['A', 1], ['Dm', 2]],
  7: [['Dm', 1]],
  8: [['F', 1]],
  9: [['Gm', 1], ['A', 3]],
  10: [['A', 1], ['Dm', 2]],
  11: [['Bb', 1]],
  12: [['Gm', 1]],
  13: [['A7', 1]],
  // Le sol de la mélodie, sur ré mineur, se pose sur fa : un soupir.
  14: [['Dm', 1]],
  15: [['Dm', 1]],
  16: [['Bb', 1]],
  17: [['Gm', 1], ['A', 3]],
  18: [['A', 1], ['Dm', 2]],
};

export function meditation(): ModSong {
  const s = new SongBuilder(TITRE);
  const ins = {
    grave: s.add(echantillon('piano-grave', VOLUMES.grave)),
    piano: s.add(echantillon('piano', VOLUMES.piano)),
    aigu: s.add(echantillon('piano-aigu', VOLUMES.aigu)),
  };

  const lignes = MESURES * LIGNES_PAR_MESURE;
  const motifs = Array.from({ length: Math.ceil(lignes / ROWS) }, () => new PatternWriter());
  const put = (ligne: number, voie: number, note: string | null, inst: number, effet = 0, param = 0) => {
    const p = motifs[Math.floor(ligne / ROWS)];
    if (!p || ligne >= lignes) throw new Error(`Ligne hors du morceau : ${ligne}`);
    const c = p.cells[ligne % ROWS][voie];
    if (note && c.period) throw new Error(`Deux notes à la ligne ${ligne}, voie ${voie + 1}`);
    if ((effet || param) && (c.effect || c.param)) throw new Error(`Deux effets à la ligne ${ligne}, voie ${voie + 1}`);
    p.put(ligne % ROWS, voie, note, inst, effet, param);
  };

  /** La mélodie, à partir de la ligne `depart` ; le premier temps de chaque mesure un peu plus appuyé. */
  const chanter = (notes: readonly Note[], depart: number, volume: number) => {
    let l = depart;
    for (const [note, duree] of notes) {
      if (note === '.') put(l, CHANT, null, 0, 0xc, 0);
      else put(l, CHANT, note, ins.aigu, 0xc, Math.min(0x40, volume + (l % LIGNES_PAR_MESURE === 0 ? 4 : 0)));
      l += duree;
    }
  };

  /**
   * L'accompagnement d'une mesure, en croches, sur les voies 2 et 3 tour à tour. Sur chaque croche (0 à 5) :
   * rien sur la première (la basse sonne), puis la quinte, la fondamentale, la tierce, la quinte (ou la septième) et la tierce,
   * une octave au-dessus de la fondamentale. Le rang est compté pour le piano médium (C-1 sonne do 3).
   */
  const egrener = (m: number, volume: number) => {
    const accords = HARMONIE[m];
    for (let k = 1; k < 6; k++) {
      const ligne = L(m) + 2 * k;
      // L'accord de cette croche : le dernier qui a commencé.
      const [nomAccord] = [...accords].reverse().find(([, temps]) => L(m, temps) <= ligne)!;
      const a = ACCORDS[nomAccord];
      // La fondamentale du grave (do 1 = 0) ramenée au médium (do 3 = 0), entre fa 2 et mi 3.
      let r = a.racine;
      while (r < 5 - 12) r += 12;
      while (r > 4) r -= 12;
      const septieme = a.tons[2];
      const degres = [0, a.tons[1], 12, 12 + a.tons[0], 12 + (septieme ?? a.tons[1]), 12 + a.tons[0]];
      put(ligne, EGRENE[k % 2], nom(r + degres[k]), ins.piano, 0xc, volume - (k === 1 ? 0 : 2));
    }
  };

  /** La basse du piano : la fondamentale de chaque accord, quand il commence. */
  const basse = (m: number, volume: number) => {
    for (const [nomAccord, temps] of HARMONIE[m]) {
      let r = ACCORDS[nomAccord].racine + 12;
      if (r > 17) r -= 12;
      put(L(m, temps), BASSE, nom(r), ins.grave, 0xc, volume);
    }
  };

  // ——— Mesures 1 et 2 : la main gauche seule ; la levée. ———
  for (const m of [1, 2]) {
    basse(m, 0x38);
    egrener(m, 0x1c);
  }
  chanter(LEVEE, L(2, 3), 0x24);

  // ——— Mesures 3 à 10 : l'air, deux fois. ———
  chanter([...A1, ...A2, ...A3, ...A4_REPRISE], L(3), 0x26);
  chanter([...A1, ...A2, ...A3, ...A4_VERS_B], L(7), 0x2a);
  for (let m = 3; m <= 10; m++) {
    basse(m, 0x40);
    egrener(m, m < 7 ? 0x20 : 0x22);
  }

  // ——— Mesures 11 à 14 : le pont, le plus haut et le plus fort. ———
  chanter([...B1, ...B2, ...B3, ...B4_REPRISE], L(11), 0x2e);
  for (let m = 11; m <= 14; m++) {
    basse(m, 0x40);
    egrener(m, 0x24);
  }

  // ——— Mesures 15 à 18 : l'air une dernière fois, plus doux ; le ré final sonne encore quand la boucle repart. ———
  chanter([...A1, ...A2, ...A3, ...A4_FIN], L(15), 0x24);
  for (let m = 15; m <= 18; m++) {
    basse(m, 0x36);
    egrener(m, 0x1c);
  }

  // ——— Les commandes : le filtre de l'Amiga allumé (un piano feutré), la fin de la boucle. ———
  /** Une commande sur la première voie dont l'effet est libre à cette ligne. */
  const commande = (ligne: number, effet: number, param: number) => {
    const p = motifs[Math.floor(ligne / ROWS)];
    const r = ligne % ROWS;
    const v = p.cells[r].findIndex((c) => !c.effect && !c.param);
    if (v < 0) throw new Error(`Aucune voie libre pour une commande à la ligne ${ligne}`);
    p.put(r, v, null, 0, effet, param);
  };
  commande(0, 0xe, 0x00);
  // Le dernier motif est plus court : il s'arrête à la fin de la mesure 18, et la boucle repart au début.
  if (lignes % ROWS) commande(lignes - 1, 0xd, 0x00);

  s.patterns.push(...motifs.map((p) => p.cells));
  return s.sequence(motifs.map((_, i) => i), 0, TEMPO).build();
}
