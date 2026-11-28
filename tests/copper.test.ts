import { describe, expect, it } from 'vitest';
import { couleurDeBarre, degrade, melanger } from '../src/gfx/copper';
import { EcranAnime, indexer, numeroterTaches } from '../src/gfx/cycle';
import { estCouleurAmiga, rgb } from '../src/gfx/palette';
import { maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const hex = (c: ArrayLike<number>) => `#${Array.from(c, (v) => v.toString(16).padStart(2, '0')).join('')}`;

describe('le copper', () => {
  it('fait des dégradés en teintes Amiga, une par ligne, du premier au dernier ton', () => {
    const d = degrade(['#000022', '#2233aa', '#ff9933'], 40);
    expect(d).toHaveLength(40);
    expect(hex(d[0])).toBe('#000022');
    expect(hex(d[39])).toBe('#ff9933');
    for (const c of d) expect(estCouleurAmiga(hex(c))).toBe(true);
  });

  it('pose une barre en miroir autour de sa ligne, la teinte claire au centre', () => {
    const rampe = ['#110033', '#552266', '#9955bb', '#eeccff'].map(rgb);
    expect(couleurDeBarre(rampe, 100, 100)).toEqual(rgb('#eeccff'));
    expect(couleurDeBarre(rampe, 100, 97)).toEqual(rgb('#110033'));
    expect(couleurDeBarre(rampe, 100, 103)).toEqual(rgb('#110033'));
    expect(couleurDeBarre(rampe, 100, 96)).toBeNull();
  });

  it('mélange en restant dans les teintes Amiga', () => {
    expect(estCouleurAmiga(hex(melanger(rgb('#000022'), rgb('#ffcc33'), 0.37)))).toBe(true);
  });
});

describe('le cycle de couleurs', () => {
  // Une petite image de 4 × 2 : une rangée d'eau, une rangée de neige de la même couleur.
  const palette = ['#000022', '#3355cc', '#88ddee', '#eeeeff'];
  const px = (c: string) => [...rgb(c), 255];
  const rgba = [
    ...['#3355cc', '#88ddee', '#eeeeff', '#3355cc'].flatMap(px),
    ...['#eeeeff', '#eeeeff', '#000022', '#000022'].flatMap(px),
  ];
  const image = indexer(rgba, 4, 2, palette);

  it('refuse une couleur hors palette', () => {
    expect(() => indexer([...px('#123456'), ...px('#000022')], 2, 1, palette)).toThrow(/hors palette/);
  });

  it('fait tourner les couleurs de la zone, et seulement elles', () => {
    const e = new EcranAnime(image, [
      { rampe: ['#3355cc', '#88ddee', '#eeeeff'], couleurs: { '#3355cc': 0, '#88ddee': 1, '#eeeeff': 2 }, vitesse: 1, zone: (_x, y) => y === 0 },
    ]);
    const sortie = new Uint8Array(4 * 2 * 4);
    e.rendre(0, sortie);
    expect(hex(sortie.slice(0, 3))).toBe('#3355cc');
    e.rendre(1, sortie);
    expect(hex(sortie.slice(0, 3))).toBe('#88ddee');
    e.rendre(2.5, sortie);
    expect(hex(sortie.slice(0, 3))).toBe('#eeeeff');
    // La neige de la rangée du bas garde sa couleur.
    expect(hex(sortie.slice(16, 19))).toBe('#eeeeff');
    e.rendre(1, sortie);
    expect(hex(sortie.slice(16, 19))).toBe('#eeeeff');
    // Aucune couleur nouvelle : le cycle ne prend que des couleurs de la palette.
    for (const c of toutesLesCouleurs(sortie, 4, 2)) expect(palette).toContain(c);
  });

  it('décale chaque pixel : une bande descend d’une ligne par pas', () => {
    const e = new EcranAnime(image, [
      { rampe: ['#3355cc', '#88ddee', '#eeeeff'], couleurs: { '#3355cc': 0, '#88ddee': 0, '#eeeeff': 0 }, vitesse: 1, zone: () => true, decalage: (_x, y) => -y },
    ]);
    expect(e.registre(0, 1, 1)).toBe(e.registre(0, 0, 0));
  });

  it('laisse le copper changer un registre sur une ligne, sans dépasser 32 couleurs par ligne', () => {
    const e = new EcranAnime(image, []);
    const sortie = new Uint8Array(4 * 2 * 4);
    const nuit = new Map([[0, rgb('#000044')]]);
    e.rendre(0, sortie, (y) => (y === 1 ? nuit : undefined));
    expect(hex(sortie.slice(24, 27))).toBe('#000044');
    expect(maxCouleursParLigne(sortie, 4, 2)).toBeLessThanOrEqual(32);
  });
});

describe('les taches', () => {
  it('regroupe les pixels voisins, diagonales comprises', () => {
    const motif = ['x..x', '.x..', '...x'];
    const n = numeroterTaches(4, 3, (x, y) => motif[y][x] === 'x');
    expect(n[0]).toBe(n[5]); // (0,0) et (1,1) se touchent en diagonale
    expect(n[3]).not.toBe(n[0]);
    expect(n[1]).toBe(0);
    expect(n[11]).not.toBe(n[3]); // (3,2) est seul : (3,0) n'est pas son voisin
  });
});
