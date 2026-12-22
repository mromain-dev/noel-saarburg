import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import {
  EnvoiDeLaRoute,
  HALOS_MAX,
  LAMPES_MAX,
  NOMBRES,
  PAR_HALO,
  POUDRE_MAX,
  RANG,
  airDuTemps,
  bruitDeLAir,
  forceDeLaSortie,
  forceDesFaisceaux,
  mielDesPhares,
  soleilALEcran,
  tableDeCeQuiBrille,
  tourDuGyrophare,
  COTE_DU_BRUIT,
} from '../src/gpu/route/envoi';
import code from '../src/gpu/route/route.wgsl?raw';
import { CAMERA_H, FOCALE, HORIZON, VUE_H } from '../src/route/camera';
import { nuit, soleil } from '../src/route/ciel';
import { GRAINE_DU_JEU } from '../src/route/code';
import { NeigeQuiFile } from '../src/route/effets';
import { type EtatDeLaRoute, etatDeDepart } from '../src/route/etat';
import { EFFETS } from '../src/route/meteo';
import { FIN } from '../src/route/poursuite';
import { RenduDeLaRoute, gyrophareAllume } from '../src/route/rendu';

const course = (etape: number, z: number, meteo: EtatDeLaRoute['meteo']): EtatDeLaRoute => {
  const e = etatDeDepart(GRAINE_DU_JEU, etape);
  Object.assign(e, { mode: 'course', attente: 0, z, vitesse: 30, meteo, suivante: null, fondu: 0, pas: 500 });
  return e;
};
const image = () => new Uint8ClampedArray(W * H * 4);
const quatre = (envoi: EnvoiDeLaRoute, rang: number) => [...envoi.nombres.subarray(4 * rang, 4 * rang + 4)];

