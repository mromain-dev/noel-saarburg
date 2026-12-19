import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import type { Conduite } from '../src/input/conduite';
import { CODE_DU_JEU, GRAINE_DU_JEU, ligneDuCode } from '../src/route/code';
import { LARGEUR_VOITURE, LONGUEUR_VOITURE, sensDe } from '../src/route/circulation';
import { DUREE_DE_L_ECLAT, type Evenement, reprendre, traceEnCours } from '../src/route/conduite';
import { C } from '../src/route/dessins';
import { type EtatDeLaRoute, PAS_PAR_SECONDE, etatDeDepart } from '../src/route/etat';
import { FIN, NOIRE, apparitionDeLaNoire, arretDeLaNoire, arretDePeter } from '../src/route/poursuite';
import { VUE_H } from '../src/route/projection';
import { CODE_DANS_LE_NOIR, RenduDeLaRoute, codeAffiche } from '../src/route/rendu';
import { APRES_LE_DERNIER_CONTROLE, ETAPES } from '../src/route/trace';
import { LONG, maxCouleursParLigne } from './couleurs';
import { pilote, rouler } from './route-pilote';

const GRAINES = [GRAINE_DU_JEU, 1, 42, 123456789, 2 ** 39 + 7];
const DERNIERE = ETAPES.length - 1;

/** La voiture noire est devant le nez de Peter, sans le toucher (à chaque pas où elle existe). */
function devant(e: EtatDeLaRoute): boolean {
  return !e.noire || e.noire.z > e.z + LONGUEUR_VOITURE;
}

/** Un pilote qui la serre : il fonce, et, de près, il tente de la doubler par la gauche. */
function colleur(e: EtatDeLaRoute): Conduite {
  const c = pilote(e);
  if (!e.noire) return c;
  const ecart = e.noire.z - e.z - LONGUEUR_VOITURE;
  if (ecart < 25 && e.x > -0.5) return { ...c, volant: -0.6, gaz: 1, frein: 0 };
  return { ...c, gaz: 1, frein: 0 };
}

describe('la voiture noire', () => {
  it('naît à la dernière étape seulement, après le passage à niveau, hors de la vue', () => {
    for (let etape = 0; etape < DERNIERE; etape++) expect(apparitionDeLaNoire(traceEnCours(etatDeDepart(GRAINE_DU_JEU, etape)))).toBeNull();
    const e = etatDeDepart(GRAINE_DU_JEU, DERNIERE);
    const apparition = apparitionDeLaNoire(traceEnCours(e));
    expect(apparition).not.toBeNull();
    rouler(e, pilote, (x) => x.noire !== null || x.mode === 'defaite');
    expect(e.noire).not.toBeNull();
    expect(e.z).toBeGreaterThanOrEqual(apparition as number);
    // Au-delà de la route dessinée (600 mètres) : on ne la voit pas naître.
    expect((e.noire?.z ?? 0) - e.z).toBeGreaterThan(600);
    expect(e.noire?.vue).toBe(false);
  });

  it('ne peut être ni doublée ni touchée, qu’on la suive ou qu’on la serre', { timeout: LONG }, () => {
    for (const g of GRAINES)
      for (const qui of [pilote, colleur]) {
        const e = etatDeDepart(g, DERNIERE);
        let vue = false;
        rouler(e, qui, (x) => {
          expect(devant(x), `graine ${g}, z ${x.z.toFixed(1)}`).toBe(true);
          if (x.noire?.vue) vue = true;
          return x.mode === 'fini' || x.mode === 'defaite';
        });
        expect(vue, `graine ${g}`).toBe(true);
      }
  });

  it('accélère quand on la serre, et se perd quand on traîne : le temps file alors deux fois plus vite', () => {
    const e = etatDeDepart(GRAINE_DU_JEU, DERNIERE);
    rouler(e, pilote, (x) => !!x.noire?.vue || x.mode === 'defaite');
    expect(e.noire?.vue).toBe(true);
    // Peter s'arrête : elle s'éloigne, puis elle est perdue.
    const arret: Conduite = { volant: 0, gaz: 0, frein: 1, radio: false };
    let perdue = false;
    rouler(e, () => arret, (x, ev) => {
      if (ev.includes('noire-perdue')) perdue = true;
      return perdue || x.mode === 'defaite';
    }, 50 * 60);
    expect(perdue).toBe(true);
    const avant = e.temps;
    rouler(e, () => arret, () => false, PAS_PAR_SECONDE);
    expect(avant - e.temps).toBe(2 * PAS_PAR_SECONDE);
    // Serrée de près, elle va plus vite que sa croisière.
    const f = etatDeDepart(GRAINE_DU_JEU, DERNIERE);
    rouler(f, pilote, (x) => !!x.noire?.vue || x.mode === 'defaite');
    const n = f.noire as NonNullable<EtatDeLaRoute['noire']>;
    f.z = n.z - LONGUEUR_VOITURE - 10;
    f.vitesse = n.v;
    const v0 = n.v;
    rouler(f, (x) => ({ ...pilote(x), gaz: 0, frein: 0 }), () => false, PAS_PAR_SECONDE);
    expect(n.v).toBeGreaterThan(v0 + NOIRE.acceleration * 0.5);
  });

  it('passe à côté des congères, comme Peter', { timeout: LONG }, () => {
    for (const g of GRAINES) {
      const e = etatDeDepart(g, DERNIERE);
      const t = traceEnCours(e);
      rouler(e, pilote, (x) => {
        const n = x.noire;
        if (n)
          for (const d of t.dangers) {
            if (d.type !== 'congere' || n.z + LONGUEUR_VOITURE < d.z || n.z > d.z + d.longueur) continue;
            expect(Math.abs(n.x - d.x), `graine ${g}`).toBeGreaterThanOrEqual(d.largeur / 2 + LARGEUR_VOITURE / 2);
          }
        return x.mode === 'fini' || x.mode === 'defaite';
      });
    }
  });

  it('renaît devant après une défaite', () => {
    const e = etatDeDepart(GRAINE_DU_JEU, DERNIERE);
    rouler(e, pilote, (x) => !!x.noire?.vue || x.mode === 'defaite');
    e.temps = 1;
    rouler(e, pilote, (x) => x.mode === 'defaite');
    reprendre(e);
    expect(e.noire).toBeNull();
    rouler(e, pilote, (x) => x.noire !== null, 50 * 30);
    expect(devant(e)).toBe(true);
  });
});

