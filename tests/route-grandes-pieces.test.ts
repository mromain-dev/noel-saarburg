import { describe, expect, it } from 'vitest';
import { type Dessin, VIDE } from '../src/route/dessins';
import { couperLeTrain, creuserLeTunnel, enMiroir, leverLaBarriere } from '../src/route/images';

/** Un dessin d'après des lignes de texte : « . » est vide, un chiffre est une couleur. */
function dessinDe(lignes: string[], metres = 1): Dessin {
  const largeur = lignes[0].length;
  const px = new Uint8Array(largeur * lignes.length);
  lignes.forEach((l, y) => [...l].forEach((c, x) => (px[y * largeur + x] = c === '.' ? VIDE : Number(c))));
  return { largeur, hauteur: lignes.length, px, metres, forme: 'plat' };
}

describe('les grandes pièces de la route en image', () => {
  it('coupe le train à son attelage', () => {
    const train = dessinDe(['111111......2222222', '111111......2222222', '1111113333332222222']);
    const { locomotive, wagon } = couperLeTrain(train);
    expect(locomotive.largeur + wagon.largeur).toBe(train.largeur);
    expect(locomotive.px.includes(2)).toBe(false);
    expect(wagon.px.includes(1)).toBe(false);
    expect(locomotive.metres).toBe(train.metres);
  });

  it('retourne un dessin en miroir', () => {
    const d = dessinDe(['12.', '3..']);
    expect([...enMiroir(d).px]).toEqual([VIDE, 2, 1, VIDE, VIDE, 3]);
  });

  it('lève la barrière : la lisse se dresse au-dessus du boîtier, à la même échelle', () => {
    const baissee = dessinDe(['444.......', '4445555555', '444.......', '444.......'], 0.4);
    const levee = leverLaBarriere(baissee);
    expect(levee.hauteur).toBe(baissee.hauteur + 7);
    expect(levee.largeur).toBeLessThan(baissee.largeur);
    expect(levee.metres / levee.hauteur).toBeCloseTo(baissee.metres / baissee.hauteur);
    // Tous les pixels de la lisse sont là, dressés.
    expect([...levee.px].filter((c) => c === 5).length).toBe(7);
  });

  it('creuse le trou du tunnel : le noir du bas devient vide, et l’on sait jusqu’où il monte', () => {
    const tunnel = dessinDe(['7777777', '7700077', '7000007', '7000007']);
    const trou = creuserLeTunnel(tunnel, (i) => i === 0);
    expect(trou).toMatchObject({ x0: 1, x1: 6, haut: 1 });
    expect(tunnel.px.includes(0)).toBe(false);
    expect(trou.dedans.reduce((s, v) => s + v, 0)).toBe(13);
  });
});
