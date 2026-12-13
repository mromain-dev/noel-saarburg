import { describe, expect, it } from 'vitest';
import { DOSE, mot } from '../src/plaine/dessins';
import { BULLE, type ImageEnCouleurs, NOMS_DU_DINO, poseEnImage, posesEnImages, teinter } from '../src/plaine/images';

/** Une petite image : un corps vert de 12 × 6, et dessus une bulle bleue de 6 × 4 avec un reflet blanc. */
function image(): ImageEnCouleurs {
  const l = 12;
  const h = 10;
  const px = new Uint32Array(l * h);
  const vert = mot('#237b14') >>> 0;
  const bleu = mot('#38a9fe') >>> 0;
  const blanc = mot('#eeeeff') >>> 0;
  for (let y = 4; y < 10; y++) for (let x = 0; x < l; x++) px[y * l + x] = vert;
  for (let y = 0; y < 4; y++) for (let x = 3; x < 9; x++) px[y * l + x] = bleu;
  px[1 * l + 5] = blanc;
  return { l, h, px };
}

describe('le dinosaure de la plaine en images', () => {
  it('retrouve la bulle : son milieu, son bas, son bord, son reflet', () => {
    const p = poseEnImage(image());
    expect(p.bulleX).toBe(5);
    expect(p.bulleY).toBe(3);
    expect(p.bulle[0 * 12 + 3]).toBe(BULLE.bord);
    expect(p.bulle[2 * 12 + 5]).toBe(BULLE.verre);
    expect(p.bulle[1 * 12 + 5]).toBe(BULLE.reflet);
    expect(p.bulle[6 * 12 + 5]).toBe(BULLE.rien);
  });

  it('teinte la nuit plus sombre que l’aube, et laisse le vide vide', () => {
    const p = poseEnImage(image());
    const i = 6 * 12 + 2;
    const clarte = (c: number) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    const nuit = teinter(p, 0)[i];
    const aube = teinter(p, DOSE)[i];
    expect(clarte(nuit)).toBeLessThan(clarte(aube));
    expect(teinter(p, DOSE >> 1)[0]).toBe(0);
  });

  it('ne refait les teintes que si l’heure change', () => {
    const p = poseEnImage(image());
    const a = teinter(p, 300);
    a[6 * 12] = 123;
    expect(teinter(p, 300)[6 * 12]).toBe(123);
    expect(teinter(p, 301)[6 * 12]).not.toBe(123);
  });

  it('demande les neuf images, sinon rend null', () => {
    const toutes = Object.fromEntries(NOMS_DU_DINO.map((n) => [n, image()]));
    const p = posesEnImages(toutes);
    expect(p?.marche).toHaveLength(6);
    expect(p?.leve).toHaveLength(4);
    expect(p?.baille).toHaveLength(3);
    const { couche: _, ...sansUne } = toutes;
    expect(posesEnImages(sansUne)).toBeNull();
  });
});
