import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { type EtatDuVol, volNeuf } from '../src/evasion/vol/etat';
import { type ImageEnCouleurs, type ImagesDuVol, NOMS_DE_LA_NAVETTE, NOMS_DU_DECOR, NOMS_ETRANGES, navetteEnImages } from '../src/evasion/vol/images';
import { RenduDuVol, SOLEIL, SORTES, hauteurDuSoleil } from '../src/evasion/vol/rendu';
import { DUREE } from '../src/evasion/vol/vagues';
import { DUREE_DU_LOOPING, FIN_EN_BLANC, LACHE, avancer, envolee } from '../src/evasion/vol/vol';
import {
  ENTREE,
  ENTREE_EN_ROUTE,
  FilDeLumiere,
  type NavetteVue,
  POINTS_DU_FIL,
  SceneDuSoleil,
  TAILLE_DU_CADRE,
  blancDeLaFin,
  capturePourLaSuite,
  elanDeLaFin,
  lumiereDuMatin,
  navetteVue,
  partDeBlanc,
  soleilVisible,
} from '../src/gpu/vol/cadre';
import { imageDepuisCapture } from '../src/sequence/remplacement';

const FIN = DUREE.ciel;
const vue = (): NavetteVue => ({ x: 0, y: 0, echelle: 1, largeur: 1, angle: 0, eclat: 0 });
const POSE = { l: 48, h: 24 };

/** Le vol au pas `p` du ciel, la navette en (x, y). */
function cielAu(p: number, x = 100, y = 128): EtatDuVol {
  const e = volNeuf(3, 'ciel');
  e.pasDuTemps = p;
  e.distance = p;
  e.navette.x = e.navette.avantX = x;
  e.navette.y = e.navette.avantY = y;
  return e;
}

/** Un pas du vol, comme l'écran le joue : piloté, puis l'envolée. */
const pas = (e: EtatDuVol) => (e.mode === 'fini' ? envolee(e) : avancer(e, LACHE));

describe('le soleil du vol : quand il se montre', () => {
  it('n’existe que dans le ciel, une fois le voile de nuages levé, jusqu’au blanc', () => {
    expect(soleilVisible('sapins', 3000, 'vol')).toBe(false);
    expect(soleilVisible('sarre', 3000, 'vol')).toBe(false);
    expect(soleilVisible('ciel', ENTREE - 1, 'vol')).toBe(false);
    expect(soleilVisible('ciel', ENTREE, 'vol')).toBe(true);
    expect(soleilVisible('ciel', 1500, 'defaite')).toBe(false);
    expect(soleilVisible('ciel', FIN + FIN_EN_BLANC - 1, 'fini')).toBe(true);
    // Toute blanche, l'image peinte suffit : c'est le même blanc.
    expect(soleilVisible('ciel', FIN + FIN_EN_BLANC, 'fini')).toBe(false);
  });

  it('sa lumière part de rien et monte avec le soleil, sans jamais sauter', () => {
    expect(lumiereDuMatin(ENTREE)).toBe(0);
    expect(lumiereDuMatin(FIN)).toBe(1);
    for (let p = ENTREE; p < FIN; p++) {
      const saut = lumiereDuMatin(p + 1) - lumiereDuMatin(p);
      expect(saut).toBeGreaterThanOrEqual(0);
      expect(saut).toBeLessThan(0.002);
    }
  });

  it('prêt seulement en route, il entre en fondu', () => {
    const scene = new SceneDuSoleil();
    const e = cielAu(1500);
    scene.suivre(e, 0, POSE, false);
    expect(scene.cadre[2]).toBe(0);
    let avant = 0;
    for (let i = 0; i < ENTREE_EN_ROUTE; i++) {
      pas(e);
      scene.suivre(e, 0, POSE, false);
      expect(scene.cadre[2]).toBeGreaterThanOrEqual(avant);
      expect(scene.cadre[2] - avant).toBeLessThan(0.02);
      avant = scene.cadre[2];
    }
    expect(scene.cadre[2]).toBeCloseTo(lumiereDuMatin(1500 + ENTREE_EN_ROUTE), 5);
  });
});

