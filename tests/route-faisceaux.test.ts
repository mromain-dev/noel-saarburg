import { describe, expect, it } from 'vitest';
import { W } from '../src/config';
import { phares } from '../src/route/lumiere';
import { CAMERA_H, FOCALE, HORIZON } from '../src/route/projection';
import { tableDesFaisceaux } from '../src/route/rendu';

describe('les faisceaux dans l’air', () => {
  it('la table rend la même lumière que le calcul prise par prise', () => {
    const PRISES = [6.5, 9, 12, 16, 21, 27, 35, 45, 58];
    const table = tableDesFaisceaux();
    const largeur = W - 120;
    for (const [x, y] of [[60, HORIZON - 30], [160, HORIZON + 20], [200, 180], [W - 61, 211]]) {
      const cy = (y + 0.5 - HORIZON) / FOCALE;
      const q = ((y - (HORIZON - 30)) * largeur + (x - 60)) * (PRISES.length + 1);
      let somme = 0;
      let avant = 4.5;
      expect(table[q]).toBe(0);
      PRISES.forEach((Z, k) => {
        somme += phares(((x + 0.5 - W / 2) * Z) / FOCALE, CAMERA_H - cy * Z, Z, 0, 0, -1) * (Z - avant);
        avant = Z;
        expect(table[q + k + 1]).toBe(somme);
      });
    }
  });

  it('elle n’est faite qu’une fois', () => {
    expect(tableDesFaisceaux()).toBe(tableDesFaisceaux());
  });
});
