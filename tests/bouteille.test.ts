import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { EcranAnime, indexer } from '../src/gfx/cycle';
import { estCouleurAmiga } from '../src/gfx/palette';
import { CYCLES_DES_IMAGES } from '../src/marche/decor';
import { type Images, RenduDeLaMarche } from '../src/marche/rendu';
import { NOMS_D_IMAGES } from '../src/marche/rue';
import { cyclesDeLaRiviere } from '../src/bouteille/cycles';
import { DATE_DE_LA_LETTRE, DESSINS, FEUILLE, PARAGRAPHES, hautDeLigne } from '../src/bouteille/lettre';
import { HANCHE, MARCHES, TEMPS_QUAI, peterAuQuai } from '../src/bouteille/peter';
import { RenduDeLaBouteille } from '../src/bouteille/rendu';
import {
  DEBUTS,
  DEBUTS_DES_ARRETS,
  DUREE_BOUTEILLE,
  MISE_EN_PAGE,
  PLANS,
  TEMPS_LETTRE,
  apresUnAppui,
  deroule,
  hautDeLaFeuille,
  plan,
  traceDuDessin,
} from '../src/bouteille/sequence';
import { LONG, maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const json = (chemin: string) => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8')) as { palette: string[] };
const paletteMarche = json('../assets/marche/marche.palette.json').palette;
const paletteRiviere = json('../assets/bouteille/riviere.palette.json').palette;
const png = (chemin: string) => PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));

describe('la séquence de la bouteille', () => {
  it('enchaîne quatre plans : la rivière, le quai, la main, la lettre', () => {
    expect(PLANS.map((p) => p.nom)).toEqual(['riviere', 'quai', 'main', 'lettre']);
    expect(plan(1).nom).toBe('riviere');
    expect(plan(DEBUTS.quai + 1).nom).toBe('quai');
    expect(plan(DEBUTS.main + 1).nom).toBe('main');
    expect(plan(DEBUTS.lettre + 1).nom).toBe('lettre');
    expect(DUREE_BOUTEILLE).toBeGreaterThan(60);
    expect(DUREE_BOUTEILLE).toBeLessThan(120);
  });

  it('avance à chaque appui, d’un plan puis d’un arrêt de lecture à l’autre, jusqu’à la fin', () => {
    let t = 0;
    const vus: number[] = [];
    while (t < DUREE_BOUTEILLE) {
      const suivant = apresUnAppui(t);
      expect(suivant).toBeGreaterThan(t);
      vus.push(suivant);
      t = suivant;
    }
    expect(vus.slice(0, 3)).toEqual([DEBUTS.quai, DEBUTS.main, DEBUTS.lettre]);
    for (const d of DEBUTS_DES_ARRETS) expect(vus).toContain(DEBUTS.lettre + d);
    expect(t).toBe(DUREE_BOUTEILLE);
  });

  it('Peter part du pont, plante son sapin derrière lui et descend les marches jusqu’au bord de l’eau', () => {
    const debut = peterAuQuai(0);
    expect(debut.x).toBeLessThan(236);
    expect(debut.y + HANCHE).toBeCloseTo(210, 0);
    expect(peterAuQuai(1).sapin.versLeSol).toBe(0);
    expect(peterAuQuai(TEMPS_QUAI.lache + 0.1).sapin.versLeSol).toBe(1);
    const fin = peterAuQuai(TEMPS_QUAI.fin);
    expect(fin.x).toBeGreaterThanOrEqual(MARCHES[2].x);
    expect(fin.angles.corps).toBeGreaterThan(20);
  });
});