describe('la partie entière', () => {
  /** Une course de 2026 à la fin, menée par le pilote : les événements, dans l'ordre. */
  function course(graine: number): { e: EtatDeLaRoute; suite: Evenement[] } {
    const e = etatDeDepart(graine, 0);
    const suite: Evenement[] = [];
    rouler(e, pilote, (x, ev) => {
      suite.push(...ev);
      return x.mode === 'fini' || x.mode === 'defaite';
    }, 50 * 60 * 20);
    return { e, suite };
  }

  it('se joue de bout en bout : cinq étapes, la voiture noire, la grande maison, la fenêtre, la cloche, fini', { timeout: LONG }, () => {
    const { e, suite } = course(GRAINE_DU_JEU);
    expect(e.mode).toBe('fini');
    expect(e.defaites).toBe(0);
    expect(suite.filter((x) => x === 'annee')).toHaveLength(DERNIERE);
    const ordre = ['noire-en-vue', 'arrivee', 'fenetre', 'cloche', 'fini'].map((x) => suite.indexOf(x as Evenement));
    for (const i of ordre) expect(i).toBeGreaterThanOrEqual(0);
    expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);
    // Les deux voitures sont arrêtées à leur place : Peter derrière elle, à distance, la maison devant eux.
    const t = traceEnCours(e);
    expect(t.controles[t.controles.length - 1]).toBe(t.longueur - APRES_LE_DERNIER_CONTROLE);
    expect(e.vitesse).toBe(0);
    expect(e.noire?.v).toBe(0);
    expect(e.z).toBeCloseTo(arretDePeter(t), 5);
    expect(e.noire?.z).toBeCloseTo(arretDeLaNoire(t), 5);
    expect(e.finPas).toBe(FIN.fini);
  });

  it('se rejoue à l’identique : la même graine, conduite pareil, donne le même état', { timeout: LONG }, () => {
    const a = course(42);
    const b = course(42);
    expect(JSON.stringify(b.e)).toBe(JSON.stringify(a.e));
    expect(b.suite).toEqual(a.suite);
  });
});

