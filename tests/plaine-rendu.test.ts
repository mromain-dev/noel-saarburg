import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { DOSE, FAMILLES, LIGNES, PARALLAXE, PETER_TOILE, Teintes, collines, montagnes, posesDePeter, premierPlan, sapinsLointains, sol } from '../src/plaine/dessins';
import { GLISSER, ZONE_DU_LANCER, commandesVides, lireLesCommandes, memoireDesCommandes } from '../src/plaine/commandes';
import { type EtatDeLaPlaine, PETER, SOMMEIL, etatDeDepart } from '../src/plaine/etat';
import { AU_REPOS, type CommandesDeLaPlaine, avancer } from '../src/plaine/plaine';
import { CENTRE, LOINTAIN, PUITS, RenduDeLaPlaine, TRANSITION, cameraFine, decalage, parallaxeDuSol, poserLeSol, poserUneBande, xDuDinoAuDebut } from '../src/plaine/rendu';
import { RECIT_DE_LA_DEFAITE } from '../src/plaine/textes';
import { MOMENTS } from '../src/plaine/veilles';
import { LONG, maxCouleursParLigne } from './couleurs';
import type { PadState } from '../src/input/gamepad';
import { FONT_CHARS } from '../src/gfx/glyphs';

const COTE = W * H;

/** Une image neuve, et ses octets (pour compter les couleurs). */
function image(): { mots: Uint32Array; octets: Uint8Array } {
  const mots = new Uint32Array(COTE);
  return { mots, octets: new Uint8Array(mots.buffer) };
}

/** Met la plaine au moment `rang`, `dans` pas après son début, avec de quoi remplir l'écran : des ombres de chaque sorte, des boules. */
function aCeMoment(e: EtatDeLaPlaine, rang: number, dans: number): void {
  e.moment = rang;
  e.dansLeMoment = dans;
  e.dino.x = xDuDinoAuDebut(rang) + dans * 0.24;
  e.dino.pose = 'marche';
  e.peter.x = e.dino.x + 40;
  const o = e.ombres;
  const poser = (i: number, sorte: 'marcheur' | 'corbeau' | 'grand', etat: 'vient' | 'pique' | 'rase' | 'defaite', dx: number, z: number, cote: -1 | 1) =>
    Object.assign(o[i], { sorte, etat, x: e.dino.x + dx, z, cote, ecoule: 12 });
  poser(0, 'marcheur', 'vient', 100, 0, 1);
  poser(1, 'grand', 'vient', -110, 0, -1);
  poser(2, 'corbeau', 'pique', 80, 90, 1);
  poser(3, 'corbeau', 'rase', -40, 50, -1);
  poser(4, 'marcheur', 'defaite', 140, 0, 1);
  Object.assign(e.balles[0], { active: true, x: e.dino.x + 70, z: 30, eclat: 0 });
  Object.assign(e.balles[1], { active: true, x: e.dino.x - 60, z: 0, eclat: 4 });
}

/** Le décalage d'une ligne : la part des pixels de `b` égaux à ceux de `a` décalés de `d`. */
function pareils(a: Uint32Array, b: Uint32Array, y: number, d: number): number {
  let n = 0;
  let total = 0;
  for (let x = 0; x < W - d; x++) {
    total++;
    if (a[y * W + x + d] === b[y * W + x]) n++;
  }
  return n / total;
}