describe('la lumière de la route sur la puce : ses réglages', () => {
  it('l’air renvoie presque rien par nuit claire, un peu sous la neige, beaucoup dans le brouillard', () => {
    const air = (m: keyof typeof EFFETS) => airDuTemps(EFFETS[m]);
    expect(air('eclaircie')).toBeLessThan(0.1);
    expect(air('neige')).toBeGreaterThan(2 * air('eclaircie'));
    expect(air('grosse-neige')).toBeGreaterThan(air('neige'));
    expect(air('brouillard')).toBeGreaterThan(air('grosse-neige'));
    expect(air('brouillard')).toBeLessThanOrEqual(1);
  });

  it('les faisceaux naissent de rien quand la nuit tombe, et ne s’éteignent pas dans le tunnel', () => {
    expect(forceDesFaisceaux(1, 0.25, false)).toBe(0);
    expect(forceDesFaisceaux(1, 0.27, false)).toBeLessThan(0.02);
    expect(forceDesFaisceaux(0.32, 1, false)).toBe(0.32);
    expect(forceDesFaisceaux(0.07, 0, true)).toBeGreaterThan(0);
  });

  it('dans le brouillard, un tiers de moins ; mais toujours plus que sous la neige', () => {
    const [neige, brouillard] = [airDuTemps(EFFETS.neige), airDuTemps(EFFETS.brouillard)];
    expect(forceDesFaisceaux(brouillard, 1, false)).toBeCloseTo((2 / 3) * brouillard, 2);
    expect(forceDesFaisceaux(brouillard, 1, false)).toBeGreaterThan(forceDesFaisceaux(neige, 1, false));
  });

  it('l’air prend une couleur de miel, plus dorée quand l’année recule', () => {
    const annees = [2026, 2016, 2006, 1996, 1986].map(mielDesPhares);
    for (const [r, v, b] of annees) expect(r > v && v > b).toBe(true);
    for (let k = 1; k < annees.length; k++) expect(annees[k][2]).toBeLessThan(annees[k - 1][2]);
  });

  it('le soleil bas est à l’écran le matin et le soir, jamais à midi, la nuit ou sous les nuages', () => {
    const a = (heure: number, couvert = 0) => soleilALEcran(soleil(heure).vers, nuit(heure), couvert);
    expect(a(0).force).toBe(0);
    expect(a(0.5).force).toBe(0);
    expect(a(0.25).force).toBeGreaterThan(0.5);
    expect(a(0.25).x).toBeLessThan(W / 2);
    expect(a(0.72).x).toBeGreaterThan(W / 2);
    expect(a(0.25, 1).force).toBe(0);
    for (let h = 0; h < 1.5; h += 0.01) for (const v of Object.values(a(h))) expect(Number.isFinite(v)).toBe(true);
  });

  it('le jour entre peu à peu par la bouche du tunnel', () => {
    expect(forceDeLaSortie(200, 0)).toBe(0);
    expect(forceDeLaSortie(20, 0)).toBe(1);
    expect(forceDeLaSortie(20, 1)).toBeLessThan(forceDeLaSortie(20, 0));
    expect(forceDeLaSortie(-1, 0)).toBe(0);
  });

  it('le gyrophare monte et retombe quand il est allumé, et seulement là', () => {
    for (let pas = 0; pas < 64; pas++) {
      if (!gyrophareAllume(pas)) expect(tourDuGyrophare(pas)).toBeLessThan(1e-9);
      expect(Math.abs(tourDuGyrophare(pas, 1) - tourDuGyrophare(pas + 1))).toBeLessThan(1e-9);
    }
    expect(tourDuGyrophare(4)).toBeCloseTo(1);
  });

  it('la table de ce qui brille suit ce qui s’allume', () => {
    const remap = Uint8Array.from({ length: 256 }, (_, i) => (i === 3 ? 7 : i));
    const brille = new Uint8Array(256);
    brille[7] = 1;
    const t = tableDeCeQuiBrille(remap, brille, () => 0.5, new Uint8Array(256).fill(9));
    expect([t[3], t[7], t[0]]).toEqual([128, 128, 0]);
  });

  it('le bruit de l’air est le même à chaque fois, et se raccorde à ses bords', () => {
    const b = bruitDeLAir();
    expect(b).toEqual(bruitDeLAir());
    const n = COTE_DU_BRUIT;
    const ecart = (x: number, X: number) => {
      let s = 0;
      for (let i = 0; i < n * n; i++) s += Math.abs(b[i * n + x] - b[i * n + X]);
      return s / (n * n);
    };
    expect(ecart(n - 1, 0)).toBeLessThan(1.6 * ecart(10, 11) + 4);
    expect(Math.max(...b) - Math.min(...b)).toBeGreaterThan(120);
  });
});

