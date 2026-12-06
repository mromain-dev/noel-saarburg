import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { packSong, readMod, writeMod, type ModSong } from '../src/audio/mod/format';
import { defineReplayer } from '../src/audio/mod/replayer';
import { AIR_A, AIR_B, PLAN, RADIOS, ecrite, hauteur, notesDeLAccord, sansContinu } from '../src/music/route';
import { chip } from '../src/audio/mod/instruments';
import { POINTE, STATIONS, avancer } from '../src/route/conduite';
import { etatDeDepart } from '../src/route/etat';
import { NOM_DE_LA_STATION, nomDeLaStation } from '../src/route/rendu';
import {
  AVANCE,
  DUREE,
  DUREE_DU_MOTIF,
  EPOQUES,
  FONDUS,
  LIGNES_PAR_MESURE,
  LIGNES_PAR_MOTIF,
  MORCEAUX,
  MOTEUR,
  MOTEUR_SEUL,
  MOTIFS,
  RALENTI,
  RAPPORTS,
  TEMPO,
  avancerLaRadio,
  hauteurDuMoteur,
  morceauDeLaStation,
  ordreA,
  radioEteinte,
  regime,
  tempsDeLOrdre,
} from '../src/route/musique';
import { ETAPES } from '../src/route/trace';
import { LONG } from './couleurs';

/** Rend un module, depuis la place `ordre` ; `muettes` : les voies qu'on n'entend pas. */
function rendre(song: ModSong, secondes: number, sr = 11025, ordre = 0, muettes: readonly number[] = []) {
  const Replayer = defineReplayer();
  const r = new Replayer(sr);
  r.command({ type: 'load', song: packSong(song) });
  r.command({ type: 'play', order: ordre });
  for (const v of muettes) r.command({ type: 'gain', channel: v, value: 0 });
  const n = Math.round(sr * secondes);
  const g = new Float32Array(n);
  const d = new Float32Array(n);
  r.render(g, d, n);
  return { r, g, d };
}

/** La part de l'énergie sur chaque note (0 : do … 11 : si), de mi 1 à mi 6, par fenêtres de deux secondes. */
function classes(x: Float32Array, sr: number): number[] {
  const c = new Array<number>(12).fill(0);
  const fenetre = sr * 2;
  for (let midi = 28; midi <= 88; midi++) {
    const k = 2 * Math.cos((2 * Math.PI * 440 * 2 ** ((midi - 69) / 12)) / sr);
    for (let debut = 0; debut + fenetre <= x.length; debut += fenetre) {
      let s1 = 0;
      let s2 = 0;
      for (let i = 0; i < fenetre; i++) {
        const s0 = x[debut + i] + k * s1 - s2;
        s2 = s1;
        s1 = s0;
      }
      c[midi % 12] += s1 * s1 + s2 * s2 - k * s1 * s2;
    }
  }
  const total = c.reduce((a, b) => a + b, 0);
  return c.map((v) => v / total);
}

