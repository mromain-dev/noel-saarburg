import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import type { Rgb } from '../src/gfx/copper';
import { bruit, hachage, poserTrame, teinteDeRampe, vent } from '../src/gfx/effets';
import { RAMPE_DE_NEIGE, neige } from '../src/gfx/neige';
import { rgb } from '../src/gfx/palette';

const BLANC: Rgb = [238, 238, 255];

describe('les outils des effets', () => {
  it('le hachage et le bruit rendent toujours la même valeur, dans leurs bornes', () => {
    for (let n = -50; n < 200; n++) {
      expect(hachage(n, 3)).toBe(hachage(n, 3));
      expect(hachage(n)).toBeGreaterThanOrEqual(0);
      expect(hachage(n)).toBeLessThan(1);
      const b = bruit(n * 0.37, 2);
      expect(b).toBeGreaterThanOrEqual(-1);
      expect(b).toBeLessThanOrEqual(1);
    }
  });

  it('le bruit varie doucement : pas de saut entre deux valeurs voisines', () => {
    for (let x = 0; x < 40; x += 0.01) expect(Math.abs(bruit(x + 0.01) - bruit(x))).toBeLessThan(0.05);
  });

  it('le vent reste autour de sa base, à la force du souffle près', () => {
    for (let t = 0; t < 120; t += 0.5) expect(Math.abs(vent(t, 7, 8) - 7)).toBeLessThanOrEqual(8);
  });

  it('la trame pose autant de pixels que la présence le demande, sans teinte nouvelle', () => {
    for (const presence of [0, 0.25, 0.5, 0.75, 1]) {
      const poses: Rgb[] = [];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) poserTrame((_x, _y, c) => poses.push(c), x, y, BLANC, presence);
      expect(poses.length).toBe(256 * presence);
      expect(poses.every((c) => c === BLANC)).toBe(true);
    }
  });

  it('une rampe va du sombre au clair', () => {
    const rampe = RAMPE_DE_NEIGE.map(rgb);
    expect(teinteDeRampe(rampe, 0)).toEqual(rampe[0]);
    expect(teinteDeRampe(rampe, 0.99)).toEqual(rampe[3]);
    expect(teinteDeRampe(rampe, 2)).toEqual(rampe[3]);
  });
});

describe('la neige en profondeur', () => {
  const dessiner = (n: ReturnType<typeof neige>) => {
    const derriere: Rgb[] = [];
    const devant: Rgb[] = [];
    n.dessiner((_x, _y, c) => derriere.push(c), 'derriere');
    n.dessiner((_x, _y, c) => devant.push(c), 'devant');
    return { derriere, devant };
  };

  it('la même graine rend la même neige', () => {
    const a = neige({ graine: 7 });
    const b = neige({ graine: 7 });
    for (let i = 0; i < 500; i++) {
      a.pas();
      b.pas();
    }
    expect(a.flocons()).toEqual(b.flocons());
    expect(neige({ graine: 8 }).flocons()).not.toEqual(neige({ graine: 7 }).flocons());
  });

  it('a trois plans : beaucoup de flocons au fond, peu devant', () => {
    const plans = [0, 0, 0];
    for (const f of neige().flocons()) plans[f.plan]++;
    expect(plans[0]).toBeGreaterThan(plans[1]);
    expect(plans[1]).toBeGreaterThan(plans[2]);
    expect(plans[2]).toBeGreaterThan(0);
  });

  it('les deux couches se dessinent, avec les seules teintes de la rampe', () => {
    const n = neige();
    for (let i = 0; i < 300; i++) n.pas();
    const { derriere, devant } = dessiner(n);
    expect(derriere.length).toBeGreaterThan(100);
    expect(devant.length).toBeGreaterThan(10);
    const rampe = new Set(RAMPE_DE_NEIGE.map((h) => rgb(h).join()));
    for (const c of [...derriere, ...devant]) expect(rampe.has(c.join())).toBe(true);
  });

  it('les flocons ne passent pas sous le sol, et certains y tiennent', () => {
    const sol = (x: number) => 200 + Math.round(Math.sin(x * 0.1) * 4);
    const n = neige({ sol });
    let poses = 0;
    for (let i = 0; i < 1500; i++) {
      n.pas();
      for (const f of n.flocons()) {
        expect(f.y).toBeLessThan(sol(f.x) + 6);
        if (f.pose) poses++;
      }
    }
    expect(poses).toBeGreaterThan(0);
    expect(n.flocons().every((f) => f.x >= -40 && f.x <= W + 40 && f.y <= H)).toBe(true);
  });

  it('sans « tient », aucun flocon ne reste au sol', () => {
    const n = neige({ sol: 100, tient: false });
    for (let i = 0; i < 800; i++) {
      n.pas();
      expect(n.flocons().some((f) => f.pose)).toBe(false);
    }
  });

  it('la densité règle le nombre de flocons, la zone aussi', () => {
    expect(neige({ densite: 2 }).nombre).toBe(neige().nombre * 2);
    expect(neige({ zone: { x: 0, y: 0, l: W / 2, h: H / 2 } }).nombre).toBeLessThan(neige().nombre / 3);
  });

  it('arrêtée, elle se vide puis se dit finie', () => {
    const n = neige({ sol: 120 });
    for (let i = 0; i < 100; i++) n.pas();
    n.arreter();
    expect(n.fini).toBe(false);
    for (let i = 0; i < 50 * 40 && !n.fini; i++) n.pas();
    expect(n.fini).toBe(true);
    expect(dessiner(n).derriere.length + dessiner(n).devant.length).toBe(0);
  });
});
