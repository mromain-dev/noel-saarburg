import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { premierEcran } from '../src/core/depart';
import { commandesVides, lireLesCommandes } from '../src/evasion/vol/commandes';
import { decorDuVol } from '../src/evasion/vol/dessins';
import { type EtatDuVol, entrerDansLeTemps, volNeuf } from '../src/evasion/vol/etat';
import { type ImageEnCouleurs, NOMS_DE_LA_NAVETTE, type NomDeLaNavette, imageDeLaPose, navetteEnImages, rangDuLooping } from '../src/evasion/vol/images';
import { ATTENTE_DE_LA_SORTIE, RenduDuVol, poserUneBande } from '../src/evasion/vol/rendu';
import { RECIT_DE_LA_DEFAITE } from '../src/evasion/vol/textes';
import { DUREE, LES_TEMPS, type Temps } from '../src/evasion/vol/vagues';
import { DEFILEMENT, LACHE, avancer } from '../src/evasion/vol/vol';
import { FONT_CHARS } from '../src/gfx/glyphs';
import type { PadState } from '../src/input/gamepad';
import { DISPOSITIONS } from '../src/input/manetteAEcran';
import { LONG, maxCouleursParLigne } from './couleurs';

const COTE = W * H;

function image(): { mots: Uint32Array; octets: Uint8Array } {
  const mots = new Uint32Array(COTE);
  return { mots, octets: new Uint8Array(mots.buffer) };
}

/** Les douze poses de la navette, lues dans assets/evasion/. */
function navette(): ReturnType<typeof navetteEnImages> {
  const images: Partial<Record<NomDeLaNavette, ImageEnCouleurs>> = {};
  for (const nom of NOMS_DE_LA_NAVETTE) {
    const p = PNG.sync.read(readFileSync(`assets/evasion/navette-${nom}.png`));
    images[nom] = { l: p.width, h: p.height, px: new Uint32Array(p.data.buffer, p.data.byteOffset, p.width * p.height) };
  }
  return navetteEnImages(images);
}

/** Remplit l'écran : un jouet de chaque sorte, une ombre qui guette, une ombre défaite, un jouet en pièces, des tirs. */
function remplir(e: EtatDuVol): void {
  const poser = (i: number, sorte: 'helice' | 'ballon' | 'ombre', phase: EtatDuVol['ennemis'][number]['phase'], x: number, y: number) =>
    Object.assign(e.ennemis[i], { actif: true, sorte, phase, x, y, y0: y, age: 13, compte: 20, touche: 0, chapeauX: x, chapeauY: y + 10, chapeauAngle: 1.3 });
  poser(0, 'helice', 'vole', 300, 60);
  poser(1, 'ballon', 'vole', 360, 150);
  poser(2, 'ombre', 'guette', W - 70, 110);
  poser(3, 'ombre', 'defaite', 240, 90);
  poser(4, 'helice', 'tombe', 200, 200);
  poser(5, 'ombre', 'fuite', 150, 40);
  e.ennemis[0].touche = 2;
  for (let i = 0; i < 4; i++) Object.assign(e.tirs[i], { actif: true, x: 120 + i * 40, y: 128 });
}

/** Un vol au temps voulu, `dans` pas après son début. */
function auTemps(temps: Temps, dans: number, graine = 3): EtatDuVol {
  const e = volNeuf(graine, temps);
  e.pasDuTemps = dans;
  e.distance = dans * DEFILEMENT[temps];
  e.pas = dans;
  return e;
}

