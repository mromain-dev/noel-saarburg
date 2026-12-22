import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { type ImageIndexee, indexer } from '../src/gfx/cycle';
import {
  AU_LOIN,
  COTE_DE_LA_BRUME,
  LUMIERES_DANS_L_AIR,
  NEIGE,
  OMBRES,
  TAILLE_DES_REGLAGES,
  TAILLE_DE_LA_BRUME,
  coinDeLaVue,
  cubeDeBrume,
  ombresDeLaVille,
  profondeurs,
  reglages,
} from '../src/gpu/ville/air';
import { PAS_DU_FONDU, fondu } from '../src/gpu/ville/ouvrir';
import { HAUTEUR, LARGEUR, PLACES_DES_HABITANTS } from '../src/ville/carte';
import { type EtatDeLaVille, etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { VUE } from '../src/ville/interface';
import { BRILLE, FINI, LAMPES_FIXES, SOL, forceDeLaLanterne, lanterneDePeter, vacillement } from '../src/ville/lumiere';
import { NeigeDeLaVille, PLANS, cheminDuVent, forceDuVent } from '../src/ville/neige';
import { DEBUT_DU_LOINTAIN, FIN_DU_LOINTAIN, RenduDeLaVille } from '../src/ville/rendu';
import { FOCALE, HAUTEUR_OEIL, HORIZON, cameraDe } from '../src/ville/vue';

// L'air et la neige de la ville sur la puce graphique (src/gpu/ville/) : ce que le processeur calcule pour elle, et ce qu'il ne
// fait plus quand elle est là. L'image elle-même se juge à l'œil (docs/ville.md).

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
for (const [dossier, noms] of [['marche', IMAGES_DE_LA_MARCHE], ['ville', IMAGES_DE_LA_VILLE]] as const)
  for (const nom of noms) {
    const url = new URL(`../assets/${dossier}/${nom}.png`, import.meta.url);
    if (!existsSync(url)) continue;
    const png = PNG.sync.read(readFileSync(url));
    images[nom] = indexer(png.data, png.width, png.height, palette, false);
  }
const facades = new Facades(images, palette);
const HAUT = 2;

const etatEn = (x: number, y: number, direction: EtatDeLaVille['direction'], pas: number): EtatDeLaVille => ({ ...etatDeDepart(), x, y, direction, pas });
const peindre = (rendu: RenduDeLaVille, etat: EtatDeLaVille): Uint8Array => {
  const image = new Uint8Array(W * H * 4);
  rendu.dessiner(etat, 0, image);
  return image;
};
/** Les nombres envoyés pour cette vue, et leurs lumières une à une. */
function lire(x: number, y: number, direction: EtatDeLaVille['direction'], t: number, part = 1) {
  const r = new Float32Array(TAILLE_DES_REGLAGES);
  const n = reglages(cameraDe(x, y, direction), t, part, HAUT, r);
  return { r, n, lumieres: Array.from({ length: n }, (_, k) => r.slice(16 + 16 * k, 32 + 16 * k)) };
}

describe('la profondeur envoyée à la puce', () => {
  it('dit en un nombre où est le pixel, s’il brille, si c’est le ciel', () => {
    const vus = profondeurs({ sorte: Uint8Array.of(SOL, SOL, FINI), drapeaux: Uint8Array.of(0, BRILLE, BRILLE), z: Float32Array.of(1.5, 2.5, 3) } as never, new Float32Array(3));
    expect([...vus]).toEqual([1.5, -2.5, AU_LOIN]);
  });

  it('ne change de numéro que si la vue est refaite', () => {
    const rendu = new RenduDeLaVille(facades, palette);
    peindre(rendu, etatEn(6, 4, 'nord', 7000));
    const numero = rendu.numeroDeLaVue;
    const avant = profondeurs(rendu.tampon, new Float32Array(VUE.largeur * VUE.hauteur));
    // La vue gardée : la profondeur aussi, ciel et eau compris.
    peindre(rendu, etatEn(6, 4, 'nord', 7001));
    expect(rendu.numeroDeLaVue).toBe(numero);
    expect(profondeurs(rendu.tampon, new Float32Array(VUE.largeur * VUE.hauteur))).toEqual(avant);
    peindre(rendu, etatEn(6, 4, 'est', 7002));
    expect(rendu.numeroDeLaVue).toBeGreaterThan(numero);
  });
});

describe('les ombres envoyées à la puce', () => {
  it('rangent les trois lampes en couleurs, et la lune dans l’opacité', () => {
    const n = OMBRES.largeur * OMBRES.hauteur;
    const sol = new Float32Array(4 * n);
    [1, 0.2, 0.4, 0.6].forEach((v, k) => (sol[k * n + 5] = v));
    const image = ombresDeLaVille({ sol } as never);
    expect(image.length).toBe(4 * n);
    expect([...image.slice(20, 24)]).toEqual([51, 102, 153, 255]);
    expect(OMBRES).toEqual({ largeur: LARGEUR * 16, hauteur: HAUTEUR * 16 });
  });
});

describe('la brume', () => {
  const cube = cubeDeBrume();
  const N = COTE_DE_LA_BRUME;
  it('est toujours la même, et va du plus clair au plus dense', () => {
    expect(cubeDeBrume()).toEqual(cube);
    expect(cubeDeBrume(7)).not.toEqual(cube);
    expect(cube.length).toBe(N ** 3);
    expect(Math.min(...cube)).toBe(0);
    expect(Math.max(...cube)).toBe(255);
  });

  it('boucle sans couture : d’un bord à l’autre, elle ne saute pas plus qu’au milieu', () => {
    const en = (x: number, y: number, z: number) => cube[(z * N + y) * N + x];
    let couture = 0;
    let milieu = 0;
    for (let a = 0; a < N; a++)
      for (let b = 0; b < N; b++) {
        couture = Math.max(couture, Math.abs(en(N - 1, a, b) - en(0, a, b)), Math.abs(en(a, N - 1, b) - en(a, 0, b)), Math.abs(en(a, b, N - 1) - en(a, b, 0)));
        for (let c = 0; c < N - 1; c++) milieu = Math.max(milieu, Math.abs(en(c, a, b) - en(c + 1, a, b)), Math.abs(en(a, b, c) - en(a, b, c + 1)));
      }
    expect(couture).toBeLessThanOrEqual(milieu);
  });
});

describe('les réglages envoyés à chaque image', () => {
  it('l’œil, le temps et le vent sont ceux du jeu', () => {
    const { r } = lire(6, 4, 'nord', 61.5, 0.25);
    const cam = cameraDe(6, 4, 'nord');
    expect([...r.slice(0, 8)]).toEqual([cam.ex, cam.ey, HAUTEUR_OEIL, 61.5, cam.fx, cam.fy, cam.rx, cam.ry].map(Math.fround));
    expect(r[11]).toBe(0.25);
    expect(r[12]).toBeCloseTo(cheminDuVent(61.5) * NEIGE.vent, 4);
    expect(r[13]).toBeCloseTo(forceDuVent(61.5) * NEIGE.vent, 5);
    // Même après une heure, la brume reste dans son cube : la puce garde toute sa précision.
    for (const v of lire(6, 4, 'nord', 3600).r.slice(8, 11)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(TAILLE_DE_LA_BRUME);
    }
  });

  it('la lanterne de Peter est toujours là, à sa place et avec sa palpitation, sans voile sur l’image', () => {
    for (const t of [0, 12.3, 400]) {
      const { lumieres } = lire(9, 8, 'sud', t);
      const l = lanterneDePeter(cameraDe(9, 8, 'sud'), t);
      expect([...lumieres[0].slice(8, 11)]).toEqual([l.x, l.y, l.h].map(Math.fround));
      expect(lumieres[0][4] / lumieres[0][5]).toBeCloseTo(lire(9, 8, 'sud', 0).lumieres[0][4] / lire(9, 8, 'sud', 0).lumieres[0][5], 4);
      expect(lumieres[0][4]).toBeGreaterThan(0.9 * forceDeLaLanterne(t));
      // Dans l'air, elle ne porte qu'à un quart de case.
      expect(lumieres[0][3]).toBeLessThan(0.3);
    }
  });

  it('les lampes fixes suivent les habitants, et leur vacillement, plus calme, celui du jeu', () => {
    const veilleur = PLACES_DES_HABITANTS.veilleur;
    const vues: number[] = [];
    for (let t = 0; t < 8; t += 0.13) {
      const { lumieres } = lire(veilleur.x, veilleur.y + 1, 'nord', t);
      const lampe = lumieres.find((l) => l[12] === 0)!;
      expect(Math.floor(lampe[8])).toBe(veilleur.x);
      expect(Math.floor(lampe[9])).toBe(veilleur.y);
      // À droite de l'image, un peu devant lui, à hauteur de main.
      expect(lampe[0]).toBeGreaterThan(0);
      expect(lampe[4] / LAMPES_FIXES[0].couleur[0] - 1).toBeCloseTo((vacillement(LAMPES_FIXES[0], t) - 1) / 2, 4);
      vues.push(lampe[4]);
    }
    expect(Math.max(...vues)).toBeGreaterThan(Math.min(...vues));
  });

  it('au bout de la vue, une lampe s’éteint avec celui qui la porte', () => {
    const air = (x: number) => lire(x, 4, 'ouest', 5).lumieres.find((l) => l[12] === 0)?.[7] ?? 0;
    expect(air(13)).toBe(0);
    for (let x = 8; x < 13; x++) expect(air(x)).toBeGreaterThan(air(x + 1));
  });

  it('jamais plus de lumières que de places', () => {
    expect(LUMIERES_DANS_L_AIR).toBe(4);
    for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) for (const d of ['nord', 'est', 'sud', 'ouest'] as const) expect(lire(x, y, d, 1).n).toBeLessThanOrEqual(LUMIERES_DANS_L_AIR);
  });
});

