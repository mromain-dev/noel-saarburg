import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { premierEcran } from '../src/core/depart';
import { commandesVides, lireLesCommandes } from '../src/evasion/vol/commandes';
import { decorDuVol, lutinsDuVol, premierPlanDuVol } from '../src/evasion/vol/dessins';
import { type EtatDuVol, entrerDansLeTemps, rangDuRoulis, volNeuf } from '../src/evasion/vol/etat';
import {
  type ImageEnCouleurs,
  NOMS_DE_LA_NAVETTE,
  NOMS_DES_LUTINS,
  NOMS_DEVANT,
  NOMS_DU_DECOR,
  NOMS_ETRANGES,
  type ImagesDuVol,
  type NomDeLaNavette,
  type NomDevant,
  type NomDuDecor,
  type NomEtrange,
  type NomDuLutin,
  COUPE_MIN,
  DEVANT_PAR_TEMPS,
  coupeDe,
  sansSaCoupe,
  decorEnImages,
  etrangesEnImages,
  poseDeLaNavette,
  vitreDe,
  premierPlanEnImages,
  NOMS_DE_LA_GRANDE,
  grandeEnImages,
  lutinsEnImages,
  imageDeLaPose,
  navetteEnImages,
  rangDuLooping,
} from '../src/evasion/vol/images';
import { POSES_DU_LOOPING, calculerLaNavette } from '../src/evasion/vol/navette3d';
import { ATTENTE_DE_LA_SORTIE, LUNE, PASSAGES_ETRANGES, RenduDuVol, SOLEIL, poserUneBande } from '../src/evasion/vol/rendu';
import { VOILE, VOILE_APRES, forceDuVoile, voileDu } from '../src/evasion/vol/voile';
import { RECIT_DE_LA_DEFAITE } from '../src/evasion/vol/textes';
import { DUREE, LES_TEMPS, type Temps } from '../src/evasion/vol/vagues';
import { DEFILEMENT, DUREE_DE_L_ECLAT, FIN_EN_BLANC, LACHE, avancer, envolee } from '../src/evasion/vol/vol';
import { FONT_CHARS } from '../src/gfx/glyphs';
import type { PadState } from '../src/input/gamepad';
import { DISPOSITIONS } from '../src/input/manetteAEcran';
import { LONG, maxCouleursParLigne } from './couleurs';

const COTE = W * H;
/** Les teintes de la neige et des lueurs, que tous les temps partagent. */
const TEINTES_COMMUNES = [0xffeeeeee | 0, (255 << 24) | (0xff << 16) | (0xee << 8) | 0xee];

function image(): { mots: Uint32Array; octets: Uint8Array } {
  const mots = new Uint32Array(COTE);
  return { mots, octets: new Uint8Array(mots.buffer) };
}

/**
 * Les quatorze images d'une planche de navette, telles que l'écran les lirait (en attendant la planche de Gemini,
 * on les prend à la navette calculée : le looping en garde une sur deux).
 */
function imagesDeLaNavette(): Partial<Record<NomDeLaNavette, ImageEnCouleurs>> {
  const c = calculerLaNavette();
  const images: Partial<Record<NomDeLaNavette, ImageEnCouleurs>> = {};
  const vers = (p: { l: number; h: number; px: Int32Array }): ImageEnCouleurs => ({ l: p.l, h: p.h, px: new Uint32Array(p.px.buffer) });
  for (const nom of NOMS_DE_LA_NAVETTE) {
    const [sorte, rang] = nom.split('-');
    const i = Number(rang) - 1;
    images[nom] = vers(sorte === 'roulis' ? c.roulis[i] : sorte === 'looping' ? c.looping[i * 2] : c.penche);
  }
  return images;
}
function navette(): ReturnType<typeof navetteEnImages> {
  return navetteEnImages(imagesDeLaNavette());
}

/** Une image convertie du dépôt, en mots de couleur, comme l'écran la lirait. */
function lirePng(chemin: string): ImageEnCouleurs {
  const p = PNG.sync.read(readFileSync(chemin));
  return { l: p.width, h: p.height, px: new Uint32Array(p.data.buffer, p.data.byteOffset, p.width * p.height) };
}

/** Les bandes du décor en images (assets/evasion/decor-*.png, des planches X1, X2 et X5). */
function imagesDuDecor(): Partial<Record<NomDuDecor, ImageEnCouleurs>> {
  const images: Partial<Record<NomDuDecor, ImageEnCouleurs>> = {};
  for (const nom of NOMS_DU_DECOR) images[nom] = lirePng(`assets/evasion/decor-${nom}.png`);
  return images;
}

/** Les bonbons, les corbeaux et les ombres en images (assets/evasion/vol-*.png, de la planche X3). */
function imagesDesLutins(): Partial<Record<NomDuLutin, ImageEnCouleurs>> {
  const images: Partial<Record<NomDuLutin, ImageEnCouleurs>> = {};
  for (const nom of NOMS_DES_LUTINS) images[nom] = lirePng(`assets/evasion/vol-${nom}.png`);
  return images;
}

/** Le premier plan en images (assets/evasion/devant-*.png, de la planche X6). */
function imagesDevant(): Partial<Record<NomDevant, ImageEnCouleurs>> {
  const images: Partial<Record<NomDevant, ImageEnCouleurs>> = {};
  for (const nom of NOMS_DEVANT) images[nom] = lirePng(`assets/evasion/devant-${nom}.png`);
  return images;
}

/** Les choses étranges en images (assets/evasion/etrange-*.png, de la planche X7). */
function imagesEtranges(): Partial<Record<NomEtrange, ImageEnCouleurs>> {
  const images: Partial<Record<NomEtrange, ImageEnCouleurs>> = {};
  for (const nom of NOMS_ETRANGES) images[nom] = lirePng(`assets/evasion/etrange-${nom}.png`);
  return images;
}

/** La grande ombre : les quatre poses du grand de la plaine (assets/plaine/ombre-grand-*.png). */
function imagesDeLaGrande(): ImageEnCouleurs[] {
  return NOMS_DE_LA_GRANDE.map((nom) => lirePng(`assets/plaine/${nom}.png`));
}

