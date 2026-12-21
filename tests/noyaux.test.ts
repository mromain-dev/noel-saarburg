/**
 * Les noyaux WebAssembly (src/noyaux/) : des raccourcis, jamais une autre image. Le calcul TypeScript reste la référence, et le secours.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PNG } from 'pngjs';
import { afterEach, describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { type OptionsDeBrume, brume } from '../src/gfx/brume';
import { type ImageIndexee, indexer } from '../src/gfx/cycle';
import { type CarteDeRelief, carteDeRelief } from '../src/gfx/lumiere';
import { Memoire, NOYAUX, ouvrirLeNoyau } from '../src/noyaux/noyau';
import { NOYAU_VILLE } from '../src/noyaux/ville.wasm';
import { GRAINE_DU_JEU } from '../src/route/code';
import { avancer } from '../src/route/conduite';
import { dessins } from '../src/route/dessins';
import { etatDeDepart as routeAuDepart } from '../src/route/etat';
import { type ImageDeLaRoute, type ImagesDeLaRoute, dessinsAvecImages } from '../src/route/images';
import { METEOS } from '../src/route/meteo';
import { RenduDeLaRoute } from '../src/route/rendu';
import { tracer } from '../src/route/trace';
import { DIRECTIONS, HAUTEUR, LARGEUR, franchissable } from '../src/ville/carte';
import { etatDeDepart } from '../src/ville/etat';
import { Facades, IMAGES_DE_LA_MARCHE, IMAGES_DE_LA_VILLE, type NomDImage } from '../src/ville/facades';
import { type TamponDeLumiere } from '../src/ville/lumiere';
import { RenduDeLaVille } from '../src/ville/rendu';
import { LONG } from './couleurs';
import { pilote } from './route-pilote';

const racine = new URL('../', import.meta.url);
const palette = (JSON.parse(readFileSync(new URL('assets/marche/marche.palette.json', racine), 'utf8')) as { palette: string[] }).palette;
const images: Partial<Record<NomDImage, ImageIndexee>> = {};
const reliefs: Partial<Record<NomDImage, CarteDeRelief>> = {};
for (const [dossier, noms] of [['marche', IMAGES_DE_LA_MARCHE], ['ville', IMAGES_DE_LA_VILLE]] as const)
  for (const nom of noms) {
    const image = new URL(`assets/${dossier}/${nom}.png`, racine);
    if (existsSync(image)) {
      const p = PNG.sync.read(readFileSync(image));
      images[nom] = indexer(p.data, p.width, p.height, palette, false);
    }
    const relief = new URL(`assets/${dossier}/relief/${nom}.png`, racine);
    if (existsSync(relief)) {
      const p = PNG.sync.read(readFileSync(relief));
      reliefs[nom] = carteDeRelief(p.data, p.width, p.height);
    }
  }
const facades = new Facades(images, palette, reliefs);

/** Les images de la route, avec leur relief, comme dans le jeu. */
function imagesDeLaRoute(): ReturnType<typeof dessinsAvecImages> {
  const teintes = (JSON.parse(readFileSync(new URL('assets/route/palette.json', racine), 'utf8')) as { palette: string[] }).palette;
  const images: Record<string, ImageDeLaRoute> = {};
  for (const f of readdirSync(new URL('assets/route/', racine))) {
    if (!f.endsWith('.png')) continue;
    const p = PNG.sync.read(readFileSync(new URL(`assets/route/${f}`, racine)));
    const chemin = new URL(`assets/route/relief/${f}`, racine);
    const relief = existsSync(chemin) ? PNG.sync.read(readFileSync(chemin)) : null;
    images[f.slice(0, -4)] = { largeur: p.width, hauteur: p.height, rgba: p.data, ...(relief && relief.width === p.width && relief.height === p.height ? { relief: relief.data } : {}) };
  }
  return dessinsAvecImages(images as ImagesDeLaRoute, teintes);
}

/** Le même rendu de la route, avec le noyau et sans. */
function lesDeuxRoutes(d?: ReturnType<typeof dessinsAvecImages>): [RenduDeLaRoute, RenduDeLaRoute] {
  const faire = (actifs: boolean) => {
    NOYAUX.actifs = actifs;
    return d ? new RenduDeLaRoute(d.dessins, d.palette) : new RenduDeLaRoute(dessins());
  };
  return [faire(true), faire(false)];
}

