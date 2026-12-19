import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, W } from '../src/config';
import { packSong, readMod, writeMod } from '../src/audio/mod/format';
import { defineReplayer } from '../src/audio/mod/replayer';
import { premierEcran } from '../src/core/depart';
import { FONT_CHARS } from '../src/gfx/glyphs';
import {
  CADRE,
  CLIGNOTEMENT,
  DUREE_DE_SORTIE,
  ETOILES_FILANTES,
  GARDE,
  HAUT_DU_CIEL,
  HAUT_DU_FOND,
  avancerLeGuru,
  cadreAllume,
  continuer,
  etatDuGuru,
  etoileFilante,
  fini,
  largeurDuTexte,
  lignesDuMessage,
  lumiere,
  numeroDuGuru,
  pixelsDuMessage,
  pixelsDuRecit,
  RECIT,
} from '../src/guru/guru';
import { ROUGE, RenduDuGuru } from '../src/guru/rendu';
import { REVEIL, lumieresDuReveil, poseDeLaQueue, poseDeLaTete, souffles, vieDuReveil, yeuxFermes } from '../src/plaine/reveil';
import { IMAGE_DE_LA_DEFAITE, RECIT_DE_LA_DEFAITE } from '../src/plaine/textes';
import { MORCEAU_DU_GURU } from '../src/guru/sons';
import { CODE_DU_JEU, GRAINE_DU_JEU, recitDeLaDefaite } from '../src/route/code';
import { DUREE, LIGNES_PAR_MESURE, MESURES, TEMPO, meditation } from '../src/music/meditation';
import { TAS_MAX } from '../src/titre/neige';
import { lieuEn } from '../src/ville/carte';
import { REPRISE, TEXTES_DU_COMBAT, recevoir, reprendre } from '../src/ville/combat';
import { avancer } from '../src/ville/deplacement';
import { VIE_MAX, etatDeDepart } from '../src/ville/etat';
import { LONG, maxCouleursParLigne } from './couleurs';

/** Avance l'écran de `n` pas fixes. */
function avancerDe(etat: ReturnType<typeof etatDuGuru>, n: number) {
  for (let i = 0; i < n; i++) avancerLeGuru(etat);
}

describe('le message du Guru Meditation', () => {
  it('donne la date de la lettre, puis le nombre de défaites en hexadécimal', () => {
    expect(numeroDuGuru(1)).toBe('#25121986.00000001');
    expect(numeroDuGuru(26)).toBe('#25121986.0000001A');
    expect(lignesDuMessage(3)[1]).toBe('GURU MEDITATION #25121986.00000003');
  });

  it('parle au joueur, en lettres de la police, et tient dans le cadre', () => {
    const [haut, bas] = lignesDuMessage(255);
    expect(haut).toContain('APPUIE');
    expect(RECIT.texte).toMatch(/^TU /);
    for (const texte of [haut, bas, RECIT.texte]) {
      for (const ch of texte) expect(ch === ' ' || FONT_CHARS.includes(ch), ch).toBe(true);
      expect(largeurDuTexte(texte)).toBeLessThanOrEqual(CADRE.largeur - 2 * CADRE.trait - 8);
    }
    // Le récit est sous le cadre, dans le ciel, avec la place d'un tas de neige au-dessus.
    for (const { y } of pixelsDuRecit()) expect(y - TAS_MAX).toBeGreaterThanOrEqual(HAUT_DU_CIEL);
  });

  it('dit ce qui est arrivé sur la route, et le code de la course dessous', () => {
    const recit = recitDeLaDefaite(GRAINE_DU_JEU);
    expect(recit[0]).toMatch(/^TU /);
    expect(recit[1]).toContain(CODE_DU_JEU);
    for (const texte of recit) {
      for (const ch of texte) expect(ch === ' ' || FONT_CHARS.includes(ch), ch).toBe(true);
      expect(largeurDuTexte(texte)).toBeLessThanOrEqual(W - 16);
    }
    // Les deux lignes, l'une sous l'autre, avec la place d'un tas de neige entre elles et sous la nuit.
    expect(RECIT.entre - 12).toBeGreaterThanOrEqual(TAS_MAX);
    const pixels = pixelsDuRecit(recit);
    expect(Math.max(...pixels.map((p) => p.y))).toBeLessThan(H - 2 * TAS_MAX);
    const e = etatDuGuru(1, 1986, recit);
    let surLaSeconde = 0;
    for (let y = RECIT.haut + RECIT.entre; y < RECIT.haut + RECIT.entre + 12; y++) for (let x = 0; x < W; x++) if (e.lettres[y * W + x] === 2) surLaSeconde++;
    expect(surLaSeconde).toBeGreaterThan(50);
    for (const { x, y } of pixelsDuMessage(255)) {
      // Les lettres, et les tas de neige au-dessus d'elles, restent dans le cadre, sans toucher son trait.
      expect(x).toBeGreaterThan(CADRE.x + CADRE.trait);
      expect(x).toBeLessThan(CADRE.x + CADRE.largeur - CADRE.trait);
      expect(y - TAS_MAX).toBeGreaterThan(CADRE.y + CADRE.trait);
      expect(y).toBeLessThan(CADRE.y + CADRE.hauteur - CADRE.trait);
    }
  });

  it('fait clignoter le cadre, allumé la moitié de chaque seconde', () => {
    expect(CLIGNOTEMENT.periode).toBe(50);
    let allume = 0;
    for (let pas = 0; pas < 500; pas++) if (cadreAllume(pas)) allume++;
    expect(allume).toBe(250);
    expect(cadreAllume(0)).toBe(true);
    expect(cadreAllume(25)).toBe(false);
  });
});

