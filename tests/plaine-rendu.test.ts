import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { DOSE, FAMILLES, LANIERES, LIGNES, PARALLAXE, PETER_TOILE, Teintes, collines, montagnes, posesDePeter, premierPlan, sapinsLointains, sol } from '../src/plaine/dessins';
import { GLISSER, ZONE_DU_LANCER, commandesVides, lireLesCommandes, memoireDesCommandes } from '../src/plaine/commandes';
import { type EtatDeLaPlaine, type EvenementDeLaPlaine, DINO, PETER, SOMMEIL, etatDeDepart } from '../src/plaine/etat';
import { menace } from '../src/plaine/ombres';
import { AU_REPOS, type CommandesDeLaPlaine, avancer } from '../src/plaine/plaine';
import { PasFixe } from '../src/core/pasFixe';
import { CENTRE, FONDU_FIN, LOINTAIN, PUITS, RenduDeLaPlaine, TRANSITION, TRANSITION_NEIGE, cameraFine, decalage, parallaxeDuSol, poserLeSol, poserUneBande, xDuDinoAuDebut } from '../src/plaine/rendu';
import { RECIT_DE_LA_DEFAITE } from '../src/plaine/textes';
import { AUBE, DEROULE_DE_L_AUBE, DUREE_TOTALE, MOMENTS } from '../src/plaine/veilles';
import { FIL, disquette, finirJusqua, halteEnCours, partieNeuve, sauter, suivante } from '../src/jeu/progression';
import { SCENES, existe } from '../src/scenes/fil';
import { LONG, maxCouleursParLigne } from './couleurs';
import type { PadState } from '../src/input/gamepad';
import { FONT_CHARS } from '../src/gfx/glyphs';
import { RAMPE_DE_NEIGE } from '../src/gfx/neige';
import { mot } from '../src/plaine/dessins';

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
    // Le premier puits à 120 pixels à gauche du dinosaure (même caméra n qu'en 320 px, loin d'un piquet du premier plan).
    const sx = CENTRE - 120;
    const n = PUITS[0] + CENTRE - sx;
    const zone = (camera: number) => {
      const e = etatDeDepart(3);
      e.dino.x = camera;
      e.dino.avance = 0;
      e.peter.x = camera + PETER.departX;
      const rendu = new RenduDeLaPlaine(e);
      const { mots } = image();
      rendu.dessiner(mots);
      const pixels: number[] = [];
      for (let y = 199; y <= 206; y++) for (let x = sx - 24; x < sx + 28; x++) pixels.push(mots[y * W + x]);
      return pixels;
    };
    // La caméra va par crans (le plus proche) : le sol montre le pixel n de n − 0,1 à n + 0,9.
    const debut = zone(n);
    for (const f of [-0.08, 0.1, 0.3, 0.5, 0.7, 0.85]) expect(zone(n + f)).toEqual(debut);
    // Un pixel plus loin, tout a bougé : la zone n'est pas un aplat.
    expect(zone(n + 1)).not.toEqual(debut);
  });

  it('tous les plans défilent sur la même horloge : à 60 Hz, chacun à cadence régulière, ensemble aux mêmes images', () => {
    const vitesses = [PARALLAXE.montagnes, PARALLAXE.collines, PARALLAXE.sapins, ...LANIERES.map((l) => l.vitesse), PARALLAXE.avant];
    const horloge = new PasFixe(1 / 50);
    let x = 0;
    let avance = 0;
    const avant: number[] = [];
    const derniers: number[] = [];
    const cadences = vitesses.map(() => new Set<number>());
    let crans = -1;
    for (let image = 0; image < 600; image++) {
      horloge.avancer(1 / 60, () => {
        x += DINO.vitesse;
        avance = DINO.vitesse;
      });
      const c = cameraFine(x + avance * horloge.fraction);
      const camBouge = c !== crans;
      crans = c;
      vitesses.forEach((v, i) => {
        const o = decalage(c, v);
        if (image > 0 && o !== avant[i]) {
          // Un plan ne bouge que quand la caméra passe un cran, d'un pixel à la fois.
          expect(camBouge).toBe(true);
          expect(o - avant[i]).toBe(1);
          if (derniers[i] !== undefined) cadences[i].add(image - derniers[i]);
          derniers[i] = image;
        }
        avant[i] = o;
      });
    }
    // Un pixel tous les n crans, un cran par image : une seule cadence par plan.
    expect(cadences.map((c) => [...c])).toEqual([[80], [28], [12], [7], [6], [5], [4], [3], [2], [2]]);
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
    p.x = e.dino.x + PETER.ecartMax;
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

describe('La plaine : la neige qui tombe', () => {
  const couleursNeige = new Set(RAMPE_DE_NEIGE.map((hex) => mot(hex) | 0));
  // Zone haute du ciel libre (ni les icônes des boules, ni les corbeaux, ni les nuages clairs).
  const compterNeige = (mots: Uint32Array) => {
    let n = 0;
    for (let y = 24; y < 90; y++) for (let x = 0; x < W; x++) if (couleursNeige.has(mots[y * W + x] | 0)) n++;
    return n;
  };

  it('tombe au départ et à la première veille, s’éclaircit au calme, puis s’arrête', () => {
    const e = etatDeDepart(7);
    const rendu = new RenduDeLaPlaine(e);
    const { mots } = image();
    rendu.dessiner(mots);
    const depart = compterNeige(mots);
    expect(depart).toBeGreaterThan(20);

    // À la veille 1, il neige encore.
    aCeMoment(e, 1, 200);
    e.pas = 1200;
    rendu.dessiner(mots);
    expect(compterNeige(mots)).toBeGreaterThan(20);

    // Au premier calme, la neige s'éclaircit doucement avant de cesser (même fond sans la lune à droite).
    aCeMoment(e, 2, 0);
    e.pas = 3500;
    rendu.dessiner(mots);
    const debutCalme = compterNeige(mots);
    aCeMoment(e, 2, TRANSITION_NEIGE >> 1);
    rendu.dessiner(mots);
    const milieuCalme = compterNeige(mots);
    aCeMoment(e, 2, TRANSITION_NEIGE);
    rendu.dessiner(mots);
    const finCalme = compterNeige(mots);
    expect(debutCalme).toBeGreaterThan(milieuCalme);
    expect(milieuCalme).toBeGreaterThan(finCalme);

    // Après la transition, plus aucun flocon du premier plan (même couleur #dfe8ff / #eeeeff).
    const eSans = etatDeDepart(7);
    const eAvec = etatDeDepart(7);
    eSans.moment = 2;
    eSans.dansLeMoment = TRANSITION_NEIGE;
    eSans.pas = 3500;
    eAvec.moment = 1;
    eAvec.dansLeMoment = 1000;
    eAvec.pas = 3500;
    const sans = image().mots;
    const avec = image().mots;
    new RenduDeLaPlaine(eSans).dessiner(sans);
    new RenduDeLaPlaine(eAvec).dessiner(avec);
    const compterVif = (m: Uint32Array) => {
      const c2 = mot(RAMPE_DE_NEIGE[2]) | 0;
      const c3 = mot(RAMPE_DE_NEIGE[3]) | 0;
      let n = 0;
      for (let y = 24; y < 90; y++) for (let x = 0; x < 240; x++) if ((m[y * W + x] | 0) === c2 || (m[y * W + x] | 0) === c3) n++;
      return n;
    };
    expect(compterVif(avec)).toBeGreaterThan(10);
    expect(compterVif(sans)).toBe(0);
  });

  it('est déterministe : la même graine et le même pas donnent la même image', () => {
    const a = etatDeDepart(42);
    const b = etatDeDepart(42);
    a.pas = b.pas = 123;
    const imgA = image().mots;
    const imgB = image().mots;
    new RenduDeLaPlaine(a).dessiner(imgA);
    new RenduDeLaPlaine(b).dessiner(imgB);
    expect(imgA).toEqual(imgB);
  });

  it('suit la fraction entre deux pas pour la neige et les nuages', () => {
    // Vérifie la neige à pas fixe (dino.avance = 0) : fraction 0 vs fraction 0.85 dans la zone du ciel libre.
    const e = etatDeDepart(12);
    e.pas = 500;
    e.moment = 1;
    e.dansLeMoment = 400;
    e.dino.x = 100;
    e.dino.avance = 0;
    const rendu = new RenduDeLaPlaine(e);
    const f0 = image().mots;
    const f1 = image().mots;
    rendu.dessiner(f0, 0);
    rendu.dessiner(f1, 0.85);
    const couleursNeige = new Set(RAMPE_DE_NEIGE.map((hex) => mot(hex) | 0));
    let diffNeige = 0;
    for (let y = 70; y < 140; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (f0[i] !== f1[i] && (couleursNeige.has(f0[i] | 0) || couleursNeige.has(f1[i] | 0))) diffNeige++;
      }
    }
    expect(diffNeige).toBeGreaterThan(0);

    // Vérifie les nuages quand la neige est éteinte (calme-1 après la transition) et que dino.avance = 0.
    const ec = etatDeDepart(12);
    ec.pas = 5000;
    ec.moment = 2;
    ec.dansLeMoment = TRANSITION_NEIGE;
    ec.dino.x = 400;
    ec.dino.avance = 0;
    const renduNuages = new RenduDeLaPlaine(ec);
    const n0 = image().mots;
    const n1 = image().mots;
    renduNuages.dessiner(n0, 0);
    renduNuages.dessiner(n1, 0.85);
    let diffNuages = 0;
    for (let y = 0; y < 65; y++) {
      for (let x = 0; x < W; x++) {
        if (n0[y * W + x] !== n1[y * W + x]) diffNuages++;
      }
    }
    // Vérifie à plusieurs pas consécutifs pour être sûr de tomber sur un franchissement de pixel de nuage.
    if (diffNuages === 0) {
      for (let p = 5001; p < 5025 && diffNuages === 0; p++) {
        ec.pas = p;
        renduNuages.dessiner(n0, 0);
        renduNuages.dessiner(n1, 0.85);
        for (let y = 0; y < 65; y++) {
          for (let x = 0; x < W; x++) {
            if (n0[y * W + x] !== n1[y * W + x]) diffNuages++;
          }
        }
      }
    }
    expect(diffNuages).toBeGreaterThan(0);
  });
});

describe('La plaine : la fin mise en scène (étape 6)', () => {
  it('montre les petits « z » quand le dinosaure dort, cache les boules au repos et fond vers le noir à la fin', () => {
    const e = etatDeDepart(3);
    e.moment = AUBE;
    e.dino.x = xDuDinoAuDebut(AUBE) + DEROULE_DE_L_AUBE.baille * 0.24;
    e.peter.x = e.dino.x - 40;
    e.dino.pose = 'couche';
    e.dansLeMoment = DEROULE_DE_L_AUBE.ronfle - 1;
    e.pas = 9000;
    const rendu = new RenduDeLaPlaine(e);
    const avant = image().mots;
    rendu.dessiner(avant);

    // Les boules en haut à gauche sont cachées pendant le repos.
    const coinNuit = etatDeDepart(3);
    coinNuit.moment = 1;
    coinNuit.dansLeMoment = 100;
    coinNuit.peter.boules = 6;
    const nuit = image().mots;
    new RenduDeLaPlaine(coinNuit).dessiner(nuit);
    let diffCoin = 0;
    for (let y = 4; y < 16; y++) for (let x = 4; x < 70; x++) if (avant[y * W + x] !== nuit[y * W + x]) diffCoin++;
    expect(diffCoin).toBeGreaterThan(50);

    // Pendant un ronflement, des pixels crème apparaissent près du museau (les petits « z »).
    e.dansLeMoment = DEROULE_DE_L_AUBE.ronfle + 45;
    const pendant = image().mots;
    rendu.dessiner(pendant);
    const creme = mot('#fff4dc') | 0;
    let pixelsZ = 0;
    for (let y = 140; y < 205; y++) for (let x = CENTRE; x < CENTRE + 70; x++) if ((pendant[y * W + x] | 0) === creme && pendant[y * W + x] !== avant[y * W + x]) pixelsZ++;
    expect(pixelsZ).toBeGreaterThan(5);

    // Le fondu final assombrit l'image jusqu'au noir complet, toujours opaque.
    const clarteMoyenne = (m: Uint32Array) => {
      let s = 0;
      for (let i = 0; i < m.length; i += 17) s += (m[i] & 255) + ((m[i] >>> 8) & 255) + ((m[i] >>> 16) & 255);
      return s;
    };
    const milieuFondu = MOMENTS[AUBE].duree - (FONDU_FIN >> 1);
    e.dansLeMoment = milieuFondu;
    const mi = image().mots;
    rendu.dessiner(mi);
    expect(clarteMoyenne(mi)).toBeLessThan(clarteMoyenne(pendant));
    expect(clarteMoyenne(mi)).toBeGreaterThan(0);

    e.mode = 'fini';
    e.dansLeMoment = MOMENTS[AUBE].duree;
    const noir = image().mots;
    rendu.dessiner(noir);
    expect(clarteMoyenne(noir)).toBe(0);
    expect(noir[0] >>> 24).toBe(255);
  });
});

describe('La plaine : pilote de test et branchement dans le fil', () => {
  const padVide = (): PadState => ({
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
  });

  /** Décide des gestes à faire (sans triche) pour protéger l'enfant jusqu'à l'aube. */
  function decider(etat: EtatDeLaPlaine) {
    const p = etat.peter;
    const d = etat.dino;
    let cible: { x: number; sorte?: string; etat?: string } | null = null;
    let meilleur = Infinity;
    for (const o of etat.ombres) {
      if (!menace(o)) continue;
      const loin = Math.abs(o.x - d.x);
      if (loin < meilleur) {
        meilleur = loin;
        cible = o;
      }
    }
    let gauche = false;
    let droite = false;
    let lancer = false;
    let ramasser = false;
    let viser: -1 | 0 | 1 = 0;
    let x: number | null = null;
    let cote: -1 | 1 = 1;
    let aPortee = false;
    if (cible) {
      cote = cible.x >= d.x ? 1 : -1;
      const corbeau = cible.sorte === 'corbeau';
      x = d.x + cote * (corbeau ? -10 : 14);
      const loin = (cible.x - p.x) * cote;
      aPortee = corbeau ? (cible.etat === 'pique' || cible.etat === 'rase') && loin >= 25 && loin <= 110 : loin >= 0 && loin <= 150;
    } else if (etat.bonhomme.etat === 'debout' && etat.bonhomme.x > d.x - 100) {
      cible = etat.bonhomme;
      cote = 1;
      x = d.x;
      aPortee = etat.bonhomme.x - p.x <= 120;
    }
    const enVol = etat.balles.some((b) => b.active && b.eclat === 0 && Math.sign(b.vx) === cote);
    if (x === null) {
      if (p.boules < PETER.boulesMax) ramasser = true;
      else if (Math.abs(p.x - d.x) > 20) {
        gauche = p.x > d.x;
        droite = !gauche;
      }
    } else if (p.boules === 0) ramasser = true;
    else if (Math.abs(p.x - x) > 3 && !(aPortee && p.regard === cote)) {
      gauche = p.x > x;
      droite = !gauche;
    } else if (p.regard !== cote) {
      gauche = cote < 0;
      droite = cote > 0;
    } else {
      const grand = cible?.sorte === 'grand';
      if (aPortee && (!enVol || grand) && !etat.lancerTenu && p.lancer === 0) {
        lancer = true;
        viser = cote;
      }
    }
    return { gauche, droite, lancer, ramasser, viser };
  }

  for (const mode of ['clavier', 'manette', 'doigt'] as const) {
    it(`un pilote termine la plaine du début à la fin (${mode}), sans réveiller l’enfant`, () => {
      const e = etatDeDepart(1986);
      const mem = memoireDesCommandes();
      const cmd = commandesVides();
      const touches: string[] = [];
      const pad = padVide();
      const jalons: EvenementDeLaPlaine[] = [];
      let ronflements = 0;

      for (let i = 0; i < DUREE_TOTALE + 10 && e.mode !== 'fini'; i++) {
        const g = decider(e);
        touches.length = 0;
        pad.left = pad.right = pad.south = pad.down = false;
        const doigts: { x: number; y: number; pose?: number }[] = [];
        if (mode === 'clavier') {
          if (g.gauche) touches.push('ArrowLeft');
          if (g.droite) touches.push('ArrowRight');
          if (g.lancer) touches.push('Space');
          if (g.ramasser) touches.push('ArrowDown');
          lireLesCommandes(mem, touches, null, doigts, CENTRE + e.peter.x - e.dino.x, cmd);
        } else if (mode === 'manette') {
          pad.left = g.gauche;
          pad.right = g.droite;
          pad.south = g.lancer;
          pad.down = g.ramasser;
          lireLesCommandes(mem, touches, pad, doigts, CENTRE + e.peter.x - e.dino.x, cmd);
        } else {
          const peterX = CENTRE + e.peter.x - e.dino.x;
          if (g.viser !== 0) {
            doigts.push({ x: Math.max(10, Math.min(W - 10, peterX + g.viser * 60)), y: ZONE_DU_LANCER - 20, pose: i + 1 });
          } else if (g.ramasser) {
            // Premier pas : poser le doigt en bas ; ensuite : glisser vers le bas.
            doigts.push({ x: peterX, y: mem.doigtPose && mem.quand === 999999 ? mem.departY + GLISSER + 4 : 210, pose: 999999 });
          } else if (g.gauche) {
            doigts.push({ x: 30, y: 220, pose: i + 1 });
          } else if (g.droite) {
            doigts.push({ x: W - 30, y: 220, pose: i + 1 });
          }
          lireLesCommandes(mem, touches, null, doigts, peterX, cmd);
        }
        const ev = avancer(e, cmd);
        for (let k = 0; k < ev.n; k++) {
          const x = ev.a(k);
          if (x === 'aube' || x === 'baille' || x === 'assis' || x === 'couche' || x === 'fini') jalons.push(x);
          if (x === 'ronfle') ronflements++;
        }
      }
      expect(e.mode).toBe('fini');
      expect(e.defaites).toBe(0);
      expect(jalons).toEqual(['aube', 'baille', 'assis', 'couche', 'fini']);
      expect(ronflements).toBeGreaterThanOrEqual(2);
    });
  }

  it('est branchée dans SCENES et fait avancer le fil vers l’étape 5 de la route', () => {
    expect(SCENES.plaine).toBe('plaine');
    expect(existe('plaine')).toBe(true);
    expect(suivante('plaine', existe)).toBe('route-5');
    expect(disquette('plaine', existe)).toBeGreaterThanOrEqual(2);
    const aLaPlaine = { ...partieNeuve(), rang: FIL.indexOf('plaine') };
    const apres = sauter(finirJusqua(aLaPlaine, 'plaine', existe), existe);
    expect(halteEnCours(apres)).toBe('route-5');
  });
});
