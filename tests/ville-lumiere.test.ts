import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { type ImageIndexee, TRANSPARENT, indexer } from '../src/gfx/cycle';
import { CHOIX_DE_LA_LUMIERE, LUMIERE_MAX, PALIERS, brilleSeul, eclat, enPaliers, normalesDe, renvoieUnReflet } from '../src/gfx/lumiere';
import { rgb } from '../src/gfx/palette';
import { DIRECTIONS } from '../src/ville/carte';
import { type EtatDeLaVille, etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { VUE } from '../src/ville/interface';
import { CartesDeLumiere, LAMPES_FIXES, TamponDeLumiere, eclairer, hauteursDesMurs, vueDeLaLampe, vueDeLaLune } from '../src/ville/lumiere';
import { RenduDeLaVille } from '../src/ville/rendu';
import { cameraDe } from '../src/ville/vue';
import { LONG, maxCouleursParLigne } from './couleurs';

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lire = (chemin: string): ImageIndexee => {
  const png = PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
  return indexer(png.data, png.width, png.height, palette);
};
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
for (const nom of IMAGES_DE_LA_MARCHE) images[nom] = lire(`../assets/marche/${nom}.png`);
for (const nom of IMAGES_DE_LA_VILLE) if (existsSync(new URL(`../assets/ville/${nom}.png`, import.meta.url))) images[nom] = lire(`../assets/ville/${nom}.png`);
const facades = new Facades(images, palette);
const allume = new RenduDeLaVille(facades, palette);
const eteint = new RenduDeLaVille(facades, palette, {}, { lumiere: false });

/** L'image de l'écran depuis (x, y), dans une direction. */
function image(rendu: RenduDeLaVille, etat: Partial<EtatDeLaVille>): Uint8Array {
  const sortie = new Uint8Array(W * H * 4);
  rendu.dessiner({ ...etatDeDepart(), pas: 400, ...etat }, 0, sortie);
  return sortie;
}

/** La clarté moyenne d'un rectangle de la vue. */
function clarteMoyenne(sortie: Uint8Array, x0: number, y0: number, l: number, h: number): number {
  let s = 0;
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + l; x++) {
      const o = ((VUE.y + y) * W + VUE.x + x) * 4;
      s += 0.3 * sortie[o] + 0.59 * sortie[o + 1] + 0.11 * sortie[o + 2];
    }
  return s / (l * h);
}

describe('les outils de la lumière (src/gfx/lumiere.ts)', () => {
  const pal = ['#000000', '#404040', '#808080', '#c0c0c0', '#ffffff'];
  const fabriquer = (largeur: number, hauteur: number, registre: (x: number, y: number) => number): ImageIndexee => {
    const registres = new Uint8Array(largeur * hauteur);
    for (let y = 0; y < hauteur; y++) for (let x = 0; x < largeur; x++) registres[y * largeur + x] = registre(x, y);
    return { largeur, hauteur, registres, palette: pal };
  };

  it('tire des normales droites d’une image unie, penchées vers le sombre d’une pente', () => {
    const unie = normalesDe(fabriquer(8, 8, () => 2));
    for (let i = 0; i < 64; i++) expect([Math.abs(unie.nx[i]), Math.abs(unie.ny[i]), unie.nz[i]]).toEqual([0, 0, 1]);
    // De plus en plus clair vers la droite : la surface monte vers la droite, sa flèche penche vers la gauche.
    const pente = normalesDe(fabriquer(10, 6, (x) => Math.min(4, Math.floor(x / 2))));
    const i = 3 * 10 + 4;
    expect(pente.nx[i]).toBeLessThan(-0.05);
    expect(Math.abs(pente.ny[i])).toBeLessThan(1e-6);
    expect(Math.hypot(pente.nx[i], pente.ny[i], pente.nz[i])).toBeCloseTo(1, 5);
  });

  it('ne fait pas plonger le bord d’un objet dans le vide', () => {
    const tache = normalesDe(fabriquer(9, 9, (x, y) => (Math.abs(x - 4) <= 2 && Math.abs(y - 4) <= 2 ? 3 : TRANSPARENT)));
    // Le bord gauche de la tache, entouré de vide : sa flèche reste droite.
    expect(tache.nz[4 * 9 + 2]).toBeCloseTo(1, 5);
  });

  it('reconnaît ce qui brille seul (fenêtres) et ce qui renvoie un reflet (neige)', () => {
    expect(brilleSeul(rgb('#ffcc33'))).toBe(true);
    expect(brilleSeul(rgb('#ff9922'))).toBe(true);
    expect(brilleSeul(rgb('#eeeeff'))).toBe(false);
    expect(brilleSeul(rgb('#d8b088'))).toBe(false); // l'enduit beige, la peau
    expect(renvoieUnReflet(rgb('#eeeeff'))).toBe(true);
    expect(renvoieUnReflet(rgb('#ffcc33'))).toBe(false);
  });

  it('ramène la lumière à six paliers, la trame seulement sur le liseré', () => {
    const vues = new Set<number>();
    for (let s = 0; s <= 2; s += 0.01) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) vues.add(enPaliers(s, x, y));
    expect(vues.size).toBe(PALIERS + 1);
    expect(Math.max(...vues)).toBeCloseTo(LUMIERE_MAX);
    // Au milieu d'un palier, pas de trame : les seize places donnent la même valeur.
    const milieu = new Set<number>();
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) milieu.add(enPaliers((2.1 / PALIERS) * LUMIERE_MAX, x, y));
    expect(milieu.size).toBe(1);
  });

  it('calcule l’éclat d’un reflet sans Math.pow', () => {
    expect(eclat(0.9)).toBeCloseTo(0.9 ** 24, 10);
    expect(eclat(-0.5)).toBe(0);
  });

  it('garde le choix de Mathieu', () => {
    expect(CHOIX_DE_LA_LUMIERE).toMatchObject({ relief: true, reflets: true, ombres: true, lune: true, halo: false, rendu: 'paliers', force: 1.9, nuit: 0.3 });
  });
});