describe('la fin à l’écran', () => {
  /** Un état arrêté devant la grande maison, à ce pas de la fin. */
  function fin(finPas: number): EtatDeLaRoute {
    const e = etatDeDepart(GRAINE_DU_JEU, DERNIERE);
    const t = traceEnCours(e);
    e.mode = 'arrivee';
    e.z = arretDePeter(t);
    e.x = NOIRE.x;
    e.heure = 1.49;
    e.noire = { z: arretDeLaNoire(t), x: NOIRE.x, v: 0, vue: true, perdue: false };
    e.vehicules = e.vehicules.filter((v) => sensDe(v) < 0);
    e.finPas = finPas;
    return e;
  }

  function rendre(e: EtatDeLaRoute, reglages = {}): { rgba: Uint8ClampedArray; rendu: RenduDeLaRoute } {
    const rendu = new RenduDeLaRoute();
    Object.assign(rendu.reglages, reglages);
    const rgba = new Uint8ClampedArray(W * H * 4);
    rendu.dessiner(e, 0, rgba);
    return { rgba, rendu };
  }

  it('montre la voiture noire et la grande maison, dont la lucarne s’allume', () => {
    const avant = rendre(fin(10)).rendu.indices;
    expect(avant.includes(C.noire)).toBe(true);
    expect(avant.includes(C.vitreSombre)).toBe(true);
    expect(avant.includes(C.fenetreDuHaut)).toBe(true);
    // La lucarne : éteinte, puis allumée.
    const r0 = rendre(fin(FIN.fenetre - 1)).rendu.remplacements;
    const r1 = rendre(fin(FIN.fenetre)).rendu.remplacements;
    expect(r0[C.fenetreDuHaut]).toBe(C.fenetreDuHaut);
    expect(r1[C.fenetreDuHaut]).toBe(C.fenetre);
    // Les fenêtres noires de la grande maison ne s'allument pas la nuit.
    expect(r1[C.vitreSombre]).toBe(C.vitreSombre);
  });

  it('tombe dans le noir, tout l’écran', () => {
    // Tout est noir avec la cloche, sauf la ligne du code (le test suivant).
    expect(FIN.noir + FIN.dureeDuNoir).toBeLessThanOrEqual(FIN.cloche);
    const { rgba } = rendre(fin(FIN.cloche));
    for (let y = 0; y < H; y++) {
      if (y >= CODE_DANS_LE_NOIR && y < CODE_DANS_LE_NOIR + 13) continue;
      for (let i = y * W * 4; i < (y + 1) * W * 4; i += 4) expect(rgba[i] + rgba[i + 1] + rgba[i + 2]).toBe(0);
    }
    const { rgba: avant } = rendre(fin(FIN.noir - 1));
    let clair = 0;
    for (let i = 0; i < W * VUE_H * 4; i += 4) clair += avant[i] + avant[i + 1] + avant[i + 2];
    expect(clair).toBeGreaterThan(0);
  });

  it('écrit le code de la course dans le noir, avec la cloche, et rien d’autre', () => {
    expect(codeAffiche(fin(FIN.cloche - 1))).toBe(false);
    expect(codeAffiche(fin(FIN.cloche))).toBe(true);
    const { rgba } = rendre(fin(FIN.cloche));
    let lettres = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (rgba[i] + rgba[i + 1] + rgba[i + 2] === 0) continue;
        // Une ligne de la police, ombre comprise : douze pixels de haut, au milieu de l'écran.
        expect(y).toBeGreaterThanOrEqual(CODE_DANS_LE_NOIR);
        expect(y).toBeLessThan(CODE_DANS_LE_NOIR + 13);
        lettres++;
      }
    expect(lettres).toBeGreaterThan(100);
    expect(ligneDuCode(GRAINE_DU_JEU)).toBe(`CODE DE LA ROUTE : ${CODE_DU_JEU}`);
  });

  it('garde 256 couleurs par ligne au plus, sans les effets', () => {
    for (const p of [10, FIN.fenetre + 10]) {
      const { rgba } = rendre(fin(p), { soleil: false, phares: false, lampes: false, brouillard: false, meteo: false });
      expect(maxCouleursParLigne(rgba, W, H)).toBeLessThanOrEqual(256);
    }
  });
});