describe('La plaine : l’écran dessiné par code', () => {
  it(
    'chaque moment du ciel tient sous 256 couleurs par ligne, l’image pleine',
    () => {
      for (let rang = 0; rang < MOMENTS.length; rang++) {
        for (const dans of [0, TRANSITION / 2, TRANSITION, MOMENTS[rang].duree - 1]) {
          const e = etatDeDepart(3);
          aCeMoment(e, rang, dans);
          const rendu = new RenduDeLaPlaine(e);
          const { mots, octets } = image();
          rendu.dessiner(mots, 0.5);
          // Tout l'écran est peint, opaque.
          for (let i = 0; i < COTE; i++) if (mots[i] >>> 24 !== 255) throw new Error(`pixel vide en ${i % W}, ${Math.floor(i / W)} (${MOMENTS[rang].nom})`);
          expect(maxCouleursParLigne(octets, W, H)).toBeLessThanOrEqual(256);
        }
      }
    },
    LONG,
  );

  it('l’heure va de la nuit à l’aube, en douceur', () => {
    const e = etatDeDepart(3);
    const rendu = new RenduDeLaPlaine(e);
    const { mots } = image();
    const jours: number[] = [];
    for (let rang = 0; rang < MOMENTS.length; rang++) {
      aCeMoment(e, rang, MOMENTS[rang].duree - 1);
      rendu.dessiner(mots);
      jours.push(rendu.jour);
    }
    expect(jours[0]).toBe(0);
    expect(jours[jours.length - 1]).toBe(1);
    for (let i = 1; i < jours.length; i++) expect(jours[i]).toBeGreaterThanOrEqual(jours[i - 1]);
    // Au début d'un moment, le ciel d'avant ; il passe au suivant en huit secondes.
    aCeMoment(e, 6, 0);
    rendu.dessiner(mots);
    expect(rendu.jour).toBeCloseTo(jours[5]);
    aCeMoment(e, 6, TRANSITION / 2);
    rendu.dessiner(mots);
    expect(rendu.jour).toBeGreaterThan(jours[5]);
    expect(rendu.jour).toBeLessThan(1);
  });

  it('les six plans défilent chacun à sa vitesse, du fond vers l’avant', () => {
    const vitesses = [PARALLAXE.ciel, PARALLAXE.montagnes, PARALLAXE.collines, PARALLAXE.sapins, PARALLAXE.sol, PARALLAXE.avant];
    for (let i = 1; i < vitesses.length; i++) expect(vitesses[i]).toBeGreaterThan(vitesses[i - 1]);
    // Chaque bande, posée à deux places de la caméra, s'est décalée de sa vitesse.
    const teintes = Int32Array.from({ length: 16 }, (_, i) => (0xff000000 + i * 0x0a0b0c) | 0);
    const camera = 300;
    const pas = 100;
    for (const [bande, y] of [
      [montagnes(), 120],
      [collines(), 175],
      [sapinsLointains(), 180],
      [premierPlan(), 236],
    ] as const) {
      const a = new Uint32Array(COTE);
      const b = new Uint32Array(COTE);
      poserUneBande(a, bande, decalage(cameraFine(camera), bande.parallaxe), teintes);
      poserUneBande(b, bande, decalage(cameraFine(camera + pas), bande.parallaxe), teintes);
      const d = Math.floor((camera + pas) * bande.parallaxe) - Math.floor(camera * bande.parallaxe);
      expect(d).toBeGreaterThan(0);
      expect(pareils(a, b, y, d)).toBe(1);
      // Et pas d'une autre vitesse : la ligne n'est pas plate.
      expect(pareils(a, b, y, d + 7)).toBeLessThan(1);
    }
    // Le sol, en perspective : chaque ligne plus vite que celle du dessus, à la vitesse 1 sous les pieds du dinosaure.
    expect(parallaxeDuSol(LIGNES.dino)).toBe(1);
    const s = sol();
    const a = new Uint32Array(COTE);
    const b = new Uint32Array(COTE);
    poserLeSol(a, s, cameraFine(camera), teintes);
    poserLeSol(b, s, cameraFine(camera + pas), teintes);
    let avant = 0;
    for (const y of [195, 215, 240]) {
      const d = Math.floor((camera + pas) * parallaxeDuSol(y)) - Math.floor(camera * parallaxeDuSol(y));
      expect(d).toBeGreaterThan(avant);
      expect(pareils(a, b, y, d)).toBe(1);
      avant = d;
    }
  });

  it('le dinosaure reste au milieu ; ce qui est au loin arrive au bon moment', () => {
    const e = etatDeDepart(3);
    const rendu = new RenduDeLaPlaine(e);
    const { mots } = image();
    for (let i = 0; i < 400; i++) avancer(e, AU_REPOS);
    rendu.dessiner(mots, 0.5);
    expect(rendu.camera).toBeCloseTo(e.dino.x + e.dino.avance * 0.5);
    // Les ruines entrent par la droite au premier calme ; la forêt au second ; le chalet est à droite du dinosaure couché.
    const ecran = (place: number, rang: number, vitesse: number) => place - Math.floor(xDuDinoAuDebut(rang) * vitesse);
    const r = (nom: string) => MOMENTS.findIndex((m) => m.nom === nom);
    expect(ecran(LOINTAIN.ruines, r('calme-1'), PARALLAXE.collines)).toBeLessThan(W);
    expect(ecran(LOINTAIN.ruines, r('veille-1'), PARALLAXE.collines)).toBeGreaterThan(W);
    expect(ecran(LOINTAIN.foret, r('calme-2'), PARALLAXE.sapins)).toBeLessThan(W);
    expect(ecran(LOINTAIN.foret, r('veille-2'), PARALLAXE.sapins)).toBeGreaterThan(W);
    const fin = xDuDinoAuDebut(r('aube')) + 500 * 0.24;
    const chalet = LOINTAIN.chalet - Math.floor(fin * PARALLAXE.sapins);
    expect(chalet).toBeGreaterThan(CENTRE);
    expect(chalet + 72).toBeLessThan(W);
  });

  it('ce qui est posé sur le sol suit l’herbe au pixel près : un puits ne glisse pas d’une image à l’autre', () => {
    // Le premier puits vers x = 40 à l'écran, loin de Peter et du dinosaure. Entre deux caméras du même pixel entier,
    // l'herbe où l'on marche ne bouge pas : le puits non plus, ni la lueur de sa lanterne.
    const n = PUITS[0] + CENTRE - 40;
    const zone = (camera: number) => {
      const e = etatDeDepart(3);
      e.dino.x = camera;
      e.dino.avance = 0;
      e.peter.x = camera + PETER.departX;
      const rendu = new RenduDeLaPlaine(e);
      const { mots } = image();
      rendu.dessiner(mots);
      const pixels: number[] = [];
      for (let y = 199; y <= 206; y++) for (let x = 16; x < 68; x++) pixels.push(mots[y * W + x]);
      return pixels;
    };
    const debut = zone(n + 0.1);
    for (const f of [0.3, 0.5, 0.7, 0.9]) expect(zone(n + f)).toEqual(debut);
    // Un pixel plus loin, tout a bougé : la zone n'est pas un aplat.
    expect(zone(n + 1.1)).not.toEqual(debut);
  });

  it('les ombres, les boules et Peter se placent entre deux pas, comme le dinosaure', () => {
    const e = etatDeDepart(3);
    const marcheur = () => e.ombres.find((x) => x.etat === 'vient' && x.sorte === 'marcheur' && x.ecoule > 2);
    for (let i = 0; i < 5000 && !marcheur(); i++) avancer(e, AU_REPOS);
    const o = marcheur();
    expect(o).toBeDefined();
    if (!o) return;
    // Ce qu'elle a bougé au dernier pas : le dinosaure l'emporte, et elle marche vers lui.
    expect(o.dx).toBeCloseTo(e.dino.avance - o.cote * 0.5);
    const x = o.x;
    avancer(e, AU_REPOS);
    if (o.etat === 'vient') expect(o.x - x).toBeCloseTo(o.dx);
    // Peter, contre la limite, ne bouge qu'avec le dinosaure : l'image ne le fait plus trembler.
    const p = e.peter;
    p.x = e.dino.x + 140;
    avancer(e, { ...AU_REPOS, droite: true });
    expect(p.dx).toBeCloseTo(e.dino.avance);
  });

  it('le premier plan passe devant Peter', () => {
    const e = etatDeDepart(3);
    const rendu = new RenduDeLaPlaine(e);
    const avant = premierPlan();
    const peter = posesDePeter().debout;
    const teintes = new Teintes(FAMILLES.avant);
    const { mots } = image();
    // On cherche une place du dinosaure où un piquet passe sur le manteau de Peter.
    const y = LIGNES.peter - 20;
    let vu = 0;
    for (let x = 0; x < 3000 && vu < 3; x += 3) {
      e.dino.x = x;
      e.dino.avance = 0;
      e.peter.x = x - 40;
      const px = CENTRE - 40;
      const o = Math.floor(x * PARALLAXE.avant);
      const u = (((o + px) % avant.toile.l) + avant.toile.l) % avant.toile.l;
      const k = avant.toile.px[(y - avant.haut) * avant.toile.l + u];
      const dePeter = peter.px[(y - (LIGNES.peter - PETER_TOILE.h + 1)) * PETER_TOILE.l + PETER_TOILE.x];
      if (k === 0 || dePeter === 0) continue;
      rendu.dessiner(mots);
      expect(mots[y * W + px] | 0).toBe(teintes.teinter(Math.round(rendu.jour * DOSE))[k]);
      vu++;
    }
    expect(vu).toBeGreaterThan(0);
  });

  it(
    'une partie entière se dessine, de la nuit à l’aube, sous 256 couleurs par ligne',
    () => {
      const e = etatDeDepart(5);
      const rendu = new RenduDeLaPlaine(e);
      const { mots, octets } = image();
      const c: CommandesDeLaPlaine = { ...AU_REPOS };
      let images = 0;
      for (let i = 0; e.mode !== 'fini' && i < 20000; i++) {
        c.droite = i % 300 < 150;
        c.gauche = !c.droite;
        c.lancer = i % 12 < 2;
        c.ramasser = i % 500 > 450;
        avancer(e, c);
        // Ce joueur-là ne vise pas : l'enfant garde son sommeil, pour voir toute la nuit.
        e.enfant.sommeil = SOMMEIL.max;
        if (i % 250 === 0) {
          rendu.dessiner(mots, 0.3);
          expect(maxCouleursParLigne(octets, W, H)).toBeLessThanOrEqual(256);
          images++;
        }
      }
      expect(e.mode).toBe('fini');
      expect(images).toBeGreaterThan(40);
    },
    LONG,
  );

  // Avec `NODE_OPTIONS=--expose-gc npm test` : la mémoire jetée se mesure (sinon, ce test est sauté).
  const gc = (globalThis as { gc?: () => void }).gc;
  it.runIf(typeof gc === 'function')(
    'une image ne jette pas de mémoire',
    () => {
      const e = etatDeDepart(3);
      aCeMoment(e, 3, 200);
      const rendu = new RenduDeLaPlaine(e);
      const { mots } = image();
      // Seuls des entiers changent ici (le pas, le moment, les poses) : changer un nombre à virgule de l'état
      // jetterait de la mémoire dans le test lui-même, pas dans l'image.
      const dessiner = (i: number) => {
        e.pas = i;
        e.moment = (i >> 6) % MOMENTS.length;
        e.dansLeMoment = (i * 3) % (TRANSITION + 100);
        e.ombres[4].ecoule = i % 40;
        e.peter.ecoule = i % 32;
        e.enfant.fremit = i % 3;
        rendu.dessiner(mots, 0.5);
      };
      for (let i = 0; i < 3000; i++) dessiner(i);
      gc?.();
      const avant = process.memoryUsage().heapUsed;
      for (let i = 0; i < 2000; i++) dessiner(i);
      const octets = (process.memoryUsage().heapUsed - avant) / 2000;
      expect(octets).toBeLessThan(8);
    },
    LONG,
  );

  it('une image se calcule vite', () => {
    const e = etatDeDepart(3);
    aCeMoment(e, 5, 200);
    const rendu = new RenduDeLaPlaine(e);
    const { mots } = image();
    for (let i = 0; i < 50; i++) rendu.dessiner(mots, 0.5);
    const debut = performance.now();
    for (let i = 0; i < 200; i++) {
      e.dino.x += 0.24;
      rendu.dessiner(mots, 0.5);
    }
    // Bien moins en pratique (environ une milliseconde) ; une marge large pour les machines lentes.
    expect((performance.now() - debut) / 200).toBeLessThan(6);
  });
});

