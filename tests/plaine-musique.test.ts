import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type ModSong, packSong, readMod, writeMod } from '../src/audio/mod/format';
import { defineReplayer } from '../src/audio/mod/replayer';
import { CITATION_ROUTE_A, plaineAube, plaineNuit, plaineNuitEtrange } from '../src/music/plaine';
import { AIR_A } from '../src/music/route';
import { etatDeDepart } from '../src/plaine/etat';
import {
  CONSIGNE_AUBE,
  CONSIGNE_DEFAITE,
  CONSIGNE_FIN,
  CONSIGNE_REPRISE,
  type ConsigneDeLaPlaine,
  DUREE_AUBE,
  DUREE_DU_MOTIF,
  DUREE_NUIT,
  FONDUS,
  LIGNES_PAR_MOTIF,
  MORCEAUX,
  MOTIFS_AUBE,
  MOTIFS_NUIT,
  NUIT_ETRANGE,
  TEMPO,
  avancerLaMusique,
  musiqueNeuve,
  nuitChoisie,
  ordreA,
  reprendreLaMusique,
  tempsDeLOrdre,
} from '../src/plaine/musique';
import { AU_REPOS, avancer, reprendre } from '../src/plaine/plaine';
import { AUBE, MOMENTS } from '../src/plaine/veilles';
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

/** La part de l'énergie de chaque note (do = 0, la = 9), de ré 1 à mi 6, sur des fenêtres de deux secondes. */
function partsDesNotes(x: Float32Array, sr: number): number[] {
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
  return classes.map((e) => (total === 0 ? 0 : e / total));
}

/** Part de l'énergie portée par les notes `permises` (do = 0, la = 9). */
function partDe(x: Float32Array, sr: number, permises: readonly number[]): number {
  const parts = partsDesNotes(x, sr);
  return permises.reduce((a, k) => a + parts[k], 0);
}

const TOUCHES_BLANCHES = [9, 11, 0, 2, 4, 5, 7] as const;
/** La mineur, avec le sol dièse des notes de travers de la nuit étrange (la mineur harmonique). */
const LA_MINEUR_ETRANGE = [...TOUCHES_BLANCHES, 8] as const;

/** Part de l'énergie portée par les sept touches blanches (la mineur naturel / do majeur), de ré 1 à mi 6. */
function partTouchesBlanches(x: Float32Array, sr: number): number {
  return partDe(x, sr, TOUCHES_BLANCHES);
}