describe('la lettre', () => {
  it('est datée du 25 décembre 1986 et ne donne aucun prénom', () => {
    expect(DATE_DE_LA_LETTRE).toBe('Jeudi 25 décembre 1986');
    const texte = PARAGRAPHES.map((p) => p.texte).join(' ');
    expect(texte).not.toMatch(/Pierre|Peter/i);
    expect(texte).toMatch(/grand-père/);
    expect(texte).toMatch(/devant la cascade/);
  });

  it('tient dans la largeur de la feuille, sur les lignes du cahier', () => {
    for (const l of MISE_EN_PAGE.lignes) {
      expect(l.texte.length).toBeLessThanOrEqual(FEUILLE.colonnes);
      expect(l.x + l.texte.length * 6).toBeLessThanOrEqual(FEUILLE.largeur - 8);
    }
    // Pas deux lignes au même endroit, ni un dessin sur une ligne écrite.
    const occupees = new Set(MISE_EN_PAGE.lignes.map((l) => l.n));
    expect(occupees.size).toBe(MISE_EN_PAGE.lignes.length);
    for (const d of MISE_EN_PAGE.dessins) for (let k = 0; k < 5; k++) expect(occupees.has(d.n + k)).toBe(false);
  });

  it('a quatre dessins, chacun tracé pendant la lecture de son paragraphe', () => {
    expect(MISE_EN_PAGE.dessins.map((d) => d.nom)).toEqual(['chalet', 'mechants', 'bouteille', 'maison']);
    for (const d of MISE_EN_PAGE.dessins) {
      expect(DESSINS[d.nom].length).toBeGreaterThan(5);
      const debut = DEBUTS_DES_ARRETS[d.arret];
      expect(traceDuDessin(debut - 0.1, d.arret)).toBe(0);
      expect(traceDuDessin(debut + 9, d.arret)).toBe(1);
    }
  });

  it('se déroule, puis glisse d’un arrêt à l’autre : chaque arrêt met sa première ligne en haut de l’écran', () => {
    expect(deroule(0)).toBeLessThan(40);
    expect(deroule(DEBUTS_DES_ARRETS[0])).toBe(Infinity);
    MISE_EN_PAGE.arrets.forEach((n, i) => {
      expect(hautDeLaFeuille(DEBUTS_DES_ARRETS[i] + 3) + hautDeLigne(n)).toBe(14);
    });
  });
});

describe('l’image de la séquence', () => {
  const riviere = png('../assets/bouteille/riviere.png');
  const image = indexer(riviere.data, riviere.width, riviere.height, paletteRiviere);
  const images = Object.fromEntries(
    NOMS_D_IMAGES.map((nom) => {
      const p = png(`../assets/marche/${nom}.png`);
      return [nom, new EcranAnime(indexer(p.data, p.width, p.height, paletteMarche), CYCLES_DES_IMAGES[nom] ?? [])];
    }),
  ) as Images;
  const ecran = new EcranAnime(image, cyclesDeLaRiviere(image));
  const rendu = new RenduDeLaBouteille(ecran, new RenduDeLaMarche(images, paletteMarche));
  const dessiner = (t: number) => {
    const sortie = new Uint8Array(W * H * 4);
    rendu.dessiner(t, sortie);
    return sortie;
  };

  it('a une cascade qui coule, par cycle de couleurs', () => {
    expect([...ecran.cycleDuPixel].filter((k) => k >= 0).length).toBeGreaterThan(100);
    expect(ecran.paletteEtendue.length).toBeLessThan(COULEURS_MAX);
  });

  it('garde au plus 256 couleurs par ligne, toutes de l’AGA, et couvre tout l’écran', () => {
    const temps = [1, 5, DEBUTS.quai + 2, DEBUTS.quai + 9, DEBUTS.quai + 14, DEBUTS.main + 2, DEBUTS.main + 3.4, DEBUTS.lettre + 1];
    for (const d of DEBUTS_DES_ARRETS) temps.push(DEBUTS.lettre + d + 5);
    temps.push(DEBUTS.lettre + TEMPS_LETTRE.baisse + 1.5, DEBUTS.lettre + TEMPS_LETTRE.cascade + 2, DUREE_BOUTEILLE - 0.5);
    for (const t of temps) {
      const sortie = dessiner(t);
      expect(maxCouleursParLigne(sortie, W, H), `t = ${t}`).toBeLessThanOrEqual(COULEURS_MAX);
      for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
      for (let i = 3; i < sortie.length; i += 4) expect(sortie[i]).toBe(255);
    }
  }, LONG);

  it('montre la bouteille verte sur l’eau, puis la lettre et son encre bleue, puis le noir', () => {
    const couleurs = (t: number) => toutesLesCouleurs(dessiner(t), W, H);
    expect(couleurs(5).has('#1d5a44')).toBe(true);
    expect(couleurs(DEBUTS.lettre + DEBUTS_DES_ARRETS[1] + 6).has('#26348a')).toBe(true);
    expect(couleurs(DUREE_BOUTEILLE - 0.01)).toEqual(new Set(['#000000']));
  }, LONG);
});