describe('la neige et la nuit derrière le message', () => {
  it('tient sur les lettres en quelques secondes, puis au pied de l’écran ; la même graine donne la même neige', () => {
    const etat = etatDuGuru();
    avancerDe(etat, 50 * 12);
    let surLesLettres = 0;
    let auPied = 0;
    etat.neige.posee.forEach((v, i) => {
      if (!v) return;
      const x = i % W;
      const y = Math.floor(i / W);
      if (y >= H - TAS_MAX) auPied++;
      else {
        // Chaque pixel de neige posée a une lettre sous lui, à moins de TAS_MAX pixels ; sur le message, dans le cadre.
        let lettre = 0;
        for (let k = TAS_MAX; k >= 1; k--) if (etat.lettres[(y + k) * W + x]) lettre = etat.lettres[(y + k) * W + x];
        expect(lettre, `neige en (${x}, ${y})`).toBeGreaterThan(0);
        if (lettre === 1) expect(y).toBeLessThan(CADRE.y + CADRE.hauteur);
        surLesLettres++;
      }
    });
    expect(surLesLettres).toBeGreaterThan(100);
    expect(auPied).toBeGreaterThan(100);
    const autre = etatDuGuru();
    avancerDe(autre, 50 * 12);
    expect(Buffer.from(autre.neige.posee).equals(Buffer.from(etat.neige.posee))).toBe(true);
  });

  it('fait passer une étoile filante peu après l’arrivée, puis de temps en temps, toujours sous le cadre', () => {
    const passages: number[] = [];
    let avant = false;
    for (let pas = 0; pas < 50 * 60; pas++) {
      const f = etoileFilante(pas / 50);
      if (f && !avant) passages.push(pas / 50);
      avant = f !== null;
      if (f) {
        const { etoile } = f;
        expect(Math.min(etoile.y0, etoile.y1)).toBeGreaterThanOrEqual(HAUT_DU_CIEL);
        expect(Math.max(etoile.y0, etoile.y1)).toBeLessThan(H);
        // Elle descend vers la gauche.
        expect(etoile.x1).toBeLessThan(etoile.x0);
        expect(etoile.y1).toBeGreaterThan(etoile.y0);
      }
    }
    expect(passages[0]).toBeCloseTo(ETOILES_FILANTES.premiere, 1);
    expect(passages.length).toBeGreaterThanOrEqual(6);
    for (let i = 1; i < passages.length; i++) {
      expect(passages[i] - passages[i - 1]).toBeGreaterThanOrEqual(ETOILES_FILANTES.ecartMin - 0.05);
      expect(passages[i] - passages[i - 1]).toBeLessThanOrEqual(ETOILES_FILANTES.ecartMax + 0.05);
    }
  });
});

