import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type ModSong, packSong, readMod, writeMod } from '../src/audio/mod/format';
import { defineReplayer } from '../src/audio/mod/replayer';
import {
  AIR_DES_ETANGS,
  FIN_POSEE,
  PLAN,
  PONT_DE_LA_LUNE,
  ROUTE_A_EN_MAJEUR,
  ROUTE_B_EN_MAJEUR,
  SUITE_DES_ETANGS,
  valseDesEtangs,
} from '../src/music/etangs';
import { hauteurReelle } from '../src/music/plaine';
import { AIR_A, AIR_B } from '../src/music/route';
import {
  DUREE,
  DUREE_DU_MOTIF,
  FONDUS,
  LIGNES_PAR_MESURE,
  LIGNES_PAR_MOTIF,
  MORCEAU,
  MOTIFS,
  NOTES_DES_ETOILES,
  NOTE_DE_LA_FIN,
  TEMPO,
  suivreLaValse,
  valseNeuve,
} from '../src/etangs/musique';
import { DUREE_DE_LA_FIN } from '../src/etangs/etat';
import { LONG } from './couleurs';

/** Rend `song` en stéréo pendant `secondes`. */
function rendre(song: ModSong, secondes: number, sr: number) {
  const Replayer = defineReplayer();
  const r = new Replayer(sr);
  r.command({ type: 'load', song: packSong(song) });
  r.command({ type: 'play', order: 0 });
  const n = Math.round(sr * secondes);
  const g = new Float32Array(n);
  const d = new Float32Array(n);
  r.render(g, d, n);
  return { g, d };
}

/** Part de l'énergie sur chaque classe de note (0 : do … 11 : si), de ré 1 à mi 6, par fenêtres de 2 s. */
function classesDeNotes(x: Float32Array, sr: number): number[] {
  const classes = new Array<number>(12).fill(0);
  const fenetre = sr * 2;
  for (let midi = 26; midi <= 88; midi++) {
    const c = 2 * Math.cos((2 * Math.PI * 440 * 2 ** ((midi - 69) / 12)) / sr);
    for (let debut = 0; debut + fenetre <= x.length; debut += fenetre) {
      let s1 = 0;
      let s2 = 0;
      for (let i = 0; i < fenetre; i++) {
        const s0 = x[debut + i] + c * s1 - s2;
        s2 = s1;
        s1 = s0;
      }
      classes[midi % 12] += s1 * s1 + s2 * s2 - c * s1 * s2;
    }
  }
  const total = classes.reduce((a, b) => a + b, 0);
  return classes.map((v) => v / total);
}

/** Les notes d'un air de la route, dans l'ordre (« . » tient, « - » coupe). */
function notesDeLaRoute(air: readonly string[]): string[] {
  return air.flatMap((mesure) => mesure.split(' ').filter((n) => n !== '.' && n !== '-'));
}

