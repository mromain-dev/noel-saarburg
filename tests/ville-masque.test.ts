/**
 * Les raccourcis du rendu de la ville (src/ville/rendu.ts) : le masque des façades, l'interface gardée, le ciel dont on n'efface
 * que les points. Chacun saute un travail : ces essais vérifient qu'il ne manque rien à l'image.
 */
import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { type ImageIndexee, indexer } from '../src/gfx/cycle';
import { type CarteDeRelief, carteDeRelief } from '../src/gfx/lumiere';
import { DIRECTIONS, HAUTEUR, LARGEUR, franchissable } from '../src/ville/carte';
import { type EtatDeLaVille, etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { FINI, type TamponDeLumiere } from '../src/ville/lumiere';
import { RenduDeLaVille } from '../src/ville/rendu';
import { LONG } from './couleurs';

const racine = new URL('../', import.meta.url);
const palette = (JSON.parse(readFileSync(new URL('assets/marche/marche.palette.json', racine), 'utf8')) as { palette: string[] }).palette;
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
const reliefs: Partial<Record<NomDImage, CarteDeRelief>> = {};
for (const [dossier, noms] of [['marche', IMAGES_DE_LA_MARCHE], ['ville', IMAGES_DE_LA_VILLE]] as const)
  for (const nom of noms) {
    const image = new URL(`assets/${dossier}/${nom}.png`, racine);
    if (existsSync(image)) {
      const p = PNG.sync.read(readFileSync(image));
      images[nom] = indexer(p.data, p.width, p.height, palette, false);
    }
    const relief = new URL(`assets/${dossier}/relief/${nom}.png`, racine);
    if (existsSync(relief)) {
      const p = PNG.sync.read(readFileSync(relief));
      reliefs[nom] = carteDeRelief(p.data, p.width, p.height);
    }
  }
const facades = new Facades(images, palette, reliefs);

/** Un état par case où l'on marche et par direction ; un sur deux en plein pas. */
function* partout(): Generator<EtatDeLaVille> {
  let k = 0;
  for (let y = 0; y < HAUTEUR; y++)
    for (let x = 0; x < LARGEUR; x++)
      for (const direction of DIRECTIONS) {
        const etat = { ...etatDeDepart(), x, y, direction, pas: 91 * k };
        if (!franchissable(etat, x, y)) continue;
        if (k++ % 2) etat.mouvement = { dx: 0, dy: -1, ecoule: k % 12 };
        yield etat;
      }
}

describe('les raccourcis du rendu de la ville', () => {
  it('repeint chaque pixel à chaque vue nouvelle : ce que le masque saute, une façade le couvre', () => {
    const rendu = new RenduDeLaVille(facades, palette);
    const { tampon } = rendu as unknown as { tampon: TamponDeLumiere };
    const sortie = new Uint8Array(W * H * 4);
    let vues = 0;
    for (const etat of partout()) {
      rendu.oublierLaVue();
      // Des valeurs qu'aucun pixel peint ne garde.
      tampon.nx.fill(Number.NaN);
      tampon.drapeaux.fill(255);
      rendu.dessiner(etat, 0.4, sortie);
      let oublies = 0;
      for (let i = 0; i < tampon.sorte.length; i++) if (tampon.sorte[i] !== FINI && (Number.isNaN(tampon.nx[i]) || tampon.drapeaux[i] === 255)) oublies++;
      expect(oublies, `${etat.x},${etat.y} ${etat.direction}`).toBe(0);
      vues++;
    }
    expect(vues).toBeGreaterThan(50);
  }, LONG);

  it('garde l’interface et le ciel sans rien laisser traîner : un rendu qui dure montre la même image qu’un rendu tout neuf', () => {
    const quiDure = new RenduDeLaVille(facades, palette);
    const a = new Uint8Array(W * H * 4);
    const b = new Uint8Array(W * H * 4);
    const etat = etatDeDepart();
    const gestes: (() => void)[] = [
      () => {},
      () => (etat.vie = 7),
      () => etat.journal.push('Une ligne de plus.'),
      () => (etat.curseur = 3),
      () => (etat.pas += 13),
      () => (etat.curseur = null),
      () => (etat.eclair = 5),
      () => (etat.eclair = 0),
      () => (etat.mode = 'lettre'),
      () => (etat.mode = 'marche'),
      () => (etat.direction = 'est'),
      () => (etat.inventaire.enMain = null),
      () => (quiDure.flecheTenue = 'avancer'),
      () => (quiDure.flecheTenue = null),
    ];
    for (const geste of gestes) {
      geste();
      // Deux images de suite : la seconde garde la vue de la première.
      for (let k = 0; k < 2; k++) {
        etat.pas++;
        quiDure.dessiner(etat, 0, a);
        const neuf = new RenduDeLaVille(facades, palette);
        neuf.flecheTenue = quiDure.flecheTenue;
        neuf.dessiner(etat, 0, b);
        expect(Buffer.compare(a, b), String(geste)).toBe(0);
      }
    }
    expect(quiDure.vuesGardees).toBeGreaterThan(5);
  }, LONG);
});
