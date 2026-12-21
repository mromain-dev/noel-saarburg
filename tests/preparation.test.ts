import { describe, expect, it } from 'vitest';
import { Preparation, type Travail, dUnTrait } from '../src/core/preparation';

/** Une horloge à la main : chaque morceau dure ce qu'on lui dit. */
function banc() {
  let heure = 0;
  const preparation = new Preparation(() => heure);
  const journal: string[] = [];
  function* compter(nom: string, morceaux: number, duree: number): Travail<string> {
    for (let i = 0; i < morceaux; i++) {
      heure += duree;
      journal.push(`${nom}${i}`);
      yield;
    }
    return `${nom} prêt`;
  }
  return { preparation, journal, compter, heure: () => heure };
}

describe('la préparation d’avance', () => {
  it('travaille jusqu’à l’heure dite, puis rend la main', () => {
    const { preparation, journal, compter, heure } = banc();
    preparation.annoncer('ville', () => compter('v', 10, 4));
    preparation.avancer(10);
    // Trois morceaux de 4 ms : le dernier est commencé avant 10, il se finit.
    expect(journal).toEqual(['v0', 'v1', 'v2']);
    expect(heure()).toBe(12);
    // Une image déjà en retard ne prépare rien.
    preparation.avancer(10);
    expect(journal.length).toBe(3);
    expect(preparation.occupee).toBe(true);
  });

  it('donne le travail prêt, sans rien refaire, et une seule fois', () => {
    const { preparation, journal, compter } = banc();
    preparation.annoncer('ville', () => compter('v', 2, 1));
    preparation.avancer(100);
    expect(preparation.occupee).toBe(false);
    expect(preparation.recolter('ville', () => compter('x', 1, 1))).toBe('v prêt');
    expect(journal).toEqual(['v0', 'v1']);
    expect(preparation.recolter('ville', () => compter('x', 1, 1))).toBe('x prêt');
  });

  it('finit ce qui manque quand l’écran s’ouvre trop tôt', () => {
    const { preparation, journal, compter } = banc();
    preparation.annoncer('ville', () => compter('v', 4, 5));
    preparation.avancer(6);
    expect(journal).toEqual(['v0', 'v1']);
    expect(preparation.recolter('ville', () => compter('x', 1, 1))).toBe('v prêt');
    expect(journal).toEqual(['v0', 'v1', 'v2', 'v3']);
  });

  it('fait tout au moment voulu quand rien n’était annoncé, ou un autre écran', () => {
    const { preparation, compter } = banc();
    expect(preparation.recolter('ville', () => compter('x', 3, 1))).toBe('x prêt');
    preparation.annoncer('route', () => compter('r', 3, 1));
    expect(preparation.recolter('ville', () => compter('x', 3, 1))).toBe('x prêt');
    // Ce qui était annoncé pour un autre est lâché : la mémoire ne le garde pas.
    expect(preparation.occupee).toBe(false);
  });

  it('continue un écran annoncé deux fois, et remplace un autre', () => {
    const { preparation, journal, compter } = banc();
    preparation.annoncer('ville', () => compter('v', 3, 5));
    preparation.avancer(3);
    preparation.annoncer('ville', () => compter('w', 3, 5));
    expect(preparation.recolter('ville', () => compter('x', 1, 1))).toBe('v prêt');
    preparation.annoncer('ville', () => compter('v', 3, 5));
    preparation.annoncer('route', () => compter('r', 1, 5));
    preparation.avancer(1000);
    expect(journal.slice(-1)).toEqual(['r0']);
  });

  it('un morceau qui échoue ne casse pas l’écran calme : l’écran suivant refait tout', () => {
    const { preparation, compter } = banc();
    preparation.annoncer('ville', function* (): Travail<string> { throw new Error('image absente'); });
    expect(() => preparation.avancer(1000)).not.toThrow();
    expect(preparation.recolter('ville', () => compter('x', 2, 1))).toBe('x prêt');
  });

  it('d’un trait ou par morceaux, le résultat est le même', () => {
    const { preparation, compter } = banc();
    const entier = dUnTrait(compter('v', 7, 1));
    preparation.annoncer('ville', () => compter('v', 7, 1));
    for (let i = 0; i < 20; i++) preparation.avancer(i);
    expect(preparation.recolter('ville', () => compter('x', 1, 1))).toBe(entier);
  });
});
