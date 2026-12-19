import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import type { Conduite } from '../src/input/conduite';
import { GRAINE_DU_JEU } from '../src/route/code';
import { LONGUEUR_VOITURE, NAISSANCE, avancerLaCirculation, sensDe } from '../src/route/circulation';
import { avancer, reprendre, traceEnCours } from '../src/route/conduite';
import { CHASSE_NEIGE, PASSAGE, arriveSousLaBarriere, barrieresBaissees, entreLesBarrieres, feuxDuPassage, passageANiveau, railsDe } from '../src/route/dangers';
import { C } from '../src/route/dessins';
import { type EtatDeLaRoute, PAS_PAR_SECONDE, type Vehicule, etatDeDepart } from '../src/route/etat';
import { RenduDeLaRoute, allumeesSurLaRoute } from '../src/route/rendu';
import { ETAPES } from '../src/route/trace';
import { LONG, maxCouleursParLigne } from './couleurs';
import { pilote, rouler } from './route-pilote';

const GRAINES = [GRAINE_DU_JEU, 1, 42, 123456789, 2 ** 39 + 7];

/** Un état en pleine course, à l'étape donnée. */
function enCourse(etape: number, z = 300, graine = GRAINE_DU_JEU): EtatDeLaRoute {
  const e = etatDeDepart(graine, etape);
  e.mode = 'course';
  e.attente = 0;
  e.z = z;
  e.vitesse = 0;
  return e;
}

/** Une voiture posée à la main. */
function voiture(e: EtatDeLaRoute, dz: number, x: number, vitesse: number, sorte: Vehicule['sorte'] = 'voiture'): Vehicule {
  const v: Vehicule = { sorte, z: e.z + dz, x, v: vitesse, croisiere: vitesse, couleur: 0, annee: e.annee, contact: 0, suivi: 0, range: false };
  e.vehicules.push(v);
  return v;
}

const aFond: Conduite = { volant: 0, gaz: 1, frein: 0, radio: false };

