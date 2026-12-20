import { readFileSync, readdirSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { premierEcran } from '../src/core/depart';
import { BLOCS, EN_TETE, STUDIO } from '../src/generique/credits';
import {
  DEBUT_DU_DEFILEMENT,
  DEBUT_DU_NOIR,
  FIN,
  FIN_DU_DEFILEMENT,
  GARDE,
  appuyer,
  avancerLeGenerique,
  etatDuGenerique,
  fini,
  hautDeLaBande,
  lumiere,
  recaler,
  vitesse,
} from '../src/generique/generique';
import { CADRE, COLONNES, type Element, miseEnPage } from '../src/generique/mise';
import { type ImageDuGenerique, RenduDuGenerique, bandeDuGenerique } from '../src/generique/rendu';
import { CASE_H, CASE_L, LIGNE_PETITE, fitText, inconnues, largeurGrande, largeurPetite } from '../src/generique/lettres';
import { DEBUT_DU_MENU, RENDEZ_VOUS, tempsDeLaMesure } from '../src/ouverture/musique';
import { SCENES } from '../src/scenes/fil';
import { LONG, maxCouleursParLigne } from './couleurs';

/** Les images du dépôt, lues comme le jeu les lit. */
const DOSSIER = 'assets/generique';
const IMAGES = new Map<string, ImageDuGenerique>(
  readdirSync(DOSSIER)
    .filter((f) => f.endsWith('.png'))
    .map((f) => {
      const p = PNG.sync.read(readFileSync(`${DOSSIER}/${f}`));
      return [f.replace(/\.png$/, ''), { l: p.width, h: p.height, rgba: new Uint8ClampedArray(p.data) }];
    }),
);
const lire = (cle: string) => IMAGES.get(cle) ?? null;
const MISE = miseEnPage(lire);

/** Le rectangle d'un élément dans la bande. */
function boite(el: Element): { x: number; y: number; l: number; h: number } {
  if (el.sorte === 'image') return { x: el.x, y: el.y, l: el.l, h: el.h };
  if (el.sorte === 'petit') return { x: el.x, y: el.y, l: largeurPetite(el.texte), h: LIGNE_PETITE };
  return { x: el.x, y: el.y, l: largeurGrande(el.texte), h: CASE_H };
}

describe('le générique : les lignes', () => {
  it('a neuf blocs, chacun avec sa capture, sa photo, son crédit et ses rôles', () => {
    expect(BLOCS).toHaveLength(9);
    for (const b of BLOCS) {
      expect(b.capture).toMatch(/^jeu-/);
      expect(b.photo).toMatch(/^dev-/);
      expect(b.creditPhoto).toMatch(/^Photo : /);
      expect(b.annee).toMatch(/^19\d\d$/);
      expect(b.roles.length).toBeGreaterThan(0);
    }
  });

  it('a toutes ses photos dans le dépôt, à la taille du cadre', () => {
    for (const b of BLOCS) {
      const p = IMAGES.get(b.photo);
      expect(p, b.photo).toBeDefined();
      expect(p!.l).toBeLessThanOrEqual(CADRE.l);
      expect(p!.h).toBeLessThanOrEqual(CADRE.h);
    }
  });

  it('a ses captures à la taille du cadre, et seulement celles du tableau', () => {
    const captures = new Set(BLOCS.map((b) => b.capture));
    for (const [cle, img] of IMAGES) {
      if (!cle.startsWith('jeu-')) continue;
      expect(captures.has(cle), cle).toBe(true);
      expect(img.l).toBeLessThanOrEqual(CADRE.l);
      expect(img.h).toBeLessThanOrEqual(CADRE.h);
    }
  });

  it('s’écrit tout entier avec les lettres de la police', () => {
    const textes = [STUDIO, EN_TETE.titre, EN_TETE.aveu, ...BLOCS.flatMap((b) => [b.titre, b.studio, b.creditPhoto, ...b.roles.flatMap((r) => [r.role, r.precision ?? '', r.nom])])];
    for (const t of textes) expect(inconnues(t), t).toEqual([]);
    // Les guillemets français mangent leurs espaces.
    expect(fitText('ligne « maison »')).toBe('LIGNE "MAISON"');
  });
});

describe('le générique : la mise en page', () => {
  it('met chaque chose dans sa colonne, sans sortir de l’écran', () => {
    for (const el of MISE.elements) {
      const b = boite(el);
      expect(b.x, JSON.stringify(el)).toBeGreaterThanOrEqual(0);
      expect(b.x + b.l, JSON.stringify(el)).toBeLessThanOrEqual(W);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y + b.h).toBeLessThanOrEqual(MISE.hauteur);
      // Les rôles et les noms des blocs restent dans la colonne du milieu (case des grandes lettres comprise).
      if ((el.sorte === 'grand' && el.texte !== STUDIO && el.texte !== EN_TETE.titre) || (el.sorte === 'petit' && (el.ton === 'role' || (el.ton === 'precision' && el.texte !== EN_TETE.aveu)))) {
        const marge = el.sorte === 'grand' ? CASE_L - 11 : 0;
        {
          expect(b.x, el.texte).toBeGreaterThanOrEqual(COLONNES.centre.x - marge);
          expect(b.x + b.l, el.texte).toBeLessThanOrEqual(COLONNES.centre.x + COLONNES.centre.l + marge);
        }
      }
    }
  });

  it('ne fait rien se chevaucher', () => {
    const boites = MISE.elements.map(boite);
    for (let i = 0; i < boites.length; i++)
      for (let j = i + 1; j < boites.length; j++) {
        const a = boites[i];
        const b = boites[j];
        const croise = a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
        // Les grandes lettres ont une case plus haute que leur dessin : deux lignes d'un même nom se touchent sans se chevaucher.
        const deuxLignesDUnNom = MISE.elements[i].sorte === 'grand' && MISE.elements[j].sorte === 'grand';
        if (!deuxLignesDUnNom) expect(croise, `${JSON.stringify(MISE.elements[i])} / ${JSON.stringify(MISE.elements[j])}`).toBe(false);
      }
  });

  it('montre un cadre vide à la place d’une capture qui manque', () => {
    const vides = MISE.elements.filter((el) => el.sorte === 'image' && el.vide).map((el) => (el.sorte === 'image' ? el.cle : ''));
    for (const cle of vides) expect(IMAGES.has(cle)).toBe(false);
    const sansImage = miseEnPage(() => null);
    expect(sansImage.elements.filter((el) => el.sorte === 'image' && el.vide)).toHaveLength(BLOCS.length * 2);
  });

  it('commence par « Ont participé à ce jeu », et l’aveu dessous', () => {
    const [titre, aveu] = MISE.elements;
    expect(titre).toMatchObject({ sorte: 'grand', texte: EN_TETE.titre });
    expect(aveu).toMatchObject({ sorte: 'petit', texte: EN_TETE.aveu, ton: 'precision' });
    // Centrés, sur une ligne chacun, avant tout le reste.
    for (const el of [titre, aveu]) {
      const b = boite(el);
      expect(Math.abs(b.x + b.l / 2 - W / 2)).toBeLessThanOrEqual(1);
    }
    const premiereImage = MISE.elements.find((el) => el.sorte === 'image')!;
    expect(boite(aveu).y + LIGNE_PETITE).toBeLessThan(premiereImage.y);
  });

  it('finit par le nom du studio, seul', () => {
    const dernier = MISE.elements[MISE.elements.length - 1];
    expect(dernier.sorte).toBe('grand');
    expect(MISE.milieuDuStudio).toBeLessThan(MISE.hauteur - H / 2);
    // Quand la bande s'arrête, plus rien d'autre n'est à l'écran (ombre des lettres comprise).
    for (const el of MISE.elements) {
      if (el.sorte === 'grand' && el.texte === STUDIO) continue;
      const b = boite(el);
      expect(b.y + b.h + 2, JSON.stringify(el)).toBeLessThanOrEqual(MISE.milieuDuStudio - H / 2);
    }
  });
});

