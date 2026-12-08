import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { rgb } from '../src/gfx/palette';
import { tableDeLHeure } from '../src/route/ciel';
import { GRAINE_DU_JEU } from '../src/route/code';
import { C, PALETTE } from '../src/route/dessins';
import { type EtatDeLaRoute, etatDeDepart } from '../src/route/etat';
import {
  GENRE,
  PHARES,
  assombrissementDistanceNuit,
  couleurDesPhares,
  eclairageDistanceNuit,
  phares,
} from '../src/route/lumiere';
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

  it('ne brûle rien : la lumière pliée (ambiance, soleil et route par distance) ne dépasse jamais la couleur du dessin', { timeout: LONG }, () => {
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
      // Les feux et lampes utilisent un mode additif (ADD) ; toute la lumière pliée (soleil + route par distance) respecte la palette.
      const { rgba, rendu } = rendre(etat(etape, z), { heure, brouillard: false, phares: true, lampes: false });
      let brules = 0;
      for (let j = SOUS_LE_HAUT * W; j < VUE_H * W; j++) {
        if (rendu.genres[j] === GENRE.ciel) continue;
        const c = palette[rendu.remplacements[rendu.indices[j]]];
        for (let k = 0; k < 3; k++) if (rgba[j * 4 + k] > c[k]) brules++;
      }
      expect(brules).toBe(0);
    }
  });

  it('module la luminosité nocturne de la route par distance Z (falloff façon Lotus Turbo Challenge)', () => {
    expect(eclairageDistanceNuit(10)).toBe(1);
    expect(eclairageDistanceNuit(20)).toBeGreaterThan(eclairageDistanceNuit(45));
    expect(eclairageDistanceNuit(65)).toBe(0);
    expect(assombrissementDistanceNuit(10, 1)).toBe(1);
    expect(assombrissementDistanceNuit(90, 1)).toBeLessThan(0.8);
    expect(assombrissementDistanceNuit(90, 0)).toBe(1);
  });

  it('ancre les feux arrière sur le sprite sans trembler ni dériver entre fraction = 0 et fraction = 0.5', () => {
    const e0 = etat(0, 1200);
    e0.vitesse = 0;
    e0.vx = 2.0;
    e0.penche = 0.7;
    e0.tassement = 0.6;
    e0.freine = 0;

    const rSans = new RenduDeLaRoute();
    Object.assign(rSans.reglages, { heure: 0.5, brouillard: false, phares: false, lampes: false });
    const rAvec = new RenduDeLaRoute();
    Object.assign(rAvec.reglages, { heure: 0.5, brouillard: false, phares: false, lampes: true });

    const mesurer = (frac: number) => {
      const rgbaSans = new Uint8ClampedArray(W * H * 4);
      const rgbaAvec = new Uint8ClampedArray(W * H * 4);
      rSans.dessiner(e0, frac, rgbaSans);
      rAvec.dessiner(e0, frac, rgbaAvec);

      let sxFeu = 0;
      let syFeu = 0;
      let nFeu = 0;
      let sxHalo = 0;
      let syHalo = 0;
      let wHalo = 0;
      for (let y = 165; y < 215; y++) {
        for (let x = W / 2 - 45; x < W / 2 + 45; x++) {
          const j = y * W + x;
          if (rAvec.indices[j] === C.feuEteint && Math.abs(rAvec.profondeurs[j] - RECUL) < 0.01) {
            sxFeu += x + 0.5;
            syFeu += y + 0.5;
            nFeu++;
          }
          const d = Math.max(0, rgbaAvec[j * 4] - rgbaSans[j * 4]);
          if (d > 10) {
            sxHalo += (x + 0.5) * d;
            syHalo += (y + 0.5) * d;
            wHalo += d;
          }
        }
      }
      return {
        feuX: sxFeu / nFeu,
        feuY: syFeu / nFeu,
        haloX: sxHalo / wHalo,
        haloY: syHalo / wHalo,
        wHalo,
      };
    };

    const m0 = mesurer(0);
    const m5 = mesurer(0.5);
    expect(m0.wHalo).toBeGreaterThan(200);
    // Le sprite se déplace latéralement entre fraction = 0 et fraction = 0.5, et les halos restent verrouillés sur les feux.
    expect(m5.feuX).toBeGreaterThan(m0.feuX + 1.5);
    expect(Math.abs(m0.haloX - m0.feuX)).toBeLessThan(1.0);
    expect(Math.abs(m0.haloY - m0.feuY)).toBeLessThan(1.0);
    expect(Math.abs(m5.haloX - m5.feuX)).toBeLessThan(1.0);
    expect(Math.abs(m5.haloY - m5.feuY)).toBeLessThan(1.0);
  });

  it('affiche les feux arrière de Peter la nuit, les amplifie au freinage et les éteint de jour sans frein', () => {
    const eRepos = etat(0, 1200);
    eRepos.freine = 0;
    const jourSansFrein = rendre(eRepos, { heure: 0, brouillard: false, phares: false, lampes: true });
    const jourSansLampes = rendre(eRepos, { heure: 0, brouillard: false, phares: false, lampes: false });
    expect(jourSansFrein.rgba).toEqual(jourSansLampes.rgba);

    const sansLampes = rendre(eRepos, { heure: 0.5, brouillard: false, phares: false, lampes: false });
    const nuitRepos = rendre(eRepos, { heure: 0.5, brouillard: false, phares: false, lampes: true });

    const eFreine = etat(0, 1200);
    eFreine.freine = 1;
    const nuitFreine = rendre(eFreine, { heure: 0.5, brouillard: false, phares: false, lampes: true });

    // Somme du canal rouge dans la zone arrière de la voiture de Peter (bas de voiture ~203, feux ~184).
    const rougeArriere = (rgba: Uint8ClampedArray) => {
      let s = 0;
      for (let y = 170; y < 205; y++) {
        for (let x = W / 2 - 28; x < W / 2 + 28; x++) {
          s += rgba[(y * W + x) * 4];
        }
      }
      return s;
    };
    const rBase = rougeArriere(sansLampes.rgba);
    const rRepos = rougeArriere(nuitRepos.rgba);
    const rFreine = rougeArriere(nuitFreine.rgba);
    expect(rRepos).toBeGreaterThan(rBase + 200);
    expect(rFreine).toBeGreaterThan(rRepos + 800);
  });

  it('trace deux traînées lumineuses rouges en continuité du mouvement 3D lors des virages', () => {
    const eDroit = etat(0, 1200);
    eDroit.vitesse = 35;
    eDroit.cap = 0;
    eDroit.vx = 0;
    const droit = rendre(eDroit, { heure: 0.5, brouillard: false, phares: false, lampes: true });

    const eVirage = etat(0, 1200);
    eVirage.vitesse = 35;
    eVirage.cap = 0.25;
    eVirage.vx = 0.9;
    eVirage.glisse = 0.5;
    const virage = rendre(eVirage, { heure: 0.5, brouillard: false, phares: false, lampes: true });

    // Virage à droite (cap > 0, vx > 0) -> traînées qui s'étirent vers la gauche et le bas derrière les deux feux.
    let rougeGaucheDroit = 0;
    let rougeGaucheVirage = 0;
    for (let y = 180; y < 220; y++) {
      for (let x = W / 2 - 48; x < W / 2 - 20; x++) {
        rougeGaucheDroit += droit.rgba[(y * W + x) * 4];
        rougeGaucheVirage += virage.rgba[(y * W + x) * 4];
      }
    }
    expect(rougeGaucheVirage).toBeGreaterThan(rougeGaucheDroit + 200);

    // Enchaînement virage à droite -> virage à gauche : le ruban s'infléchit progressivement dans le nouveau sens.
    const rSeq = new RenduDeLaRoute();
    Object.assign(rSeq.reglages, { heure: 0.5, brouillard: false, phares: false, lampes: true });
    const buf = new Uint8ClampedArray(W * H * 4);
    const eSeq = etat(0, 1200);
    eSeq.vitesse = 35;
    for (let p = 1; p <= 10; p++) {
      eSeq.pas = p;
      eSeq.cap = 0.25;
      eSeq.vx = 0.9;
      eSeq.glisse = 0.4;
      rSeq.dessiner(eSeq, 0, buf);
    }
    for (let p = 11; p <= 28; p++) {
      eSeq.pas = p;
      eSeq.cap = -0.25;
      eSeq.vx = -0.9;
      eSeq.glisse = 0.4;
      rSeq.dessiner(eSeq, 0, buf);
    }
    let rougeDroiteApres = 0;
    for (let y = 180; y < 220; y++) {
      for (let x = W / 2 + 20; x < W / 2 + 48; x++) {
        rougeDroiteApres += buf[(y * W + x) * 4];
      }
    }
    expect(rougeDroiteApres).toBeGreaterThan(rougeGaucheDroit + 200);
  });

  it('rend visibles les feux arrière et phares du trafic adverse la nuit même loin sur l’horizon', () => {
    const e = etat(0, 1200);
    e.vehicules = [
      { sorte: 'voiture', z: e.z + 110, x: 0.4, v: 18, croisiere: 18, couleur: 1, annee: 2026, contact: 0, suivi: 0, range: false },
      { sorte: 'voiture', z: e.z + 120, x: -0.45, v: -20, croisiere: -20, couleur: 2, annee: 2026, contact: 0, suivi: 0, range: false },
    ];
    const sans = rendre(e, { heure: 0.5, brouillard: true, phares: false, lampes: false });
    const avec = rendre(e, { heure: 0.5, brouillard: true, phares: false, lampes: true });
    let diffRouge = 0;
    let diffBleu = 0;
    for (let y = HORIZON - 5; y < HORIZON + 25; y++) {
      for (let x = 0; x < W; x++) {
        const j = (y * W + x) * 4;
        diffRouge += Math.max(0, avec.rgba[j] - sans.rgba[j]);
        diffBleu += Math.max(0, avec.rgba[j + 2] - sans.rgba[j + 2]);
      }
    }
    // Feux arrière rouges + phares avant chauds visibles loin sur l'horizon.
    expect(diffRouge).toBeGreaterThan(250);
    expect(diffBleu).toBeGreaterThan(50);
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
