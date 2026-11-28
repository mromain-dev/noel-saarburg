import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_DECOR, COULEURS_MAX, H, W } from '../src/config';
import { EcranAnime, indexer } from '../src/gfx/cycle';
import { estCouleurAmiga, rgb } from '../src/gfx/palette';
import { CYCLES_DES_IMAGES, FENETRES, couleurDuCiel, teintesDuSoir } from '../src/marche/decor';
import { type Images, RenduDeLaMarche } from '../src/marche/rendu';
import { FONDERIE, LONGUEUR_DE_LA_RUE, MAISONS, NOMS_D_IMAGES, PLANS, PONT, POSES_DU_PORTEUR, taille, xAEcran } from '../src/marche/rue';
import { DUREE_MARCHE, ETAPES, RUE, TEMPS_MARCHE, camera, etatDuPorteurDansLaMarche } from '../src/marche/trajet';
import { LONG, couleursParLigne, maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lire = (nom: string) => PNG.sync.read(readFileSync(new URL(`../assets/marche/${nom}.png`, import.meta.url)));
const NOMS = NOMS_D_IMAGES;

describe('les images de la marche', () => {
  it('partagent une palette de 200 couleurs au plus : le reste des registres sert au ciel, aux cycles et au porteur', () => {
    expect(palette.length).toBeLessThanOrEqual(COULEURS_DECOR);
    for (const c of palette) expect(estCouleurAmiga(c)).toBe(true);
  });

  it('ne prennent que des couleurs de la palette, avec un fond transparent', () => {
    for (const nom of NOMS) {
      const png = lire(nom);
      for (const c of toutesLesCouleurs(png.data, png.width, png.height)) expect(palette).toContain(c);
      // Le coin en haut à gauche de chaque image est du ciel ou du fond : transparent.
      expect(png.data[3]).toBe(0);
      // Et l'image a la taille que la rue attend.
      expect([png.width, png.height]).toEqual(taille(nom));
    }
  });

  it('ont des cycles qui tiennent dans les 256 registres, et qui animent des pixels', () => {
    for (const nom of NOMS) {
      const png = lire(nom);
      const e = new EcranAnime(indexer(png.data, png.width, png.height, palette), CYCLES_DES_IMAGES[nom] ?? []);
      expect(e.paletteEtendue.length).toBeLessThan(COULEURS_MAX);
      if (CYCLES_DES_IMAGES[nom]) expect([...e.cycleDuPixel].some((k) => k >= 0)).toBe(true);
    }
  }, LONG);
});

describe('l’image de la marche', () => {
  const images = Object.fromEntries(
    NOMS.map((nom) => {
      const png = lire(nom);
      return [nom, new EcranAnime(indexer(png.data, png.width, png.height, palette), CYCLES_DES_IMAGES[nom] ?? [])];
    }),
  ) as Images;
  const rendu = new RenduDeLaMarche(images, palette);

  it('garde au plus 256 couleurs par ligne et couvre tout l’écran', () => {
    for (const t of [0, 3.2, 7.5, 13, 21.7, 30, 36.4, DUREE_MARCHE - 0.1]) {
      const sortie = new Uint8Array(W * H * 4);
      rendu.dessiner(t, sortie);
      expect(maxCouleursParLigne(sortie, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
      for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
      let transparents = 0;
      for (let i = 3; i < sortie.length; i += 4) if (sortie[i] !== 255) transparents++;
      expect(transparents).toBe(0);
    }
  }, LONG);

  it('montre la rue jusqu’en bas : aucune ligne du bas n’est du ciel', () => {
    for (const t of [0, 13, 30, 39]) {
      const sortie = new Uint8Array(W * H * 4);
      rendu.dessiner(t, sortie);
      const bas = couleursParLigne(sortie, W, H)[H - 1];
      const ciel = couleurDuCiel(H - 1, t / DUREE_MARCHE);
      expect(bas.has(`#${ciel.map((v) => v.toString(16).padStart(2, '0')).join('')}`)).toBe(false);
    }
  }, LONG);
});

describe('le trajet du porteur', () => {
  it('part des maisons, s’arrête à la fonderie, lève la tête, repart, puis s’arrête sur le pont', () => {
    expect(etatDuPorteurDansLaMarche(0)).toMatchObject({ x: ETAPES.depart, pose: 'marche' });
    expect(etatDuPorteurDansLaMarche(TEMPS_MARCHE.arriveeFonderie + 0.5)).toMatchObject({ x: ETAPES.fonderie, pose: 'arret' });
    expect(etatDuPorteurDansLaMarche(TEMPS_MARCHE.cloche).pose).toBe('regard');
    const plusLoin = etatDuPorteurDansLaMarche(TEMPS_MARCHE.repart + 5);
    expect(plusLoin.pose).toBe('marche');
    expect(plusLoin.x).toBeLessThan(ETAPES.fonderie);
    expect(etatDuPorteurDansLaMarche(DUREE_MARCHE - 0.1)).toMatchObject({ x: ETAPES.pont, pose: 'regard' });
  });

  it('marche d’un pas régulier, à l’échelle des maisons (entre 15 et 35 pixels par seconde)', () => {
    const v1 = (ETAPES.depart - ETAPES.fonderie) / TEMPS_MARCHE.arriveeFonderie;
    const v2 = (ETAPES.fonderie - ETAPES.pont) / (TEMPS_MARCHE.arriveePont - TEMPS_MARCHE.repart);
    for (const v of [v1, v2]) {
      expect(v).toBeGreaterThan(15);
      expect(v).toBeLessThan(35);
    }
  });

  it('reste à l’écran, et la caméra ne sort pas de la rue', () => {
    for (let t = 0; t < DUREE_MARCHE; t += 0.25) {
      const p = etatDuPorteurDansLaMarche(t);
      const cam = camera(p.x);
      expect(cam).toBeGreaterThanOrEqual(0);
      expect(cam).toBeLessThanOrEqual(RUE.largeur - W);
      expect(p.x - cam).toBeGreaterThanOrEqual(0);
      expect(p.x - cam).toBeLessThan(W - 18);
    }
  });

  it('a une image par pose, toutes de la même hauteur, les pieds sur le trottoir', () => {
    const hauteurs = new Set(Object.values(POSES_DU_PORTEUR).flat().map((nom) => taille(nom)[1]));
    expect(hauteurs.size).toBe(1);
    expect(POSES_DU_PORTEUR.marche.length).toBe(4);
  });
});

describe('la rue en morceaux', () => {
  it('pose les maisons de gauche à droite, sans chevauchement, après le pont', () => {
    let fin = PONT.x + taille('pont')[0];
    for (const m of MAISONS) {
      expect(m.x).toBeGreaterThanOrEqual(fin);
      fin = m.x + taille(m.image)[0];
    }
    expect(fin).toBe(LONGUEUR_DE_LA_RUE);
  });

  it('arrête le porteur devant la vitrine de la fonderie, et au milieu du pont', () => {
    expect(ETAPES.fonderie).toBeGreaterThan(FONDERIE.x);
    expect(ETAPES.fonderie + 21).toBeLessThan(FONDERIE.x + taille('fonderie')[0]);
    expect(ETAPES.pont).toBeGreaterThan(PONT.x + 40);
    expect(ETAPES.pont).toBeLessThan(PONT.x + taille('pont')[0] - 40);
  });

  it('a des plans lointains assez larges pour tout le trajet de la caméra', () => {
    for (const plan of [PLANS.collines, PLANS.toits, PLANS.brume]) {
      for (const cam of [0, RUE.largeur - W]) {
        const gauche = Math.min(...plan.morceaux.map((m) => xAEcran(m, plan.parallaxe, cam)));
        const droite = Math.max(...plan.morceaux.map((m) => xAEcran(m, plan.parallaxe, cam) + taille(m.image)[0]));
        expect(gauche).toBeLessThanOrEqual(0);
        expect(droite).toBeGreaterThanOrEqual(W);
      }
    }
  });

  it('ne cache jamais le porteur derrière un grand sapin pendant ses arrêts', () => {
    for (const t of [0, TEMPS_MARCHE.arriveeFonderie + 1, TEMPS_MARCHE.regardCloche + 2, DUREE_MARCHE - 1]) {
      const p = etatDuPorteurDansLaMarche(t);
      const cam = camera(p.x);
      for (const m of PLANS.sapins.morceaux) {
        const x = xAEcran(m, PLANS.sapins.parallaxe, cam);
        const devant = x < p.x - cam + 18 && x + taille('sapin')[0] > p.x - cam + 4;
        expect(devant).toBe(false);
      }
    }
  });
});

describe('le soir qui tombe', () => {
  it('fait passer le ciel du couchant (chaud à l’horizon) à la nuit (bleu)', () => {
    const couchant = couleurDuCiel(170, 0);
    const nuit = couleurDuCiel(170, 1);
    expect(couchant[0]).toBeGreaterThan(couchant[2]);
    expect(nuit[2]).toBeGreaterThan(nuit[0]);
  });

  it('allume les fenêtres par groupe, éteintes au début', () => {
    for (const f of FENETRES) {
      const k = palette.findIndex((hex) => f.famille(rgb(hex)));
      expect(k).toBeGreaterThanOrEqual(0);
      const avant = teintesDuSoir(palette, 0, 0)[k];
      const apres = teintesDuSoir(palette, f.allumage + 1, 0.3)[k];
      expect(apres).toEqual(rgb(palette[k]));
      expect(avant[0] + avant[1] + avant[2]).toBeLessThan(apres[0] + apres[1] + apres[2]);
    }
  });
});
