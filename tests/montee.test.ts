import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { EcranAnime, indexer } from '../src/gfx/cycle';
import { estCouleurAmiga } from '../src/gfx/palette';
import { DUREE_MONTEE, FACADE, RenduDeLaMontee, TEMPS_MONTEE, hauteurDeCamera } from '../src/montee/montee';
import { cadreDeLaFenetre } from '../src/ouverture/cadre';
import { COULEURS_VITRE_DEHORS, DECALAGE_DE_LA_FENETRE, couleurDeLaVitreDuDehors } from '../src/ouverture/vitreDehors';
import { LONG, maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const lirePalette = (chemin: string) => (JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8')) as { palette: string[] }).palette;
const palette = lirePalette('../assets/montee/montee.palette.json');
const paletteFenetre = lirePalette('../assets/ouverture/saarburg.palette.json');
const png = PNG.sync.read(readFileSync(new URL('../assets/montee/facade.png', import.meta.url)));

describe('la montée le long de la façade', () => {
  const rendu = new RenduDeLaMontee(new EcranAnime(indexer(png.data, png.width, png.height, palette), []));

  it('a une façade de la hauteur prévue, dans sa palette, avec un ciel transparent', () => {
    expect(png.height).toBe(FACADE.hauteur);
    expect([320, W]).toContain(png.width);
    expect(png.data[3]).toBe(0);
    expect(palette.length).toBeLessThanOrEqual(COULEURS_MAX - 1);
  });

  it('monte du bas de la façade jusqu’à la grande fenêtre, sans en sortir', () => {
    expect(hauteurDeCamera(0)).toBe(FACADE.depart);
    expect(hauteurDeCamera(TEMPS_MONTEE.finDuDefilement)).toBe(FACADE.arrivee);
    for (let t = 0; t < DUREE_MONTEE; t += 0.1) {
      const h = hauteurDeCamera(t);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h + H).toBeLessThanOrEqual(FACADE.hauteur);
    }
  });

  it('garde au plus 32 couleurs par ligne, toutes Amiga', () => {
    for (const t of [0, 2.5, 5, 6.1, 7.9]) {
      const sortie = new Uint8Array(W * H * 4);
      rendu.dessiner(t, sortie);
      expect(maxCouleursParLigne(sortie, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
      for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
    }
  }, LONG);

  it('finit sur la fenêtre vue du dehors, en plein écran', () => {
    const sortie = new Uint8Array(W * H * 4);
    rendu.dessiner(TEMPS_MONTEE.finDuFondu + 0.1, sortie);
    const c = (x: number, y: number) => `#${[0, 1, 2].map((k) => sortie[(y * W + x) * 4 + k].toString(16).padStart(2, '0')).join('')}`;
    const ox = DECALAGE_DE_LA_FENETRE;
    for (const [x, y] of [[0, 0], [160, 128], [300, 30], [37, 200], [W - 1, 100]]) expect(c(x, y)).toBe(couleurDeLaVitreDuDehors(x - ox, y));
    // Le grand carreau est au milieu de l'écran, et les carreaux des côtés vont jusqu'aux bords.
    const bois: string[] = [COULEURS_VITRE_DEHORS.bois, COULEURS_VITRE_DEHORS.boisClair];
    expect(bois).not.toContain(c(W >> 1, 128));
    expect(bois).not.toContain(c(12, 128));
    expect(bois).not.toContain(c(W - 13, 128));
  });
});

describe('la fenêtre vue du dehors', () => {
  it('ajoute au plus cinq teintes aux palettes de la montée et de la fenêtre : on reste sous les 256 registres', () => {
    const teintes = Object.values(COULEURS_VITRE_DEHORS);
    expect(teintes.length).toBeLessThanOrEqual(5);
    expect(new Set([...palette, ...teintes]).size).toBeLessThanOrEqual(COULEURS_MAX);
    expect(new Set([...paletteFenetre, ...teintes]).size).toBeLessThanOrEqual(COULEURS_MAX);
  });

  it('montre le quadrillage à l’envers : le grand carreau au milieu, du givre lumineux', () => {
    expect(couleurDeLaVitreDuDehors(160, 128)).not.toBe(COULEURS_VITRE_DEHORS.bois);
    // Le montant entre le grand carreau et le bloc de droite (vu du dedans, x 230 à 244) passe à gauche (x 75 à 89).
    expect([COULEURS_VITRE_DEHORS.bois, COULEURS_VITRE_DEHORS.boisClair]).toContain(couleurDeLaVitreDuDehors(82, 128));
  });

  it('est le miroir exact de la fenêtre vue de la pièce, sur toute la largeur : le fondu tombe pile sur elle', () => {
    const dedans = cadreDeLaFenetre(W);
    const ox = DECALAGE_DE_LA_FENETRE;
    const bois: string[] = [COULEURS_VITRE_DEHORS.bois, COULEURS_VITRE_DEHORS.boisClair];
    let verre = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const dehorsVerre = !bois.includes(couleurDeLaVitreDuDehors(x - ox, y));
        const dedansVerre = dedans[y * W + (W - 1 - x)] === null;
        expect(dehorsVerre, `(${x}, ${y})`).toBe(dedansVerre);
        if (dehorsVerre) verre++;
      }
    expect(verre).toBeGreaterThan(W * H * 0.5);
  });
});
