import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { type ImageIndexee, TRANSPARENT, indexer } from '../src/gfx/cycle';
import { estCouleurAmiga } from '../src/gfx/palette';
import { DIRECTIONS, type Direction, HAUTEUR, LARGEUR, PAS_DE, caseEn, franchissable, lieuEn } from '../src/ville/carte';
import { DUREE_DU_PAS, avancer } from '../src/ville/deplacement';
import { type EtatDeLaVille, etatDeDepart } from '../src/ville/etat';
import { CASES_DE_LA_GRANDE_MAISON, DESSINS, Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, LOINTAINS, type NomDImage, SAPIN_DE_LA_PLACE, boucher, hautDuMur, imageDeLaFace, remplacement } from '../src/ville/facades';
import { RenduDeLaVille } from '../src/ville/rendu';
import { VUE } from '../src/ville/interface';
import { type Camera, Z_LOIN, cameraDe, casesVues, faceEntre, lancerUnRayon, opaque, penteDeColonne } from '../src/ville/vue';
import { LONG, maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
const lire = (chemin: string): ImageIndexee => {
  const png = PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
  return indexer(png.data, png.width, png.height, palette);
};
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
for (const nom of IMAGES_DE_LA_MARCHE) images[nom] = lire(`../assets/marche/${nom}.png`);
/** Les images de la ville gardées par Mathieu ; les autres sont dessinées par code en attendant d'être refaites. */
const GARDEES = IMAGES_DE_LA_VILLE.filter((nom) => existsSync(new URL(`../assets/ville/${nom}.png`, import.meta.url)));
for (const nom of GARDEES) images[nom] = lire(`../assets/ville/${nom}.png`);
const facades = new Facades(images, palette);
// La lumière de la nuit est un effet : le pixel art se vérifie sans elle (tests/ville-lumiere.test.ts vérifie la lumière).
const rendu = new RenduDeLaVille(facades, palette, {}, { lumiere: false });

/** Toutes les cases où Peter peut se tenir. */
const OU_MARCHER: { x: number; y: number }[] = [];
for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) if (franchissable({ drapeaux: {} }, x, y)) OU_MARCHER.push({ x, y });
/** Vingt places de la carte, prises à intervalles réguliers. */
const VINGT_PLACES = Array.from({ length: 20 }, (_, i) => OU_MARCHER[Math.floor((i * OU_MARCHER.length) / 20)]);

/**
 * Ce que voit vraiment l'œil, calculé autrement que par la caméra : on avance le long de chaque rayon à tout petits pas,
 * et on note les cases traversées jusqu'à la première case opaque.
 */
function vraimentVues(cam: Camera): Set<string> {
  const vues = new Set<string>();
  for (let col = 0; col < VUE.largeur; col++) {
    const k = penteDeColonne(col);
    const dx = cam.fx + k * cam.rx;
    const dy = cam.fy + k * cam.ry;
    // L'œil est sur le bord de sa case : on part d'un rien devant lui.
    for (let t = 1e-6; t < Z_LOIN; t += 0.0005) {
      const x = Math.floor(cam.ex + dx * t);
      const y = Math.floor(cam.ey + dy * t);
      vues.add(`${x},${y}`);
      if (opaque(caseEn(x, y))) break;
    }
  }
  return vues;
}

