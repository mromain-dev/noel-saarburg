import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readMod } from '../src/audio/mod/format';
import { DUREE_MARCHE, TEMPS_MARCHE } from '../src/marche/trajet';
import { sapinDeSaarburg, sapinDeSaarburgCourt } from '../src/music/noel';
import {
  DEBUTS,
  DEBUT_DU_MENU,
  DEBUT_DU_MENU_COURT,
  LIGNES_PAR_MESURE,
  LIGNES_PAR_MOTIF,
  MESURE,
  MORCEAU_COURT,
  ORDRE_DU_MENU_COURT,
  TRANCHES,
  sauterLesCoupes,
  tempsDeLaMesure,
  tempsDeLIntro,
  versLEntiere,
} from '../src/ouverture/musique';
import { COUPS, FIN_INTRO, TEMPS, coupsSonnes, instantDuCoup } from '../src/ouverture/sequence';

/** L'intro courte du premier lancement (PLAN_NARRATION.md) : des tranches de l'intro entière, image et musique. */
describe('l’intro courte', () => {
  it('garde seize mesures, trois motifs tout juste, et dure moins de quarante secondes', () => {
    const mesures = TRANCHES.reduce((n, [a, b]) => n + b - a + 1, 0);
    expect((mesures * LIGNES_PAR_MESURE) % LIGNES_PAR_MOTIF).toBe(0);
    expect(Number.isInteger(ORDRE_DU_MENU_COURT)).toBe(true);
    expect(DEBUT_DU_MENU_COURT).toBeLessThan(40);
    for (let i = 1; i < TRANCHES.length; i++) expect(TRANCHES[i][0]).toBeGreaterThan(TRANCHES[i - 1][1]);
  });

  it('traduit le temps court dans celui de l’intro entière, sans jamais reculer', () => {
    expect(versLEntiere(0)).toBe(tempsDeLaMesure(TRANCHES[0][0]));
    let avant = -1;
    for (let t = 0; t < DEBUT_DU_MENU_COURT + 5; t += 0.02) {
      const e = versLEntiere(t);
      expect(e).toBeGreaterThan(avant);
      avant = e;
    }
    expect(versLEntiere(DEBUT_DU_MENU_COURT)).toBeCloseTo(DEBUT_DU_MENU, 6);
    expect(versLEntiere(DEBUT_DU_MENU_COURT + 3)).toBeCloseTo(DEBUT_DU_MENU + 3, 6);
  });

  it('sans musique, l’image saute les mêmes coupes', () => {
    expect(sauterLesCoupes(0)).toBe(tempsDeLaMesure(TRANCHES[0][0]));
    const dedans = tempsDeLaMesure(TRANCHES[0][0]) + 1;
    expect(sauterLesCoupes(dedans)).toBe(dedans);
    expect(sauterLesCoupes(tempsDeLaMesure(TRANCHES[0][1] + 1) + 0.01)).toBe(tempsDeLaMesure(TRANCHES[1][0]));
    // Un écran joué pas à pas, sans musique, dure autant que la musique courte.
    let entier = sauterLesCoupes(0);
    let pas = 0;
    while (entier < DEBUT_DU_MENU) {
      entier = tempsDeLIntro(entier + 0.02, null, 0, true);
      pas++;
    }
    expect(pas * 0.02).toBeCloseTo(DEBUT_DU_MENU_COURT, 0);
  });

  it('montre le porteur sur le pont, le garçon, deux coups, puis le douzième et le titre', () => {
    const vus = new Set<number>();
    for (let t = 0; t < DEBUT_DU_MENU_COURT; t += 0.02) vus.add(Math.round(versLEntiere(t) * 50) / 50);
    const vu = (t: number) => vus.has(Math.round(t * 50) / 50);
    // La marche : l'arrêt devant la fonderie est coupé, l'arrivée sur le pont et le regard sont gardés.
    expect(vu(DEBUTS.marche + TEMPS_MARCHE.cloche)).toBe(false);
    expect(vu(DEBUTS.marche + TEMPS_MARCHE.arriveePont)).toBe(true);
    expect(vu(DEBUTS.marche + TEMPS_MARCHE.regardFenetre + 1)).toBe(true);
    expect(vu(DEBUTS.marche + DUREE_MARCHE - 0.1)).toBe(true);
    // La fenêtre : le garçon paraît ; trois coups sonnent, le premier, le deuxième et le douzième.
    expect(vu(DEBUTS.fenetre + TEMPS.garconVisible)).toBe(true);
    const sonnes = [];
    for (let k = 1; k <= COUPS; k++) if (vu(DEBUTS.fenetre + instantDuCoup(k))) sonnes.push(k);
    expect(sonnes).toEqual([1, 2, COUPS]);
    expect(coupsSonnes(TEMPS.dernierCoup)).toBe(COUPS);
    // Le titre s'écrit en entier.
    for (let t = TEMPS.titre; t < FIN_INTRO; t += 0.5) expect(vu(DEBUTS.fenetre + t)).toBe(true);
  });

  it('a sa musique : les mesures gardées, recopiées de la partition entière, puis la boucle de l’écran titre', () => {
    const entier = sapinDeSaarburg();
    const court = sapinDeSaarburgCourt();
    const lignes = (m: typeof entier) => m.patterns.flat();
    const le = lignes(entier);
    const lc = lignes(court);
    let l = 0;
    TRANCHES.forEach(([a, b], i) => {
      for (let k = (a - 1) * LIGNES_PAR_MESURE; k < b * LIGNES_PAR_MESURE; k++, l++) {
        // La première ligne d'une tranche peut couper une voie ; la deuxième peut porter la commande du filtre.
        if (k === (a - 1) * LIGNES_PAR_MESURE || (i === 0 && l < LIGNES_PAR_MESURE)) {
          for (let v = 0; v < 4; v++) expect(lc[l][v].period).toBe(le[k][v].period);
        } else expect(lc[l]).toEqual(le[k]);
      }
    });
    expect(l).toBe(ORDRE_DU_MENU_COURT * LIGNES_PAR_MOTIF);
    expect(lc.slice(l)).toEqual(le.slice(Math.round(DEBUT_DU_MENU / MESURE) * LIGNES_PAR_MESURE));
    expect(court.restart).toBe(ORDRE_DU_MENU_COURT);
  });

  it('son fichier est à jour (npm run musique)', () => {
    const fichier = readMod(new Uint8Array(readFileSync(new URL(`../music/${MORCEAU_COURT}`, import.meta.url))));
    expect(fichier.patterns).toEqual(sapinDeSaarburgCourt().patterns);
  });
});
