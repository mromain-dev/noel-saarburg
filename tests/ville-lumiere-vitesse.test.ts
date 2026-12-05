import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { type ImageIndexee, indexer } from '../src/gfx/cycle';
import { type CarteDeRelief, carteDeRelief } from '../src/gfx/lumiere';
import { etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { RenduDeLaVille } from '../src/ville/rendu';
import { RELIEF_ETEINT } from '../src/gfx/relief';
import { LONG } from './couleurs';

// La vitesse de la lumière de la ville, dans un fichier à part : chaque fichier de tests a son propre processus,
// la mesure n'y dépend pas des autres tests (qui préparent le moteur JavaScript à d'autres images).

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

describe('la vitesse de la lumière de la ville', () => {
  it('reste légère : l’écran éclairé coûte moins de trois fois l’écran sans lumière', () => {
    // La lumière seule, sans le relief au-delà de la lumière (mesuré à part, plus bas).
    const allume = new RenduDeLaVille(facades, palette);
    Object.assign(allume.reglagesDuRelief, RELIEF_ETEINT);
    const eteint = new RenduDeLaVille(facades, palette, {}, { lumiere: false });
    const sortie = new Uint8Array(W * H * 4);
    const etat = { ...etatDeDepart(), x: 8, y: 4, direction: 'sud' as const };
    for (let k = 0; k < 10; k++) {
      allume.dessiner({ ...etat, pas: k }, 0, sortie);
      eteint.dessiner({ ...etat, pas: k }, 0, sortie);
    }
    // Les deux écrans en alternance : un autre test qui tourne en même temps ralentit l'un autant que l'autre.
    let ms = 0;
    let msSans = 0;
    for (let k = 0; k < 30; k++) {
      const t0 = performance.now();
      allume.dessiner({ ...etat, pas: k }, 0, sortie);
      const t1 = performance.now();
      eteint.dessiner({ ...etat, pas: k }, 0, sortie);
      ms += t1 - t0;
      msSans += performance.now() - t1;
    }
    ms /= 30;
    msSans /= 30;
    console.log(`Lumière de la ville : ${ms.toFixed(1)} ms par écran (sans elle : ${msSans.toFixed(1)} ms).`);
    // Comparée à l'écran sans lumière, la mesure ne dépend pas de la machine. Un calcul d'ombre par pixel et par image la ferait exploser.
    expect(ms).toBeLessThan(msSans * 3);
  }, LONG);

  it('reste jouable avec le relief : les quatre effets coûtent moins que la lumière elle-même', () => {
    const avec = new RenduDeLaVille(facades, palette);
    const sans = new RenduDeLaVille(facades, palette);
    Object.assign(sans.reglagesDuRelief, RELIEF_ETEINT);
    const sortie = new Uint8Array(W * H * 4);
    const etat = { ...etatDeDepart(), x: 4, y: 4, direction: 'nord' as const };
    for (let k = 0; k < 10; k++) {
      avec.dessiner({ ...etat, pas: k }, 0, sortie);
      sans.dessiner({ ...etat, pas: k }, 0, sortie);
    }
    let ms = 0;
    let msSans = 0;
    for (let k = 0; k < 30; k++) {
      const t0 = performance.now();
      avec.dessiner({ ...etat, pas: k }, 0, sortie);
      const t1 = performance.now();
      sans.dessiner({ ...etat, pas: k }, 0, sortie);
      ms += t1 - t0;
      msSans += performance.now() - t1;
    }
    console.log(`Relief de la ville : ${(ms / 30).toFixed(1)} ms par écran (sans lui : ${(msSans / 30).toFixed(1)} ms).`);
    expect(ms).toBeLessThan(msSans * 2);
  }, LONG);
});
