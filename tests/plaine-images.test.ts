import { describe, expect, it } from 'vitest';
import { DOSE, mot } from '../src/plaine/dessins';
import { BULLE, type ImageEnCouleurs, NOMS_DU_DINO, poseEnImage, posesEnImages, teinter } from '../src/plaine/images';

/** Une petite image : un corps vert de 12 × 6, et dessus une bulle bleue de 6 × 4 avec un reflet blanc. */
function image(): ImageEnCouleurs {
  const l = 12;
  const h = 10;
  const px = new Uint32Array(l * h);
  const vert = mot('#237b14') >>> 0;
  const bleu = mot('#38a9fe') >>> 0;
  const blanc = mot('#eeeeff') >>> 0;
  for (let y = 4; y < 10; y++) for (let x = 0; x < l; x++) px[y * l + x] = vert;
  for (let y = 0; y < 4; y++) for (let x = 3; x < 9; x++) px[y * l + x] = bleu;
  px[1 * l + 5] = blanc;
  return { l, h, px };
}

describe('le dinosaure de la plaine en images', () => {
  it('retrouve la bulle : son milieu, son bas, son bord, son reflet', () => {
    const p = poseEnImage(image());
    expect(p.bulleX).toBe(5);
    expect(p.bulleY).toBe(3);
    expect(p.bulle[0 * 12 + 3]).toBe(BULLE.bord);
    expect(p.bulle[2 * 12 + 5]).toBe(BULLE.verre);
    expect(p.bulle[1 * 12 + 5]).toBe(BULLE.reflet);
    expect(p.bulle[6 * 12 + 5]).toBe(BULLE.rien);
  });

  it('teinte la nuit plus sombre que l’aube, et laisse le vide vide', () => {
    const p = poseEnImage(image());
    const i = 6 * 12 + 2;
    const clarte = (c: number) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    const nuit = teinter(p, 0)[i];
    const aube = teinter(p, DOSE)[i];
    expect(clarte(nuit)).toBeLessThan(clarte(aube));
    expect(teinter(p, DOSE >> 1)[0]).toBe(0);
  });

  it('ne refait les teintes que si l’heure change', () => {
    const p = poseEnImage(image());
    const a = teinter(p, 300);
    a[6 * 12] = 123;
    expect(teinter(p, 300)[6 * 12]).toBe(123);
    expect(teinter(p, 301)[6 * 12]).not.toBe(123);
  });

  it('demande les neuf images, sinon rend null', () => {
    const toutes = Object.fromEntries(NOMS_DU_DINO.map((n) => [n, image()]));
    const p = posesEnImages(toutes);
    expect(p?.marche).toHaveLength(6);
    expect(p?.leve).toHaveLength(4);
    expect(p?.baille).toHaveLength(3);
    const { couche: _, ...sansUne } = toutes;
    expect(posesEnImages(sansUne)).toBeNull();
  });
});

// ---------- Le décor et Peter, avec les vraies images du dépôt ----------

import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { H, W } from '../src/config';
import { etatDeDepart } from '../src/plaine/etat';
import { NOMS_DES_OMBRES, NOMS_DE_PETER, NOMS_DU_DECOR, bonhommeEnImages, decorEnImages, ombresEnImages, imageTeintee, milieuDeLaLumiere, nuagesEnTeintes, peterEnImages } from '../src/plaine/images';
import { RenduDeLaPlaine, TRANSITION, xDuDinoAuDebut } from '../src/plaine/rendu';
import { MOMENTS } from '../src/plaine/veilles';
import { LONG, maxCouleursParLigne } from './couleurs';

function lire(nom: string): ImageEnCouleurs {
  const png = PNG.sync.read(readFileSync(`assets/plaine/${nom}.png`));
  return { l: png.width, h: png.height, px: new Uint32Array(png.data.buffer, png.data.byteOffset, png.width * png.height).slice() };
}

