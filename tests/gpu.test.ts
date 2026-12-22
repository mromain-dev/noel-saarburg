import { afterEach, describe, expect, it, vi } from 'vitest';
import { Garde, choixDeLa3D, effet3d, eteindre, mesurer } from '../src/gpu/puce';

/** Une puce pour les tests : elle ne dessine rien, mais elle peut se perdre. */
function fausseCarte(simulee = false) {
  let perdre!: () => void;
  const ecouteurs: ((e: unknown) => void)[] = [];
  const device = {
    lost: new Promise<void>((r) => (perdre = r)),
    addEventListener: (_: string, f: (e: unknown) => void) => ecouteurs.push(f),
    queue: { onSubmittedWorkDone: async () => undefined },
  };
  const gpu = { requestAdapter: vi.fn(async () => ({ info: { isFallbackAdapter: simulee }, requestDevice: async () => device })) };
  return { gpu, perdre, fauter: () => ecouteurs.forEach((f) => f({ error: { message: 'essai' } })) };
}
const effet = () => ({ essayer: vi.fn() });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('les effets de la puce graphique', () => {
  it('se choisissent par l’adresse', () => {
    expect(choixDeLa3D('?3d=non')).toBe('non');
    expect(choixDeLa3D('?a=1&3d=oui')).toBe('oui');
    expect(choixDeLa3D('?3d=peut-etre')).toBe('auto');
    expect(choixDeLa3D('')).toBe('auto');
  });

  it('rendent null sans WebGPU, sans jamais se plaindre', async () => {
    vi.stubGlobal('navigator', {});
    const fabriquer = vi.fn(async () => effet());
    expect(await effet3d('rien', fabriquer, 4)).toBeNull();
    expect(fabriquer).not.toHaveBeenCalled();
  });

  it('refusent une puce simulée, sauf pour les essais', async () => {
    const neuf = async (adresse: string) => {
      vi.resetModules();
      vi.stubGlobal('navigator', { gpu: fausseCarte(true).gpu });
      vi.stubGlobal('location', { search: adresse });
      return (await import('../src/gpu/puce')).effet3d('x', async () => effet(), 4);
    };
    expect(await neuf('')).toBeNull();
    expect(await neuf('?3d=non')).toBeNull();
    expect(await neuf('?3d=oui')).not.toBeNull();
  });

  it('se font une seule fois, et se refont si la puce est reprise', async () => {
    const { effet3d: neuf } = await import('../src/gpu/puce');
    const carte = fausseCarte();
    vi.stubGlobal('navigator', { gpu: carte.gpu });
    const fabriquer = vi.fn(async () => effet());
    const a = await neuf('x', fabriquer, 1000);
    expect(a).not.toBeNull();
    expect(await neuf('x', fabriquer, 1000)).toBe(a);
    carte.perdre();
    await Promise.resolve();
    vi.stubGlobal('navigator', { gpu: fausseCarte().gpu });
    const b = await neuf('x', fabriquer, 1000);
    expect(b).not.toBeNull();
    expect(b).not.toBe(a);
    expect(fabriquer).toHaveBeenCalledTimes(2);
  });

  it('s’arrêtent tous à la première erreur de la puce', async () => {
    const { effet3d: neuf } = await import('../src/gpu/puce');
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const carte = fausseCarte();
    vi.stubGlobal('navigator', { gpu: carte.gpu });
    expect(await neuf('x', async () => effet(), 1000)).not.toBeNull();
    carte.fauter();
    expect(await neuf('x', async () => effet(), 1000)).toBeNull();
    expect(await neuf('y', async () => effet(), 1000)).toBeNull();
  });

  it('laissent la place à l’image peinte si un shader ne se compile pas, ou si la puce est trop lente', async () => {
    const { effet3d: neuf } = await import('../src/gpu/puce');
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.stubGlobal('navigator', { gpu: fausseCarte().gpu });
    expect(await neuf('casse', () => Promise.reject(new Error('shader')), 1000)).toBeNull();
    // Aucun budget : même la puce la plus rapide est trop lente.
    expect(await neuf('lent', async () => effet(), -1)).toBeNull();
  });

  it('restent éteints une fois éteints', async () => {
    vi.stubGlobal('navigator', { gpu: fausseCarte().gpu });
    eteindre('fatigue');
    expect(await effet3d('fatigue', async () => effet(), 1000)).toBeNull();
  });

  it('se mesurent plusieurs fois, et gardent la meilleure', async () => {
    const durees = [80, 40, 12];
    let t = 0;
    const e = effet();
    const ms = await mesurer(e, async () => void (t += durees.shift() ?? 999), 4, () => t);
    expect(ms).toBe(3);
    expect(e.essayer).toHaveBeenCalledTimes(12);
  });
});

describe('la garde de la fluidité', () => {
  const passer = (g: Garde, deltas: (i: number) => number, n: number) => Array.from({ length: n }, (_, i) => g.image(deltas(i))).some(Boolean);

  it('laisse jouer un effet fluide, à 50, 60 ou 120 images par seconde', () => {
    for (const d of [20, 16.7, 8.3]) expect(passer(new Garde(), () => d, 1000)).toBe(false);
  });

  it('pardonne un accroc, et une longue pause', () => {
    expect(passer(new Garde(), (i) => (i === 40 ? 5000 : i < 30 ? 40 : 16.7), 1000)).toBe(false);
  });

  it('éteint l’effet quand les images traînent, en deux fenêtres', () => {
    const g = new Garde();
    expect(passer(g, () => 33, 119)).toBe(false);
    expect(g.image(33)).toBe(true);
  });
});
