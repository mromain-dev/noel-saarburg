import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { rgb } from '../src/gfx/palette';
import { tableDeLHeure } from '../src/route/ciel';
import { GRAINE_DU_JEU } from '../src/route/code';
import { C, PALETTE } from '../src/route/dessins';
import { type EtatDeLaRoute, etatDeDepart } from '../src/route/etat';
import { GENRE, PHARES, couleurDesPhares, phares } from '../src/route/lumiere';
import { HORIZON, RECUL, VUE_H } from '../src/route/projection';
import { BRILLE, RenduDeLaRoute, type ReglagesDuRendu, allumees } from '../src/route/rendu';
import { TRONCON, tracer } from '../src/route/trace';
import { LONG, maxCouleursParLigne } from './couleurs';

const palette = PALETTE.map(rgb);
/** Le haut de l'écran (l'année, le temps) est écrit par-dessus : on ne regarde que dessous. */
const SOUS_LE_HAUT = 20;

function etat(etape: number, z: number): EtatDeLaRoute {
  const e = etatDeDepart(GRAINE_DU_JEU, etape);
  e.mode = 'course';
  e.z = z;
  return e;
}

function rendre(e: EtatDeLaRoute, reglages: Partial<ReglagesDuRendu>): { rgba: Uint8ClampedArray; rendu: RenduDeLaRoute } {
  const rendu = new RenduDeLaRoute();
  Object.assign(rendu.reglages, reglages);
  const rgba = new Uint8ClampedArray(W * H * 4);
  rendu.dessiner(e, 0, rgba);
  return { rgba, rendu };
}

const clarte = (rgba: Uint8ClampedArray, j: number) => 0.3 * rgba[j * 4] + 0.59 * rgba[j * 4 + 1] + 0.11 * rgba[j * 4 + 2];

/** La clarté moyenne des pixels de chaussée sur une ligne. */
function chaussee(rgba: Uint8ClampedArray, rendu: RenduDeLaRoute, y: number): number {
  let s = 0;
  let n = 0;
  for (let x = 0; x < W; x++) {
    const j = y * W + x;
    const i = rendu.indices[j];
    if (i !== C.route && i !== C.route2) continue;
    s += clarte(rgba, j);
    n++;
  }
  expect(n).toBeGreaterThan(10);
  return s / n;
}

/** La position du tunnel de la deuxième étape et d'une de ses lampes, en son milieu. */
function lampeDuTunnel(): number {
  const t = tracer(GRAINE_DU_JEU, 1);
  const tunnel = t.passages.find((p) => p.type === 'tunnel');
  expect(tunnel).toBeDefined();
  if (!tunnel) return 0;
  const j = Math.ceil((tunnel.debut + tunnel.fin) / 2 / TRONCON / 5) * 5;
  return j * TRONCON + 0.7 * TRONCON;
}

