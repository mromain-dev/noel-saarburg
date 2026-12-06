import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { GRAINE_DU_JEU } from '../src/route/code';
import { adherence, avancer, pointe, traceEnCours } from '../src/route/conduite';
import { type EtatDeLaRoute, PAS_PAR_SECONDE, etatDeDepart } from '../src/route/etat';
import {
  ANNONCE,
  EFFETS,
  FIN_EN_NEIGE,
  FONDU,
  METEOS,
  type Meteo,
  avancerLaMeteo,
  effetsDuMoment,
  souffle,
} from '../src/route/meteo';
import { RenduDeLaRoute } from '../src/route/rendu';
import { ETAPES, tracer } from '../src/route/trace';
import { LONG, maxCouleursParLigne } from './couleurs';
import { pilote, rouler } from './route-pilote';

/** Une étape vue par la météo seule : ses pas, ses événements, ses temps dans l'ordre. */
function suiteDeLaMeteo(graine: number, etape: number, secondes: number) {
  const e = etatDeDepart(graine, etape);
  const n = secondes * PAS_PAR_SECONDE;
  const temps: Meteo[] = [e.meteo];
  const annonces: number[] = [];
  const debuts: number[] = [];
  const changements: number[] = [];
  for (let i = 0; i < n; i++) {
    const avant = e.meteo;
    const ev = avancerLaMeteo(e, i / n, false);
    if (ev === 'meteo-annoncee') annonces.push(i);
    if (ev === 'meteo') debuts.push(i);
    if (e.meteo !== avant) {
      temps.push(e.meteo);
      changements.push(i);
    }
  }
  return { e, temps, annonces, debuts, changements };
}

/** Garde le temps `m`, sans changement. */
function imposer(e: EtatDeLaRoute, m: Meteo): void {
  e.meteo = m;
  e.suivante = null;
  e.fondu = 0;
  e.avantChangement = 1e9;
}

const GRAINES = Array.from({ length: 100 }, (_, i) => (i * 2654435761 + 12345) >>> 0);