describe('la vue de la ville', () => {
  it('ne liste jamais une case cachée par une façade plus proche, sur toute la carte', () => {
    for (const { x, y } of OU_MARCHER) {
      for (const direction of DIRECTIONS) {
        const cam = cameraDe(x, y, direction);
        const vraies = vraimentVues(cam);
        for (const c of casesVues(cam)) expect(vraies.has(`${c.x},${c.y}`), `${c.x},${c.y} vue depuis ${x},${y} ${direction}`).toBe(true);
      }
    }
  }, LONG);

  it('face à une façade, rien derrière elle', () => {
    // Sur le pont, face au sud : la porte condamnée de la grande maison, juste devant.
    const vues = casesVues(cameraDe(4, 4, 'sud'));
    const devant = vues.filter((c) => c.lateral === 0);
    expect(devant.map((c) => [c.x, c.y])).toEqual([
      [4, 5],
      [4, 4],
    ]);
    for (const c of vues) expect(c.y).toBeLessThanOrEqual(5);
  });

  it('liste les cases de la plus lointaine à la plus proche, avec les faces tournées vers l’œil', () => {
    for (const { x, y } of VINGT_PLACES) {
      for (const direction of DIRECTIONS) {
        const vues = casesVues(cameraDe(x, y, direction));
        for (let i = 1; i < vues.length; i++) expect(vues[i].profondeur).toBeLessThanOrEqual(vues[i - 1].profondeur);
        for (const c of vues) {
          for (const f of c.faces) {
            const p = PAS_DE[f.cote];
            expect(faceEntre(c.type, caseEn(c.x + p.dx, c.y + p.dy))).toBe(true);
            expect(f.gauche).toBeLessThan(f.droite);
            expect(Math.min(f.a.z, f.b.z)).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('voit six cases devant, jusque dans le brouillard, et deux de chaque côté', () => {
    // Sur la place, face à l'est : la rue haute s'ouvre loin devant.
    const vues = casesVues(cameraDe(7, 4, 'est'));
    const devant = vues.filter((c) => c.y === 4).map((c) => c.x);
    expect(Math.max(...devant)).toBe(13);
    expect(Math.min(...vues.map((c) => c.y))).toBeGreaterThanOrEqual(4 - 2);
  });
});

describe('les façades, sans fente entre les bâtiments', () => {
  it('le mur de chaque façade est plein, du haut du mur jusqu’au sol : rien du décor ne passe entre deux maisons', () => {
    for (let y = 0; y < HAUTEUR; y++) {
      for (let x = 0; x < LARGEUR; x++) {
        if (!opaque(caseEn(x, y))) continue;
        for (const cote of DIRECTIONS) {
          const p = PAS_DE[cote];
          if (!faceEntre(caseEn(x, y), caseEn(x + p.dx, y + p.dy))) continue;
          const { image } = facades.face(x, y, cote);
          const haut = hautDuMur(image);
          // Le toit fait au plus la moitié de la façade ; le mur, dessous, n'a aucun pixel vide.
          expect(haut).toBeLessThan(image.hauteur / 2);
          let vides = 0;
          for (let i = haut * image.largeur; i < image.registres.length; i++) if (image.registres[i] === TRANSPARENT) vides++;
          expect(vides, `face ${cote} de ${x},${y}`).toBe(0);
        }
      }
    }
  });

  it('les maisons de la marche avaient des fentes sous le toit : boucher les retire et garde la découpe du toit', () => {
    const maison = images['maison-colombages']!;
    const vides = (img: ImageIndexee) => {
      let n = 0;
      for (let i = hautDuMur(img) * img.largeur; i < img.registres.length; i++) if (img.registres[i] === TRANSPARENT) n++;
      return n;
    };
    expect(vides(maison)).toBeGreaterThan(0);
    const bouchee = boucher(maison);
    expect(vides(bouchee)).toBe(0);
    expect(bouchee.largeur).toBeLessThan(maison.largeur);
    expect(bouchee.registres[0]).toBe(TRANSPARENT); // le coin du ciel, au-dessus du pignon
    // Le garde-corps reste ajouré : on voit la Sarre entre les barreaux.
    expect([...facades.texture('garde-corps').image.registres].includes(TRANSPARENT)).toBe(true);
  });

  it('quand le regard bute sur un mur, une face couvre la colonne : aucune colonne ne passe entre deux façades voisines', () => {
    for (const { x, y } of OU_MARCHER) {
      for (const direction of DIRECTIONS) {
        const cam = cameraDe(x, y, direction);
        const faces = casesVues(cam).flatMap((c) => (opaque(c.type) ? c.faces : []));
        for (let col = 0; col < VUE.largeur; col++) {
          const rayon = lancerUnRayon(cam, penteDeColonne(col));
          const fin = rayon[rayon.length - 1];
          if (!opaque(caseEn(fin.x, fin.y))) continue;
          const couverte = faces.some((f) => f.gauche <= col + 0.5 && col + 0.5 <= f.droite);
          expect(couverte, `colonne ${col} depuis ${x},${y} ${direction}`).toBe(true);
        }
      }
    }
  }, LONG);
});

describe('les images recyclées de la marche', () => {
  it('la grande maison prend la façade à la grande fenêtre de l’intro, autour de sa porte condamnée', () => {
    expect(imageDeLaFace(3, 5, 'nord')).toBe('grande-maison');
    expect(imageDeLaFace(5, 5, 'nord')).toBe('grande-maison');
    expect(imageDeLaFace(5, 5, 'est')).toBe('grande-maison'); // vue de la place, par-dessus la cascade
    expect(imageDeLaFace(4, 5, 'nord')).toBe('porte-condamnee');
    for (const c of CASES_DE_LA_GRANDE_MAISON) expect(caseEn(c.x, c.y)).toBe('facade');
  });

  it('le grand sapin se tient au coin de quatre cases de la place : il ne ferme aucun chemin', () => {
    const { x, y } = SAPIN_DE_LA_PLACE;
    for (const [cx, cy] of [
      [x - 1, y - 1],
      [x, y - 1],
      [x - 1, y],
      [x, y],
    ]) {
      expect(lieuEn(cx, cy)).toBe('place');
      expect(franchissable({ drapeaux: {} }, cx, cy)).toBe(true);
    }
  });

  it('le lointain et le sapin gardent leur découpe sur le ciel (ils ne sont pas bouchés)', () => {
    for (const nom of [...LOINTAINS, 'sapin'] as const) {
      expect(facades.texture(nom).image).toBe(images[nom]);
      expect([...images[nom]!.registres].includes(TRANSPARENT)).toBe(true);
    }
  });

  it('l’image garde 256 couleurs au plus par ligne face au sapin et face au château', () => {
    for (const [x, y, direction] of [
      [8, 4, 'sud'],
      [9, 5, 'sud'],
      [5, 4, 'nord'],
      [7, 5, 'ouest'],
    ] as const) {
      for (const pas of [0, 13, 77]) {
        const sortie = new Uint8Array(W * H * 4);
        rendu.dessiner({ ...etatDeDepart(), x, y, direction, pas }, 0, sortie);
        verifierImage(sortie);
      }
    }
  });
});

describe('les faces de la ville', () => {
  it('chaque face de la carte a son image ; la porte, la porte condamnée et le garde-corps ont la leur', () => {
    // Les cinq images de la ville, faites avec Canva, gardées par Mathieu le 29 novembre 2026.
    // Le tas de neige et le nid (étape 3) : faits avec Gemini.
    expect(GARDEES).toEqual([...IMAGES_DE_LA_VILLE].filter((n) => GARDEES.includes(n)));
    expect(facades.remplacees).toEqual([...IMAGES_DE_LA_VILLE.filter((n) => !GARDEES.includes(n)), ...DESSINS]);
    expect(imageDeLaFace(5, 8, 'est')).toBe('porte-cour');
    expect(imageDeLaFace(4, 5, 'nord')).toBe('porte-condamnee');
    expect(imageDeLaFace(1, 5, 'nord')).toBe('garde-corps');
    expect(imageDeLaFace(7, 8, 'ouest')).toBe('mur-ruelle');
    expect(imageDeLaFace(5, 0, 'sud')).toBe('fonderie');
    for (let y = 0; y < HAUTEUR; y++) {
      for (let x = 0; x < LARGEUR; x++) {
        for (const cote of DIRECTIONS) {
          const p = PAS_DE[cote];
          if (!faceEntre(caseEn(x, y), caseEn(x + p.dx, y + p.dy))) continue;
          const t = facades.face(x, y, cote);
          expect(t.hauteurEnCases).toBeGreaterThan(0.3);
          expect(t.image.palette).toBe(palette);
        }
      }
    }
  });

  it('les images de la ville ne prennent que des couleurs de la palette de la marche ; le sol est plein', () => {
    for (const nom of GARDEES) {
      const png = PNG.sync.read(readFileSync(new URL(`../assets/ville/${nom}.png`, import.meta.url)));
      for (const c of toutesLesCouleurs(png.data, png.width, png.height)) expect(palette).toContain(c);
    }
    expect([...images.sol!.registres].includes(TRANSPARENT)).toBe(false);
  });

  it('les remplacements dessinés par code n’ont que des couleurs de la palette, et un sol plein', () => {
    for (const nom of [...IMAGES_DE_LA_VILLE, ...DESSINS]) {
      const r = remplacement(nom, palette);
      for (const reg of r.registres) if (reg !== TRANSPARENT) expect(reg).toBeLessThan(palette.length);
    }
    expect([...remplacement('sol', palette).registres].includes(TRANSPARENT)).toBe(false);
    // Sans aucune image de la ville, l'écran se dessine quand même.
    const sansImages = new Facades(Object.fromEntries(IMAGES_DE_LA_MARCHE.map((n) => [n, images[n]])), palette);
    expect(sansImages.remplacees).toEqual([...IMAGES_DE_LA_VILLE, ...DESSINS]);
  });
});

/** Vérifie une image d'écran : 320 × 256, sans pixel vide, 256 couleurs au plus par ligne, toutes des teintes AGA. */
function verifierImage(sortie: Uint8Array): void {
  expect(sortie.length).toBe(W * H * 4);
  for (let i = 3; i < sortie.length; i += 4) if (sortie[i] !== 255) throw new Error(`Pixel vide en ${(i - 3) / 4}.`);
  expect(maxCouleursParLigne(sortie, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
  for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
}

describe('l’image de la ville', () => {
  it('fait 320 × 256, sans pixel vide, avec 256 couleurs au plus par ligne, sur vingt places de la carte', () => {
    expect(new Set(VINGT_PLACES.map((p) => `${p.x},${p.y}`)).size).toBe(20);
    for (const { x, y } of VINGT_PLACES) {
      for (const direction of DIRECTIONS) {
        const etat: EtatDeLaVille = { ...etatDeDepart(), x, y, direction, pas: 137 };
        const sortie = new Uint8Array(W * H * 4);
        rendu.dessiner(etat, 0.5, sortie);
        verifierImage(sortie);
      }
    }
  }, LONG);

  it('garde 256 couleurs au plus par ligne dans le brouillard, de toutes les cases et dans les quatre directions', () => {
    let pire = 0;
    for (const { x, y } of OU_MARCHER) {
      for (const direction of DIRECTIONS) {
        const sortie = new Uint8Array(W * H * 4);
        rendu.dessiner({ ...etatDeDepart(), x, y, direction, pas: 1830 }, 0, sortie);
        pire = Math.max(pire, maxCouleursParLigne(sortie, W, H));
      }
    }
    console.log(`Brouillard : ${pire} couleurs au plus sur une ligne (${OU_MARCHER.length} cases).`);
    expect(pire).toBeLessThanOrEqual(COULEURS_MAX);
  }, LONG);

  it('fond le lointain dans le brouillard sans trame : au fond d’une rue, des teintes mêlées, plus de pixels troués', () => {
    const sortie = new Uint8Array(W * H * 4);
    rendu.dessiner({ ...etatDeDepart(), pas: 1830 }, 0, sortie);
    const dansLaPalette = new Set(palette);
    const melees = [...toutesLesCouleurs(sortie, W, H)].filter((c) => !dansLaPalette.has(c));
    expect(melees.length).toBeGreaterThan(20);
  });

  it('ne fait jamais disparaître une façade dans le brouillard : au fond de la rue de la fonderie, le mur garde ses teintes', () => {
    // Peter au bas de la rue, face au nord : le mur du fond est à la limite de ce qu'il voit.
    const sortie = new Uint8Array(W * H * 4);
    rendu.dessiner({ ...etatDeDepart(), x: 5, y: 4, direction: 'nord', pas: 1830 }, 0, sortie);
    const milieu = new Set<number>();
    for (let y = VUE.y + 40; y < VUE.y + 64; y++) for (let x = VUE.x + 100; x < VUE.x + 124; x++) {
      const o = (y * W + x) * 4;
      milieu.add((sortie[o] << 16) | (sortie[o + 1] << 8) | sortie[o + 2]);
    }
    expect(milieu.size).toBeGreaterThan(6);
  });

  it('reste juste pendant le glissement d’une case à l’autre', () => {
    const etat = etatDeDepart();
    avancer(etat, 'avancer');
    for (let i = 0; i < DUREE_DU_PAS; i++) {
      const sortie = new Uint8Array(W * H * 4);
      rendu.dessiner(etat, 0.3, sortie);
      verifierImage(sortie);
      avancer(etat, null);
    }
  }, LONG);

  it('change quand Peter tourne, et ne dépend que de l’état', () => {
    const image = (direction: Direction) => {
      const sortie = new Uint8Array(W * H * 4);
      rendu.dessiner({ ...etatDeDepart(), direction }, 0, sortie);
      return sortie;
    };
    expect(image('est')).toEqual(image('est'));
    expect(image('est')).not.toEqual(image('nord'));
  });
});
