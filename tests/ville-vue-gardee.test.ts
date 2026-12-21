import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { type ImageIndexee, indexer } from '../src/gfx/cycle';
import { type CarteDeRelief, carteDeRelief } from '../src/gfx/lumiere';
import { DIRECTIONS, HAUTEUR, LARGEUR, franchissable } from '../src/ville/carte';
import { avancer } from '../src/ville/deplacement';
import { type EtatDeLaVille, etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { RenduDeLaVille } from '../src/ville/rendu';
import { LONG } from './couleurs';

// La vue gardée (src/ville/rendu.ts) : quand l'œil ne bouge pas, le tampon de la lumière n'est pas refait, seuls le ciel
// et l'eau le sont. L'image doit rester la même, octet pour octet, que celle d'un rendu qui refait tout à chaque image.

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lire = (chemin: string): ImageIndexee => {
  const png = PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
  return indexer(png.data, png.width, png.height, palette, false);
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

/** Compare l'image du rendu qui garde la vue et celle du rendu qui l'oublie avant chaque image. Rend le nombre d'octets différents. */
function differences(garde: RenduDeLaVille, refait: RenduDeLaVille, etat: EtatDeLaVille, fraction: number, a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  garde.dessiner(etat, fraction, a);
  refait.oublierLaVue();
  refait.dessiner(etat, fraction, b);
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  return n;
}

describe('la vue gardée de la ville', () => {
  it('sur toute la carte, immobile, donne la même image que la vue refaite, octet pour octet', () => {
    const garde = new RenduDeLaVille(facades, palette);
    const refait = new RenduDeLaVille(facades, palette);
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    const places: { x: number; y: number }[] = [];
    for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) if (franchissable({ drapeaux: {} }, x, y)) places.push({ x, y });
    let k = 0;
    for (let p = 0; p < places.length; p += 3) {
      const direction = DIRECTIONS[k++ % 4];
      const etat = { ...etatDeDepart(), ...places[p], direction };
      // Six images sans bouger, le temps qui passe : les étoiles, la neige, l'eau, les lampes et le sapin bougent seuls.
      for (let i = 0; i < 6; i++) {
        // Les trois premières images pendant que la neige tombe encore sur les rebords, les autres après.
        etat.pas = (i < 3 ? 40 : 7000) + p * 13 + i * 7;
        etat.temps = etat.pas;
        expect(differences(garde, refait, etat, (i % 3) / 3, a, b), `en ${places[p].x},${places[p].y} vers ${direction}, image ${i}`).toBe(0);
      }
    }
    // La vue a bien été gardée : au moins deux images sur six à chaque place (les deux dernières, la neige tombée).
    expect(garde.vuesGardees).toBeGreaterThanOrEqual(Math.ceil(places.length / 3) * 2);
    expect(refait.vuesGardees).toBe(0);
  }, LONG);

  it('pendant une partie, avec des pas, des arrêts, les corbeaux et la neige qui tombe, donne la même image', () => {
    const garde = new RenduDeLaVille(facades, palette);
    const refait = new RenduDeLaVille(facades, palette);
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    const etat = etatDeDepart();
    const ACTIONS = ['avancer', null, null, 'gauche', null, 'avancer', 'avancer', null, null, null, 'droite', 'avancer', null, 'droite', null, null, 'reculer', 'gauche', null, 'avancer', 'lancer', null, null] as const;
    for (let image = 0; image < 260; image++) {
      // Trois pas entre deux images ; l'action tombe sur le premier.
      for (let p = 0; p < 3; p++) avancer(etat, (p === 0 ? ACTIONS[Math.floor(image / 4) % ACTIONS.length] : null) as never);
      // À mi-chemin, la neige a fini de tomber sur les rebords : la vue se garde plus longtemps.
      if (image === 130) etat.pas += 7000;
      expect(differences(garde, refait, etat, (image % 4) / 4, a, b), `image ${image}`).toBe(0);
    }
    expect(garde.vuesGardees).toBeGreaterThan(20);
  }, LONG);

  it('suit un réglage du relief changé en route', () => {
    const garde = new RenduDeLaVille(facades, palette);
    const refait = new RenduDeLaVille(facades, palette);
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    const etat = { ...etatDeDepart(), x: 4, y: 4, direction: 'nord' as const, pas: 500 };
    for (const reglage of [{}, { parallaxe: false }, { creux: false }, { neige: false }, { profondeur: 2 }, { neigeTombee: 0.5 }, { neigeTombee: 1 }, {}]) {
      Object.assign(garde.reglagesDuRelief, reglage);
      Object.assign(refait.reglagesDuRelief, reglage);
      for (let i = 0; i < 2; i++) expect(differences(garde, refait, etat, 0, a, b), JSON.stringify(reglage)).toBe(0);
    }
  }, LONG);
});
