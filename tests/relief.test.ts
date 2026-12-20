import { describe, expect, it } from 'vitest';
import type { CarteDeRelief } from '../src/gfx/lumiere';
import { DUREE_DE_LA_NEIGE, NEIGE_MAX, RELIEF_ETEINT, creux, neigeDesRebords, neigeTombee, niveauDuMur, ombreDuRelief, parallaxe } from '../src/gfx/relief';

/** Une carte de L × H, à la hauteur que `h` donne à chaque pixel, toute pleine. */
function carte(L: number, H: number, h: (x: number, y: number) => number): CarteDeRelief {
  const hauteurs = new Float32Array(L * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) hauteurs[y * L + x] = h(x, y);
  return { largeur: L, hauteur: H, hauteurs, pleins: new Uint8Array(L * H).fill(1) };
}

describe('le relief au-delà de la lumière (src/gfx/relief.ts)', () => {
  it('a un repère tout éteint', () => {
    expect(RELIEF_ETEINT).toMatchObject({ creux: false, parallaxe: false, neige: false });
  });

  it('prend la médiane des pixels pleins pour le niveau du mur', () => {
    // Un mur à 0,5, une fenêtre en retrait à 0,2 sur un quart de l'image.
    const c = carte(20, 20, (x, y) => (x >= 5 && x < 15 && y >= 5 && y < 15 ? 0.2 : 0.5));
    expect(niveauDuMur(c)).toBeCloseTo(0.5);
  });

  it('assombrit le fond d’un creux, pas le mur plat', () => {
    const c = carte(30, 30, (x, y) => (x >= 12 && x < 18 && y >= 12 && y < 18 ? 0 : 0.6));
    const o = creux(c, 8);
    expect(o[15 * 30 + 15]).toBeGreaterThan(0.4);
    expect(o[3 * 30 + 3]).toBe(0);
    // Calculé une fois, puis gardé.
    expect(creux(c, 8)).toBe(o);
  });

  it('entasse la neige au-dessus d’un rebord qui avance, en tas qui montent avec la neige tombée', () => {
    // Un mur à 0,5 ; un appui qui avance (0,9) sur la ligne 20 ; une étagère en retrait (0,2 puis 0,4) sur la ligne 30.
    const c = carte(40, 40, (_x, y) => (y === 20 ? 0.9 : y === 30 ? 0.4 : y === 29 ? 0.2 : 0.5));
    const s = neigeDesRebords(c, 8);
    const L = 40;
    for (let x = 0; x < L; x++) {
      // Juste au-dessus de l'appui : de la neige, tôt.
      expect(s[19 * L + x]).toBeLessThan(0.4);
      // Plus haut, plus tard, et jamais au-delà de NEIGE_MAX pixels.
      expect(s[(19 - NEIGE_MAX) * L + x]).toBe(Number.POSITIVE_INFINITY);
      if (Number.isFinite(s[18 * L + x])) expect(s[18 * L + x]).toBeGreaterThan(s[19 * L + x]);
      // Ni sur le mur plat, ni derrière la vitrine.
      expect(s[10 * L + x]).toBe(Number.POSITIVE_INFINITY);
      expect(s[29 * L + x]).toBe(Number.POSITIVE_INFINITY);
    }
    expect(neigeTombee({ ...RELIEF_ETEINT, neigeTombee: null }, DUREE_DE_LA_NEIGE / 2)).toBeCloseTo(0.5);
    expect(neigeTombee({ ...RELIEF_ETEINT, neigeTombee: 0.3 }, 1000)).toBe(0.3);
  });

  it('fait glisser ce qui est en retrait dans le sens du regard, et laisse le mur en place', () => {
    // Le mur à 0,5 ; une fenêtre en retrait (0) de x = 10 à 29.
    const c = carte(40, 10, (x) => (x >= 10 && x < 30 ? 0 : 0.5));
    // Sur le mur : le même pixel.
    expect(parallaxe(c, 5.5, 5.5, 1, 0, 8)).toBe(5 * 40 + 5);
    // Au fond de la fenêtre, le regard vers la droite : on voit plus à droite (4 pixels d'enfoncement).
    const j = parallaxe(c, 15.5, 5.5, 1, 0, 8);
    expect(j % 40).toBe(19);
    // Le regard vers la gauche : plus à gauche.
    expect(parallaxe(c, 15.5, 5.5, -1, 0, 8) % 40).toBe(11);
  });

  it('cache la lampe à ce qui est derrière une bosse, pas à ce qui est devant (gardé pour la route)', () => {
    // Un mur à 0,3 ; une bosse haute (1) de x = 20 à 23.
    const c = carte(40, 10, (x) => (x >= 20 && x < 24 ? 1 : 0.3));
    // La lampe à droite, rasante : le pixel à gauche de la bosse est dans son ombre.
    expect(ombreDuRelief(c, 18, 5, 2, 0, 8)).toBe(1);
    // La lampe à gauche : rien ne le cache.
    expect(ombreDuRelief(c, 18, 5, -2, 0, 8)).toBe(0);
    // Loin de la bosse, la lampe passe par-dessus.
    expect(ombreDuRelief(c, 2, 5, 0.5, 0, 8)).toBe(0);
    // La lampe en face : pas d'ombre.
    expect(ombreDuRelief(c, 18, 5, 0, 0, 8)).toBe(0);
  });
});
