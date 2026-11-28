import { ROWS, type ModSong } from '../audio/mod/format.ts';
import { SongBuilder, type PatternWriter } from '../audio/mod/builder.ts';
import { disquette } from '../audio/mod/disquettes.ts';
import { echantillon } from '../audio/mod/echantillons.ts';
import { sotb } from '../audio/mod/sotb.ts';

/**
 * « Sapin de Saarburg » : l'air traditionnel « O Tannenbaum » (domaine public), arrangé pour l'intro
 * dans l'esprit des musiques Amiga de David Whittaker et Tim Wright : tempo lent, nappes de cordes,
 * harpe en arpèges, flûte de Pan avec vibrato, cloches tubulaires lointaines, chœur, et un écho fait main
 * (la mélodie rejouée plus bas, trois lignes plus tard), l'astuce des trackers pour simuler la réverbération.
 *
 * En fa majeur, à 3/4 : une noire vaut 4 lignes, une mesure 12, un motif 4 mesures (48 lignes,
 * coupé par un saut de motif). Les accords penchent vers le mineur (ré mineur, sol mineur, si bémol
 * sous un la) pour la couleur mélancolique.
 *
 * Voies : 1 mélodie, 2 cordes, 3 harpe, 4 cloches, chœur ou écho.
 * Instruments : la flûte de Pan de la disquette ST-01 (assets/disquettes/), qui sonne une octave
 * au-dessus de la note écrite (do 5 sur C-2), et de vrais enregistrements libres (CC0) passés en 8 bits
 * pour le reste (assets/sons/, `npm run sons`). Sous chaque accord de cordes, la basse profonde
 * de Shadow of the Beast, et son battement sourd dans l'introduction (assets/sotb/, avec autorisation).
 * La harpe et les cordes sont enregistrées une octave plus haut que les autres pour garder leurs aigus :
 * elles s'écrivent une octave au-dessus de ce qu'on entend (C-3 sonne do 4).
 * Syntaxe TypeScript effaçable uniquement : Node peut exécuter ce fichier (scripts/exporter-musique.ts).
 */

export const TITRE = 'sapin de saarburg';
export const TEMPO = 80;
export const LIGNES_PAR_MOTIF = 48;

type Note = [string, number];

/** Une suite de notes et de durées (en lignes) devient une piste : la note, puis des « - » pour la tenir. */
function piste(notes: Note[], suffixeLong = '~24', seuilLong = 6): string {
  return notes
    .map(([note, duree]) => {
      if (note === '.') return Array(duree).fill('.').join(' ');
      const tete = duree >= seuilLong && suffixeLong ? `${note}${suffixeLong}` : note;
      return [tete, ...Array(duree - 1).fill('-')].join(' ');
    })
    .join(' ');
}

/** Même mélodie, plus douce et sans vibrato, décalée de `retard` lignes : l'écho. */
function echo(notes: Note[], retard = 3, volume = '13'): string {
  const total = notes.reduce((s, [, d]) => s + d, 0);
  const decalees: Note[] = [['.', retard], ...notes];
  // On coupe ce qui dépasse du motif.
  let reste = total;
  const out: Note[] = [];
  for (const [n, d] of decalees) {
    if (reste <= 0) break;
    out.push([n, Math.min(d, reste)]);
    reste -= d;
  }
  return out
    .map(([note, duree]) => {
      if (note === '.') return Array(duree).fill('.').join(' ');
      return [`${note}v${volume}`, ...Array(duree - 1).fill('-')].join(' ');
    })
    .join(' ');
}

// La mélodie, mesure par mesure (12 lignes chacune).
const LEVEE: Note[] = [['C-2', 4]];
const A1: Note[] = [['F-2', 3], ['F-2', 1], ['F-2', 6], ['G-2', 2]];
const A2: Note[] = [['A-2', 3], ['A-2', 1], ['A-2', 6], ['A-2', 2]];
const A3: Note[] = [['G-2', 2], ['A-2', 2], ['A#2', 4], ['E-2', 4]];
const A4_REPRISE: Note[] = [['G-2', 4], ['F-2', 4], ['C-2', 4]];
const A4_VERS_B: Note[] = [['G-2', 4], ['F-2', 4], ['C-3', 4]];
const A4_FIN: Note[] = [['G-2', 4], ['F-2', 8]];
const B1: Note[] = [['C-3', 3], ['A-2', 1], ['D-3', 6], ['C-3', 2]];
const B2: Note[] = [['C-3', 3], ['A#2', 1], ['A#2', 6], ['A#2', 2]];
const B3: Note[] = [['A#2', 3], ['G-2', 1], ['C-3', 6], ['A#2', 2]];
const B4: Note[] = [['A#2', 3], ['A-2', 1], ['A-2', 4], ['C-2', 4]];

/** Harpe : un accord brisé en six croches par mesure (écrit une octave au-dessus du son). */
const ARPEGES: Record<string, string> = {
  F: 'F-2 A-2 C-3 F-3 C-3 A-2',
  Dm: 'D-2 A-2 D-3 F-3 D-3 A-2',
  C: 'C-2 G-2 C-3 E-3 C-3 G-2',
  Bb: 'A#2 D-3 F-3 A#3 F-3 D-3',
  Gm: 'G-2 A#2 D-3 G-3 D-3 A#2',
};