describe('l’arrivée de l’effet', () => {
  it('vient en fondu, puis reste', () => {
    expect(fondu(0)).toBe(0);
    expect(fondu(PAS_DU_FONDU / 2)).toBe(0.5);
    expect(fondu(PAS_DU_FONDU)).toBe(1);
    expect(fondu(100000)).toBe(1);
  });

  it('la neige du processeur laisse la place flocon par flocon, toujours dans le même ordre', () => {
    const neige = new NeigeDeLaVille();
    const cam = cameraDe(6, 4, 'nord');
    for (const plan of [0, 1, 2] as const) {
      expect(neige.placer(cam, 9, plan, 0)).toBe(0);
      const tous = neige.placer(cam, 9, plan);
      const entiers = [...neige.x.slice(0, tous)];
      let avant = tous;
      for (const part of [0.75, 0.5, 0.2]) {
        const n = neige.placer(cam, 9, plan, part);
        expect(n).toBeLessThanOrEqual(avant);
        expect(n).toBeLessThanOrEqual(Math.ceil(PLANS[plan].nombre * part));
        expect([...neige.x.slice(0, n)]).toEqual(entiers.slice(0, n));
        avant = n;
      }
    }
  });
});

describe('le partage avec le processeur', () => {
  for (const noyau of [true, false])
    it(`${noyau ? 'avec' : 'sans'} le noyau : la puce éteinte, l’image d’avant revient, au pixel près, même sur une vue gardée`, () => {
      const temoin = new RenduDeLaVille(facades, palette, {}, { noyau });
      const rendu = new RenduDeLaVille(facades, palette, {}, { noyau });
      for (const [x, y, d] of [[6, 4, 'nord'], [5, 2, 'nord'], [1, 3, 'sud']] as const) {
        const parts = [0, 0.4, 1, 1, 0, 0];
        parts.forEach((part, k) => {
          const etat = etatEn(x, y, d, 7000 + 3 * k);
          rendu.partDeLaPuce = part;
          const image = peindre(rendu, etat);
          const avant = peindre(temoin, etat);
          expect(Buffer.compare(image, avant) === 0).toBe(part === 0);
        });
      }
    });

  it('quand la puce fait la neige, le processeur n’en pose plus un flocon', () => {
    const rendu = new RenduDeLaVille(facades, palette);
    rendu.partDeLaPuce = 1;
    // Le même instant, mais les flocons soixante-dix-sept secondes plus loin : s'il en restait un, l'image changerait.
    const a = peindre(rendu, etatEn(6, 4, 'nord', 7000));
    const neige = (rendu as unknown as { neige: NeigeDeLaVille }).neige;
    const vrai = neige.placer.bind(neige);
    neige.placer = (cam, t, plan, part) => vrai(cam, t + 77, plan, part);
    expect(Buffer.compare(peindre(rendu, etatEn(6, 4, 'nord', 7000)), a)).toBe(0);
  });

  it('la peinture part du premier pixel de la vue, l’habillage reste dehors', () => {
    expect(coinDeLaVue(W, 68)).toBe((VUE.y * W + VUE.x + 68) * 4);
  });
});

describe('le shader', () => {
  const code = readFileSync(new URL('../src/gpu/ville/air.wgsl', import.meta.url), 'utf8');
  it('regarde la ville comme le jeu : la même vue, la même focale, le même brouillard, le même cube', () => {
    expect(code).toContain(`TAILLE = vec2f(${VUE.largeur}., ${VUE.hauteur}.)`);
    expect(code).toContain(`CENTRE = vec2f(${VUE.largeur / 2}., ${HORIZON}.)`);
    expect(code).toContain(`FOCALE = ${FOCALE}.`);
    expect(code).toContain(`TAILLE_DE_LA_CARTE = vec2f(${LARGEUR}., ${HAUTEUR}.)`);
    expect(code).toContain(`TAILLE_DE_LA_BRUME = ${TAILLE_DE_LA_BRUME}.`);
    expect(code).toContain(`(z - ${DEBUT_DU_LOINTAIN}) / ${FIN_DU_LOINTAIN - DEBUT_DU_LOINTAIN}.`);
    expect(code).toContain(`array<Lumiere, ${LUMIERES_DANS_L_AIR}>`);
  });
});
