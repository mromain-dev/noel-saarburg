import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { type ImageIndexee, indexer } from '../src/gfx/cycle';
import { type CarteDeRelief, carteDeRelief } from '../src/gfx/lumiere';
import { etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { RenduDeLaVille } from '../src/ville/rendu';
import { RELIEF_DU_JEU, RELIEF_ETEINT } from '../src/gfx/relief';
import { LONG } from './couleurs';

// Les quatre effets du relief (src/gfx/relief.ts) dans le vrai rendu de la ville : allumés dans le jeu ; éteints, rien ne change ; allumés, chacun se voit.

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lire = (chemin: string): ImageIndexee => {
  const png = PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
  return indexer(png.data, png.width, png.height, palette);
};
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
for (const nom of IMAGES_DE_LA_MARCHE) images[nom] = lire(`../assets/marche/${nom}.png`);
for (const nom of IMAGES_DE_LA_VILLE) if (existsSync(new URL(`../assets/ville/${nom}.png`, import.meta.url))) images[nom] = lire(`../assets/ville/${nom}.png`);
const reliefs: Partial<Record<NomDImage, CarteDeRelief>> = {};
for (const [dossier, noms] of [['marche', IMAGES_DE_LA_MARCHE], ['ville', IMAGES_DE_LA_VILLE]] as const)
  for (const nom of noms) {
    const url = new URL(`../assets/${dossier}/relief/${nom}.png`, import.meta.url);
    if (!existsSync(url)) continue;
    const png = PNG.sync.read(readFileSync(url));
    reliefs[nom] = carteDeRelief(png.data, png.width, png.height);
  }
const facades = new Facades(images, palette, reliefs);
const PLACES = [
  { x: 1, y: 4, direction: 'est' as const },
  { x: 4, y: 4, direction: 'nord' as const },
  { x: 5, y: 2, direction: 'nord' as const },
  { x: 4, y: 4, direction: 'sud' as const },
];

function ecran(reglages: Partial<RenduDeLaVille['reglagesDuRelief']>, place: (typeof PLACES)[number]): Uint8Array {
  const rendu = new RenduDeLaVille(facades, palette);
  Object.assign(rendu.reglagesDuRelief, RELIEF_ETEINT, reglages);
  const sortie = new Uint8Array(W * H * 4);
  rendu.dessiner({ ...etatDeDepart(), ...place }, 3, sortie);
  return sortie;
}
const differents = (a: Uint8Array, b: Uint8Array) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++;
  return n;
};

describe('le relief dans la ville', () => {
  it('est allumé dans le jeu : les creux, la parallaxe, la neige qui tient (les ombres du relief, invisibles, retirées)', () => {
    expect(new RenduDeLaVille(facades, palette).reglagesDuRelief).toEqual(RELIEF_DU_JEU);
    expect(RELIEF_DU_JEU).toEqual({ ...RELIEF_ETEINT, creux: true, parallaxe: true, neige: true });
  });

  it('éteint, laisse l’écran tel quel, même après avoir été allumé', () => {
    for (const place of PLACES) {
      const rendu = new RenduDeLaVille(facades, palette);
      const etat = { ...etatDeDepart(), ...place };
      Object.assign(rendu.reglagesDuRelief, { creux: true, parallaxe: true, neige: true, neigeTombee: 1 });
      rendu.dessiner(etat, 3, new Uint8Array(W * H * 4));
      Object.assign(rendu.reglagesDuRelief, { creux: false, parallaxe: false, neige: false, profondeur: 14, forceDesCreux: 1 });
      const apres = new Uint8Array(W * H * 4);
      rendu.dessiner(etat, 3, apres);
      expect(differents(ecran({}, place), apres)).toBe(0);
    }
  }, LONG);

  it.each(['creux', 'parallaxe', 'neige'] as const)('allumé, %s change l’écran', (cle) => {
    let n = 0;
    for (const place of PLACES) n += differents(ecran({}, place), ecran({ [cle]: true, neigeTombee: 1 }, place));
    console.log(`${cle} : ${n} pixels changés sur quatre écrans.`);
    expect(n).toBeGreaterThan(200);
  }, LONG);
});
