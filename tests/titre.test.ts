import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { packSong, readMod, writeMod } from '../src/audio/mod/format';
import { defineReplayer } from '../src/audio/mod/replayer';
import { indexer } from '../src/gfx/cycle';
import { estCouleurAmiga } from '../src/gfx/palette';
import { jingleDeNoel, jingleDuStudio, themeDuStudio } from '../src/music/studio';
import { sapinDeSaarburg } from '../src/music/noel';
import { STUDIO } from '../src/core/depart';
import { distance, vitesse } from '../src/titre/etoiles';
import { TEMPS_DE_L_ECLAT, etatDeLettre, tempsDImpact } from '../src/titre/lettres';
import { DUREE_DU_JINGLE, ECLAT, IMPACTS, LIGNE, LIGNES_DU_JINGLE, LIGNES_DU_RAPPEL, tempsDeLaLigne } from '../src/titre/minutage';
import { DEBUT_DE_LA_NEIGE, NeigeQuiTient, PRESENTE, TAS_MAX, pixelsDePresente, tempsDeLaLettre } from '../src/titre/neige';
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

describe('la fin de la séquence : la neige et « PRÉSENTE »', () => {
  const nebuleuse = png('../assets/titre/nebuleuse.png');
  const rendu = new RenduDuTitre(
    indexer(nebuleuse.data, nebuleuse.width, nebuleuse.height, paletteNebuleuse),
    lettres.lettres.map((place) => {
      const image = png(`../assets/titre/${place.fichier}`);
      return { place, image: indexer(image.data, image.width, image.height, paletteLogo) };
    }),
  );
  const neigeApres = (secondes: number) => {
    const n = new NeigeQuiTient(W, H, (x, y) => rendu.estLettre(x, y));
    for (let i = 0; i < secondes * 50; i++) n.pas();
    return n;
  };

  it('fait tomber la neige une fois le logo complet, et la pose sur le dessus des lettres', () => {
    expect(DEBUT_DE_LA_NEIGE).toBeGreaterThan(TEMPS_DE_L_ECLAT);
    // Au départ, aucun flocon à l'écran : la neige arrive.
    const debut = new NeigeQuiTient(W, H, (x, y) => rendu.estLettre(x, y));
    for (const f of debut.flocons) expect(debut.position(f).y).toBeLessThan(0);
    expect(debut.total).toBe(0);
    const n = neigeApres(DUREE_DU_JINGLE - DEBUT_DE_LA_NEIGE);
    expect(n.total).toBeGreaterThan(150);
    // Chaque pixel de neige posée a une lettre juste en dessous, à TAS_MAX pixels au plus, et n'est pas dans une lettre.
    for (let i = 0; i < W * H; i++) {
      if (!n.posee[i]) continue;
      const x = i % W;
      const y = Math.floor(i / W);
      expect(rendu.estLettre(x, y)).toBe(false);
      expect([1, 2, 3].slice(0, TAS_MAX).some((k) => rendu.estLettre(x, y + k))).toBe(true);
    }
    // La même graine donne la même neige.
    expect(neigeApres(2).total).toBe(neigeApres(2).total);
  });

  it('écrit « PRÉSENTE » lettre par lettre, sur les croches, sous le logo, avant la fin du jingle', () => {
    const n = PRESENTE.texte.length;
    expect(tempsDeLaLettre(0)).toBeGreaterThan(DEBUT_DE_LA_NEIGE);
    expect(tempsDeLaLettre(n - 1) + PRESENTE.apparition).toBeLessThan(DUREE_DU_JINGLE - 1.5);
    expect(tempsDeLaLettre(1) - tempsDeLaLettre(0)).toBeCloseTo(2 * LIGNE);
    expect(pixelsDePresente(tempsDeLaLettre(0))).toHaveLength(0);
    // Le nombre de lettres visibles grandit d'une à chaque croche.
    const colonnes = (t: number) => new Set(pixelsDePresente(t).map((p) => Math.floor(p.x / PRESENTE.pas))).size;
    for (let i = 0; i < n; i++) expect(colonnes(tempsDeLaLettre(i) + 0.01)).toBe(i + 1);
    const tout = pixelsDePresente(DUREE_DU_JINGLE);
    const bas = Math.max(...lettres.lettres.map((l) => l.y + l.hauteur)) + Math.round((H - Math.max(...lettres.lettres.map((l) => l.y + l.hauteur))) / 2);
    for (const p of tout) {
      expect(p.presence).toBe(1);
      expect(p.y).toBeGreaterThan(bas + 4);
      expect(p.y).toBeLessThan(H - 8);
      expect(rendu.estLettre(p.x, p.y)).toBe(false);
    }
    // Centré.
    const xs = tout.map((p) => p.x);
    expect(Math.abs(Math.min(...xs) + Math.max(...xs) - (W - 1))).toBeLessThanOrEqual(2);
  });

  it('garde au plus 256 couleurs par ligne avec la neige et le mot', () => {
    const neige = neigeApres(4);
    for (const t of [tempsDeLaLettre(3) + 0.05, 17]) {
      const avec = new Uint8Array(W * H * 4);
      const sans = new Uint8Array(W * H * 4);
      rendu.dessiner(t, avec, false, neige, PRESENTE.ligne);
      rendu.dessiner(t, sans);
      expect(maxCouleursParLigne(avec, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
      let differents = 0;
      for (let i = 0; i < W * H * 4; i += 4) if (avec[i] !== sans[i] || avec[i + 1] !== sans[i + 1] || avec[i + 2] !== sans[i + 2]) differents++;
      expect(differents).toBeGreaterThan(200);
    }
  });
});

describe('le thème du studio', () => {
  it('se construit, et les fichiers de music/ sont à jour', () => {
    for (const [fichier, construire] of [
      ['infinite-mega-stars.mod', themeDuStudio],
      ['infinite-mega-stars-jingle.mod', jingleDuStudio],
      ['infinite-mega-stars-noel.mod', jingleDeNoel],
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

  it('a une version arrangée pour le jeu : la même fanfare, puis le début de « O Tannenbaum » à la flûte', () => {
    const studio = jingleDuStudio();
    const noel = jingleDeNoel();
    // La fanfare ne change pas : les deux premiers motifs sont les mêmes, note pour note.
    for (const m of [0, 1]) {
      const a = studio.patterns[studio.order[m]];
      const b = noel.patterns[noel.order[m]];
      for (let l = 0; l < 64; l++) for (let v = 0; v < 4; v++) expect([b[l][v].period, b[l][v].effect, b[l][v].param], `motif ${m}, ligne ${l}`).toEqual([a[l][v].period, a[l][v].effect, a[l][v].param]);
    }
    // Puis le rappel, et le silence en boucle.
    expect(noel.order).toHaveLength(4);
    expect(noel.restart).toBe(3);
    const rappel = noel.patterns[noel.order[2]];
    // Il s'arrête à sa dernière ligne (saut de motif, effet D).
    expect(rappel[LIGNES_DU_RAPPEL - 1].some((c) => c.effect === 0xd)).toBe(true);
    // La flûte (voie 3) joue les notes de la flûte de « Sapin de Saarburg » : do, fa, fa, fa, sol, la, la, la.
    const notes = (motif: typeof rappel, voie: number, lignes: number) => motif.slice(0, lignes).map((l) => l[voie].period).filter((p) => p > 0);
    const sapin = sapinDeSaarburg();
    const levee = notes(sapin.patterns[sapin.order[0]], 0, 48);
    const debut = notes(sapin.patterns[sapin.order[1]], 0, 24).slice(0, 7);
    expect(notes(rappel, 2, LIGNES_DU_RAPPEL)).toEqual([...levee, ...debut]);
    // Le jeu laisse le logo à l'écran pendant le rappel, et écrit « PRÉSENTE » quand la flûte chante.
    expect(STUDIO.jingle).toBe('infinite-mega-stars-noel.mod');
    expect(STUDIO.lignes).toBe(LIGNES_DU_JINGLE + LIGNES_DU_RAPPEL);
    expect(STUDIO.presente).toBeGreaterThanOrEqual(LIGNES_DU_JINGLE);
    expect(tempsDeLaLettre(PRESENTE.texte.length - 1, STUDIO.presente) + PRESENTE.apparition).toBeLessThan(tempsDeLaLigne(STUDIO.lignes) - 1.5);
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
