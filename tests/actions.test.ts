import { describe, expect, it } from 'vitest';
import { type Action, REPETITION, TOUCHES, lireLesActions, memoireNeuve } from '../src/input/actions';
import type { PadState } from '../src/input/gamepad';
import { CASES, EN_MAIN, FLECHES, type Rect, VUE, actionDeLaZone, zoneEn } from '../src/ville/interface';

const REPOS: PadState = { x: 0, y: 0, up: false, down: false, left: false, right: false, south: false, east: false, west: false, north: false, l1: false, r1: false, r2: false, start: false, select: false };
const milieu = (r: Rect) => [r.x + Math.floor(r.largeur / 2), r.y + Math.floor(r.hauteur / 2)] as const;
const doigtSur = (r: Rect) => actionDeLaZone(zoneEn(...milieu(r)));
const flecheDe = (a: Action) => FLECHES.find((f) => f.action === a)!.rect;

/** Le même geste, par les trois voies : une touche, la manette, le doigt. */
const GESTES: { action: Action; touche: string; manette: Partial<PadState>; doigt: () => Action | null }[] = [
  { action: 'avancer', touche: 'ArrowUp', manette: { y: -1, up: true }, doigt: () => doigtSur(flecheDe('avancer')) },
  { action: 'reculer', touche: 'ArrowDown', manette: { y: 1, down: true }, doigt: () => doigtSur(flecheDe('reculer')) },
  { action: 'tourner-gauche', touche: 'ArrowLeft', manette: { x: -1, left: true }, doigt: () => doigtSur(flecheDe('tourner-gauche')) },
  { action: 'tourner-droite', touche: 'ArrowRight', manette: { x: 1, right: true }, doigt: () => doigtSur(flecheDe('tourner-droite')) },
  { action: 'pas-gauche', touche: 'KeyA', manette: { l1: true }, doigt: () => doigtSur(flecheDe('pas-gauche')) },
  { action: 'pas-droite', touche: 'KeyD', manette: { r1: true }, doigt: () => doigtSur(flecheDe('pas-droite')) },
  { action: 'agir', touche: 'Space', manette: { south: true }, doigt: () => doigtSur(VUE) },
  { action: 'servir', touche: 'KeyF', manette: { west: true }, doigt: () => doigtSur(EN_MAIN) },
];

describe('les commandes', () => {
  it('clavier, manette et tactile donnent la même action pour le même geste', () => {
    for (const g of GESTES) {
      const parClavier = lireLesActions(memoireNeuve(), [g.touche], null, null);
      const parManette = lireLesActions(memoireNeuve(), [], { ...REPOS, ...g.manette }, null);
      const parDoigt = lireLesActions(memoireNeuve(), [], null, g.doigt());
      expect(parClavier).toEqual([g.action]);
      expect(parManette).toEqual([g.action]);
      expect(parDoigt).toEqual([g.action]);
    }
  });

  it('le stick vaut la croix de la manette', () => {
    expect(lireLesActions(memoireNeuve(), [], { ...REPOS, y: -0.8 }, null)).toEqual(['avancer']);
    expect(lireLesActions(memoireNeuve(), [], { ...REPOS, x: 0.3 }, null)).toEqual([]);
  });

  it('se lisent par place de touche : Z Q S D en AZERTY sont W A S D en QWERTY', () => {
    // KeyW est la touche Z d'un clavier AZERTY, KeyQ sa touche A, KeyA sa touche Q.
    expect(TOUCHES.KeyW).toBe('avancer');
    expect(TOUCHES.KeyS).toBe('reculer');
    expect(TOUCHES.KeyQ).toBe('tourner-gauche');
    expect(TOUCHES.KeyE).toBe('tourner-droite');
    expect(TOUCHES.KeyA).toBe('pas-gauche');
    expect(TOUCHES.KeyD).toBe('pas-droite');
    for (let n = 1; n <= 8; n++) {
      expect(TOUCHES[`Digit${n}`]).toBe(`choix-${n}`);
      expect(lireLesActions(memoireNeuve(), [], null, doigtSur(CASES[n - 1]))).toEqual([`choix-${n}`]);
    }
  });

  it('une action par appui ; une touche de déplacement tenue se répète toutes les 0,2 s', () => {
    const memoire = memoireNeuve();
    const parties: number[] = [];
    for (let pas = 0; pas < 3 * REPETITION + 1; pas++) if (lireLesActions(memoire, ['ArrowUp'], null, null).length) parties.push(pas);
    expect(REPETITION).toBe(10); // 10 pas de 1/50 s
    expect(parties).toEqual([0, 10, 20, 30]);
    // Relâchée puis enfoncée : une nouvelle action tout de suite.
    expect(lireLesActions(memoire, [], null, null)).toEqual([]);
    expect(lireLesActions(memoire, ['ArrowUp'], null, null)).toEqual(['avancer']);
  });

  it('une flèche tenue au doigt et à la manette se répète aussi ; « agir » tenu ne se répète pas', () => {
    for (const lire of [(m: ReturnType<typeof memoireNeuve>) => lireLesActions(m, [], null, 'tourner-droite'), (m: ReturnType<typeof memoireNeuve>) => lireLesActions(m, [], { ...REPOS, x: 1 }, null)]) {
      const m = memoireNeuve();
      let n = 0;
      for (let pas = 0; pas <= 20; pas++) n += lire(m).length;
      expect(n).toBe(3);
    }
    const m = memoireNeuve();
    let agir = 0;
    for (let pas = 0; pas <= 40; pas++) agir += lireLesActions(m, ['Space'], null, null).length;
    expect(agir).toBe(1);
  });

  it('une même action tenue par deux voies ne part qu’une fois', () => {
    expect(lireLesActions(memoireNeuve(), ['ArrowUp', 'KeyW'], { ...REPOS, y: -1 }, 'avancer')).toEqual(['avancer']);
  });
});

describe('l’écran de la ville, en zones', () => {
  it('chaque flèche, case et zone tient dans l’écran, sans se chevaucher', () => {
    const rects = [VUE, EN_MAIN, ...FLECHES.map((f) => f.rect), ...CASES];
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.largeur).toBeLessThanOrEqual(320);
      expect(r.y + r.hauteur).toBeLessThanOrEqual(256);
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        const separes = a.x + a.largeur <= b.x || b.x + b.largeur <= a.x || a.y + a.hauteur <= b.y || b.y + b.hauteur <= a.y;
        expect(separes).toBe(true);
      }
    }
  });

  it('la vue fait 224 × 152 en (8, 8), les flèches et les cases font 24 × 24', () => {
    expect(VUE).toEqual({ x: 8, y: 8, largeur: 224, hauteur: 152 });
    for (const f of FLECHES) expect([f.rect.largeur, f.rect.hauteur]).toEqual([24, 24]);
    expect(CASES).toHaveLength(8);
    for (const c of CASES) expect([c.largeur, c.hauteur]).toEqual([24, 24]);
    expect(zoneEn(0, 0)).toBeNull();
  });
});
