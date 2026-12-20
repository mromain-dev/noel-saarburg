import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { DEBUT_DES_CUBES, DUREE_DU_TOUR, TEMPS, faceDuCube, toursJusqua } from '../src/generique/cubes';
import { DEBUT_DE_LA_MUSIQUE_DU_MUR, ECLAT } from '../src/generique/generique';
import { DUREE_DU_RECUL, PLANCHE, VIGNETTE, VIGNETTES_DU_MUR } from '../src/generique/mur';
import { type ImageDuGenerique, dessinerUnCube } from '../src/generique/rendu';

const N = VIGNETTES_DU_MUR.length;
const UNE_HEURE = 50 * 3600;

describe('le générique : les cubes du mur', () => {
  it('commencent après le recul, sur un temps de la musique du mur', () => {
    expect(DEBUT_DES_CUBES).toBeGreaterThanOrEqual(ECLAT + DUREE_DU_RECUL);
    expect((DEBUT_DES_CUBES - DEBUT_DE_LA_MUSIQUE_DU_MUR) % TEMPS).toBe(0);
    for (let k = 0; k < N; k++) expect(faceDuCube(k, DEBUT_DES_CUBES - 1)).toEqual({ tourne: false, jeu: k });
  });

  it('tournent de temps en temps, deux à la fois, sur les temps, sans fin', () => {
    const tours = toursJusqua(DEBUT_DES_CUBES + UNE_HEURE);
    expect(tours.length).toBeGreaterThan(900);
    tours.forEach((t, i) => {
      expect((t.debut - DEBUT_DE_LA_MUSIQUE_DU_MUR) % TEMPS).toBe(0);
      expect(t.cases[0]).not.toBe(t.cases[1]);
      if (i > 0) {
        const ecart = t.debut - tours[i - 1].debut;
        expect(ecart).toBeGreaterThanOrEqual(3 * TEMPS);
        expect(ecart).toBeLessThanOrEqual(7 * TEMPS);
        expect(ecart).toBeGreaterThan(DUREE_DU_TOUR);
      }
    });
    // Toutes les cases finissent par tourner.
    const vues = new Set(tours.flatMap((t) => t.cases));
    expect(vues.size).toBe(N);
  });

  it('échangent leurs jeux : chaque jeu reste une fois sur le mur', () => {
    for (let pas = DEBUT_DES_CUBES; pas < DEBUT_DES_CUBES + UNE_HEURE; pas += 997) {
      const jeux = Array.from({ length: N }, (_, k) => {
        const f = faceDuCube(k, pas);
        return f.tourne ? f.apres : f.jeu;
      });
      expect(new Set(jeux).size, `au pas ${pas}`).toBe(N);
    }
  });

  it('passent d’une face à l’autre, et la face d’après reste', () => {
    const t = toursJusqua(DEBUT_DES_CUBES + 2000)[5];
    for (const c of [0, 1]) {
      const k = t.cases[c];
      const avant = faceDuCube(k, t.debut - 1);
      const pendant = faceDuCube(k, t.debut + Math.floor(DUREE_DU_TOUR / 2));
      expect(avant.tourne).toBe(false);
      expect(pendant).toMatchObject({ tourne: true, avant: avant.tourne ? -1 : avant.jeu, apres: t.apres[c] });
      expect(faceDuCube(k, t.debut + DUREE_DU_TOUR)).toEqual({ tourne: false, jeu: t.apres[c] });
    }
  });

  it('se dessinent en volume : à mi-tour, les deux faces se voient, de biais', () => {
    // Une planche de deux couleurs : le jeu 0 rouge, le jeu 1 vert.
    const rgba = new Uint8ClampedArray(PLANCHE.l * PLANCHE.h * 4);
    for (let y = 0; y < VIGNETTE.h; y++)
      for (let x = 0; x < 2 * VIGNETTE.l; x++) {
        const o = (y * PLANCHE.l + x) * 4;
        rgba[o + (x < VIGNETTE.l ? 0 : 1)] = 200;
        rgba[o + 3] = 255;
      }
    const planche: ImageDuGenerique = { l: PLANCHE.l, h: PLANCHE.h, rgba };
    for (const axe of ['v', 'h'] as const) {
      const compter = (u: number) => {
        const sortie = new Uint8ClampedArray(W * H * 4);
        dessinerUnCube(sortie, planche, W / 2, H / 2, VIGNETTE.l, VIGNETTE.h, 1, { tourne: true, avant: 0, apres: 1, u, axe, sens: 1 });
        let rouge = 0;
        let vert = 0;
        for (let o = 0; o < sortie.length; o += 4) {
          if (sortie[o] > 50) rouge++;
          if (sortie[o + 1] > 50) vert++;
        }
        return { rouge, vert };
      };
      const debut = compter(0);
      expect(debut.rouge).toBeGreaterThan(VIGNETTE.l * VIGNETTE.h * 0.95);
      expect(debut.vert).toBe(0);
      const milieu = compter(0.5);
      expect(milieu.rouge, axe).toBeGreaterThan(200);
      expect(milieu.vert, axe).toBeGreaterThan(200);
      const presque = compter(0.999);
      expect(presque.vert).toBeGreaterThan(VIGNETTE.l * VIGNETTE.h * 0.95);
    }
  });
});
