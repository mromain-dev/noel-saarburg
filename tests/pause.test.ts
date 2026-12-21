import { afterEach, describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { manetteVirtuelle, montrerLaManette, tenirLeBouton, toutLacher } from '../src/input/manetteAEcran';
import {
  CARTOUCHES,
  CHOIX_DE_LA_PAUSE,
  DUREES_DE_LA_PAUSE,
  type EtatDeLaPause,
  type GesteDeLaPause,
  PLAQUE,
  avancerLaPause,
  choixSous,
  noir,
  pauseFinie,
  pauseNeuve,
  presence,
} from '../src/pause/pause';
import { RenduDeLaPause } from '../src/pause/rendu';

/** Avance de `n` pas sans geste. */
function attendre(e: EtatDeLaPause, n: number, lache = true): void {
  for (let i = 0; i < n; i++) avancerLaPause(e, null, lache);
}

/** Une pause ouverte depuis assez longtemps pour que les gestes comptent. */
function ouverte(): EtatDeLaPause {
  const e = pauseNeuve();
  attendre(e, DUREES_DE_LA_PAUSE.garde);
  return e;
}

describe('la pause', () => {
  it('a deux choix : continuer, puis revenir à l’écran titre', () => {
    expect(CHOIX_DE_LA_PAUSE.map((c) => c.choix)).toEqual(['continuer', 'titre']);
    expect(pauseNeuve().selection).toBe(0);
  });

  it('ne prend aucun geste dans ses premiers instants : l’appui qui l’a ouverte ne la referme pas', () => {
    const e = pauseNeuve();
    expect(avancerLaPause(e, 'retour')).toBeNull();
    expect(avancerLaPause(e, 'valider')).toBeNull();
    expect(e.sortie).toBeNull();
    attendre(e, DUREES_DE_LA_PAUSE.garde);
    expect(avancerLaPause(e, 'retour')).toBe('pris');
  });

  it('monte et descend dans la liste, en tournant', () => {
    const e = ouverte();
    expect(avancerLaPause(e, 'suivant')).toBe('bouge');
    expect(e.selection).toBe(1);
    avancerLaPause(e, 'suivant');
    expect(e.selection).toBe(0);
    avancerLaPause(e, 'precedent');
    expect(e.selection).toBe(1);
  });

  it('la souris montre un choix, le doigt le prend ; à côté, rien', () => {
    const e = ouverte();
    expect(avancerLaPause(e, { montre: 1 })).toBe('bouge');
    expect(e.selection).toBe(1);
    expect(avancerLaPause(e, { montre: 1 })).toBeNull();
    expect(avancerLaPause(e, { prend: -1 })).toBeNull();
    expect(e.sortie).toBeNull();
    expect(avancerLaPause(e, { prend: 0 })).toBe('pris');
    expect(e.sortie).toBe('continuer');
  });

  it('le retour (Échap, P, Start, B) continue, quel que soit le choix éclairé', () => {
    const e = ouverte();
    avancerLaPause(e, 'suivant');
    avancerLaPause(e, 'retour');
    expect(e.sortie).toBe('continuer');
  });

  it('continuer : le voile se lève vite, puis rend la main au jeu, mais seulement les mains libres', () => {
    const e = ouverte();
    attendre(e, DUREES_DE_LA_PAUSE.entree);
    expect(presence(e)).toBe(1);
    avancerLaPause(e, 'valider');
    expect(e.sortie).toBe('continuer');
    // Le bouton reste tenu : le voile s'est levé, mais le jeu attend qu'on le lâche.
    attendre(e, 30, false);
    expect(presence(e)).toBe(0);
    expect(pauseFinie(e)).toBe(false);
    attendre(e, 1, true);
    expect(pauseFinie(e)).toBe(true);
    expect(noir(e)).toBe(0);
  });

  it('écran titre : l’image s’éteint au noir, jusqu’au bout, même un bouton tenu', () => {
    const e = ouverte();
    avancerLaPause(e, 'suivant');
    avancerLaPause(e, 'valider');
    expect(e.sortie).toBe('titre');
    attendre(e, DUREES_DE_LA_PAUSE.versLeTitre / 2, false);
    expect(noir(e)).toBeCloseTo(0.5, 5);
    expect(pauseFinie(e)).toBe(false);
    attendre(e, DUREES_DE_LA_PAUSE.versLeTitre / 2, false);
    expect(noir(e)).toBe(1);
    expect(pauseFinie(e)).toBe(true);
  });

  it('une fois le choix pris, les gestes ne comptent plus', () => {
    const e = ouverte();
    avancerLaPause(e, 'valider');
    const gestes: GesteDeLaPause[] = ['suivant', 'precedent', 'retour', { prend: 1 }];
    for (const g of gestes) expect(avancerLaPause(e, g)).toBeNull();
    expect(e.sortie).toBe('continuer');
    expect(e.selection).toBe(0);
  });

  it('les cartouches tiennent dans la plaque, l’un sous l’autre, et se prennent au doigt', () => {
    expect(PLAQUE.x).toBeGreaterThanOrEqual(0);
    expect(PLAQUE.x + PLAQUE.l).toBeLessThanOrEqual(W);
    expect(PLAQUE.y + PLAQUE.h).toBeLessThanOrEqual(H);
    for (const [i, c] of CARTOUCHES.entries()) {
      expect(c.x).toBeGreaterThan(PLAQUE.x);
      expect(c.x + c.l).toBeLessThan(PLAQUE.x + PLAQUE.l);
      expect(c.y).toBeGreaterThan(PLAQUE.y);
      expect(c.y + c.h).toBeLessThan(PLAQUE.y + PLAQUE.h);
      expect(choixSous(c.x + c.l / 2, c.y + c.h / 2)).toBe(i);
      if (i > 0) expect(c.y).toBeGreaterThan(CARTOUCHES[i - 1].y + CARTOUCHES[i - 1].h);
    }
    expect(choixSous(5, 5)).toBe(-1);
  });
});

describe('l’image de la pause', () => {
  const pixel = (d: Uint8ClampedArray, x: number, y: number) => {
    const o = (y * W + x) * 4;
    return [d[o], d[o + 1], d[o + 2], d[o + 3]];
  };

  it('laisse deviner le jeu derrière un voile, et pose la plaque presque opaque', () => {
    const e = ouverte();
    attendre(e, DUREES_DE_LA_PAUSE.entree);
    const d = new Uint8ClampedArray(W * H * 4);
    new RenduDeLaPause().dessiner(e, d);
    // Un coin : le voile, transparent en partie.
    const coin = pixel(d, 2, H - 2);
    expect(coin[3]).toBeGreaterThan(100);
    expect(coin[3]).toBeLessThan(220);
    // Le milieu de la plaque, entre le titre et les choix : presque opaque.
    expect(pixel(d, PLAQUE.x + 6, PLAQUE.y + 26)[3]).toBeGreaterThan(240);
  });

  it('éclaire le choix pris d’une braise, et écrit les choix en clair', () => {
    const e = ouverte();
    attendre(e, DUREES_DE_LA_PAUSE.entree);
    const d = new Uint8ClampedArray(W * H * 4);
    const rendu = new RenduDeLaPause();
    rendu.dessiner(e, d);
    const c0 = CARTOUCHES[0];
    const c1 = CARTOUCHES[1];
    // Dans le cartouche éclairé, près du bord : plus chaud (rouge) que bleu.
    const chaud = pixel(d, c0.x + 2, c0.y + 2);
    expect(chaud[0]).toBeGreaterThan(chaud[2]);
    // Dans l’autre : le bleu nuit de la plaque.
    const froid = pixel(d, c1.x + 2, c1.y + 2);
    expect(froid[2]).toBeGreaterThan(froid[0]);
    // Les lettres des choix : des pixels clairs dans chaque cartouche.
    for (const c of CARTOUCHES) {
      let clairs = 0;
      for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.l; x++) if (pixel(d, x, y)[1] > 150) clairs++;
      expect(clairs).toBeGreaterThan(40);
    }
  });

  it('s’éteint au noir, opaque, vers l’écran titre', () => {
    const e = ouverte();
    avancerLaPause(e, 'suivant');
    avancerLaPause(e, 'valider');
    attendre(e, DUREES_DE_LA_PAUSE.versLeTitre);
    const d = new Uint8ClampedArray(W * H * 4);
    new RenduDeLaPause().dessiner(e, d);
    for (const [x, y] of [
      [0, 0],
      [W - 1, H - 1],
      [W / 2, H / 2],
    ])
      expect(pixel(d, x, y)).toEqual([0, 0, 0, 255]);
  });

  it('fait tomber la neige d’un pas à l’autre, la même à la même graine', () => {
    const e = ouverte();
    attendre(e, DUREES_DE_LA_PAUSE.entree);
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    new RenduDeLaPause().dessiner(e, a);
    new RenduDeLaPause().dessiner(e, b);
    expect(a).toEqual(b);
    attendre(e, 25);
    new RenduDeLaPause().dessiner(e, b);
    expect(a).not.toEqual(b);
  });
});

describe('le bouton pause de la manette à l’écran', () => {
  afterEach(() => montrerLaManette(false));

  it('tient le bouton Start de la manette', () => {
    montrerLaManette(true);
    tenirLeBouton('start', true);
    expect(manetteVirtuelle()?.start).toBe(true);
    tenirLeBouton('start', false);
    expect(manetteVirtuelle()?.start).toBe(false);
    tenirLeBouton('start', true);
    toutLacher();
    expect(manetteVirtuelle()?.start).toBe(false);
  });
});
