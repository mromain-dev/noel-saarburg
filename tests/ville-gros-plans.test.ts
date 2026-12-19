import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { COULEURS_MAX, H, PAS, W } from '../src/config';
import { EcranAnime, type ImageIndexee, indexer } from '../src/gfx/cycle';
import { rgb } from '../src/gfx/palette';
import { HABITANTS, type Habitant } from '../src/ville/carte';
import { NUANCE_MAX, TREMBLEMENT, ZONES, type Zone, cyclesDuGrosPlan } from '../src/ville/cyclesDesGrosPlans';
import { etatDeDepart } from '../src/ville/etat';
import { DIALOGUES, YEUX, yeuxFermes, zoneDeLOeil } from '../src/ville/habitants';
import { GROS_PLAN } from '../src/ville/interface';
import { RenduDuDialogue } from '../src/ville/renduDuDialogue';
import { maxCouleursParLigne } from './couleurs';

const lire = (h: Habitant) => {
  const palette = (JSON.parse(readFileSync(new URL(`../assets/ville/gros-plan-${h}.palette.json`, import.meta.url), 'utf8')) as { palette: string[] }).palette;
  const png = PNG.sync.read(readFileSync(new URL(`../assets/ville/gros-plan-${h}.png`, import.meta.url)));
  return indexer(png.data, png.width, png.height, palette);
};
const grosPlans = Object.fromEntries(HABITANTS.map((h) => [h, lire(h)])) as Record<Habitant, ImageIndexee>;
const ecrans = Object.fromEntries(HABITANTS.map((h) => [h, new EcranAnime(grosPlans[h], cyclesDuGrosPlan(h, grosPlans[h]))])) as Record<Habitant, EcranAnime>;

/** Les zones d'un habitant, à plat, avec leur nom. */
const zonesDe = (h: Habitant): [string, Zone][] =>
  Object.entries(ZONES[h]).flatMap(([nom, z]) => (Array.isArray(z) ? z.map((v, k): [string, Zone] => [`${nom} ${k + 1}`, v]) : [[nom, z as Zone]]));
const dans = (z: Zone, x: number, y: number) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h;

describe('le feu et l’eau des gros plans (src/ville/cyclesDesGrosPlans.ts)', () => {
  it('chaque zone de feu et d’eau a des pixels qui bougent ; ailleurs, rien ne bouge, ni le visage ni les yeux', () => {
    for (const h of HABITANTS) {
      const e = ecrans[h];
      const zones = zonesDe(h);
      const lw = grosPlans[h].largeur;
      for (const [nom, z] of zones) {
        let n = 0;
        for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) if (e.cycleDuPixel[y * lw + x] >= 0) n++;
        expect(n, `${h}, ${nom}`).toBeGreaterThanOrEqual(5);
      }
      const yeux = YEUX[h].map(zoneDeLOeil);
      for (let y = 0; y < 160; y++) {
        for (let x = 0; x < lw; x++) {
          if (e.cycleDuPixel[y * lw + x] < 0) continue;
          expect(zones.some(([, z]) => dans(z, x, y)), `${h} (${x}, ${y})`).toBe(true);
          expect(yeux.some((o) => x >= o.x && x < o.x + o.largeur && y >= o.y && y < o.y + o.hauteur), `${h} (${x}, ${y})`).toBe(false);
        }
      }
    }
  });

  it('prend ses teintes dans la palette du gros plan : l’écran ne gagne aucune couleur', () => {
    for (const h of HABITANTS) expect(ecrans[h].paletteEtendue, h).toEqual(grosPlans[h].palette);
  });

  it('bouge : chaque zone change d’un instant à l’autre', () => {
    for (const h of HABITANTS) {
      for (const [nom, z] of zonesDe(h)) {
        let change = false;
        for (const t of [0.1, 0.2, 0.35, 0.5]) {
          for (let y = z.y; y < z.y + z.h && !change; y++) for (let x = z.x; x < z.x + z.w; x++) if (ecrans[h].registre(x, y, 0) !== ecrans[h].registre(x, y, t)) change = true;
        }
        expect(change, `${h}, ${nom}`).toBe(true);
      }
    }
  });

  it('la lueur du feu tremble sans changer de teinte : chaque teinte ne passe qu’à ses voisines de même nuance', () => {
    const nuance = (c: string) => {
      const [r, g, b] = rgb(c);
      return [g / Math.max(1, r), b / Math.max(1, r)];
    };
    let lueurs = 0;
    for (const h of HABITANTS) {
      for (const c of cyclesDuGrosPlan(h, grosPlans[h])) {
        if (c.rampe.length !== TREMBLEMENT.length) continue;
        lueurs++;
        const [g0, b0] = nuance(c.rampe[0]);
        for (const teinte of c.rampe) {
          const [g, b] = nuance(teinte);
          expect(Math.hypot(g - g0, b - b0), `${h} ${c.rampe[0]} → ${teinte}`).toBeLessThanOrEqual(NUANCE_MAX + 1e-9);
        }
      }
    }
    // La forge et la lanterne.
    expect(lueurs).toBeGreaterThan(20);
  });

  it('l’écran de dialogue garde 256 couleurs au plus par ligne pendant que le feu et l’eau bougent', () => {
    const palette = (JSON.parse(readFileSync(new URL('../assets/marche/marche.palette.json', import.meta.url), 'utf8')) as { palette: string[] }).palette;
    const rendu = new RenduDuDialogue(grosPlans, palette);
    for (const h of HABITANTS) {
      const images = new Set<string>();
      for (let pas = 0; pas < 100; pas += 7) {
        const etat = { ...etatDeDepart(), mode: 'dialogue' as const, pas, dialogue: { habitant: h, noeud: Object.keys(DIALOGUES[h].noeuds)[0], ecoule: 999, choix: 0 } };
        const sortie = new Uint8Array(W * H * 4);
        rendu.dessiner(etat, sortie);
        expect(maxCouleursParLigne(sortie, W, H), `${h}, pas ${pas}`).toBeLessThanOrEqual(COULEURS_MAX);
        images.add(Buffer.from(sortie).toString('base64'));
      }
      // Le gros plan bouge à l'écran (de 0 à 2 s).
      expect(images.size, h).toBeGreaterThan(5);
    }
    // Un gros plan dessiné par code, faute d'image, ne bouge pas (hors clignement des yeux).
    const sansImage = new RenduDuDialogue({}, palette);
    const grosPlan = (pas: number) => {
      expect(yeuxFermes('veilleur', pas)).toBe(false);
      const sortie = new Uint8Array(W * H * 4);
      sansImage.dessiner({ ...etatDeDepart(), mode: 'dialogue', pas, dialogue: { habitant: 'veilleur', noeud: Object.keys(DIALOGUES.veilleur.noeuds)[0], ecoule: 999, choix: 0 } }, sortie);
      return sortie.subarray(GROS_PLAN.y * W * 4, (GROS_PLAN.y + GROS_PLAN.hauteur) * W * 4);
    };
    expect(grosPlan(11)).toEqual(grosPlan(11 + Math.round(0.5 / PAS)));
  });
});
