import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type ModSong, PERIODS, packSong, readMod, writeMod } from '../src/audio/mod/format';
import { defineReplayer } from '../src/audio/mod/replayer';
import { AIRS, AIR_A_MAJEUR, AIR_B_MAJEUR, DUREE_DU_LOOPING, NOTES_DU_LOOPING, PLAN, evasionVol, loopingDuVol } from '../src/music/evasion';
import { AIR_A, AIR_B, hauteur } from '../src/music/route';
import {
  type ConsigneDuVol,
  DUREE,
  DUREE_DU_MOTIF,
  ECART_PERMIS,
  FONDUS,
  LIGNES_PAR_MESURE,
  LIGNES_PAR_MOTIF,
  LOOPING,
  MESURES_PAR_MOTIF,
  MORCEAU,
  MOTIFS,
  PAS,
  REPRISE,
  SECTIONS,
  TEMPO,
  TEMPS_DU_VOL,
  avancerLaMusique,
  debutDuTemps,
  demarrerLaMusique,
  motifDuVol,
  musiqueNeuve,
  ordreA,
  reprendreLaMusique,
  tempsDansLeMorceau,
  tempsDeLOrdre,
  tempsDuMotif,
} from '../src/evasion/musique';
import { type EtatDuVol, aSignale, volNeuf } from '../src/evasion/vol/etat';
import { DUREE as DUREE_DES_TEMPS, LES_TEMPS } from '../src/evasion/vol/vagues';
import { LACHE, avancer, reprendre } from '../src/evasion/vol/vol';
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

/** Les parts de l'énergie sous 150 Hz, sous 500 Hz et au-dessus de 2 kHz (filtres du second ordre, comme `npm run ecoute`). */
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

