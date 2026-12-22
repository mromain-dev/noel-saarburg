import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SongBuilder } from '../src/audio/mod/builder';
import { noteToPeriod, packSong, readMod, writeMod } from '../src/audio/mod/format';
import { bell, harp } from '../src/audio/mod/instruments';
import { defineReplayer } from '../src/audio/mod/replayer';
import { DUREE_MARCHE, TEMPS_MARCHE } from '../src/marche/trajet';
import { DUREE_MONTEE } from '../src/montee/montee';
import {
  CLOCHES,
  DEBUTS,
  DEBUT_DU_MENU,
  DEBUT_DU_MENU_COURT,
  MESURE,
  ORDRE_DU_MENU,
  RENDEZ_VOUS,
  TEMPO,
  tempsDeLaMesure,
  tempsRecale,
} from '../src/ouverture/musique';
import { COUPS, FIN_INTRO, TEMPS, instantDuCoup } from '../src/ouverture/sequence';
import { PAS } from '../src/config';
import { periodToNote, type ModSong } from '../src/audio/mod/format';
import { reprendre } from '../src/ville/combat';
import { CASE_DU_CHIEN } from '../src/ville/carte';
import { avancer } from '../src/ville/deplacement';
import { CORBEAU, PERCHOIRS } from '../src/ville/ennemis';
import { etatDeDepart } from '../src/ville/etat';
import {
  type Consigne,
  DUREE as DUREE_DE_LA_VILLE,
  DUREE_DU_MOTIF as DUREE_DU_MOTIF_DE_LA_VILLE,
  FONDUS as FONDUS_DE_LA_VILLE,
  LIGNES_PAR_MOTIF as LIGNES_PAR_MOTIF_DE_LA_VILLE,
  MORCEAUX as MORCEAUX_DE_LA_VILLE,
  MOTIFS as MOTIFS_DE_LA_VILLE,
  RETOUR,
  TEMPO as TEMPO_DE_LA_VILLE,
  avancerLaBascule,
  basculeNeuve,
  ordreA,
  reprendreLaBascule,
  tempsDeLOrdre,
} from '../src/ville/musique';
import { FIN } from '../src/ville/piece';

/** Un petit morceau d'essai : quelques notes de cloche et de harpe, au format ProTracker. */
function essai() {
  const s = new SongBuilder('essai');
  const cloche = s.add(bell());
  const harpe = s.add(harp());
  const p = s.pattern((w) => {
    w.track(0, cloche, 'D-2 - - - A-2 - - - F-2 - - - D-2 - - -', 4);
    w.track(1, harpe, 'D-1 F-1 A-1 D-2 . . . . D-1 F-1 A-1 D-2', 2);
  });
  return s.sequence([p], 0, 100).build();
}

describe('musique au format ProTracker', () => {
  it('connaît les notes de l’Amiga', () => {
    expect(noteToPeriod('C-1')).toBe(856);
    expect(noteToPeriod('C-2')).toBe(428);
  });

  it('écrit puis relit un module sans perte', () => {
    const song = essai();
    const bytes = writeMod(song);
    expect(String.fromCharCode(...bytes.slice(1080, 1084))).toBe('M.K.');
    const back = readMod(bytes);
    expect(back.order).toEqual(song.order);
    expect(back.patterns[0][0][0].period).toBe(noteToPeriod('D-2'));
  });

  it('repart au milieu du morceau avec le tempo écrit avant (le générique ouvert au mur)', () => {
    const Replayer = defineReplayer();
    const r = new Replayer(8000);
    const octets = new Uint8Array(readFileSync(new URL('../music/sapin-de-saarburg.mod', import.meta.url)));
    r.command({ type: 'load', song: packSong(readMod(octets)) });
    r.command({ type: 'play', order: 7 });
    expect(r.bpm).toBe(80);
    expect(r.speed).toBe(6);
  });

  it('se joue : le lecteur produit du son', () => {
    const Replayer = defineReplayer();
    const r = new Replayer(44100);
    r.command({ type: 'load', song: packSong(readMod(writeMod(essai()))) });
    r.command({ type: 'play' });
    const gauche = new Float32Array(44100);
    const droite = new Float32Array(44100);
    r.render(gauche, droite, gauche.length);
    let energie = 0;
    for (const v of gauche) energie += v * v;
    expect(energie).toBeGreaterThan(0);
  });
});