const noyauDe = (r: RenduDeLaVille): unknown => (r as unknown as { tampon: TamponDeLumiere }).tampon.noyau;

const noyauDeLaRoute = (r: RenduDeLaRoute): unknown => (r as unknown as { noyau: unknown }).noyau;

afterEach(() => {
  NOYAUX.actifs = true;
});

describe('les noyaux', () => {
  it('sont compilés de leur source : après une retouche du C, « npm run noyaux »', () => {
    const dossier = new URL('src/noyaux/', racine);
    const sources = readdirSync(dossier).filter((f) => f.endsWith('.c'));
    expect(sources.length).toBeGreaterThan(0);
    for (const c of sources) {
      const empreinte = createHash('sha256').update(readFileSync(new URL(c, dossier))).digest('hex').slice(0, 16);
      expect(readFileSync(new URL(c.replace('.c', '.wasm.ts'), dossier), 'utf8'), c).toContain(`// Source : ${empreinte}`);
    }
  });

  it('se passent de WebAssembly : éteints, abîmés ou sans mémoire, le jeu calcule en TypeScript', () => {
    expect(ouvrirLeNoyau(NOYAU_VILLE, 1000)).not.toBeNull();
    expect(ouvrirLeNoyau('AGFzbQ==', 1000)).toBeNull();
    NOYAUX.actifs = false;
    expect(ouvrirLeNoyau(NOYAU_VILLE, 1000)).toBeNull();
    expect(noyauDe(new RenduDeLaVille(facades, palette))).toBeNull();
  });

  it('rangent leurs tableaux bout à bout, chacun à une adresse multiple de seize', () => {
    const m = new Memoire(new ArrayBuffer(200), 5);
    const a = m.octets(3);
    const b = m.virgules(4);
    expect([a.byteOffset, b.byteOffset]).toEqual([16, 32]);
    expect(() => m.entiers(40)).toThrow(RangeError);
    expect(new Memoire().entiers(40)).toHaveLength(40);
  });

  it('voilent la brume au bit près comme le TypeScript : dans une zone impaire, quand elle se lève, dans les deux sortes de tampon', () => {
    const teintes = Array.from({ length: 60 }, (_, i) => [(i * 37) & 255, (i * 91) & 255, (i * 53 + 40) & 255] as const);
    const fond = new Uint8Array(W * H * 4).fill(255);
    // Des teintes de la palette par petits carreaux, et quelques teintes d'ailleurs, comme celles d'un personnage.
    for (let i = 0; i < W * H; i++) fond.set(i % 97 ? teintes[(((i % W) >> 3) + ((i / W) >> 2) * 7) % 60] : [i & 255, (i >> 3) & 255, 9], 4 * i);
    const reglages: Partial<OptionsDeBrume>[] = [{}, { zone: { x: 11, y: 40, l: 201, h: 150 }, vent: -1, densite: 1.3 }, { zone: { x: 0, y: 25, l: W, h: 231 }, nappes: 1, reserve: 0, graine: 4 }];
    for (const r of reglages) {
      const options = { palette: teintes as unknown as OptionsDeBrume['palette'], ...r };
      NOYAUX.actifs = true;
      const avec = brume(options);
      NOYAUX.actifs = false;
      const sans = brume(options);
      for (let k = 0; k < 40; k++) {
        if (k === 25) avec.arreter();
        if (k === 25) sans.arreter();
        avec.pas();
        sans.pas();
        if (k === 12) avec.aLInstant(41.3);
        if (k === 12) sans.aLInstant(41.3);
        const a = k % 2 ? new Uint8Array(fond) : new Uint8ClampedArray(fond);
        const b = new Uint8Array(fond);
        for (const couche of ['derriere', 'devant'] as const) {
          avec.voiler(a, couche);
          sans.voiler(b, couche);
        }
        const vus = new Uint8Array(a.buffer);
        expect(Buffer.compare(vus, b), `${JSON.stringify(r)}, pas ${k}`).toBe(0);
        if (k === 3) expect(Buffer.compare(vus, fond)).not.toBe(0);
      }
    }
  });

  it('dessinent la route au bit près comme le TypeScript : à chaque étape, par chaque temps, de jour, de nuit, dans le tunnel, avec les images et sans', () => {
    const d = imagesDeLaRoute();
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    /** Ce qui n'est pas pareil dans les deux images : la couleur, et tout ce que la route note de chaque pixel. */
    const ecarts = (x: RenduDeLaRoute, y: RenduDeLaRoute): string[] => {
      const paires: [string, ArrayBufferView, ArrayBufferView][] = [
        ['couleur', a, b],
        ['teinte', x.indices, y.indices],
        ['sorte', x.genres, y.genres],
        ['côté', x.cotes, y.cotes],
        ['pente', x.pentes, y.pentes],
        ['profondeur', x.profondeurs, y.profondeurs],
      ];
      const octets = (v: ArrayBufferView) => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
      return paires.filter(([, u, v]) => Buffer.compare(octets(u), octets(v)) !== 0).map(([nom]) => nom);
    };
    const faux: string[] = [];
    let k = 0;
    for (const avecImages of [true, false]) {
      const [avec, sans] = lesDeuxRoutes(avecImages ? d : undefined);
      expect(noyauDeLaRoute(avec)).not.toBeNull();
      expect(noyauDeLaRoute(sans)).toBeNull();
      for (let etape = 0; etape < 5; etape++) {
        const t = tracer(GRAINE_DU_JEU, etape);
        const tunnel = t.passages.find((p) => p.type === 'tunnel');
        for (const m of METEOS) {
          const e = routeAuDepart(GRAINE_DU_JEU, etape, true);
          e.mode = 'course';
          // Une fois sur trois devant l'entrée ou dans le tunnel, s'il y en a un.
          e.z = tunnel && k % 3 === 0 ? tunnel.debut - 40 + (k % 5) * 60 : ((k * 0.37 + 0.03) % 0.95) * t.longueur;
          e.vitesse = 30;
          e.neigeAuSol = (k % 4) / 3;
          Object.assign(e, { meteo: m, suivante: null, fondu: 0, avantChangement: 1e9 });
          avec.reglages.heure = sans.reglages.heure = k % 2 ? null : ((k * 5) % 16) / 16 + 0.01;
          for (let p = 0; p < 25; p++) {
            avancer(e, pilote(e));
            avec.pasDesEffets(e);
            sans.pasDesEffets(e);
          }
          avec.dessiner(e, 0.4, a);
          sans.dessiner(e, 0.4, b);
          const pasPareil = ecarts(avec, sans);
          if (pasPareil.length > 0) faux.push(`étape ${etape + 1}, ${m}, à ${Math.round(e.z)} m : ${pasPareil.join(', ')}`);
          k++;
        }
      }
    }
    expect(k).toBeGreaterThan(50);
    expect(faux).toEqual([]);
  }, LONG);

  it('éclairent la ville comme le TypeScript : une nuance ou deux au plus, sur de rares pixels', () => {
    const avec = new RenduDeLaVille(facades, palette);
    const sans = new RenduDeLaVille(facades, palette, {}, { noyau: false });
    expect(noyauDe(avec)).not.toBeNull();
    expect(noyauDe(sans)).toBeNull();
    const a = new Uint8ClampedArray(W * H * 4);
    const b = new Uint8ClampedArray(W * H * 4);
    let valeurs = 0;
    let nuances = 0;
    let paliers = 0;
    let vues = 0;
    let k = 0;
    for (let y = 0; y < HAUTEUR; y++)
      for (let x = 0; x < LARGEUR; x++)
        for (const direction of DIRECTIONS) {
          const etat = { ...etatDeDepart(), x, y, direction, pas: 91 * k };
          if (!franchissable(etat, x, y)) continue;
          if (k++ % 2) etat.mouvement = { dx: 0, dy: -1, ecoule: k % 12 };
          // Deux images par endroit : la vue neuve, puis la vue gardée, dont le halo n'est pas refait.
          for (let i = 0; i < 2; i++) {
            etat.pas += i;
            avec.dessiner(etat, 0.4, a);
            sans.dessiner(etat, 0.4, b);
            for (let o = 0; o < a.length; o++) {
              const ecart = Math.abs(a[o] - b[o]);
              if (ecart > 2) paliers++;
              else if (ecart > 0) nuances++;
            }
            valeurs += a.length;
            vues++;
          }
        }
    expect(vues).toBeGreaterThan(100);
    // Mesuré le 21 décembre 2026 : une valeur sur dix mille d'une nuance ou deux, une sur dix millions d'un palier de lumière.
    expect(nuances / valeurs).toBeLessThan(5e-4);
    expect(paliers / valeurs).toBeLessThan(2e-6);
  }, LONG);
});