/** Les notes d'un air écrit en croches (« A4 . C5 »), en demi-tons. */
function notesDeLAir(air: readonly string[]): number[] {
  return air.flatMap((m) => m.trim().split(/\s+/)).filter((j) => /^[A-G]#?\d$/.test(j)).map(hauteur);
}

/** Les intervalles d'une suite de notes : la même mélodie, à n'importe quelle octave. */
const intervalles = (notes: readonly number[]) => notes.slice(1).map((h, i) => h - notes[i]);

describe('la musique du vol (src/music/evasion.ts)', () => {
  const song = evasionVol();

  it('se relit sans perte, pèse moins de 200 Ko, et music/evasion-vol.mod est à jour', () => {
    const octets = writeMod(song);
    const surLeDisque = new Uint8Array(readFileSync(new URL(`../music/${MORCEAU}`, import.meta.url)));
    expect(Buffer.from(surLeDisque).equals(Buffer.from(octets))).toBe(true);
    expect(octets.length).toBeLessThan(200_000);
    expect(Buffer.from(writeMod(readMod(octets))).equals(Buffer.from(octets))).toBe(true);
    const relu = readMod(octets);
    expect(relu.samples.length).toBeLessThanOrEqual(31);
    expect(relu.order).toHaveLength(MOTIFS);
    expect(relu.restart).toBe(REPRISE);
  });

  it('a la durée exacte du vol : chaque section tombe sur un temps, au pas près', () => {
    expect(TEMPS_DU_VOL).toEqual(LES_TEMPS);
    let debut = 0;
    for (const temps of TEMPS_DU_VOL) {
      expect(SECTIONS[temps].debut, temps).toBe(debut);
      expect(SECTIONS[temps].motifs * DUREE_DU_MOTIF, temps).toBeCloseTo(DUREE_DES_TEMPS[temps] * PAS, 9);
      debut += SECTIONS[temps].motifs;
    }
    expect(debut).toBe(MOTIFS);
    expect(PLAN).toHaveLength(MOTIFS * MESURES_PAR_MOTIF);
    expect(DUREE).toBeCloseTo(LES_TEMPS.reduce((s, t) => s + DUREE_DES_TEMPS[t], 0) * PAS, 9);
  });

  it('tient son tempo (144), allume le filtre jusqu’au ciel, l’éteint dans le ciel, et tourne sur le presque rien', () => {
    song.order.forEach((p, i) => {
      const motif = song.patterns[p];
      const effets = (ligne: number) => motif[ligne].map((c) => (c.effect << 8) | c.param);
      expect(effets(0), `motif ${i}`).toContain(0xf00 | TEMPO);
      expect(effets(1), `motif ${i}`).toContain(i < SECTIONS.ciel.debut ? 0xe00 : 0xe01);
      expect(effets(LIGNES_PAR_MOTIF - 1), `motif ${i}`).toContain(0xd00);
      for (let l = 0; l < LIGNES_PAR_MOTIF - 1; l++) expect(effets(l).filter((e) => e >> 8 === 0xd || e >> 8 === 0xb), `motif ${i}, ligne ${l}`).toEqual([]);
    });
    const tempos = song.patterns.flatMap((p) => p.flatMap((ligne) => ligne.filter((c) => c.effect === 0xf).map((c) => c.param)));
    expect(new Set(tempos)).toEqual(new Set([TEMPO]));

    const { r: finMotif } = rendre(song, DUREE_DU_MOTIF - 0.05);
    expect([finMotif.orderPos, finMotif.row]).toEqual([0, LIGNES_PAR_MOTIF - 1]);
    // Chaque temps du vol commence avec son motif.
    for (const temps of TEMPS_DU_VOL) {
      const { r } = rendre(song, debutDuTemps(temps) + 0.05);
      expect([r.orderPos, r.row], temps).toEqual([SECTIONS[temps].debut, 0]);
    }
    const { r: boucle } = rendre(song, DUREE + 0.05);
    expect([boucle.orderPos, boucle.row]).toEqual([REPRISE, 0]);
  }, LONG);

  it('joue sans trou, avec des graves et du corps, sans aigus qui piquent, sans saturer', () => {
    const sr = 11025;
    const { g, d } = rendre(song, DUREE, sr);
    for (let s = 0; s < Math.floor(DUREE); s++) {
      let e = 0;
      for (let i = s * sr; i < (s + 1) * sr; i++) e += g[i] * g[i] + d[i] * d[i];
      expect(e / sr, `seconde ${s}`).toBeGreaterThan(1e-4);
    }
    let crete = 0;
    for (let i = 0; i < g.length; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
    expect(crete).toBeLessThan(0.95);
    // Le vol avec ses ennemis (la sortie, la Sarre, les sapins) : le spectre des musiques de Shadow of the Beast, à peu près.
    const fin = Math.round(debutDuTemps('ciel') * sr);
    const mono = Float32Array.from(g.subarray(0, fin), (v, i) => (v + d[i]) / 2);
    const b = bandes(mono, sr);
    expect(b.graves).toBeGreaterThan(0.1);
    expect(b.graves).toBeLessThan(0.33);
    expect(b.corps).toBeGreaterThan(0.4);
    expect(b.aigus).toBeLessThan(0.16);
    // Le ciel s'allège : plus doux que le reste, d'au moins 6 dB.
    let fort = 0;
    for (let i = 0; i < fin; i++) fort += g[i] * g[i] + d[i] * d[i];
    let doux = 0;
    for (let i = fin; i < g.length; i++) doux += g[i] * g[i] + d[i] * d[i];
    expect(10 * Math.log10(fort / fin / (doux / (g.length - fin)))).toBeGreaterThan(6);
  }, LONG);

  it('cite l’air de la route : en majeur dans la Sarre, tel qu’il était puis en majeur dans les sapins, seul dans le ciel', () => {
    const cuivres = 'HallBrass adouci';
    const chante = (de: number, air: readonly string[]) => notesJouees(song, cuivres, 2, de, de + air.length);
    // La Sarre : l'air A et B en majeur, la première fois une octave plus bas, la deuxième à sa hauteur.
    for (const [de, air] of [[AIRS.sarre.a, AIR_A_MAJEUR], [AIRS.sarre.b, AIR_B_MAJEUR], [AIRS.sarre.a2, AIR_A_MAJEUR], [AIRS.sarre.b2, AIR_B_MAJEUR]] as const) {
      const jouees = chante(de, air);
      expect(intervalles(jouees), `mesure ${de}`).toEqual(intervalles(notesDeLAir(air)));
      expect((((jouees[0] + 60 - notesDeLAir(air)[0]) % 12) + 12) % 12, `mesure ${de}`).toBe(0);
    }
    // Les sapins : l'air tel qu'il était (la mineur), puis en majeur.
    for (const [de, air] of [[AIRS.sapins.a, AIR_A], [AIRS.sapins.b, AIR_B], [AIRS.sapins.a2, AIR_A_MAJEUR], [AIRS.sapins.b2, AIR_B_MAJEUR]] as const)
      expect(intervalles(chante(de, air)), `mesure ${de}`).toEqual(intervalles(notesDeLAir(air)));
    // En majeur, le do devient do dièse sur l'accord de la ; le reste de l'air ne change pas.
    for (const [air, majeur, de] of [[AIR_A, AIR_A_MAJEUR, AIRS.sarre.a], [AIR_B, AIR_B_MAJEUR, AIRS.sarre.b]] as const)
      air.forEach((mesure, i) => {
        const accord = PLAN[de + i];
        expect(majeur[i], `mesure ${i + 1} (${accord})`).toBe(accord === 'A' ? mesure.replace(/\bC(\d)/g, 'C#$1') : mesure);
        if (accord === 'A') expect(majeur[i]).not.toMatch(/\bC\d/);
      });
    // Au bout des sapins, l'air se pose sur la, tenu.
    const fin = chante(AIRS.sapins.fin, ['', '', '', '']);
    expect((fin[fin.length - 1] + 60) % 12).toBe(9);
    // Dans le ciel, la boîte à musique chante l'air A seule.
    expect(intervalles(notesJouees(song, 'Glockenspiel', 3, AIRS.ciel.a, AIRS.ciel.b))).toEqual(intervalles(notesDeLAir(AIR_A_MAJEUR)));
    // L'air de la route finissait toujours en suspens, sur sol dièse et l'accord de mi ; ici, il se pose sur la.
    expect(notesDeLAir(AIR_B).at(-1)! % 12).toBe(8);
  });
});

describe('le looping (assets/bruitages/looping.wav)', () => {
  it('ne joue que la, si et mi, et monte puis redescend', () => {
    expect(new Set(NOTES_DU_LOOPING.map((n) => hauteur(n) % 12))).toEqual(new Set([9, 11, 4]));
    const h = NOTES_DU_LOOPING.map(hauteur);
    const sommet = h.indexOf(Math.max(...h));
    for (let i = 1; i < h.length; i++) expect(Math.sign(h[i] - h[i - 1]), `note ${i}`).toBe(i <= sommet ? 1 : -1);
    // Sur le module : la harpe et la boîte à musique (do 5 sur C-2) ne jouent que ces trois notes.
    const song = loopingDuVol();
    const notes = song.patterns[0].flatMap((ligne) => ligne.filter((c) => c.period).map((c) => (PERIODS.indexOf(c.period) - 12 + 72) % 12));
    expect(new Set(notes)).toEqual(new Set([9, 11, 4]));
  });

  it('est rendu en 8 bits, mono, 22 050 Hz, dure le tour de la navette et s’éteint sans clic', () => {
    const o = readFileSync(new URL('../assets/bruitages/looping.wav', import.meta.url));
    expect(o.toString('ascii', 0, 4)).toBe('RIFF');
    expect(o.readUInt16LE(22)).toBe(1);
    expect(o.readUInt32LE(24)).toBe(22050);
    expect(o.readUInt16LE(34)).toBe(8);
    const data = o.subarray(44, 44 + o.readUInt32LE(40));
    expect(data.length / 22050).toBeCloseTo(DUREE_DU_LOOPING, 2);
    expect(Math.abs(data[data.length - 1] - 128)).toBeLessThanOrEqual(1);
    expect(LOOPING.nom).toBe('looping');
    expect(LOOPING.volume).toBeGreaterThan(0);
    expect(LOOPING.volume).toBeLessThan(1);
  });
});

describe('la musique suit le vol (src/evasion/musique.ts)', () => {
  const evenements = (e: EtatDuVol) => ({ contient: (x: 'defaite' | 'fin') => aSignale(e, x) });

  it('retrouve le motif du vol, et tourne sur le presque rien au-delà de la fin', () => {
    expect(ordreA(null)).toBe(0);
    expect(ordreA(-1)).toBe(0);
    expect(ordreA(DUREE_DU_MOTIF - 0.01)).toBe(0);
    for (let i = 0; i < MOTIFS; i++) expect(ordreA(tempsDeLOrdre(i))).toBe(i);
    expect(tempsDansLeMorceau(DUREE)).toBeCloseTo(tempsDeLOrdre(REPRISE), 9);
    expect(ordreA(DUREE + DUREE_DU_MOTIF + 0.1)).toBe(REPRISE + 1);
    expect(ordreA(DUREE + 2 * DUREE_DU_MOTIF + 0.1)).toBe(REPRISE);
    for (const temps of TEMPS_DU_VOL) {
      expect(tempsDuMotif(SECTIONS[temps].debut)).toBe(temps);
      expect(motifDuVol(temps, 0)).toBe(SECTIONS[temps].debut);
      expect(motifDuVol(temps, DUREE_DES_TEMPS[temps] - 1)).toBe(SECTIONS[temps].debut + SECTIONS[temps].motifs - 1);
    }
    expect(motifDuVol('sarre', 250)).toBe(SECTIONS.sarre.debut + 1);
  });

  it('suit un vol entier sans un seul saut quand le son suit, et s’éteint avec le ciel', () => {
    const e = volNeuf(1986);
    const m = musiqueNeuve();
    const depart = demarrerLaMusique(m, e);
    expect({ ...depart }).toEqual({ genre: 'jouer', ordre: 0, temps: 0, fondu: FONDUS.depart });
    const consignes: ConsigneDuVol[] = [];
    const ev = evenements(e);
    let pas = 0;
    while (e.mode === 'vol') {
      // La navette protégée : rien ne la touche (ce test regarde la musique, pas le pilotage).
      e.navette.garde = 5;
      avancer(e, LACHE);
      pas++;
      const c = avancerLaMusique(m, e, ev, pas * PAS);
      if (c) consignes.push({ ...c });
      // Le même objet, réécrit : un pas ne crée rien.
      if (c) expect(c).toBe(m.consigne);
    }
    expect(e.mode).toBe('fini');
    expect(pas * PAS).toBeCloseTo(DUREE, 9);
    expect(consignes).toEqual([{ genre: 'arreter', ordre: 0, temps: 0, fondu: FONDUS.fin }]);
    expect(m.silence).toBe(true);
    e.navette.garde = 5;
    expect(avancerLaMusique(m, e, ev, pas * PAS + 1)).toBeNull();
  });

  it('rattrape le vol au début du motif suivant quand le son a pris du retard', () => {
    const e = volNeuf(42);
    const m = musiqueNeuve();
    demarrerLaMusique(m, e);
    const ev = evenements(e);
    const sauts: ConsigneDuVol[] = [];
    let pas = 0;
    // À 12 s, l'onglet est caché une seconde : la logique a filé, le son s'est figé (il a une seconde de retard).
    let retard = 0;
    while (e.mode === 'vol' && pas < 2500) {
      e.navette.garde = 5;
      avancer(e, LACHE);
      pas++;
      if (pas === 600) retard = 1;
      const position = pas * PAS - retard;
      const c = avancerLaMusique(m, e, ev, position);
      if (c?.genre === 'sauter') {
        sauts.push({ ...c });
        // Le son repart au début du motif voulu (`musique.sauterA`) : il est de nouveau à l'heure.
        retard = pas * PAS - c.temps;
      }
    }
    // Un seul saut, au début du motif 3 (15 s), vers ce motif ; le retard est rattrapé.
    expect(sauts).toEqual([{ genre: 'sauter', ordre: 3, temps: tempsDeLOrdre(3), fondu: FONDUS.saut }]);
    expect(Math.abs(retard)).toBeLessThan(ECART_PERMIS);
    // Un petit écart (sous ECART_PERMIS) ne fait pas sauter la musique.
    const m2 = musiqueNeuve();
    const e2 = volNeuf(42);
    demarrerLaMusique(m2, e2);
    let n = 0;
    while (n < 1600) {
      e2.navette.garde = 5;
      avancer(e2, LACHE);
      n++;
      expect(avancerLaMusique(m2, e2, evenements(e2), n * PAS - ECART_PERMIS / 2)).toBeNull();
    }
  });

  it('se tait à la défaite, puis repart au début du temps avec le vol', () => {
    const e = volNeuf(1);
    const m = musiqueNeuve();
    demarrerLaMusique(m, e);
    const ev = evenements(e);
    const consignes: ConsigneDuVol[] = [];
    let pas = 0;
    // Un joueur qui ne touche à rien perd dans la Sarre.
    while (e.mode === 'vol') {
      avancer(e, LACHE);
      pas++;
      const c = avancerLaMusique(m, e, ev, pas * PAS);
      if (c) consignes.push({ ...c });
    }
    expect(e.temps).toBe('sarre');
    expect(consignes).toEqual([{ genre: 'arreter', ordre: 0, temps: 0, fondu: FONDUS.defaite }]);
    expect(m.silence).toBe(true);
    // Pendant l'écran de défaite, plus rien.
    expect(avancerLaMusique(m, e, { contient: () => false }, null)).toBeNull();
    reprendre(e);
    const reprise = reprendreLaMusique(m, e);
    expect({ ...reprise }).toEqual({ genre: 'jouer', ordre: SECTIONS.sarre.debut, temps: debutDuTemps('sarre'), fondu: FONDUS.reprise });
    expect(m.silence).toBe(false);
    // Le son repart du début de la Sarre : il suit, sans saut.
    for (let i = 1; i <= 600; i++) {
      e.navette.garde = 5;
      avancer(e, LACHE);
      expect(avancerLaMusique(m, e, ev, debutDuTemps('sarre') + i * PAS)).toBeNull();
    }
  });

  it('commence plus loin quand le vol commence plus loin (?temps=), et relance le son s’il n’est pas encore parti', () => {
    for (const temps of TEMPS_DU_VOL) {
      const e = volNeuf(7, temps);
      const m = musiqueNeuve();
      expect({ ...demarrerLaMusique(m, e) }).toEqual({ genre: 'jouer', ordre: SECTIONS[temps].debut, temps: debutDuTemps(temps), fondu: FONDUS.depart });
    }
    // Le son n'a pas encore démarré (le joueur n'a pas encore touché l'écran) : au motif suivant, on redemande de jouer.
    const e = volNeuf(7, 'ciel');
    const m = musiqueNeuve();
    demarrerLaMusique(m, e);
    let c: ConsigneDuVol | null = null;
    for (let i = 0; i < DUREE_DU_MOTIF / PAS + 1 && !c; i++) {
      avancer(e, LACHE);
      c = avancerLaMusique(m, e, evenements(e), null);
    }
    expect(c && { ...c }).toEqual({ genre: 'jouer', ordre: SECTIONS.ciel.debut + 1, temps: tempsDeLOrdre(SECTIONS.ciel.debut + 1), fondu: FONDUS.depart });
  });
});
