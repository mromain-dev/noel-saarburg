import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { rgb } from '../src/gfx/palette';
import { GRAINE_DU_JEU } from '../src/route/code';
import { C, PALETTE, VIDE, dessins } from '../src/route/dessins';
import { type EtatDeLaRoute, etatDeDepart } from '../src/route/etat';
import { type ImageDeLaRoute, type ImagesDeLaRoute, LARGEUR_DE_LA_VOITURE, dessinsAvecImages, estUnFeu, estUneVitre, virerLaPose } from '../src/route/images';
import { FOCALE, RECUL } from '../src/route/projection';
import { RenduDeLaRoute, VIRAGE, VOLANT, poseDuVolant } from '../src/route/rendu';
import { ETAPES, tracer } from '../src/route/trace';
import { LONG, maxCouleursParLigne } from './couleurs';

/** La palette des images, pour les essais : un jaune, un rouge de feu, un bleu de vitre, un gris. */
const PALETTE_D_ESSAI = ['#f0c020', '#c0202a', '#1e2a6a', '#808080'];

/** Une image unie de cette teinte, avec un bord transparent ; `taches` : des pixels d'une autre teinte. */
function image(largeur: number, hauteur: number, teinte: string, taches: [number, number, string][] = []): ImageDeLaRoute {
  const rgba = new Uint8Array(largeur * hauteur * 4);
  const peindre = (x: number, y: number, hex: string) => {
    const [r, g, b] = rgb(hex);
    rgba.set([r, g, b, 255], (y * largeur + x) * 4);
  };
  for (let y = 1; y < hauteur - 1; y++) for (let x = 1; x < largeur - 1; x++) peindre(x, y, teinte);
  for (const [x, y, hex] of taches) peindre(x, y, hex);
  return { largeur, hauteur, rgba };
}

function etat(etape: number, z: number): EtatDeLaRoute {
  const e = etatDeDepart(GRAINE_DU_JEU, etape);
  e.mode = 'course';
  e.attente = 0;
  e.z = z;
  e.vehicules = [];
  return e;
}