describe('la musique de la plaine (src/music/plaine.ts)', () => {
  // Le dernier nombre : le poids le plus lourd permis. La nuit étrange a le chœur et les tambours en plus.
  const morceaux: readonly [string, () => ModSong, number, number, number][] = [
    [MORCEAUX.nuit, () => plaineNuit(), MOTIFS_NUIT, DUREE_NUIT, 120_000],
    [MORCEAUX.aube, plaineAube, MOTIFS_AUBE, DUREE_AUBE, 120_000],
    [NUIT_ETRANGE, plaineNuitEtrange, MOTIFS_NUIT, DUREE_NUIT, 160_000],
  ];

  it('se relit sans perte, reste léger et les fichiers de music/ sont à jour', () => {
    for (const [fichier, construire, motifs, , poids] of morceaux) {
      const octets = writeMod(construire());
      const surLeDisque = new Uint8Array(readFileSync(new URL(`../music/${fichier}`, import.meta.url)));
      expect(Buffer.from(surLeDisque).equals(Buffer.from(octets)), fichier).toBe(true);
      expect(octets.length, fichier).toBeLessThan(poids);
      expect(Buffer.from(writeMod(readMod(octets))).equals(Buffer.from(octets)), fichier).toBe(true);
      const song = readMod(octets);
      expect(song.samples.length, fichier).toBeLessThanOrEqual(31);
      expect(song.order, fichier).toHaveLength(motifs);
      expect(song.restart, fichier).toBe(0);
    }
  });

  it('produit du son sans trou sur toute la boucle', () => {
    const sr = 8000;
    for (const [fichier, construire, , duree] of morceaux) {
      const { g, d } = rendre(construire(), duree, sr);
      const secondes = Math.floor(duree);
      for (let s = 0; s < secondes; s++) {
        let e = 0;
        for (let i = s * sr; i < (s + 1) * sr; i++) e += g[i] * g[i] + d[i] * d[i];
        expect(e / sr, `${fichier}, seconde ${s}`).toBeGreaterThan(1e-4);
      }
    }
  }, LONG);

  it('garde un spectre équilibré (graves > 10 %, corps > 40 %, aigus < 16 %) sans saturer', () => {
    const sr = 11025;
    for (const [fichier, construire, , duree] of morceaux) {
      const { g, d } = rendre(construire(), duree, sr);
      let crete = 0;
      for (let i = 0; i < g.length; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
      expect(crete, fichier).toBeLessThan(1);
      const filtrer = (fc: number) => {
        const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
        const y = new Float32Array(g.length);
        let y1 = 0;
        let y2 = 0;
        for (let i = 0; i < g.length; i++) {
          const x = (g[i] + d[i]) / 2;
          y1 += a * (x - y1);
          y2 += a * (y1 - y2);
          y[i] = y2;
        }
        return y;
      };
      const mono = Float32Array.from(g, (v, i) => (v + d[i]) / 2);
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
        const diff = mono[i] - b2k[i];
        eAigus += diff * diff;
      }
      expect(e150 / total, `${fichier} <150 Hz`).toBeGreaterThan(0.1);
      expect(e500 / total, `${fichier} <500 Hz`).toBeGreaterThan(0.4);
      expect(eAigus / total, `${fichier} >2 kHz`).toBeLessThan(0.16);
    }
  }, LONG);

  it('tient le même tempo (75 BPM, 6/8), filtre LED éteint, et boucle juste', () => {
    for (const [fichier, construire, , duree] of morceaux) {
      const song = construire();
      song.order.forEach((p, i) => {
        const motif = song.patterns[p];
        const effets = (ligne: number) => motif[ligne].map((c) => (c.effect << 8) | c.param);
        expect(effets(0), `${fichier}, motif ${i}`).toContain(0xf00 | TEMPO);
        expect(effets(1), `${fichier}, motif ${i}`).toContain(0xe01);
        expect(effets(LIGNES_PAR_MOTIF - 1), `${fichier}, motif ${i}`).toContain(0xd00);
        for (let l = 0; l < LIGNES_PAR_MOTIF - 1; l++) expect(effets(l).filter((e) => e >> 8 === 0xd), `${fichier}, ligne ${l}`).toEqual([]);
      });
      const tempos = song.patterns.flatMap((p) => p.flatMap((ligne) => ligne.filter((c) => c.effect === 0xf).map((c) => c.param)));
      expect(new Set(tempos), fichier).toEqual(new Set([TEMPO]));
      expect(duree / song.order.length).toBeCloseTo(DUREE_DU_MOTIF, 9);

      const { r: finMotif } = rendre(song, DUREE_DU_MOTIF - 0.1, 11025);
      expect([finMotif.orderPos, finMotif.row], fichier).toEqual([0, LIGNES_PAR_MOTIF - 1]);
      const { r: motifSuivant } = rendre(song, DUREE_DU_MOTIF + 0.1, 11025);
      expect([motifSuivant.orderPos, motifSuivant.row], fichier).toEqual([1, 0]);
      const { r: boucle } = rendre(song, duree + 0.1, 11025);
      expect([boucle.orderPos, boucle.row], fichier).toEqual([0, 0]);
    }
  }, LONG);

  it('reste sur les touches blanches (> 90 %), y compris pendant le fondu de la nuit vers l’aube', () => {
    const sr = 11025;
    const nuit = plaineNuit();
    const aube = plaineAube();
    for (const [fichier, song, duree] of [[MORCEAUX.nuit, nuit, DUREE_NUIT], [MORCEAUX.aube, aube, DUREE_AUBE]] as const) {
      const { g, d } = rendre(song, duree, sr);
      const mono = Float32Array.from(g, (v, i) => v + d[i]);
      expect(partTouchesBlanches(mono, sr), fichier).toBeGreaterThan(0.9);
    }

    // Fondu enchaîné de FONDUS.aube (3,5 s) depuis trois endroits de la nuit vers le début de l'aube.
    const avant = 2;
    const debut = Math.round(avant * sr);
    const lenFondu = Math.round(FONDUS.aube * sr);
    for (const ordreDepart of [0, 8, 16]) {
      const nJ = rendre(nuit, avant + FONDUS.aube + 1, sr, ordreDepart);
      const aJ = rendre(aube, FONDUS.aube + 1, sr, 0);
      const melange = new Float32Array(nJ.g.length);
      for (let i = 0; i < melange.length; i++) {
        const k = i - debut;
        const part = k < 0 ? 0 : Math.min(1, k / lenFondu);
        melange[i] = (nJ.g[i] + nJ.d[i]) * (1 - part) + (k >= 0 ? (aJ.g[k] + aJ.d[k]) * part : 0);
      }
      const passage = melange.subarray(debut, debut + lenFondu);
      expect(partTouchesBlanches(passage, sr), `fondu depuis motif ${ordreDepart}`).toBeGreaterThan(0.9);
    }
  }, LONG);

  it('la nuit étrange reste en la mineur, avec ses notes de travers (sol dièse), même dans le fondu vers l’aube', () => {
    const sr = 11025;
    const etrange = plaineNuitEtrange();
    const { g, d } = rendre(etrange, DUREE_NUIT, sr);
    const mono = Float32Array.from(g, (v, i) => v + d[i]);
    // Mesuré le 20 décembre 2026 : 99,3 % sur la mineur avec le sol dièse, 99,0 % sur les touches blanches.
    expect(partDe(mono, sr, LA_MINEUR_ETRANGE)).toBeGreaterThan(0.97);
    // L'accord augmenté (mi, sol dièse, do), deuxième mesure du motif 13 : le sol dièse s'y entend (1,4 % mesuré).
    const mesure = Math.round(2.4 * sr);
    const augmente = mono.subarray(27 * mesure, 28 * mesure);
    expect(partsDesNotes(augmente, sr)[8], 'sol dièse de l’accord augmenté').toBeGreaterThan(0.008);

    const aube = plaineAube();
    const avant = 2;
    const debut = Math.round(avant * sr);
    const lenFondu = Math.round(FONDUS.aube * sr);
    for (const ordreDepart of [0, 8, 16]) {
      const nJ = rendre(etrange, avant + FONDUS.aube + 1, sr, ordreDepart);
      const aJ = rendre(aube, FONDUS.aube + 1, sr, 0);
      const melange = new Float32Array(nJ.g.length);
      for (let i = 0; i < melange.length; i++) {
        const k = i - debut;
        const part = k < 0 ? 0 : Math.min(1, k / lenFondu);
        melange[i] = (nJ.g[i] + nJ.d[i]) * (1 - part) + (k >= 0 ? (aJ.g[k] + aJ.d[k]) * part : 0);
      }
      expect(partDe(melange.subarray(debut, debut + lenFondu), sr, LA_MINEUR_ETRANGE), `fondu depuis motif ${ordreDepart}`).toBeGreaterThan(0.95);
    }
  }, LONG);

  it('la nuit étrange est la première nuit, motif pour motif, hors de ses trois couleurs', () => {
    const premiere = plaineNuit();
    const etrange = plaineNuitEtrange();
    // Le chant (voie 4) ne bouge pas : les trois couleurs passent par la basse, la nappe et la voie de droite.
    const chant = (song: ModSong) => song.patterns.map((p) => p.map((ligne) => [ligne[3].period, ligne[3].effect, ligne[3].param]));
    expect(chant(etrange)).toEqual(chant(premiere));
  });

  it('l’adresse choisit la nuit : la première, ou l’étrange avec ?nuit=etrange', () => {
    expect(nuitChoisie('')).toBe(MORCEAUX.nuit);
    expect(nuitChoisie('?aube')).toBe(MORCEAUX.nuit);
    expect(nuitChoisie('?nuit=etrange')).toBe(NUIT_ETRANGE);
    expect(nuitChoisie('?aube&nuit=etrange')).toBe(NUIT_ETRANGE);
    expect(nuitChoisie('?nuit=autre')).toBe(MORCEAUX.nuit);
  });

  it('cite l’air de la route (AIR_A) en berceuse', () => {
    const routeNotes = AIR_A.slice(0, 4)
      .join(' ')
      .split(/\s+/)
      .filter((tok) => /^[A-G]#?\d$/.test(tok));
    const citationNotes = CITATION_ROUTE_A.map(([n]) => n).filter((n) => n !== '.');
    expect(citationNotes).toEqual(routeNotes);
  });
});

describe('la musique suit le déroulé de la plaine (src/plaine/musique.ts)', () => {
  const ev = (...noms: ('aube' | 'reveil' | 'defaite' | 'fini')[]) => ({
    contient: (e: 'aube' | 'reveil' | 'defaite' | 'fini') => noms.includes(e),
  });

  it('enchaîne l’aube une seule fois, se tait au réveil et à la fin, puis reprend à la nuit', () => {
    const m = musiqueNeuve();
    expect(avancerLaMusique(m, ev())).toBeNull();
    expect(avancerLaMusique(m, ev('aube'))).toBe(CONSIGNE_AUBE);
    expect(m.morceau).toBe('aube');
    expect(avancerLaMusique(m, ev('aube'))).toBeNull();

    // Au réveil ou à la défaite : coupe en fondu et garde le silence jusqu'à la reprise.
    expect(avancerLaMusique(m, ev('reveil'))).toBe(CONSIGNE_DEFAITE);
    expect(m.silence).toBe(true);
    expect(m.morceau).toBe('nuit');
    expect(avancerLaMusique(m, ev('defaite'))).toBeNull();
    expect(avancerLaMusique(m, ev('aube'))).toBeNull();
    expect(avancerLaMusique(m, ev('fini'))).toBeNull();

    expect(reprendreLaMusique(m)).toBe(CONSIGNE_REPRISE);
    expect(m.silence).toBe(false);
    expect(m.morceau).toBe('nuit');

    expect(avancerLaMusique(m, ev('fini'))).toBe(CONSIGNE_FIN);
    expect(m.silence).toBe(true);
    expect(avancerLaMusique(m, ev('aube'))).toBeNull();
  });

  it('retrouve le motif et sa position de reprise dans la nuit', () => {
    expect(ordreA(null)).toBe(0);
    expect(ordreA(-1)).toBe(0);
    expect(ordreA(0)).toBe(0);
    expect(ordreA(DUREE_DU_MOTIF - 0.01)).toBe(0);
    expect(ordreA(DUREE_DU_MOTIF)).toBe(1);
    expect(ordreA(DUREE_NUIT + 2 * DUREE_DU_MOTIF + 1)).toBe(2);
    for (let i = 0; i < MOTIFS_NUIT; i++) expect(ordreA(tempsDeLOrdre(i))).toBe(i);
  });

  it('suit une vraie partie jusqu’à l’aube et jusqu’à la fin', () => {
    const etat = etatDeDepart(1);
    etat.moment = AUBE - 1;
    etat.dansLeMoment = MOMENTS[AUBE - 1].duree - 250;
    etat.dino.pose = 'marche';
    etat.grandVenu = true;
    etat.prochaine = 9999;

    const m = musiqueNeuve();
    const consignes: ConsigneDeLaPlaine[] = [];
    for (let i = 0; i < 260; i++) {
      const c = avancerLaMusique(m, avancer(etat, AU_REPOS));
      if (c) consignes.push(c);
    }
    expect(etat.moment).toBe(AUBE);
    expect(consignes).toEqual([CONSIGNE_AUBE]);

    while (etat.mode !== 'fini') {
      const c = avancerLaMusique(m, avancer(etat, AU_REPOS));
      if (c) consignes.push(c);
    }
    expect(consignes).toEqual([CONSIGNE_AUBE, CONSIGNE_FIN]);
  });

  it('coupe la musique au réveil puis la relance à la reprise après une défaite', () => {
    const etat = etatDeDepart(1);
    // Avance jusqu'à la première veille, puis ne lance pas.
    const m = musiqueNeuve();
    while (etat.moment === 0) avancerLaMusique(m, avancer(etat, AU_REPOS));
    const consignes: ConsigneDeLaPlaine[] = [];
    for (let i = 0; i < 4000 && etat.mode !== 'defaite'; i++) {
      const c = avancerLaMusique(m, avancer(etat, AU_REPOS));
      if (c) consignes.push(c);
    }
    expect(etat.mode).toBe('defaite');
    expect(consignes).toEqual([CONSIGNE_DEFAITE]);
    expect(avancerLaMusique(m, avancer(etat, AU_REPOS))).toBeNull();

    reprendre(etat);
    expect(reprendreLaMusique(m)).toBe(CONSIGNE_REPRISE);
    expect(m.silence).toBe(false);
    expect(m.morceau).toBe('nuit');
  });
});