/** Toutes les images du vol, sauf la navette. */
function imagesDuVol(): ImagesDuVol {
  return { decor: imagesDuDecor(), lutins: imagesDesLutins(), devant: imagesDevant(), etranges: imagesEtranges(), grande: imagesDeLaGrande() };
}

/** Remplit l'écran : un bonbon de chaque sorte, une ombre qui guette, une ombre défaite, un bonbon qui éclate, la grande ombre et une autre qui se défait, des tirs. */
function remplir(e: EtatDuVol): void {
  const poser = (i: number, sorte: 'papillote' | 'sucette' | 'ombre' | 'grande', phase: EtatDuVol['ennemis'][number]['phase'], x: number, y: number) =>
    Object.assign(e.ennemis[i], { actif: true, sorte, phase, x, y, y0: y, age: 13, compte: 20, touche: 0, chapeauX: x, chapeauY: y + 10, chapeauAngle: 1.3 });
  poser(0, 'papillote', 'vole', 300, 60);
  poser(1, 'sucette', 'vole', 360, 150);
  poser(2, 'ombre', 'guette', W - 70, 110);
  poser(3, 'ombre', 'defaite', 240, 90);
  poser(4, 'papillote', 'eclate', 200, 200);
  poser(5, 'ombre', 'fuite', 150, 40);
  poser(6, 'grande', 'guette', W - 130, 180);
  poser(7, 'grande', 'defaite', 420, 60);
  e.ennemis[0].touche = 2;
  for (let i = 0; i < 4; i++) Object.assign(e.tirs[i], { actif: true, x: 120 + i * 40, y: 128 });
}

/** Un vol au temps voulu, `dans` pas après son début. */
function auTemps(temps: Temps, dans: number, graine = 3): EtatDuVol {
  const e = volNeuf(graine, temps);
  e.pasDuTemps = dans;
  e.distance = dans * DEFILEMENT[temps];
  e.pas = dans;
  return e;
}

