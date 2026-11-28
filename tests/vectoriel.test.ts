import { describe, expect, it } from 'vitest';
import {
  type Piece,
  aCle,
  anglesAuTemps,
  appliquer,
  debutsDesPlans,
  dessinerPantin,
  ellipse,
  longueurDesTraits,
  planAuTemps,
  remplir,
  repere,
  reperesDuPantin,
  tourner,
  tracer,
} from '../src/vectoriel/moteur';

/** Une petite toile : compte les pixels posés, et leur couleur. */
function toile() {
  const pixels = new Map<string, readonly number[]>();
  return { pixels, poser: (x: number, y: number, c: readonly number[]) => pixels.set(`${x},${y}`, c) };
}

describe('le moteur d’animation vectoriel', () => {
  it('remplit un carré pixel par pixel, sans déborder', () => {
    const { pixels, poser } = toile();
    remplir([[0, 0], [4, 0], [4, 4], [0, 4]], poser, [255, 0, 0]);
    expect(pixels.size).toBe(16);
    expect(pixels.has('0,0')).toBe(true);
    expect(pixels.has('3,3')).toBe(true);
    expect(pixels.has('4,4')).toBe(false);
  });

  it('remplit un disque d’à peu près la bonne surface', () => {
    const { pixels, poser } = toile();
    remplir(ellipse(50, 50, 10, 10, 32), poser, [0, 0, 0]);
    expect(Math.abs(pixels.size - Math.PI * 100)).toBeLessThan(12);
  });

  it('mêle deux couleurs en tramage, sans en créer de nouvelle', () => {
    const { pixels, poser } = toile();
    remplir([[0, 0], [8, 0], [8, 8], [0, 8]], poser, [1, 1, 1], { couleur: [2, 2, 2], part: 0.5 });
    const couleurs = [...pixels.values()].map((c) => c[0]);
    expect(couleurs.filter((c) => c === 2).length).toBe(32);
    expect(new Set(couleurs)).toEqual(new Set([1, 2]));
  });

  it('tourne dans le sens des aiguilles d’une montre à l’écran (l’axe y descend)', () => {
    const [x, y] = appliquer(tourner(90), [1, 0]);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(1);
    const [mx] = appliquer(repere(10, 0, 0, 2, true), [3, 0]);
    expect(mx).toBe(4);
  });

  it('passe d’une clé à l’autre en douceur', () => {
    const cles = [[0, 0], [2, 10]] as const;
    expect(aCle(cles, -1)).toBe(0);
    expect(aCle(cles, 1)).toBeCloseTo(5);
    expect(aCle(cles, 0.2)).toBeLessThan(1);
    expect(aCle(cles, 3)).toBe(10);
    expect(anglesAuTemps({ bras: cles }, 2)).toEqual({ bras: 10 });
  });

  it('trace un dessin peu à peu : rien au début, tout à la fin', () => {
    const traits = [{ couleur: '#000000', points: [[0, 0], [20, 0]] as [number, number][] }];
    expect(longueurDesTraits(traits)).toBe(20);
    const compter = (part: number) => {
      const { pixels, poser } = toile();
      tracer(traits, part, repere(0, 0), poser);
      return pixels.size;
    };
    expect(compter(0)).toBe(0);
    expect(compter(1)).toBe(21);
    expect(compter(0.5)).toBeGreaterThan(8);
    expect(compter(0.5)).toBeLessThan(13);
  });

  it('accroche chaque pièce d’un pantin à sa mère : tourner l’épaule emporte la main', () => {
    const bras: Piece = { nom: 'bras', attache: [0, 0], formes: [], enfants: [{ nom: 'main', attache: [0, 10], formes: [] }] };
    const droit = reperesDuPantin(bras, {}, repere(0, 0)).get('main')!;
    expect(appliquer(droit, [0, 0])).toEqual([0, 10]);
    const leve = reperesDuPantin(bras, { bras: 90 }, repere(0, 0)).get('main')!;
    const [x, y] = appliquer(leve, [0, 0]);
    expect(x).toBeCloseTo(-10);
    expect(y).toBeCloseTo(0);
  });

  it('dessine les pièces du fond avant leur mère', () => {
    const ordre: number[] = [];
    const carre = (c: string) => [{ couleur: c, points: [[0, 0], [1, 0], [1, 1], [0, 1]] as [number, number][] }];
    const pantin: Piece = {
      nom: 'corps',
      attache: [0, 0],
      formes: carre('#000002'),
      enfants: [
        { nom: 'devant', attache: [0, 0], formes: carre('#000003') },
        { nom: 'fond', attache: [0, 0], formes: carre('#000001'), derriere: true },
      ],
    };
    dessinerPantin(pantin, {}, repere(0, 0), (_x, _y, c) => ordre.push(c[2]));
    expect(ordre).toEqual([1, 2, 3]);
  });

  it('enchaîne les plans d’un montage', () => {
    const plans = [
      { nom: 'a', duree: 2 },
      { nom: 'b', duree: 3 },
    ] as const;
    expect(planAuTemps(plans, 1)).toMatchObject({ nom: 'a', t: 1 });
    expect(planAuTemps(plans, 2.5)).toMatchObject({ nom: 'b', index: 1, t: 0.5 });
    expect(planAuTemps(plans, 99)).toMatchObject({ nom: 'b', t: 3 });
    expect(debutsDesPlans(plans)).toEqual({ a: 0, b: 2 });
  });
});
