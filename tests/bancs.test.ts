import { describe, expect, it } from 'vitest';
import { nomDeLHeure } from '../src/scenes/bancDeLaRoute';
import { valables } from '../src/scenes/memoireDuBanc';

describe('les bancs de réglage', () => {
  it('une mémoire abîmée ne garde que les valeurs du bon genre', () => {
    const modele = { creux: true, profondeur: 0.5, heure: 1 };
    expect(valables({ creux: null, profondeur: 'beaucoup', heure: Number.NaN, autre: 3 }, modele)).toEqual({});
    expect(valables({ creux: false, profondeur: 0.8 }, modele)).toEqual({ creux: false, profondeur: 0.8 });
  });

  it('nomme toute heure, même hors des repères', () => {
    for (const h of [-1, 0, 0.6, 1.5, 3]) expect(nomDeLHeure(h)).not.toContain('undefined');
  });
});