describe('l’envoi à la puce', () => {
  it('range ses nombres dans l’ordre du shader, avec les mêmes mesures de caméra', () => {
    const champs = [...code.match(/struct Nombres \{([^}]*)\}/)![1].matchAll(/^\s*(\w+):/gm)].map((m) => m[1]);
    expect(champs).toEqual(Object.keys(RANG));
    expect(Object.values(RANG)).toEqual(champs.map((_, i) => i));
    expect(code).toContain(`lampes: array<vec4f, ${2 * LAMPES_MAX}>`);
    expect(NOMBRES).toBe(4 * (champs.length - 1 + 2 * LAMPES_MAX));
    const valeur = (nom: string) => Number(code.match(new RegExp(`const ${nom} = ([\\d.]+);`))![1]);
    expect(['L', 'VUE_H', 'HORIZON', 'FOCALE', 'CAMERA_H'].map(valeur)).toEqual([W, VUE_H, HORIZON, FOCALE, CAMERA_H]);
  });

  it('garde les halos qui se voient, sans jamais déborder', () => {
    const envoi = new EnvoiDeLaRoute();
    envoi.halo(-100, 50, 10, 20, [255, 0, 0], 1);
    envoi.halo(100, 50, 10, 20, [255, 0, 0], 0);
    expect(envoi.combienDeHalos).toBe(0);
    envoi.halo(100, 50, 10, 20, [255, 0, 51], 0.5, 1);
    expect([...envoi.halos.subarray(0, PAR_HALO)].map((v) => +v.toFixed(3))).toEqual([100, 50, 10, 20, 0.5, 0, 0.1, 1]);
    for (let i = 0; i < 2 * HALOS_MAX; i++) envoi.halo(100, 50, 10, 20, [255, 0, 0], 1);
    for (let i = 0; i < 2 * LAMPES_MAX; i++) envoi.lampe(0, 2, 10, 5, [1, 1, 1], 1);
    expect([envoi.combienDeHalos, envoi.combienDeLampes]).toEqual([HALOS_MAX, LAMPES_MAX]);
    envoi.recommencer();
    expect([envoi.combienDeHalos, envoi.combienDeLampes, Math.max(...envoi.nombres)]).toEqual([0, 0, 0]);
  });

  it('un effet prêt au départ est là tout de suite ; prêt en route, il monte en une seconde ; une autre course le garde', () => {
    const envoi = new EnvoiDeLaRoute();
    envoi.naitre(0);
    expect(envoi.presence(0)).toBe(1);
    envoi.naitre(1000);
    expect([envoi.presence(1000), envoi.presence(1050)]).toEqual([0, 1]);
    expect(envoi.presence(1010)).toBeLessThan(envoi.presence(1030));
    expect(envoi.presence(3)).toBe(1);
  });

  it('la neige fine reste en place dans le monde, et ne se compte pas en kilomètres', () => {
    const envoi = new EnvoiDeLaRoute();
    for (let k = 0; k < 200; k++) {
      envoi.poudrer(3, 1, 30 * k, { x: 1, y: -1 }, k / 50, 5, 0.5);
      for (const v of quatre(envoi, RANG.poudre)) expect(v >= 0 && v <= 1).toBe(true);
    }
    expect(envoi.combienDePoudre).toBe(POUDRE_MAX);
    const avant = quatre(envoi, RANG.poudre)[2];
    envoi.poudrer(3, 1, 30 * 199 + 2.6, { x: 0, y: 0 }, 4, 0, 1);
    expect((quatre(envoi, RANG.poudre)[2] - avant + 1) % 1).toBeCloseTo(0.1, 3);
    expect(envoi.combienDePoudre).toBe(0);
  });

  it('les flocons partent tels quels, sans changer leur vol', () => {
    const [a, b] = [new NeigeQuiFile(7), new NeigeQuiFile(7)];
    const sortie = new Float32Array(4000);
    let n = 0;
    for (let k = 0; k < 150; k++) {
      for (const x of [a, b]) {
        x.regler({ densite: 1, vitesse: 30, traits: 0.4, vent: 0.2 } as Parameters<NeigeQuiFile['regler']>[0]);
        x.pas();
      }
      n = a.ranger(sortie);
    }
    expect(n).toBe(a.combien);
    expect(n).toBeGreaterThan(200);
    expect([...a.Z]).toEqual([...b.Z]);
    for (let i = 0; i < n; i++) expect(sortie[4 * i + 2]).toBeGreaterThan(0);
    expect(a.allure).toEqual(b.allure);
    expect(a.allure.z).toBe(-30);
  });
});

