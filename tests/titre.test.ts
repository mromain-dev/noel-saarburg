import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { packSong, readMod, writeMod } from '../src/audio/mod/format';
import { defineReplayer } from '../src/audio/mod/replayer';
import { indexer } from '../src/gfx/cycle';
import { estCouleurAmiga } from '../src/gfx/palette';
import { jingleDuStudio, themeDuStudio } from '../src/music/studio';
import { distance, vitesse } from '../src/titre/etoiles';
import { TEMPS_DE_L_ECLAT, etatDeLettre, tempsDImpact } from '../src/titre/lettres';
import { DUREE_DU_JINGLE, ECLAT, IMPACTS, LIGNE } from '../src/titre/minutage';
import { RenduDuTitre } from '../src/titre/rendu';
import { LONG, maxCouleursParLigne, toutesLesCouleurs } from './couleurs';

const json = <T>(chemin: string) => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8')) as T;
const png = (chemin: string) => PNG.sync.read(readFileSync(new URL(chemin, import.meta.url)));
const lettres = json<{ lettres: { lettre: string; x: number; y: number; largeur: number; hauteur: number; fichier: string }[] }>('../assets/titre/lettres.json');
const paletteLogo = json<{ palette: string[] }>('../assets/titre/logo.palette.json').palette;
const paletteNebuleuse = json<{ palette: string[] }>('../assets/titre/nebuleuse.palette.json').palette;

describe('le logo du studio', () => {
  it('a ses dix-sept lettres, dans l’ordre de INFINITE MEGA STARS, chacune à sa taille', () => {
    expect(lettres.lettres.map((l) => l.lettre).join('')).toBe('INFINITEMEGASTARS');
    for (const l of lettres.lettres) {
      const image = png(`../assets/titre/${l.fichier}`);
      expect([image.width, image.height]).toEqual([l.largeur, l.hauteur]);
      // Que des couleurs de la palette du logo (indexer échoue sinon), et un fond transparent autour.
      indexer(image.data, image.width, image.height, paletteLogo);
    }
  });

  it('fait tomber chaque lettre sur un coup de la musique, et le dernier S sur l’éclat du thème', () => {
    expect(IMPACTS).toHaveLength(17);
    expect(IMPACTS[IMPACTS.length - 1]).toBe(ECLAT);
    const song = jingleDuStudio();
    const cellule = (ligne: number, voie: number) => song.patterns[song.order[Math.floor(ligne / 64)]][ligne % 64][voie];
    // La batterie est sur la voie 2 : timbale, taiko, tom ou cymbale à chaque impact.
    for (const l of IMPACTS) expect(cellule(l, 1).period, `ligne ${l}`).toBeGreaterThan(0);
    // Le filtre de l'Amiga est allumé dès la première ligne (E00).
    expect(song.patterns[song.order[0]][0].some((c) => c.effect === 0xe && c.param === 0)).toBe(true);
    for (let i = 1; i < IMPACTS.length; i++) expect(tempsDImpact(i)).toBeGreaterThan(tempsDImpact(i - 1));
  });

  it('fait arriver chaque lettre du fond, plus petite, puis la fige à sa place', () => {
    for (let i = 0; i < 17; i++) {
      const t = tempsDImpact(i);
      expect(etatDeLettre(i, t - 3, 100, 100)).toBeNull();
      const vol = etatDeLettre(i, t - 0.3, 100, 100)!;
      expect(vol.ex).toBeLessThan(1);
      expect(vol.z).toBeGreaterThan(1);
      const fin = etatDeLettre(i, t + 2, 100, 100)!;
      expect(fin.z).toBe(1);
      expect(fin.ex).toBeCloseTo(1, 2);
      expect(fin.x).toBe(100);
    }
  });

  it('file vite au départ entre les étoiles, puis ralentit ; les impacts font reculer les étoiles', () => {
    expect(vitesse(0.2)).toBeGreaterThan(1.5);
    expect(vitesse(6)).toBeLessThan(0.4);
    expect(vitesse(tempsDImpact(16) + 0.05)).toBeLessThan(vitesse(tempsDImpact(16) + 0.6));
    expect(distance(20)).toBeGreaterThan(distance(10));
  });
});