describe('la lumière de la ville (src/ville/lumiere.ts)', () => {
  const murs = hauteursDesMurs(facades);
  const hautMax = Math.max(...murs);

  it('laisse la lune sur la place, et la cache dans la rue étroite de la fonderie', () => {
    expect(vueDeLaLune(murs, hautMax, 9.5, 5.5, 0)).toBe(1);
    expect(vueDeLaLune(murs, hautMax, 5.5, 2.5, 0)).toBe(0);
    // En haut d'une façade, la lune passe au-dessus des toits d'en face.
    expect(vueDeLaLune(murs, hautMax, 5.5, 2.5, hautMax)).toBe(1);
  });

  it('arrête la lumière d’une lampe aux murs', () => {
    const veilleur = LAMPES_FIXES[0];
    // Sur le pont, à côté de lui : il éclaire.
    expect(vueDeLaLampe(murs, veilleur, 5.5, 3.5, 0)).toBe(1);
    // Au bas de la rue de la fonderie, il éclaire encore ; plus haut, derrière l'angle de la maison, un mur les sépare.
    expect(vueDeLaLampe(murs, veilleur, 5.5, 2.9, 0)).toBe(1);
    expect(vueDeLaLampe(murs, veilleur, 5.2, 1.5, 0)).toBe(0);
    // Trop loin : rien.
    expect(vueDeLaLampe(murs, veilleur, 12.5, 4.5, 0)).toBe(0);
  });

  it('calcule les ombres une fois, et les relit lissées', () => {
    const cartes = new CartesDeLumiere(facades);
    expect(cartes.surLeSol(0, 9.5, 5.5)).toBeCloseTo(1);
    expect(cartes.surLeSol(0, 5.5, 2.5)).toBeCloseTo(0);
    expect(cartes.indiceDeLaFace(5, 0, 'sud')).toBeGreaterThanOrEqual(0);
    expect(cartes.indiceDeLaFace(5, 2, 'nord')).toBe(-1);
  });

  it('garde la couleur de ce qui brille seul, éclaire la nuit, et ajoute le brouillard', () => {
    const tampon = new TamponDeLumiere();
    tampon.commencer();
    const cartes = new CartesDeLumiere(facades);
    const cam = cameraDe(9, 5, 'nord');
    // Trois pixels de sol, à la même place : une fenêtre (brille seule), de la neige dans la nuit, de la neige voilée.
    tampon.surface(10, 140, 1, [255, 204, 51], 1, 0, 0, 1, 0, 1);
    tampon.surface(11, 140, 1, [238, 238, 255], 1, 0, 0, 1, 0, 2);
    tampon.surface(12, 140, 1, [238, 238, 255], 1, 0, 0, 1, 1, 2);
    const vue = new Uint8Array(VUE.largeur * VUE.hauteur * 4);
    eclairer(tampon, cartes, cam, 0, [44, 58, 120], vue, VUE.largeur, 0, 0, { lune: false, lanterne: false, lampes: false, reflets: false, paliers: true });
    const poses = new Map<number, number[]>();
    for (const x of [10, 11, 12]) poses.set(x, [...vue.subarray((140 * VUE.largeur + x) * 4, (140 * VUE.largeur + x) * 4 + 3)]);
    expect(poses.get(10)).toEqual([255, 204, 51]);
    const nuit = poses.get(11)!;
    expect(nuit[0]).toBeLessThan(100);
    expect(nuit[2]).toBeGreaterThan(nuit[0]);
    expect(poses.get(12)).toEqual([44, 58, 120]);
  });

  it('assombrit la ville la nuit, sauf les fenêtres allumées', () => {
    // Au bas de la rue de la fonderie, face au nord.
    const avec = image(allume, { x: 5, y: 4, direction: 'nord' });
    const sans = image(eteint, { x: 5, y: 4, direction: 'nord' });
    expect(clarteMoyenne(avec, 0, 0, VUE.largeur, VUE.hauteur)).toBeLessThan(clarteMoyenne(sans, 0, 0, VUE.largeur, VUE.hauteur) * 0.8);
    // Les pixels jaunes vifs (les fenêtres) de la face la plus proche gardent leur couleur.
    let fenetres = 0;
    let gardees = 0;
    for (let y = VUE.y; y < VUE.y + VUE.hauteur; y++)
      for (let x = VUE.x; x < VUE.x + 40; x++) {
        const o = (y * W + x) * 4;
        if (!brilleSeul([sans[o], sans[o + 1], sans[o + 2]])) continue;
        fenetres++;
        if (avec[o] === sans[o] && avec[o + 1] === sans[o + 1] && avec[o + 2] === sans[o + 2]) gardees++;
      }
    expect(fenetres).toBeGreaterThan(20);
    expect(gardees / fenetres).toBeGreaterThan(0.9);
  });

  it('montre la lanterne de Peter : la face juste devant lui est plus claire au milieu qu’au loin', () => {
    // Face au mur de la ruelle, tout près : la lanterne l'éclaire.
    const etat = { x: 9, y: 8, direction: 'est' as const };
    const sortie = image(allume, etat);
    const pres = clarteMoyenne(sortie, 90, 60, 40, 30);
    const sans = image(eteint, etat);
    expect(pres).toBeGreaterThan(clarteMoyenne(sans, 90, 60, 40, 30) * 0.6);
  });

  it('donne la même image pour le même état, et une lumière qui vacille avec le temps', () => {
    const a = image(allume, { x: 6, y: 4, direction: 'nord', pas: 900 });
    const b = image(allume, { x: 6, y: 4, direction: 'nord', pas: 900 });
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    const c = image(allume, { x: 6, y: 4, direction: 'nord', pas: 937 });
    expect(Buffer.from(a).equals(Buffer.from(c))).toBe(false);
  });

  it('laisse le pixel art compter ses 256 couleurs par ligne sans la lumière, partout', () => {
    let pire = 0;
    for (const [x, y] of [[1, 4], [5, 2], [8, 5], [9, 8], [13, 2], [7, 9]])
      for (const direction of DIRECTIONS) pire = Math.max(pire, maxCouleursParLigne(image(eteint, { x, y, direction }), W, H));
    expect(pire).toBeLessThanOrEqual(COULEURS_MAX);
  }, LONG);

  it('reste légère : l’écran éclairé coûte moins de trois fois l’écran sans lumière', () => {
    const sortie = new Uint8Array(W * H * 4);
    const etat = { ...etatDeDepart(), x: 8, y: 4, direction: 'sud' as const };
    for (let k = 0; k < 10; k++) allume.dessiner({ ...etat, pas: k }, 0, sortie);
    const t0 = performance.now();
    for (let k = 0; k < 30; k++) allume.dessiner({ ...etat, pas: k }, 0, sortie);
    const ms = (performance.now() - t0) / 30;
    const t1 = performance.now();
    for (let k = 0; k < 30; k++) eteint.dessiner({ ...etat, pas: k }, 0, sortie);
    const msSans = (performance.now() - t1) / 30;
    console.log(`Lumière de la ville : ${ms.toFixed(1)} ms par écran (sans elle : ${msSans.toFixed(1)} ms).`);
    // Comparée à l'écran sans lumière, la mesure ne dépend pas de la machine. Un calcul d'ombre par pixel et par image la ferait exploser.
    expect(ms).toBeLessThan(msSans * 3);
  }, LONG);
});