describe('les images à la place des dessins (src/route/images.ts)', () => {
  it('une voiture de face sans voiture de dos : les voitures croisées de toutes les couleurs se dessinent', () => {
    const { dessins: d, palette } = dessinsAvecImages({ 'face-2026': image(40, 30, '#808080') }, PALETTE_D_ESSAI);
    expect(d.autres[0].face).toHaveLength(1);
    expect(d.autres[0].dos.length).toBeGreaterThan(1);
    const rendu = new RenduDeLaRoute(d, palette);
    const e = etat(0, 300);
    for (let couleur = 0; couleur < 5; couleur++) {
      e.vehicules.push({ sorte: 'voiture', z: e.z + 15 + couleur * 6, x: -0.45, v: -15, croisiere: -15, couleur, annee: e.annee, contact: 0, suivi: 0, range: false });
    }
    expect(() => rendu.dessiner(e, 0, new Uint8ClampedArray(W * H * 4))).not.toThrow();
  });

  it('sans image, garde les dessins, et la palette des dessins vient d’abord', () => {
    const { dessins: d, palette } = dessinsAvecImages({}, PALETTE_D_ESSAI);
    const ref = dessins();
    expect(palette).toEqual([...PALETTE, ...PALETTE_D_ESSAI]);
    expect(d.bord.sapin.px).toEqual(ref.bord.sapin.px);
    expect(d.voitures[0]['tout-droit'].px).toEqual(ref.voitures[0]['tout-droit'].px);
    expect(d.voitures[0]['gauche-fort']).toBeUndefined();
    expect(d.feux).toEqual([]);
    expect(d.vitres).toEqual([]);
  });

  it('pose la voiture de Peter pixel pour pixel, et range ses feux à part', () => {
    const droite = image(66, 44, '#f0c020', [
      [10, 20, '#c0202a'],
      [55, 20, '#c0202a'],
    ]);
    const { dessins: d, palette } = dessinsAvecImages({ 'peter-2026-tout-droit': droite, 'peter-2026-gauche': image(80, 50, '#f0c020') }, PALETTE_D_ESSAI);
    const v = d.voitures[0];
    expect(v['tout-droit'].largeur).toBe(66);
    // À sa place devant la caméra, sa hauteur à l'écran est celle de l'image : un pixel pour un pixel.
    expect(Math.round((v['tout-droit'].metres * FOCALE) / RECUL)).toBe(44);
    expect(Math.round((v.gauche.metres * FOCALE) / RECUL)).toBe(50);
    expect((v['tout-droit'].metres / 44) * 66).toBeCloseTo(LARGEUR_DE_LA_VOITURE);
    // La pose qui manque prend la pose droite ; celles du volant à fond restent absentes.
    expect(v.droite).toBe(v['tout-droit']);
    expect(v['gauche-fort']).toBeUndefined();
    // Les autres époques gardent leur dessin.
    expect(d.voitures[1]['tout-droit'].px).toEqual(dessins().voitures[1]['tout-droit'].px);
    // Le rouge des feux a son indice à lui, de la même teinte ; le jaune de la caisse prend celui de la palette des images.
    expect(d.feux).toHaveLength(1);
    const feu = d.feux[0];
    expect(palette[feu]).toBe('#c0202a');
    expect(v['tout-droit'].px[20 * 66 + 10]).toBe(feu);
    expect(v['tout-droit'].px[20 * 66 + 30]).toBe(PALETTE.length);
    expect(v['tout-droit'].px[0]).toBe(VIDE);
  });

  it('met chaque objet du bord à la place du sien, à sa hauteur et de sa forme', () => {
    const images: ImagesDeLaRoute = {
      sapin: image(30, 60, '#808080'),
      'panneau-virage': image(10, 24, '#808080'),
      'lampadaire-1986': image(8, 40, '#808080'),
      congere: image(20, 12, '#808080', [[5, 5, '#c0202a']]),
    };
    const { dessins: d } = dessinsAvecImages(images, PALETTE_D_ESSAI);
    const ref = dessins();
    expect(d.bord.sapin.largeur).toBe(30);
    expect(d.bord.sapin.metres).toBe(ref.bord.sapin.metres);
    expect(d.bord.sapin.forme).toBe(ref.bord.sapin.forme);
    // Le panneau de Gemini n'a pas de flèche : le même des deux côtés.
    expect(d.panneauGauche).toBe(d.bord['panneau-virage']);
    // Le lampadaire d'autrefois ne remplace pas celui d'aujourd'hui.
    expect(d.bordAutrefois.lampadaire?.largeur).toBe(8);
    expect(d.bord.lampadaire.px).toEqual(ref.bord.lampadaire.px);
    // Le rouge d'une congère n'est pas un feu.
    expect(d.congere.largeur).toBe(20);
    expect(d.feux).toEqual([]);
  });

  it('allume la nuit les feux des voitures et les vitres de la maison, et rien d’autre', () => {
    const images: ImagesDeLaRoute = {
      'peter-2026-tout-droit': image(66, 44, '#f0c020', [[10, 20, '#c0202a']]),
      maison: image(40, 40, '#808080', [[10, 10, '#1e2a6a']]),
      piquet: image(6, 20, '#c0202a'),
    };
    const { dessins: d, palette } = dessinsAvecImages(images, PALETTE_D_ESSAI);
    expect(d.vitres).toHaveLength(1);
    const rouge = PALETTE.length + 1;
    const rendu = new RenduDeLaRoute(d, palette);
    const rgba = new Uint8ClampedArray(W * H * 4);
    rendu.reglages.heure = 0;
    rendu.dessiner(etat(0, 900), 0, rgba);
    expect(rendu.remplacements[d.feux[0]]).toBe(d.feux[0]);
    expect(rendu.remplacements[d.vitres[0]]).toBe(d.vitres[0]);
    rendu.reglages.heure = 0.5;
    rendu.dessiner(etat(0, 900), 0, rgba);
    expect(rendu.remplacements[d.feux[0]]).toBe(C.feu);
    expect(rendu.remplacements[d.vitres[0]]).toBe(C.fenetre);
    // Le rouge du piquet reste le sien.
    expect(rendu.remplacements[rouge]).toBe(rouge);
    // Une voiture dont la carrosserie est majoritairement rouge ou orange (2016, 1986) ne bascule pas en feu.
    const { dessins: dRouge } = dessinsAvecImages({ 'peter-2016-tout-droit': image(60, 46, '#c0202a') }, PALETTE_D_ESSAI);
    expect(dRouge.feux).toEqual([]);
  });

  it('reconnaît un feu et une vitre à leur teinte', () => {
    expect(estUnFeu(192, 92, 42)).toBe(true);
    expect(estUnFeu(86, 2, 12)).toBe(true);
    expect(estUnFeu(187, 122, 0)).toBe(false);
    expect(estUnFeu(56, 8, 13)).toBe(false);
    expect(estUneVitre(30, 42, 106)).toBe(true);
    expect(estUneVitre(238, 238, 255)).toBe(false);
    expect(estUneVitre(128, 128, 128)).toBe(false);
  });

  it('lit le relief dans la carte de relief, et dans la clarté sans elle', () => {
    // Une image unie n'a pas de relief par sa clarté ; une carte en pente lui en donne un.
    const unie = image(20, 20, '#808080');
    const pente = new Uint8Array(20 * 20 * 4);
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) pente.set([x * 12, x * 12, x * 12, 255], (y * 20 + x) * 4);
    const sans = dessinsAvecImages({ rocher: unie }, PALETTE_D_ESSAI).dessins.bord.rocher.normales;
    const avec = dessinsAvecImages({ rocher: { ...unie, relief: pente } }, PALETTE_D_ESSAI).dessins.bord.rocher.normales;
    const milieu = 10 * 20 + 10;
    expect(sans?.nx[milieu]).toBeCloseTo(0);
    // La hauteur monte vers la droite : la surface regarde vers la gauche.
    expect(avec?.nx[milieu]).toBeLessThan(-0.1);
  });

  it('refuse une palette trop longue pour laisser le vide', () => {
    const longue = Array.from({ length: 200 }, (_, i) => `#${i.toString(16).padStart(2, '0')}4040`);
    expect(() => dessinsAvecImages({}, longue)).toThrow();
  });
});