describe('les échantillons enregistrés (assets/sons/)', () => {
  it('tiennent dans un module ProTracker et bouclent sans saut', async () => {
    const { echantillon } = await import('../src/audio/mod/echantillons');
    const { readFileSync } = await import('node:fs');
    const { sons } = JSON.parse(readFileSync(new URL('../assets/sons/sons.json', import.meta.url), 'utf8')) as { sons: Record<string, unknown> };
    expect(Object.keys(sons).length).toBeGreaterThan(0);
    for (const nom of Object.keys(sons)) {
      const e = echantillon(nom, 64);
      // Longueurs comptées en mots de 2 octets, sur 16 bits : 131 070 octets au plus.
      expect(e.data.length % 2, nom).toBe(0);
      expect(e.data.length, nom).toBeLessThanOrEqual(131070);
      expect(e.name.length, nom).toBeLessThanOrEqual(22);
      if (e.loopLength) {
        expect(e.loopStart % 2, nom).toBe(0);
        expect(e.loopStart + e.loopLength, nom).toBe(e.data.length);
        // Au raccord, l'onde ne saute pas plus qu'entre deux échantillons voisins ordinaires.
        const saut = Math.abs(e.data[e.data.length - 1] - e.data[e.loopStart]);
        expect(saut, nom).toBeLessThan(40);
      }
    }
  });
});

describe('les sons des disquettes ST (assets/disquettes/)', () => {
  it('se lisent tous et tiennent dans un module ProTracker', async () => {
    const { disquette } = await import('../src/audio/mod/disquettes');
    const { readdirSync } = await import('node:fs');
    const dossier = new URL('../assets/disquettes/', import.meta.url);
    const chemins = readdirSync(dossier)
      .filter((d) => d.startsWith('st-'))
      .flatMap((d) => readdirSync(new URL(`${d}/`, dossier)).map((f) => `${d}/${f}`));
    expect(chemins.length).toBeGreaterThan(200);
    for (const c of chemins) {
      const e = disquette(c, 64);
      expect(e.data.length % 2, c).toBe(0);
      expect(e.data.length, c).toBeLessThanOrEqual(131070);
      expect(e.name.length, c).toBeLessThanOrEqual(22);
    }
  });

  it('trouve une boucle sans saut pour la flûte de Pan', async () => {
    const { disquette } = await import('../src/audio/mod/disquettes');
    const e = disquette('st-01/PanFlute', 64, { boucle: true, avant: 3900 });
    expect(e.loopStart + e.loopLength).toBe(e.data.length);
    expect(e.loopStart + e.loopLength).toBeLessThanOrEqual(3900);
    expect(Math.abs(e.data[e.data.length - 1] - e.data[e.loopStart])).toBeLessThan(40);
  });

  it('lit les enregistrements WAV de mes-sons, en 8 bits, à la bonne longueur', async () => {
    const { disquette, FREQUENCE_C3 } = await import('../src/audio/mod/disquettes');
    const { readdirSync, statSync } = await import('node:fs');
    const dossier = new URL('../assets/disquettes/mes-sons/', import.meta.url);
    const fichiers = readdirSync(dossier).filter((f) => f.endsWith('.wav'));
    expect(fichiers.length).toBe(19);
    for (const f of fichiers) {
      const e = disquette(`mes-sons/${f.replace('.wav', '')}`, 64);
      expect(e.name, f).toBe(f.replace('.wav', ''));
      expect(e.data.length, f).toBeGreaterThan(1000);
      expect(e.data.length, f).toBeLessThanOrEqual(131070);
      expect(e.name.length, f).toBeLessThanOrEqual(22);
      // Assez fort : le son n'est pas réduit à un murmure par la conversion.
      expect(Math.max(...e.data.map(Math.abs)), f).toBeGreaterThan(30);
      expect(statSync(new URL(f, dossier)).size).toBeGreaterThan(0);
    }
    // 44 100 Hz stéréo 16 bits : quatre octets par image, ramenés à 16 574 par seconde.
    const kick = disquette('mes-sons/RoomKick', 64).data.length;
    const attendu = ((statSync(new URL('RoomKick.wav', dossier)).size - 44) / 4 / 44100) * FREQUENCE_C3;
    expect(Math.abs(kick - attendu)).toBeLessThan(attendu * 0.02);
  });
});

