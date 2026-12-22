import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { encodePatterns } from '../src/audio/mod/format';
import { themeDuStudio } from '../src/music/studio';
import { CHOCS, T_ECLAT, VOL, ambianceA, cameraA, lettreA, planA, vitesseA } from '../src/titre3d/choregraphie';
import { AIDE, INVITE, ecriteaux, placeDeLImage } from '../src/titre3d/ecriteaux';
import { trier } from '../src/titre3d/mode';
import { LENTEUR, type MoteurDuTitre, choixDuTitre, ouvrirLeTitre } from '../src/titre3d/dansLeJeu';
import { H, W } from '../src/config';
import { desserrer, desserrerLesMotifs, serrer, serrerLesMotifs } from '../src/titre3d/compacte';
import { CHAMP, DEMI_EPAISSEUR, PAR_POINT, PLACES, champDeDistance, maillage, neigePosee } from '../src/titre3d/glyphes';
import partition from '../src/titre3d/partition.json';
import { Qualite } from '../src/titre3d/qualite';
// @ts-expect-error : un script sans types.
import { PAGES, POIDS_MAX, page, serrerLeShader, trierLeShader } from '../scripts/titre-3d.mjs';

describe('les lettres en relief', () => {
  it('écrivent INFINITE MEGA STARS', () => {
    expect(PLACES.map((p) => p.lettre).join('')).toBe('INFINITEMEGASTARS');
    expect(PLACES).toHaveLength(CHOCS.length);
  });

  it('forment un volume fermé, sans trou par où voir l’intérieur', () => {
    const { points, indices } = maillage();
    expect(points.every(Number.isFinite)).toBe(true);
    const lieu = (i: number) => [points[i * PAR_POINT + 6], ...points.slice(i * PAR_POINT, i * PAR_POINT + 3)].map((v) => Math.round(v * 1e4)).join();
    const aretes = new Map<string, number>();
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => lieu(indices[i + k]));
      if (a === b || b === c || c === a) continue;
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        const cle = p < q ? `${p}|${q}` : `${q}|${p}`;
        aretes.set(cle, (aretes.get(cle) ?? 0) + (p < q ? 1 : -1));
      }
    }
    // Chaque arête est parcourue autant de fois dans un sens que dans l'autre.
    expect([...aretes.values()].filter((n) => n !== 0)).toHaveLength(0);
  });

  it('ont des normales droites et la bonne épaisseur', () => {
    const { points } = maillage();
    let fond = 0;
    for (let i = 0; i < points.length; i += PAR_POINT) {
      expect(Math.abs(Math.hypot(points[i + 3], points[i + 4], points[i + 5]) - 1)).toBeLessThan(0.02);
      fond = Math.max(fond, Math.abs(points[i + 2]));
    }
    expect(fond).toBeCloseTo(DEMI_EPAISSEUR, 5);
  });

  it('le champ de distance dit où est le métal, et de quelle lettre', () => {
    const champ = champDeDistance();
    const lire = (x: number, y: number) => {
      const i = Math.floor(((x / CHAMP.demiX) * 0.5 + 0.5) * CHAMP.largeur);
      const j = Math.floor(((y / CHAMP.demiY) * 0.5 + 0.5) * CHAMP.hauteur);
      return champ.slice((j * CHAMP.largeur + i) * 2, (j * CHAMP.largeur + i) * 2 + 2);
    };
    PLACES.forEach((p, i) => {
      if (p.lettre !== 'I') return;
      const [d, qui] = lire(p.x, p.y);
      expect(d).toBeCloseTo(-p.largeur / 2, 1);
      expect(qui).toBe(i);
    });
    expect(lire(-3.3, -2.3)[0]).toBeGreaterThan(0.5);
  });

  it('la neige se pose sur les bords qui regardent le ciel', () => {
    const { points, indices } = neigePosee();
    expect(points.every(Number.isFinite)).toBe(true);
    expect(Math.max(...indices)).toBeLessThan(points.length / 7);
    for (let i = 0; i < points.length; i += 7) expect(points[i + 5]).toBeGreaterThan(0);
    expect(new Set(points.filter((_, i) => i % 7 === 6)).size).toBe(PLACES.length);
  });
});