describe('la circulation (src/route/circulation.ts)', () => {
  it('ne fait naître aucun véhicule dans la vue ni sur Peter : toujours au-delà de la route dessinée', { timeout: LONG }, () => {
    for (const g of GRAINES.slice(0, 3))
      for (let etape = 0; etape < ETAPES.length; etape++) {
        const e = etatDeDepart(g, etape);
        let vus = new Set(e.vehicules);
        rouler(
          e,
          (x) => {
            const c = pilote(x);
            return c;
          },
          (x, ev) => {
            for (const v of x.vehicules) if (!vus.has(v) && !ev.includes('annee')) expect(v.z - x.z).toBeGreaterThanOrEqual(NAISSANCE - 1);
            vus = new Set(x.vehicules);
            return ev.includes('annee') || ev.includes('arrivee') || x.mode === 'defaite';
          },
          50 * 200,
        );
      }
  });

  it('donne la même circulation à la même course conduite pareil', () => {
    const suivre = () => {
      const e = etatDeDepart(42, 1);
      const vus: string[] = [];
      rouler(e, pilote, (x) => {
        if (x.pas % 250 === 0) vus.push(x.vehicules.map((v) => `${v.z.toFixed(2)}:${v.x.toFixed(3)}`).join(','));
        return x.pas > 50 * 60;
      });
      return vus;
    };
    expect(suivre()).toEqual(suivre());
  });

  it('fait suivre aux autres celle de devant, sans la traverser', () => {
    const e = enCourse(0, 300);
    const lente = voiture(e, 100, 0.45, 10);
    const rapide = voiture(e, 70, 0.45, 22);
    const t = traceEnCours(e);
    for (let i = 0; i < 50 * 20; i++) {
      avancerLaCirculation(e, t, 0);
      expect(rapide.z + LONGUEUR_VOITURE).toBeLessThanOrEqual(lente.z + 0.5);
    }
    expect(Math.abs(rapide.v)).toBeLessThan(11);
  });

  it('coûte de la vitesse quand on touche une voiture, jamais la partie', () => {
    // Par l'arrière : on reste derrière elle, à sa vitesse (un peu moins).
    const e = enCourse(0, 300);
    e.vitesse = 40;
    const devant = voiture(e, LONGUEUR_VOITURE + 0.3, 0, 12);
    let touche = false;
    for (let i = 0; i < 10; i++) touche = avancer(e, aFond).includes('touche') || touche;
    expect(touche).toBe(true);
    expect(e.mode).toBe('course');
    expect(e.z + LONGUEUR_VOITURE).toBeLessThanOrEqual(devant.z + 0.5);
    expect(e.vitesse).toBeLessThan(20);
    // De face : on perd plus de la moitié de sa vitesse, et on est rejeté vers sa voie.
    const f = enCourse(0, 300);
    f.vitesse = 40;
    f.x = -0.4;
    voiture(f, LONGUEUR_VOITURE + 0.5, -0.4, -18);
    let deFace = false;
    for (let i = 0; i < 5; i++) deFace = avancer(f, aFond).includes('touche') || deFace;
    expect(deFace).toBe(true);
    expect(f.mode).toBe('course');
    expect(f.vitesse).toBeLessThan(25);
    expect(f.x).toBeGreaterThan(-0.4);
  });

  it('fait reculer l’année de 2026 à 1986, et les voitures sont toujours de l’année de l’étape', { timeout: LONG }, () => {
    const e = etatDeDepart(GRAINE_DU_JEU, 0);
    const annees = [e.annee];
    rouler(e, pilote, (x, ev) => {
      for (const v of x.vehicules) expect(v.annee).toBe(x.annee);
      if (ev.includes('annee')) {
        annees.push(x.annee);
        // Sous l'éclat blanc, celles de l'autre époque ont disparu.
        expect(x.vehicules.length).toBe(0);
      }
      return x.mode === 'arrivee' || x.mode === 'defaite';
    });
    expect(e.mode).toBe('arrivee');
    expect(annees).toEqual([2026, 2016, 2006, 1996, 1986]);
  });

  it('vide la route moins par temps clair que quand la neige tient', () => {
    // Par temps de neige, moins de monde : on croise moins de voitures sur le même chemin.
    const compter = (neige: number) => {
      let n = 0;
      for (const g of GRAINES) {
        const e = enCourse(1, 0, g);
        e.neigeAuSol = neige;
        const t = traceEnCours(e);
        e.vehicules = [];
        let vus = new Set<Vehicule>();
        for (let i = 0; i < 50 * 60; i++) {
          e.z += 0.5;
          avancerLaCirculation(e, t, 0.5);
          for (const v of e.vehicules) if (!vus.has(v)) n++;
          vus = new Set(e.vehicules);
        }
      }
      return n;
    };
    expect(compter(1)).toBeLessThan(compter(0) * 0.85);
  });
});

describe('le chasse-neige (src/route/dangers.ts)', () => {
  it('se range sur le bas-côté quand on le suit de près, sans jamais bloquer plus de quelques secondes', () => {
    const t = traceEnCours(etatDeDepart(GRAINE_DU_JEU, 2));
    expect(t.dangers.filter((d) => d.type === 'chasse-neige').length).toBe(ETAPES[2].dangers.chasseNeige);
    const e = enCourse(2, 400);
    const c = voiture(e, 12, CHASSE_NEIGE.x, CHASSE_NEIGE.vitesse, 'chasse-neige');
    e.chasseNeige = 99;
    e.vitesse = CHASSE_NEIGE.vitesse;
    let pas = 0;
    // Peter le suit, dans sa voie, sans le doubler.
    while (!c.range && pas < 50 * 10) {
      const ecart = c.z - (e.z + LONGUEUR_VOITURE);
      e.x = c.x;
      avancer(e, { volant: 0, gaz: ecart > 6 ? 1 : 0, frein: ecart < 3 ? 1 : 0, radio: false });
      pas++;
    }
    expect(c.range).toBe(true);
    expect(pas).toBeLessThanOrEqual(CHASSE_NEIGE.patience + 2 * PAS_PAR_SECONDE);
    // Rangé, il laisse la route libre : il glisse jusqu'au bas-côté.
    for (let i = 0; i < 50 * 3; i++) avancerLaCirculation(e, t, 0);
    expect(c.x).toBeCloseTo(CHASSE_NEIGE.rangeX, 5);
    expect(Math.abs(e.x - c.x)).toBeGreaterThan(CHASSE_NEIGE.largeur / 2 + 0.22);
  });
});

