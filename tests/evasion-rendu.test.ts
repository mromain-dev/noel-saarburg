import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { commandesVides, lireLesCommandes } from '../src/evasion/vol/commandes';
import { type EtatDuVol, aSignale, volNeuf } from '../src/evasion/vol/etat';
import { BOUT, DEBUT, RenduDuVol, cheminDe, heureDe } from '../src/evasion/vol/rendu';
import { RECIT_DE_LA_DEFAITE } from '../src/evasion/vol/textes';
import { DUREE, LES_TEMPS, type Temps } from '../src/evasion/vol/vagues';
import { type CommandesDuVol, DEFILEMENT, avancer, reprendre } from '../src/evasion/vol/vol';
import { FONT_CHARS } from '../src/gfx/glyphs';
import type { PadState } from '../src/input/gamepad';
import { DISPOSITIONS } from '../src/input/manetteAEcran';
import { LONG, maxCouleursParLigne } from './couleurs';

const COTE = W * H;

function image(): { mots: Uint32Array; octets: Uint8Array } {
  const mots = new Uint32Array(COTE);
  return { mots, octets: new Uint8Array(mots.buffer) };
}

/** Met le vol dans le temps `temps`, `dans` pas après son début, avec de quoi remplir l'écran : chaque sorte, chaque phase, des tirs. */
function aCeMoment(e: EtatDuVol, temps: Temps, dans: number): void {
  e.temps = temps;
  e.pasDuTemps = dans;
  e.pas = 1000 + dans;
  e.distance = dans * DEFILEMENT[temps];
  const poser = (i: number, sorte: 'helice' | 'ballon' | 'ombre', phase: EtatDuVol['ennemis'][number]['phase'], x: number, y: number) =>
    Object.assign(e.ennemis[i], { actif: true, sorte, phase, x, y, age: 20, compte: 14, touche: 0, chapeauX: x - 6, chapeauY: y + 10, chapeauAngle: 1.1 });
  poser(0, 'helice', 'vole', 200, 60);
  poser(1, 'ballon', 'vole', 240, 150);
  poser(2, 'helice', 'tombe', 150, 190);
  poser(3, 'ombre', 'guette', 250, 100);
  poser(4, 'ombre', 'fond', 180, 140);
  poser(5, 'ombre', 'defaite', 120, 70);
  poser(6, 'ballon', 'vole', 290, 210);
  e.ennemis[6].touche = 10;
  Object.assign(e.tirs[0], { actif: true, x: 120, y: 130 });
  Object.assign(e.tirs[1], { actif: true, x: 170, y: 130 });
}

const manette = (m: Partial<PadState>): PadState => ({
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
  ...m,
});

describe('Le vol : l’écran dessiné par code', () => {
  it(
    'chaque temps tient sous 256 couleurs par ligne, l’image pleine',
    () => {
      for (const temps of LES_TEMPS) {
        for (const dans of [0, 10, 60, 400, DUREE[temps] / 2, DUREE[temps] - 300, DUREE[temps] - 30]) {
          const e = volNeuf(3);
          aCeMoment(e, temps, dans);
          if (dans === 400) Object.assign(e.navette, { panne: 20, garde: 80, ailes: 1 });
          if (temps === 'ciel' && dans === DUREE.ciel / 2) Object.assign(e.navette, { looping: 30, angle: -1.9, x: 150, y: 90 });
          const rendu = new RenduDuVol(e);
          const { mots, octets } = image();
          rendu.dessiner(mots, 0.5);
          // Tout l'écran est peint, opaque.
          for (let i = 0; i < COTE; i++) if (mots[i] >>> 24 !== 255) throw new Error(`pixel vide en ${i % W}, ${Math.floor(i / W)} (${temps}, ${dans})`);
          expect(maxCouleursParLigne(octets, W, H), `${temps} ${dans}`).toBeLessThanOrEqual(256);
        }
      }
    },
    LONG,
  );

  it('le chemin et l’heure vont de la nuit au matin, sans revenir en arrière', () => {
    const e = volNeuf(1);
    let chemin = -1;
    let heure = -1;
    while (e.mode === 'vol') {
      // Le ciel ne touche plus : on peut tout lâcher. Avant, on repart après chaque défaite.
      avancer(e, { x: 0, y: e.pas % 200 < 100 ? -1 : 1, tir: true, doigt: null });
      if ((e.mode as string) === 'defaite') {
        reprendre(e);
        chemin = cheminDe(e) - 1;
        heure = heureDe(cheminDe(e)) - 1;
      }
      expect(cheminDe(e)).toBeGreaterThan(chemin);
      chemin = cheminDe(e);
      expect(heureDe(chemin)).toBeGreaterThanOrEqual(heure);
      heure = heureDe(chemin);
      if (e.pas > 400000) throw new Error('le vol ne finit pas');
    }
    expect(e.mode).toBe('fini');
    expect(chemin).toBe(BOUT);
    expect(heureDe(DEBUT.sortie)).toBe(0);
    expect(heureDe(BOUT)).toBe(1024);
  });

  it('une image ne change pas l’état du vol, et le décor avance', () => {
    const e = volNeuf(5, 'sarre');
    for (let i = 0; i < 300; i++) avancer(e, { x: 0, y: 0, tir: true, doigt: null });
    const avant = JSON.stringify(e);
    const rendu = new RenduDuVol(e);
    const a = image();
    rendu.dessiner(a.mots, 0);
    expect(JSON.stringify(e)).toBe(avant);
    for (let i = 0; i < 20; i++) avancer(e, { x: 0, y: 0, tir: false, doigt: null });
    const b = image();
    rendu.dessiner(b.mots, 0);
    let autres = 0;
    for (let i = 0; i < COTE; i++) if (a.mots[i] !== b.mots[i]) autres++;
    expect(autres).toBeGreaterThan(500);
  });

  it('le récit de la défaite s’écrit avec la police du jeu, sans reproche', () => {
    for (const ligne of RECIT_DE_LA_DEFAITE) {
      expect(ligne.length).toBeLessThanOrEqual(38);
      for (const c of ligne) expect(c === ' ' || FONT_CHARS.includes(c), c).toBe(true);
    }
  });
});