/**
 * Volume de chaque instrument (0 à 64). Comme chez David Whittaker, l'accompagnement est franc :
 * les graves et le bas médium portent le morceau, la flûte chante par-dessus.
 */
const VOLUMES = { flute: 40, harpe: 56, cloche: 30, choeur: 48, cordes: 40, battement: 64 };
/** Volumes donnés note par note (effet C, en hexadécimal) : cordes, cloches, chœur. */
const NUANCES = { cordes: '40', cloche: 0x16, choeur: '24', battement: '30' };

export function sapinDeSaarburg(): ModSong {
  const s = new SongBuilder(TITRE);
  // Sa boucle se prend avant le vibrato enregistré : la partition décide seule du vibrato.
  const flute = s.add(disquette('st-01/PanFlute', VOLUMES.flute, { boucle: true, avant: 3900 }));
  const harpe = s.add(echantillon('harpe', VOLUMES.harpe));
  const cloche = s.add(echantillon('cloche', VOLUMES.cloche));
  const choeur = s.add(echantillon('choeur', VOLUMES.choeur));
  const battement = s.add(sotb('battement', VOLUMES.battement));
  const cordes: Record<string, number> = {};
  for (const accord of ['F', 'Dm', 'C', 'Bb', 'Gm']) cordes[accord] = s.add(echantillon(`cordes-${accord}`, VOLUMES.cordes));

  /** Un motif de quatre mesures : accords (cordes et harpe), puis ce que la voie 4 doit jouer. */
  const motif = (accords: string[], melodie: Note[] | null, voie4: (p: PatternWriter) => void) =>
    s.pattern((p) => {
      p.track(1, cordes[accords[0]], accords.map((a) => `C-3@${cordes[a]}v${NUANCES.cordes}`).join(' '), 12);
      p.track(2, harpe, accords.map((a) => ARPEGES[a]).join(' '), 2);
      if (melodie) p.track(0, flute, piste(melodie));
      voie4(p);
      // Le motif s'arrête à 48 lignes : saut au début du motif suivant.
      p.put(LIGNES_PAR_MOTIF - 1, 3, null, 0, 0xd, 0);
      if (LIGNES_PAR_MOTIF > ROWS) throw new Error('Motif trop long');
    });

  const cloches = (p: PatternWriter, notes: [number, string][]) => {
    for (const [ligne, note] of notes) p.put(ligne, 3, note, cloche, 0xc, NUANCES.cloche);
  };

  // Introduction : nappes en mineur, cloches lointaines, un battement sourd au début des mesures sans cloche,
  // la levée de la flûte à la fin.
  const intro = motif(['Dm', 'Dm', 'Bb', 'C'], [['.', 44], ...LEVEE], (p) => {
    cloches(p, [
      [0, 'F-2'],
      [24, 'C-2'],
    ]);
    for (const ligne of [12, 36]) p.put(ligne, 3, 'A#2', battement, 0xc, parseInt(NUANCES.battement, 16));
  });
  const melA1 = [...A1, ...A2, ...A3, ...A4_REPRISE];
  const melA2 = [...A1, ...A2, ...A3, ...A4_VERS_B];
  const melB = [...B1, ...B2, ...B3, ...B4];
  const melA3 = [...A1, ...A2, ...A3, ...A4_FIN];
  const a1 = motif(['F', 'Dm', 'C', 'F'], melA1, (p) => cloches(p, [[0, 'F-2']]));
  const a2 = motif(['F', 'Dm', 'C', 'F'], melA2, (p) => p.track(3, flute, echo(melA2)));
  const b = motif(['Dm', 'Bb', 'Gm', 'C'], melB, (p) => p.track(3, choeur, ['F-2', 'F-2', 'D-2', 'E-2'].map((n) => `${n}v${NUANCES.choeur}`).join(' '), 12));
  // Dernière reprise : le la tenu passe sous un si bémol, la couleur « new age » des musiques de Whittaker.
  const a3 = motif(['F', 'Bb', 'C', 'F'], melA3, (p) => p.track(3, flute, echo(melA3)));
  // Fin : les cloches de la fonderie, qui descendent, puis on reprend du début.
  const coda = motif(['F', 'Bb', 'Dm', 'F'], null, (p) =>
    cloches(p, [
      [0, 'C-3'],
      [6, 'A-2'],
      [12, 'F-2'],
      [24, 'C-2'],
      [36, 'F-1'],
    ]),
  );
  return s.sequence([intro, a1, a2, b, a3, coda], 0, TEMPO).build();
}

/** Durée d'un tour du morceau, en secondes (vitesse 6 : une ligne dure 2,5 × 6 / tempo secondes). */
export function dureeDuMorceau(): number {
  return 6 * LIGNES_PAR_MOTIF * ((2.5 * 6) / TEMPO);
}