describe('Le vol : l’écran dessiné par code', () => {
  it(
    'chaque temps peint tout l’écran, sous 256 couleurs par ligne, avec les images de la navette et du décor, et sans elles',
    () => {
      const poses = navette();
      expect(poses).not.toBeNull();
      const autres = imagesDuVol();
      for (const avecImages of [true, false])
        for (const temps of LES_TEMPS)
          for (const dans of [0, 10, ATTENTE_DE_LA_SORTIE + 30, Math.floor(DUREE[temps] / 2), DUREE[temps] - 1]) {
            const e = auTemps(temps, dans);
            if (temps !== 'ciel') remplir(e);
            const rendu = new RenduDuVol(e, avecImages ? poses : null, avecImages ? autres : null);
            const { mots, octets } = image();
            rendu.dessiner(mots, 0.5);
            for (let i = 0; i < COTE; i++) if (mots[i] >>> 24 !== 255) throw new Error(`pixel vide en ${i % W}, ${Math.floor(i / W)} (${temps}, ${dans})`);
            expect(maxCouleursParLigne(octets, W, H)).toBeLessThanOrEqual(256);
          }
    },
    LONG,
  );

  it('chaque bande défile à sa vitesse, et les plus lointaines plus lentement', () => {
    const decor = decorDuVol();
    for (const temps of LES_TEMPS) {
      const bandes = decor[temps].filter((b) => b.repete);
      for (let i = 1; i < bandes.length; i++) expect(bandes[i].vitesse).toBeGreaterThan(bandes[i - 1].vitesse);
    }
    // Posée à deux places, une bande s'est décalée d'autant.
    const b = decor.sarre[2];
    const a = new Uint32Array(COTE);
    const c = new Uint32Array(COTE);
    poserUneBande(a, b, 100, 0, W);
    poserUneBande(c, b, 117, 0, W);
    const y = b.haut + b.toile.h - 10;
    for (let x = 0; x < W - 17; x++) expect(c[y * W + x]).toBe(a[y * W + x + 17]);
  });

  it('la sortie et la Sarre partagent leurs bandes : le décor continue sans couture', () => {
    const fin = volNeuf(3, 'sortie');
    fin.pasDuTemps = DUREE.sortie;
    fin.distance = DUREE.sortie * DEFILEMENT.sortie;
    const r1 = new RenduDuVol(fin);
    const avant = image().mots;
    r1.dessiner(avant);
    // Le même vol, un pas plus tard : la Sarre commence.
    entrerDansLeTemps(fin, 'sarre');
    const apres = image().mots;
    r1.dessiner(apres);
    // Les toits, au même endroit (à un pixel près, le temps d'un pas), sans saut.
    const y = 200;
    let pareils = 0;
    for (let x = 0; x < W - 1; x++) if (avant[y * W + x] === apres[y * W + x] || avant[y * W + x + 1] === apres[y * W + x]) pareils++;
    expect(pareils / (W - 1)).toBeGreaterThan(0.95);
  });

  it('d’un temps à l’autre, un voile couvre tout, et tout le décor change d’un coup derrière lui', () => {
    const e = auTemps('sarre', 1000);
    const rendu = new RenduDuVol(e);
    const { mots } = image();
    // Les teintes que la Sarre est seule à avoir (ni la forêt, ni la neige ne les portent).
    const decor = decorDuVol();
    const deLaForet = new Set(decor.sapins.flatMap((b) => Array.from(b.base)));
    for (const t of TEINTES_COMMUNES) deLaForet.add(t);
    const sarre = new Set(decor.sarre.flatMap((b) => Array.from(b.base)).filter((t) => !deLaForet.has(t)));
    const deLaSarre = () => {
      let n = 0;
      for (let i = 0; i < COTE; i++) if (sarre.has(mots[i] | 0)) n++;
      return n / COTE;
    };
    // Au milieu de la Sarre, pas de voile : la ville et la rivière se voient.
    rendu.dessiner(mots);
    expect(deLaSarre()).toBeGreaterThan(0.2);
    // À la fin, la bourrasque couvre tout : sur une ligne, plus que la teinte du voile et son léger relief
    // (hors flocons et traits de neige).
    e.pasDuTemps = DUREE.sarre - 2;
    e.distance = e.pasDuTemps * DEFILEMENT.sarre;
    rendu.dessiner(mots);
    expect(deLaSarre()).toBeLessThan(0.002);
    const ligne = H - 8;
    const verts = Array.from({ length: W }, (_, x) => (mots[ligne * W + x] >>> 8) & 255).sort((a, b) => a - b);
    expect(verts[Math.floor(W * 0.9)] - verts[Math.floor(W * 0.05)]).toBeLessThanOrEqual(22);
    // La forêt commence sous le voile ; quand il s'est levé, plus rien de la Sarre, d'un bord à l'autre.
    entrerDansLeTemps(e, 'sapins');
    rendu.dessiner(mots);
    expect(deLaSarre()).toBeLessThan(0.002);
    for (const p of [VOILE.tenue + VOILE.leve, 1000]) {
      e.pasDuTemps = p;
      e.distance = p * DEFILEMENT.sapins;
      rendu.dessiner(mots);
      expect(deLaSarre()).toBeLessThan(0.002);
    }
  });

  it('le voile : la bourrasque après la Sarre, les nuages avant le ciel ; rien entre la sortie et la Sarre, ni après une reprise', () => {
    expect(VOILE_APRES).toEqual({ sarre: 'bourrasque', sapins: 'nuages' });
    // Il monte doucement, couvre tout de part et d'autre du changement, puis se lève.
    let avant = 0;
    for (let p = DUREE.sarre - VOILE.tenue - VOILE.monte; p <= DUREE.sarre; p++) {
      const f = forceDuVoile('sarre', p, false);
      expect(f).toBeGreaterThanOrEqual(avant);
      expect(Number.isInteger(f)).toBe(true);
      avant = f;
    }
    expect(forceDuVoile('sarre', DUREE.sarre - VOILE.tenue - VOILE.monte - 1, false)).toBe(0);
    expect(forceDuVoile('sarre', DUREE.sarre - VOILE.tenue, false)).toBe(1024);
    expect(voileDu('sarre', DUREE.sarre - 1, false)).toBe('bourrasque');
    expect(forceDuVoile('sapins', 0, true)).toBe(1024);
    expect(voileDu('sapins', 0, true)).toBe('bourrasque');
    for (let p = VOILE.tenue; p < VOILE.tenue + VOILE.leve; p++) expect(forceDuVoile('sapins', p + 1, true)).toBeLessThanOrEqual(forceDuVoile('sapins', p, true));
    expect(forceDuVoile('sapins', VOILE.tenue + VOILE.leve, true)).toBe(0);
    expect(voileDu('sapins', VOILE.tenue + VOILE.leve, true)).toBeNull();
    // Le ciel s'ouvre après les nuages.
    expect(voileDu('sapins', DUREE.sapins - 1, false)).toBe('nuages');
    expect(forceDuVoile('ciel', 5, true)).toBe(1024);
    expect(voileDu('ciel', 5, true)).toBe('nuages');
    // Après une reprise (sans suite), le temps recommence sans voile ; la sortie et le ciel finissent sans voile.
    expect(forceDuVoile('sapins', 0, false)).toBe(0);
    expect(forceDuVoile('sortie', DUREE.sortie - 1, false)).toBe(0);
    expect(forceDuVoile('sarre', 0, true)).toBe(0);
    expect(forceDuVoile('ciel', DUREE.ciel - 1, false)).toBe(0);
    // Le voile tient sur le silence de la musique avant la forêt (ses quatre dernières lignes : 0,42 s, 21 pas).
    expect(VOILE.tenue).toBeGreaterThanOrEqual(15);
  });

  it('devant la navette passent, plus vite que tout le décor, des objets du premier plan ; rien dans le ciel', () => {
    const devant = premierPlanDuVol();
    const decor = decorDuVol();
    for (const temps of ['sarre', 'sapins'] as const) {
      const pp = devant[temps];
      expect(pp).not.toBeNull();
      if (!pp) continue;
      // Plus vite que la navette, et donc que toutes les bandes.
      expect(pp.vitesse).toBeGreaterThan(1);
      for (const b of decor[temps]) expect(b.vitesse).toBeLessThan(pp.vitesse);
      // Chacun tient au bord de l'écran, sans couvrir le milieu, où volent la navette et les ennemis.
      for (const o of pp.objets) expect(o.toile.h).toBeLessThan(100);
    }
    expect(devant.ciel).toBeNull();
    // Le long du temps, des objets passent : l'image change, en haut ou en bas de l'écran.
    const e = auTemps('sarre', 0);
    const rendu = new RenduDuVol(e);
    const nu = new RenduDuVol(auTemps('sarre', 0));
    (nu as unknown as { devant: Record<string, null> }).devant.sarre = null;
    let vus = 0;
    for (let pas = 0; pas < 3000; pas += 25) {
      e.distance = pas * DEFILEMENT.sarre;
      e.pas = pas;
      e.pasDuTemps = pas;
      const avec = image().mots;
      const sans = image().mots;
      Object.assign((nu as unknown as { etat: EtatDuVol }).etat, { distance: e.distance, pas, pasDuTemps: pas });
      rendu.dessiner(avec, 0);
      nu.dessiner(sans, 0);
      let differe = false;
      for (let i = 0; i < COTE && !differe; i++) if (avec[i] !== sans[i]) differe = true;
      if (differe) vus++;
    }
    expect(vus).toBeGreaterThan(10);
    expect(vus).toBeLessThan(110);
  });

  it('le premier plan en images : chaque temps a ses objets, le ciel reste libre ; les lampes gardent leur halo', () => {
    const devant = premierPlanDuVol();
    premierPlanEnImages(devant, imagesDevant());
    const decor = decorDuVol();
    for (const temps of ['sortie', 'sarre', 'sapins'] as const) {
      const pp = devant[temps];
      expect(pp).not.toBeNull();
      if (!pp) continue;
      expect(pp.objets.map((o) => o.nom)).toEqual(DEVANT_PAR_TEMPS[temps]);
      for (const b of decor[temps]) expect(b.vitesse).toBeLessThan(pp.vitesse);
      for (const o of pp.objets) {
        // Au bord de l'écran : le milieu, où l'on joue, reste libre.
        expect(o.toile.h).toBeLessThanOrEqual(100);
        expect(o.toile.l).toBeLessThanOrEqual(160);
        for (let k = 0; k < o.lueurs.length; k += 2) {
          expect(o.lueurs[k]).toBeLessThan(o.toile.l);
          expect(o.lueurs[k + 1]).toBeLessThan(o.toile.h);
        }
      }
    }
    expect(devant.ciel).toBeNull();
    const objet = (nom: string) => LES_TEMPS.flatMap((t) => devant[t]?.objets ?? []).find((o) => o.nom === nom)!;
    // Une lanterne, un halo (ses deux vitres n'en font qu'un) ; les lampions allumés, chacun le sien ; la branche, aucun.
    expect(objet('lampadaire').lueurs.length).toBe(2);
    expect(objet('lanterne').lueurs.length).toBe(2);
    expect(objet('lampions').lueurs.length).toBeGreaterThanOrEqual(4);
    expect(objet('branche').lueurs.length).toBe(0);
    expect(objet('lampadaire').bord).toBe('bas');
    expect(objet('lampions').bord).toBe('haut');
  });

  it('le premier plan ne montre aucune coupe nette : ce qui était coupé sur la planche passe derrière le bord de l’écran', () => {
    const images = imagesDevant();
    const devant = premierPlanDuVol();
    premierPlanEnImages(devant, images);
    for (const temps of LES_TEMPS) {
      for (const o of devant[temps]?.objets ?? []) {
        // Sur chaque côté, jamais COUPE_MIN pixels pleins d'affilée.
        for (const x of [0, o.toile.l - 1]) {
          let suite = 0;
          for (let y = 0; y < o.toile.h; y++) {
            suite = o.toile.px[y * o.toile.l + x] ? suite + 1 : 0;
            expect(suite, `${o.nom}, colonne ${x}, rangée ${y}`).toBeLessThan(COUPE_MIN);
          }
        }
        // Il garde au moins les deux cinquièmes de son image (du toit : le faîte, la cheminée, la girouette).
        const brute = images[o.nom as NomDevant]!;
        expect(o.toile.h * 5, o.nom).toBeGreaterThanOrEqual(brute.h * 2);
      }
    }
    // La branche sciée monte d'en bas, son tronc sous l'écran ; le toit aussi, dont on ne voit plus que le faîte.
    const objet = (nom: string) => LES_TEMPS.flatMap((t) => devant[t]?.objets ?? []).find((o) => o.nom === nom)!;
    expect(objet('branche').bord).toBe('bas');
    expect(objet('toit').bord).toBe('bas');
    expect(objet('glacons').bord).toBe('haut');
    // Les images que rien ne peut sauver ne passent jamais.
    for (const temps of LES_TEMPS) for (const nom of ['cerf-volant', 'enseigne', 'nuage'] as const) expect(DEVANT_PAR_TEMPS[temps]).not.toContain(nom);
    expect(coupeDe(images.enseigne!)).not.toBeNull();
    expect(sansSaCoupe(images.enseigne!, 'haut').otees * 2).toBeGreaterThan(images.enseigne!.h);
  });

  it('les choses étranges passent chacune une fois, dans leur temps, et la lune accompagne toute la nuit', () => {
    const choses = etrangesEnImages(imagesEtranges());
    for (const nom of NOMS_ETRANGES) expect(choses[nom]).toBeDefined();
    // La montgolfière flotte seule : son banc de nuage est rogné, la nacelle et sa lanterne restent.
    const m = choses.montgolfiere!;
    expect(m.toile.h).toBeLessThan(50);
    expect(m.lampes[1]).toBeLessThan(m.toile.h);
    // Chacune entre par la droite, une seule fois ; dans la Sarre et les sapins, elle est sortie avant la fin du temps.
    expect(new Set(PASSAGES_ETRANGES.map((p) => p.nom)).size).toBe(PASSAGES_ETRANGES.length);
    const decor = decorDuVol();
    for (const p of PASSAGES_ETRANGES) {
      const t = choses[p.nom]!.toile;
      const fin = DUREE[p.temps] * DEFILEMENT[p.temps];
      expect(decor[p.temps].some((b) => b.nom === p.apres)).toBe(true);
      if (p.temps !== 'ciel') expect((1 - p.entre) * fin * p.vitesse).toBeGreaterThan(W + t.l);
    }
    // Elle se voit : l'image change à son passage, et seulement pendant son temps.
    const passe = (temps: Temps, dans: number) => {
      const e = auTemps(temps, dans);
      const avec = image().mots;
      const sans = image().mots;
      new RenduDuVol(e, null, { etranges: imagesEtranges() }).dessiner(avec, 0);
      new RenduDuVol(auTemps(temps, dans)).dessiner(sans, 0);
      let n = 0;
      for (let i = 0; i < COTE; i++) if (avec[i] !== sans[i]) n++;
      return n;
    };
    for (const p of PASSAGES_ETRANGES.filter((q) => q.nom !== 'montgolfiere')) {
      // Le pas où elle est au milieu de l'écran.
      const fin = DUREE[p.temps] * DEFILEMENT[p.temps];
      const d = p.entre * fin + (W / 2 + 40) / p.vitesse;
      if (d > fin) continue;
      expect(passe(p.temps, Math.floor(d / DEFILEMENT[p.temps]))).toBeGreaterThan(300);
    }
    // La lune : dans la Sarre, en haut à droite ; dans le ciel, elle s'est couchée derrière la mer de nuages.
    expect(passe('sarre', 10)).toBeGreaterThan(1500);
    const e = auTemps('ciel', DUREE.ciel - 1);
    const sans = image().mots;
    const avec = image().mots;
    new RenduDuVol(auTemps('ciel', DUREE.ciel - 1)).dessiner(sans, 0);
    const r = new RenduDuVol(e, null, { etranges: { lune: imagesEtranges().lune } });
    r.dessiner(avec, 0);
    let n = 0;
    for (let i = 0; i < COTE; i++) if (avec[i] !== sans[i]) n++;
    expect(n).toBe(0);
    expect(LUNE.vitesse).toBeLessThan(0.05);
  });

  it('dans la cabine allumée de la navette, deux têtes : la grande derrière, la petite devant', () => {
    const images: Partial<Record<NomDeLaNavette, ImageEnCouleurs>> = {};
    for (const nom of NOMS_DE_LA_NAVETTE) images[nom] = lirePng(`assets/evasion/navette-${nom}.png`);
    const n = navetteEnImages(images)!;
    const brute = poseDeLaNavette(images['roulis-2']!);
    const pose = n.roulis[n.aPlat];
    const vitre = vitreDe(brute);
    expect(vitre.length).toBeGreaterThanOrEqual(6);
    // La vitre, sombre dans l'image, est devenue chaude et claire, sauf les deux têtes, sombres.
    const sombres = vitre.filter((k) => (pose.px[k] & 255) < 80);
    const claires = vitre.filter((k) => (pose.px[k] & 255) > 200);
    expect(sombres.length).toBe(3);
    expect(claires.length).toBe(vitre.length - 3);
    const colonnes = [...new Set(sombres.map((k) => k % pose.l))].sort((a, b) => a - b);
    expect(colonnes.length).toBe(2);
    // La petite tête (un pixel) est devant, côté nez.
    expect(sombres.filter((k) => k % pose.l === colonnes[1]).length).toBe(1);
    expect(sombres.filter((k) => k % pose.l === colonnes[0]).length).toBe(2);
  });

  it('dans « Le ciel », le soleil sort de la mer de nuages et monte ; la neige ne tombe que la nuit', () => {
    const autres = imagesDuVol();
    const clair = (temps: Temps, dans: number) => {
      const e = auTemps(temps, dans);
      const { mots } = image();
      new RenduDuVol(e, null, autres).dessiner(mots, 0);
      let n = 0;
      for (let y = 100; y < 180; y++)
        for (let x = SOLEIL.x - 10; x <= SOLEIL.x + 10; x++) {
          const c = mots[y * W + x];
          if ((c & 255) > 245 && ((c >>> 8) & 255) > 230) n++;
        }
      return n;
    };
    expect(clair('ciel', 100)).toBe(0);
    expect(clair('ciel', DUREE.ciel - 1)).toBeGreaterThan(200);
    // La neige : d'un pas à l'autre, au même endroit du décor, seuls les flocons bougent.
    const bouge = (temps: Temps, dans: number) => {
      const e = auTemps(temps, dans);
      const r = new RenduDuVol(e, null, autres);
      const a = image().mots;
      const b = image().mots;
      r.dessiner(a, 0);
      e.pas += 7;
      r.dessiner(b, 0);
      let n = 0;
      for (let i = 150 * W; i < COTE; i++) if (a[i] !== b[i]) n++;
      return n;
    };
    expect(bouge('sapins', 600)).toBeGreaterThan(40);
    expect(bouge('ciel', 600)).toBe(0);
  });

  it('à la fin, la navette s’en va vers le soleil et l’image devient lumière', () => {
    const e = auTemps('ciel', DUREE.ciel);
    e.mode = 'fini';
    const r = new RenduDuVol(e, null, imagesDuVol());
    const { mots } = image();
    r.dessiner(mots, 0);
    const blancs = () => {
      let n = 0;
      for (let i = 0; i < COTE; i++) if ((mots[i] & 255) >= 250 && ((mots[i] >>> 8) & 255) >= 240) n++;
      return n;
    };
    const avant = blancs();
    for (let i = 0; i < FIN_EN_BLANC; i++) envolee(e);
    r.dessiner(mots, 0);
    expect(avant).toBeLessThan(COTE / 4);
    expect(blancs()).toBe(COTE);
  });

  it('le décor en images : chaque bande garde sa vitesse et son pied, le quai ses lampes', () => {
    const decor = decorDuVol();
    const code = { sortie: decor.sortie.slice(), sarre: decor.sarre.slice(), sapins: decor.sapins.slice(), ciel: decor.ciel.slice() };
    decorEnImages(decor, imagesDuDecor());
    for (const temps of LES_TEMPS)
      for (let i = 0; i < decor[temps].length; i++) {
        const a = code[temps][i];
        const b = decor[temps][i];
        expect(b.nom).toBe(a.nom);
        expect(b.vitesse).toBe(a.vitesse);
        if ((NOMS_DU_DECOR as readonly string[]).includes(a.nom)) {
          expect(b).not.toBe(a);
          // Le pied reste où il était (les collines montent un peu, pour que le château dépasse des toits).
          expect(a.haut + a.toile.h - (b.haut + b.toile.h)).toBe(a.nom === 'collines' ? 30 : 0);
        } else expect(b).toBe(a);
      }
    // La sortie et la Sarre partagent toujours leurs bandes.
    expect(decor.sortie[2]).toBe(decor.sarre[2]);
    const quai = decor.sarre.find((b) => b.nom === 'quai')!;
    expect(quai.lueurs!.length / 2).toBeGreaterThanOrEqual(3);
    for (let k = 0; k < quai.lueurs!.length; k += 2) expect(quai.lueurs![k + 1]).toBeLessThan(quai.toile.h / 2);
  });

  it('les bonbons en images : trois couleurs de papillotes et de sucettes, chacune à sa place ; les ombres, les corbeaux', () => {
    const L = lutinsDuVol();
    const dessinees = { corbeau: L.corbeau, ombre: L.ombre, chapeau: L.chapeau };
    lutinsEnImages(L, imagesDesLutins());
    expect(L.papillotes!.length).toBe(3);
    expect(L.sucettes!.length).toBe(3);
    for (const v of L.papillotes!) expect(v.length).toBe(2);
    for (const v of L.sucettes!) expect(v.length).toBe(4);
    expect(L.corbeau).not.toBe(dessinees.corbeau);
    expect(L.ombre).not.toBe(dessinees.ombre);
    expect(L.chapeau.length).toBe(8);
    // La papillote violette est la rouge, tournée sur le cercle des couleurs : même dessin, d'autres teintes.
    expect(L.papillotes![2][0].toile).toBe(L.papillotes![0][0].toile);
    expect(Array.from(L.papillotes![2][0].teintes)).not.toEqual(Array.from(L.papillotes![0][0].teintes));
    // Deux papillotes voisines n'ont pas la même couleur à l'écran.
    const e = auTemps('sarre', 100);
    const poser = (i: number, x: number) => Object.assign(e.ennemis[i], { actif: true, sorte: 'papillote', phase: 'vole', x, y: 100, y0: 100, age: 0, compte: 0, touche: 0 });
    poser(0, 200);
    poser(1, 260);
    const rendu = new RenduDuVol(e, null, { lutins: imagesDesLutins() });
    const { mots } = image();
    rendu.dessiner(mots);
    expect(mots[100 * W + 200]).not.toBe(mots[100 * W + 260]);
  });

  it('dans « Le ciel », le jour se lève : le haut du ciel s’éclaircit et bleuit', () => {
    const e = volNeuf(3, 'ciel');
    const rendu = new RenduDuVol(e);
    const { mots } = image();
    const clarte = (c: number) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    const hauts: number[] = [];
    for (const p of [0, 500, 1000, 1500, DUREE.ciel - 1]) {
      e.pasDuTemps = p;
      rendu.dessiner(mots);
      hauts.push(mots[2 * W + 200]);
    }
    for (let i = 1; i < hauts.length; i++) expect(clarte(hauts[i])).toBeGreaterThanOrEqual(clarte(hauts[i - 1]));
    const fin = hauts[hauts.length - 1];
    expect((fin >>> 16) & 255).toBeGreaterThan(fin & 255);
  });

  it('un bonbon qui éclate lance tout autour des paillettes, du sucre et du bolduc, puis plus rien', () => {
    const avec = auTemps('sarre', 200);
    const sans = auTemps('sarre', 200);
    const en = avec.ennemis[7];
    Object.assign(en, { actif: true, sorte: 'papillote', phase: 'eclate', x: 220, y: 120, y0: 120, age: 40, compte: 0 });
    const r1 = new RenduDuVol(avec, null);
    const r2 = new RenduDuVol(sans, null);
    const changes = (): { pres: number; loin: number } => {
      const a = image().mots;
      const b = image().mots;
      r1.dessiner(a, 0);
      r2.dessiner(b, 0);
      let pres = 0;
      let loin = 0;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          if (a[y * W + x] === b[y * W + x]) continue;
          if (Math.hypot(x - en.x, y - en.y) < 70) pres++;
          else loin++;
        }
      return { pres, loin };
    };
    // Au milieu de l'éclat : des dizaines de petits points autour du bonbon, et rien ailleurs.
    en.compte = 20;
    const milieu = changes();
    expect(milieu.pres).toBeGreaterThan(40);
    expect(milieu.loin).toBe(0);
    // Au bout de son temps, il n'en reste rien.
    en.compte = DUREE_DE_L_ECLAT;
    expect(changes().pres).toBe(0);
  });

  it('la navette en images : ses poses suivent le roulis, et le looping tourne d’un huitième par image', () => {
    const n = navette()!;
    expect(n.roulis).toHaveLength(5);
    // À plat : la deuxième pose de la planche (de profil), choisie par Mathieu.
    expect(n.aPlat).toBe(1);
    expect(imageDeLaPose(n, 'droite', 0, 0)).toBe(n.roulis[1]);
    // En descendant, elle passe par les trois poses d'après (le dessus des ailes) ; en montant, par celle d'avant (le ventre).
    expect(imageDeLaPose(n, 'descend', 0.5, 0)).toBe(n.roulis[2]);
    expect(imageDeLaPose(n, 'descend', 1.2, 0)).toBe(n.roulis[3]);
    expect(imageDeLaPose(n, 'descend', 2, 0)).toBe(n.roulis[4]);
    expect(imageDeLaPose(n, 'monte', -2, 0)).toBe(n.roulis[0]);
    // La navette calculée garde sa pose à plat au milieu.
    const c = calculerLaNavette();
    expect(imageDeLaPose(c, 'droite', 0, 0)).toBe(c.roulis[2]);
    expect(imageDeLaPose(c, 'descend', 1, 0)).toBe(c.roulis[3]);
    expect(imageDeLaPose(c, 'monte', -2, 0)).toBe(c.roulis[0]);
    expect(imageDeLaPose(n, 'penche', 0, 0)).toBe(n.penche);
    expect(rangDuLooping(0)).toBe(0);
    expect(rangDuLooping(-Math.PI / 2)).toBe(2);
    expect(rangDuLooping(-Math.PI)).toBe(4);
    expect(rangDuLooping(-Math.PI * 2 + 0.1)).toBe(0);
    expect(rangDuLooping(-Math.PI / 2, 16)).toBe(4);
    // Une pose manque (l'ancienne planche, sans roulis) : on prend la navette calculée.
    const sansRoulis = imagesDeLaNavette();
    delete sansRoulis['roulis-3'];
    expect(navetteEnImages(sansRoulis)).toBeNull();
    expect(navetteEnImages({})).toBeNull();
  });

  it('la planche de Gemini, convertie : quatorze poses, la navette d’une cinquantaine de pixels de long à plat', () => {
    const images: Partial<Record<NomDeLaNavette, ImageEnCouleurs>> = {};
    for (const nom of NOMS_DE_LA_NAVETTE) {
      const p = PNG.sync.read(readFileSync(`assets/evasion/navette-${nom}.png`));
      images[nom] = { l: p.width, h: p.height, px: new Uint32Array(p.data.buffer, p.data.byteOffset, p.width * p.height) };
    }
    const n = navetteEnImages(images)!;
    expect(n).not.toBeNull();
    for (const p of [...n.roulis, n.penche, n.looping[0], n.looping[4]]) {
      expect(p.l).toBeGreaterThanOrEqual(46);
      expect(p.l).toBeLessThanOrEqual(50);
    }
    // En descendant, on voit le dessus des ailes : la pose est plus haute qu'à plat.
    expect(n.roulis[4].h).toBeGreaterThan(n.roulis[2].h);
    // Le nez en haut : plus haute que large.
    expect(n.looping[2].h).toBeGreaterThan(n.looping[2].l);
  });

  it('la navette calculée : cinq poses de roulis de même taille, cernées, et seize poses de looping', () => {
    const c = calculerLaNavette();
    expect(c.looping).toHaveLength(POSES_DU_LOOPING);
    for (const p of c.roulis) {
      expect([p.l, p.h]).toEqual([c.roulis[0].l, c.roulis[0].h]);
      // Elle tient dans son image, avec un pixel de marge (le cerne ne touche pas le bord).
      for (let x = 0; x < p.l; x++) expect(p.px[x]).toBe(0);
      for (let x = 0; x < p.l; x++) expect(p.px[(p.h - 1) * p.l + x]).toBe(0);
      // Une quarantaine de pixels de long, comme avant.
      let g = p.l;
      let d = 0;
      for (let i = 0; i < p.px.length; i++) if (p.px[i] !== 0) {
        g = Math.min(g, i % p.l);
        d = Math.max(d, i % p.l);
      }
      expect(d - g).toBeGreaterThan(46);
      expect(d - g).toBeLessThan(54);
    }
    // En descendant, on voit le dessus des ailes : la pose s'étend plus bas que la pose à plat.
    const basDe = (p: { l: number; h: number; px: Int32Array }) => {
      for (let y = p.h - 1; y >= 0; y--) for (let x = 0; x < p.l; x++) if (p.px[y * p.l + x] !== 0) return y;
      return 0;
    };
    expect(basDe(c.roulis[4])).toBeGreaterThan(basDe(c.roulis[2]));
    // Le nez en haut, au quart du looping : la pose est plus haute que large.
    const quart = c.looping[POSES_DU_LOOPING / 4];
    let haut = quart.h;
    let bas = 0;
    let gauche = quart.l;
    let droite = 0;
    for (let i = 0; i < quart.px.length; i++) if (quart.px[i] !== 0) {
      haut = Math.min(haut, Math.floor(i / quart.l));
      bas = Math.max(bas, Math.floor(i / quart.l));
      gauche = Math.min(gauche, i % quart.l);
      droite = Math.max(droite, i % quart.l);
    }
    expect(bas - haut).toBeGreaterThan(droite - gauche);
  });

  it('la navette roule quand on monte ou descend, et revient à plat quand on lâche', () => {
    const e = auTemps('sarre', 0);
    const monter = { ...LACHE, y: -1 };
    // En montant, son ventre (−2) ; en descendant, le dessus des ailes (2).
    for (let i = 0; i < 10; i++) avancer(e, monter);
    expect(rangDuRoulis(e.navette)).toBe(-2);
    for (let i = 0; i < 10; i++) avancer(e, LACHE);
    expect(rangDuRoulis(e.navette)).toBe(0);
    for (let i = 0; i < 10; i++) avancer(e, { ...LACHE, y: 1 });
    expect(rangDuRoulis(e.navette)).toBe(2);
  });

  it('au début, la navette est dans la fenêtre, derrière les barreaux ; le décor attend qu’ils sautent', () => {
    const e = volNeuf(3);
    const rendu = new RenduDuVol(e);
    const { mots } = image();
    rendu.dessiner(mots);
    const avant = mots.slice();
    for (let i = 0; i < ATTENTE_DE_LA_SORTIE - 1; i++) avancer(e, LACHE);
    rendu.dessiner(mots);
    // Rien n’a bougé dans le décor (le mur de gauche est pareil).
    for (let y = 0; y < 100; y++) expect(mots[y * W + 5]).toBe(avant[y * W + 5]);
  });

  it('la grande ombre : les quatre poses du grand de la plaine, ou son dessin ; deux corbeaux la portent ; défaite, elle devient neige', () => {
    const L = lutinsDuVol();
    const dessinee = L.grande;
    expect(dessinee.length).toBeGreaterThanOrEqual(1);
    // Une image de trop de teintes : elle garde son dessin.
    grandeEnImages(L, []);
    expect(L.grande).toBe(dessinee);
    grandeEnImages(L, imagesDeLaGrande());
    expect(L.grande.length).toBe(4);
    for (const pose of L.grande) {
      expect(pose.toile.l).toBeGreaterThan(40);
      expect(pose.toile.h).toBeGreaterThan(48);
    }
    // À l'écran, avec les images et sans elles : elle couvre bien plus qu'une petite ombre, et ses corbeaux volent au-dessus d'elle.
    for (const autres of [imagesDuVol(), null]) {
      const change = (sorte: 'ombre' | 'grande', phase: 'guette' | 'defaite', compte: number) => {
        const e = auTemps('sapins', 600);
        const r = new RenduDuVol(e, null, autres);
        const vide = image().mots;
        r.dessiner(vide, 0);
        Object.assign(e.ennemis[0], { actif: true, sorte, phase, x: 300, y: 128, y0: 128, age: 13, compte, touche: 0, chapeauX: 300, chapeauY: 400 });
        const plein = image().mots;
        r.dessiner(plein, 0);
        let n = 0;
        let haut = H;
        let bas = 0;
        for (let i = 0; i < COTE; i++)
          if (vide[i] !== plein[i]) {
            n++;
            haut = Math.min(haut, Math.floor(i / W));
            bas = Math.max(bas, Math.floor(i / W));
          }
        return { n, haut, bas };
      };
      const petite = change('ombre', 'guette', 20);
      const grande = change('grande', 'guette', 20);
      expect(grande.n).toBeGreaterThan(petite.n * 2);
      // Les corbeaux : au-dessus de sa tête (sa boîte monte à 128 − 27).
      expect(grande.haut).toBeLessThan(128 - 34);
      expect(grande.bas).toBeGreaterThan(128 + 20);
      // Défaite : plus de silhouette, de la neige (bien plus que pour une petite), puis plus rien.
      expect(change('grande', 'defaite', 10).n).toBeLessThan(grande.n);
      expect(change('grande', 'defaite', 30).n).toBeGreaterThan(change('ombre', 'defaite', 30).n);
      expect(change('grande', 'defaite', 131).n).toBe(0);
    }
  });

  it(
    'une image se calcule vite',
    () => {
      const autres = imagesDuVol();
      for (const temps of LES_TEMPS) {
        const e = auTemps(temps, 300);
        if (temps !== 'ciel') remplir(e);
        const rendu = new RenduDuVol(e, navette(), autres);
        const { mots } = image();
        for (let i = 0; i < 30; i++) rendu.dessiner(mots, 0.5);
        const debut = performance.now();
        for (let i = 0; i < 100; i++) {
          e.distance += 1;
          e.pas++;
          rendu.dessiner(mots, 0.5);
        }
        // Environ une milliseconde en pratique ; une marge large pour les machines lentes.
        expect((performance.now() - debut) / 100).toBeLessThan(6);
      }
    },
    LONG,
  );

  // Avec `NODE_OPTIONS=--expose-gc npm test` : la mémoire jetée se mesure (sinon, ce test est sauté).
  const gc = (globalThis as { gc?: () => void }).gc;
  it.runIf(typeof gc === 'function')(
    'une image ne jette pas de mémoire',
    () => {
      const e = auTemps('sarre', 300);
      remplir(e);
      const rendu = new RenduDuVol(e, navette(), imagesDuVol());
      const { mots } = image();
      const dessiner = (i: number) => {
        e.pas = i;
        // Une image sur deux, dans la bourrasque de la fin de la Sarre (le voile et ses traits de neige).
        e.pasDuTemps = i % 2 === 0 ? 300 + (i % 500) : DUREE.sarre - 130 + (i % 130);
        e.ennemis[3].compte = i % 90;
        // Le décor défile : les objets du premier plan passent.
        e.distance = 300 + (i % 1500);
        rendu.dessiner(mots, 0.5);
      };
      // Une longue mise en train : le moteur JavaScript doit avoir fini d'optimiser ce qui défile.
      for (let i = 0; i < 8000; i++) dessiner(i);
      gc?.();
      const avant = process.memoryUsage().heapUsed;
      for (let i = 0; i < 2000; i++) dessiner(i);
      const octets = (process.memoryUsage().heapUsed - avant) / 2000;
      expect(octets).toBeLessThan(8);
    },
    LONG,
  );
});