describe('la météo (src/route/meteo.ts)', () => {
  it('suit la graine : la même graine donne la même suite de temps, quoi que fasse le joueur', () => {
    const a = suiteDeLaMeteo(GRAINE_DU_JEU, 2, 90);
    const b = suiteDeLaMeteo(GRAINE_DU_JEU, 2, 90);
    expect(b.temps).toEqual(a.temps);
    expect(b.changements).toEqual(a.changements);
    // Le joueur conduit autrement (il freine tout le temps) : le temps qu'il fait ne change pas.
    const vite = etatDeDepart(GRAINE_DU_JEU, 2);
    const lent = etatDeDepart(GRAINE_DU_JEU, 2);
    const vus: [Meteo[], Meteo[]] = [[], []];
    for (let i = 0; i < 40 * PAS_PAR_SECONDE; i++) {
      avancer(vite, pilote(vite));
      avancer(lent, { volant: 0, gaz: 0.3, frein: 0, radio: false });
      if (vus[0].at(-1) !== vite.meteo) vus[0].push(vite.meteo);
      if (vus[1].at(-1) !== lent.meteo) vus[1].push(lent.meteo);
    }
    expect(vus[1]).toEqual(vus[0]);
    // Une autre graine, une autre suite (sur quelques graines, au moins une diffère).
    const autres = GRAINES.slice(0, 6).map((g) => suiteDeLaMeteo(g, 2, 90).temps.join());
    expect(autres.some((s) => s !== a.temps.join())).toBe(true);
  });

  it('sur cent graines : rien que des temps permis, jamais deux fois le même de suite, deux changements au moins par étape', () => {
    for (const g of GRAINES) {
      for (let etape = 0; etape < ETAPES.length; etape++) {
        // Une étape dure de 86 à 100 secondes avec le pilote de test (la dernière, 100) : on regarde les 85 premières.
        const { temps } = suiteDeLaMeteo(g, etape, etape === ETAPES.length - 1 ? 100 : 85);
        for (const m of temps) expect(ETAPES[etape].meteos).toContain(m);
        for (let i = 1; i < temps.length; i++) expect(temps[i]).not.toBe(temps[i - 1]);
        expect(temps.length - 1, `graine ${g}, étape ${etape + 1}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('impose la neige à la fin de l’étape 5', () => {
    for (const g of GRAINES) {
      const { e } = suiteDeLaMeteo(g, 4, 100);
      expect(e.meteo).toBe('neige');
    }
  });

  it('annonce chaque changement cinq secondes avant, et le fond en trois secondes', () => {
    for (const g of GRAINES.slice(0, 30)) {
      for (let etape = 0; etape < ETAPES.length; etape++) {
        const { annonces, debuts, changements } = suiteDeLaMeteo(g, etape, 85);
        // À la fin de l'étape 5, la neige s'impose : l'annonce peut y être plus courte. On ne regarde que l'avant.
        const garde = (i: number) => etape < ETAPES.length - 1 || i < FIN_EN_NEIGE * 85 * PAS_PAR_SECONDE - ANNONCE;
        for (const d of debuts.filter(garde)) expect(annonces).toContain(d - ANNONCE);
        for (const c of changements.filter(garde)) expect(debuts).toContain(c - FONDU);
      }
    }
  });

  it('fait monter la neige au sol quand il neige, et fondre au soleil ; le tunnel l’abrite', () => {
    const e = etatDeDepart(GRAINE_DU_JEU, 0);
    imposer(e, 'neige');
    for (let i = 0; i < 20 * PAS_PAR_SECONDE; i++) avancerLaMeteo(e, 0.1, false);
    const apresLaNeige = e.neigeAuSol;
    expect(apresLaNeige).toBeGreaterThan(0.2);
    imposer(e, 'grosse-neige');
    for (let i = 0; i < 10 * PAS_PAR_SECONDE; i++) avancerLaMeteo(e, 0.1, false);
    expect(e.neigeAuSol - apresLaNeige).toBeGreaterThan(0.25);
    const auTunnel = e.neigeAuSol;
    imposer(e, 'eclaircie');
    for (let i = 0; i < 10 * PAS_PAR_SECONDE; i++) avancerLaMeteo(e, 0.1, true);
    expect(e.neigeAuSol).toBe(auTunnel);
    for (let i = 0; i < 10 * PAS_PAR_SECONDE; i++) avancerLaMeteo(e, 0.1, false);
    expect(e.neigeAuSol).toBeLessThan(auTunnel - 0.2);
  });

  it('ne fait glisser que ce qu’on voit : à neige au sol égale, la même adhérence, quel que soit le temps (hors plaque)', () => {
    const e = etatDeDepart(GRAINE_DU_JEU, 0);
    e.z = 300;
    for (const neige of [0, 0.5, 1]) {
      e.neigeAuSol = neige;
      const valeurs = METEOS.map((m) => {
        imposer(e, m);
        return adherence(e);
      });
      for (const v of valeurs) expect(v).toBeCloseTo(valeurs[0], 9);
    }
    // Plus de neige au sol, moins d'adhérence.
    imposer(e, 'neige');
    e.neigeAuSol = 0;
    const seche = adherence(e);
    e.neigeAuSol = 1;
    expect(adherence(e)).toBeLessThan(seche);
  });

  it('sur une plaque, quand il gèle, la voiture met plus longtemps à changer de côté', () => {
    const t = tracer(GRAINE_DU_JEU, 3);
    const plaque = t.dangers.find((d) => d.type === 'plaque' && d.longueur >= 30);
    expect(plaque).toBeDefined();
    if (!plaque) return;
    const ecart = (m: Meteo) => {
      const e = etatDeDepart(GRAINE_DU_JEU, 3);
      e.mode = 'course';
      e.attente = 0;
      e.z = plaque.z + 1;
      e.x = plaque.x;
      e.vitesse = 15;
      e.neigeAuSol = 0;
      const x0 = e.x;
      for (let i = 0; i < 0.8 * PAS_PAR_SECONDE; i++) {
        imposer(e, m);
        avancer(e, { volant: 1, gaz: 0.5, frein: 0, radio: false });
      }
      return Math.abs(e.x - x0);
    };
    expect(ecart('verglas')).toBeLessThan(ecart('vent') * 0.6);
  });

  it('baisse la pointe par grosse neige, et quand la route blanchit', () => {
    const e = etatDeDepart(GRAINE_DU_JEU, 3);
    e.neigeAuSol = 0;
    imposer(e, 'eclaircie');
    const beau = pointe(e);
    imposer(e, 'grosse-neige');
    expect(pointe(e)).toBeLessThan(beau);
    imposer(e, 'eclaircie');
    e.neigeAuSol = 1;
    expect(pointe(e)).toBeLessThan(beau);
  });

  it('souffle par rafales quand il vente, et pas du tout au beau temps', () => {
    const e = etatDeDepart(GRAINE_DU_JEU, 2);
    imposer(e, 'eclaircie');
    expect(souffle(e)).toBe(0);
    imposer(e, 'vent');
    let max = 0;
    for (let i = 0; i < 60 * PAS_PAR_SECONDE; i += 5) {
      e.pas = i;
      max = Math.max(max, Math.abs(souffle(e)));
      expect(Math.abs(souffle(e))).toBeLessThanOrEqual(EFFETS.vent.vent + 1e-9);
    }
    expect(max).toBeGreaterThan(0.4);
  });

  it('se mêle pendant le fondu : à mi-chemin, les effets sont entre ceux des deux temps', () => {
    const e = etatDeDepart(GRAINE_DU_JEU, 2);
    e.meteo = 'eclaircie';
    e.suivante = 'brouillard';
    e.fondu = FONDU / 2;
    const m = effetsDuMoment(e);
    expect(m.vueDebut).toBeLessThan(EFFETS.eclaircie.vueDebut);
    expect(m.vueDebut).toBeGreaterThan(EFFETS.brouillard.vueDebut);
  });

  it('laisse finir chaque étape au pilote de test, quel que soit le temps qu’elle permet, sur vingt graines', { timeout: LONG * 4 }, () => {
    const ratees: string[] = [];
    for (const g of GRAINES.slice(0, 20)) {
      for (let etape = 0; etape < ETAPES.length; etape++) {
        for (const m of ETAPES[etape].meteos) {
          const e = etatDeDepart(g, etape);
          rouler(
            e,
            (x) => {
              imposer(x, m);
              return pilote(x);
            },
            (x, ev) => ev.includes('annee') || ev.includes('arrivee') || x.mode === 'defaite',
          );
          if (e.mode === 'defaite' || e.etape === etape && e.mode !== 'arrivee' && e.mode !== 'fini') ratees.push(`${g}/${etape + 1}/${m}`);
        }
      }
    }
    expect(ratees).toEqual([]);
  });
});

describe('l’image de la route sous chaque temps (src/route/rendu.ts)', () => {
  it('garde le pixel art sous 256 couleurs par ligne, par chaque temps, à chaque heure (sans la lumière ni les flocons)', { timeout: LONG }, () => {
    // Les flocons ne naissent qu'au pas des effets (`pasDesEffets`), qu'on n'appelle pas : il n'en reste que le pixel art.
    const rendu = new RenduDeLaRoute();
    Object.assign(rendu.reglages, { soleil: false, phares: false, lampes: false });
    const rgba = new Uint8ClampedArray(W * H * 4);
    const etape = 2;
    const t = traceEnCours(etatDeDepart(GRAINE_DU_JEU, etape));
    for (const m of METEOS) {
      for (let h = 0; h < 16; h++) {
        const e = etatDeDepart(GRAINE_DU_JEU, etape);
        e.mode = 'course';
        e.z = ((h * 0.41 + 0.1) % 0.9) * t.longueur;
        e.vitesse = 30;
        e.neigeAuSol = (h % 4) / 3;
        imposer(e, m);
        rendu.reglages.heure = h / 16 + 0.01;
        rendu.dessiner(e, 0, rgba);
        expect(maxCouleursParLigne(rgba, W, H)).toBeLessThanOrEqual(256);
      }
    }
  });
});
