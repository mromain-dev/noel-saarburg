import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { estCouleurAmiga } from '../src/gfx/palette';
import { EcranAnime, indexer } from '../src/gfx/cycle';
import { CARREAUX, CARREAU_CENTRAL, dansRect } from '../src/ouverture/carreaux';
import { CIEL_COPPER, ZONE_CASCADE, ZONE_SAPIN, copperDeLaFenetre, cyclesDeLaFenetre } from '../src/ouverture/cycles';
import { BORD, GIVRE, GIVRE_BLANC, GIVRE_BLEU, GIVRE_CLAIR, SANS, distanceAuCoin, etatGivre, niveauGivre } from '../src/ouverture/givre';
import { Neige, pixelLibre } from '../src/ouverture/neige';
import { HAUTEUR_PORTEUR, LARGEUR_PORTEUR, TRAJET, etatDuPorteur, pixelsDuPorteur } from '../src/ouverture/porteur';
import { FIN_DEGIVRAGE, FIN_SEQUENCE, REFLET, TEMPS, givreAuTemps, imageDuReflet, presenceDuGarcon, presenceDuReflet } from '../src/ouverture/sequence';
import garcon from '../assets/ouverture/garcon.json';
import { maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

const lire = (chemin: string) => PNG.sync.read(readFileSync(new URL(`../assets/ouverture/${chemin}`, import.meta.url)));
const couleursDe = (png: PNG) => {
  const out = new Set<string>();
  for (let i = 0; i < png.data.length; i += 4) if (png.data[i + 3]) out.add(hex(png.data[i], png.data[i + 1], png.data[i + 2]));
  return out;
};
const palette = JSON.parse(readFileSync(new URL('../assets/ouverture/saarburg.palette.json', import.meta.url), 'utf8')) as {
  palette: string[];
};

describe('les images de l’ouverture', () => {
  it('ont la résolution Amiga', () => {
    for (const f of ['saarburg.png', 'saarburg-vide.png']) {
      const png = lire(f);
      expect([png.width, png.height]).toEqual([W, H]);
    }
  });

  it('n’utilisent que des couleurs Amiga, 32 au plus pour tout l’écran', () => {
    expect(palette.palette.length).toBeLessThanOrEqual(COULEURS_MAX);
    for (const c of palette.palette) expect(estCouleurAmiga(c)).toBe(true);
  });

  it('partagent la même palette : décor vide, garçon, porteur et givre', () => {
    const toutes = new Set<string>();
    for (const f of ['saarburg-vide.png', 'garcon.png', 'reflet-1.png', 'reflet-2.png', 'reflet-3.png', 'reflet-4.png']) {
      for (const c of couleursDe(lire(f))) toutes.add(c);
    }
    for (const pose of ['marche', 'arret', 'regard'] as const) for (const p of pixelsDuPorteur(pose, 1)) toutes.add(p.couleur);
    for (const c of [GIVRE_BLANC, GIVRE_CLAIR, GIVRE_BLEU]) toutes.add(c);
    for (const c of toutes) expect(palette.palette).toContain(c);
    expect(toutes.size).toBeLessThanOrEqual(COULEURS_MAX);
  });

  it('placent le garçon dans l’écran, en bas à gauche', () => {
    const g = lire('garcon.png');
    expect(garcon.largeur).toBe(g.width);
    expect(garcon.hauteur).toBe(g.height);
    expect(garcon.x).toBeGreaterThanOrEqual(0);
    expect(garcon.x + garcon.largeur).toBeLessThanOrEqual(W);
    expect(garcon.y + garcon.hauteur).toBeGreaterThanOrEqual(H);
  });
});

describe('le givre', () => {
  const c = CARREAU_CENTRAL;

  it('couvre tout le carreau au début et rien à la fin', () => {
    expect(etatGivre(c, c.x + 40, c.y + 60, 1)).toBe(GIVRE);
    expect(etatGivre(c, c.x, c.y, 0)).toBe(SANS);
  });

  it('tient plus longtemps dans les coins qu’au centre', () => {
    const centre = { x: c.x + Math.floor(c.w / 2), y: c.y + Math.floor(c.h / 2) };
    expect(distanceAuCoin(c, c.x, c.y)).toBeLessThan(0.05);
    expect(distanceAuCoin(c, centre.x, centre.y)).toBeGreaterThan(0.95);
    expect(etatGivre(c, centre.x, centre.y, 0.5)).toBe(SANS);
    expect([GIVRE, BORD]).toContain(etatGivre(c, c.x + 1, c.y + 1, 0.5));
  });

  it('quitte les carreaux dans leur ordre', () => {
    expect(niveauGivre(0, 3)).toBeLessThan(niveauGivre(2, 3));
    expect(niveauGivre(0, 0)).toBe(1);
    expect(niveauGivre(3, 20)).toBe(0);
  });

  it('suit des carreaux qui restent dans l’image', () => {
    for (const k of CARREAUX) {
      expect(k.x).toBeGreaterThanOrEqual(0);
      expect(k.y).toBeGreaterThanOrEqual(0);
      expect(k.x + k.w).toBeLessThanOrEqual(W);
      expect(k.y + k.h).toBeLessThanOrEqual(H);
    }
  });
});

describe('la neige', () => {
  it('ne tombe pas sur les montants', () => {
    expect(pixelLibre(36, 40)).toBe(false); // montant entre deux carreaux
    expect(pixelLibre(300, 40)).toBe(true);
  });

  it('est toujours la même pour une même graine', () => {
    const a = new Neige(20, 7);
    const b = new Neige(20, 7);
    for (let i = 0; i < 500; i++) {
      a.pas();
      b.pas();
    }
    expect(a.flocons).toEqual(b.flocons);
  });
});

describe('le porteur de sapin', () => {
  it('reste dans sa case de 18 × 18', () => {
    for (const pose of ['marche', 'arret', 'regard'] as const) {
      for (let i = 0; i < 4; i++) {
        for (const p of pixelsDuPorteur(pose, i)) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x).toBeLessThan(LARGEUR_PORTEUR);
          expect(p.y).toBeGreaterThanOrEqual(-1);
          expect(p.y).toBeLessThan(HAUTEUR_PORTEUR);
        }
      }
    }
  });

  it('traverse le pont puis s’arrête et lève la tête', () => {
    expect(etatDuPorteur(TEMPS.porteur, TEMPS.porteur, TEMPS.regard).x).toBe(TRAJET.depart);
    const milieu = etatDuPorteur(TEMPS.porteur + 3, TEMPS.porteur, TEMPS.regard);
    expect(milieu.pose).toBe('marche');
    expect(milieu.x).toBeLessThan(TRAJET.depart);
    expect(etatDuPorteur(TEMPS.garconApparait, TEMPS.porteur, TEMPS.regard)).toEqual({ x: TRAJET.arrivee, pose: 'arret', image: 0 });
    expect(etatDuPorteur(TEMPS.cloche, TEMPS.porteur, TEMPS.regard).pose).toBe('regard');
  });

  it('change d’image en marchant', () => {
    const a = JSON.stringify(pixelsDuPorteur('marche', 0));
    const b = JSON.stringify(pixelsDuPorteur('marche', 1));
    expect(a).not.toBe(b);
  });
});