describe('la chorégraphie', () => {
  it('chaque lettre touche la barrière à l’instant de son coup, sans saut', () => {
    CHOCS.forEach((c, i) => {
      expect(lettreA(i, c - VOL - 0.01).visible).toBe(false);
      const [avant, apres] = [lettreA(i, c - 1e-4), lettreA(i, c + 1e-4)];
      for (const [k, v] of [[3, PLACES[i].x], [7, PLACES[i].y], [11, 0]]) {
        expect(Math.abs(avant.matrice[k] - v)).toBeLessThan(0.02);
        expect(Math.abs(apres.matrice[k] - v)).toBeLessThan(0.02);
      }
      expect(avant.arrivee).toBe(0);
      expect(apres.arrivee).toBe(1);
    });
  });

  it('à la fin, tout est droit, à sa place, et froid', () => {
    PLACES.forEach((p, i) => {
      const { matrice: m, chaleur } = lettreA(i, 18);
      [1, 0, 0, p.x, 0, 1, 0, p.y, 0, 0, 1, 0].forEach((v, k) => expect(m[k]).toBeCloseTo(v, 2));
      expect(chaleur).toBeLessThan(0.01);
    });
  });

  it('la caméra avance sans à-coup, et reste d’aplomb', () => {
    let avant = planA(0);
    for (let t = 1 / 60; t < 30; t += 1 / 60) {
      const ici = planA(t);
      // Moins de deux degrés et d'un dixième d'unité par image.
      ici.forEach((v, k) => expect(Math.abs(v - avant[k])).toBeLessThan(k > 4 ? 2 : 0.1));
      avant = ici;
    }
    for (const t of [0, 1.2, 2.3, 7, 11.43, 20]) {
      const { droite, haut, avant: devant } = cameraA(t, 0.46);
      const point = (a: number[], b: number[]) => a.reduce((s, v, k) => s + v * b[k], 0);
      for (const v of [droite, haut, devant]) expect(point(v, v)).toBeCloseTo(1, 6);
      for (const [a, b] of [[droite, haut], [haut, devant], [devant, droite]]) expect(point(a, b)).toBeCloseTo(0, 6);
    }
  });

  it('à la pose, le logo entier tient dans l’écran, debout comme couché', () => {
    for (const rapport of [393 / 852, 852 / 393, 1, 16 / 9]) {
      for (const t of [14, 18.4, 25, 40]) {
        const c = cameraA(t, rapport);
        for (const [x, y] of [[-3.05, 1.8], [3.05, 1.8], [-3.05, -1.8], [3.05, -1.8]]) {
          const d = [x, y, 0].map((v, k) => v - c.place[k]);
          const sur = (a: number[]) => a.reduce((s, v, k) => s + v * d[k], 0);
          const z = sur(c.avant);
          expect(Math.abs(sur(c.droite) / z / c.tx)).toBeLessThan(1);
          expect(Math.abs(sur(c.haut) / z / c.ty)).toBeLessThan(1);
        }
      }
    }
  });

  it('le réglage « réduire les animations » retire la secousse, le flou et presque tout l’éclair', () => {
    const t = T_ECLAT + 0.05;
    expect(ambianceA(t, true).flou).toBe(0);
    expect(ambianceA(t, true).eclair).toBeLessThan(ambianceA(t).eclair * 0.2);
    expect(cameraA(t, 1, [0, 0], true).place).not.toEqual(cameraA(t, 1).place);
    expect(vitesseA(1.2)).toBeGreaterThan(vitesseA(5) * 5);
  });
});

describe('la fluidité', () => {
  const jouer = (q: Qualite, ecart: number, travail: number, n = 400) => {
    for (let i = 0; i < n; i++) {
      q.mesurer(travail);
      q.image(ecart);
    }
    return q.echelle;
  };
  it('garde la plus belle image tant que la puce tient', () => {
    expect(jouer(new Qualite(), 16.7, 9)).toBe(Qualite.ECHELLES[0]);
  });
  it('allège la scène quand la puce déborde, jusqu’au dernier cran', () => {
    expect(jouer(new Qualite(), 33, 30, 60)).toBe(Qualite.ECHELLES[1]);
    expect(jouer(new Qualite(), 33, 30)).toBe(Qualite.ECHELLES.at(-1));
  });
  it('ne confond pas le mode économie d’énergie, bridé à trente images, avec une puce débordée', () => {
    expect(jouer(new Qualite(), 33.3, 8)).toBe(Qualite.ECHELLES[0]);
  });
  it('part au bon cran après l’échauffement', () => {
    const q = new Qualite();
    expect(q.etalonner(9)).toBe(false);
    expect(q.etalonner(20)).toBe(true);
    expect(q.echelle).toBe(Qualite.ECHELLES[1]);
    expect(q.etalonner(300)).toBe(true);
    expect(q.echelle).toBe(Qualite.ECHELLES.at(-1));
    expect(q.etalonner(300)).toBe(false);
  });
});

