import { describe, expect, it } from 'vitest';
import { type Conduite, lireLaConduite, memoireDeConduite } from '../src/input/conduite';
import type { PadState } from '../src/input/gamepad';

const REPOS: PadState = { x: 0, y: 0, up: false, down: false, left: false, right: false, south: false, east: false, west: false, north: false, l1: false, r1: false, r2: false, start: false, select: false };

const lire = (touches: string[], manette: PadState | null = null, doigts: { x: number; y: number }[] = []): Conduite => lireLaConduite(memoireDeConduite(), touches, manette, doigts);

describe('les commandes de conduite (src/input/conduite.ts)', () => {
  it('donnent la même conduite au clavier, à la manette et au doigt pour le même geste', () => {
    const tourneAGaucheEnAccelerant = { volant: -1, gaz: 1, frein: 0, radio: false };
    expect(lire(['ArrowLeft', 'ArrowUp'])).toEqual(tourneAGaucheEnAccelerant);
    // En AZERTY : Q (place de A) et Z (place de W).
    expect(lire(['KeyA', 'KeyW'])).toEqual(tourneAGaucheEnAccelerant);
    expect(lire([], { ...REPOS, x: -1, left: true, south: true })).toEqual(tourneAGaucheEnAccelerant);
    expect(lire([], { ...REPOS, x: -1, gachetteDroite: 1 })).toEqual(tourneAGaucheEnAccelerant);
    // Au doigt, l'accélérateur est à fond tout seul.
    expect(lire([], null, [{ x: 40, y: 150 }])).toEqual(tourneAGaucheEnAccelerant);

    const freine = { volant: 0, gaz: 0, frein: 1, radio: false };
    expect(lire(['ArrowDown'])).toEqual(freine);
    expect(lire([], { ...REPOS, west: true })).toEqual(freine);
    // Deux doigts, un de chaque côté : on freine tout droit.
    expect(lire([], null, [{ x: 40, y: 200 }, { x: 280, y: 200 }])).toEqual(freine);
  });

  it('lisent la manette en continu', () => {
    const c = lire([], { ...REPOS, x: 0.4, gachetteDroite: 0.5, gachetteGauche: 0.25 });
    expect(c.volant).toBeCloseTo(0.4);
    expect(c.gaz).toBeCloseTo(0.5);
    expect(c.frein).toBeCloseTo(0.25);
  });

  it('ne comptent qu’une fois un appui sur la radio', () => {
    const m = memoireDeConduite();
    expect(lireLaConduite(m, ['KeyR'], null, []).radio).toBe(true);
    expect(lireLaConduite(m, ['KeyR'], null, []).radio).toBe(false);
    expect(lireLaConduite(m, [], null, []).radio).toBe(false);
    expect(lireLaConduite(m, [], { ...REPOS, north: true }, []).radio).toBe(true);
    // Le poste, en haut de l'écran.
    const n = memoireDeConduite();
    expect(lireLaConduite(n, [], null, [{ x: 160, y: 8 }]).radio).toBe(true);
  });

  it('gardent l’accélérateur du doigt jusqu’à ce que le clavier ou la manette servent', () => {
    const m = memoireDeConduite();
    lireLaConduite(m, [], null, [{ x: 300, y: 150 }]);
    // Le doigt levé : on roule encore, tout droit.
    expect(lireLaConduite(m, [], null, [])).toEqual({ volant: 0, gaz: 1, frein: 0, radio: false });
    lireLaConduite(m, ['ArrowRight'], null, []);
    expect(lireLaConduite(m, [], null, []).gaz).toBe(0);
  });
});
