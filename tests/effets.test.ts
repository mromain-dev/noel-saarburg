import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import type { Rgb } from '../src/gfx/copper';
import { type Brume, brume } from '../src/gfx/brume';
import { bruit, hachage, poserTrame, teinteDeRampe, vent } from '../src/gfx/effets';
import { RAMPE_DE_NEIGE, neige } from '../src/gfx/neige';
import { rgb } from '../src/gfx/palette';
import { LONG } from './couleurs';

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
    // Le plus bas des flocons par rapport au sol : un seul expect à la fin (un expect par flocon et par pas était lent).
    let pire = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < 1500; i++) {
      n.pas();
      for (const f of n.flocons()) {
        pire = Math.max(pire, f.y - sol(f.x));
        if (f.pose) poses++;
      }
    }
    expect(pire).toBeLessThan(6);
    expect(poses).toBeGreaterThan(0);
    expect(n.flocons().every((f) => f.x >= -40 && f.x <= W + 40 && f.y <= H)).toBe(true);
  }, LONG);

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

describe('la brume', () => {
  /** Une petite palette de nuit, et une image qui en mêle les teintes. */
  const palette: Rgb[] = ['#01024a', '#00143a', '#0a2a78', '#1c4fb0', '#33aadd', '#ffae3e', '#d0342c', '#eeeeff'].map(rgb);
  const fond = () => {
    const image = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) image.set([...palette[Math.floor(hachage(x * 7 + y * 131) * palette.length)], 255], (y * W + x) * 4);
    return image;
  };
  const voilee = (b: Brume) => {
    const image = fond();
    b.voiler(image, 'derriere');
    b.voiler(image, 'devant');
    return image;
  };
  const teintes = (image: Uint8Array) => {
    const vues = new Set<number>();
    for (let i = 0; i < image.length; i += 4) vues.add((image[i] << 16) | (image[i + 1] << 8) | image[i + 2]);
    return vues;
  };
  const nombre = (c: Rgb) => (c[0] << 16) | (c[1] << 8) | c[2];

  it('voile le décor sans teinte nouvelle : la palette de l’écran et huit teintes réservées, pas une de plus', () => {
    const b = brume({ palette });
    expect(b.reserve.length).toBe(8);
    const permises = new Set([...palette, ...b.reserve].map(nombre));
    for (const t of [0, 3.7, 20]) {
      b.aLInstant(t);
      for (const c of teintes(voilee(b))) expect(permises.has(c)).toBe(true);
    }
  });

  it('change l’image, la tire vers la teinte de la brume, et garde chaque pixel opaque', () => {
    const b = brume({ palette, teinte: '#9fb1e6' });
    const avant = fond();
    const apres = voilee(b);
    const ecart = (image: Uint8Array) => {
      let somme = 0;
      for (let i = 0; i < image.length; i += 4) somme += Math.abs(image[i] - 0x9f) + Math.abs(image[i + 1] - 0xb1) + Math.abs(image[i + 2] - 0xe6);
      return somme;
    };
    expect(ecart(apres)).toBeLessThan(ecart(avant));
    for (let i = 3; i < apres.length; i += 4) expect(apres[i]).toBe(255);
  });

  it('reste dans sa zone', () => {
    const zone = { x: 40, y: 100, l: 200, h: 120 };
    const avant = fond();
    const apres = voilee(brume({ palette, zone }));
    let changes = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (apres[i] === avant[i] && apres[i + 1] === avant[i + 1] && apres[i + 2] === avant[i + 2]) continue;
        changes++;
        expect(x >= zone.x && x < zone.x + zone.l && y >= zone.y && y < zone.y + zone.h, `${x}, ${y}`).toBe(true);
      }
    expect(changes).toBeGreaterThan(1000);
  });

  it('rend la même image pour la même graine et le même temps ; cinquante pas font une seconde', () => {
    const a = brume({ palette, graine: 4 });
    const b = brume({ palette, graine: 4 });
    a.aLInstant(1);
    for (let i = 0; i < 50; i++) b.pas();
    expect(voilee(b)).toEqual(voilee(a));
    const autre = brume({ palette, graine: 5 });
    autre.aLInstant(1);
    expect(voilee(autre)).not.toEqual(voilee(a));
    a.aLInstant(3);
    expect(voilee(a)).not.toEqual(voilee(b));
  });

  it('se lève en deux secondes quand on l’arrête, puis ne touche plus à l’image', () => {
    const b = brume({ palette });
    b.arreter();
    expect(b.fini).toBe(false);
    for (let i = 0; i < 101; i++) b.pas();
    expect(b.fini).toBe(true);
    expect(voilee(b)).toEqual(fond());
  });

  it('sans banc ni nappe, ne voile rien', () => {
    expect(voilee(brume({ palette, densite: 0, nappes: 0 }))).toEqual(fond());
  });
});