describe('la route peinte, avec et sans la puce', () => {
  it('sans la puce, l’image reste la même au pixel près, même après un dessin avec elle', () => {
    const e = course(1, 3000, 'neige');
    const [jamais, apres] = [new RenduDeLaRoute(), new RenduDeLaRoute()];
    for (const r of [jamais, apres]) for (let k = 0; k < 60; k++) r.pasDesEffets(e);
    const [a, b] = [image(), image()];
    apres.dessiner(e, 0, b, new EnvoiDeLaRoute());
    jamais.dessiner(e, 0, a);
    jamais.dessiner(e, 0, a);
    apres.dessiner(e, 0, b);
    expect(Buffer.compare(Buffer.from(a.buffer), Buffer.from(b.buffer))).toBe(0);
  });

  it('avec elle, aucun flocon n’est peint deux fois : ils partent tous dans l’envoi', () => {
    const e = course(0, 800, 'neige');
    const [neige, vide] = [new RenduDeLaRoute(), new RenduDeLaRoute()];
    for (let k = 0; k < 60; k++) neige.pasDesEffets(e);
    const [avec, sans, peinte] = [image(), image(), image()];
    const envoi = new EnvoiDeLaRoute();
    neige.dessiner(e, 0, avec, envoi);
    vide.dessiner(e, 0, sans);
    neige.dessiner(e, 0, peinte);
    expect(envoi.combienDeFlocons).toBeGreaterThan(150);
    expect(Buffer.compare(Buffer.from(avec.buffer), Buffer.from(sans.buffer))).toBe(0);
    expect(Buffer.compare(Buffer.from(peinte.buffer), Buffer.from(sans.buffer))).not.toBe(0);
  });

  it('les halos des voitures partent dans l’envoi, plus dans l’image ; le réglage des lampes les éteint', () => {
    const e = course(1, 3000, 'brouillard');
    e.vehicules = [{ sorte: 'voiture', z: e.z + 25, x: -0.5, v: -20, croisiere: -20, couleur: 0, annee: e.annee, contact: 0, suivi: 0, range: false }];
    const rendu = new RenduDeLaRoute();
    const [avec, sans] = [image(), image()];
    const envoi = new EnvoiDeLaRoute();
    rendu.dessiner(e, 0, avec, envoi);
    expect(envoi.combienDeHalos).toBeGreaterThanOrEqual(2);
    rendu.dessiner(e, 0, sans);
    const clarte = (p: Uint8ClampedArray) => p.reduce((s, v) => s + v, 0);
    expect(clarte(avec)).toBeLessThan(clarte(sans));
    rendu.reglages.lampes = false;
    rendu.dessiner(e, 0, avec, envoi);
    expect(envoi.combienDeHalos).toBe(0);
  });

  it('l’habillage est contre la vitre : la lumière et la neige passent derrière', () => {
    const e = course(0, 800, 'eclaircie');
    const rendu = new RenduDeLaRoute();
    rendu.dessiner(e, 0, image());
    expect(rendu.profondeurs.subarray(0, W * VUE_H).some((z) => z === 0)).toBe(false);
    rendu.dessiner(e, 0, image(), new EnvoiDeLaRoute());
    const devant = rendu.profondeurs.subarray(0, W * VUE_H).reduce((n, z, i) => (z === 0 ? (expect(Math.floor(i / W)).toBeLessThan(30), n + 1) : n), 0);
    // L'année, le temps, les points de contrôle, la vitesse et le compte-tours.
    expect(devant).toBeGreaterThan(800);
  });

  it('les phares, le tunnel, l’éclat blanc et le noir de la fin arrivent à la puce', () => {
    const rendu = new RenduDeLaRoute();
    const envoi = new EnvoiDeLaRoute();
    const lire = (e: EtatDeLaRoute, rang: number) => (rendu.dessiner(e, 0, image(), envoi), quatre(envoi, rang));
    const jour = course(0, 800, 'eclaircie');
    expect(lire(jour, RANG.phares)[3]).toBe(0);
    expect(lire(course(1, 3000, 'brouillard'), RANG.phares)[3]).toBeGreaterThan(lire(course(1, 3000, 'eclaircie'), RANG.phares)[3]);
    jour.eclat = 25;
    expect(lire(jour, RANG.tunnel)[2]).toBe(1);
    const fin = course(4, 3000, 'neige');
    expect(lire(fin, RANG.tunnel)[3]).toBe(0);
    fin.finPas = FIN.noir + FIN.dureeDuNoir;
    expect(lire(fin, RANG.tunnel)[3]).toBe(1);
  });

  it('devant la grande maison, l’air et les lampadaires se taisent avant que la fenêtre de l’enfant s’allume', () => {
    const rendu = new RenduDeLaRoute();
    const envoi = new EnvoiDeLaRoute();
    const lueur = (finPas: number) => {
      const e = course(4, 3000, 'neige');
      e.finPas = finPas;
      rendu.dessiner(e, 0, image(), envoi);
      return quatre(envoi, RANG.ambiance)[3];
    };
    const enRoute = lueur(-1);
    expect(enRoute).toBeGreaterThan(0);
    expect(lueur(0)).toBeCloseTo(enRoute, 5);
    expect(lueur(FIN.fenetre)).toBeCloseTo(enRoute * 0.15, 5);
    expect(lueur(FIN.fenetre + 60)).toBeCloseTo(enRoute * 0.15, 5);
  });
});
