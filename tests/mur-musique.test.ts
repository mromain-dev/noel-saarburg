import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type ModSong, PERIODS, packSong, readMod, writeMod } from '../src/audio/mod/format';
import { defineReplayer } from '../src/audio/mod/replayer';
import {
  DUREE_DE_LA_BOUCLE,
  DUREE_DE_L_ENTREE,
  LIGNES_PAR_MESURE,
  LIGNES_PAR_MOTIF,
  MESURES_PAR_MOTIF,
  MORCEAU_DU_MUR,
  MOTIFS,
  REPRISE,
  TEMPO,
} from '../src/generique/musique';
import { AIR_A_MAJEUR } from '../src/music/evasion';
import { PARTIES, PLAN, musiqueDuMur } from '../src/music/mur';
import { AIR_A, AIR_B, hauteur } from '../src/music/route';
import { LONG } from './couleurs';

/** Rend `song` en stéréo pendant `secondes`, depuis le motif `ordre`. */
function rendre(song: ModSong, secondes: number, sr = 11025, ordre = 0) {
  const Replayer = defineReplayer();
  const r = new Replayer(sr);
  r.command({ type: 'load', song: packSong(song) });
  r.command({ type: 'play', order: ordre });
  const n = Math.round(sr * secondes);
  const g = new Float32Array(n);
  const d = new Float32Array(n);
  r.render(g, d, n);
  return { r, g, d };
}

/** Les parts de l'énergie sous 150 Hz, sous 500 Hz et au-dessus de 2 kHz (comme `npm run ecoute`). */
function bandes(x: Float32Array, sr: number): { graves: number; corps: number; aigus: number } {
  const filtrer = (fc: number) => {
    const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
    const y = new Float32Array(x.length);
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < x.length; i++) {
      y1 += a * (x[i] - y1);
      y2 += a * (y1 - y2);
      y[i] = y2;
    }
    return y;
  };
  const b150 = filtrer(150);
  const b500 = filtrer(500);
  const b2k = filtrer(2000);
  let total = 0;
  let e150 = 0;
  let e500 = 0;
  let aigus = 0;
  for (let i = 0; i < x.length; i++) {
    total += x[i] * x[i];
    e150 += b150[i] * b150[i];
    e500 += b500[i] * b500[i];
    aigus += (x[i] - b2k[i]) ** 2;
  }
  return { graves: e150 / total, corps: e500 / total, aigus: aigus / total };
}

/** Les notes jouées par le son `nom` sur la voie `voie`, des mesures `de` à `a` (exclue), en demi-tons sur C-2. */
function notesJouees(song: ModSong, nom: string, voie: number, de: number, a: number): number[] {
  const inst = song.samples.findIndex((s) => s.name === nom) + 1;
  expect(inst, nom).toBeGreaterThan(0);
  const notes: number[] = [];
  for (let ligne = de * LIGNES_PAR_MESURE; ligne < a * LIGNES_PAR_MESURE; ligne++) {
    const c = song.patterns[song.order[Math.floor(ligne / LIGNES_PAR_MOTIF)]][ligne % LIGNES_PAR_MOTIF][voie];
    if (c.period && c.sample === inst) notes.push(PERIODS.indexOf(c.period) - 12);
  }
  return notes;
}