describe('les instruments de Shadow of the Beast (assets/sotb/)', () => {
  it('se lisent tous et tiennent dans un module ProTracker', async () => {
    const { sotb } = await import('../src/audio/mod/sotb');
    const { readFileSync } = await import('node:fs');
    const catalogue = JSON.parse(readFileSync(new URL('../assets/sotb/sotb.json', import.meta.url), 'utf8')) as Record<string, unknown>;
    expect(Object.keys(catalogue).length).toBeGreaterThan(30);
    for (const nom of Object.keys(catalogue)) {
      const e = sotb(nom, 64);
      expect(e.data.length % 2, nom).toBe(0);
      expect(e.data.length, nom).toBeLessThanOrEqual(131070);
      if (e.loopLength) expect(e.loopStart + e.loopLength, nom).toBe(e.data.length);
    }
  });
});

describe('la musique de l’intro', () => {
  it('se construit, se relit, et le fichier de music/ est à jour', async () => {
    const { sapinDeSaarburg } = await import('../src/music/noel');
    const { readFileSync } = await import('node:fs');
    const octets = writeMod(sapinDeSaarburg());
    const fichier = new Uint8Array(readFileSync(new URL('../music/sapin-de-saarburg.mod', import.meta.url)));
    expect(Buffer.from(fichier).equals(Buffer.from(octets))).toBe(true);
    const song = readMod(octets);
    expect(song.samples.length).toBeLessThanOrEqual(31);
    // L'intro (9 motifs de 64 lignes, 108 s), puis la boucle de l'écran titre (3 motifs, 36 s).
    expect(song.order).toHaveLength(12);
    expect(song.restart).toBe(ORDRE_DU_MENU);
  });

  it('dure le temps de l’intro, puis tourne en boucle', async () => {
    const { dureesDuMorceau } = await import('../src/music/noel');
    const { intro, boucle } = dureesDuMorceau();
    expect(intro).toBeCloseTo(DEBUT_DU_MENU, 6);
    expect(boucle).toBeCloseTo(36, 6);
  });

  it('se joue d’un trait, l’intro entière et la courte : aucun trou, aucun à-coup d’une mesure à l’autre', async () => {
    const { sapinDeSaarburg, sapinDeSaarburgCourt } = await import('../src/music/noel');
    const Replayer = defineReplayer();
    const sr = 8000;
    for (const [nom, song, duree] of [
      ['entière', sapinDeSaarburg(), DEBUT_DU_MENU + 36],
      ['courte', sapinDeSaarburgCourt(), DEBUT_DU_MENU_COURT + 36],
    ] as const) {
      const r = new Replayer(sr);
      r.command({ type: 'load', song: packSong(song) });
      r.command({ type: 'play' });
      // Le niveau par quarts de seconde (les trous), et par mesures (les à-coups), en décibels.
      const niveaux = (secondes: number): number[] => {
        const n = Math.round(secondes * sr);
        const g = new Float32Array(n);
        const d = new Float32Array(n);
        r.render(g, d, n);
        const parts: number[] = [];
        for (let a = 0; a < n; a += sr / 4) {
          let e = 0;
          for (let i = a; i < a + sr / 4; i++) e += (g[i] * g[i] + d[i] * d[i]) / 2;
          parts.push(e / (sr / 4));
        }
        return parts;
      };
      const quarts = niveaux(duree);
      const db = (e: number) => 10 * Math.log10(e + 1e-9);
      expect(Math.min(...quarts.slice(1).map(db)), `l’intro ${nom} : le plus creux`).toBeGreaterThan(-26);
      const mesures = Array.from({ length: Math.round(duree / MESURE) }, (_, m) => db(quarts.slice(m * 9, m * 9 + 9).reduce((a, b) => a + b, 0) / 9));
      for (let m = 1; m < mesures.length; m++) expect(Math.abs(mesures[m] - mesures[m - 1]), `l’intro ${nom}, mesure ${m + 1}`).toBeLessThan(2.5);
    }
  });

  it('commence à la boucle de l’écran titre avec son tempo, filtre de l’Amiga éteint', async () => {
    const { sapinDeSaarburg } = await import('../src/music/noel');
    const song = sapinDeSaarburg();
    const effets = (ordre: number) => song.patterns[song.order[ordre]][0].map((c) => (c.effect << 8) | c.param);
    // Au début et à la boucle : filtre éteint (E01) ; la boucle redonne aussi le tempo (F, 80).
    expect(effets(0)).toContain(0xe01);
    expect(effets(ORDRE_DU_MENU)).toContain(0xf00 | TEMPO);
    expect(effets(ORDRE_DU_MENU)).toContain(0xe01);
    // Allumé, il étouffait la boîte à musique et noyait minuit sous les cloches (écoute de Gemini) : il ne s'allume nulle part.
    const allume = song.patterns.some((p) => p.some((ligne) => ligne.some((c) => c.effect === 0xe && c.param === 0x00)));
    expect(allume).toBe(false);
  });

  it('a des graves et du corps, comme les musiques Amiga de l’époque, sans saturer', async () => {
    const { sapinDeSaarburg } = await import('../src/music/noel');
    const sr = 11025;
    const Replayer = defineReplayer();
    const r = new Replayer(sr);
    r.command({ type: 'load', song: packSong(sapinDeSaarburg()) });
    r.command({ type: 'play' });
    const n = sr * 144;
    const g = new Float32Array(n);
    const d = new Float32Array(n);
    r.render(g, d, n);
    let crete = 0;
    for (let i = 0; i < n; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
    expect(crete).toBeLessThan(1);
    // Part de l'énergie sous 150 Hz et sous 500 Hz (filtres du second ordre).
    const sous = (fc: number) => {
      const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
      let y = 0;
      let y2 = 0;
      let e = 0;
      let total = 0;
      for (let i = 0; i < n; i++) {
        const x = (g[i] + d[i]) / 2;
        y += a * (x - y);
        y2 += a * (y - y2);
        e += y2 * y2;
        total += x * x;
      }
      return e / total;
    };
    expect(sous(150)).toBeGreaterThan(0.1);
    expect(sous(500)).toBeGreaterThan(0.4);
  });
});

describe('la musique mène l’intro (src/ouverture/musique.ts)', () => {
  it('donne ses rendez-vous à l’image sur des débuts de mesure', () => {
    expect(MESURE).toBeCloseTo(2.25, 9);
    expect(DEBUTS.montee).toBe(DUREE_MARCHE);
    expect(DEBUTS.fenetre).toBe(DUREE_MARCHE + DUREE_MONTEE);
    expect(DEBUT_DU_MENU).toBeCloseTo(DEBUTS.menu, 9);
    expect(DEBUTS.fenetre + FIN_INTRO).toBeCloseTo(DEBUTS.menu, 9);
    expect(TEMPS_MARCHE.cloche).toBeCloseTo(tempsDeLaMesure(RENDEZ_VOUS.cloche), 9);
    expect(DEBUTS.fenetre + TEMPS.degivrage).toBeCloseTo(tempsDeLaMesure(RENDEZ_VOUS.degivrage), 9);
    expect(DEBUTS.fenetre + TEMPS.etoile).toBeCloseTo(tempsDeLaMesure(RENDEZ_VOUS.etoile), 9);
    expect(DEBUTS.fenetre + TEMPS.finDuCalme).toBeCloseTo(tempsDeLaMesure(RENDEZ_VOUS.calme), 9);
    // Les douze coups : un par mesure, à partir de la mesure de minuit.
    for (let k = 1; k <= COUPS; k++) expect(DEBUTS.fenetre + instantDuCoup(k)).toBeCloseTo(tempsDeLaMesure(RENDEZ_VOUS.minuit + k - 1), 9);
    expect(ORDRE_DU_MENU).toBe(9);
  });

  it('recale l’image sur la musique, sauf pour un écart minuscule', () => {
    expect(tempsRecale(10, null, 0)).toBe(10);
    expect(tempsRecale(10, 10.03, 0)).toBe(10);
    expect(tempsRecale(10, 10.5, 0)).toBeCloseTo(10.5, 9);
    expect(tempsRecale(2, 49.7, DEBUTS.fenetre)).toBeCloseTo(1.7, 9);
  });

  it('fait sonner la cloche de la fonderie en si bémol, l’accord de la musique', () => {
    // La cloche enregistrée sonne ré 3 ; quatre demi-tons plus bas : si bémol.
    expect(12 * Math.log2(CLOCHES.fonderie.vitesse)).toBeCloseTo(-4, 9);
  });
});

describe('la musique de la ville (src/music/ville.ts, PLAN_LEVEL_1.md partie 4)', () => {
  type Construire = () => ModSong;
  const morceaux = async (): Promise<[string, Construire][]> => {
    const { villeDanger, villeLaNuit } = await import('../src/music/ville');
    return [
      [MORCEAUX_DE_LA_VILLE.nuit, villeLaNuit],
      [MORCEAUX_DE_LA_VILLE.danger, villeDanger],
    ];
  };

  /** Rend un module (ou son mélange avec un autre, en fondu enchaîné), en mono. */
  const rendre = (song: ModSong, secondes: number, sr = 11025, ordre = 0) => {
    const Replayer = defineReplayer();
    const r = new Replayer(sr);
    r.command({ type: 'load', song: packSong(song) });
    r.command({ type: 'play', order: ordre });
    const n = Math.round(sr * secondes);
    const g = new Float32Array(n);
    const d = new Float32Array(n);
    r.render(g, d, n);
    return { r, g, d };
  };

  /** La part de l'énergie sur les notes de ré mineur, et la note la plus présente (0 : do… 11 : si), de ré 1 à mi 6. */
  const tonalite = (x: Float32Array, sr: number) => {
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
    const reMineur = [2, 4, 5, 7, 9, 10, 0].reduce((a, k) => a + classes[k], 0) / total;
    return { reMineur, tonique: classes.indexOf(Math.max(...classes)) };
  };

  it('se relisent sans perte, et les fichiers de music/ sont à jour', async () => {
    const { readFileSync } = await import('node:fs');
    for (const [fichier, construire] of await morceaux()) {
      const octets = writeMod(construire());
      const surLeDisque = new Uint8Array(readFileSync(new URL(`../music/${fichier}`, import.meta.url)));
      expect(Buffer.from(surLeDisque).equals(Buffer.from(octets)), fichier).toBe(true);
      // Relu puis réécrit : les mêmes octets.
      expect(Buffer.from(writeMod(readMod(octets))).equals(Buffer.from(octets)), fichier).toBe(true);
      const song = readMod(octets);
      expect(song.samples.length, fichier).toBeLessThanOrEqual(31);
      expect(song.order, fichier).toHaveLength(MOTIFS_DE_LA_VILLE);
      expect(song.restart, fichier).toBe(0);
    }
  });

  it('produisent du son dans le lecteur, sans trou, sur tout le tour', async () => {
    for (const [fichier, construire] of await morceaux()) {
      const { g, d } = rendre(construire(), DUREE_DE_LA_VILLE, 8000);
      // Seconde par seconde : jamais muet.
      for (let s = 0; s < DUREE_DE_LA_VILLE; s++) {
        let e = 0;
        for (let i = s * 8000; i < (s + 1) * 8000; i++) e += g[i] * g[i] + d[i] * d[i];
        expect(e / 8000, `${fichier}, seconde ${s}`).toBeGreaterThan(1e-4);
      }
    }
  });

  it('gardent au moins 10 % de leur énergie sous 150 Hz, comme le « Sapin », sans saturer', async () => {
    const sr = 11025;
    for (const [fichier, construire] of await morceaux()) {
      const { g, d } = rendre(construire(), DUREE_DE_LA_VILLE, sr);
      let crete = 0;
      for (let i = 0; i < g.length; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
      expect(crete, fichier).toBeLessThan(1);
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
      expect(sous(150), fichier).toBeGreaterThan(0.1);
      // Du corps aussi : plus de 40 % sous 500 Hz.
      expect(sous(500), fichier).toBeGreaterThan(0.4);
    }
  });

  it('ont le même tempo : chaque motif le redonne, dure deux mesures (8 s), et la boucle tombe juste', async () => {
    for (const [fichier, construire] of await morceaux()) {
      const song = construire();
      song.order.forEach((p, i) => {
        const motif = song.patterns[p];
        const effets = (ligne: number) => motif[ligne].map((c) => (c.effect << 8) | c.param);
        // Le tempo et le filtre de l'Amiga au début de chaque motif : on peut commencer à n'importe lequel.
        expect(effets(0), `${fichier}, motif ${i}`).toContain(0xf00 | TEMPO_DE_LA_VILLE);
        expect(effets(1), `${fichier}, motif ${i}`).toContain(0xe00);
        // Il s'arrête à sa 32e ligne.
        expect(effets(LIGNES_PAR_MOTIF_DE_LA_VILLE - 1), `${fichier}, motif ${i}`).toContain(0xd00);
        for (let l = 0; l < LIGNES_PAR_MOTIF_DE_LA_VILLE - 1; l++) expect(effets(l).filter((e) => e >> 8 === 0xd), `${fichier}, ligne ${l}`).toEqual([]);
      });
      // Aucun autre changement de tempo ni de vitesse.
      const tempos = song.patterns.flatMap((p) => p.flatMap((ligne) => ligne.filter((c) => c.effect === 0xf).map((c) => c.param)));
      expect(new Set(tempos), fichier).toEqual(new Set([TEMPO_DE_LA_VILLE]));
      // Joué : un motif dure 8 s, le tour 2 min 8 s, puis il repart du premier motif.
      // (Pendant le dernier tic d'une ligne, le lecteur montre déjà la suivante : on regarde au milieu des lignes.)
      const { r } = rendre(song, DUREE_DU_MOTIF_DE_LA_VILLE - 0.1, 11025);
      expect([r.orderPos, r.row], fichier).toEqual([0, LIGNES_PAR_MOTIF_DE_LA_VILLE - 1]);
      const suivant = rendre(song, DUREE_DU_MOTIF_DE_LA_VILLE + 0.1, 11025).r;
      expect([suivant.orderPos, suivant.row], fichier).toEqual([1, 0]);
      const tour = rendre(song, DUREE_DE_LA_VILLE + 0.1, 11025).r;
      expect([tour.orderPos, tour.row], fichier).toEqual([0, 0]);
    }
  });

  it('ont la même tonalité : ré mineur, ré la note la plus présente', async () => {
    const sr = 11025;
    for (const [fichier, construire] of await morceaux()) {
      const { g, d } = rendre(construire(), DUREE_DE_LA_VILLE, sr);
      const mono = Float32Array.from(g, (v, i) => v + d[i]);
      const { reMineur, tonique } = tonalite(mono, sr);
      expect(reMineur, fichier).toBeGreaterThan(0.9);
      expect(tonique, fichier).toBe(2);
    }
  });

  it('passent de l’un à l’autre sans jurer : la même basse, la même nappe, motif par motif, et le fondu reste en ré mineur', async () => {
    const [[, nuit], [, danger]] = await morceaux();
    const a = nuit();
    const b = danger();
    // Voies 1 et 2 : les mêmes cases, les mêmes sons.
    for (let m = 0; m < MOTIFS_DE_LA_VILLE; m++) {
      for (let l = 0; l < LIGNES_PAR_MOTIF_DE_LA_VILLE; l++) {
        for (const voie of [0, 1]) expect(b.patterns[b.order[m]][l][voie], `motif ${m}, ligne ${l}, voie ${voie + 1}`).toEqual(a.patterns[a.order[m]][l][voie]);
      }
    }
    for (const i of [0, 1]) {
      expect(b.samples[i].name).toBe(a.samples[i].name);
      expect(Buffer.from(b.samples[i].data.buffer).equals(Buffer.from(a.samples[i].data.buffer))).toBe(true);
    }
    // Comme dans le jeu : la nuit joue depuis le motif 5 (la flûte) ; 3,7 s plus tard, un corbeau plonge.
    // Le danger part au début du motif où en est la nuit, et prend le relais en fondu.
    const sr = 11025;
    const avant = 3.7;
    const ordre = ordreA(tempsDeLOrdre(5) + avant);
    expect(ordre).toBe(5);
    const nuitJouee = rendre(a, avant + 4, sr, 5);
    const dangerJoue = rendre(b, 4, sr, ordre);
    const debut = Math.round(avant * sr);
    const fondu = Math.round(FONDUS_DE_LA_VILLE.danger * sr);
    const melange = new Float32Array(nuitJouee.g.length);
    for (let i = 0; i < melange.length; i++) {
      const k = i - debut;
      const part = k < 0 ? 0 : Math.min(1, k / fondu);
      melange[i] = (nuitJouee.g[i] + nuitJouee.d[i]) * (1 - part) + (k >= 0 ? (dangerJoue.g[k] + dangerJoue.d[k]) * part : 0);
    }
    // Les quatre secondes autour du passage.
    const passage = melange.subarray(debut - 2 * sr, debut + 2 * sr);
    expect(tonalite(passage, sr).reMineur).toBeGreaterThan(0.9);
  });

  it('ne jouent que leur partition : la flûte, les cordes et la cloche suivent les notes écrites ; les percussions frappent, sans mélodie', async () => {
    const { CLOCHES, CORDES, FLUTE, PLAN, villeDanger, villeLaNuit } = await import('../src/music/ville');
    /** Les notes d'un son, par ligne depuis le début du morceau. */
    const notesDe = (song: ModSong, nom: string) => {
      const i = song.samples.findIndex((s) => s.name === nom) + 1;
      expect(i, nom).toBeGreaterThan(0);
      const notes: string[] = [];
      song.order.forEach((p, m) =>
        song.patterns[p].forEach((ligne, l) =>
          ligne.forEach((c, v) => {
            if (c.period && c.sample === i) notes.push(`${m * LIGNES_PAR_MOTIF_DE_LA_VILLE + l}:${v + 1}:${periodToNote(c.period)}`);
          }),
        ),
      );
      return notes.sort();
    };
    const nuit = villeLaNuit();
    const danger = villeDanger();
    for (const song of [nuit, danger]) {
      expect(notesDe(song, 'basse-profonde')).toEqual(PLAN.map((p, m) => `${m * LIGNES_PAR_MOTIF_DE_LA_VILLE}:1:${p.basse}`).sort());
      expect(notesDe(song, 'chateau-7')).toEqual(PLAN.map((p, m) => `${m * LIGNES_PAR_MOTIF_DE_LA_VILLE}:2:${p.nappe}`).sort());
    }
    // La flûte : la partition écrite ici, à gauche, et son écho trois lignes plus tard, à droite. Rien d'autre.
    const flute: string[] = [];
    for (const [m, [depart, notes]] of Object.entries(FLUTE)) {
      let l = Number(m) * LIGNES_PAR_MOTIF_DE_LA_VILLE + depart;
      for (const [note, duree] of notes) {
        if (note !== '.') flute.push(`${l}:4:${note}`, `${l + 3}:3:${note}`);
        l += duree;
      }
    }
    expect(notesDe(nuit, 'arbre-4')).toEqual(flute.sort());
    expect(notesDe(nuit, 'ii-jeu-bis-1')).toEqual(Object.entries(CORDES).map(([m, note]) => `${Number(m) * LIGNES_PAR_MOTIF_DE_LA_VILLE}:4:${note}`).sort());
    expect(notesDe(nuit, 'cloche')).toHaveLength(CLOCHES.length);
    // Le danger : des percussions, deux hauteurs au plus chacune (des frappes, pas une mélodie), et pas de flûte.
    for (const nom of ['battement', 'chateau-3', 'ii-jeu-bis-3']) {
      expect(new Set(notesDe(danger, nom).map((n) => n.split(':')[2])).size, nom).toBeLessThanOrEqual(2);
    }
    expect(danger.samples.map((s) => s.name)).not.toContain('arbre-4');
  });

  it('réaccorde un son sans casser sa boucle', async () => {
    const { accorder } = await import('../src/music/ville');
    const { sotb } = await import('../src/audio/mod/sotb');
    const cordes = sotb('ii-jeu-bis-1', 64);
    const juste = accorder(cordes, -20);
    // 20 cents plus bas : le son dure 1,2 % de plus.
    expect(juste.data.length / cordes.data.length).toBeCloseTo(2 ** (20 / 1200), 2);
    expect(juste.data.length % 2).toBe(0);
    expect(juste.loopStart % 2).toBe(0);
    expect(juste.loopStart + juste.loopLength).toBe(juste.data.length);
    expect(Math.abs(juste.data[juste.data.length - 1] - juste.data[juste.loopStart])).toBeLessThan(40);
  });
});

describe('la bascule entre la nuit et le danger (src/ville/musique.ts)', () => {
  it('passe au danger tout de suite, et revient à la nuit cinq secondes après le dernier danger', () => {
    const b = basculeNeuve();
    expect(avancerLaBascule(b, [])).toBeNull();
    expect(avancerLaBascule(b, ['croasse', 'danger'])).toEqual({ jouer: 'danger', fondu: FONDUS_DE_LA_VILLE.danger });
    expect(avancerLaBascule(b, ['danger'])).toBeNull();
    expect(avancerLaBascule(b, ['calme'])).toBeNull();
    for (let i = 1; i < RETOUR; i++) expect(avancerLaBascule(b, []), `pas ${i}`).toBeNull();
    expect(avancerLaBascule(b, [])).toEqual({ jouer: 'nuit', fondu: FONDUS_DE_LA_VILLE.retour });
    expect(RETOUR * PAS).toBeCloseTo(5, 9);
    // Un nouveau danger pendant le compte l'annule.
    avancerLaBascule(b, ['danger']);
    avancerLaBascule(b, ['calme']);
    for (let i = 0; i < RETOUR - 10; i++) avancerLaBascule(b, []);
    expect(avancerLaBascule(b, ['danger'])).toBeNull();
    for (let i = 0; i < 2 * RETOUR; i++) expect(avancerLaBascule(b, [])).toBeNull();
    expect(b.morceau).toBe('danger');
  });

  it('ne change pas de morceau à chaque plongeon : la nuit attend plus longtemps qu’un corbeau ne se repose', () => {
    expect(RETOUR).toBeGreaterThan(CORBEAU.reposMin + CORBEAU.reposEcart);
    // Une vraie partie : Peter s'arrête dix secondes à une case d'un corbeau, puis s'en va.
    const etat = { ...etatDeDepart(), x: PERCHOIRS[0].x - 1, y: PERCHOIRS[0].y, direction: 'est' as const };
    const b = basculeNeuve();
    const consignes: Consigne[] = [];
    let pas = 0;
    let finDuDernierDanger = -1;
    let plongeons = 0;
    const jouerUnPas = () => {
      const ev = avancer(etat, null);
      if (ev.includes('danger')) plongeons++;
      if (ev.includes('calme')) finDuDernierDanger = pas;
      const c = avancerLaBascule(b, ev);
      if (c) consignes.push(c);
      pas++;
    };
    for (let i = 0; i < 500; i++) jouerUnPas();
    expect(plongeons).toBeGreaterThanOrEqual(3);
    expect(consignes).toEqual([{ jouer: 'danger', fondu: FONDUS_DE_LA_VILLE.danger }]);
    expect(etat.mode).toBe('marche');
    // Il s'en va, loin des corbeaux : la nuit revient une seule fois, cinq secondes après la fin du dernier plongeon.
    etat.x = 1;
    etat.y = 4;
    const depart = pas;
    while (consignes.length < 2 && pas < depart + 1000) jouerUnPas();
    expect(consignes[1]).toEqual({ jouer: 'nuit', fondu: FONDUS_DE_LA_VILLE.retour });
    expect(pas - finDuDernierDanger).toBe(RETOUR + 1);
    expect((pas - depart) * PAS).toBeLessThanOrEqual(7);
  });

  it('s’efface à la défaite, se tait pendant l’écran « Guru Meditation », puis la nuit revient', () => {
    // Peter va au chien les mains vides, sans reculer.
    const etat = { ...etatDeDepart(), x: CASE_DU_CHIEN.x + 1, y: CASE_DU_CHIEN.y, direction: 'ouest' as const };
    const b = basculeNeuve();
    const consignes: Consigne[] = [];
    for (let i = 0; i < 1000 && etat.mode !== 'defaite'; i++) {
      const c = avancerLaBascule(b, avancer(etat, null));
      if (c) consignes.push(c);
    }
    expect(etat.mode).toBe('defaite');
    expect(consignes).toEqual([{ jouer: 'danger', fondu: FONDUS_DE_LA_VILLE.danger }, { arreter: FONDUS_DE_LA_VILLE.defaite }]);
    // Pendant l'écran de défaite, plus rien, même si un danger arrivait.
    expect(avancerLaBascule(b, ['danger'])).toBeNull();
    // Le joueur repart : Peter reprend sur la place, la nuit revient.
    reprendre(etat);
    expect(reprendreLaBascule(b)).toEqual({ jouer: 'nuit', fondu: FONDUS_DE_LA_VILLE.reprise });
    expect(avancerLaBascule(b, ['danger'])).toEqual({ jouer: 'danger', fondu: FONDUS_DE_LA_VILLE.danger });
  });

  it('s’éteint avec l’image quand Peter touche le chat en peluche', () => {
    const b = basculeNeuve();
    expect(avancerLaBascule(b, ['chat'])).toEqual({ arreter: FONDUS_DE_LA_VILLE.fin });
    expect(FONDUS_DE_LA_VILLE.fin).toBeCloseTo((FIN.eclat + FIN.fondu) * PAS, 9);
    expect(avancerLaBascule(b, ['danger'])).toBeNull();
  });

  it('retrouve le motif où en est un morceau, d’après sa position', () => {
    expect(ordreA(null)).toBe(0);
    expect(ordreA(0)).toBe(0);
    expect(ordreA(7.99)).toBe(0);
    expect(ordreA(8)).toBe(1);
    expect(ordreA(DUREE_DE_LA_VILLE + 17)).toBe(2);
    for (let m = 0; m < MOTIFS_DE_LA_VILLE; m++) expect(ordreA(tempsDeLOrdre(m))).toBe(m);
  });
});