describe('l’image de la séquence titre', () => {
  const nebuleuse = png('../assets/titre/nebuleuse.png');
  const rendu = new RenduDuTitre(
    indexer(nebuleuse.data, nebuleuse.width, nebuleuse.height, paletteNebuleuse),
    lettres.lettres.map((place) => {
      const image = png(`../assets/titre/${place.fichier}`);
      return { place, image: indexer(image.data, image.width, image.height, paletteLogo) };
    }),
  );

  it('garde au plus 256 couleurs par ligne, toutes de l’AGA, et couvre tout l’écran', () => {
    const temps = [0.2, 1.4, 2.3, 3.5, 5.1, 7.4, 9.5, 10.2, TEMPS_DE_L_ECLAT + 0.05, TEMPS_DE_L_ECLAT + 0.6, 16, 30];
    for (const attente of [false, true]) {
      for (const t of temps) {
        const sortie = new Uint8Array(W * H * 4);
        rendu.dessiner(t, sortie, attente);
        expect(maxCouleursParLigne(sortie, W, H), `t = ${t}`).toBeLessThanOrEqual(COULEURS_MAX);
        for (const c of toutesLesCouleurs(sortie, W, H)) expect(estCouleurAmiga(c)).toBe(true);
        for (let i = 3; i < sortie.length; i += 4) expect(sortie[i]).toBe(255);
      }
    }
  }, LONG);

  it('montre le logo complet une fois le jingle passé', () => {
    const sortie = new Uint8Array(W * H * 4);
    rendu.dessiner(DUREE_DU_JINGLE, sortie);
    // Le centre de chaque lettre en place est une couleur du logo.
    const couleursDuLogo = new Set(paletteLogo);
    let dedans = 0;
    lettres.lettres.forEach((_, i) => {
      const c = rendu.centre(i);
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const o = ((Math.round(c.y) + dy) * W + Math.round(c.x) + dx) * 4;
          const hex = `#${[sortie[o], sortie[o + 1], sortie[o + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
          if (couleursDuLogo.has(hex)) dedans++;
        }
      }
    });
    expect(dedans).toBeGreaterThan(17 * 15);
  });
});

describe('le thème du studio', () => {
  it('se construit, et les fichiers de music/ sont à jour', () => {
    for (const [fichier, construire] of [
      ['infinite-mega-stars.mod', themeDuStudio],
      ['infinite-mega-stars-jingle.mod', jingleDuStudio],
    ] as const) {
      const octets = writeMod(construire());
      const sur = new Uint8Array(readFileSync(new URL(`../music/${fichier}`, import.meta.url)));
      expect(Buffer.from(sur).equals(Buffer.from(octets)), fichier).toBe(true);
      expect(readMod(octets).samples.length).toBeLessThanOrEqual(31);
    }
  });

  it('dure : un jingle de 18 secondes, puis une version longue de plus de deux minutes, en boucle', () => {
    expect(DUREE_DU_JINGLE).toBeGreaterThan(15);
    expect(DUREE_DU_JINGLE).toBeLessThan(20);
    const theme = themeDuStudio();
    const longue = (theme.order.length - 2) * 64 * LIGNE;
    expect(longue).toBeGreaterThan(120);
    expect(theme.restart).toBeGreaterThan(2);
    const jingle = jingleDuStudio();
    expect(jingle.order).toHaveLength(3);
    expect(jingle.restart).toBe(2);
  });

  it('a des graves et du corps, sans saturer', () => {
    const sr = 11025;
    const Replayer = defineReplayer();
    const r = new Replayer(sr);
    r.command({ type: 'load', song: packSong(themeDuStudio()) });
    r.command({ type: 'play' });
    const n = sr * 60;
    const g = new Float32Array(n);
    const d = new Float32Array(n);
    r.render(g, d, n);
    const sous = (fc: number) => {
      const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
      let y = 0;
      let y2 = 0;
      let e = 0;
      let total = 0;
      for (let i = 0; i < n; i++) {
        const x = (g[i] + d[i]) / 2;
        y += a * (x - y);
        y2 += a * (y - y2);
        e += y2 * y2;
        total += x * x;
      }
      return e / total;
    };
    expect(sous(150)).toBeGreaterThan(0.1);
    expect(sous(150)).toBeLessThan(0.4);
    expect(sous(500)).toBeGreaterThan(0.4);
    // Pas trop d'aigus : le filtre de l'Amiga est allumé, cymbale et charleston restent discrets (écoute de Gemini).
    expect(1 - sous(2000)).toBeLessThan(0.2);
    let crete = 0;
    for (let i = 0; i < n; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
    expect(crete).toBeLessThan(1);
  }, LONG);
});