describe('le soleil du vol : le blanc de la fin', () => {
  it('ne fait que monter, sans éclair, et finit partout au dernier pas', () => {
    const b = { partout: 0, rayon: 0 };
    for (const d of [0, 30, 120, 250, 400]) {
      let avant = 0;
      for (let t = 0; t <= FIN_EN_BLANC; t++) {
        blancDeLaFin(elanDeLaFin(FIN + t), b);
        const k = partDeBlanc(d, b);
        expect(k).toBeGreaterThanOrEqual(avant - 1e-9);
        // Du premier au dernier pas, rien ne saute aux yeux.
        expect(k - avant).toBeLessThan(0.05);
        avant = k;
      }
      expect(avant).toBe(1);
    }
  });

  it('ne commence pas avant que la navette s’en aille', () => {
    const b = { partout: 1, rayon: 1 };
    blancDeLaFin(elanDeLaFin(FIN), b);
    expect(partDeBlanc(0, b)).toBe(0);
  });
});

describe('le soleil du vol : la navette qui s’en va', () => {
  it('part de sa place exacte, à sa taille', () => {
    const v = vue();
    navetteVue(123, 77, 0, v);
    expect(v).toEqual({ x: 123, y: 77, echelle: 1, largeur: 1, angle: 0, eclat: 0 });
  });

  it('va au soleil, de plus en plus petite et de plus en plus claire, d’où qu’elle parte', () => {
    for (const [x0, y0] of [[64, 128], [20, 20], [432, 30], [340, 230], [430, 230]]) {
      const v = vue();
      let taille = 1.01;
      let eclat = -1;
      let avant = { x: x0, y: y0 };
      for (let t = 0; t <= FIN_EN_BLANC; t++) {
        // Dans la logique, elle file vers la droite, à la hauteur du soleil.
        navetteVue(x0 + t * 3, y0 + (SOLEIL.arrivee - y0) * Math.min(1, t / 60), t, v);
        expect(v.echelle).toBeLessThan(taille);
        expect(v.eclat).toBeGreaterThanOrEqual(eclat);
        // Elle ne saute pas, et reste à l'image.
        expect(Math.hypot(v.x - avant.x, v.y - avant.y)).toBeLessThan(6);
        expect(v.x).toBeGreaterThan(0);
        expect(v.x).toBeLessThan(W);
        taille = v.echelle;
        eclat = v.eclat;
        avant = { x: v.x, y: v.y };
      }
      expect(Math.hypot(v.x - SOLEIL.x, v.y - SOLEIL.arrivee)).toBeLessThan(16);
      expect(v.echelle).toBeLessThan(0.25);
    }
  });
});

describe('le soleil du vol : le fil de lumière', () => {
  it('garde un point par pas, même si une image en saute, et finit à la navette', () => {
    const f = new FilDeLumiere();
    for (const t of [0.5, 1.2, 4.6, 5.1]) f.suivre(t, t * 10, 50, 1);
    expect([f.premier, f.dernier]).toEqual([0, 5]);
    for (let k = 1; k <= 5; k++) {
      expect(f.points[k * 4]).toBeCloseTo(k * 10, 3);
      expect(f.points[k * 4 + 3]).toBeCloseTo(k, 5);
    }
    expect(f.points[6 * 4]).toBeCloseTo(51, 4);
  });

  it('commence où est la navette si l’effet arrive en route, et ne déborde jamais', () => {
    const f = new FilDeLumiere();
    f.suivre(40.3, 200, 60, 0.6);
    expect(f.premier).toBe(40);
    f.suivre(5000, 340, 124, 0.1);
    expect(f.dernier).toBe(POINTS_DU_FIL - 2);
    f.oublier();
    f.suivre(2, 10, 10, 1);
    expect([f.premier, f.dernier]).toEqual([2, 2]);
  });
});

describe('le soleil du vol : la scène', () => {
  it('suit le vol jusqu’au blanc, le looping en cours compris', () => {
    const scene = new SceneDuSoleil();
    const e = cielAu(FIN - 60);
    e.navette.immobile = 99;
    let looping = false;
    for (let i = 0; i < 60 + FIN_EN_BLANC; i++) {
      pas(e);
      looping ||= e.mode === 'fini' && e.navette.looping > 0 && e.navette.looping < DUREE_DU_LOOPING;
      scene.suivre(e, 0.5, POSE, false);
      expect([...scene.cadre].every(Number.isFinite)).toBe(true);
      expect(scene.cadre[15]).toBe(e.mode === 'fini' ? 1 : 0);
    }
    expect(looping).toBe(true);
    expect(scene.cadre).toHaveLength(TAILLE_DU_CADRE);
    expect(scene.cadre[6]).toBe(1);
    expect(scene.cadre[1]).toBeCloseTo(hauteurDuSoleil(1) + 0.5, 5);
  });

  it('repart de zéro pour un autre vol', () => {
    const scene = new SceneDuSoleil();
    const e = cielAu(FIN - 1);
    for (let i = 0; i < 30; i++) {
      pas(e);
      scene.suivre(e, 0, POSE, false);
    }
    expect(scene.fil.dernier).toBeGreaterThan(10);
    scene.suivre(cielAu(ENTREE), 0, POSE, true);
    expect(scene.fil.dernier).toBe(-1);
    expect(scene.cadre[2]).toBe(0);
    expect(scene.cadre[16]).toBe(1);
  });
});

