import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FEUILLE, LIGNES_PAR_DESSIN, hautDeLigne } from '../src/bouteille/lettre';
import { H, W } from '../src/config';
import {
  ARRETS,
  DATE,
  DESSINS,
  DUREE_DE_LA_LETTRE,
  HAUTEUR_DE_LA_FEUILLE,
  MISE_EN_PAGE,
  PARAGRAPHES,
  TEMPS,
  TEMPS_DE_LA_FIN,
  VIEUX_MOTS,
  apresUnAppui,
  arretAuTemps,
  blanc,
  hautAUnArret,
  hautDeLaFeuille,
  lettresEcrites,
  pointsDe,
  traceDuDessin,
  vieuxMots,
} from '../src/fin/lettre';
import { RenduDeLaSecondeLettre } from '../src/fin/rendu';
import { FONT_CHARS } from '../src/gfx/glyphs';

/** La seconde lettre, à la fin du jeu (docs/sequences.md, « S8 », plan 3). */
describe('la seconde lettre', () => {
  it('garde le texte de Mathieu, mot pour mot', () => {
    expect(PARAGRAPHES.map((p) => p.texte).join(' ')).toBe(
      "Coucou Minou, Aujourd'hui j'ai eu très peur. Papa et maman ont crié très fort. Après ils sont revenus et ils se sont excusés. " +
        "Ça m'a fait plaisir, ils m'ont même emmené manger une glace, c'était chouette. " +
        "Depuis ils ont l'air plus gentils ensemble, je crois que ça va aller mieux maintenant.",
    );
  });

  it('ne nomme ni l’enfant, ni Pierre, ni Peter', () => {
    const texte = PARAGRAPHES.map((p) => p.texte.toLowerCase()).join(' ');
    for (const nom of ['pierre', 'peter', 'mathieu']) expect(texte).not.toContain(nom);
  });

  it('tient sur la feuille, avec les lettres de la police', () => {
    const lettres = new Set(FONT_CHARS);
    for (const l of MISE_EN_PAGE.lignes) {
      expect(l.texte.length, l.texte).toBeLessThanOrEqual(FEUILLE.colonnes);
      for (const ch of l.texte) expect(lettres.has(ch) || ch === ' ', `« ${ch} » dans « ${l.texte} »`).toBe(true);
    }
    // Chaque arrêt tient dans l'écran, son dessin compris.
    MISE_EN_PAGE.arrets.forEach((debut, i) => {
      const fin = MISE_EN_PAGE.arrets[i + 1] ?? MISE_EN_PAGE.signature + 2;
      expect(hautDeLigne(fin - debut)).toBeLessThan(H - 20);
    });
  });

  it('garde la date de la première lettre, et efface ses premiers mots', () => {
    expect(DATE.texte).toBe('JEUDI 25 DÉCEMBRE 1986');
    expect(VIEUX_MOTS[0].texte).toBe('À QUI TROUVERA CETTE BOUTEILLE,');
    expect(vieuxMots(0)).toBe(1);
    expect(vieuxMots(TEMPS.entree + TEMPS.vieux - 0.1)).toBe(1);
    expect(vieuxMots(ARRETS[0].ecrit)).toBe(0);
    // « Coucou Minou » s'écrit là où était « À qui trouvera cette bouteille ».
    expect(MISE_EN_PAGE.lignes[0].n).toBe(VIEUX_MOTS[0].n);
  });

  it('s’écrit lettre à lettre, arrêt par arrêt, sans jamais reculer', () => {
    expect(ARRETS.length).toBe(MISE_EN_PAGE.arrets.length);
    for (let i = 1; i < ARRETS.length; i++) expect(ARRETS[i].debut).toBe(ARRETS[i - 1].fin);
    const total = (t: number) => MISE_EN_PAGE.lignes.reduce((n, l) => n + lettresEcrites(l, t), 0);
    expect(total(ARRETS[0].ecrit)).toBe(0);
    let avant = 0;
    for (let t = 0; t <= DUREE_DE_LA_LETTRE; t += 0.1) {
      const n = total(t);
      expect(n).toBeGreaterThanOrEqual(avant);
      avant = n;
    }
    expect(avant).toBe(MISE_EN_PAGE.lignes.reduce((n, l) => n + l.texte.length, 0));
    // Rien d'un arrêt ne s'écrit avant que la feuille y soit arrivée.
    ARRETS.forEach((a, i) => {
      for (const l of MISE_EN_PAGE.lignes) if (MISE_EN_PAGE.arretDuParagraphe[l.paragraphe] === i) expect(lettresEcrites(l, a.ecrit)).toBe(0);
      expect(arretAuTemps(a.debut + 0.01)).toBe(i);
      // La première ligne de l'arrêt est en haut de l'écran, ou plus bas si la feuille finit : ses lignes restent à l'écran.
      expect(hautDeLaFeuille(a.ecrit)).toBe(hautAUnArret(i));
      const premiere = hautDeLaFeuille(a.ecrit) + hautDeLigne(MISE_EN_PAGE.arrets[i]);
      expect(premiere).toBeGreaterThanOrEqual(10);
      const derniere = Math.max(...MISE_EN_PAGE.lignes.filter((l) => MISE_EN_PAGE.arretDuParagraphe[l.paragraphe] === i).map((l) => l.n));
      expect(hautDeLaFeuille(a.ecrit) + hautDeLigne(derniere) + 12).toBeLessThan(190);
      // Le bas de la feuille reste sous les mains.
      expect(hautDeLaFeuille(a.ecrit) + HAUTEUR_DE_LA_FEUILLE).toBeGreaterThanOrEqual(240);
    });
  });

  it('trace ses deux dessins après leur paragraphe, dans leur boîte', () => {
    expect(MISE_EN_PAGE.dessins.map((d) => d.nom)).toEqual(['famille', 'glace']);
    for (const d of MISE_EN_PAGE.dessins) {
      const a = ARRETS[d.arret];
      expect(traceDuDessin(a.finDeLEcriture, d.arret)).toBe(0);
      expect(traceDuDessin(a.finDuDessin, d.arret)).toBe(1);
      for (const [x, y] of pointsDe(DESSINS[d.nom])) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(FEUILLE.largeur - 33 - 6);
        expect(y).toBeGreaterThanOrEqual(-5);
        expect(y).toBeLessThanOrEqual(LIGNES_PAR_DESSIN * FEUILLE.interligne - 3);
      }
    }
  });

  it('dure environ une minute, sort du blanc et y retourne', () => {
    expect(DUREE_DE_LA_LETTRE).toBeGreaterThan(45);
    expect(DUREE_DE_LA_LETTRE).toBeLessThan(75);
    expect(blanc(0)).toBe(1);
    expect(blanc(TEMPS.entree + 1)).toBe(0);
    expect(blanc(TEMPS_DE_LA_FIN.fin)).toBe(1);
  });

  it('un appui finit l’arrêt en cours, puis passe au suivant, jusqu’à la fin', () => {
    let t = 0;
    let appuis = 0;
    while (t < DUREE_DE_LA_LETTRE && appuis < 40) {
      const suivant = apresUnAppui(t);
      expect(suivant).toBeGreaterThan(t);
      t = suivant;
      appuis++;
    }
    expect(t).toBe(DUREE_DE_LA_LETTRE);
    expect(apresUnAppui(ARRETS[1].ecrit + 0.2)).toBe(ARRETS[1].finDuDessin);
  });

  it('se dessine : la feuille, l’encre bleue, puis la lumière', () => {
    const rendu = new RenduDeLaSecondeLettre();
    const image = (t: number) => {
      const rgba = new Uint8ClampedArray(W * H * 4);
      rendu.dessiner(t, rgba);
      return rgba;
    };
    const compte = (rgba: Uint8ClampedArray, r: number, g: number, b: number) => {
      let n = 0;
      for (let i = 0; i < rgba.length; i += 4) if (rgba[i] === r && rgba[i + 1] === g && rgba[i + 2] === b) n++;
      return n;
    };
    // L'encre (#26348a) : les vieux mots d'abord ; presque plus rien quand ils sont effacés ; puis les nouveaux.
    const vieux = compte(image(TEMPS.entree + 1), 0x26, 0x34, 0x8a);
    const efface = compte(image(ARRETS[0].ecrit), 0x26, 0x34, 0x8a);
    const ecrit = compte(image(ARRETS[0].finDeLEcriture + 1), 0x26, 0x34, 0x8a);
    expect(vieux).toBeGreaterThan(efface + 200);
    expect(ecrit).toBeGreaterThan(efface + 200);
    // Le papier est là (#f3ecd6), et à la fin tout est blanc.
    expect(compte(image(ARRETS[1].fin - 0.5), 0xf3, 0xec, 0xd6)).toBeGreaterThan(10000);
    expect(compte(image(DUREE_DE_LA_LETTRE), 255, 255, 255)).toBe(W * H);
    if (process.env.IMAGES) {
      for (const [nom, t] of [['a-vieux', TEMPS.entree + 1], ['b-efface', TEMPS.entree + TEMPS.vieux + 1.6], ['c-coucou', ARRETS[0].fin - 0.3], ['d-famille', ARRETS[1].fin - 0.3], ['e-glace', ARRETS[2].fin - 0.3], ['f-depuis', ARRETS[3].fin - 0.3], ['g-baisse', TEMPS_DE_LA_FIN.baisse + 1.6]] as const) {
        writeFileSync(`${process.env.IMAGES}/${nom}.rgba`, image(t));
      }
    }
  });
});
