import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { DUREE_DES_GRELOTS, FREQUENCE_DES_GRELOTS, SECOUSSES, coupureDesGrelots, secousse } from '../src/audio/grelots';
import { COULEURS_MAX, H, W } from '../src/config';
import { indexer } from '../src/gfx/cycle';
import { DECOR } from '../src/titre/decorDuJeu';
import { TEMPS_DE_L_ECLAT } from '../src/titre/lettres';
import { DUREE_DU_JINGLE, LIGNE } from '../src/titre/minutage';
import { Polygones } from '../src/titre/polygones';
import { RenduDuTitre } from '../src/titre/rendu';
import { Chemin, PAR_FORME, Plateau, composer, hasardDe, lieuDe, poserVers } from '../src/titre3d/decor';
import { Atelier, PAR_POINT, type V3 } from '../src/titre3d/formes';
import { DEPART, LE_TRAINEAU, PASSAGE, PERIODE, grelots, passageA } from '../src/titre3d/traineau';
import { maxCouleursParLigne } from './couleurs';

/** Le décor de la séquence titre (docs/titre.md, « Le décor de chaque jeu ») : les outils communs, puis le traîneau. */

const json = <T>(chemin: string) => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8')) as T;
const png = (chemin: string) => PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
const DEMI_LOGO = [3.05, 1.8] as const;

describe('les formes', () => {
  it('ont des normales droites, des matières connues, et des triangles sans trou de numéro', () => {
    for (const { forme } of LE_TRAINEAU.formes) {
      const n = forme.points.length / PAR_POINT;
      expect(forme.indices.length % 3).toBe(0);
      for (const i of forme.indices) expect(i).toBeLessThan(n);
      for (let i = 0; i < n; i++) {
        const [, , , x, y, z, m] = forme.points.slice(i * PAR_POINT, (i + 1) * PAR_POINT);
        expect(Math.hypot(x, y, z)).toBeCloseTo(1, 3);
        expect(LE_TRAINEAU.matieres[m]).toBeDefined();
      }
    }
  });

  it('un tube et une boule regardent dehors', () => {
    const f = new Atelier().boule(0, [2, 3, 4], 1, 8).finir();
    for (let i = 0; i < f.points.length; i += PAR_POINT) {
      const [x, y, z, nx, ny, nz] = f.points.slice(i, i + 6);
      expect((x - 2) * nx + (y - 3) * ny + (z - 4) * nz).toBeGreaterThan(0.8);
    }
  });
});

describe('les outils du décor', () => {
  it('posent un objet : son avant regarde où il va, son haut reste en haut', () => {
    const m = poserVers([1, 2, 3], [0, 0, -5], [0, 1, 0], 2);
    const attendu = (p: V3, q: V3) => lieuDe(m, p).forEach((v, k) => expect(v).toBeCloseTo(q[k], 6));
    attendu([0, 0, 0], [1, 2, 3]);
    attendu([1, 0, 0], [1, 2, 1]);
    attendu([0, 1, 0], [1, 4, 3]);
    // Poser dans un repère déjà posé revient à poser deux fois.
    const b = poserVers([0.5, 0, 0], [0, 1, 0], [0, 0, 1]);
    const [p, q] = [lieuDe(composer(m, b), [1, 2, 3]), lieuDe(m, lieuDe(b, [1, 2, 3]))];
    p.forEach((v, k) => expect(v).toBeCloseTo(q[k], 6));
  });

  it('suivent un chemin à la distance, sans à-coup, et tout droit au-delà des bouts', () => {
    const c = new Chemin([[0, 0, 0, 0], [1, 1, 0, 0], [2, 4, 0, 0]]);
    expect(c.longueur).toBeCloseTo(4, 3);
    for (const d of [0, 0.5, 1, 2.7, 4]) expect(c.aLaDistance(d)[0]).toBeCloseTo(d, 2);
    expect(c.aLaDistance(-2)[0]).toBeCloseTo(-2, 2);
    expect(c.aLaDistance(6)[0]).toBeCloseTo(6, 2);
    expect(c.distance(2)).toBeCloseTo(4, 3);
  });

  it('tirent un hasard réparti, toujours le même', () => {
    let somme = 0;
    for (let i = 0; i < 2000; i++) somme += hasardDe(i, 3);
    expect(somme / 2000).toBeCloseTo(0.5, 1);
    expect(hasardDe(42, 7)).toBe(hasardDe(42, 7));
  });

  it('n’ont jamais plus que leurs places : ce qui est en trop ne se pose pas', () => {
    const p = new Plateau({ ...LE_TRAINEAU, points: 2, traits: 1, placer: () => {} });
    for (let i = 0; i < 5; i++) {
      p.point(i, 0, 0, 1, 1, 1, 1);
      p.trait([0, 0, 0], [1, 1, 1], 1, 1, 1);
      p.forme(0, new Array<number>(12).fill(i));
    }
    expect([p.nPoints, p.nTraits, p.comptes[0]]).toEqual([2, 1, 1]);
    expect(p.etats[0]).toBe(0);
  });
});