describe('la musique rangée dans la page', () => {
  it('un son serré en quatre bits revient presque pareil', () => {
    const son = Float32Array.from({ length: 4000 }, (_, i) => 90 * Math.sin(i * 0.05) * Math.exp(-i / 3000) + 12 * Math.sin(i * 0.31));
    const relu = desserrer(serrer(son), son.length);
    const [signal, bruit] = son.reduce(([a, b], v, i) => [a + v * v, b + (v - relu[i]) ** 2], [0, 0]);
    expect(10 * Math.log10(signal / bruit)).toBeGreaterThan(20);
  });
  it('est le thème du studio, note pour note (sinon : node --no-warnings scripts/titre-3d-musique.ts)', () => {
    const theme = themeDuStudio();
    const motifs = encodePatterns(theme);
    expect(desserrerLesMotifs(serrerLesMotifs(motifs), motifs.length / 1024)).toEqual(motifs);
    const relus = desserrerLesMotifs(inflateRawSync(Buffer.from(partition.motifs, 'base64')), partition.nombre);
    expect(Buffer.compare(Buffer.from(relus), Buffer.from(motifs))).toBe(0);
    expect(partition.ordre).toEqual(theme.order);
    expect(partition.reprise).toBe(theme.restart);
    expect(partition.sons.map((s) => [s.nom, s.volume])).toEqual(theme.samples.map((s) => [s.name, s.volume]));
  });
});

