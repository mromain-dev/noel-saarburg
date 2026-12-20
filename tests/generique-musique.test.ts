import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type ModSong, packSong, readMod, writeMod } from '../src/audio/mod/format';
import { defineReplayer } from '../src/audio/mod/replayer';
import {
  DEBUT_DE_LA_LISTE,
  DEBUT_DU_MONTAGE,
  DEBUT_DU_MUR_EN_LIGNES,
  DUREE_DE_LA_BANDE,
  DUREE_DE_LA_BOUCLE,
  DUREE_DE_L_ENTREE,
  LIGNES_DE_LA_BANDE,
  LIGNES_PAR_MESURE_DE_LA_BANDE,
  LIGNES_PAR_MOTIF_DE_LA_BANDE,
  LIGNE_DE_LA_BANDE,
  MESURES_DE_LA_BANDE,
  MESURES_DES_BLOCS,
  MESURE_DE_LA_BANDE,
  MORCEAU_DU_GENERIQUE,
  MOTIFS,
  MOTIFS_DE_LA_BANDE,
  NOMBRE_DE_VIGNETTES,
  REPRISE_DU_GENERIQUE,
  TEMPO_DE_LA_BANDE,
  VOL_EN_LIGNES,
  debutDuBloc,
  departEnLignes,
  motifDeLaBande,
  tempsDeLaMesure,
} from '../src/generique/musique';
import { VIGNETTES_DU_MUR, VOL, depart } from '../src/generique/mur';
import { BLOCS } from '../src/generique/credits';
import { bandeDuGenerique, musiqueDuGenerique } from '../src/music/generique';
import { LONG } from './couleurs';

/** Les voies de la bande (src/music/generique.ts). */
const CORDES = 0;
const HARPE = 1;

/** La case de la bande à la ligne `ligne` (comptée depuis le début du morceau), voie `voie`. */
function caseDeLaBande(song: ModSong, ligne: number, voie: number) {
  return song.patterns[song.order[Math.floor(ligne / LIGNES_PAR_MOTIF_DE_LA_BANDE)]][ligne % LIGNES_PAR_MOTIF_DE_LA_BANDE][voie];
}
const L = (m: number) => (m - 1) * LIGNES_PAR_MESURE_DE_LA_BANDE;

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