describe('le traîneau du père Noël', () => {
  const pose = (t: number) => {
    const p = new Plateau(LE_TRAINEAU);
    p.placer(t);
    return p;
  };

  it('est le décor de ce jeu, et la neige reste', () => {
    expect(DECOR).toBe(LE_TRAINEAU);
    expect(DECOR.neige).toBe(true);
  });

  it('attend que le logo soit complet, traverse avant la fin du jingle, puis repasse en miroir', () => {
    expect(DEPART).toBeGreaterThan(TEMPS_DE_L_ECLAT);
    for (const t of [-1, 0, 5, TEMPS_DE_L_ECLAT]) expect([pose(t).comptes.some((n) => n > 0), pose(t).nPoints]).toEqual([false, 0]);
    // Il est passé devant tout le logo quand « PRÉSENTE » laisse la place à la suite.
    expect(PASSAGE.lieu(DUREE_DU_JINGLE - DEPART)[0]).toBeLessThan(-DEMI_LOGO[0]);
    expect(passageA(DEPART + 1)!.miroir).toBe(1);
    expect(passageA(DEPART + PERIODE + 1)!.miroir).toBe(-1);
    expect(passageA(DEPART + PERIODE - 1)).toBeNull();
    const [a, b] = [pose(DEPART + 5), pose(DEPART + PERIODE + 5)];
    expect(b.etats[3]).toBeCloseTo(-a.etats[3], 1);
    expect(b.etats[11]).toBeCloseTo(a.etats[11], 1);
  });

  it('ne tient qu’au temps : le même instant donne la même image, d’où qu’on vienne', () => {
    const p = pose(12.5);
    p.placer(16);
    p.placer(16.8);
    const q = pose(16.8);
    expect(p.comptes).toEqual(q.comptes);
    expect(p.etats).toEqual(q.etats);
    expect(p.points.slice(0, p.nPoints * 12)).toEqual(q.points.slice(0, q.nPoints * 12));
  });

  it('passe entier : cinq rennes et leurs vingt pattes, sans un nombre faux', () => {
    for (let t = DEPART; t < DEPART + PASSAGE.duree; t += 0.1) {
      const p = pose(t);
      expect(p.comptes).toEqual(LE_TRAINEAU.formes.map((f) => f.places));
      expect(p.etats.every(Number.isFinite)).toBe(true);
      expect(p.nPoints).toBeLessThanOrEqual(LE_TRAINEAU.points);
    }
  });

  it('ne traverse jamais une lettre : tout l’attelage est loin du logo quand il change de côté', () => {
    for (let t = DEPART; t < DEPART + PASSAGE.duree; t += 0.04) {
      const p = pose(t);
      p.decor.formes.forEach(({ forme }, k) => {
        for (let i = 0; i < p.comptes[k]; i++) {
          const m = [...p.etats.slice((p.debuts[k] + i) * PAR_FORME, (p.debuts[k] + i) * PAR_FORME + 12)];
          for (let j = 0; j < forme.points.length; j += PAR_POINT * 3) {
            const [x, y, z] = lieuDe(m, [forme.points[j], forme.points[j + 1], forme.points[j + 2]]);
            if (Math.abs(z) < 0.35 && Math.abs(x) < DEMI_LOGO[0] && Math.abs(y) < DEMI_LOGO[1]) throw new Error(`à ${t.toFixed(2)} s, en ${x.toFixed(2)} ${y.toFixed(2)}`);
          }
        }
      });
    }
  });

  it('va de gauche à droite au loin, puis de droite à gauche tout près, en montant', () => {
    expect(PASSAGE.lieu(0)[0]).toBeLessThan(PASSAGE.lieu(2)[0]);
    expect(PASSAGE.lieu(1)[2]).toBeLessThan(-10);
    expect(PASSAGE.lieu(4)[0]).toBeGreaterThan(PASSAGE.lieu(6.2)[0]);
    expect(PASSAGE.lieu(4)[1]).toBeLessThan(PASSAGE.lieu(6.2)[1]);
    expect(PASSAGE.lieu(5.1)[2]).toBeGreaterThan(2);
  });
});