describe('Le vol : les commandes', () => {
  it('le clavier, par place de touche : les flèches et Espace', () => {
    const c = commandesVides();
    lireLesCommandes(['ArrowUp', 'ArrowRight', 'Space'], null, null, c);
    expect(c).toEqual({ x: 1, y: -1, tir: true, doigt: null });
    lireLesCommandes(['KeyA', 'KeyS'], null, null, c);
    expect(c).toEqual({ x: -1, y: 1, tir: false, doigt: null });
    lireLesCommandes(['ArrowLeft', 'ArrowRight'], null, null, c);
    expect(c.x).toBe(0);
  });

  it('la manette : la croix ou le stick, le bouton du bas', () => {
    const c = commandesVides();
    lireLesCommandes([], manette({ left: true, south: true }), null, c);
    expect(c).toEqual({ x: -1, y: 0, tir: true, doigt: null });
    lireLesCommandes([], manette({ x: 0.5, y: -0.25 }), null, c);
    expect(c.x).toBe(0.5);
    expect(c.y).toBe(-0.25);
    expect(DISPOSITIONS.evasion.croix).toBe('huit');
  });

  it('le doigt : sur l’image seulement, et pas quand la manette est tenue', () => {
    const c = commandesVides();
    const doigt = { x: 100, y: 80 };
    expect(lireLesCommandes([], null, doigt, c).doigt).toBe(doigt);
    expect(lireLesCommandes([], manette({}), doigt, c).doigt).toBe(doigt);
    expect(lireLesCommandes([], manette({ right: true }), doigt, c).doigt).toBeNull();
    expect(lireLesCommandes([], null, { x: -4, y: 80 }, c).doigt).toBeNull();
    expect(lireLesCommandes([], null, { x: 100, y: H }, c).doigt).toBeNull();
  });
});

describe('Le vol : il se finit avec des commandes simples', () => {
  /** Un joueur qui ne regarde rien : il tient le tir et monte et descend, lentement. À chaque défaite, il repart. */
  function joueurSimple(graine: number): { pas: number; reprises: number; fin: boolean } {
    const e = volNeuf(graine);
    const c: CommandesDuVol = { x: 0, y: 0, tir: true, doigt: null };
    let fin = false;
    while (e.mode !== 'fini' && e.pas < 200000) {
      // À chaque reprise, il change un peu de rythme : il ne refait pas deux fois la même erreur.
      const periode = 160 + e.reprises * 14;
      c.y = e.pas % periode < periode / 2 ? -0.7 : 0.7;
      avancer(e, c);
      if (aSignale(e, 'fin')) fin = true;
      if (e.mode === 'defaite') reprendre(e);
    }
    return { pas: e.pas, reprises: e.reprises, fin };
  }

  it(
    'tenir le tir, monter et descendre : on arrive au matin, en repartant après chaque défaite',
    () => {
      for (const graine of [1, 42, 1986]) {
        const r = joueurSimple(graine);
        expect(r.fin, `graine ${graine}`).toBe(true);
        // Peu de défaites : l'épreuve ne punit pas.
        expect(r.reprises, `graine ${graine}`).toBeLessThanOrEqual(12);
      }
    },
    LONG,
  );
});
