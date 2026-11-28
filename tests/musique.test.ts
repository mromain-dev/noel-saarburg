import { describe, expect, it } from 'vitest';
import { SongBuilder } from '../src/audio/mod/builder';
import { noteToPeriod, packSong, readMod, writeMod } from '../src/audio/mod/format';
import { bell, harp } from '../src/audio/mod/instruments';
import { defineReplayer } from '../src/audio/mod/replayer';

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
    expect(song.order.length).toBe(6);
  });

  it('dure moins d’une minute par tour et produit du son tout du long', async () => {
    const { dureeDuMorceau, sapinDeSaarburg } = await import('../src/music/noel');
    expect(dureeDuMorceau()).toBeLessThan(60);
    const Replayer = defineReplayer();
    const r = new Replayer(8000);
    r.command({ type: 'load', song: packSong(sapinDeSaarburg()) });
    r.command({ type: 'play' });
    const secondes = Math.ceil(dureeDuMorceau());
    const silences: number[] = [];
    for (let s = 0; s < secondes; s++) {
      const g = new Float32Array(8000);
      const d = new Float32Array(8000);
      r.render(g, d, 8000);
      let e = 0;
      for (const v of g) e += v * v;
      if (e < 1e-4) silences.push(s);
    }
    expect(silences).toEqual([]);
  });

  it('a des graves et du corps, comme les musiques Amiga de l’époque', async () => {
    const { sapinDeSaarburg } = await import('../src/music/noel');
    const sr = 11025;
    const Replayer = defineReplayer();
    const r = new Replayer(sr);
    r.command({ type: 'load', song: packSong(sapinDeSaarburg()) });
    r.command({ type: 'play' });
    const n = sr * 40;
    const g = new Float32Array(n);
    const d = new Float32Array(n);
    r.render(g, d, n);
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
    expect(sous(150)).toBeGreaterThan(0.06);
    expect(sous(500)).toBeGreaterThan(0.3);
  });
});