describe('les cinq musiques de la radio (src/music/route.ts)', () => {
  it('une par époque, dans l’ordre des étapes ; les fichiers de music/ sont à jour', () => {
    expect(EPOQUES).toEqual(ETAPES.map((e) => String(e.annee)));
    expect(RADIOS).toHaveLength(EPOQUES.length);
    RADIOS.forEach((construire, e) => {
      const octets = writeMod(construire());
      const surLeDisque = new Uint8Array(readFileSync(new URL(`../music/${MORCEAUX[e]}`, import.meta.url)));
      expect(Buffer.from(surLeDisque).equals(Buffer.from(octets)), MORCEAUX[e]).toBe(true);
      const song = readMod(octets);
      expect(song.samples.length).toBeLessThanOrEqual(31);
      expect(song.order).toHaveLength(MOTIFS);
      expect(song.restart).toBe(0);
      // Légères : moins de 80 Ko chacune (elles sont dans le jeu).
      expect(octets.length, MORCEAUX[e]).toBeLessThan(80_000);
    });
  });

  it('ont le même tempo : chaque motif le redonne, dure deux mesures (3,2 s), et la boucle tombe juste', () => {
    expect(DUREE_DU_MOTIF).toBeCloseTo(3.2, 9);
    expect(DUREE).toBeCloseTo(64, 9);
    for (const construire of RADIOS) {
      const song = construire();
      song.order.forEach((p, i) => {
        const motif = song.patterns[p];
        const effets = (ligne: number) => motif[ligne].map((c) => (c.effect << 8) | c.param);
        // Le tempo et le filtre éteint au début de chaque motif : on peut commencer à n'importe lequel.
        expect(effets(0), `${song.title}, motif ${i}`).toContain(0xf00 | TEMPO);
        expect(effets(1), `${song.title}, motif ${i}`).toContain(0xe01);
        expect(effets(LIGNES_PAR_MOTIF - 1), `${song.title}, motif ${i}`).toContain(0xd00);
        for (let l = 0; l < LIGNES_PAR_MOTIF - 1; l++) expect(effets(l).filter((e) => e >> 8 === 0xd)).toEqual([]);
      });
      const tempos = song.patterns.flatMap((p) => p.flatMap((ligne) => ligne.filter((c) => c.effect === 0xf).map((c) => c.param)));
      expect(new Set(tempos)).toEqual(new Set([TEMPO]));
      const { r } = rendre(song, DUREE_DU_MOTIF + 0.05);
      expect([r.orderPos, r.row]).toEqual([1, 0]);
      const tour = rendre(song, DUREE + 0.05).r;
      expect([tour.orderPos, tour.row]).toEqual([0, 0]);
    }
  });

  it('jouent du son sans trou, avec des graves et du corps, sans saturer', { timeout: LONG }, () => {
    const sr = 8000;
    for (const construire of RADIOS) {
      const song = construire();
      const { g, d } = rendre(song, DUREE, sr);
      for (let s = 0; s < DUREE; s++) {
        let e = 0;
        for (let i = s * sr; i < (s + 1) * sr; i++) e += g[i] * g[i] + d[i] * d[i];
        expect(e / sr, `${song.title}, seconde ${s}`).toBeGreaterThan(1e-4);
      }
      let crete = 0;
      for (let i = 0; i < g.length; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
      expect(crete, song.title).toBeLessThan(1);
      const sous = (fc: number) => {
        const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
        let y = 0;
        let y2 = 0;
        let e = 0;
        let total = 0;
        for (let i = 0; i < g.length; i++) {
          const x = (g[i] + d[i]) / 2;
          y += a * (x - y);
          y2 += a * (y - y2);
          e += y2 * y2;
          total += x * x;
        }
        return e / total;
      };
      // Des graves (plus de 10 % sous 150 Hz), mais pas trop (moins d'un tiers) ; du corps : plus de 40 % sous 500 Hz.
      expect(sous(150), song.title).toBeGreaterThan(0.1);
      expect(sous(150), song.title).toBeLessThan(0.33);
      expect(sous(500), song.title).toBeGreaterThan(0.4);
    }
  });

  it('sont en la mineur, et passent de l’une à l’autre sans jurer', { timeout: LONG }, () => {
    const sr = 11025;
    // La mineur harmonique : la, si, do, ré, mi, fa, sol, sol dièse. Mesuré sans la batterie (voie 2), qui frappe sur toutes
    // les notes ; en 1996, la grosse caisse partage la voie de la basse (son corps glisse de mi à ré dièse) : 85 % au moins.
    const gamme = [9, 11, 0, 2, 4, 5, 7, 8];
    const melanges: Float32Array[] = [];
    for (const construire of RADIOS) {
      const { g, d } = rendre(construire(), 24, sr, 2, [1]);
      const mono = Float32Array.from(g, (v, i) => v + d[i]);
      melanges.push(mono);
      const c = classes(mono, sr);
      expect(gamme.reduce((a, k) => a + c[k], 0), construire.name).toBeGreaterThan(0.85);
    }
    // Deux époques jouées ensemble, au même motif (le fondu du changement d'année) : toujours en la mineur.
    for (let e = 0; e + 1 < melanges.length; e++) {
      const ensemble = Float32Array.from(melanges[e], (v, i) => v + melanges[e + 1][i]);
      const c = classes(ensemble, sr);
      expect(gamme.reduce((a, k) => a + c[k], 0), `${EPOQUES[e]} et ${EPOQUES[e + 1]}`).toBeGreaterThan(0.85);
    }
  });

  it('chantent le même air, dans les accords du plan', () => {
    expect(PLAN).toHaveLength((MOTIFS * LIGNES_PAR_MOTIF) / LIGNES_PAR_MESURE);
    for (const air of [AIR_A, AIR_B]) {
      expect(air).toHaveLength(8);
      for (const mesure of air) expect(mesure.split(' ')).toHaveLength(8);
      for (const j of air.flatMap((m) => m.split(' ')).filter((x) => x !== '.' && x !== '-')) {
        // De sol 4 à si 5 : sous la limite des cuivres.
        expect(hauteur(j)).toBeGreaterThanOrEqual(hauteur('G4'));
        expect(hauteur(j)).toBeLessThanOrEqual(hauteur('B5'));
      }
    }
    // La première note de chaque mesure est dans son accord.
    const premiere = (air: readonly string[], debut: number) =>
      air.forEach((m, k) => expect(notesDeLAccord(PLAN[debut + k]), `mesure ${debut + k + 1}`).toContain(hauteur(m.split(' ')[0]) % 12));
    premiere(AIR_A, 4);
    premiere(AIR_B, 12);
    premiere(AIR_A, 20);
    premiere(AIR_B, 32);
    // Les notes écrites : do 4 sur C-2 pour les cuivres, do 5 pour la flûte.
    expect(ecrite(hauteur('C4'), 4)).toBe('C-2');
    expect(ecrite(hauteur('A4'), 5)).toBe('A-1');
    expect(ecrite(hauteur('G#5'), 4)).toBe('G#3');
    expect(() => ecrite(hauteur('C6'), 4)).toThrow();
  });

  it('recentrent l’onde carrée : pas de coup sourd quand une note part', () => {
    const brute = chip();
    const centree = sansContinu(brute, 'carree', 30);
    const moyenne = (x: Int8Array) => x.reduce((a, v) => a + v, 0) / x.length;
    expect(Math.abs(moyenne(brute.data))).toBeGreaterThan(20);
    expect(Math.abs(moyenne(centree.data))).toBeLessThan(1);
    expect(centree.loopLength).toBe(brute.loopLength);
  });
});

describe('le poste (src/route/musique.ts)', () => {
  it('a trois stations : la musique de l’époque, celle d’avant, le moteur seul', () => {
    expect(STATIONS).toBe(3);
    expect(morceauDeLaStation(0, 0)).toBe('route-2026.mod');
    expect(morceauDeLaStation(0, 3)).toBe('route-1996.mod');
    expect(morceauDeLaStation(1, 0)).toBe('route-2016.mod');
    // En 1986, l'autre station retombe sur aujourd'hui.
    expect(morceauDeLaStation(1, 4)).toBe('route-2026.mod');
    expect(morceauDeLaStation(MOTEUR_SEUL, 2)).toBeNull();
  });

  it('s’allume au départ, change de station tout de suite, au début du motif en cours', () => {
    const r = radioEteinte();
    // Le compte à rebours : rien.
    expect(avancerLaRadio(r, { station: 0, epoque: 0, silence: true }, null)).toBeNull();
    expect(avancerLaRadio(r, { station: 0, epoque: 0, silence: false }, null)).toEqual({ jouer: 'route-2026.mod', fondu: FONDUS.entree, ordre: 0 });
    expect(avancerLaRadio(r, { station: 0, epoque: 0, silence: false }, 5)).toBeNull();
    // Un appui à 10 s (motif 3) : l'autre station, au début du motif 3.
    expect(avancerLaRadio(r, { station: 1, epoque: 0, silence: false }, 10)).toEqual({ jouer: 'route-2016.mod', fondu: FONDUS.station, ordre: 3 });
    // Le moteur seul : la musique s'arrête vite.
    expect(avancerLaRadio(r, { station: 2, epoque: 0, silence: false }, 11)).toEqual({ arreter: FONDUS.station });
    // Retour à l'époque : depuis le silence, l'ordre ne se sait plus, la musique repart au début.
    expect(avancerLaRadio(r, { station: 0, epoque: 0, silence: false }, null)).toEqual({ jouer: 'route-2026.mod', fondu: FONDUS.entree, ordre: 0 });
  });

  it('change de couleur quand l’année recule, au début du motif suivant', () => {
    const r = radioEteinte();
    avancerLaRadio(r, { station: 0, epoque: 0, silence: false }, null);
    // L'année recule à 7 s (motif 2, qui finit à 9,6 s) : rien tout de suite.
    expect(avancerLaRadio(r, { station: 0, epoque: 1, silence: false }, 7)).toBeNull();
    expect(avancerLaRadio(r, { station: 0, epoque: 1, silence: false }, 9.5)).toBeNull();
    // Juste avant la fin du motif : 2016 part au début du motif 3, en fondu enchaîné.
    const t = tempsDeLOrdre(3) - AVANCE / 2;
    expect(avancerLaRadio(r, { station: 0, epoque: 1, silence: false }, t)).toEqual({ jouer: 'route-2016.mod', fondu: FONDUS.epoque, ordre: 3 });
    expect(r.morceau).toBe('route-2016.mod');
  });

  it('change de couleur même si une image lente saute l’instant juste', () => {
    const r = radioEteinte();
    avancerLaRadio(r, { station: 0, epoque: 3, silence: false }, null);
    expect(avancerLaRadio(r, { station: 0, epoque: 4, silence: false }, tempsDeLOrdre(19) + 1)).toBeNull();
    // L'image d'après tombe déjà dans le motif suivant (la boucle repart) : on change tout de suite, à ce motif.
    expect(avancerLaRadio(r, { station: 0, epoque: 4, silence: false }, DUREE + 0.05)).toEqual({ jouer: 'route-1986.mod', fondu: FONDUS.epoque, ordre: 0 });
  });

  it('se tait à la défaite et dans le noir de la fin', () => {
    const r = radioEteinte();
    avancerLaRadio(r, { station: 1, epoque: 2, silence: false }, null);
    expect(avancerLaRadio(r, { station: 1, epoque: 2, silence: true }, 30)).toEqual({ arreter: FONDUS.silence });
    expect(avancerLaRadio(r, { station: 1, epoque: 2, silence: true }, null)).toBeNull();
  });

  it('montre le nom de la station deux secondes après chaque appui', () => {
    const e = etatDeDepart(1, 4);
    e.mode = 'course';
    const conduite = { volant: 0, gaz: 0, frein: 0, radio: false };
    expect(nomDeLaStation(e)).toBeNull();
    expect(avancer(e, { ...conduite, radio: true })).toContain('station');
    // En 1986, l'autre station est celle d'aujourd'hui.
    expect(nomDeLaStation(e)).toBe('RADIO 2026');
    avancer(e, { ...conduite, radio: true });
    expect(nomDeLaStation(e)).toBe('MOTEUR SEUL');
    for (let i = 0; i < NOM_DE_LA_STATION.duree; i++) avancer(e, conduite);
    expect(nomDeLaStation(e)).toBeNull();
    avancer(e, { ...conduite, radio: true });
    expect(nomDeLaStation(e)).toBe('RADIO 1986');
  });

  it('suit le motif où en est le morceau, boucle comprise', () => {
    expect(ordreA(null)).toBe(0);
    expect(ordreA(0)).toBe(0);
    expect(ordreA(DUREE_DU_MOTIF * 4 + 0.01)).toBe(4);
    expect(ordreA(DUREE + DUREE_DU_MOTIF * 2 + 0.01)).toBe(2);
  });
});

describe('le moteur (src/route/musique.ts)', () => {
  it('tourne au ralenti à l’arrêt, monte dans chaque rapport et retombe au rapport suivant', () => {
    expect(regime(0, POINTE)).toBe(RALENTI);
    let avant = regime(0.5, POINTE);
    let changements = 0;
    for (let v = 1; v <= POINTE; v += 0.5) {
      const r = regime(v, POINTE);
      expect(r).toBeGreaterThanOrEqual(RALENTI);
      expect(r).toBeLessThanOrEqual(1);
      if (r < avant) changements++;
      avant = r;
    }
    // Quatre changements de rapport, cinq rapports.
    expect(changements).toBe(RAPPORTS.length - 2);
    expect(regime(POINTE, POINTE)).toBe(1);
    // En marche arrière, pareil qu'en avant.
    expect(regime(-10, POINTE)).toBe(regime(10, POINTE));
  });

  it('sonne grave au ralenti, plus aigu à fond', () => {
    expect(hauteurDuMoteur(0)).toBe(MOTEUR.grave);
    expect(hauteurDuMoteur(1)).toBe(MOTEUR.aigu);
    expect(hauteurDuMoteur(2)).toBe(MOTEUR.aigu);
    expect(MOTEUR.sousLaMusique).toBeLessThan(MOTEUR.seul);
  });
});