describe('le minutage de la séquence', () => {
  it('dégivre, montre le garçon, puis regivre tout', () => {
    expect(givreAuTemps(0, 0)).toBe(1);
    expect(givreAuTemps(0, FIN_DEGIVRAGE)).toBe(0);
    expect(presenceDuGarcon(TEMPS.garconApparait - 0.1)).toBe(0);
    expect(presenceDuGarcon(TEMPS.cloche)).toBe(1);
    expect(presenceDuGarcon(TEMPS.garconParti)).toBe(0);
    for (let o = 0; o <= 3; o++) expect(givreAuTemps(o, FIN_SEQUENCE)).toBe(1);
  });

  it('fait arriver le porteur avant le garçon', () => {
    const arrivee = TEMPS.porteur + (TRAJET.depart - TRAJET.arrivee) / TRAJET.vitesse;
    expect(arrivee).toBeLessThanOrEqual(TEMPS.garconApparait);
  });
});

describe('le reflet du garçon dans la vitre', () => {
  it('ferme les yeux à la cloche, puis les rouvre en souriant', () => {
    expect(imageDuReflet(REFLET.apparait - 0.1)).toBe(-1);
    expect(imageDuReflet(REFLET.apparait + 0.1)).toBe(0);
    expect(imageDuReflet(TEMPS.cloche)).toBe(1);
    expect(imageDuReflet(REFLET.fermes + 0.1)).toBe(2);
    expect(imageDuReflet(REFLET.sourire + 0.1)).toBe(3);
    expect(imageDuReflet(TEMPS.garconParti)).toBe(-1);
  });

  it('reste pâle, et s’efface avec le garçon', () => {
    for (let t = 0; t < FIN_SEQUENCE; t += 0.1) expect(presenceDuReflet(t)).toBeLessThanOrEqual(REFLET.intensite);
    expect(presenceDuReflet(TEMPS.garconParti - 0.01)).toBeLessThan(0.05);
  });

  it('se pose dans le grand carreau du centre, sans toucher le garçon de trop', () => {
    const centre = CARREAU_CENTRAL;
    for (let i = 1; i <= 4; i++) {
      const r = JSON.parse(readFileSync(new URL(`../assets/ouverture/reflet-${i}.json`, import.meta.url), 'utf8'));
      expect(r.x).toBeGreaterThanOrEqual(centre.x);
      expect(r.x + r.largeur).toBeLessThanOrEqual(centre.x + centre.w);
      expect(r.y).toBeGreaterThanOrEqual(centre.y);
    }
  });
});

