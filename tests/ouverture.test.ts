import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { estCouleurAmiga } from '../src/gfx/palette';
import { CARREAUX, GARCON, dansRect } from '../src/ouverture/carreaux';
import { BORD, GIVRE, SANS, distanceAuCoin, etatGivre, niveauGivre } from '../src/ouverture/givre';
import { Neige, pixelLibre } from '../src/ouverture/neige';

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

describe('l’image d’ouverture', () => {
  const png = PNG.sync.read(readFileSync(new URL('../assets/ouverture/saarburg.png', import.meta.url)));
  const couleurs = new Set<string>();
  for (let i = 0; i < png.data.length; i += 4) couleurs.add(hex(png.data[i], png.data[i + 1], png.data[i + 2]));
  const palette = JSON.parse(readFileSync(new URL('../assets/ouverture/saarburg.palette.json', import.meta.url), 'utf8')) as {
    palette: string[];
  };

  it('a la résolution Amiga', () => {
    expect([png.width, png.height]).toEqual([W, H]);
  });

  it('n’utilise que des couleurs Amiga, 32 au plus', () => {
    expect(couleurs.size).toBeLessThanOrEqual(COULEURS_MAX);
    for (const c of couleurs) expect(estCouleurAmiga(c)).toBe(true);
    expect(palette.palette.length).toBeLessThanOrEqual(COULEURS_MAX);
  });

  it('garde les couleurs du givre et de la neige dans sa palette', () => {
    for (const c of ['#eeeeff', '#9988dd', '#7788cc']) expect(palette.palette).toContain(c);
  });
});

describe('le givre', () => {
  const c = CARREAUX[6];

  it('couvre tout le carreau au début et rien à la fin', () => {
    expect(etatGivre(c, c.x + 40, c.y + 60, 1)).toBe(GIVRE);
    expect(etatGivre(c, c.x, c.y, 0)).toBe(SANS);
  });

  it('tient plus longtemps dans les coins qu’au centre', () => {
    const centre = { x: c.x + Math.floor(c.w / 2), y: c.y + Math.floor(c.h / 2) };
    expect(distanceAuCoin(c, c.x, c.y)).toBeLessThan(0.05);
    expect(distanceAuCoin(c, centre.x, centre.y)).toBeGreaterThan(0.95);
    expect(etatGivre(c, centre.x, centre.y, 0.5)).toBe(SANS);
    expect([GIVRE, BORD]).toContain(etatGivre(c, c.x + 1, c.y + 1, 0.5));
  });

  it('quitte les carreaux dans leur ordre', () => {
    expect(niveauGivre(0, 3)).toBeLessThan(niveauGivre(2, 3));
    expect(niveauGivre(0, 0)).toBe(1);
    expect(niveauGivre(3, 20)).toBe(0);
  });

  it('suit des carreaux qui restent dans l’image', () => {
    for (const k of CARREAUX) {
      expect(k.x).toBeGreaterThanOrEqual(0);
      expect(k.y).toBeGreaterThanOrEqual(0);
      expect(k.x + k.w).toBeLessThanOrEqual(W);
      expect(k.y + k.h).toBeLessThanOrEqual(H);
    }
  });
});

describe('la neige', () => {
  it('ne tombe ni sur les montants ni devant le garçon', () => {
    expect(pixelLibre(GARCON.x + 10, GARCON.y + 10)).toBe(false);
    expect(pixelLibre(51, 40)).toBe(false); // montant entre deux carreaux
    expect(pixelLibre(300, 40)).toBe(true);
    expect(dansRect(GARCON, 300, 40)).toBe(false);
  });

  it('est toujours la même pour une même graine', () => {
    const a = new Neige(20, 7);
    const b = new Neige(20, 7);
    for (let i = 0; i < 500; i++) {
      a.pas();
      b.pas();
    }
    expect(a.flocons).toEqual(b.flocons);
  });
});