describe('une étape dans le fil (uneSeule, PLAN_ROUTE.md étape 11)', () => {
  /** Une étape courue seule par le pilote, jusqu'à son bout : les événements comptés, et ce qui se passe dans l'éclat tenu. */
  function uneEtape(graine: number, etape: number) {
    const e = etatDeDepart(graine, etape, true);
    const suite: Evenement[] = [];
    let auBout: { z: number; temps: number; pas: number } | null = null;
    let fige = true;
    rouler(e, pilote, (x, ev) => {
      suite.push(...ev);
      if (ev.includes('bout')) auBout = { z: x.z, temps: x.temps, pas: x.pas };
      else if (auBout && (x.z !== auBout.z || x.temps !== auBout.temps || x.eclat !== DUREE_DE_L_ECLAT)) fige = false;
      return x.mode === 'fini' || x.mode === 'defaite';
    }, 50 * 60 * 10);
    return { e, suite, auBout: auBout as { z: number; temps: number; pas: number } | null, fige };
  }

  it('s’arrête au bout de chaque étape : l’éclat tenu, la route figée, puis etape-finie, une fois', { timeout: LONG }, () => {
    for (const g of [GRAINE_DU_JEU, 42])
      for (let etape = 0; etape < DERNIERE; etape++) {
        const { e, suite, auBout, fige } = uneEtape(g, etape);
        const ici = `graine ${g}, étape ${etape + 1}`;
        expect(e.mode, ici).toBe('fini');
        expect(e.defaites, ici).toBe(0);
        expect(suite.filter((x) => x === 'etape-finie'), ici).toHaveLength(1);
        expect(suite.filter((x) => x === 'bout'), ici).toHaveLength(1);
        expect(suite.includes('annee'), ici).toBe(false);
        expect(suite.includes('fini'), ici).toBe(false);
        // L'étape reste la même : c'est la suivante, lancée par le fil, qui recule l'année.
        expect(e.etape, ici).toBe(etape);
        expect(e.annee, ici).toBe(ETAPES[etape].annee);
        expect(e.controles, ici).toBe(traceEnCours(e).controles.length);
        // Dans l'éclat tenu, rien ne bouge, le chronomètre non plus ; il dure ce que dure l'éclat.
        expect(fige, ici).toBe(true);
        expect(e.pas - (auBout?.pas ?? 0), ici).toBe(DUREE_DE_L_ECLAT);
      }
  });

  it('va au bout de la course à la cinquième : la fin, puis fini, sans etape-finie', { timeout: LONG }, () => {
    const { e, suite } = uneEtape(GRAINE_DU_JEU, DERNIERE);
    expect(e.mode).toBe('fini');
    expect(suite.filter((x) => x === 'fini')).toHaveLength(1);
    expect(suite.includes('arrivee')).toBe(true);
    expect(suite.includes('etape-finie')).toBe(false);
    expect(suite.includes('bout')).toBe(false);
  });

  it('court la même étape que dans la course entière : la même météo à venir, la même circulation', { timeout: LONG }, () => {
    for (const g of [GRAINE_DU_JEU, 1]) {
      const e = etatDeDepart(g, 0);
      const vus: number[] = [];
      rouler(e, pilote, (x, ev) => {
        if (ev.includes('annee')) {
          vus.push(x.etape);
          const seule = etatDeDepart(g, x.etape, true);
          const ici = `graine ${g}, étape ${x.etape + 1}`;
          expect(traceEnCours(seule), ici).toEqual(traceEnCours(x));
          // Dans la course entière, la météo a déjà fait un pas, celui du changement d'année.
          expect(seule.avantChangement, ici).toBe(x.avantChangement + 1);
          // Le hasard est le même. Seuls le temps qu'il fait et la neige au sol passent d'une étape à l'autre dans la course
          // entière (l'écart entre les voitures dépend de la neige au sol) ; l'étape seule part du premier temps permis.
          for (const champ of ['annee', 'hasardMeteo', 'hasardCirculation', 'chasseNeige', 'passage'] as const)
            expect(seule[champ], `${ici}, ${champ}`).toEqual(x[champ]);
          expect(ETAPES[x.etape].meteos.includes(seule.meteo), ici).toBe(true);
        }
        return x.mode === 'fini' || x.mode === 'defaite';
      }, 50 * 60 * 20);
      expect(vus).toEqual([1, 2, 3, 4]);
    }
  });

  it('se rejoue à l’identique, étape par étape', { timeout: LONG }, () => {
    const a = uneEtape(GRAINE_DU_JEU, 2);
    const b = uneEtape(GRAINE_DU_JEU, 2);
    expect(b.suite).toEqual(a.suite);
    expect(b.e).toEqual(a.e);
  });
});
