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
  MESURE,
  ORDRE_DU_MENU,
  RENDEZ_VOUS,
  TEMPO,
  tempsDeLaMesure,
  tempsRecale,
} from '../src/ouverture/musique';
import { COUPS, FIN_INTRO, TEMPS, instantDuCoup } from '../src/ouverture/sequence';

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

  it('dure le temps de l’intro, puis tourne en boucle, sans autre silence que ses silences francs', async () => {
    const { dureesDuMorceau, sapinDeSaarburg } = await import('../src/music/noel');
    const { intro, boucle } = dureesDuMorceau();
    expect(intro).toBeCloseTo(DEBUT_DU_MENU, 6);
    expect(boucle).toBeCloseTo(36, 6);
    const Replayer = defineReplayer();
    const r = new Replayer(8000);
    r.command({ type: 'load', song: packSong(sapinDeSaarburg()) });
    r.command({ type: 'play' });
    // Par quarts de seconde : le plus long silence, et ce qui précède la cloche de la fonderie.
    const muets: boolean[] = [];
    for (let q = 0; q < Math.ceil((intro + boucle) * 4); q++) {
      const g = new Float32Array(2000);
      const d = new Float32Array(2000);
      r.render(g, d, 2000);
      let e = 0;
      for (let i = 0; i < 2000; i++) e += g[i] * g[i] + d[i] * d[i];
      muets.push(e < 1e-5);
    }
    const silences: [number, number][] = [];
    muets.forEach((m, q) => {
      if (!m) return;
      const dernier = silences.at(-1);
      if (dernier && dernier[1] === q / 4) dernier[1] = (q + 1) / 4;
      else silences.push([q / 4, (q + 1) / 4]);
    });
    // La cloche de la fonderie sonne seule (dans le jeu) : avant elle, un silence franc d'au moins 0,75 s ;
    // la musique revient moins d'une seconde après elle.
    const cloche = tempsDeLaMesure(RENDEZ_VOUS.cloche);
    const fonderie = silences.find(([a, b]) => a <= cloche && cloche < b);
    expect(fonderie).toBeDefined();
    expect(cloche - fonderie![0]).toBeGreaterThanOrEqual(0.75);
    expect(fonderie![1] - cloche).toBeLessThanOrEqual(1);
    // Ailleurs, aucun silence de plus de 1,25 s.
    for (const [a, b] of silences) if (a !== fonderie![0]) expect(b - a, `silence à ${a} s`).toBeLessThanOrEqual(1.25);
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