describe('la fenêtre animée (cycle de couleurs et copper)', () => {
  const png = lire('saarburg-vide.png');
  const image = indexer(png.data, png.width, png.height, palette.palette);
  const cycles = cyclesDeLaFenetre(image);
  const ecran = new EcranAnime(image, cycles);
  const copper = copperDeLaFenetre(palette.palette);
  const rendu = (t: number) => {
    const sortie = new Uint8Array(W * H * 4);
    ecran.rendre(t, sortie, copper);
    return sortie;
  };

  it('garde au plus 32 couleurs par ligne, toutes Amiga', () => {
    for (const t of [0, 0.37, 3.7, 12.3, 20]) {
      const s = rendu(t);
      expect(maxCouleursParLigne(s, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
      for (const c of toutesLesCouleurs(s, W, H)) expect(estCouleurAmiga(c)).toBe(true);
    }
  });

  it('fait couler la cascade, et seulement elle', () => {
    const a = rendu(0);
    const b = rendu(0.2);
    let change = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const differe = a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2];
        if (!differe) continue;
        // Hors de la cascade, du sapin et des étoiles, rien ne bouge (le copper ne dépend pas du temps).
        expect(ecran.cycleDuPixel[y * W + x]).toBeGreaterThanOrEqual(0);
        if (dansRect(ZONE_CASCADE, x, y)) change++;
      }
    }
    expect(change).toBeGreaterThan(500);
  });

  it('trouve des lumières dans le sapin et des étoiles dans le ciel', () => {
    const compter = (k: number) => [...ecran.cycleDuPixel].filter((c) => c === k).length;
    expect(compter(1)).toBeGreaterThan(60);
    expect(compter(2)).toBeGreaterThan(5);
    for (let i = 0; i < W * H; i++) if (ecran.cycleDuPixel[i] === 1) expect(dansRect(ZONE_SAPIN, i % W, Math.floor(i / W))).toBe(true);
  });

  it('fonce le ciel par le copper, en haut seulement', () => {
    expect(copper(CIEL_COPPER.haut)?.size).toBe(1);
    expect(copper(CIEL_COPPER.bas + 1)).toBeUndefined();
    expect(copper(0)).toBeUndefined();
  });
});