describe('le générique : le temps', () => {
  it('suit la musique de l’intro : le studio s’arrête sur l’accord du calme, le jeu repart à l’entrée de la boucle du menu', () => {
    expect(FIN_DU_DEFILEMENT).toBe(Math.round(tempsDeLaMesure(RENDEZ_VOUS.calme) * 50));
    expect(FIN).toBe(Math.round(DEBUT_DU_MENU * 50));
    expect(DEBUT_DU_DEFILEMENT).toBeLessThan(FIN_DU_DEFILEMENT);
    expect(FIN_DU_DEFILEMENT).toBeLessThan(DEBUT_DU_NOIR);
    expect(DEBUT_DU_NOIR).toBeLessThan(FIN);
  });

  it('fait monter la bande à vitesse lisible, jusqu’au studio au milieu de l’écran', () => {
    const e = etatDuGenerique();
    expect(hautDeLaBande(e, MISE.milieuDuStudio)).toBe(-H);
    e.pas = FIN_DU_DEFILEMENT;
    expect(hautDeLaBande(e, MISE.milieuDuStudio)).toBe(MISE.milieuDuStudio - H / 2);
    e.pas = FIN;
    expect(hautDeLaBande(e, MISE.milieuDuStudio)).toBe(MISE.milieuDuStudio - H / 2);
    // Entre 15 et 40 pixels par seconde : on lit les rôles, on voit les images.
    expect(vitesse(MISE.milieuDuStudio)).toBeGreaterThan(15);
    expect(vitesse(MISE.milieuDuStudio)).toBeLessThan(40);
  });

  it('s’éteint à la fin, puis rend la main', () => {
    const e = etatDuGenerique();
    while (!fini(e)) {
      avancerLeGenerique(e);
      if (e.pas < DEBUT_DU_NOIR) expect(lumiere(e)).toBe(1);
    }
    expect(e.pas).toBe(FIN);
    expect(lumiere(e)).toBe(0);
  });

  it('ne compte un appui qu’après la garde ; il éteint l’image en une seconde', () => {
    const e = etatDuGenerique();
    expect(appuyer(e)).toBe(false);
    while (e.pas < GARDE) avancerLeGenerique(e);
    expect(appuyer(e)).toBe(true);
    expect(appuyer(e)).toBe(false);
    let n = 0;
    while (!fini(e)) {
      avancerLeGenerique(e);
      n++;
    }
    expect(n).toBeLessThan(80);
    expect(lumiere(e)).toBe(0);
  });

  it('se recale sur la musique quand elle s’écarte', () => {
    const e = etatDuGenerique();
    e.pas = 1000;
    recaler(e, null);
    expect(e.pas).toBe(1000);
    recaler(e, 20.02);
    expect(e.pas).toBe(1000);
    recaler(e, 30);
    expect(e.pas).toBe(1500);
  });
});

