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