describe('les grelots du traîneau', () => {
  const passage = grelots(0, DEPART + PERIODE - 1);

  it('sonnent en mesure, seulement quand le traîneau passe', () => {
    expect(LE_TRAINEAU.bruits).toBe(grelots);
    expect(grelots(0, DEPART)).toEqual([]);
    expect(passage.length).toBeGreaterThan(30);
    for (const { t, force, clarte, cote } of passage) {
      const ligne = t / LIGNE;
      expect(Math.abs(ligne - Math.round(ligne))).toBeLessThan(1e-6);
      expect([0, 2, 3]).toContain(Math.round(ligne) % 4);
      expect(t).toBeLessThan(DEPART + PASSAGE.duree + 1.6);
      for (const v of [force, clarte]) expect(v >= 0 && v <= 1).toBe(true);
      expect(Math.abs(cote)).toBeLessThanOrEqual(0.8);
    }
  });

  it('se posent par petits bouts sans en perdre ni en doubler un', () => {
    const bouts = [];
    for (let t = 0; t < DEPART + PERIODE - 1; t += 0.02) bouts.push(...grelots(t, t + 0.02));
    expect(bouts.map((b) => b.rang)).toEqual(passage.map((b) => b.rang));
    expect(new Set(bouts.map((b) => b.rang)).size).toBe(bouts.length);
  });

  it('suivent le traîneau : sourds au loin, clairs tout près, de droite à gauche devant nous, puis plus rien', () => {
    const forts = passage.filter((b) => Math.round(b.t / LIGNE) % 4 === 0);
    const plusFort = forts.reduce((a, b) => (b.force > a.force ? b : a));
    expect(plusFort.t - DEPART).toBeGreaterThan(4);
    expect(plusFort.t - DEPART).toBeLessThan(6);
    expect(forts[1].force).toBeLessThan(plusFort.force / 2.5);
    expect(forts[forts.length - 1].force).toBeLessThan(plusFort.force / 4);
    const cote = (u: number) => passage.reduce((a, b) => (Math.abs(b.t - DEPART - u) < Math.abs(a.t - DEPART - u) ? b : a)).cote;
    expect(cote(3.5)).toBeGreaterThan(0.4);
    expect(cote(6.5)).toBeLessThan(-0.4);
    // Au passage suivant, en miroir, il traverse dans l'autre sens.
    const suivant = grelots(DEPART + PERIODE + 6.2, DEPART + PERIODE + 6.8);
    expect(suivant.length).toBeGreaterThan(0);
    for (const b of suivant) expect(b.cote).toBeGreaterThan(0.4);
  });

  it('ont un vrai son de grelot : bref, brillant, en 8 bits, et quatre secousses différentes', () => {
    const sons = Array.from({ length: SECOUSSES }, (_, k) => secousse(k));
    const energie = (s: Float32Array, de: number, a: number) => s.slice(de * FREQUENCE_DES_GRELOTS, a * FREQUENCE_DES_GRELOTS).reduce((e, v) => e + v * v, 0);
    for (const s of sons) {
      expect(s.length).toBe(DUREE_DES_GRELOTS * FREQUENCE_DES_GRELOTS);
      const crete = Math.max(...s.map(Math.abs));
      expect(crete).toBeGreaterThan(0.9);
      expect(crete).toBeLessThanOrEqual(1);
      expect(s.every((v) => Math.abs(v * 127 - Math.round(v * 127)) < 1e-4)).toBe(true);
      expect(energie(s, 0, 0.12)).toBeGreaterThan(energie(s, 0.12, 0.5) * 5);
      expect(Math.abs(s[s.length - 1])).toBe(0);
      // Brillant : le signe change des milliers de fois par seconde (plus de 4 kHz en moyenne).
      let tours = 0;
      for (let i = 1; i < 3200; i++) if (s[i] * s[i - 1] < 0) tours++;
      expect((tours / 2) * 10).toBeGreaterThan(4000);
    }
    expect(sons[0]).toEqual(secousse(0));
    expect(sons[1]).not.toEqual(sons[0]);
    expect(coupureDesGrelots(0.1)).toBeLessThan(coupureDesGrelots(1));
  });
});