describe('la pose de la voiture (src/route/rendu.ts)', () => {
  it('reste de face et penche par crans, du côté où elle tourne', () => {
    const { voitures } = dessins();
    const sans = voitures[0];
    expect(poseDuVolant(sans, 0)).toEqual({ pose: sans['tout-droit'], cran: 0 });
    expect(poseDuVolant(sans, 0.05).cran).toBe(0);
    expect(poseDuVolant(sans, -0.2)).toEqual({ pose: sans['tout-droit'], cran: -1 });
    expect(poseDuVolant(sans, 0.5).cran).toBe(2);
    expect(poseDuVolant(sans, -0.7).cran).toBe(-3);
    expect(poseDuVolant(sans, 1)).toEqual({ pose: sans['tout-droit'], cran: VIRAGE.seuils.length });
  });

  it('montre le flanc seulement quand elle glisse fort, davantage le volant à fond s’il y a la pose', () => {
    const { voitures } = dessins();
    const sans = voitures[0];
    const g = VIRAGE.glisse;
    expect(poseDuVolant(sans, -0.5, g)).toEqual({ pose: sans.gauche, cran: 0 });
    expect(poseDuVolant(sans, 1, g).pose).toBe(sans.droite);
    expect(poseDuVolant(sans, 1, g / 2).pose).toBe(sans['tout-droit']);
    const avec = { ...sans, 'gauche-fort': dessins().bord.sapin, 'droite-fort': dessins().bord.rocher };
    expect(poseDuVolant(avec, -(VOLANT.tourne + VOLANT.fort) / 2, g).pose).toBe(avec.gauche);
    expect(poseDuVolant(avec, -1, g).pose).toBe(avec['gauche-fort']);
    expect(poseDuVolant(avec, 1, g).pose).toBe(avec['droite-fort']);
  });

  it('prend les étapes dessinées du virage quand il y en a : une par cran, le miroir à gauche', () => {
    const { voitures, bord } = dessins();
    const droite = [bord.sapin, bord.rocher, bord.piquet, { ...bord.sapin }, { ...bord.rocher }];
    const gauche = droite.map((x) => ({ ...x }));
    const avec = { ...voitures[0], virage: { droite, gauche } };
    expect(poseDuVolant(avec, 0)).toEqual({ pose: droite[0], cran: 0 });
    expect(poseDuVolant(avec, 0.2).pose).toBe(droite[1]);
    expect(poseDuVolant(avec, -0.5).pose).toBe(gauche[2]);
    expect(poseDuVolant(avec, 1, 1)).toEqual({ pose: droite[4], cran: 0 });
  });

  it('garde les deux dernières des sept poses pour le dérapage', () => {
    const { voitures, bord } = dessins();
    const droite = Array.from({ length: 7 }, () => ({ ...bord.sapin }));
    const avec = { ...voitures[0], virage: { droite, gauche: droite.map((x) => ({ ...x })) } };
    expect(poseDuVolant(avec, 0.15).pose).toBe(droite[1]);
    expect(poseDuVolant(avec, 1).pose).toBe(droite[4]);
    expect(poseDuVolant(avec, 1, VIRAGE.glisse).pose).toBe(droite[5]);
    expect(poseDuVolant(avec, 1, 1).pose).toBe(droite[6]);
  });

  it('penche le haut de l’image et laisse les roues en place', () => {
    const d = { largeur: 2, hauteur: 5, px: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), metres: 1, forme: 'rond' as const };
    const v = virerLaPose(d, 2);
    expect(v.largeur).toBe(6);
    expect(v.hauteur).toBe(5);
    // La ligne du bas ne bouge pas (au milieu de la marge) ; celle du haut part de 2 pixels vers la droite.
    expect(Array.from(v.px.subarray(4 * 6, 5 * 6))).toEqual([VIDE, VIDE, 9, 10, VIDE, VIDE]);
    expect(Array.from(v.px.subarray(0, 6))).toEqual([VIDE, VIDE, VIDE, VIDE, 1, 2]);
    const g = virerLaPose(d, -2);
    expect(Array.from(g.px.subarray(0, 6))).toEqual([1, 2, VIDE, VIDE, VIDE, VIDE]);
  });
});