describe('Le vol : l’écran dessiné par code', () => {
  it(
    'chaque temps peint tout l’écran, sous 256 couleurs par ligne, avec les images de la navette et sans elles',
    () => {
      const poses = navette();
      expect(poses).not.toBeNull();
      for (const avecImages of [true, false])
        for (const temps of LES_TEMPS)
          for (const dans of [0, 10, ATTENTE_DE_LA_SORTIE + 30, Math.floor(DUREE[temps] / 2), DUREE[temps] - 1]) {
            const e = auTemps(temps, dans);
            if (temps !== 'ciel') remplir(e);
            const rendu = new RenduDuVol(e, avecImages ? poses : null);
            const { mots, octets } = image();
            rendu.dessiner(mots, 0.5);
            for (let i = 0; i < COTE; i++) if (mots[i] >>> 24 !== 255) throw new Error(`pixel vide en ${i % W}, ${Math.floor(i / W)} (${temps}, ${dans})`);
            expect(maxCouleursParLigne(octets, W, H)).toBeLessThanOrEqual(256);
          }
    },
    LONG,
  );

  it('chaque bande défile à sa vitesse, et les plus lointaines plus lentement', () => {
    const decor = decorDuVol();
    for (const temps of LES_TEMPS) {
      const bandes = decor[temps].filter((b) => b.repete);
      for (let i = 1; i < bandes.length; i++) expect(bandes[i].vitesse).toBeGreaterThan(bandes[i - 1].vitesse);
    }
    // Posée à deux places, une bande s'est décalée d'autant.
    const b = decor.sarre[2];
    const a = new Uint32Array(COTE);
    const c = new Uint32Array(COTE);
    poserUneBande(a, b, 100, 0, W);
    poserUneBande(c, b, 117, 0, W);
    const y = b.haut + b.toile.h - 10;
    for (let x = 0; x < W - 17; x++) expect(c[y * W + x]).toBe(a[y * W + x + 17]);
  });

  it('la sortie et la Sarre partagent leurs bandes : le décor continue sans couture', () => {
    const fin = volNeuf(3, 'sortie');
    fin.pasDuTemps = DUREE.sortie;
    fin.distance = DUREE.sortie * DEFILEMENT.sortie;
    const r1 = new RenduDuVol(fin);
    const avant = image().mots;
    r1.dessiner(avant);
    // Le même vol, un pas plus tard : la Sarre commence.
    entrerDansLeTemps(fin, 'sarre');
    const apres = image().mots;
    r1.dessiner(apres);
    // Les toits, au même endroit (à un pixel près, le temps d'un pas), sans saut.
    const y = 200;
    let pareils = 0;
    for (let x = 0; x < W - 1; x++) if (avant[y * W + x] === apres[y * W + x] || avant[y * W + x + 1] === apres[y * W + x]) pareils++;
    expect(pareils / (W - 1)).toBeGreaterThan(0.95);
  });

  it('un nouveau décor entre par la droite et pousse l’ancien vers la gauche', () => {
    const e = volNeuf(3, 'sarre');
    const rendu = new RenduDuVol(e);
    const { mots } = image();
    rendu.dessiner(mots);
    // La forêt commence : au premier pas, la gauche est encore la Sarre ; puis la forêt gagne tout l’écran.
    entrerDansLeTemps(e, 'sapins');
    e.distance = 30;
    rendu.dessiner(mots);
    const riviere = decorDuVol().sarre[3].base;
    const estDeLaSarre = (x: number) => Array.from(riviere).includes(mots[(H - 8) * W + x] | 0);
    expect(estDeLaSarre(10)).toBe(true);
    expect(estDeLaSarre(W - 10)).toBe(false);
    e.distance = 1200;
    rendu.dessiner(mots);
    expect(estDeLaSarre(10)).toBe(false);
  });

  it('dans « Le ciel », le jour se lève : le haut du ciel s’éclaircit et bleuit', () => {
    const e = volNeuf(3, 'ciel');
    const rendu = new RenduDuVol(e);
    const { mots } = image();
    const clarte = (c: number) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    const hauts: number[] = [];
    for (const p of [0, 500, 1000, 1500, DUREE.ciel - 1]) {
      e.pasDuTemps = p;
      rendu.dessiner(mots);
      hauts.push(mots[2 * W + 200]);
    }
    for (let i = 1; i < hauts.length; i++) expect(clarte(hauts[i])).toBeGreaterThanOrEqual(clarte(hauts[i - 1]));
    const fin = hauts[hauts.length - 1];
    expect((fin >>> 16) & 255).toBeGreaterThan(fin & 255);
  });

  it('la navette en images : ses poses suivent le vol, et le looping tourne d’un huitième par image', () => {
    const n = navette()!;
    expect(imageDeLaPose(n, 'droite', 0)).toBe(n.droite);
    expect(imageDeLaPose(n, 'penche', 0)).toBe(n.penche);
    expect(rangDuLooping(0)).toBe(0);
    expect(rangDuLooping(-Math.PI / 2)).toBe(2);
    expect(rangDuLooping(-Math.PI)).toBe(4);
    expect(rangDuLooping(-Math.PI * 2 + 0.1)).toBe(0);
    // Le nez en haut : la pose 3 est plus haute que large.
    expect(n.looping[2].h).toBeGreaterThan(n.looping[2].l);
    // Une pose manque : on dessine la navette par code.
    expect(navetteEnImages({})).toBeNull();
  });

  it('au début, la navette est dans la fenêtre, derrière les barreaux ; le décor attend qu’ils sautent', () => {
    const e = volNeuf(3);
    const rendu = new RenduDuVol(e);
    const { mots } = image();
    rendu.dessiner(mots);
    const avant = mots.slice();
    for (let i = 0; i < ATTENTE_DE_LA_SORTIE - 1; i++) avancer(e, LACHE);
    rendu.dessiner(mots);
    // Rien n’a bougé dans le décor (le mur de gauche est pareil).
    for (let y = 0; y < 100; y++) expect(mots[y * W + 5]).toBe(avant[y * W + 5]);
  });

  it(
    'une image se calcule vite',
    () => {
      for (const temps of LES_TEMPS) {
        const e = auTemps(temps, 300);
        if (temps !== 'ciel') remplir(e);
        const rendu = new RenduDuVol(e, navette());
        const { mots } = image();
        for (let i = 0; i < 30; i++) rendu.dessiner(mots, 0.5);
        const debut = performance.now();
        for (let i = 0; i < 100; i++) {
          e.distance += 1;
          e.pas++;
          rendu.dessiner(mots, 0.5);
        }
        // Environ une milliseconde en pratique ; une marge large pour les machines lentes.
        expect((performance.now() - debut) / 100).toBeLessThan(6);
      }
    },
    LONG,
  );

  // Avec `NODE_OPTIONS=--expose-gc npm test` : la mémoire jetée se mesure (sinon, ce test est sauté).
  const gc = (globalThis as { gc?: () => void }).gc;
  it.runIf(typeof gc === 'function')(
    'une image ne jette pas de mémoire',
    () => {
      const e = auTemps('sarre', 300);
      remplir(e);
      const rendu = new RenduDuVol(e, navette());
      const { mots } = image();
      const dessiner = (i: number) => {
        e.pas = i;
        e.pasDuTemps = 300 + (i % 500);
        e.ennemis[3].compte = i % 90;
        rendu.dessiner(mots, 0.5);
      };
      for (let i = 0; i < 2000; i++) dessiner(i);
      gc?.();
      const avant = process.memoryUsage().heapUsed;
      for (let i = 0; i < 2000; i++) dessiner(i);
      const octets = (process.memoryUsage().heapUsed - avant) / 2000;
      expect(octets).toBeLessThan(8);
    },
    LONG,
  );
});

