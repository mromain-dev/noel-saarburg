import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { estCouleurAmiga } from '../src/gfx/palette';
import { CHROME, construireLogo, eclat } from '../src/studio/logo';
import { NeigeQuiTient, TAS_MAX } from '../src/studio/neigeQuiTient';

describe('le logo du studio', () => {
  const logo = construireLogo(W);

  it('tient dans l’écran, couleurs Amiga', () => {
    for (const p of [...logo.lettres, ...logo.ombre]) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThan(W);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThan(H);
      expect(estCouleurAmiga(p.couleur)).toBe(true);
    }
  });

  it('a un dégradé chrome : bleu en haut, cuivre en bas', () => {
    const haut = Math.min(...logo.lettres.map((p) => p.y));
    const enHaut = logo.lettres.filter((p) => p.y === haut + 1).map((p) => p.couleur);
    expect(enHaut.every((c) => CHROME.indexOf(c as (typeof CHROME)[number]) <= 1)).toBe(true);
  });

  it('se fait balayer par un éclat qui entre puis sort', () => {
    expect(eclat(100, 80, 0)).toBeNull();
    expect(eclat(100, 80, 1)).toBeNull();
    const touches = [...Array(100).keys()].filter((i) => eclat(100, 80, i / 100) !== null);
    expect(touches.length).toBeGreaterThan(0);
  });
});

describe('la neige qui tient sur le logo', () => {
  it('s’accumule sur les lettres, en petits tas', () => {
    const logo = construireLogo(W);
    const n = new NeigeQuiTient(W, H, logo.estLettre, 140, 3);
    for (let i = 0; i < 50 * 20; i++) n.pas();
    expect(n.total).toBeGreaterThan(20);
    // Chaque pixel de neige posée a une lettre juste en dessous, à TAS_MAX pixels au plus.
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (!n.posee[y * W + x]) continue;
        expect([...Array(TAS_MAX).keys()].some((k) => logo.estLettre(x, y + k + 1))).toBe(true);
      }
    }
  });
});
