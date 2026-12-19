import { describe, expect, it } from 'vitest';
import { PAS } from '../src/config';
import { PasFixe } from '../src/core/pasFixe';

describe('pas fixes à 50 par seconde', () => {
  it('joue le même nombre de pas quelle que soit la fréquence de l’écran', () => {
    for (const hz of [30, 60, 75, 120, 144]) {
      const h = new PasFixe(PAS);
      let pas = 0;
      for (let i = 0; i < hz * 10; i++) h.avancer(1 / hz, () => pas++);
      // Dix secondes : 500 pas, à un pas près selon l'arrondi de la dernière image.
      expect(Math.abs(pas - 500)).toBeLessThanOrEqual(1);
    }
  });

  it('ne rattrape pas une longue pause', () => {
    const h = new PasFixe(PAS, 5);
    let pas = 0;
    expect(h.avancer(30, () => pas++)).toBe(5);
    expect(h.fraction).toBe(0);
  });

  it('ignore un temps nul ou négatif', () => {
    const h = new PasFixe(PAS);
    expect(h.avancer(0, () => undefined)).toBe(0);
    expect(h.avancer(-1, () => undefined)).toBe(0);
  });

  it('arrêtée, ne joue plus un seul pas, pas même ceux qui restaient dans l’image', () => {
    const h = new PasFixe(PAS);
    let departs = 0;
    // Cinq pas dans une seule image ; au premier, l'écran passe la main.
    const n = h.avancer(5 * PAS, () => {
      departs++;
      h.arreter();
    });
    expect(n).toBe(1);
    expect(departs).toBe(1);
    expect(h.arretee).toBe(true);
    expect(h.avancer(1, () => departs++)).toBe(0);
    expect(departs).toBe(1);
  });
});
