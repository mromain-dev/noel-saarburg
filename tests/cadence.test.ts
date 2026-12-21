import { describe, expect, it } from 'vitest';
import { PAS } from '../src/config';
import { Cadence } from '../src/core/cadence';
import { PasFixe } from '../src/core/pasFixe';

/** Fait tourner un écran à `hz` images par seconde pendant une seconde ; `cout` : le temps d'un dessin, en ms. Rend le nombre de dessins. */
function uneSeconde(hz: number, lisse: boolean, cout: number): { dessins: number; pas: number } {
  let horlogeDuDessin = 0;
  const cadence = new Cadence(lisse, () => horlogeDuDessin);
  const horloge = new PasFixe(PAS);
  let dessins = 0;
  let pas = 0;
  for (let i = 0; i < hz; i++) {
    const n = horloge.avancer(1 / hz, () => pas++);
    if (cadence.image(n, 1000 / hz, () => (horlogeDuDessin += cout))) dessins++;
  }
  return { dessins, pas };
}

describe('la cadence du dessin (src/core/cadence.ts)', () => {
  it('un écran qui ne glisse pas ne se redessine que si un pas a été joué : 50 images par seconde, quel que soit l’écran', () => {
    for (const hz of [60, 90, 120, 144, 240]) {
      const { dessins, pas } = uneSeconde(hz, false, 5);
      expect(pas).toBeGreaterThanOrEqual(49);
      expect(dessins).toBeGreaterThanOrEqual(49);
      expect(dessins).toBeLessThanOrEqual(51);
    }
  });

  it('à 50 Hz, chaque image de l’écran joue un pas et se dessine', () => {
    expect(uneSeconde(50, false, 5).dessins).toBe(50);
    expect(uneSeconde(50, true, 5).dessins).toBe(50);
  });

  it('un écran qui glisse garde toutes ses images à 60 Hz, même lourd', () => {
    expect(uneSeconde(60, true, 14).dessins).toBe(60);
  });

  it('un écran qui glisse, lourd, ne se dessine pas à chaque image d’un écran rapide', () => {
    for (const hz of [90, 120, 144, 240]) {
      const { dessins } = uneSeconde(hz, true, 6);
      expect(dessins).toBeGreaterThanOrEqual(49);
      // 50 images pour les 50 pas, plus celles qui comblent un trou de 15 ms sans pas : bien moins que l'écran n'en demande.
      expect(dessins).toBeLessThanOrEqual(Math.min(100, hz * 0.8));
    }
  });

  it('un écran qui glisse, léger, profite de toutes les images d’un écran rapide', () => {
    expect(uneSeconde(120, true, 1).dessins).toBe(120);
    expect(uneSeconde(144, true, 1).dessins).toBe(144);
  });

  it('dessine toujours la première image, et celle qui suit `forcer`', () => {
    const cadence = new Cadence(false, () => 0);
    let dessins = 0;
    expect(cadence.image(0, 16, () => dessins++)).toBe(true);
    expect(cadence.image(0, 16, () => dessins++)).toBe(false);
    cadence.forcer();
    expect(cadence.image(0, 16, () => dessins++)).toBe(true);
    expect(dessins).toBe(2);
  });
});
