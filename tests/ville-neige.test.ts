import { describe, expect, it } from 'vitest';
import { VUE } from '../src/ville/interface';
import { NeigeDeLaVille, PLANS, VITESSE_DU_TRAIT, cheminDuVent, forceDuVent } from '../src/ville/neige';
import { cameraDe } from '../src/ville/vue';

describe('le vent de la ville', () => {
  it('sa force reste entre 0 et 1, et passe du calme à la rafale', () => {
    let min = 1;
    let max = 0;
    for (let t = 0; t < 600; t += 0.1) {
      const f = forceDuVent(t);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThanOrEqual(1);
      min = Math.min(min, f);
      max = Math.max(max, f);
    }
    expect(min).toBeLessThan(0.15);
    expect(max).toBeGreaterThan(0.9);
  });

  it('son chemin est la somme de sa force : les flocons avancent à la vitesse du vent', () => {
    expect(cheminDuVent(0)).toBeCloseTo(0);
    for (let t = 0; t < 100; t += 1.7) expect((cheminDuVent(t + 0.001) - cheminDuVent(t)) / 0.001).toBeCloseTo(forceDuVent(t), 2);
  });
});

describe('la neige de la ville', () => {
  const neige = new NeigeDeLaVille();
  const nord = cameraDe(5, 5, 'nord');

  it('reste dans la vue, sur trois plans, le fond le plus fourni', () => {
    for (const t of [0, 3.3, 47.9, 1234.5]) {
      const n = [0, 1, 2].map((plan) => {
        const vus = neige.vus(nord, t, plan as 0 | 1 | 2);
        for (const f of vus) {
          expect(f.x).toBeGreaterThanOrEqual(0);
          expect(f.x).toBeLessThan(VUE.largeur);
          expect(f.y).toBeGreaterThanOrEqual(0);
          expect(f.y).toBeLessThan(VUE.hauteur);
        }
        return vus.length;
      });
      expect(n[0]).toBeGreaterThan(n[1]);
      expect(n[1]).toBeGreaterThan(n[2]);
      expect(n[2]).toBeGreaterThan(0);
    }
  });

  it('le même instant rend la même neige', () => {
    expect(new NeigeDeLaVille().vus(nord, 12.34, 1)).toEqual(neige.vus(nord, 12.34, 1));
  });

  it('le vent vient de l’ouest : vers la droite face au nord, vers la gauche face au sud, presque rien de côté face à l’est', () => {
    expect(NeigeDeLaVille.ventVu(cameraDe(5, 5, 'nord')).cote).toBeGreaterThan(0.9);
    expect(NeigeDeLaVille.ventVu(cameraDe(5, 5, 'sud')).cote).toBeLessThan(-0.9);
    expect(Math.abs(NeigeDeLaVille.ventVu(cameraDe(5, 5, 'est')).cote)).toBeLessThan(0.4);
    expect(NeigeDeLaVille.ventVu(cameraDe(5, 5, 'est')).dos).toBeGreaterThan(0.9);
    expect(NeigeDeLaVille.ventVu(cameraDe(5, 5, 'ouest')).dos).toBeLessThan(-0.9);
  });

  it('dans la rafale, les flocons proches filent en traits, du côté d’où vient le vent ; au calme, aucun trait', () => {
    let rafale = 0;
    let calme = 0;
    for (let t = 0; t < 120; t += 0.1) {
      if (forceDuVent(t) > forceDuVent(rafale)) rafale = t;
      if (forceDuVent(t) < forceDuVent(calme)) calme = t;
    }
    expect(forceDuVent(rafale) * PLANS[2].vent).toBeGreaterThan(2 * VITESSE_DU_TRAIT);
    expect(neige.vus(nord, rafale, 2).every((f) => f.trait === 2)).toBe(true);
    expect(neige.vus(cameraDe(5, 5, 'sud'), rafale, 2).every((f) => f.trait === -2)).toBe(true);
    expect(neige.vus(nord, rafale, 0).every((f) => f.trait === 0)).toBe(true);
    expect(neige.vus(nord, calme, 2).every((f) => f.trait === 0)).toBe(true);
  });
});