describe('le décor et Peter de la plaine en images', () => {
  const decor = () => decorEnImages(Object.fromEntries(NOMS_DU_DECOR.map((n) => [n, lire(n)])));
  const peter = () => peterEnImages(Object.fromEntries(NOMS_DE_PETER.map((n) => [n, lire(`peter-${n}`)])));
  const dino = () => posesEnImages(Object.fromEntries(NOMS_DU_DINO.map((n) => [n, lire(`dinosaure-${n}`)])));

  const ombres = () => ombresEnImages(Object.fromEntries(NOMS_DES_OMBRES.map((n) => [n, lire(`ombre-${n}`)])));

  it('les ombres ont leur corps, leur liseré clair, leurs plis, deux yeux pâles', () => {
    const o = ombres()!;
    for (const t of [...o.marcheur, ...o.grand, ...o.corbeau.vol, o.corbeau.pique, o.corbeau.rase]) {
      const vus = new Set(t.px);
      expect(vus.has(1)).toBe(true);
      expect(vus.has(2)).toBe(true);
      expect(Math.max(...vus)).toBeLessThanOrEqual(4);
    }
    // Les yeux se voient sur le marcheur et sur le grand.
    expect(o.marcheur[0].px.includes(3)).toBe(true);
    expect(o.grand[0].px.includes(3)).toBe(true);
    expect(ombresEnImages({})).toBeNull();
    expect(bonhommeEnImages(lire('bonhomme'))).toBeNull();
  });

  it('toutes les images sont là ; il en manque une, et le jeu garde ses dessins', () => {
    expect(decor()).not.toBeNull();
    expect(peter()).not.toBeNull();
    expect(decorEnImages({})).toBeNull();
    expect(peterEnImages({})).toBeNull();
  });

  it('ce qui brille ne s’éteint pas la nuit : la lanterne du puits garde sa couleur', () => {
    const img = lire('puits');
    const m = milieuDeLaLumiere(img);
    const i = m.y * img.l + m.x;
    const p = imageTeintee(img, true);
    expect(teinter(p, 0)[i]).toBe(teinter(p, DOSE)[i]);
    // Sans les lumières, elle s'assombrit comme le reste.
    const q = imageTeintee(img, false);
    expect(teinter(q, 0)[i]).not.toBe(teinter(q, DOSE)[i]);
  });

  it('les nuages se ramènent à trois teintes, le dessous, le corps, le dessus', () => {
    const n = nuagesEnTeintes(lire('nuages-1'));
    const vus = new Set(n.px);
    expect([...vus].sort()).toEqual([0, 1, 2, 3]);
  });

  it('Peter a ses neuf poses, toutes à sa taille, la lanterne en main', () => {
    const p = peter()!;
    for (const pose of [p.debout, ...p.marche, ...p.lance]) {
      expect(pose.image.h).toBeGreaterThanOrEqual(38);
      expect(pose.image.h).toBeLessThanOrEqual(42);
      expect(pose.x).toBeGreaterThan(0);
      expect(pose.x).toBeLessThan(pose.image.l);
    }
    expect(p.baisse.image.h).toBeLessThan(p.debout.image.h);
  });

  it(
    'l’écran en images tient sous 256 couleurs par ligne, de la nuit à l’aube',
    () => {
      const d = decor();
      const pe = peter();
      const di = dino();
      const om = ombres();
      const bo = bonhommeEnImages(lire('bonhomme'), lire('bonhomme-tas'));
      for (let rang = 0; rang < MOMENTS.length; rang++) {
        for (const dans of [0, TRANSITION / 2, MOMENTS[rang].duree - 1]) {
          const e = etatDeDepart(3);
          e.moment = rang;
          e.dansLeMoment = dans;
          e.pas = dans;
          e.dino.x = xDuDinoAuDebut(rang) + dans * 0.24;
          e.dino.pose = 'marche';
          e.peter.x = e.dino.x + 40;
          e.bonhomme.x = e.dino.x + 90;
          if (rang % 2 === 1) Object.assign(e.bonhomme, { etat: 'defait', ecoule: 10 });
          Object.assign(e.ombres[0], { sorte: 'marcheur', etat: 'vient', x: e.dino.x + 100, z: 0, cote: 1, ecoule: 12 });
          Object.assign(e.ombres[1], { sorte: 'grand', etat: 'defaite', x: e.dino.x - 110, z: 0, cote: -1, ecoule: 12 });
          Object.assign(e.ombres[2], { sorte: 'corbeau', etat: 'pique', x: e.dino.x + 60, z: 80, cote: 1, ecoule: 12 });
          const mots = new Uint32Array(W * H);
          new RenduDeLaPlaine(e, undefined, di, d, pe, om, bo).dessiner(mots, 0.5);
          for (let i = 0; i < W * H; i++) if (mots[i] >>> 24 !== 255) throw new Error(`pixel vide en ${i % W}, ${Math.floor(i / W)} (${MOMENTS[rang].nom})`);
          expect(maxCouleursParLigne(new Uint8Array(mots.buffer), W, H)).toBeLessThanOrEqual(256);
        }
      }
    },
    LONG,
  );
});