const notesDeLAir = (air: readonly string[]) => air.flatMap((m) => m.trim().split(/\s+/)).filter((j) => /^[A-G]#?\d$/.test(j)).map(hauteur);
const intervalles = (notes: readonly number[]) => notes.slice(1).map((h, i) => h - notes[i]);

describe('la musique du mur (src/music/mur.ts)', () => {
  const song = musiqueDuMur();

  it('se relit sans perte, pèse moins de 200 Ko, et music/le-mur.mod est à jour', () => {
    const octets = writeMod(song);
    const surLeDisque = new Uint8Array(readFileSync(new URL(`../music/${MORCEAU_DU_MUR}`, import.meta.url)));
    expect(Buffer.from(surLeDisque).equals(Buffer.from(octets))).toBe(true);
    expect(octets.length).toBeLessThan(200_000);
    const relu = readMod(octets);
    expect(relu.samples.length).toBeLessThanOrEqual(31);
    expect(relu.order).toHaveLength(MOTIFS);
    expect(relu.restart).toBe(REPRISE);
    expect(PLAN).toHaveLength(MOTIFS * MESURES_PAR_MOTIF);
  });

  it('tient son tempo (120), éteint le filtre dans le souvenir seulement, et tourne sans fin après son entrée', () => {
    const souvenir = [PARTIES.souvenir / MESURES_PAR_MOTIF, PARTIES.souvenir / MESURES_PAR_MOTIF + 1];
    song.order.forEach((p, i) => {
      const effets = (ligne: number) => song.patterns[p][ligne].map((c) => (c.effect << 8) | c.param);
      expect(effets(0), `motif ${i}`).toContain(0xf00 | TEMPO);
      expect(effets(1), `motif ${i}`).toContain(souvenir.includes(i) ? 0xe01 : 0xe00);
      for (let l = 0; l < LIGNES_PAR_MOTIF; l++) expect(effets(l).filter((e) => e >> 8 === 0xd || e >> 8 === 0xb), `motif ${i}, ligne ${l}`).toEqual([]);
    });
    // L'entrée dure huit secondes ; au bout de la boucle, le morceau repart sur l'appel, pas sur l'entrée.
    const { r: entree } = rendre(song, DUREE_DE_L_ENTREE + 0.05);
    expect([entree.orderPos, entree.row]).toEqual([REPRISE, 0]);
    const { r: boucle } = rendre(song, DUREE_DE_L_ENTREE + DUREE_DE_LA_BOUCLE + 0.05);
    expect([boucle.orderPos, boucle.row]).toEqual([REPRISE, 0]);
  }, LONG);

  it('naît sur l’accord de sol où s’arrête l’intro, monte (sol, fa, mi), puis éclate en la mineur', () => {
    expect(PLAN.slice(0, 5)).toEqual(['G', 'G', 'F', 'E', 'Am']);
    // La basse profonde sonne la 0 sur C-2 : sol, fa, mi, puis la.
    const basse = notesJouees(song, 'basse-profonde', 0, 0, 5).map((n) => (((n + 9) % 12) + 12) % 12);
    expect(basse).toEqual([7, 5, 4, 9]);
    // Le chœur commence sur si (la tierce de sol), tout doux.
    const choeur = song.patterns[song.order[0]][0][3];
    expect(choeur.param).toBeLessThanOrEqual(0x10);
  });

  it('cite l’air du jeu : A et B en bas, comme un cor, le souvenir en majeur à la boîte à musique, A en haut, B en bas', () => {
    const cuivres = (de: number, air: readonly string[]) => notesJouees(song, 'HallBrass adouci', 2, de, de + air.length);
    for (const [de, air, octave] of [
      [PARTIES.a, AIR_A, -12],
      [PARTIES.b, AIR_B, -12],
      [PARTIES.a2, AIR_A, 0],
      [PARTIES.b2, AIR_B, -12],
    ] as const) {
      const jouees = cuivres(de, air);
      expect(intervalles(jouees), `mesure ${de}`).toEqual(intervalles(notesDeLAir(air)));
      // Les cuivres sonnent do 4 sur C-2 (60) : la hauteur jouée, une octave plus bas la première fois.
      expect(jouees[0] + 60, `mesure ${de}`).toBe(notesDeLAir(air)[0] + octave);
    }
    const boite = notesJouees(song, 'Glockenspiel', 2, PARTIES.souvenir, PARTIES.souvenir + 8);
    expect(intervalles(boite)).toEqual(intervalles(notesDeLAir(AIR_A_MAJEUR)));
  });

  it(
    'joue sans trou, avec des graves et du corps, sans aigus qui piquent, sans saturer',
    () => {
      const sr = 11025;
      const duree = DUREE_DE_L_ENTREE + DUREE_DE_LA_BOUCLE;
      const { g, d } = rendre(song, duree, sr);
      for (let s = 0; s < Math.floor(duree); s++) {
        let e = 0;
        for (let i = s * sr; i < (s + 1) * sr; i++) e += g[i] * g[i] + d[i] * d[i];
        expect(e / sr, `seconde ${s}`).toBeGreaterThan(1e-4);
      }
      let crete = 0;
      for (let i = 0; i < g.length; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
      expect(crete).toBeLessThan(0.95);
      // La boucle, celle qu'on laisse tourner : le spectre des musiques de l'époque, à peu près.
      const debut = Math.round(DUREE_DE_L_ENTREE * sr);
      const mono = Float32Array.from(g.subarray(debut), (v, i) => (v + d[debut + i]) / 2);
      const b = bandes(mono, sr);
      expect(b.graves).toBeGreaterThan(0.1);
      expect(b.graves).toBeLessThan(0.33);
      expect(b.corps).toBeGreaterThan(0.4);
      expect(b.aigus).toBeLessThan(0.15);
    },
    LONG,
  );
});