describe('le passage à niveau (src/route/dangers.ts)', () => {
  /** Roule l'étape 5 avec `qui`, et vérifie à chaque pas que les barrières ne sont jamais baissées sur la voiture. */
  function sansBarriereSurLaVoiture(graine: number, qui: (e: EtatDeLaRoute) => Conduite): EtatDeLaRoute {
    const e = etatDeDepart(graine, 4);
    const t = traceEnCours(e);
    const p = passageANiveau(t);
    expect(p).toBeDefined();
    if (!p) return e;
    const rails = railsDe(p);
    let ferme = false;
    rouler(
      e,
      qui,
      (x, ev) => {
        if (barrieresBaissees(x)) {
          ferme = true;
          expect(entreLesBarrieres(x.z, rails)).toBe(false);
        }
        return x.z > rails + 40 || ev.includes('arrivee') || x.mode === 'defaite' || x.pas > 50 * 150;
      },
      50 * 150,
    );
    expect(ferme || e.passage === 'loin' || e.passage === 'fini').toBe(true);
    return e;
  }

  it('ne baisse jamais ses barrières sur la voiture, avec le pilote, sur cinq graines', { timeout: LONG }, () => {
    for (const g of GRAINES) {
      const e = sansBarriereSurLaVoiture(g, pilote);
      expect(e.mode).not.toBe('defaite');
    }
  });

  it('attend la voiture arrêtée entre ses barrières, puis se ferme quand elle est passée', () => {
    const e = etatDeDepart(GRAINE_DU_JEU, 4);
    const p = passageANiveau(traceEnCours(e));
    expect(p).toBeDefined();
    if (!p) return;
    const rails = railsDe(p);
    // Un conducteur qui s'arrête sur les rails pendant cinq secondes, puis repart.
    let arrete = 0;
    sansBarriereSurLaVoiture(GRAINE_DU_JEU, (x) => {
      if (Math.abs(x.z - rails) < 3 && arrete < 50 * 5) {
        arrete++;
        return { volant: 0, gaz: 0, frein: 1, radio: false };
      }
      return pilote(x);
    });
    expect(arrete).toBeGreaterThan(0);
    expect(PASSAGE.barriere).toBeGreaterThan(5);
  });
});

describe('le temps (src/route/conduite.ts)', () => {
  it('perd à zéro, et la reprise rend le temps de départ de l’étape, au dernier point de contrôle', () => {
    const e = enCourse(1, 900);
    const t = traceEnCours(e);
    e.controles = t.controles.findIndex((c) => c > 900);
    e.temps = 1;
    avancer(e, aFond);
    expect(e.mode).toBe('defaite');
    reprendre(e);
    expect(e.temps).toBe(ETAPES[1].temps.depart * PAS_PAR_SECONDE);
    expect(e.z).toBe(e.controles > 0 ? t.controles[e.controles - 1] : 0);
    expect(e.vehicules.length).toBe(0);
  });
});

