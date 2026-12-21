/**
 * Les noyaux WebAssembly (src/noyaux/) : des raccourcis, jamais une autre image. Le calcul TypeScript reste la référence, et le secours.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PNG } from 'pngjs';
import { afterEach, describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { type ImageIndexee, indexer } from '../src/gfx/cycle';
import { type CarteDeRelief, carteDeRelief } from '../src/gfx/lumiere';
import { Memoire, NOYAUX, ouvrirLeNoyau } from '../src/noyaux/noyau';
import { NOYAU_VILLE } from '../src/noyaux/ville.wasm';
import { DIRECTIONS, HAUTEUR, LARGEUR, franchissable } from '../src/ville/carte';
import { etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { type TamponDeLumiere } from '../src/ville/lumiere';
import { RenduDeLaVille } from '../src/ville/rendu';
import { LONG } from './couleurs';

const racine = new URL('../', import.meta.url);
const palette = (JSON.parse(readFileSync(new URL('assets/marche/marche.palette.json', racine), 'utf8')) as { palette: string[] }).palette;
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
const reliefs: Partial<Record<NomDImage, CarteDeRelief>> = {};
for (const [dossier, noms] of [['marche', IMAGES_DE_LA_MARCHE], ['ville', IMAGES_DE_LA_VILLE]] as const)
  for (const nom of noms) {
    const image = new URL(`assets/${dossier}/${nom}.png`, racine);
    if (existsSync(image)) {
      const p = PNG.sync.read(readFileSync(image));
      images[nom] = indexer(p.data, p.width, p.height, palette, false);
    }
    const relief = new URL(`assets/${dossier}/relief/${nom}.png`, racine);
    if (existsSync(relief)) {
      const p = PNG.sync.read(readFileSync(relief));
      reliefs[nom] = carteDeRelief(p.data, p.width, p.height);
    }
  }
const facades = new Facades(images, palette, reliefs);

const noyauDe = (r: RenduDeLaVille): unknown => (r as unknown as { tampon: TamponDeLumiere }).tampon.noyau;

afterEach(() => {
  NOYAUX.actifs = true;
});

describe('les noyaux', () => {
  it('sont compilés de leur source : après une retouche du C, « npm run noyaux »', () => {
    const dossier = new URL('src/noyaux/', racine);
    const sources = readdirSync(dossier).filter((f) => f.endsWith('.c'));
    expect(sources.length).toBeGreaterThan(0);
    for (const c of sources) {
      const empreinte = createHash('sha256').update(readFileSync(new URL(c, dossier))).digest('hex').slice(0, 16);
      expect(readFileSync(new URL(c.replace('.c', '.wasm.ts'), dossier), 'utf8'), c).toContain(`// Source : ${empreinte}`);
    }
  });

  it('se passent de WebAssembly : éteints, abîmés ou sans mémoire, le jeu calcule en TypeScript', () => {
    expect(ouvrirLeNoyau(NOYAU_VILLE, 1000)).not.toBeNull();
    expect(ouvrirLeNoyau('AGFzbQ==', 1000)).toBeNull();
    NOYAUX.actifs = false;
    expect(ouvrirLeNoyau(NOYAU_VILLE, 1000)).toBeNull();
    expect(noyauDe(new RenduDeLaVille(facades, palette))).toBeNull();
  });

  it('rangent leurs tableaux bout à bout, chacun à une adresse multiple de seize', () => {
    const m = new Memoire(new ArrayBuffer(200), 5);
    const a = m.octets(3);
    const b = m.virgules(4);
    expect([a.byteOffset, b.byteOffset]).toEqual([16, 32]);
    expect(() => m.entiers(40)).toThrow(RangeError);
    expect(new Memoire().entiers(40)).toHaveLength(40);
  });

  it('éclairent la ville comme le TypeScript : une nuance ou deux au plus, sur de rares pixels', () => {
    const avec = new RenduDeLaVille(facades, palette);
    const sans = new RenduDeLaVille(facades, palette, {}, { noyau: false });
    expect(noyauDe(avec)).not.toBeNull();
    expect(noyauDe(sans)).toBeNull();
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    let valeurs = 0;
    let nuances = 0;
    let paliers = 0;
    let vues = 0;
    let k = 0;
    for (let y = 0; y < HAUTEUR; y++)
      for (let x = 0; x < LARGEUR; x++)
        for (const direction of DIRECTIONS) {
          const etat = { ...etatDeDepart(), x, y, direction, pas: 91 * k };
          if (!franchissable(etat, x, y)) continue;
          if (k++ % 2) etat.mouvement = { dx: 0, dy: -1, ecoule: k % 12 };
          // Deux images par endroit : la vue neuve, puis la vue gardée, dont le halo n'est pas refait.
          for (let i = 0; i < 2; i++) {
            etat.pas += i;
            avec.dessiner(etat, 0.4, a);
            sans.dessiner(etat, 0.4, b);
            for (let o = 0; o < a.length; o++) {
              const ecart = Math.abs(a[o] - b[o]);
              if (ecart > 2) paliers++;
              else if (ecart > 0) nuances++;
            }
            valeurs += a.length;
            vues++;
          }
        }
    expect(vues).toBeGreaterThan(100);
    // Mesuré le 21 décembre 2026 : une valeur sur dix mille d'une nuance ou deux, une sur dix millions d'un palier de lumière.
    expect(nuances / valeurs).toBeLessThan(5e-4);
    expect(paliers / valeurs).toBeLessThan(2e-6);
  }, LONG);
});
