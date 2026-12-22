import { afterEach, describe, expect, it, vi } from 'vitest';
import type * as Phaser from 'phaser';
import { Garde, choixDeLa3D, effet3d, eteindre, mesurer } from '../src/gpu/puce';

/** Une puce pour les tests : elle ne dessine rien, mais elle peut se perdre. */
function fausseCarte(simulee = false) {
  let perdre!: () => void;
  const ecouteurs: ((e: unknown) => void)[] = [];
  /** Les erreurs attendues par celui qui se fait, comme `pushErrorScope` ; sans personne pour les attendre, elles vont aux écouteurs. */
  const attentes: { message: string }[][] = [];
  const device = {
    lost: new Promise<void>((r) => (perdre = r)),
    addEventListener: (_: string, f: (e: unknown) => void) => ecouteurs.push(f),
    pushErrorScope: () => void attentes.push([]),
    popErrorScope: async () => attentes.pop()![0] ?? null,
    queue: { onSubmittedWorkDone: async () => undefined },
  };
  const gpu = { requestAdapter: vi.fn(async () => ({ info: { isFallbackAdapter: simulee }, requestDevice: async () => device })) };
  const fauter = () => {
    const error = { message: 'essai' };
    if (attentes.length) attentes.at(-1)!.push(error);
    else ecouteurs.forEach((f) => f({ error }));
  };
  return { gpu, perdre, fauter };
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

  it('n’éteignent pas les autres quand un navigateur refuse le shader de l’un', async () => {
    const { effet3d: neuf } = await import('../src/gpu/puce');
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const carte = fausseCarte();
    vi.stubGlobal('navigator', { gpu: carte.gpu });
    const joue = await neuf('joue', async () => effet(), 1000);
    // Demandés ensemble, ils se font l'un après l'autre : l'erreur n'accuse que le sien.
    const [refuse, bon] = await Promise.all([neuf('refuse', async () => (await Promise.resolve(), carte.fauter(), effet()), 1000), neuf('bon', async () => effet(), 1000)]);
    expect(refuse).toBeNull();
    expect(bon).not.toBeNull();
    expect(await neuf('joue', async () => effet(), 1000)).toBe(joue);
  });

  it('reviennent si la puce s’est perdue pendant qu’ils se faisaient', async () => {
    const { effet3d: neuf } = await import('../src/gpu/puce');
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const carte = fausseCarte();
    vi.stubGlobal('navigator', { gpu: carte.gpu });
    expect(await neuf('x', async () => (carte.perdre(), await Promise.resolve(), effet()), 1000)).toBeNull();
    vi.stubGlobal('navigator', { gpu: fausseCarte().gpu });
    expect(await neuf('x', async () => effet(), 1000)).not.toBeNull();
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

describe('l’image de l’effet, devant l’image peinte', () => {
  /** Un écran pour les tests : une image qui se montre et se cache, et une toile qui compte ce qu'on y recopie. */
  async function devant(adresse = '') {
    const context = { globalCompositeOperation: '', drawImage: vi.fn() };
    const image = { visible: true, setOrigin: () => image, setVisible: (v: boolean) => ((image.visible = v), image) };
    vi.stubGlobal('window', { location: { search: adresse } });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) });
    const scene = { textures: { exists: () => false, addCanvas: () => ({ context, refresh: vi.fn() }) }, add: { image: () => image } } as unknown as Phaser.Scene;
    const { Devant3D } = await import('../src/scenes/devant3d');
    const joue = { essayer: vi.fn(), atelier: { toile: {} as CanvasImageSource, puce: { perdue: false } } };
    const d = new Devant3D(scene, 'essai', Promise.resolve(joue));
    await Promise.resolve();
    return { d, joue, image, context };
  }

  it('se montre quand l’effet a dessiné', async () => {
    const { d, joue, image, context } = await devant();
    expect(image.visible).toBe(false);
    expect(d.effet).toBe(joue);
    expect(d.poser(joue, () => undefined)).toBe(true);
    expect(context.drawImage).toHaveBeenCalledTimes(1);
    expect(image.visible).toBe(true);
    expect(d.surveiller(16)).toBe(false);
  });

  it('rend la main à l’image peinte si l’effet lève une exception, au lieu de figer le jeu', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { d, joue, image } = await devant();
    d.poser(joue, () => undefined);
    const lacher = () => {
      throw new Error('essai');
    };
    expect(d.poser(joue, lacher)).toBe(false);
    expect(image.visible).toBe(false);
    expect(d.effet).toBeNull();
  });

  it('prévient l’écran une seule fois quand la puce se perd, ou quand l’appareil peine', async () => {
    const perdu = await devant();
    perdu.d.poser(perdu.joue, () => undefined);
    perdu.joue.atelier.puce.perdue = true;
    expect(perdu.d.surveiller(16)).toBe(true);
    expect(perdu.d.surveiller(16)).toBe(false);

    const lent = await devant();
    lent.d.poser(lent.joue, () => undefined);
    const vus = Array.from({ length: 200 }, () => lent.d.surveiller(33));
    expect(vus.indexOf(true)).toBe(119);
    expect(vus.filter(Boolean)).toHaveLength(1);
    expect(lent.d.effet).toBeNull();
  });

  it('tient bon avec « ?3d=oui », même lente', async () => {
    const { d, joue } = await devant('?3d=oui');
    d.poser(joue, () => undefined);
    expect(Array.from({ length: 200 }, () => d.surveiller(200)).some(Boolean)).toBe(false);
  });
});