describe('le générique : l’image', () => {
  it(
    'garde le pixel art sous 256 couleurs par ligne, partout sur la bande',
    () => {
      const b = bandeDuGenerique(MISE, lire);
      expect(maxCouleursParLigne(b.rgba, b.largeur, b.hauteur)).toBeLessThanOrEqual(COULEURS_MAX);
    },
    LONG,
  );

  it(
    'dessine sans faute du début à la fin, avec ou sans images, et s’éteint dans le noir',
    () => {
      for (const lecture of [lire, () => null]) {
        const mise = miseEnPage(lecture);
        const rendu = new RenduDuGenerique(bandeDuGenerique(mise, lecture), mise.milieuDuStudio);
        const e = etatDuGenerique();
        const sortie = new Uint8ClampedArray(W * H * 4);
        for (const pas of [0, 500, 2500, FIN_DU_DEFILEMENT, FIN]) {
          while (e.pas < pas) {
            avancerLeGenerique(e);
            rendu.pas();
          }
          rendu.dessiner(e, sortie);
        }
        let somme = 0;
        for (let i = 0; i < sortie.length; i += 4) somme += sortie[i] + sortie[i + 1] + sortie[i + 2];
        expect(somme).toBe(0);
      }
    },
    LONG,
  );

  it('montre le nom du studio au milieu de l’écran quand la bande s’arrête', () => {
    const rendu = new RenduDuGenerique(bandeDuGenerique(MISE, lire), MISE.milieuDuStudio);
    const e = etatDuGenerique();
    e.pas = FIN_DU_DEFILEMENT;
    const sortie = new Uint8ClampedArray(W * H * 4);
    rendu.dessiner(e, sortie);
    // Au milieu de l'écran, des lettres claires.
    let claires = 0;
    for (let y = H / 2 - 8; y < H / 2 + 8; y++)
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        if (sortie[o] + sortie[o + 1] + sortie[o + 2] > 400) claires++;
      }
    expect(claires).toBeGreaterThan(100);
  });
});

describe('le générique : dans le jeu', () => {
  it('est la fin du fil, et s’ouvre seul par son adresse', () => {
    expect(SCENES.fin).toBe('generique');
    expect(premierEcran('#generique')).toBe('generique');
  });
});