describe('l’image de l’écran', () => {
  it('montre l’image de la plaine sous le cadre, la ligne par-dessus, sans étoiles, et garde ses couleurs par ligne', () => {
    const png = PNG.sync.read(readFileSync('assets/plaine/reveil.png'));
    expect(png.width).toBeLessThanOrEqual(W);
    const ox = Math.floor((W - png.width) / 2);
    const rendu = new RenduDuGuru();
    rendu.fond = { pixels: png.data, largeur: png.width, hauteur: png.height };
    const etat = etatDuGuru(1, 1986, RECIT_DE_LA_DEFAITE, IMAGE_DE_LA_DEFAITE.hautDuRecit);
    const image = new Uint8ClampedArray(W * H * 4);
    const pixel = (x: number, y: number) => [...image.slice((y * W + x) * 4, (y * W + x) * 4 + 3)];
    // La ligne tient entre le cadre et la tête de l'enfant, neige comprise.
    for (const { y } of pixelsDuRecit(RECIT_DE_LA_DEFAITE, IMAGE_DE_LA_DEFAITE.hautDuRecit)) {
      expect(y - TAS_MAX).toBeGreaterThanOrEqual(HAUT_DU_CIEL);
      expect(y).toBeLessThan(110);
    }
    for (const pas of [0, 50 * 10]) {
      avancerDe(etat, pas - etat.pas);
      rendu.dessiner(etat, image);
      for (let i = 3; i < image.length; i += 4) expect(image[i]).toBe(255);
      expect(maxCouleursParLigne(image, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
      const p = pixelsDuMessage(1)[0];
      expect(pixel(p.x, p.y)).toEqual([...ROUGE]);
    }
    // Sans neige (la plaine l'éteint), l'image reste nette même après dix secondes : seuls le cadre, les lettres et l'image.
    rendu.neige = false;
    rendu.dessiner(etat, image);
    const lettres = new Set(pixelsDuRecit(RECIT_DE_LA_DEFAITE, IMAGE_DE_LA_DEFAITE.hautDuRecit).map(({ x, y }) => y * W + x));
    for (let y = HAUT_DU_FOND; y < H; y++)
      for (let x = ox; x < ox + png.width; x++) {
        if (lettres.has(y * W + x)) continue;
        const s = ((y - HAUT_DU_FOND) * png.width + (x - ox)) * 4;
        expect(pixel(x, y)).toEqual([...png.data.slice(s, s + 3)]);
      }
    // Sans neige ni lettres, un pixel de l'écran est celui de l'image, décalé sous le cadre et centré.
    const nu = etatDuGuru(1, 1986, [], 0);
    nu.neige.flocons.length = 0;
    rendu.dessiner(nu, image);
    const sx = Math.floor(png.width / 2);
    const o = (100 * png.width + sx) * 4;
    expect(pixel(ox + sx, HAUT_DU_FOND + 100)).toEqual([...png.data.slice(o, o + 3)]);
  }, LONG);

  it('fait vivre l’image de la plaine : la lune et la veilleuse respirent, le chat cligne des yeux, toujours pareil au même pas', () => {
    const png = PNG.sync.read(readFileSync('assets/plaine/reveil.png'));
    const dx = Math.floor((png.width - W) / 2);
    const ox = Math.floor((W - png.width) / 2);
    const lumieres = lumieresDuReveil(png.data, png.height, png.width);
    const en = (x: number, y: number) => y * png.width + x + dx;
    // La veilleuse éclaire autour d'elle, pas la fenêtre ; la lune éclaire la fenêtre, pas la veilleuse.
    expect(lumieres.lampe[en(REVEIL.lampe.x, REVEIL.lampe.y)]).toBeGreaterThan(0.5);
    expect(lumieres.lampe[en(80, 30)]).toBe(0);
    expect(lumieres.lune[en(80, 30)]).toBeGreaterThan(0.5);
    expect(lumieres.lune[en(REVEIL.lampe.x, REVEIL.lampe.y)]).toBe(0);
    // Les souffles restent doux ; les yeux se ferment un instant dans chaque tranche, et sont ouverts le plus souvent.
    let fermes = 0;
    for (let pas = 0; pas < 50 * 60; pas++) {
      const s = souffles(pas);
      expect(Math.abs(s.lune)).toBeLessThanOrEqual(0.25);
      expect(Math.abs(s.lampe)).toBeLessThanOrEqual(0.2);
      if (yeuxFermes(pas) >= 1) fermes++;
    }
    expect(fermes).toBeGreaterThan(14);
    expect(fermes).toBeLessThan(50 * 60 * 0.15);
    // L'image bouge d'un pas à l'autre, et se retrouve pareille au même pas.
    const poses = [2, 3].map((n) => PNG.sync.read(readFileSync(`assets/plaine/reveil-chat-${n}.png`)));
    for (const pose of poses) expect([pose.width, pose.height]).toEqual([png.width, png.height]);
    const vivre = vieDuReveil(png.data, png.height, poses.map((p) => p.data), png.width);
    const image = (pas: number) => {
      const sortie = new Uint8ClampedArray(W * H * 4);
      const lignes = Math.min(png.height, H - HAUT_DU_FOND);
      for (let y = 0; y < lignes; y++) {
        sortie.set(png.data.subarray(y * png.width * 4, (y + 1) * png.width * 4), ((HAUT_DU_FOND + y) * W + ox) * 4);
      }
      vivre(pas, sortie, HAUT_DU_FOND, lignes, ox);
      return sortie;
    };
    expect(image(120)).toEqual(image(120));
    expect(image(120)).not.toEqual(image(300));
    // Le chat est d'abord de face, se tourne vers l'enfant en passant par mi-chemin, puis revient ; sa queue passe par ses trois poses.
    const tetes = Array.from({ length: REVEIL.regard.cycle }, (_, pas) => poseDeLaTete(pas));
    expect(tetes[0]).toBe(0);
    expect(tetes.filter((t, i) => t !== tetes[i - 1]).join('')).toBe('01210');
    expect(new Set(Array.from({ length: REVEIL.queue.cycle }, (_, pas) => poseDeLaQueue(pas))).size).toBe(3);
    // Tourné vers l'enfant, sa tête est celle de la troisième image ; le reste de l'image ne change pas de dessin.
    const tourne = REVEIL.regard.depart + REVEIL.regard.passage + 1;
    const sansLumiere = vieDuReveil(new Uint8ClampedArray(png.data.length), png.height, poses.map((p) => p.data), png.width);
    const noir = new Uint8ClampedArray(W * H * 4);
    sansLumiere(tourne, noir, 0, png.height, ox);
    const { tete } = REVEIL.chat;
    const milieuEcran = ((tete.y + 20) * W + ox + dx + tete.x + 20) * 4;
    const milieuPose = ((tete.y + 20) * png.width + dx + tete.x + 20) * 4;
    expect([...noir.slice(milieuEcran, milieuEcran + 3)]).toEqual([...poses[1].data.slice(milieuPose, milieuPose + 3)]);
    expect([...noir.slice(0, 3)]).toEqual([0, 0, 0]);
    // Un œil fermé, de face : plus de jaune sous la pupille.
    let pas = 0;
    while (yeuxFermes(pas) < 1 || poseDeLaTete(pas) !== 0) pas++;
    const oeil = REVEIL.yeux.places[0];
    const o = ((HAUT_DU_FOND + oeil.y + 3) * W + ox + dx + oeil.x + 1) * 4;
    const ferme = image(pas);
    expect(ferme[o] - ferme[o + 2]).toBeLessThan(40);
  });

  it(
    'remplit l’écran, garde ses couleurs par ligne, montre le cadre rouge ou noir, le message, la neige et l’étoile filante',
    () => {
      const rendu = new RenduDuGuru();
      const etat = etatDuGuru();
      const image = new Uint8ClampedArray(W * H * 4);
      const pixel = (x: number, y: number) => [...image.slice((y * W + x) * 4, (y * W + x) * 4 + 3)];
      const etoile = Math.round(ETOILES_FILANTES.premiere * 50 + 20);
      for (const pas of [0, 25, etoile, 50 * 10]) {
        avancerDe(etat, pas - etat.pas);
        image.fill(0);
        rendu.dessiner(etat, image);
        for (let i = 3; i < image.length; i += 4) expect(image[i]).toBe(255);
        expect(maxCouleursParLigne(image, W, H)).toBeLessThanOrEqual(COULEURS_MAX);
        // Le trait du cadre, au milieu du bord gauche : rouge quand il est allumé, noir sinon.
        expect(pixel(CADRE.x + 1, CADRE.y + 20)).toEqual(cadreAllume(pas) ? [...ROUGE] : [0, 0, 0]);
        // Le message est toujours là.
        const p = pixelsDuMessage(1)[0];
        expect(pixel(p.x, p.y)).toEqual([...ROUGE]);
      }
      // Pendant l'étoile filante, sa tête blanche brille dans le ciel.
      avancerDe(etat, etoile - etat.pas);
      rendu.dessiner(etat, image);
      let blancs = 0;
      for (let y = HAUT_DU_CIEL; y < H; y++) for (let x = 0; x < W; x++) if (pixel(x, y).every((v) => v === 255)) blancs++;
      expect(blancs).toBeGreaterThan(0);
    },
    LONG,
  );

  it('attend une seconde avant d’écouter, puis s’éteint par paliers et laisse la place', () => {
    const etat = etatDuGuru();
    avancerDe(etat, GARDE - 1);
    expect(continuer(etat)).toBe(false);
    avancerDe(etat, 1);
    expect(continuer(etat)).toBe(true);
    expect(continuer(etat)).toBe(false);
    const niveaux = new Set<number>();
    while (!fini(etat)) {
      avancerLeGuru(etat);
      niveaux.add(lumiere(etat));
      expect(etat.sortie).toBeLessThanOrEqual(DUREE_DE_SORTIE);
    }
    expect(lumiere(etat)).toBe(0);
    expect(niveaux.size).toBeGreaterThan(8);
    expect(niveaux.size).toBeLessThanOrEqual(16);
    const image = new Uint8ClampedArray(W * H * 4);
    new RenduDuGuru().dessiner(etat, image);
    for (let i = 0; i < image.length; i += 4) expect(image[i] + image[i + 1] + image[i + 2]).toBe(0);
  });

  it('s’ouvre par l’adresse « #guru » ou « #defaite »', () => {
    expect(premierEcran('#guru')).toBe('guru');
    expect(premierEcran('#defaite')).toBe('guru');
  });
});

describe('la défaite dans la ville', () => {
  it('compte les défaites, attend derrière l’écran, puis Peter reprend sur la place, vie pleine, inventaire gardé', () => {
    const etat = etatDeDepart();
    const inventaire = structuredClone(etat.inventaire);
    expect(recevoir(etat, VIE_MAX)).toContain('defaite');
    expect(etat.mode).toBe('defaite');
    expect(etat.defaites).toBe(1);
    // Pendant que l'écran « Guru Meditation » est devant, la ville ne bouge plus, même longtemps.
    for (let i = 0; i < 50 * 30; i++) expect(avancer(etat, i % 2 ? 'agir' : 'avancer')).toEqual([]);
    expect(etat.mode).toBe('defaite');
    expect(reprendre(etat)).toContain('reprise');
    expect([etat.x, etat.y, etat.direction]).toEqual([REPRISE.x, REPRISE.y, REPRISE.direction]);
    expect(lieuEn(etat.x, etat.y)).toBe('place');
    expect(etat.vie).toBe(VIE_MAX);
    expect(etat.mode).toBe('marche');
    expect(etat.inventaire).toEqual(inventaire);
    expect(etat.journal.at(-1)).toBe(TEXTES_DU_COMBAT.reprise);
    // Le numéro de l'écran suit : la seconde défaite écrit 00000002.
    recevoir(etat, VIE_MAX);
    expect(numeroDuGuru(etat.defaites)).toBe('#25121986.00000002');
  });
});

describe('la musique du Guru Meditation (src/music/meditation.ts)', () => {
  it('se construit, se relit, et le fichier de music/ est à jour', () => {
    const octets = writeMod(meditation());
    const fichier = new Uint8Array(readFileSync(new URL(`../music/${MORCEAU_DU_GURU}`, import.meta.url)));
    expect(Buffer.from(fichier).equals(Buffer.from(octets))).toBe(true);
    const song = readMod(octets);
    // Trois instruments, tous de piano : un module léger.
    expect(song.samples.filter((e) => e.data.length).map((e) => e.name)).toEqual(['piano-grave', 'piano', 'piano-aigu']);
    expect(octets.length).toBeLessThan(100_000);
    expect(song.restart).toBe(0);
    expect(DUREE).toBeCloseTo((MESURES * LIGNES_PAR_MESURE * 15) / TEMPO, 9);
  });

  it('tourne en boucle sans trou, avec le filtre de l’Amiga allumé', () => {
    const song = meditation();
    const effets = song.patterns[song.order[0]][0].map((c) => (c.effect << 8) | c.param);
    expect(effets).toContain(0xe00);
    expect(effets).toContain(0xf00 | TEMPO);
    const Replayer = defineReplayer();
    const r = new Replayer(8000);
    r.command({ type: 'load', song: packSong(song) });
    r.command({ type: 'play' });
    // Deux tours entiers, par quarts de seconde : jamais de silence.
    for (let q = 0; q < Math.ceil(DUREE * 2 * 4); q++) {
      const g = new Float32Array(2000);
      const d = new Float32Array(2000);
      r.render(g, d, 2000);
      let e = 0;
      for (let i = 0; i < 2000; i++) e += g[i] * g[i] + d[i] * d[i];
      expect(e, `silence à ${q / 4} s`).toBeGreaterThan(1e-5);
    }
  });

  it('a des graves et du corps, comme les musiques Amiga de l’époque, sans saturer', () => {
    const sr = 11025;
    const Replayer = defineReplayer();
    const r = new Replayer(sr);
    r.command({ type: 'load', song: packSong(meditation()) });
    r.command({ type: 'play' });
    const n = Math.floor(sr * DUREE);
    const g = new Float32Array(n);
    const d = new Float32Array(n);
    r.render(g, d, n);
    let crete = 0;
    for (let i = 0; i < n; i++) crete = Math.max(crete, Math.abs(g[i]), Math.abs(d[i]));
    expect(crete).toBeLessThan(1);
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
    expect(sous(500)).toBeGreaterThan(0.4);
  });
});
