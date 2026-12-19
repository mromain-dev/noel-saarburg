import { describe, expect, it } from 'vitest';
import { glyphPixels, pointsDuGlyphe } from '../src/gfx/glyphs';

describe('les points d’un glyphe, gardés', () => {
  it('donnent les pixels de glyphPixels, en capitale, à plat (x, y, x, y…)', () => {
    for (const ch of 'AZaz09ÉéÇ♦·!?- ') {
      const attendu = glyphPixels(ch.toUpperCase()).flat();
      expect(Array.from(pointsDuGlyphe(ch.charCodeAt(0)))).toEqual(attendu);
    }
  });

  it('sont faits une fois par caractère : un écran qui écrit à chaque image ne jette rien', () => {
    expect(pointsDuGlyphe(65)).toBe(pointsDuGlyphe(65));
  });
});