describe('Le vol : les commandes, l’adresse, la défaite', () => {
  const pad = (p: Partial<PadState>): PadState => ({
    x: 0,
    y: 0,
    up: false,
    down: false,
    left: false,
    right: false,
    south: false,
    east: false,
    west: false,
    north: false,
    l1: false,
    r1: false,
    r2: false,
    start: false,
    select: false,
    ...p,
  });

  it('le clavier : les quatre flèches (ou ZQSD), Espace tire', () => {
    const c = commandesVides();
    expect(lireLesCommandes(['ArrowUp', 'ArrowRight'], null, [], c)).toMatchObject({ x: 1, y: -1, tir: false, doigt: null });
    expect(lireLesCommandes(['KeyS', 'KeyA', 'Space'], null, [], c)).toMatchObject({ x: -1, y: 1, tir: true });
    expect(lireLesCommandes([], null, [], c)).toMatchObject({ x: 0, y: 0, tir: false, doigt: null });
  });

  it('la manette : le stick en continu, la croix, le bouton du bas', () => {
    const c = commandesVides();
    expect(lireLesCommandes([], pad({ x: 0.4, y: -0.7 }), [], c)).toMatchObject({ x: 0.4, y: -0.7 });
    expect(lireLesCommandes([], pad({ left: true, down: true, south: true }), [], c)).toMatchObject({ x: -1, y: 1, tir: true });
  });

  it('le doigt : la navette le suit, et la place du doigt ne se recrée pas', () => {
    const c = commandesVides();
    const a = lireLesCommandes([], null, [{ x: 100, y: 50 }], c);
    expect(a.doigt).toEqual({ x: 100, y: 50 });
    const doigt = a.doigt;
    expect(lireLesCommandes([], null, [{ x: 120, y: 60 }], c).doigt).toBe(doigt);
    expect(lireLesCommandes([], null, [], c).doigt).toBeNull();
  });

  it('l’adresse « #evasion » ou « #vol » ouvre le vol ; la manette à l’écran a sa croix à huit directions et TIRER', () => {
    expect(premierEcran('#evasion')).toBe('evasion');
    expect(premierEcran('#vol')).toBe('evasion');
    expect(DISPOSITIONS.evasion.croix).toBe('huit');
    expect(DISPOSITIONS.evasion.boutons[0]).toMatchObject({ touche: 'south', texte: 'TIRER' });
  });

  it('la défaite dit ce qui est arrivé, sans reproche, dans les lettres du jeu', () => {
    for (const ligne of RECIT_DE_LA_DEFAITE) {
      expect(ligne.length).toBeLessThanOrEqual(53);
      for (const ch of ligne) expect(FONT_CHARS.includes(ch) || ch === ' ').toBe(true);
      for (const mot of ['blessure', 'guérir', 'réparer', 'enfance', 'souvenir', 'pierre', 'mathieu', 'perdu']) expect(ligne.toLowerCase()).not.toContain(mot);
    }
  });
});
