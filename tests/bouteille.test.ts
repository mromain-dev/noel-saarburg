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
import { NOMS_DE_PETER, NOMS_DES_OBJETS, lutinsDeLaBouteille } from '../src/bouteille/images';
import { ARRET, DEPART, TEMPS_QUAI, TROUEE, peterAuQuai } from '../src/bouteille/peter';
import { RenduDeLaBouteille, poseDeLaBouteille } from '../src/bouteille/rendu';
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
const paletteObjets = json('../assets/bouteille/objets.palette.json').palette;
const png = (chemin: string) => PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
const lutins = lutinsDeLaBouteille(
  (nom) => {
    const p = png(`../assets/bouteille/${nom}.png`);
    return { rgba: p.data, largeur: p.width, hauteur: p.height };
  },
  paletteObjets,
  paletteMarche,
  true,
);

describe('la séquence de la bouteille', () => {
  it('enchaîne quatre plans : la rivière, le quai, la main, la lettre', () => {
    expect(PLANS.map((p) => p.nom)).toEqual(['riviere', 'quai', 'main', 'lettre']);
    expect(plan(1).nom).toBe('riviere');
    expect(plan(DEBUTS.quai + 1).nom).toBe('quai');
    expect(plan(DEBUTS.main + 1).nom).toBe('main');
    expect(plan(DEBUTS.lettre + 1).nom).toBe('lettre');
    expect(DUREE_BOUTEILLE).toBeGreaterThan(45);
    expect(DUREE_BOUTEILLE).toBeLessThan(70);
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

  it('Peter part du pont, s’arrête en haut des marches, pose son sapin et s’accroupit, puis on coupe', () => {
    expect(DEPART).toBeLessThan(236);
    expect(peterAuQuai(0)).toMatchObject({ x: DEPART, pose: 'marche', sapinPlante: false });
    expect(peterAuQuai(TEMPS_QUAI.finDeLaMarche).x).toBe(ARRET);
    expect(ARRET).toBeLessThan(TROUEE[0]);
    // Les poses, dans l'ordre : la marche, l'arrêt, le regard vers l'eau, le sapin posé, les mains vides, accroupi.
    const poses: string[] = [];
    for (let tau = 0; tau < TEMPS_QUAI.fin; tau += 0.05) {
      const p = peterAuQuai(tau).pose;
      if (poses[poses.length - 1] !== p) poses.push(p);
    }
    expect(poses).toEqual(['marche', 'arret', 'regarde', 'pose', 'baisse', 'accroupi']);
    expect(peterAuQuai(TEMPS_QUAI.plante - 0.01).sapinPlante).toBe(false);
    expect(peterAuQuai(TEMPS_QUAI.plante).sapinPlante).toBe(true);
    // Le plan large reste court : on coupe sur la main dès qu'il s'accroupit.
    expect(TEMPS_QUAI.fin).toBeLessThan(10);
  });

  it('plante le sapin devant Peter, entre lui et les marches', () => {
    const pose = lutins['peter-pose'].points;
    const sapin = ARRET + pose.sapin[0] - pose.pieds[0];
    expect(sapin).toBeGreaterThan(ARRET);
    expect(sapin).toBeLessThan(TROUEE[0]);
  });
});

describe('les images qui bougent', () => {
  it('sont toutes là, dans la palette de leur écran, avec leurs points', () => {
    for (const nom of [...NOMS_DES_OBJETS, ...NOMS_DE_PETER]) expect(lutins[nom].image.largeur, nom).toBeGreaterThan(0);
    for (const nom of NOMS_DES_OBJETS.filter((n) => n.startsWith('bouteille'))) {
      for (const point of ['centre', 'goulot', 'fond', 'eclat']) expect(lutins[nom].points[point], `${nom} ${point}`).toBeDefined();
    }
    for (const nom of ['main-1', 'main-2', 'main-3'] as const) expect(lutins[nom].points.prise).toBeDefined();
    expect(lutins['main-lettre'].points.bord).toBeDefined();
    for (const nom of NOMS_DE_PETER.filter((n) => n !== 'sapin-plante')) expect(lutins[nom].points.pieds, nom).toBeDefined();
    expect(paletteObjets.length).toBeLessThanOrEqual(48);
  });

  it('a Peter à la taille du porteur de la marche', () => {
    for (const nom of NOMS_DE_PETER.filter((n) => n.startsWith('peter-') && n !== 'peter-accroupi' && n !== 'peter-pose')) {
      expect(lutins[nom].image.hauteur, nom).toBeGreaterThanOrEqual(32);
      expect(lutins[nom].image.hauteur, nom).toBeLessThanOrEqual(35);
    }
  });

  it('penche la bouteille selon l’angle : elle tangue, puis se redresse quand la main la lève', () => {
    expect(poseDeLaBouteille(0)).toBe('bouteille');
    expect(poseDeLaBouteille(3.2)).toBe('bouteille-p4');
    expect(poseDeLaBouteille(-1.2)).toBe('bouteille-m2');
    expect(poseDeLaBouteille(-78)).toBe('bouteille-m78');
    // Redressée, elle est plus haute que large, le goulot en haut.
    const debout = lutins['bouteille-m78'];
    expect(debout.image.hauteur).toBeGreaterThan(debout.image.largeur);
    expect(debout.points.goulot[1]).toBeLessThan(debout.points.fond[1]);
  });
});

describe('la lettre', () => {
  it('est datée du 25 décembre 1986 et ne donne aucun prénom', () => {
    expect(DATE_DE_LA_LETTRE).toBe('Jeudi 25 décembre 1986');
    const texte = PARAGRAPHES.map((p) => p.texte).join(' ');
    expect(texte).not.toMatch(/Pierre|Peter/i);
    expect(texte).toMatch(/grand-père/);
    expect(texte).toMatch(/ombres méchantes/);
    // L'enfant ne sait plus où il est : il dit seulement ce qu'il voit de sa fenêtre.
    expect(texte).toMatch(/Je ne sais plus où je suis/);
    expect(texte).toMatch(/cascade/);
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
    expect(MISE_EN_PAGE.dessins.map((d) => d.nom)).toEqual(['chalet', 'ombres', 'bouteille', 'fenetre']);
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
  const rendu = new RenduDeLaBouteille(ecran, new RenduDeLaMarche(images, paletteMarche), lutins);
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
    const temps = [1, 5, DEBUTS.quai + 2, DEBUTS.quai + TEMPS_QUAI.pose + 0.3, DEBUTS.quai + TEMPS_QUAI.accroupi + 0.5, DEBUTS.main + 2, DEBUTS.main + 3.4, DEBUTS.lettre + 1];
    for (const d of DEBUTS_DES_ARRETS) temps.push(DEBUTS.lettre + d + 5);
    temps.push(DEBUTS.lettre + TEMPS_LETTRE.baisse + 1.5, DEBUTS.lettre + TEMPS_LETTRE.cascade + 2, DUREE_BOUTEILLE - 0.5);
    for (const t of temps) {
      const sortie = dessiner(t);
      expect(maxCouleursParLigne(sortie, W, H), `t = ${t}`).toBeLessThanOrEqual(COULEURS_MAX);
      for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
      for (let i = 3; i < sortie.length; i += 4) expect(sortie[i]).toBe(255);
    }
  }, LONG);

  it('montre la bouteille sur l’eau, puis la lettre et son encre bleue, puis le noir', () => {
    const couleurs = (t: number) => toutesLesCouleurs(dessiner(t), W, H);
    // Des couleurs de la bouteille, que la rivière n'a pas.
    const deLaBouteille = [...couleurs(3.5)].filter((c) => paletteObjets.includes(c) && !paletteRiviere.includes(c));
    expect(deLaBouteille.length).toBeGreaterThan(8);
    expect(couleurs(DEBUTS.lettre + DEBUTS_DES_ARRETS[1] + 6).has('#26348a')).toBe(true);
    expect(couleurs(DUREE_BOUTEILLE - 0.01)).toEqual(new Set(['#000000']));
  }, LONG);

  it('se dessine pareil par les chemins rapides (un mot de 32 bits par pixel) et par le chemin lent, octet par octet', () => {
    // Un tampon qui ne commence pas sur un mot : le chemin lent. L'eau et sa brume, puis la lettre qui se déroule, se lit, montre sa tache.
    for (const t of [1.3, DEBUTS.main + 2, ...[0.8, 6, 21, 33, 44].map((tau) => DEBUTS.lettre + tau)]) {
      const lent = new Uint8Array(new ArrayBuffer(W * H * 4 + 1), 1);
      rendu.dessiner(t, lent);
      expect(Buffer.compare(lent, dessiner(t)), `t = ${t}`).toBe(0);
    }
  }, LONG);
});