/** Les images du dépôt (assets/route/), lues comme le jeu les lit, si elles ont été converties. */
const DOSSIER = new URL('../assets/route/', import.meta.url);
const AVEC_IMAGES = existsSync(new URL('palette.json', DOSSIER));

function imagesDuDepot(): { images: Record<string, ImageDeLaRoute>; palette: string[] } {
  const images: Record<string, ImageDeLaRoute> = {};
  for (const f of readdirSync(DOSSIER).filter((n) => n.endsWith('.png'))) {
    const nom = f.slice(0, -4);
    const png = PNG.sync.read(readFileSync(new URL(f, DOSSIER)));
    const chemin = new URL(`relief/${f}`, DOSSIER);
    const relief = existsSync(chemin) ? PNG.sync.read(readFileSync(chemin)).data : undefined;
    images[nom] = { largeur: png.width, hauteur: png.height, rgba: png.data, relief };
  }
  return { images, palette: JSON.parse(readFileSync(new URL('palette.json', DOSSIER), 'utf8')).palette };
}

describe.skipIf(!AVEC_IMAGES)('les images du dépôt dans la route', () => {
  it('tiennent toutes sur la palette, sans dépasser 256 couleurs par ligne, de jour et de nuit', { timeout: LONG }, () => {
    const { images, palette: p } = imagesDuDepot();
    const { dessins: d, palette } = dessinsAvecImages(images, p);
    expect(palette.length).toBeLessThan(VIDE);
    // Chaque image a remplacé son dessin.
    if (images['peter-2026-tout-droit']) expect(d.voitures[0]['tout-droit'].largeur).toBe(images['peter-2026-tout-droit'].largeur);
    if (images.sapin) expect(d.bord.sapin.largeur).toBe(images.sapin.largeur);
    // Le pixel art se compte sans les effets (CLAUDE.md) : ni brouillard, ni lumière, ni météo.
    const rendu = new RenduDeLaRoute(d, palette);
    Object.assign(rendu.reglages, { brouillard: false, soleil: false, phares: false, lampes: false, meteo: false });
    const rgba = new Uint8ClampedArray(W * H * 4);
    for (let k = 0; k < 20; k++) {
      const etape = k % ETAPES.length;
      const t = tracer(GRAINE_DU_JEU, etape);
      const e = etat(etape, 300 + ((k * 0.37) % 1) * (t.longueur - 400));
      e.volant = ((k % 5) - 2) * 0.45;
      rendu.reglages.heure = k % 2 ? 0.55 : 0.05;
      rgba.fill(0);
      rendu.dessiner(e, 0, rgba);
      for (let i = 3; i < rgba.length; i += 4) expect(rgba[i]).toBe(255);
      expect(maxCouleursParLigne(rgba, W, H)).toBeLessThanOrEqual(256);
    }
  });

  it('prennent la lumière selon leur relief : leurs pixels ne regardent pas tous droit devant', () => {
    const { images, palette: p } = imagesDuDepot();
    const { dessins: d, palette } = dessinsAvecImages(images, p);
    const rendu = new RenduDeLaRoute(d, palette);
    rendu.dessiner(etat(0, 900), 0, new Uint8ClampedArray(W * H * 4));
    // La voiture de Peter : des pixels qui regardent vers le haut, d'autres vers le bas.
    let haut = 0;
    let bas = 0;
    for (const v of rendu.pentes) {
      if (v > 20) haut++;
      if (v < -20) bas++;
    }
    expect(haut).toBeGreaterThan(30);
    expect(bas).toBeGreaterThan(30);
  });
});
