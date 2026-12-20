import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { premierEcran } from '../src/core/depart';
import { BLOCS, EN_TETE, MOT_DE_LA_FIN, STUDIO } from '../src/generique/credits';
import {
  DEBUT_DE_LA_MUSIQUE_DU_MUR,
  DEBUT_DU_DEFILEMENT,
  ECLAT,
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
import {
  DEBUT_DE_LA_LISTE,
  DEBUT_DU_MONTAGE,
  DUREE_DE_LA_BANDE,
  DUREE_DE_L_ENTREE,
  LIGNE_DE_LA_BANDE as LIGNE,
  MESURE_DE_LA_BANDE,
  MESURE_DE_LA_FIN,
  debutDuBloc,
  tempsDeLaMesure,
} from '../src/generique/musique';
import { CADRE, COLONNES, COLONNES_DE_LA_LISTE, DECALAGE_DE_LA_PHOTO, type Element, ligneDeLaMesure, miseEnPage } from '../src/generique/mise';
import {
  AVANT_LA_LISTE,
  COLONNES_DU_MUR,
  DEBUT_DU_MUR,
  JEUX_DU_MUR,
  NOTRE_JEU,
  PLANCHE,
  RANGEES_DU_MUR,
  VIGNETTE,
  VIGNETTES_DU_MUR,
  VOL,
  departEnLignes,
  enVol,
  finDuMur,
  lumiereDuMur,
  placesDuMur,
} from '../src/generique/mur';
import { type ImageDuGenerique, RenduDuGenerique, bandeDuGenerique, dessinerLeMur } from '../src/generique/rendu';
import { CASE_H, CASE_L, LIGNE_PETITE, fitText, inconnues, largeurGrande, largeurPetite } from '../src/generique/lettres';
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
/** Le mot de la fin et sa signature : les derniers éléments de la bande. */
const FIN = new Set(MISE.elements.slice(MISE.debutDeLaFin));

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
    const textes = [STUDIO, ...MOT_DE_LA_FIN, EN_TETE.titre, EN_TETE.aveu, AVANT_LA_LISTE.titre, AVANT_LA_LISTE.precision, ...JEUX_DU_MUR.flatMap((j) => [j.titre, j.studio]), ...BLOCS.flatMap((b) => [b.titre, b.studio, b.creditPhoto, ...b.roles.flatMap((r) => [r.role, r.precision ?? '', r.nom])])];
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
      const pleineLargeur: readonly string[] = [EN_TETE.aveu, AVANT_LA_LISTE.titre, AVANT_LA_LISTE.precision];
      if (FIN.has(el)) continue;
      if ((el.sorte === 'grand' && el.texte !== EN_TETE.titre) || (el.sorte === 'petit' && (el.ton === 'role' || el.ton === 'precision') && !pleineLargeur.includes(el.texte))) {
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

  it('finit par le mot de la fin, signé du studio, seul à l’écran', () => {
    const dernier = MISE.elements[MISE.elements.length - 1];
    expect(dernier).toMatchObject({ sorte: 'petit', texte: STUDIO, ton: 'role' });
    expect(MISE.elements.slice(MISE.debutDeLaFin).filter((el) => el.sorte === 'grand').map((el) => el.texte)).toEqual(MOT_DE_LA_FIN);
    expect(MISE.milieuDuStudio).toBeLessThan(MISE.hauteur - H / 2);
    // Le mot de la fin tient dans l'écran quand la bande s'arrête, à peu près centré.
    for (const el of FIN) {
      const b = boite(el);
      expect(b.y).toBeGreaterThan(MISE.milieuDuStudio - H / 2 + 40);
      expect(b.y + b.h).toBeLessThan(MISE.milieuDuStudio + H / 2 - 40);
    }
    // Quand la bande s'arrête, plus rien d'autre n'est à l'écran (ombre des lettres comprise).
    for (const el of MISE.elements) {
      if (FIN.has(el)) continue;
      const b = boite(el);
      expect(b.y + b.h + 2, JSON.stringify(el)).toBeLessThanOrEqual(MISE.milieuDuStudio - H / 2);
    }
  });
});