describe('le décor dans la séquence peinte', () => {
  const palette = (f: string) => json<{ palette: string[] }>(`../assets/titre/${f}.palette.json`).palette;
  const lire = (f: string, p: string[]) => {
    const i = png(`../assets/titre/${f}`);
    return indexer(i.data, i.width, i.height, p);
  };
  const lettres = json<{ lettres: { lettre: string; x: number; y: number; largeur: number; hauteur: number; fichier: string }[] }>('../assets/titre/lettres.json').lettres;
  const logo = lettres.map((place) => ({ place, image: lire(place.fichier, palette('logo')) }));
  const ciel = lire('nebuleuse.png', palette('nebuleuse'));
  const [avec, sans] = [new RenduDuTitre(ciel, logo, DECOR), new RenduDuTitre(ciel, logo)];
  const image = (r: RenduDuTitre, t: number) => {
    const d = new Uint8Array(W * H * 4);
    r.dessiner(t, d);
    return d;
  };
  const ecart = (a: Uint8Array, b: Uint8Array, garde: (x: number, y: number) => boolean = () => true) => {
    let n = 0;
    for (let i = 0; i < W * H; i++) if (garde(i % W, Math.floor(i / W)) && (a[i * 4] !== b[i * 4] || a[i * 4 + 1] !== b[i * 4 + 1] || a[i * 4 + 2] !== b[i * 4 + 2])) n++;
    return n;
  };

  it('ne change rien avant le passage, et garde au plus 256 couleurs par ligne pendant', () => {
    for (const t of [3, TEMPS_DE_L_ECLAT, DEPART + PERIODE - 0.5]) expect(ecart(image(avec, t), image(sans, t))).toBe(0);
    for (const u of [1.5, 3.2, 4.4, 5, 5.6, 6.2]) {
      const d = image(avec, DEPART + u);
      expect(maxCouleursParLigne(d, W, H), `à ${u} s`).toBeLessThanOrEqual(COULEURS_MAX);
      expect(d.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
    }
  });

  it('passe derrière les lettres au loin, devant tout près', () => {
    const surLesLettres = (x: number, y: number) => sans.estLettre(x, y);
    const [loin, pres] = [DEPART + 1.8, DEPART + 5.1];
    expect(ecart(image(avec, loin), image(sans, loin))).toBeGreaterThan(100);
    expect(ecart(image(avec, loin), image(sans, loin), surLesLettres)).toBe(0);
    expect(ecart(image(avec, pres), image(sans, pres), surLesLettres)).toBeGreaterThan(2000);
  });

  it('cache ce qui est derrière : une plaque proche couvre une plaque loin, dans n’importe quel ordre', () => {
    const plaque = (m: number) => new Atelier().boite(m, [0, 0, 0], [1, 1, 0.05]).finir();
    const [vert, rouge] = [[0, 1, 0, 1], [1, 0, 0, 1]] as const;
    const droit = (z: number) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, z];
    for (const ordre of [[0, 1], [1, 0]]) {
      const p = new Polygones({ neige: false, recul: 1, matieres: [vert, rouge], formes: [{ forme: plaque(0), places: 1 }, { forme: plaque(1), places: 1 }], points: 0, traits: 0, placer: (pl) => ordre.forEach((k) => pl.forme(k, droit(k ? 1 : 2))) }, 40, 40, 20, 20, 10);
      p.plateau.placer(0);
      const d = new Uint8Array(40 * 40 * 4);
      p.dessiner(d, true);
      const i = (20 * 40 + 20) * 4;
      expect([d[i], d[i + 1]]).toEqual([0, 255]);
    }
  });
});