describe('la musique du générique (src/music/generique.ts) : un seul morceau, la bande puis le mur', () => {
  const song = musiqueDuGenerique();

  it('se relit sans perte, tient en 31 sons, et music/generique.mod est à jour', () => {
    const octets = writeMod(song);
    const surLeDisque = new Uint8Array(readFileSync(new URL(`../music/${MORCEAU_DU_GENERIQUE}`, import.meta.url)));
    expect(Buffer.from(surLeDisque).equals(Buffer.from(octets))).toBe(true);
    expect(octets.length).toBeLessThan(450_000);
    const relu = readMod(octets);
    expect(relu.samples.length).toBeLessThanOrEqual(31);
    // La bande (16 motifs), puis le mur (son entrée et sa boucle) ; au bout, le morceau reprend la boucle du mur.
    expect(MOTIFS_DE_LA_BANDE).toBe(16);
    expect(relu.order).toHaveLength(MOTIFS_DE_LA_BANDE + MOTIFS);
    expect(relu.restart).toBe(REPRISE_DU_GENERIQUE);
    expect(bandeDuGenerique().patterns).toHaveLength(MOTIFS_DE_LA_BANDE);
  });

  it('pose la bande à 80 noires par minute, filtre éteint, et la coupe net au bout de sa dernière mesure', () => {
    const effets = (ligne: number) => [0, 1, 2, 3].map((v) => {
      const c = caseDeLaBande(song, ligne, v);
      return (c.effect << 8) | c.param;
    });
    expect(effets(0)).toContain(0xf00 | TEMPO_DE_LA_BANDE);
    expect(effets(0)).toContain(0xe01);
    // Un seul saut dans toute la bande : au bout de la dernière mesure, vers le mur.
    const sauts: number[] = [];
    for (let l = 0; l < MOTIFS_DE_LA_BANDE * LIGNES_PAR_MOTIF_DE_LA_BANDE; l++) {
      if (effets(l).some((e) => e >> 8 === 0xd || e >> 8 === 0xb)) sauts.push(l);
    }
    expect(sauts).toEqual([LIGNES_DE_LA_BANDE - 1]);
    expect(MESURES_DE_LA_BANDE).toBe(84);
    expect(DUREE_DE_LA_BANDE).toBeCloseTo(189, 6);
  });

  it(
    'joue la bande, puis le mur à sa suite, puis la boucle du mur sans fin',
    () => {
      const sr = 4000;
      const Replayer = defineReplayer();
      const r = new Replayer(sr);
      r.command({ type: 'load', song: packSong(song) });
      r.command({ type: 'play', order: 0 });
      const avancer = (secondes: number) => {
        const n = Math.round(sr * secondes);
        r.render(new Float32Array(n), new Float32Array(n), n);
      };
      avancer(DUREE_DE_LA_BANDE + 0.05);
      expect([r.orderPos, r.row]).toEqual([MOTIFS_DE_LA_BANDE, 0]);
      avancer(DUREE_DE_L_ENTREE);
      expect([r.orderPos, r.row]).toEqual([REPRISE_DU_GENERIQUE, 0]);
      avancer(DUREE_DE_LA_BOUCLE);
      expect([r.orderPos, r.row]).toEqual([REPRISE_DU_GENERIQUE, 0]);
    },
    LONG,
  );

  it(
    'ne se tait jamais : chaque mesure de la bande sonne, avec des graves et du corps, sans saturer',
    () => {
      const sr = 11025;
      const Replayer = defineReplayer();
      const r = new Replayer(sr);
      r.command({ type: 'load', song: packSong(song) });
      r.command({ type: 'play', order: 0 });
      const n = Math.round(sr * (DUREE_DE_LA_BANDE + 4));
      const g = new Float32Array(n);
      const d = new Float32Array(n);
      r.render(g, d, n);
      // Mesure par mesure (2,25 s), et jusqu'au début du mur : jamais plus bas que −21,5 dB (la musique de l'intro, jouée sous
      // le générique, descendait à −28 dB avant la cloche, et minuit sonnait creux sans ses cloches).
      const parMesure = Math.round(MESURE_DE_LA_BANDE * sr);
      for (let debut = 0; debut + parMesure <= n; debut += parMesure) {
        let e = 0;
        for (let i = debut; i < debut + parMesure; i++) e += (g[i] * g[i] + d[i] * d[i]) / 2;
        const db = 10 * Math.log10(e / parMesure);
        expect(db, `mesure ${1 + debut / parMesure}`).toBeGreaterThan(-21.5);
      }
      let crete = 0;
      for (let i = 0; i < n; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
      expect(crete).toBeLessThan(0.95);
      const mono = Float32Array.from(g, (v, i) => (v + d[i]) / 2);
      const b = bandes(mono, sr);
      expect(b.graves).toBeGreaterThan(0.1);
      expect(b.graves).toBeLessThan(0.33);
      expect(b.corps).toBeGreaterThan(0.4);
      expect(b.aigus).toBeLessThan(0.15);
    },
    LONG,
  );

  it('change d’accord sur le premier temps de chaque bloc, de la liste et du montage', () => {
    expect(MESURES_DES_BLOCS).toHaveLength(BLOCS.length);
    for (const m of [...BLOCS.map((_, i) => debutDuBloc(i)), DEBUT_DE_LA_LISTE, DEBUT_DU_MONTAGE]) {
      expect(caseDeLaBande(song, L(m), CORDES).period, `mesure ${m}`).toBeGreaterThan(0);
    }
  });

  it('joue une note à chaque vignette du mur qui se pose, au pas près de l’image', () => {
    expect(VIGNETTES_DU_MUR).toHaveLength(NOMBRE_DE_VIGNETTES);
    for (let k = 0; k < NOMBRE_DE_VIGNETTES; k++) {
      const ligne = L(DEBUT_DU_MONTAGE) + DEBUT_DU_MUR_EN_LIGNES + departEnLignes(k) + VOL_EN_LIGNES;
      expect(ligne, `vignette ${k}`).toBeLessThan(LIGNES_DE_LA_BANDE);
      const c = caseDeLaBande(song, ligne, HARPE);
      expect(c.period, `vignette ${k}`).toBeGreaterThan(0);
      expect(c.sample, `vignette ${k}`).toBeGreaterThan(0);
      // L'image pose la même vignette au même instant (à un pas près, l'arrondi).
      expect(Math.abs(depart(k) + VOL - ligne * LIGNE_DE_LA_BANDE * 50), `vignette ${k}`).toBeLessThanOrEqual(1);
    }
  });

  it('sait d’où repartir au milieu de la bande (l’adresse ?mur)', () => {
    expect(motifDeLaBande(0)).toEqual({ ordre: 0, temps: 0 });
    const t = tempsDeLaMesure(DEBUT_DU_MONTAGE) - 8;
    const { ordre, temps } = motifDeLaBande(t);
    expect(temps).toBeLessThanOrEqual(t);
    expect(t - temps).toBeLessThan(LIGNES_PAR_MOTIF_DE_LA_BANDE * LIGNE_DE_LA_BANDE);
    expect(ordre).toBe(Math.round(temps / (LIGNES_PAR_MOTIF_DE_LA_BANDE * LIGNE_DE_LA_BANDE)));
    expect(motifDeLaBande(10_000).ordre).toBe(MOTIFS_DE_LA_BANDE - 1);
  });
});