describe('la lumière de la route (src/route/lumiere.ts, src/route/rendu.ts)', () => {
  it('les phares : rien derrière eux ni en hauteur, autant à gauche qu’à droite, moins fort au loin', () => {
    expect(phares(0, 0, PHARES.z - 0.5, 0, 1, 0)).toBe(0);
    expect(phares(0, 4, 20, 0, 0, -1)).toBe(0);
    expect(phares(1, 0, 15, 0, 1, 0)).toBeCloseTo(phares(-1, 0, 15, 0, 1, 0), 9);
    expect(phares(0, 0, 15, 0, 1, 0)).toBeGreaterThan(phares(0, 0, 80, 0, 1, 0));
    // Le dos d'un objet ne reçoit rien : il ne regarde pas les phares.
    expect(phares(0, 0.5, 15, 0, 0, 1)).toBe(0);
    // Quand la voiture tourne (cap != 0), le faisceau pivote du côté où elle pointe.
    expect(phares(3, 0, 15, 0, 1, 0, 0.25)).toBeGreaterThan(phares(-3, 0, 15, 0, 1, 0, 0.25));
    expect(phares(-3, 0, 15, 0, 1, 0, -0.25)).toBeGreaterThan(phares(3, 0, 15, 0, 1, 0, -0.25));
    // Jaunes avant 1993.
    expect(couleurDesPhares(1986)[2]).toBeLessThan(couleurDesPhares(2026)[2]);
  });

  it('allume les fenêtres la nuit, et les feux de la voiture la nuit ou dans le tunnel', () => {
    expect(allumees(0, false)[C.vitre]).toBe(C.vitre);
    expect(allumees(1, false)[C.vitre]).toBe(C.fenetre);
    expect(allumees(0, false)[C.feuEteint]).toBe(C.feuEteint);
    expect(allumees(0, true)[C.feuEteint]).toBe(C.feu);
    expect(allumees(0, true)[C.vitre]).toBe(C.vitre);
  });

  it('la nuit, la route est plus claire devant la voiture qu’au loin', () => {
    // Un endroit où la route se voit loin : à 14 mètres (dans les phares) et à 77 mètres.
    const e = etat(0, 1200);
    const ligne = (d: number) => Math.round(HORIZON + 450 / d);
    const avec = rendre(e, { heure: 0.5, brouillard: false });
    expect(chaussee(avec.rgba, avec.rendu, ligne(14))).toBeGreaterThan(2 * chaussee(avec.rgba, avec.rendu, ligne(77)));
    // Sans les phares, la route est aussi sombre devant qu'au loin.
    const sans = rendre(e, { heure: 0.5, brouillard: false, phares: false });
    expect(Math.abs(chaussee(sans.rgba, sans.rendu, ligne(14)) - chaussee(sans.rgba, sans.rendu, ligne(77)))).toBeLessThan(4);
    // De jour, les phares sont éteints.
    const jour = rendre(e, { heure: 0, brouillard: false });
    const jourSans = rendre(e, { heure: 0, brouillard: false, phares: false });
    expect(jour.rgba).toEqual(jourSans.rgba);
  });

  it('le soir, le côté des sapins tourné vers le soleil est plus clair', () => {
    const e = etat(0, 700);
    const { rgba, rendu } = rendre(e, { heure: 0.25, brouillard: false });
    // La lumière reçue : la clarté du pixel, rapportée à celle de sa couleur de jour (les trois verts du sapin).
    const sapin = new Set<number>([C.sapinOmbre, C.sapin, C.sapinClair]);
    let gauche = 0;
    let nG = 0;
    let droite = 0;
    let nD = 0;
    for (let j = SOUS_LE_HAUT * W; j < VUE_H * W; j++) {
      const i = rendu.indices[j];
      if (rendu.genres[j] !== GENRE.rond || !sapin.has(i)) continue;
      const c = palette[i];
      const recue = clarte(rgba, j) / (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]);
      if (rendu.cotes[j] < -64) {
        gauche += recue;
        nG++;
      } else if (rendu.cotes[j] > 64) {
        droite += recue;
        nD++;
      }
    }
    expect(nG).toBeGreaterThan(50);
    expect(nD).toBeGreaterThan(50);
    // Le soleil du soir est bas, à gauche.
    expect(gauche / nG).toBeGreaterThan((droite / nD) * 1.2);
  });

  it('dans le tunnel, le dos de la voiture s’éclaire quand une lampe passe au-dessus', () => {
    const zL = lampeDuTunnel();
    const dosDeLaVoiture = (z: number) => {
      const { rgba, rendu } = rendre(etat(1, z), { heure: 0 });
      let s = 0;
      let n = 0;
      for (let j = 0; j < VUE_H * W; j++) {
        if (rendu.genres[j] !== GENRE.rond || Math.abs(rendu.profondeurs[j] - RECUL) > 0.01) continue;
        if (BRILLE.has(rendu.remplacements[rendu.indices[j]])) continue;
        s += clarte(rgba, j);
        n++;
      }
      expect(n).toBeGreaterThan(500);
      return s / n;
    };
    // Juste avant la lampe, elle éclaire l'avant : le dos reste sombre. Juste après, elle éclaire le dos.
    const avant = dosDeLaVoiture(zL - 1);
    const apres = dosDeLaVoiture(zL + 3);
    expect(apres).toBeGreaterThan(avant * 1.5);
  });

  it('ne brûle rien : la lumière ne dépasse jamais la couleur du dessin', { timeout: LONG }, () => {
    const zL = lampeDuTunnel();
    const scenes: [number, number, number][] = [
      [0, 700, 0],
      [0, 700, 0.25],
      [0, 700, 0.5],
      [1, zL + 2, 0.5],
      [2, 1800, 0.5],
      [4, 200, 1.5],
    ];
    for (const [etape, z, heure] of scenes) {
      const { rgba, rendu } = rendre(etat(etape, z), { heure, brouillard: false });
      let brules = 0;
      for (let j = SOUS_LE_HAUT * W; j < VUE_H * W; j++) {
        if (rendu.genres[j] === GENRE.ciel) continue;
        const c = palette[rendu.remplacements[rendu.indices[j]]];
        for (let k = 0; k < 3; k++) if (rgba[j * 4 + k] > c[k]) brules++;
      }
      expect(brules).toBe(0);
    }
  });

  it('tout éteint, l’image est exactement celle des tables de l’heure', { timeout: LONG }, () => {
    const eteint = { soleil: false, phares: false, lampes: false, brouillard: false, ombre: false };
    for (const heure of [0, 0.25, 0.5, 0.75, 1.1]) {
      const { rgba, rendu } = rendre(etat(0, 700), { ...eteint, heure });
      const table = tableDeLHeure(palette, heure, BRILLE);
      let differents = 0;
      let compares = 0;
      for (let j = SOUS_LE_HAUT * W; j < VUE_H * W; j++) {
        if (rendu.genres[j] === GENRE.ciel) continue;
        const c = table[rendu.remplacements[rendu.indices[j]]];
        if (rgba[j * 4] !== c[0] || rgba[j * 4 + 1] !== c[1] || rgba[j * 4 + 2] !== c[2]) differents++;
        compares++;
      }
      expect(compares).toBeGreaterThan(W * 100);
      expect(differents).toBe(0);
    }
  });

  it('garde 256 couleurs au plus par ligne pour le pixel art, à seize heures de la course', { timeout: LONG }, () => {
    const eteint = { soleil: false, phares: false, lampes: false };
    for (let k = 0; k < 16; k++) {
      const etape = k % 5;
      const t = tracer(GRAINE_DU_JEU, etape);
      const { rgba } = rendre(etat(etape, ((k * 0.41) % 1) * (t.longueur - 10)), { ...eteint, heure: (k / 15) * 1.5 });
      expect(maxCouleursParLigne(rgba, W, H)).toBeLessThanOrEqual(256);
    }
  });

  it('mesure le temps d’une image, avec et sans la lumière', { timeout: LONG }, () => {
    const zL = lampeDuTunnel();
    const mesurer = (reglages: Partial<ReglagesDuRendu>) => {
      const rendu = new RenduDeLaRoute();
      Object.assign(rendu.reglages, reglages);
      const rgba = new Uint8ClampedArray(W * H * 4);
      const scenes = [etat(0, 700), etat(1, zL), etat(2, 1800)];
      for (const e of scenes) rendu.dessiner(e, 0, rgba);
      const t0 = performance.now();
      for (let i = 0; i < 10; i++) for (const e of scenes) rendu.dessiner(e, 0, rgba);
      return (performance.now() - t0) / 30;
    };
    const sans = mesurer({ heure: 0.5, soleil: false, phares: false, lampes: false });
    const avec = mesurer({ heure: 0.5 });
    console.log(`La route : ${sans.toFixed(1)} ms par image sans la lumière, ${avec.toFixed(1)} ms avec.`);
    expect(avec).toBeLessThan(sans * 8 + 20);
  });
});