describe('le générique : le temps', () => {
  it('suit sa musique : le mot de la fin s’arrête au bout de la bande, le mur entre à sa suite, et l’air éclate huit secondes après', () => {
    // La bande : 84 mesures de 2,25 s (189 s) ; le mot de la fin s'arrête sur sa dernière note.
    expect(FIN_DU_DEFILEMENT).toBe(Math.round(tempsDeLaMesure(MESURE_DE_LA_FIN) * 50));
    expect(FIN_DU_DEFILEMENT).toBe(Math.round(DUREE_DE_LA_BANDE * 50));
    expect(FIN_DU_DEFILEMENT).toBe(189 * 50);
    expect(DEBUT_DU_DEFILEMENT).toBeLessThan(FIN_DU_DEFILEMENT);
    expect(DEBUT_DE_LA_MUSIQUE_DU_MUR).toBe(FIN_DU_DEFILEMENT);
    expect(DUREE_DE_L_ENTREE).toBe(8);
    expect(ECLAT).toBe(FIN_DU_DEFILEMENT + 400);
  });

  it('fait entrer chaque bloc sur le premier temps de sa phrase, la photo deux temps plus tard, et la liste sur l’air entier', () => {
    // 20 pixels par seconde : une mesure de 2,25 s fait monter la bande de 45 pixels, un temps de 15.
    expect(ligneDeLaMesure(2) - ligneDeLaMesure(1)).toBe(45);
    expect(DECALAGE_DE_LA_PHOTO).toBe(Math.round(((2 * MESURE_DE_LA_BANDE) / 3) * 20));
    BLOCS.forEach((b, i) => {
      const capture = MISE.elements.find((el) => el.sorte === 'image' && el.cle === b.capture)!;
      const photo = MISE.elements.find((el) => el.sorte === 'image' && el.cle === b.photo)!;
      expect(capture.y, b.titre).toBe(ligneDeLaMesure(debutDuBloc(i)));
      expect(photo.y - capture.y, b.titre).toBe(DECALAGE_DE_LA_PHOTO);
    });
    const liste = MISE.elements.find((el) => el.sorte === 'petit' && el.texte === AVANT_LA_LISTE.titre)!;
    expect(liste.y).toBe(ligneDeLaMesure(DEBUT_DE_LA_LISTE));
  });

  it('fait monter la bande à vitesse lisible, jusqu’au studio au milieu de l’écran', () => {
    const e = etatDuGenerique();
    expect(hautDeLaBande(e, MISE.milieuDuStudio)).toBe(-H);
    e.pas = FIN_DU_DEFILEMENT;
    expect(hautDeLaBande(e, MISE.milieuDuStudio)).toBe(MISE.milieuDuStudio - H / 2);
    e.pas = ECLAT + 5000;
    expect(hautDeLaBande(e, MISE.milieuDuStudio)).toBe(MISE.milieuDuStudio - H / 2);
    // Entre 15 et 25 pixels par seconde : on a le temps de lire les rôles (39 au début, trop vite pour Mathieu).
    expect(vitesse(MISE.milieuDuStudio)).toBeGreaterThan(15);
    expect(vitesse(MISE.milieuDuStudio)).toBeLessThan(25);
  });

  it('ne finit jamais de lui-même : le mur et la musique tournent tant que le joueur veut', () => {
    const e = etatDuGenerique();
    // Une heure.
    while (e.pas < 50 * 3600) {
      avancerLeGenerique(e);
      if (e.pas % 1000 === 0) {
        expect(fini(e)).toBe(false);
        expect(lumiere(e)).toBe(1);
      }
    }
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

  it('se recale sur sa musique quand elle s’écarte, un seul morceau d’un bout à l’autre', () => {
    const e = etatDuGenerique();
    e.pas = 1000;
    recaler(e, null);
    expect(e.pas).toBe(1000);
    recaler(e, 20.02);
    expect(e.pas).toBe(1000);
    recaler(e, 30);
    expect(e.pas).toBe(1500);
    // Au mur, la position du morceau continue : l'air éclate à la fin de la bande et de l'entrée.
    e.pas = ECLAT + 20;
    recaler(e, DUREE_DE_LA_BANDE + DUREE_DE_L_ENTREE);
    expect(e.pas).toBe(ECLAT);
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
    'dessine sans faute du début au défilé, avec ou sans images, et s’éteint dans le noir sur un appui',
    () => {
      for (const lecture of [lire, () => null]) {
        const mise = miseEnPage(lecture);
        const rendu = new RenduDuGenerique(bandeDuGenerique(mise, lecture), mise.milieuDuStudio, lecture('mur'), lecture);
        const e = etatDuGenerique();
        const sortie = new Uint8ClampedArray(W * H * 4);
        for (const pas of [0, 500, 2500, FIN_DU_DEFILEMENT, ECLAT + 500]) {
          while (e.pas < pas) {
            avancerLeGenerique(e);
            rendu.pas();
          }
          rendu.dessiner(e, sortie);
        }
        expect(appuyer(e)).toBe(true);
        while (!fini(e)) {
          avancerLeGenerique(e);
          rendu.pas();
        }
        rendu.dessiner(e, sortie);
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

describe('le générique : le mur des jeux', () => {
  const PLANCHE_LUE = IMAGES.get('mur')!;
  const PLACES = placesDuMur();

  it('a les 45 jeux de la liste, puis ce jeu-ci, sur une planche à leur taille', () => {
    // 46 lignes : X-Out et Z-Out partagent une vignette.
    expect(JEUX_DU_MUR).toHaveLength(45);
    expect(VIGNETTES_DU_MUR).toHaveLength(COLONNES_DU_MUR * RANGEES_DU_MUR);
    expect(VIGNETTES_DU_MUR.slice(-NOTRE_JEU.length)).toEqual(NOTRE_JEU);
    expect(new Set(VIGNETTES_DU_MUR).size).toBe(VIGNETTES_DU_MUR.length);
    for (const j of JEUX_DU_MUR) expect(j.annee).toMatch(/^19\d\d$/);
    expect(PLANCHE_LUE).toBeDefined();
    expect(PLANCHE_LUE.l).toBe(PLANCHE.l);
    expect(PLANCHE_LUE.h).toBe(PLANCHE.h);
    // Les captures de départ sont dans le dépôt.
    for (const cle of VIGNETTES_DU_MUR) expect(['png', 'jpg'].some((x) => existsSync(`assets/sources/generique/mur/${cle}.${x}`)), cle).toBe(true);
  });

  it('crédite chaque jeu du mur : dans un bloc, ou dans la liste qui monte avant lui', () => {
    const titresDesBlocs = new Set(BLOCS.map((b) => b.titre));
    const textes = new Set(MISE.elements.filter((el) => el.sorte === 'petit').map((el) => (el.sorte === 'petit' ? el.texte : '')));
    for (const j of JEUX_DU_MUR) {
      if (j.dejaCredite) expect(titresDesBlocs.has(j.titre), j.titre).toBe(true);
      else expect(textes.has(j.titre), j.titre).toBe(true);
    }
    // La liste tient dans ses deux colonnes.
    for (const el of MISE.elements) {
      if (el.sorte !== 'petit' || (el.ton !== 'titre' && el.ton !== 'credit') || el.y < MISE.elements.find((e) => e.sorte === 'petit' && e.texte === AVANT_LA_LISTE.titre)!.y) continue;
      const c = COLONNES_DE_LA_LISTE.find((c) => el.x >= c.x && el.x < c.x + c.l)!;
      expect(c, el.texte).toBeDefined();
      expect(el.x + largeurPetite(el.texte), el.texte).toBeLessThanOrEqual(c.x + c.l);
    }
  });

  it('se monte sur la musique : à la noire, à la croche, puis à la double croche, et finit avant que la bande se pose sur sol', () => {
    expect(departEnLignes(1) - departEnLignes(0)).toBe(4);
    expect(departEnLignes(4) - departEnLignes(3)).toBe(2);
    expect(departEnLignes(20) - departEnLignes(19)).toBe(1);
    expect(VOL).toBe(Math.round(4 * LIGNE * 50));
    // Le mur part sur le deuxième temps du montage.
    expect(DEBUT_DU_MUR).toBe(Math.round((tempsDeLaMesure(DEBUT_DU_MONTAGE) + 4 * LIGNE) * 50));
    expect(finDuMur()).toBeLessThanOrEqual(FIN_DU_DEFILEMENT);
    expect(finDuMur()).toBeGreaterThan(FIN_DU_DEFILEMENT - 50);
    // Plein, puis assombri sous le nom du studio.
    expect(lumiereDuMur(DEBUT_DU_MUR)).toBe(1);
    expect(lumiereDuMur(ECLAT)).toBeLessThan(0.6);
  });

  it('laisse l’écran vide pendant qu’il se monte : la liste est partie, le studio n’est pas encore là', () => {
    const e = etatDuGenerique();
    e.pas = DEBUT_DU_MUR;
    const haut = hautDeLaBande(e, MISE.milieuDuStudio);
    for (const el of MISE.elements) {
      const b = boite(el);
      if (FIN.has(el)) expect(b.y, 'le mot de la fin').toBeGreaterThan(haut + H);
      else expect(b.y + b.h + 2, JSON.stringify(el)).toBeLessThanOrEqual(haut);
    }
  });

  it('pose chaque vignette dans sa case, à sa profondeur, sans sortir de l’écran ; deux vignettes qui se suivent ne sont pas à la même profondeur', () => {
    expect(PLACES).toHaveLength(VIGNETTES_DU_MUR.length);
    expect(new Set(PLACES.map((p) => `${Math.round(p.cx / 50)},${Math.round(p.cy / 40)}`)).size).toBe(PLACES.length);
    for (let k = 0; k < PLACES.length; k++) {
      const p = PLACES[k];
      expect(p.echelle).toBeLessThanOrEqual(1);
      expect(p.echelle).toBeGreaterThan(0.8);
      expect(p.cx - (VIGNETTE.l * p.echelle) / 2).toBeGreaterThanOrEqual(-1);
      expect(p.cx + (VIGNETTE.l * p.echelle) / 2).toBeLessThanOrEqual(W + 1);
      expect(p.cy - (VIGNETTE.h * p.echelle) / 2).toBeGreaterThanOrEqual(0);
      expect(p.cy + (VIGNETTE.h * p.echelle) / 2).toBeLessThanOrEqual(H);
      if (k > 0) expect(Math.abs(p.echelle - PLACES[k - 1].echelle)).toBeGreaterThan(0.05);
    }
    // Toujours le même mur : le hasard est à graine.
    expect(placesDuMur()).toEqual(PLACES);
  });

  it('fait arriver chaque vignette du fond : petite au milieu, puis grandissant jusqu’à sa place', () => {
    const p = PLACES[0];
    expect(enVol(p, p.depart - 1)).toBeNull();
    const debut = enVol(p, p.depart)!;
    expect(debut.echelle).toBeLessThan(p.echelle / 5);
    expect(Math.hypot(debut.cx - W / 2, debut.cy - H / 2)).toBeLessThan(Math.hypot(p.cx - W / 2, p.cy - H / 2) / 5);
    let avant = debut.echelle;
    for (let pas = p.depart + 1; pas <= p.depart + VOL; pas++) {
      const v = enVol(p, pas)!;
      expect(v.echelle).toBeGreaterThanOrEqual(avant);
      avant = v.echelle;
    }
    expect(enVol(p, p.depart + VOL)).toEqual({ cx: p.cx, cy: p.cy, echelle: p.echelle, posee: true });
  });

  it(
    'garde le pixel art sous 256 couleurs par ligne, le mur entier derrière le nom du studio',
    () => {
      const sortie = new Uint8ClampedArray(W * H * 4);
      // Le mur fini, à pleine lumière, avec quelques vignettes encore en vol, puis le nom du studio par-dessus.
      for (const pas of [finDuMur() - 10, finDuMur()]) {
        sortie.fill(0);
        dessinerLeMur(sortie, PLANCHE_LUE, PLACES, pas);
        const b = bandeDuGenerique(MISE, lire);
        const e = etatDuGenerique();
        e.pas = FIN_DU_DEFILEMENT;
        const haut = hautDeLaBande(e, MISE.milieuDuStudio);
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const s = ((haut + y) * W + x) * 4;
            if (b.rgba[s + 3]) sortie.set([b.rgba[s], b.rgba[s + 1], b.rgba[s + 2], 255], (y * W + x) * 4);
          }
        expect(maxCouleursParLigne(sortie, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
      }
    },
    LONG,
  );

  it('dessine le mur dans le générique : vide avant, plein à la fin', () => {
    const rendu = new RenduDuGenerique(bandeDuGenerique(MISE, lire), MISE.milieuDuStudio, PLANCHE_LUE);
    const e = etatDuGenerique();
    const sortie = new Uint8ClampedArray(W * H * 4);
    const clairs = () => {
      let n = 0;
      for (let i = 0; i < sortie.length; i += 4) if (sortie[i] + sortie[i + 1] + sortie[i + 2] > 120) n++;
      return n;
    };
    e.pas = DEBUT_DU_MUR - 1;
    rendu.dessiner(e, sortie);
    const avant = clairs();
    e.pas = finDuMur();
    rendu.dessiner(e, sortie);
    expect(clairs()).toBeGreaterThan(avant + W * H * 0.3);
  });
});

describe('le générique : dans le jeu', () => {
  it('est la fin du fil, et s’ouvre seul par son adresse', () => {
    expect(SCENES.fin).toBe('generique');
    expect(premierEcran('#generique')).toBe('generique');
  });
});