/** La mineur vers do majeur, degré pour degré : chaque note monte d'une tierce dans la gamme (sol dièse compte comme sol). */
function enDoMajeur(note: string): number {
  const gamme = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const m = /^([A-G])(#?)(\d)$/.exec(note)!;
  const degre = gamme.indexOf(m[1]) + 2;
  const nom = gamme[degre % 7];
  const octave = Number(m[3]) + Math.floor(degre / 7);
  return hauteurReelle(`${nom}${octave}`);
}

describe('la valse des étangs (src/music/etangs.ts)', () => {
  it('se relit sans perte, pèse moins de 120 Ko, et le fichier de music/ est à jour', () => {
    const octets = writeMod(valseDesEtangs());
    const surLeDisque = new Uint8Array(readFileSync(new URL(`../music/${MORCEAU}`, import.meta.url)));
    expect(Buffer.from(surLeDisque).equals(Buffer.from(octets))).toBe(true);
    expect(octets.length).toBeLessThan(120_000);
    const song = readMod(octets);
    expect(Buffer.from(writeMod(song)).equals(Buffer.from(octets))).toBe(true);
    expect(song.order).toHaveLength(MOTIFS);
    expect(song.restart).toBe(0);
  });

  it('est une valse : 144 noires par minute, 3/4, quatre mesures par motif, 80 s, filtre éteint, et la boucle tombe juste', () => {
    expect(DUREE_DU_MOTIF).toBeCloseTo(5, 6);
    expect(DUREE).toBeCloseTo(80, 6);
    expect(PLAN).toHaveLength((MOTIFS * LIGNES_PAR_MOTIF) / LIGNES_PAR_MESURE);
    const song = valseDesEtangs();
    song.order.forEach((p, i) => {
      const motif = song.patterns[p];
      const effets = (ligne: number) => motif[ligne].map((c) => (c.effect << 8) | c.param);
      expect(effets(0), `motif ${i}`).toContain(0xf00 | TEMPO);
      expect(effets(1), `motif ${i}`).toContain(0xe01);
      expect(effets(LIGNES_PAR_MOTIF - 1), `motif ${i}`).toContain(0xd00);
      for (let l = 0; l < LIGNES_PAR_MOTIF - 1; l++) expect(effets(l).filter((e) => e >> 8 === 0xd), `motif ${i}, ligne ${l}`).toEqual([]);
      for (let l = LIGNES_PAR_MOTIF; l < motif.length; l++) expect(motif[l].every((c) => c.period === 0), `motif ${i}, ligne ${l}`).toBe(true);
      // La basse frappe le premier temps de chaque mesure : c'est elle qui fait tourner la valse.
      for (let mesure = 0; mesure < 4; mesure++) expect(motif[mesure * LIGNES_PAR_MESURE][0].period, `motif ${i}, mesure ${mesure + 1}`).toBeGreaterThan(0);
    });
  });

  it('écrit chaque air en mesures entières de trois temps', () => {
    const airs = { AIR_DES_ETANGS, SUITE_DES_ETANGS, ROUTE_A_EN_MAJEUR, ROUTE_B_EN_MAJEUR, PONT_DE_LA_LUNE, FIN_POSEE };
    for (const [nom, air] of Object.entries(airs)) {
      expect(air.reduce((a, [, d]) => a + d, 0), nom).toBe(8 * LIGNES_PAR_MESURE);
    }
  });

  it('cite l’air de la route, note pour note, passé en do majeur degré pour degré', () => {
    const chantees = (air: readonly (readonly [string, number])[]) => air.filter(([n]) => n !== '.').map(([n]) => hauteurReelle(n));
    expect(chantees(ROUTE_A_EN_MAJEUR)).toEqual(notesDeLaRoute(AIR_A).map(enDoMajeur));
    expect(chantees(ROUTE_B_EN_MAJEUR)).toEqual(notesDeLaRoute(AIR_B).map(enDoMajeur));
    // À la fin, l'air se pose : sa dernière note est do.
    const finale = chantees(FIN_POSEE);
    expect(finale[finale.length - 1] % 12).toBe(0);
  });

  it('reste en do majeur, sur les touches blanches : les étoiles tintent toujours juste', () => {
    for (const air of [AIR_DES_ETANGS, SUITE_DES_ETANGS, ROUTE_A_EN_MAJEUR, ROUTE_B_EN_MAJEUR, PONT_DE_LA_LUNE, FIN_POSEE]) {
      for (const [n] of air) if (n !== '.') expect(n, n).not.toContain('#');
    }
    const blanches = new Set([0, 2, 4, 5, 7, 9, 11]);
    for (const f of [...NOTES_DES_ETOILES, NOTE_DE_LA_FIN]) {
      const midi = Math.round(69 + 12 * Math.log2(f / 440));
      expect(Math.abs(440 * 2 ** ((midi - 69) / 12) - f), `${f} Hz`).toBeLessThan(f * 0.003);
      expect(blanches.has(midi % 12), `${f} Hz`).toBe(true);
      // Pas de fa : la quarte frotterait sur do et sur sol.
      expect(midi % 12, `${f} Hz`).not.toBe(5);
    }
    expect(NOTE_DE_LA_FIN).toBeCloseTo(523.25, 0);
  });

  it('sonne sans trou, avec des graves et du corps, sans aigus qui percent ni saturation, et presque tout en do majeur', () => {
    const sr = 11025;
    const { g, d } = rendre(valseDesEtangs(), DUREE, sr);
    const mono = Float32Array.from(g, (v, i) => (v + d[i]) / 2);
    let crete = 0;
    for (let i = 0; i < g.length; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
    expect(crete).toBeLessThan(1);
    for (let s = 0; s < Math.floor(DUREE); s++) {
      let e = 0;
      for (let i = s * sr; i < (s + 1) * sr; i++) e += mono[i] * mono[i];
      expect(e / sr, `seconde ${s}`).toBeGreaterThan(1e-4);
    }
    const filtrer = (fc: number) => {
      const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
      const y = new Float32Array(mono.length);
      let y1 = 0;
      let y2 = 0;
      for (let i = 0; i < mono.length; i++) {
        y1 += a * (mono[i] - y1);
        y2 += a * (y1 - y2);
        y[i] = y2;
      }
      return y;
    };
    const total = mono.reduce((acc, v) => acc + v * v, 0);
    const b150 = filtrer(150);
    const b500 = filtrer(500);
    const b2k = filtrer(2000);
    let e150 = 0;
    let e500 = 0;
    let eAigus = 0;
    for (let i = 0; i < mono.length; i++) {
      e150 += b150[i] * b150[i];
      e500 += b500[i] * b500[i];
      eAigus += (mono[i] - b2k[i]) ** 2;
    }
    expect(e150 / total, '< 150 Hz').toBeGreaterThan(0.1);
    expect(e500 / total, '< 500 Hz').toBeGreaterThan(0.4);
    expect(eAigus / total, '> 2 kHz').toBeLessThan(0.14);
    const classes = classesDeNotes(mono, sr);
    const blanches = [0, 2, 4, 5, 7, 9, 11].reduce((a, k) => a + classes[k], 0);
    // Mesuré : 91 % (le reste : les harmoniques des cordes et de la basse, fa dièse surtout, la quinte de si).
    expect(blanches).toBeGreaterThan(0.87);
  }, LONG);
});

describe('la valse dans l’écran des étangs (src/etangs/musique.ts)', () => {
  it('part dès que le son le permet, ne se relance pas, et s’efface à la fin sans revenir', () => {
    const v = valseNeuve();
    expect(suivreLaValse(v, false, null)).toBe('jouer');
    expect(suivreLaValse(v, false, 'plaine-nuit.mod')).toBe('jouer');
    expect(suivreLaValse(v, false, MORCEAU)).toBeNull();
    expect(suivreLaValse(v, true, MORCEAU)).toBe('eteindre');
    expect(suivreLaValse(v, true, null)).toBeNull();
    expect(suivreLaValse(v, false, null)).toBeNull();
    expect(suivreLaValse(valseNeuve(), false, null)).toBe('jouer');
  });

  it('s’est tue avant la fin de la vue d’ensemble', () => {
    expect(FONDUS.fin).toBeLessThan(DUREE_DE_LA_FIN * 0.02 - 1);
  });
});