/** Une image convertie du dépôt, en mots de couleur, comme l'écran la lirait. */
function lire(nom: string): ImageEnCouleurs {
  const p = PNG.sync.read(readFileSync(`assets/evasion/${nom}.png`));
  return { l: p.width, h: p.height, px: new Uint32Array(p.data.buffer, p.data.byteOffset, p.width * p.height) };
}
const toutes = (noms: readonly string[], prefixe: string) => Object.fromEntries(noms.map((n) => [n, lire(`${prefixe}${n}`)]));

describe('le soleil du vol : l’image peinte pour la puce', () => {
  const autres = { decor: toutes(NOMS_DU_DECOR, 'decor-'), etranges: toutes(NOMS_ETRANGES, 'etrange-') } as ImagesDuVol;
  const rendu = (e: EtatDuVol) => new RenduDuVol(e, navetteEnImages(toutes(NOMS_DE_LA_NAVETTE, 'navette-')), autres);
  const image = () => new Uint32Array(W * H);
  const sorte = (mot: number) => mot >>> 24;

  it('est la même, avec la sorte de chaque pixel dans son opacité ; et redevient opaque ensuite', () => {
    for (const p of [ENTREE, 1200, 1700, FIN - 1]) {
      const e = cielAu(p);
      const r = rendu(e);
      const [peinte, puce, apres] = [image(), image(), image()];
      r.dessiner(peinte, 0.25);
      r.dessiner(puce, 0.25, true);
      r.dessiner(apres, 0.25);
      expect(apres).toEqual(peinte);
      expect(peinte.every((m) => sorte(m) === 255)).toBe(true);
      let differents = 0;
      const vues = new Set<number>();
      for (let i = 0; i < puce.length; i++) {
        if ((puce[i] ^ peinte[i]) & 0xffffff) differents++;
        vues.add(sorte(puce[i]));
      }
      expect(differents).toBe(0);
      for (const s of [SORTES.ciel, SORTES.nuees, SORTES.merLoin, SORTES.merMilieu, SORTES.merPres, SORTES.navette, SORTES.devant]) expect(vues).toContain(s);
      const connues: number[] = Object.values(SORTES);
      expect([...vues].every((s) => connues.includes(s))).toBe(true);
    }
  });

  it('à l’envolée, laisse à l’effet la navette et le blanc', () => {
    const e = cielAu(FIN - 1);
    for (let i = 0; i < 60; i++) pas(e);
    expect(e.mode).toBe('fini');
    const puce = image();
    rendu(e).dessiner(puce, 0, true);
    expect(puce.some((m) => sorte(m) === SORTES.navette)).toBe(false);
    // Le haut du ciel n'a pas blanchi.
    expect(puce[W * 40 + 10] & 255).toBeLessThan(120);
  });
});

describe('le soleil du vol : l’image gardée pour la suite', () => {
  it('garde ses dégradés malgré les 192 teintes du plan suivant', () => {
    const rgba = new Uint8ClampedArray(W * H * 4).fill(255);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        rgba[o] = 100 + x / 4;
        rgba[o + 1] = 150;
        rgba[o + 2] = 235;
      }
    const capture = capturePourLaSuite(rgba, W);
    const { registres, palette } = imageDepuisCapture(capture, W, H);
    // En moyenne, sur chaque carré de huit pixels, on retrouve la couleur de départ.
    for (let x0 = 0; x0 < W; x0 += 8) {
      let rouge = 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) rouge += Number.parseInt(palette[registres[y * W + x0 + x]].slice(1, 3), 16) / 64;
      expect(Math.abs(rouge - (100 + (x0 + 4) / 4))).toBeLessThan(6);
    }
    expect(capture[3]).toBe(255);
  });
});