describe('la page livrée', () => {
  it('les shaders se serrent sans perdre un mot', () => {
    expect(serrerLeShader('fn f(a: f32) -> f32 { // un mot\n  return a * 2. ;\n}')).toBe('fn f(a:f32)->f32{return a*2.;}');
  });
  it.each(PAGES as string[])('%s tient dans cent kilo-octets, sans rien d’autre à charger', async (nom) => {
    const html: string = await page(nom);
    expect(Buffer.byteLength(html)).toBeLessThanOrEqual(POIDS_MAX);
    expect(html).not.toMatch(/<script[^>]+src=|<link|@import|url\(/);
    // Chaque page n'emporte que son code : les mots en pixels ne sont que dans l'une.
    expect(html.includes(INVITE)).toBe(nom === 'titre-pixel');
    expect(html).not.toMatch(/__PIXEL__|\/\/\[(pixel|lisse)/);
  }, 60_000);
});

describe('la version en gros pixels', () => {
  const shaders = ['commun', 'calcul', 'espace', 'objets', 'image'].map((nom) => readFileSync(`src/titre3d/${nom}.wgsl`, 'utf8'));

  it('chaque page garde ses morceaux de shader, et aucun repère', () => {
    const code = 'a\n//[pixel\nb\n//]\n//[lisse\nc\n//]\nd\n';
    expect([trier(code, true), trier(code, false)]).toEqual(['a\nb\nd\n', 'a\nc\nd\n']);
    for (const s of shaders) {
      for (const pixel of [true, false]) {
        const trie = trier(s, pixel);
        expect(trie).not.toMatch(/\/\/[[\]]/);
        // Le même tri à la fabrication, et des accolades qui se ferment.
        expect(trierLeShader(s, pixel)).toBe(trie);
        expect(trie.split('{').length).toBe(trie.split('}').length);
      }
    }
  });

  it('agrandit l’image par un nombre entier, au milieu de l’écran', () => {
    // Un iPhone 16 couché, puis debout ; un écran d'ordinateur ; une fenêtre trop petite.
    expect(placeDeLImage(2556, 1179)).toEqual([366, 77, 1824, 1024]);
    expect(placeDeLImage(1179, 2556)).toEqual([133, 1022, 912, 512]);
    expect(placeDeLImage(1920, 1080)).toEqual([48, 28, 1824, 1024]);
    expect(placeDeLImage(600, 300)).toEqual([33, 0, 534, 300]);
  });

  it('écrit l’invite et l’aide dans l’image, sans couper une lettre', () => {
    const image = ecriteaux();
    expect(image).toHaveLength(W * H * 2);
    [INVITE, AIDE].forEach((mots, k) => {
      const xs: number[] = [];
      const ys: number[] = [];
      for (let i = k; i < image.length; i += 2) {
        if (!image[i]) continue;
        xs.push(((i - k) / 2) % W);
        ys.push(Math.floor((i - k) / 2 / W));
      }
      // Une place pour l'ombre d'un pixel, à droite et en dessous.
      expect(Math.max(...ys)).toBeLessThan(H - 1);
      expect(Math.min(...ys)).toBeGreaterThan(230);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(mots.length * 6);
      expect(Math.abs(Math.min(...xs) + Math.max(...xs) - W)).toBeLessThan(6);
    });
  });
});

describe('la séquence en pixels dans le jeu', () => {
  /** Un faux moteur : les durées qu'il mesurera, l'une après l'autre. */
  const faux = (durees: number[], simulee = false) => {
    const vu = { mesures: 0, detruit: false, t: [] as number[] };
    let reprendre = () => {};
    const lost = new Promise<void>((ok) => (reprendre = ok));
    const moteur: MoteurDuTitre = {
      simulee,
      device: { lost, destroy: () => (vu.detruit = true) },
      echauffer: async () => durees[Math.min(vu.mesures++, durees.length - 1)],
      recommencer: (t) => vu.t.push(t),
      avancer: () => {},
    };
    return { vu, reprendre: () => reprendre(), ouvrir: async () => ({ moteur, image: {} as CanvasImageSource }) };
  };

  it('joue sur une puce rapide, même si le chargement du jeu fausse les premières mesures', async () => {
    const f = faux([60, 35, 4]);
    expect(await ouvrirLeTitre(f.ouvrir)).not.toBeNull();
    expect(f.vu).toEqual({ mesures: 3, detruit: false, t: [-1] });
  });

  it('laisse la place à la séquence peinte sur une puce lente ou simulée, et rend la puce', async () => {
    const lente = faux([LENTEUR + 1]);
    expect(await ouvrirLeTitre(lente.ouvrir)).toBeNull();
    expect(lente.vu.detruit).toBe(true);
    const simulee = faux([1], true);
    expect(await ouvrirLeTitre(simulee.ouvrir)).toBeNull();
    expect(simulee.vu).toMatchObject({ mesures: 0, detruit: true });
    // Sauf si l'adresse la demande.
    expect(await ouvrirLeTitre(faux([500], true).ouvrir, true)).not.toBeNull();
  });

  it('laisse la place aussi quand l’ouverture échoue, et dit quand la puce est reprise', async () => {
    expect(await ouvrirLeTitre(() => Promise.reject(new Error('WebGPU absent')))).toBeNull();
    const f = faux([4]);
    const titre = await ouvrirLeTitre(f.ouvrir);
    expect(titre!.perdu).toBe(false);
    f.reprendre();
    await Promise.resolve();
    expect(titre!.perdu).toBe(true);
  });

  it('rend la main à la séquence peinte si le moteur lève une exception, au lieu de figer le jeu', async () => {
    const f = faux([4]);
    const casse = async () => {
      const { moteur, image } = await f.ouvrir();
      return { moteur: { ...moteur, avancer: () => { throw new Error('essai'); } }, image };
    };
    const titre = await ouvrirLeTitre(casse);
    expect(titre!.perdu).toBe(false);
    expect(() => titre!.dessiner(1, 0.02)).not.toThrow();
    expect(titre!.perdu).toBe(true);
  });

  it('se choisit dans l’adresse', () => {
    expect(['?titre=peint', '?test&titre=pixels', '', '?titre=x'].map(choixDuTitre)).toEqual(['peint', 'pixels', 'auto', 'auto']);
  });

  it('n’écrit pas l’aide de la page dans le jeu', () => {
    const [avec, sans] = [ecriteaux(), ecriteaux(false)];
    const compter = (image: Uint8Array, k: number) => image.filter((v, i) => i % 2 === k && v > 0).length;
    expect(compter(sans, 0)).toBe(compter(avec, 0));
    expect(compter(avec, 1)).toBeGreaterThan(0);
    expect(compter(sans, 1)).toBe(0);
  });
});