describe('l’image de la circulation (src/route/rendu.ts)', () => {
  it('montre les voitures, le chasse-neige, le train et les barrières, sans dépasser 256 couleurs par ligne', { timeout: LONG }, () => {
    const rendu = new RenduDeLaRoute();
    Object.assign(rendu.reglages, { soleil: false, phares: false, lampes: false });
    const rgba = new Uint8ClampedArray(W * H * 4);
    // Des voitures dans les deux sens, à chaque étape.
    for (let etape = 0; etape < ETAPES.length; etape++) {
      const e = enCourse(etape, 500);
      voiture(e, 10, 0.45, 15).couleur = 2;
      voiture(e, 25, -0.45, -18).couleur = 3;
      voiture(e, 40, 0.5, 15, 'chasse-neige');
      rendu.dessiner(e, 0, rgba);
      const ib = rendu.indices;
      expect(ib.includes(C.carrosserie + 2)).toBe(true);
      expect(ib.includes(C.chasseNeige)).toBe(true);
      expect(maxCouleursParLigne(rgba, W, H)).toBeLessThanOrEqual(256);
    }
    // Le passage à niveau : les barrières baissées, puis le train sur les rails.
    const e = etatDeDepart(GRAINE_DU_JEU, 4);
    const rails = railsDe(passageANiveau(traceEnCours(e)) ?? { type: 'passage-a-niveau', debut: 0, fin: 0, droit: true });
    e.mode = 'course';
    e.z = rails - 20;
    e.passage = 'train';
    e.passagePas = 60;
    rendu.dessiner(e, 0, rgba);
    expect(rendu.indices.includes(C.rouge)).toBe(true);
    expect(maxCouleursParLigne(rgba, W, H)).toBeLessThanOrEqual(256);
  });

  it('allume les phares des autres la nuit (jaunes avant 1993), fait tourner le gyrophare, clignoter les feux du passage', () => {
    const e = enCourse(4, 500);
    expect(e.annee).toBe(1986);
    expect(allumeesSurLaRoute(e, 1, false, 0.6)[C.phareEteint]).toBe(C.phareJaune);
    expect(allumeesSurLaRoute(e, 0, false, 0.6)[C.phareEteint]).toBe(C.phareEteint);
    // Par mauvais temps, les phares s'allument aussi de jour.
    expect(allumeesSurLaRoute(e, 0, false, 0.9)[C.phareEteint]).toBe(C.phareJaune);
    const r = enCourse(1, 500);
    expect(allumeesSurLaRoute(r, 1, false, 0.6)[C.phareEteint]).toBe(C.phare);
    // Le gyrophare : allumé, puis éteint.
    const vus = new Set<number>();
    for (let p = 0; p < 32; p++) {
      e.pas = p;
      vus.add(allumeesSurLaRoute(e, 0, false, 0.6)[C.gyroEteint]);
    }
    expect([...vus].sort()).toEqual([C.gyro, C.gyroEteint].sort());
    // Les feux du passage : chacun son tour, et rien quand il est loin.
    e.passage = 'alerte';
    const a = new Set<string>();
    for (let p = 0; p < 80; p++) {
      e.pas = p;
      const m = allumeesSurLaRoute(e, 0, false, 0.6);
      a.add(`${m[C.signalA] === C.feu}/${m[C.signalB] === C.feu}`);
    }
    expect([...a].sort()).toEqual(['false/true', 'true/false']);
    e.passage = 'loin';
    const m = allumeesSurLaRoute(e, 0, false, 0.6);
    expect(m[C.signalA]).toBe(C.signalA);
    expect(m[C.signalB]).toBe(C.signalB);
    expect(sensDe(voiture(e, 10, -0.4, -15))).toBe(-1);
  });
});

describe('le passage à niveau, ses bords (src/route/dangers.ts)', () => {
  it('pas de trou entre « dessous » et « sur le point d’arriver » : la barrière attend un nez arrêté juste sous elle', () => {
    const e = enCourse(2);
    const rails = 500;
    const avant = rails - PASSAGE.barriere;
    for (const dz of [-0.3, 0, 0.02, 0.05, 0.3]) {
      e.z = avant + dz - LONGUEUR_VOITURE;
      e.vitesse = 0;
      expect(entreLesBarrieres(e.z, rails) || arriveSousLaBarriere(e, rails), `nez à ${dz} m`).toBe(true);
    }
  });

  it('tant que les barrières barrent la route, les feux clignotent', () => {
    const e = enCourse(2);
    e.passage = 'rouvre';
    for (let p = 0; p <= PASSAGE.baisse + PASSAGE.rouvre; p++) {
      e.passagePas = p;
      for (const pas of [0, 20]) {
        e.pas = pas;
        if (barrieresBaissees(e)) expect(feuxDuPassage(e), `pas ${p}`).not.toBe(0);
      }
    }
  });
});

describe('le départ (src/route/etat.ts)', () => {
  it('une étape mal écrite (« ?etape=1.5 ») retombe sur une vraie étape', () => {
    for (const [voulue, etape] of [[1.5, 1], [-2, 0], [Number.NaN, 0], [9, 4]] as const) {
      expect(() => etatDeDepart(GRAINE_DU_JEU, voulue)).not.toThrow();
      expect(etatDeDepart(GRAINE_DU_JEU, voulue).etape).toBe(etape);
    }
  });
});