describe('La plaine : les commandes', () => {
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

  it('le clavier : les flèches marchent, Espace lance, la flèche du bas ramasse', () => {
    const m = memoireDesCommandes();
    const c = commandesVides();
    expect(lireLesCommandes(m, ['ArrowLeft'], null, [], 100, c)).toMatchObject({ gauche: true, droite: false, lancer: false, ramasser: false });
    expect(lireLesCommandes(m, ['KeyD', 'Space'], null, [], 100, c)).toMatchObject({ gauche: false, droite: true, lancer: true });
    expect(lireLesCommandes(m, ['ArrowDown'], null, [], 100, c)).toMatchObject({ ramasser: true, lancer: false });
    expect(lireLesCommandes(m, [], null, [], 100, c)).toMatchObject({ gauche: false, droite: false, lancer: false, ramasser: false, viser: 0 });
  });

  it('la manette : la croix ou le stick, le bouton du bas, le bas', () => {
    const m = memoireDesCommandes();
    const c = commandesVides();
    expect(lireLesCommandes(m, [], pad({ x: -0.9 }), [], 100, c)).toMatchObject({ gauche: true });
    expect(lireLesCommandes(m, [], pad({ right: true, south: true }), [], 100, c)).toMatchObject({ droite: true, lancer: true });
    expect(lireLesCommandes(m, [], pad({ down: true }), [], 100, c)).toMatchObject({ ramasser: true });
  });

  it('le doigt : marcher en bas, viser en haut du côté voulu, glisser vers le bas pour ramasser', () => {
    const m = memoireDesCommandes();
    const c = commandesVides();
    // En bas à gauche : Peter marche à gauche, tant que le doigt reste.
    expect(lireLesCommandes(m, [], null, [{ x: 40, y: 220 }], 160, c)).toMatchObject({ gauche: true, viser: 0 });
    expect(lireLesCommandes(m, [], null, [{ x: 40, y: 220 }], 160, c)).toMatchObject({ gauche: true });
    // Il glisse vers le bas : Peter se baisse.
    expect(lireLesCommandes(m, [], null, [{ x: 40, y: 220 + GLISSER }], 160, c)).toMatchObject({ ramasser: true, gauche: false });
    lireLesCommandes(m, [], null, [], 160, c);
    // En haut, à droite de Peter : il se tourne et lance, une fois par toucher.
    expect(lireLesCommandes(m, [], null, [{ x: 250, y: ZONE_DU_LANCER - 10 }], 160, c)).toMatchObject({ viser: 1, droite: false });
    expect(lireLesCommandes(m, [], null, [{ x: 250, y: ZONE_DU_LANCER - 10 }], 160, c)).toMatchObject({ viser: 0, droite: false });
    lireLesCommandes(m, [], null, [], 160, c);
    expect(lireLesCommandes(m, [], null, [{ x: 100, y: 30 }], 160, c)).toMatchObject({ viser: -1 });
  });

  it('un doigt levé et reposé dans le même pas est un nouveau toucher', () => {
    const m = memoireDesCommandes();
    const c = commandesVides();
    lireLesCommandes(m, [], null, [{ x: 300, y: 220, pose: 1 }], 160, c);
    expect(lireLesCommandes(m, [], null, [{ x: 300, y: 200, pose: 2 }], 160, c)).toMatchObject({ droite: true, ramasser: false });
    expect(lireLesCommandes(m, [], null, [{ x: 300, y: 200 + GLISSER, pose: 2 }], 160, c)).toMatchObject({ ramasser: true });
  });

  it('viser au doigt lance une boule du côté visé', () => {
    const e = etatDeDepart(3);
    const c = commandesVides();
    c.viser = -1;
    avancer(e, c);
    expect(e.peter.regard).toBe(-1);
    expect(e.peter.boules).toBe(5);
  });
});

describe('La plaine : le texte de la défaite', () => {
  it('dit « tu » ou rien, sans prénom ni mot interdit, avec les lettres de la police', () => {
    for (const ligne of RECIT_DE_LA_DEFAITE) {
      expect(ligne.length).toBeLessThanOrEqual(53);
      for (const ch of ligne) expect(FONT_CHARS.includes(ch) || ch === ' ').toBe(true);
      for (const mot of ['blessure', 'guérir', 'réparer', 'enfance', 'souvenir', 'pierre', 'mathieu']) expect(ligne.toLowerCase()).not.toContain(mot);
    }
  });
});
