import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { GRAINE_DU_JEU } from '../src/route/code';
import { traceEnCours } from '../src/route/conduite';
import { etatDeDepart } from '../src/route/etat';
import { LUEUR_DU_BOUT, RenduDeLaRoute, forceDeLaLueurDuBout } from '../src/route/rendu';
import { ETAPES } from '../src/route/trace';

/** La lueur au bout d'une étape (PLAN_NARRATION.md) : la voix la dit, la route la montre. */
describe('la lueur au bout de l’étape', () => {
  it('ne se voit pas de loin, grandit quand on approche, et manque à la dernière étape', () => {
    expect(forceDeLaLueurDuBout(0, LUEUR_DU_BOUT.portee + 1, 0)).toBe(0);
    const loin = forceDeLaLueurDuBout(0, LUEUR_DU_BOUT.portee - 50, 0);
    const pres = forceDeLaLueurDuBout(0, 60, 0);
    expect(loin).toBeGreaterThan(0);
    expect(pres).toBeGreaterThan(loin);
    for (let pas = 0; pas < 200; pas++) expect(forceDeLaLueurDuBout(2, 100, pas)).toBeLessThanOrEqual(1);
    expect(forceDeLaLueurDuBout(ETAPES.length - 1, 100, 0)).toBe(0);
  });

  it('éclaire l’image au bout de la route', () => {
    const image = (z: number) => {
      const e = etatDeDepart(GRAINE_DU_JEU, 0);
      e.mode = 'course';
      e.attente = 0;
      e.vehicules = [];
      e.z = z;
      const rgba = new Uint8ClampedArray(W * H * 4);
      new RenduDeLaRoute().dessiner(e, 0, rgba);
      return rgba;
    };
    const t = traceEnCours(etatDeDepart(GRAINE_DU_JEU, 0));
    const rgba = image(t.longueur - 150);
    // Des pixels dorés très clairs, que la route de jour sans lueur n'a pas à cet endroit du trajet.
    let dores = 0;
    for (let j = 0; j < W * H * 4; j += 4) if (rgba[j] > 250 && rgba[j + 1] > 225 && rgba[j + 2] > 150 && rgba[j + 2] < 235) dores++;
    expect(dores).toBeGreaterThan(8);
  });
});