describe('Le vol : les commandes, l’adresse, la défaite', () => {
  const pad = (p: Partial<PadState>): PadState => ({
    x: 0,
    y: 0,
    up: false,
    down: false,
    left: false,
    right: false,
    south: false,
    east: false,
    west: false,
    north: false,
    l1: false,
    r1: false,
    r2: false,
    start: false,
    select: false,
    ...p,
  });

  it('le clavier : les quatre flèches (ou ZQSD), Espace tire', () => {
    const c = commandesVides();
    expect(lireLesCommandes(['ArrowUp', 'ArrowRight'], null, [], c)).toMatchObject({ x: 1, y: -1, tir: false, doigt: null });
    expect(lireLesCommandes(['KeyS', 'KeyA', 'Space'], null, [], c)).toMatchObject({ x: -1, y: 1, tir: true });
    expect(lireLesCommandes([], null, [], c)).toMatchObject({ x: 0, y: 0, tir: false, doigt: null });
  });

  it('la manette : le stick en continu, la croix, le bouton du bas', () => {
    const c = commandesVides();
    expect(lireLesCommandes([], pad({ x: 0.4, y: -0.7 }), [], c)).toMatchObject({ x: 0.4, y: -0.7 });
    expect(lireLesCommandes([], pad({ left: true, down: true, south: true }), [], c)).toMatchObject({ x: -1, y: 1, tir: true });
  });

  it('le doigt : la navette le suit, et la place du doigt ne se recrée pas', () => {
    const c = commandesVides();
    const a = lireLesCommandes([], null, [{ x: 100, y: 50 }], c);
    expect(a.doigt).toEqual({ x: 100, y: 50 });
    const doigt = a.doigt;
    expect(lireLesCommandes([], null, [{ x: 120, y: 60 }], c).doigt).toBe(doigt);
    expect(lireLesCommandes([], null, [], c).doigt).toBeNull();
  });

  it('l’adresse « #evasion » ou « #vol » ouvre le vol ; la manette à l’écran a sa croix à huit directions et TIRER', () => {
    expect(premierEcran('#evasion')).toBe('evasion');
    expect(premierEcran('#vol')).toBe('evasion');
    expect(DISPOSITIONS.evasion.croix).toBe('huit');
    expect(DISPOSITIONS.evasion.boutons[0]).toMatchObject({ touche: 'south', texte: 'TIRER' });
  });

  it('la défaite dit ce qui est arrivé, sans reproche, dans les lettres du jeu', () => {
    for (const ligne of RECIT_DE_LA_DEFAITE) {
      expect(ligne.length).toBeLessThanOrEqual(53);
      for (const ch of ligne) expect(FONT_CHARS.includes(ch) || ch === ' ').toBe(true);
      for (const mot of ['blessure', 'guérir', 'réparer', 'enfance', 'souvenir', 'pierre', 'mathieu', 'perdu']) expect(ligne.toLowerCase()).not.toContain(mot);
    }
  });
});
