import { describe, expect, it } from 'vitest';
import { rgb } from '../src/gfx/palette';
import { AMBIANCES, ETOILES, PALIERS_DE_L_HEURE, ambiance, auPalier, couleurDuCiel, nuit, plier, soleil, tableDeLHeure } from '../src/route/ciel';
import { PALETTE } from '../src/route/dessins';
import { heureDe } from '../src/route/etat';
import { HORIZON } from '../src/route/projection';
import { BRILLE } from '../src/route/rendu';
import { ETAPES } from '../src/route/trace';

const PAS = 1 / (4 * PALIERS_DE_L_HEURE);

describe('l’horloge du ciel (src/route/ciel.ts)', () => {
  it('va de 0 à 1,5 sur toute la course, sans jamais reculer', () => {
    expect(heureDe(0, 0)).toBe(0);
    expect(heureDe(ETAPES.length - 1, 1)).toBe(1.5);
    let avant = -1;
    for (let etape = 0; etape < ETAPES.length; etape++)
      for (let k = 0; k <= 10; k++) {
        const h = heureDe(etape, k / 10);
        expect(h).toBeGreaterThanOrEqual(avant);
        avant = h;
      }
  });

  it('finit toujours la cinquième étape en pleine nuit', () => {
    expect(nuit(heureDe(4, 1))).toBe(1);
    expect(nuit(heureDe(4, 0.9))).toBeGreaterThan(0.75);
  });

  it('avance par paliers : deux heures voisines ne diffèrent que d’un palier', () => {
    for (let k = 0; k < 1.5 / PAS; k++) {
      const a = auPalier(k * PAS);
      const b = auPalier((k + 1) * PAS);
      expect(b - a).toBeCloseTo(PAS, 9);
      // Le ciel, ligne par ligne, et l'ambiance ne bougent que d'un petit pas.
      for (const y of [0, 30, 60, HORIZON]) {
        const ca = couleurDuCiel(a, y);
        const cb = couleurDuCiel(b, y);
        for (let c = 0; c < 3; c++) expect(Math.abs(ca[c] - cb[c])).toBeLessThanOrEqual(16);
      }
      const la = ambiance(a);
      const lb = ambiance(b);
      for (let c = 0; c < 3; c++) expect(Math.abs(la[c] - lb[c])).toBeLessThanOrEqual(0.1);
    }
    // Entre deux paliers, l'heure ne change rien.
    expect(couleurDuCiel(6 * PAS + PAS * 0.3, 40)).toEqual(couleurDuCiel(6 * PAS, 40));
  });

  it('passe par le jour, le soir, la nuit et l’aube', () => {
    expect(couleurDuCiel(0, HORIZON)).toEqual(rgb('#dce8f8'));
    expect(couleurDuCiel(0.25, HORIZON)).toEqual(rgb('#ffb060'));
    expect(couleurDuCiel(0.5, 0)).toEqual(rgb('#000008'));
    expect(ambiance(0.75)).toEqual(AMBIANCES.aube);
    expect(nuit(0)).toBe(0);
    expect(nuit(0.5)).toBe(1);
    // Le soir, le soleil est bas, à gauche et devant ; à midi, il est haut.
    expect(soleil(0.25).vers[0]).toBeLessThan(0);
    expect(soleil(0).vers[1]).toBeGreaterThan(soleil(0.25).vers[1]);
  });

  it('plie la lumière : jamais plus que la couleur du dessin', () => {
    expect(plier(0.5)).toBe(0.5);
    expect(plier(0.8)).toBeCloseTo(0.8, 9);
    expect(plier(1.4)).toBe(1);
    expect(plier(5)).toBe(1);
    expect(plier(-1)).toBe(0);
    for (let l = 0; l < 3; l += 0.05) expect(plier(l + 0.05)).toBeGreaterThanOrEqual(plier(l));
  });

  it('fait la table de l’heure : de jour, la palette telle quelle ; la nuit, plus sombre ; ce qui brille ne change pas', () => {
    const palette = PALETTE.map(rgb);
    const jour = tableDeLHeure(palette, 0, BRILLE);
    expect(jour).toEqual(palette);
    const n = tableDeLHeure(palette, 0.5, BRILLE);
    palette.forEach((c, i) => {
      if (BRILLE.has(i)) expect(n[i]).toEqual(c);
      else for (let k = 0; k < 3; k++) expect(n[i][k]).toBeLessThanOrEqual(c[k]);
    });
    // La nuit est bleue : le bleu y garde plus que le rouge.
    const neige = n[1];
    expect(neige[2] / 255).toBeGreaterThan(neige[0] / 238);
  });

  it('sème les étoiles dans tout le ciel, au-dessus de l’horizon', () => {
    expect(new Set(ETOILES.map((e) => e.x >> 4)).size).toBeGreaterThan(14);
    expect(new Set(ETOILES.map((e) => e.y >> 3)).size).toBeGreaterThan(8);
    for (const e of ETOILES) expect(e.y).toBeLessThan(HORIZON);
  });
});
