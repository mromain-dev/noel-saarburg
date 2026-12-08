import { describe, expect, it } from 'vitest';
import { GRAINE_DU_JEU } from '../src/route/code';
import { PENCHE_PAR_PAS, POINTE, POINTE_HORS, avancer, reprendre, traceEnCours } from '../src/route/conduite';
import { type EtatDeLaRoute, PAS_PAR_SECONDE, etatDeDepart } from '../src/route/etat';
import { ETAPES, TRONCON } from '../src/route/trace';
import { pilote, piloteToutDroit, rouler } from './route-pilote';

const LONG = 60_000;

/** Un état en course, le compte à rebours passé. */
function enCourse(graine = GRAINE_DU_JEU, etape = 0): EtatDeLaRoute {
  const e = etatDeDepart(graine, etape);
  rouler(e, () => ({ volant: 0, gaz: 0, frein: 0, radio: false }), (x) => x.mode === 'course');
  return e;
}

describe('la conduite (src/route/conduite.ts)', () => {
  it('compte trois secondes avant de partir', () => {
    const e = etatDeDepart(GRAINE_DU_JEU);
    const ev = rouler(e, piloteToutDroit, (x) => x.mode === 'course');
    expect(ev.get('compte')).toBe(3);
    expect(ev.get('partez')).toBe(1);
    expect(e.pas).toBe(3 * PAS_PAR_SECONDE);
    expect(e.z).toBe(0);
  });

  it('atteint la pointe en moins de dix secondes, gaz à fond, et ne la dépasse jamais', () => {
    const e = enCourse();
    let pas = 0;
    let max = 0;
    while (pas < 15 * PAS_PAR_SECONDE) {
      // Tout droit, la voiture tenue au milieu (le premier virage ne compte pas ici).
      e.x = 0;
      avancer(e, piloteToutDroit());
      pas++;
      max = Math.max(max, e.vitesse);
      if (e.vitesse >= POINTE - 1e-9 && pas < 10 * PAS_PAR_SECONDE) break;
    }
    expect(pas).toBeLessThan(10 * PAS_PAR_SECONDE);
    expect(max).toBeLessThanOrEqual(POINTE + 1e-9);
  });

  it('penche la voiture à l’image pas à pas : chaque pose du virage se voit, même au clavier', () => {
    const e = enCourse();
    const droite = { volant: 1, gaz: 1, frein: 0, radio: false };
    // À l'arrêt, braquer le volant ne fait pas pivoter la caisse sur place.
    for (let k = 0; k < 5; k++) avancer(e, { volant: 1, gaz: 0, frein: 0, radio: false });
    expect(e.cap).toBe(0);
    expect(e.penche).toBe(0);

    // En mouvement, l'inclinaison progresse d'au plus PENCHE_PAR_PAS par pas jusqu'au virage franc.
    e.vitesse = 28;
    let precedent = e.penche;
    for (let k = 0; k < 40; k++) {
      e.x = 0;
      e.vitesse = 28;
      avancer(e, droite);
      expect(e.penche - precedent).toBeLessThanOrEqual(PENCHE_PAR_PAS + 1e-9);
      expect(e.penche - precedent).toBeGreaterThanOrEqual(-PENCHE_PAR_PAS - 1e-9);
      precedent = e.penche;
    }
    expect(e.volant).toBeGreaterThan(0.8);
    expect(e.penche).toBeGreaterThan(0.6);
  });

  it('sort de la route dans un virage sans volant, y reste en tournant', () => {
    const t = traceEnCours(enCourse());
    const virage = t.virages.find((v) => Math.abs(v.courbure) > 0.5) ?? t.virages[0];
    const avant = (virage.debut - 5) * TRONCON;
    for (const qui of ['sans', 'avec'] as const) {
      const e = enCourse();
      // Le pilote mène la voiture juste avant le virage, à bonne allure.
      rouler(e, pilote, (x) => x.z >= avant || x.mode !== 'course', LONG);
      expect(e.mode).toBe('course');
      let sorti = false;
      rouler(
        e,
        (x) => (qui === 'sans' ? piloteToutDroit() : pilote(x)),
        (x) => {
          if (Math.abs(x.x) > 1) sorti = true;
          return x.z >= virage.fin * TRONCON || x.mode !== 'course';
        },
        LONG,
      );
      expect(sorti, qui).toBe(qui === 'sans');
    }
  });

  it('tombe sous le tiers de la pointe hors de la route', () => {
    const e = enCourse();
    rouler(e, piloteToutDroit, () => false, 8 * PAS_PAR_SECONDE);
    e.x = 2;
    // Deux secondes dans la neige, sans rien heurter : on tient la voiture hors de la route, entre les sapins.
    for (let i = 0; i < 2 * PAS_PAR_SECONDE; i++) {
      e.x = 1.3;
      e.mode = 'course';
      avancer(e, piloteToutDroit());
    }
    expect(e.vitesse).toBeLessThanOrEqual(POINTE * POINTE_HORS + 1e-9);
    expect(e.vitesse).toBeLessThan(POINTE / 3);
  });

  it('s’arrête net contre un tronc, deux secondes, puis repart du côté libre', () => {
    const e = enCourse();
    const t = traceEnCours(e);
    const tronc = t.dangers.find((d) => d.type === 'tronc');
    expect(tronc).toBeDefined();
    if (!tronc) return;
    e.z = tronc.z - 20;
    e.x = tronc.x;
    e.vitesse = 30;
    const ev = rouler(e, () => ({ volant: 0, gaz: 1, frein: 0, radio: false }), (_x, ev) => ev.includes('choc'), 200);
    expect(ev.get('choc')).toBe(1);
    expect(e.mode).toBe('choc');
    expect(e.vitesse).toBe(0);
    rouler(e, piloteToutDroit, (x) => x.mode === 'course', 200);
    expect(Math.sign(e.x)).toBe(-Math.sign(tronc.x));
    // Il ne heurte plus rien en repartant tout droit.
    const apres = rouler(e, piloteToutDroit, () => false, 100);
    expect(apres.get('choc')).toBeUndefined();
  });

  it('rend du temps aux points de contrôle et recule l’année au dernier de l’étape', () => {
    const e = enCourse();
    const r = ETAPES[0];
    let temps = 0;
    const ev = rouler(
      e,
      pilote,
      (x, ev) => {
        if (ev.includes('controle') && x.controles === 1) temps = x.temps;
        return ev.includes('annee') || x.mode === 'defaite';
      },
      LONG,
    );
    expect(ev.get('controle')).toBe(r.controles);
    expect(temps).toBeGreaterThan(0);
    expect(e.etape).toBe(1);
    expect(e.annee).toBe(2016);
    expect(e.controles).toBe(0);
    expect(e.z).toBeLessThan(60);
    expect(e.eclat).toBeGreaterThan(0);
  });

  it('se finit étape par étape avec le pilote de test, et pas sans tourner', () => {
    for (let etape = 0; etape < ETAPES.length; etape++) {
      const e = enCourse(GRAINE_DU_JEU, etape);
      rouler(e, pilote, (x, ev) => ev.includes('annee') || ev.includes('arrivee') || x.mode === 'defaite', LONG);
      expect(e.mode, `étape ${etape}`).not.toBe('defaite');
      expect(e.defaites).toBe(0);
      const droit = enCourse(GRAINE_DU_JEU, etape);
      rouler(droit, piloteToutDroit, (x, ev) => ev.includes('annee') || ev.includes('arrivee') || x.mode === 'defaite', LONG);
      expect(droit.mode, `étape ${etape}, tout droit`).toBe('defaite');
    }
  });

  it('court toute la course, de 2026 à 1986, sur cinq graines', () => {
    for (const graine of [GRAINE_DU_JEU, 1, 42, 123456789, 2 ** 39 + 7]) {
      const e = enCourse(graine);
      rouler(e, pilote, (x) => x.mode === 'fini' || x.mode === 'defaite', 50 * 60 * 20);
      expect(e.mode, `graine ${graine}`).toBe('fini');
      expect(e.annee).toBe(1986);
    }
  });

  it('reprend au dernier point de contrôle après la défaite', () => {
    const e = enCourse();
    rouler(e, pilote, (x) => x.controles >= 2, LONG);
    const t = traceEnCours(e);
    e.temps = 1;
    rouler(e, pilote, (x) => x.mode === 'defaite', 10);
    expect(e.mode).toBe('defaite');
    reprendre(e);
    expect(e.mode).toBe('depart');
    expect(e.z).toBe(t.controles[1]);
    expect(e.temps).toBe(ETAPES[0].temps.depart * PAS_PAR_SECONDE);
  });

  it('rejoue la même course pour la même graine et les mêmes commandes', () => {
    const a = enCourse();
    const b = enCourse();
    rouler(a, pilote, () => false, 40 * PAS_PAR_SECONDE);
    rouler(b, pilote, () => false, 40 * PAS_PAR_SECONDE);
    expect(a).toEqual(b);
    expect(a.z).toBeGreaterThan(500);
  });

  it('change de station d’un appui', () => {
    const e = enCourse();
    const ev = avancer(e, { volant: 0, gaz: 0, frein: 0, radio: true });
    expect(ev).toContain('station');
    expect(e.station).toBe(1);
  });
});
