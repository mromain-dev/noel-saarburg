import { existsSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { generateur } from '../src/core/hasard';
import { CURSEURS } from '../src/etangs/banc';
import { type Case, MUR, type Tableau, carteDesEtangs, caseEn, hauteurDansLaCase, portesDes, sol, tableauEn } from '../src/etangs/carte';
import { DOUBLE_TOUCHE, lireLaGlisse, memoireDeGlisse } from '../src/etangs/commandes';
import {
  DUREE_DE_LA_FIN,
  type EtatDesEtangs,
  TRAITS_NEUFS,
  avancer,
  etatDeDepart,
  ouvrirLEtang,
  poserLEnfant,
  vitesse,
} from '../src/etangs/etat';
import { DELAI_AIDE, ETOILES_FIN_LUNE, ETOILES_TOTAL } from '../src/etangs/etoiles';
import { type CommandeDeGlisse, GLISSE, IMMOBILE, type ReglagesDeLaGlisse, reglagesDuJeu } from '../src/etangs/glisse';
import { type ImageEnCouleurs, NOMS_IMAGES_ETANGS, NOMS_MATIERES, type NomDeMatiere, imagesDesEtangs } from '../src/etangs/images';
import { COLONNES, RANGEES, ecranX, ecranY, profondeurDe, versLEcran, versLeMonde } from '../src/etangs/iso';
import { RenduDesEtangs } from '../src/etangs/rendu';
import type { PadState } from '../src/input/gamepad';
import { FIL, disquette, finirJusqua, halteEnCours, partieNeuve, sauter, suivante } from '../src/jeu/progression';
import { SCENES, existe } from '../src/scenes/fil';
import { LONG, maxCouleursParLigne } from './couleurs';

const pousse = (x: number, y: number, pirouette = false): CommandeDeGlisse => ({ x, y, pirouette });

/** L'enfant posé à ce point du monde, lancé à cette vitesse (en cases par seconde). */
function lance(x: number, y: number, vx: number, vy: number, reglages?: ReglagesDeLaGlisse): EtatDesEtangs {
  const e = etatDeDepart(7, reglages);
  poserLEnfant(e, x, y);
  e.enfant.vx = vx;
  e.enfant.vy = vy;
  return e;
}

/** Des commandes au hasard (à graine), avec des pirouettes, pour secouer l'enfant. */
function auHasard(graine: number, pas: number): CommandeDeGlisse[] {
  const h = generateur(graine);
  const out: CommandeDeGlisse[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < pas; i++) {
    if (i % 20 === 0) {
      const r = h();
      x = r < 0.15 ? 0 : Math.round(h() * 2 - 1);
      y = r < 0.15 ? 0 : Math.round(h() * 2 - 1);
    }
    out.push(pousse(x, y, h() < 0.01));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Un joueur de test : il cherche son chemin de case en case (largeur d'abord), puis pousse l'enfant vers la case
// suivante, comme le ferait quelqu'un au clavier.

/** La hauteur au milieu du bord d'une case, du côté (dx, dy). */
function hauteurAuBord(c: Case, dx: number, dy: number): number {
  return hauteurDansLaCase(c, dx === 0 ? 0.5 : dx > 0 ? 1 : 0, dy === 0 ? 0.5 : dy > 0 ? 1 : 0);
}

const VOISINS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Peut-on aller de la case du monde (x, y) à sa voisine (x + dx, y + dy) ? Monter un peu, descendre toujours. */
function passage(t: readonly Tableau[], x: number, y: number, dx: number, dy: number): boolean {
  const a = caseEn(t, x + 0.5, y + 0.5);
  const b = caseEn(t, x + dx + 0.5, y + dy + 0.5);
  if (!a || !b || a.bloquee || b.bloquee) return false;
  const autreTableau = tableauEn(t, x + 0.5, y + 0.5) !== tableauEn(t, x + dx + 0.5, y + dy + 0.5);
  if (autreTableau && (a.matiere !== 'glace' || b.matiere !== 'glace')) return false;
  return hauteurAuBord(b, -dx, -dy) - hauteurAuBord(a, dx, dy) <= 0.3;
}

/** Le monde en cases : ses bornes, pour ranger les cases dans des tableaux. */
const BORNES = (() => {
  const t = carteDesEtangs();
  const x0 = Math.min(...t.map((a) => a.ox));
  const y0 = Math.min(...t.map((a) => a.oy));
  const x1 = Math.max(...t.map((a) => a.ox + COLONNES));
  const y1 = Math.max(...t.map((a) => a.oy + RANGEES));
  return { x0, y0, l: x1 - x0, h: y1 - y0 };
})();
const indiceDe = (x: number, y: number) => (y - BORNES.y0) * BORNES.l + (x - BORNES.x0);
const caseDeLIndice = (i: number): [number, number] => [(i % BORNES.l) + BORNES.x0, Math.floor(i / BORNES.l) + BORNES.y0];

/** Les distances (en cases) depuis une case, en suivant les passages ; `envers` : les passages pris à rebours. */
function distancesDepuis(t: readonly Tableau[], x0: number, y0: number, envers = false): Int32Array {
  const d = new Int32Array(BORNES.l * BORNES.h).fill(-1);
  const file = [indiceDe(x0, y0)];
  d[file[0]] = 0;
  for (let k = 0; k < file.length; k++) {
    const [x, y] = caseDeLIndice(file[k]);
    for (const [dx, dy] of VOISINS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < BORNES.x0 || ny < BORNES.y0 || nx >= BORNES.x0 + BORNES.l || ny >= BORNES.y0 + BORNES.h) continue;
      const ok = envers ? passage(t, nx, ny, -dx, -dy) : passage(t, x, y, dx, dy);
      const j = indiceDe(nx, ny);
      if (!ok || d[j] >= 0) continue;
      d[j] = d[file[k]] + 1;
      file.push(j);
    }
  }
  return d;
}

/** La case suivante vers une cible, d'après les distances à rebours depuis la cible. */
function caseSuivante(t: readonly Tableau[], versCible: Int32Array, x: number, y: number): [number, number] | null {
  let meilleure: [number, number] | null = null;
  let dMin = versCible[indiceDe(x, y)];
  if (dMin <= 0) return null;
  for (const [dx, dy] of VOISINS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < BORNES.x0 || ny < BORNES.y0 || nx >= BORNES.x0 + BORNES.l || ny >= BORNES.y0 + BORNES.h) continue;
    const dn = versCible[indiceDe(nx, ny)];
    if (dn >= 0 && dn < dMin && passage(t, x, y, dx, dy)) {
      dMin = dn;
      meilleure = [nx, ny];
    }
  }
  return meilleure;
}

/** Pousse l'enfant vers un point : la vitesse voulue moins la vitesse qu'il a ; une pirouette s'il file à l'envers. */
function piloter(e: EtatDesEtangs, tx: number, ty: number): CommandeDeGlisse {
  const p = e.enfant;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1e-9;
  const voulu = Math.min(2, 0.4 + d * 2);
  const ex = (dx / d) * voulu - p.vx;
  const ey = (dy / d) * voulu - p.vy;
  const le = Math.hypot(ex, ey);
  const v = Math.hypot(p.vx, p.vy);
  const aLEnvers = v > 1.2 && (p.vx * dx + p.vy * dy) / (v * d) < -0.3;
  return { x: le > 0.05 ? ex / le : 0, y: le > 0.05 ? ey / le : 0, pirouette: aLEnvers && p.pirouette === 0 && !p.enLAir };
}

/** Le joueur de test : vers un point du monde, par les cases. Les distances à rebours depuis la cible sont gardées. */
function joueurVers(e: EtatDesEtangs, tx: number, ty: number, versCible: Int32Array): CommandeDeGlisse {
  const x = Math.floor(e.enfant.x);
  const y = Math.floor(e.enfant.y);
  const suivante = caseSuivante(e.etangs, versCible, x, y);
  if (!suivante) return piloter(e, tx, ty);
  return piloter(e, suivante[0] + 0.5, suivante[1] + 0.5);
}

// ---------------------------------------------------------------------------------------------------------------

describe('les étangs : la carte en losange', () => {
  it('trois tableaux de douze cases sur dix, dans un seul monde, reliés par deux chenaux de glace', () => {
    const t = carteDesEtangs();
    expect(t.map((a) => a.nom)).toEqual(['petit', 'grand', 'lune']);
    for (const a of t) expect(a.cases).toHaveLength(COLONNES * RANGEES);
    const portes = portesDes(t)
      .map((p) => `${p.de}-${p.vers}`)
      .sort();
    expect(portes).toEqual(['0-1', '1-0', '1-2', '2-1']);
    // Hors des tableaux, et sur un arbre : un mur.
    expect(sol(t, -0.5, 3)).toBe(MUR);
    const sapin = t[0].decor[0];
    expect(sol(t, t[0].ox + sapin.x + 0.5, t[0].oy + sapin.y + 0.5)).toBe(MUR);
  });

  it('treize étoiles sur des cases libres, dont trois en hauteur, et le départ sur la glace', () => {
    const e = etatDeDepart();
    expect(e.etoiles).toHaveLength(ETOILES_TOTAL);
    expect(e.etoiles.filter((s) => s.etang === 0)).toHaveLength(3);
    expect(e.etoiles.filter((s) => s.etang === 1)).toHaveLength(5);
    expect(e.etoiles.filter((s) => s.etang === 2)).toHaveLength(5);
    for (const s of e.etoiles) {
      expect(tableauEn(e.etangs, s.x, s.y)).toBe(s.etang);
      expect(s.z).toBeLessThan(MUR);
      expect(s.z).toBe(sol(e.etangs, s.x, s.y));
    }
    // La terrasse du grand étang, l'île, le ponton : il faut grimper.
    expect(e.etoiles.filter((s) => s.z >= 1).length).toBeGreaterThanOrEqual(3);
    expect(caseEn(e.etangs, e.enfant.x, e.enfant.y)?.matiere).toBe('glace');
  });

  it('chaque étoile se rejoint depuis le départ, et de chaque case libre on revient au départ (aucun piège)', () => {
    const t = carteDesEtangs();
    const e = etatDeDepart();
    const x0 = Math.floor(e.enfant.x);
    const y0 = Math.floor(e.enfant.y);
    const depuis = distancesDepuis(t, x0, y0);
    for (const s of e.etoiles) expect(depuis[indiceDe(Math.floor(s.x), Math.floor(s.y))], `étoile ${s.id}`).toBeGreaterThan(0);
    const versLeDepart = distancesDepuis(t, x0, y0, true);
    let atteintes = 0;
    for (let i = 0; i < depuis.length; i++) {
      if (depuis[i] < 0) continue;
      atteintes++;
      expect(versLeDepart[i], `case ${caseDeLIndice(i)}`).toBeGreaterThanOrEqual(0);
    }
    expect(atteintes).toBeGreaterThan(200);
  });

  it('le losange : x va en bas à droite, y en bas à gauche, z monte ; ce qui est devant est plus profond', () => {
    expect(ecranX(1, 0) - ecranX(0, 0)).toBe(16);
    expect(ecranY(1, 0, 0) - ecranY(0, 0, 0)).toBe(8);
    expect(ecranX(0, 1) - ecranX(0, 0)).toBe(-16);
    expect(ecranY(0, 0, 1) - ecranY(0, 0, 0)).toBe(-8);
    expect(profondeurDe(3, 4, 0)).toBeGreaterThan(profondeurDe(3, 3, 0));
    // Tout le premier tableau tient dans l'écran, au-dessus du bandeau.
    for (const [x, y] of [
      [0, 0],
      [COLONNES, 0],
      [0, RANGEES],
      [COLONNES, RANGEES],
    ]) {
      expect(ecranX(x, y)).toBeGreaterThanOrEqual(0);
      expect(ecranX(x, y)).toBeLessThanOrEqual(W);
      expect(ecranY(x, y, 2)).toBeGreaterThanOrEqual(0);
      expect(ecranY(x, y, -1)).toBeLessThan(H);
    }
    // Pousser vers le haut de l'écran pousse vers le fond du losange ; l'aller-retour ne change rien.
    const d = { x: 0, y: 0 };
    versLeMonde(0, -1, d);
    expect(d.x).toBeCloseTo(-Math.SQRT1_2, 9);
    expect(d.y).toBeCloseTo(-Math.SQRT1_2, 9);
    versLEcran(d.x, d.y, d);
    expect(d.x).toBeCloseTo(0, 9);
    expect(d.y).toBeCloseTo(-1, 9);
  });
});

describe('les étangs : la glisse', () => {
  it('sur la glace, sans commande, l’enfant garde au moins 90 % de sa vitesse après une seconde', () => {
    for (const [x, y, vx, vy] of [
      [1.5, 4.5, 2, 0],
      [2.5, 5.5, 3, 0],
      [5.5, 7.5, 0, -2],
      [3.5, 6.5, 1.4, -1.4],
    ]) {
      const e = lance(x, y, vx, vy);
      const v0 = vitesse(e);
      for (let i = 0; i < 50; i++) {
        const evs = avancer(e, IMMOBILE);
        expect(evs).not.toContain('choc');
      }
      expect(e.enfant.surLaGlace).toBe(true);
      expect(vitesse(e) / v0).toBeGreaterThanOrEqual(0.9);
    }
  });

  it('la direction donne une poussée, pas une vitesse : on prend de l’élan peu à peu, jamais au-delà de la vitesse la plus grande', () => {
    // Le long du chenal du petit étang vers le grand : vingt cases de glace droite.
    const e = lance(1.5, 4.5, 0, 0);
    avancer(e, pousse(1, 0));
    expect(vitesse(e)).toBeLessThan(0.2);
    let avant = vitesse(e);
    for (let i = 0; i < 100; i++) {
      avancer(e, pousse(1, 0));
      expect(vitesse(e)).toBeGreaterThanOrEqual(avant - 1e-9);
      expect(vitesse(e)).toBeLessThanOrEqual(GLISSE.vitesseMax + 1e-6);
      avant = vitesse(e);
    }
    expect(vitesse(e)).toBeGreaterThan(2);
  });

  it('plus on va vite, plus le virage est large', () => {
    const tourne = (v: number) => {
      const e = lance(2.5, 3.5, v, 0);
      for (let i = 0; i < 10; i++) avancer(e, pousse(0, 1));
      return Math.atan2(e.enfant.vy, e.enfant.vx);
    };
    const lent = tourne(1.5);
    const vite = tourne(4);
    expect(lent).toBeGreaterThan(0);
    expect(vite).toBeGreaterThan(0);
    expect(lent).toBeGreaterThan(vite * 1.8);
  });

  it('sur la neige, on marche où l’on pousse, sans glisser, et l’on s’arrête vite', () => {
    const e = lance(5.5, 9.5, 0, 0);
    for (let i = 0; i < 40; i++) avancer(e, pousse(1, 0));
    expect(e.enfant.dansLaNeige).toBe(true);
    expect(vitesse(e)).toBeLessThanOrEqual(GLISSE.vitesseNeige + 1e-6);
    expect(vitesse(e)).toBeGreaterThan(GLISSE.vitesseNeige * 0.8);
    for (let i = 0; i < 25; i++) avancer(e, IMMOBILE);
    expect(vitesse(e)).toBeLessThan(0.1);
  });

  it('la pente pousse vers le bas : sur le toboggan, l’enfant redescend sans pousser', () => {
    // Le toboggan du grand étang monte vers la gauche de la carte (−x).
    const e = lance(12 + 3.5, 1.5, 0, 0);
    const z0 = e.enfant.z;
    expect(z0).toBeGreaterThan(1);
    for (let i = 0; i < 40; i++) avancer(e, IMMOBILE);
    expect(e.enfant.vx).toBeGreaterThan(0.5);
    expect(e.enfant.z).toBeLessThan(z0 - 0.5);
  });

  it('une marche trop haute est un mur : l’enfant rebondit doucement, dans la neige avec un « pouf »', () => {
    const e = lance(5.5, 7.5, 0, 3);
    const vus: string[] = [];
    for (let i = 0; i < 30; i++) vus.push(...avancer(e, IMMOBILE));
    expect(vus).toContain('pouf');
    expect(e.enfant.y).toBeLessThan(9 - 0.15);
    expect(e.enfant.vy).toBeLessThanOrEqual(0);
    expect(Math.abs(e.enfant.vy)).toBeLessThan(3 * GLISSE.rebond);
    expect(e.enfant.z).toBe(0);
  });

  it('le tremplin fait sauter l’enfant, qui retombe sur la glace, sans mal', () => {
    // Le tremplin du grand étang : la glace monte d'un niveau vers −x, puis le sol s'en va.
    const e = lance(12 + 5.5, 5.5, -4, 0);
    const vus: string[] = [];
    let plusHaut = 0;
    for (let i = 0; i < 60; i++) {
      vus.push(...avancer(e, pousse(-1, 0)));
      plusHaut = Math.max(plusHaut, e.enfant.z);
    }
    expect(vus).toContain('saut');
    expect(vus).toContain('atterrit');
    expect(plusHaut).toBeGreaterThan(1.05);
    expect(e.enfant.enLAir).toBe(false);
    expect(e.enfant.z).toBe(0);
  });

  it('d’une terrasse, l’enfant descend d’une marche en sautant, sans jamais tomber dans le vide', () => {
    const e = lance(12 + 1.5, 2.5, 0, 1.6);
    let enLAir = false;
    for (let i = 0; i < 40; i++) {
      avancer(e, pousse(0, 1));
      if (e.enfant.enLAir) enLAir = true;
    }
    expect(enLAir).toBe(true);
    expect(e.enfant.z).toBeLessThan(2);
    expect(e.enfant.z).toBeGreaterThanOrEqual(0);
    expect(tableauEn(e.etangs, e.enfant.x, e.enfant.y)).toBe(1);
  });

  it('la pirouette garde l’élan et change de sens d’un coup, avec un petit saut', () => {
    const e = lance(2.5, 4.5, 3, 0);
    const evs = avancer(e, pousse(0, 0, true));
    expect(evs).toContain('pirouette');
    expect(e.enfant.vx).toBeLessThan(-2.9);
    expect(e.enfant.enLAir).toBe(true);
    // Vers où l'on pousse, à la même vitesse.
    const f = lance(2.5, 4.5, 3, 0);
    avancer(f, pousse(0, -1, true));
    expect(f.enfant.vy).toBeLessThan(-2.9);
    expect(Math.abs(f.enfant.vx)).toBeLessThan(1e-6);
    // Une seule pirouette à la fois.
    const g = lance(2.5, 4.5, 3, 0);
    avancer(g, pousse(0, 0, true));
    expect(avancer(g, pousse(0, 0, true))).not.toContain('pirouette');
  });

  it(
    'l’enfant ne traverse aucun mur et ne quitte jamais les étangs, même secoué longtemps, même aux réglages les plus forts du banc',
    () => {
      const forts = reglagesDuJeu();
      for (const c of CURSEURS) forts[c.cle] = c.max;
      for (const [graine, reglages, etang] of [
        [1, undefined, 0],
        [2, undefined, 1],
        [3, forts, 2],
        [4, forts, 0],
      ] as const) {
        const e = etatDeDepart(graine, reglages ? { ...reglages } : undefined);
        ouvrirLEtang(e, etang);
        let tableau = e.etangIndex;
        for (const c of auHasard(graine, 6000)) {
          const evs = avancer(e, c);
          const p = e.enfant;
          expect(tableauEn(e.etangs, p.x, p.y)).toBeGreaterThanOrEqual(0);
          const h = sol(e.etangs, p.x, p.y);
          expect(h).toBeLessThan(MUR);
          expect(p.z).toBeGreaterThanOrEqual(h - 1e-9);
          if (evs.includes('changement-etang')) {
            // On ne change d'étang que par un chenal de glace.
            expect(caseEn(e.etangs, p.x, p.y)?.matiere).toBe('glace');
            expect(e.etangIndex).not.toBe(tableau);
          }
          tableau = e.etangIndex;
        }
      }
    },
    LONG,
  );

  it('la même graine et les mêmes commandes donnent le même trajet, les mêmes traits, la même neige', () => {
    const commandes = auHasard(99, 2000);
    const jouer = (graine: number) => {
      const e = etatDeDepart(graine);
      const trajet: number[] = [];
      for (const c of commandes) {
        avancer(e, c);
        trajet.push(e.enfant.x, e.enfant.y, e.enfant.z);
      }
      return { trajet, traits: e.traitsParEtang.map((t) => [...t]), flocons: [...e.flocons.x, ...e.flocons.z] };
    };
    const a = jouer(1986);
    const b = jouer(1986);
    expect(b.trajet).toEqual(a.trajet);
    expect(b.traits).toEqual(a.traits);
    expect(b.flocons).toEqual(a.flocons);
  });

  it('les patins laissent deux traits sur la glace, pas à l’arrêt, pas dans la neige', () => {
    const e = lance(1.5, 4.5, 0, 0);
    const traits = e.traitsParEtang[0];
    const rayes = () => traits.reduce((s, t) => s + (t > 0 ? 1 : 0), 0);
    for (let i = 0; i < 50; i++) avancer(e, IMMOBILE);
    expect(rayes()).toBe(0);
    for (let i = 0; i < 60; i++) avancer(e, pousse(1, 0));
    expect(rayes()).toBeGreaterThan(40);
    // Deux traits côte à côte : en travers de la marche, deux points rayés séparés par de la glace nette.
    const colonne = Math.round(2.5 * 16);
    let morceaux = 0;
    let avant = false;
    for (let y = 0; y < RANGEES * 16; y++) {
      const raye = traits[y * COLONNES * 16 + colonne] > 0;
      if (raye && !avant) morceaux++;
      avant = raye;
    }
    expect(morceaux).toBe(2);
    // Dans la neige : rien.
    const n = lance(5.5, 9.5, 0, 0);
    for (let i = 0; i < 60; i++) avancer(n, pousse(1, 0));
    expect(n.traitsParEtang[0].some((t) => t > 0)).toBe(false);
  });
});

const manette = (p: Partial<PadState> = {}): PadState => ({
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

describe('les étangs : les commandes', () => {
  const enfant = { x: 200, y: 100 };
  const lire = (m = memoireDeGlisse(), touches: string[] = [], pad: PadState | null = null, doigts: { x: number; y: number }[] = []) =>
    lireLaGlisse(m, touches, pad, doigts, enfant, { x: 0, y: 0, pirouette: false });
  const r = Math.SQRT1_2;

  it('le clavier pousse à l’écran : le haut vers le fond du losange, les diagonales le long des bords des cases', () => {
    expect(lire(undefined, ['ArrowUp']).x).toBeCloseTo(-r, 9);
    expect(lire(undefined, ['ArrowUp']).y).toBeCloseTo(-r, 9);
    expect(lire(undefined, ['ArrowRight']).x).toBeCloseTo(r, 9);
    expect(lire(undefined, ['ArrowRight']).y).toBeCloseTo(-r, 9);
    expect(lire(undefined, ['KeyS']).y).toBeCloseTo(r, 9);
    const d = lire(undefined, ['ArrowUp', 'ArrowRight']);
    expect(d.x).toBeCloseTo(0, 9);
    expect(d.y).toBeCloseTo(-1, 9);
    const b = lire(undefined, ['ArrowDown', 'ArrowLeft']);
    expect(b.x).toBeCloseTo(0, 9);
    expect(b.y).toBeCloseTo(1, 9);
  });

  it('Espace fait une pirouette par appui, pas tant qu’on le tient', () => {
    const m = memoireDeGlisse();
    expect(lire(m, ['Space']).pirouette).toBe(true);
    expect(lire(m, ['Space']).pirouette).toBe(false);
    expect(lire(m, []).pirouette).toBe(false);
    expect(lire(m, ['Space']).pirouette).toBe(true);
  });

  it('la manette : le stick en continu, la croix, le bouton du bas pour la pirouette', () => {
    const s = lire(undefined, [], manette({ x: 0.3, y: 0 }));
    expect(s.x).toBeCloseTo(0.3 * r, 9);
    expect(s.y).toBeCloseTo(-0.3 * r, 9);
    expect(lire(undefined, [], manette({ y: -1 })).x).toBeCloseTo(-r, 9);
    expect(lire(undefined, [], manette({ south: true })).pirouette).toBe(true);
  });

  it('le doigt pousse l’enfant droit vers lui sur la glace ; deux touches rapides font la pirouette', () => {
    // Où que soit le doigt, la poussée, ramenée à l'écran, va de l'enfant vers le doigt.
    for (const [fx, fy] of [
      [260, 100],
      [200, 40],
      [120, 150],
      [230, 130],
      [150, 70],
    ]) {
      const c = lire(undefined, [], null, [{ x: fx, y: fy }]);
      const sx = 16 * (c.x - c.y);
      const sy = 8 * (c.x + c.y);
      const angle = Math.atan2(sy, sx) - Math.atan2(fy - enfant.y, fx - enfant.x);
      expect(Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)))).toBeLessThan(1e-6);
      expect(Math.hypot(c.x, c.y)).toBeLessThanOrEqual(1 + 1e-9);
    }
    const m = memoireDeGlisse();
    expect(lire(m, [], null, [{ x: 200, y: 40 }]).pirouette).toBe(false);
    lire(m, [], null, []);
    expect(lire(m, [], null, [{ x: 200, y: 40 }]).pirouette).toBe(true);
    // Deux touches lentes : pas de pirouette.
    const lent = memoireDeGlisse();
    lire(lent, [], null, [{ x: 240, y: 100 }]);
    for (let i = 0; i < DOUBLE_TOUCHE + 2; i++) lire(lent, [], null, []);
    expect(lire(lent, [], null, [{ x: 240, y: 100 }]).pirouette).toBe(false);
    // Tout près de l'enfant, le doigt ne pousse pas.
    const pres = lire(undefined, [], null, [{ x: 201, y: 100 }]);
    expect(pres.x).toBe(0);
    expect(pres.y).toBe(0);
  });
});

describe('les étangs : les chenaux, les treize étoiles et la fin', () => {
  it('on traverse les chenaux dans les deux sens (0 → 1 → 2 → 1 → 0), et les traits restent par étang', () => {
    const e = etatDeDepart(1986);
    const t = e.etangs;
    const aller = (vers: number, cx: number, cy: number) => {
      const versCible = distancesDepuis(t, cx, cy, true);
      for (let pas = 0; pas < 3000; pas++) {
        avancer(e, joueurVers(e, cx + 0.5, cy + 0.5, versCible));
        if (e.etangIndex === vers && Math.hypot(e.enfant.x - cx - 0.5, e.enfant.y - cy - 0.5) < 0.5) return;
      }
      throw new Error(`pas arrivé dans l’étang ${vers} : en (${e.enfant.x.toFixed(2)}, ${e.enfant.y.toFixed(2)})`);
    };
    aller(1, 12 + 5, 4);
    const traitsGrand = e.traitsParEtang[1];
    expect(traitsGrand.some((v) => v > 0)).toBe(true);
    aller(2, 12 + 6, -10 + 5);
    expect(e.etangsVisites).toEqual([true, true, true]);
    aller(1, 12 + 5, 7);
    expect(e.traitsParEtang[1]).toBe(traitsGrand);
    aller(0, 4, 6);
    expect(e.etangIndex).toBe(0);
  });

  it(
    'un joueur de test ramasse les treize étoiles, grimpe où il faut, finit l’épreuve, et la fin rend la main',
    () => {
      for (const [graine, depart] of [
        [1986, 0],
        [42, 1],
        [7, 2],
      ] as const) {
        const e = etatDeDepart(graine);
        ouvrirLEtang(e, depart);
        const vus = new Set<string>();
        let cible = -1;
        let versCible = new Int32Array(0) as Int32Array;
        for (let pas = 0; pas < 30000 && !e.fini; pas++) {
          if (cible < 0 || e.etoiles[cible].ramassee) {
            // L'étoile la plus proche, en cases ; celles de la lune en dernier (sinon la fin réduite arrive à onze).
            const ici = distancesDepuis(e.etangs, Math.floor(e.enfant.x), Math.floor(e.enfant.y));
            const resteAilleurs = e.etoiles.some((s) => !s.ramassee && s.etang !== 2);
            cible = -1;
            let dMin = Infinity;
            for (const s of e.etoiles) {
              const d = ici[indiceDe(Math.floor(s.x), Math.floor(s.y))];
              if (!s.ramassee && !(resteAilleurs && s.etang === 2) && d >= 0 && d < dMin) {
                dMin = d;
                cible = s.id;
              }
            }
            expect(cible, `graine ${graine} : plus d’étoile atteignable`).toBeGreaterThanOrEqual(0);
            const s = e.etoiles[cible];
            versCible = distancesDepuis(e.etangs, Math.floor(s.x), Math.floor(s.y), true);
          }
          const s = e.etoiles[cible];
          for (const ev of avancer(e, joueurVers(e, s.x, s.y, versCible))) vus.add(ev);
        }
        expect(e.etoilesRamassees, `graine ${graine}`).toBe(ETOILES_TOTAL);
        expect(e.fini).toBe(true);
        expect(vus.has('fini')).toBe(true);
        expect(vus.has('etoile')).toBe(true);
        expect(vus.has('changement-etang')).toBe(true);
        // La fin : la vue d'ensemble, puis l'écran rend la main.
        for (let i = 0; i < DUREE_DE_LA_FIN; i++) avancer(e, IMMOBILE);
        expect(e.pasDeLaFin).toBeGreaterThanOrEqual(DUREE_DE_LA_FIN);
      }
    },
    LONG,
  );

  it('la fin réduite se déclenche aussi avec onze étoiles dont toutes celles de la lune', () => {
    const e = etatDeDepart(1986);
    let prises = 0;
    for (const s of e.etoiles) {
      if (s.etang < 2 && prises < ETOILES_FIN_LUNE - 5) {
        s.ramassee = true;
        e.etoilesRamassees++;
        prises++;
      }
    }
    expect(e.etoilesRamassees).toBe(6);
    const deLune = e.etoiles.filter((s) => s.etang === 2);
    for (let i = 0; i < deLune.length; i++) {
      poserLEnfant(e, deLune[i].x, deLune[i].y);
      const evs = avancer(e, IMMOBILE);
      expect(deLune[i].ramassee).toBe(true);
      if (i < deLune.length - 1) expect(e.fini).toBe(false);
      else {
        expect(e.etoilesRamassees).toBe(ETOILES_FIN_LUNE);
        expect(e.fini).toBe(true);
        expect(evs).toContain('fini');
      }
    }
  });

  it('une étoile en hauteur ne se prend pas d’en bas', () => {
    const e = etatDeDepart(1986);
    let testees = 0;
    for (const haute of e.etoiles.filter((s) => s.z >= 1)) {
      // Au pied, sur la glace ou la neige d'en bas : on pousse vers l'étoile, on tournoie, rien n'y fait.
      const t = e.etangs[haute.etang];
      let pied: [number, number] | null = null;
      for (const [dx, dy] of VOISINS) {
        const c = caseEn(e.etangs, haute.x + dx, haute.y + dy);
        if (c && !c.bloquee && tableauEn(e.etangs, haute.x + dx, haute.y + dy) === t.index && sol(e.etangs, haute.x + dx, haute.y + dy) <= haute.z - 1) {
          pied = [haute.x + dx, haute.y + dy];
          break;
        }
      }
      if (!pied) continue;
      testees++;
      poserLEnfant(e, pied![0], pied![1]);
      for (let i = 0; i < 150; i++) avancer(e, pousse(haute.x - pied![0], haute.y - pied![1], i % 20 === 0));
      expect(haute.ramassee, `étoile ${haute.id}`).toBe(false);
    }
    expect(testees).toBeGreaterThanOrEqual(2);
  });

  it(
    'on n’est jamais bloqué : de chaque case où l’on peut aller, l’enfant rejoint la case suivante vers le départ',
    () => {
      const e = etatDeDepart(1986);
      const t = e.etangs;
      const x0 = Math.floor(e.enfant.x);
      const y0 = Math.floor(e.enfant.y);
      const depuis = distancesDepuis(t, x0, y0);
      const versLeDepart = distancesDepuis(t, x0, y0, true);
      let testes = 0;
      for (let i = 0; i < depuis.length; i++) {
        if (depuis[i] <= 0) continue;
        const [x, y] = caseDeLIndice(i);
        const suivante = caseSuivante(t, versLeDepart, x, y)!;
        expect(suivante, `case (${x}, ${y})`).not.toBeNull();
        // Les étoiles ne comptent pas ici : l'épreuve ne doit pas finir en route.
        for (const s of e.etoiles) s.ramassee = false;
        e.etoilesRamassees = 0;
        poserLEnfant(e, x + 0.5, y + 0.5);
        let arrive = false;
        for (let pas = 0; pas < 250 && !arrive; pas++) {
          avancer(e, piloter(e, suivante[0] + 0.5, suivante[1] + 0.5));
          arrive = Math.floor(e.enfant.x) === suivante[0] && Math.floor(e.enfant.y) === suivante[1];
        }
        expect(arrive, `de (${x}, ${y}) vers (${suivante})`).toBe(true);
        testes++;
      }
      expect(testes).toBeGreaterThan(200);
    },
    LONG,
  );

  it('après deux minutes sans étoile, l’aide discrète s’allume, puis s’éteint à la prise suivante', () => {
    const e = etatDeDepart(1986);
    for (let i = 0; i < DELAI_AIDE - 1; i++) avancer(e, IMMOBILE);
    expect(e.etoileAidee).toBe(-1);
    avancer(e, IMMOBILE);
    expect(e.etoileAidee).toBeGreaterThanOrEqual(0);
    expect(e.etoiles[e.etoileAidee].etang).toBe(0);
    const cible = e.etoiles[e.etoileAidee];
    poserLEnfant(e, cible.x, cible.y);
    avancer(e, IMMOBILE);
    expect(e.etoileAidee).toBe(-1);
    expect(e.pasSansEtoile).toBe(0);
  });

  it('Peter suit l’enfant sur la rive, et le rejoint de l’autre côté du chenal', () => {
    const e = etatDeDepart(1986);
    ouvrirLEtang(e, 1);
    const loin = Math.hypot(e.peter.x - e.enfant.x, e.peter.y - e.enfant.y);
    poserLEnfant(e, 12 + 8.5, 8.5);
    const avant = { x: e.peter.x, y: e.peter.y };
    expect(Math.hypot(avant.x - e.enfant.x, avant.y - e.enfant.y)).toBeLessThan(loin + 6);
    // Peter reste sur la berge : jamais sur la glace.
    for (let i = 0; i < 200; i++) {
      avancer(e, pousse(0, -1));
      expect(caseEn(e.etangs, e.peter.x, e.peter.y)?.matiere).not.toBe('glace');
    }
  });
});

describe('les étangs : l’image', () => {
  const compter = (rendu: RenduDesEtangs, e: EtatDesEtangs, mots: Uint32Array, nom: string) => {
    rendu.dessiner(mots);
    const rgba = new Uint8Array(mots.buffer);
    expect(maxCouleursParLigne(rgba, W, H), nom).toBeLessThanOrEqual(256);
    for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) throw new Error(`pixel transparent en ${(i - 3) / 4} (${nom})`);
    expect(e).toBeDefined();
  };

  it('les trois étangs se dessinent sous 256 couleurs par ligne (le pixel art seul), opaques, aide comprise', () => {
    const e = etatDeDepart(1986);
    const rendu = new RenduDesEtangs(e, undefined, { effets: false });
    const avecEffets = new RenduDesEtangs(e);
    const mots = new Uint32Array(W * H);
    for (let idx = 0; idx < 3; idx++) {
      ouvrirLEtang(e, idx);
      e.etoileAidee = e.etoiles.find((s) => s.etang === idx)!.id;
      for (let i = 0; i < 30; i++) avancer(e, pousse(1, 0));
      compter(rendu, e, mots, `étang ${idx}`);
      avecEffets.dessiner(mots);
      const rgba = new Uint8Array(mots.buffer);
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) throw new Error(`pixel transparent avec les effets (${idx})`);
    }
  });

  it('les traits se posent pas à pas, et tout relire d’un coup donne la même image', () => {
    const e = etatDeDepart(1986);
    const rendu = new RenduDesEtangs(e, undefined, { effets: false });
    const mots = new Uint32Array(W * H);
    for (const c of auHasard(5, 900)) {
      avancer(e, c);
      rendu.dessiner(mots);
    }
    e.enfant.vx = 0;
    e.enfant.vy = 0;
    for (let i = 0; i < 150; i++) {
      avancer(e, IMMOBILE);
      rendu.dessiner(mots);
    }
    const neuf = new Uint32Array(W * H);
    new RenduDesEtangs(e, undefined, { effets: false }).dessiner(neuf);
    expect(neuf).toEqual(mots);
  });

  it('trop de traits neufs d’un coup : l’image relit tout', () => {
    const e = etatDeDepart(1986);
    for (const c of auHasard(5, 8000)) {
      avancer(e, c);
      if (e.toutRelire) break;
    }
    expect(e.traitsNeufs >= TRAITS_NEUFS - 4 || e.toutRelire).toBe(true);
    const rendu = new RenduDesEtangs(e);
    rendu.dessiner(new Uint32Array(W * H));
    expect(e.toutRelire).toBe(false);
  });

  it('la fin : la vue d’ensemble des trois étangs, puis le voile blanc, sous 256 couleurs par ligne', () => {
    const e = etatDeDepart(1986);
    for (const s of e.etoiles) {
      s.ramassee = true;
      e.etoilesRamassees++;
    }
    avancer(e, IMMOBILE);
    expect(e.fini).toBe(true);
    const rendu = new RenduDesEtangs(e, undefined, { effets: false });
    const mots = new Uint32Array(W * H);
    for (let i = 0; i < 160; i++) avancer(e, IMMOBILE);
    compter(rendu, e, mots, 'vue d’ensemble');
    while (e.pasDeLaFin < DUREE_DE_LA_FIN) avancer(e, IMMOBILE);
    rendu.dessiner(mots);
    // À la toute fin, le voile couvre l'écran.
    const blanc = mots[(H >> 1) * W + (W >> 1)];
    let pareils = 0;
    for (let i = 0; i < mots.length; i++) if (mots[i] === blanc) pareils++;
    expect(pareils / mots.length).toBeGreaterThan(0.95);
  });

  it(
    'charge les vraies images (l’enfant, les bords, Peter, les matières s’il y en a) et dessine les trois étangs sous 256 couleurs par ligne',
    () => {
      const sources: Partial<Record<string, ImageEnCouleurs>> = {};
      for (const nom of NOMS_IMAGES_ETANGS) {
        const chemin = `assets/etangs/${nom}.png`;
        if (!existsSync(chemin)) continue;
        const png = PNG.sync.read(readFileSync(chemin));
        sources[nom] = { l: png.width, h: png.height, px: new Uint32Array(png.data.buffer.slice(png.data.byteOffset, png.data.byteOffset + png.data.byteLength)) };
      }
      const imgs = imagesDesEtangs(sources);
      expect(imgs.enfant).toBeDefined();
      expect(imgs.enfant!.directions).toHaveLength(8);
      expect(imgs.peter).toBeDefined();
      expect(Object.keys(imgs.matieres ?? {})).toHaveLength(Object.keys(NOMS_MATIERES).length);
      // Le décor en losange (Z2) : chaque objet posé sur les cartes a son image, les deux sapins serrés compris.
      for (const t of carteDesEtangs()) for (const d of t.decor) expect(imgs.bords?.[d.nom], d.nom).toBeDefined();
      // Peter en diagonale et l'enfant qui saute et qui file (Z3) ; la lanterne de Peter brille dans son image.
      expect(imgs.peterEnDiagonales).toBeDefined();
      expect(imgs.enfantEnLosange).toBeDefined();
      for (const d of ['se', 'so', 'ne', 'no'] as const)
        for (const img of [imgs.peterEnDiagonales![d].debout, imgs.peterEnDiagonales![d].pas]) {
          expect(img.h).toBeGreaterThanOrEqual(22);
          let chauds = 0;
          for (const k of img.px) if (k && (k & 255) > 170 && ((k >>> 8) & 255) > 110 && ((k >>> 16) & 255) < (k & 255) * 0.75) chauds++;
          expect(chauds, d).toBeGreaterThan(2);
        }

      const e = etatDeDepart(1986);
      const renduImages = new RenduDesEtangs(e, imgs, { effets: false });
      const renduToutes = new RenduDesEtangs(e, imgs, { effets: false, matieres: Object.keys(NOMS_MATIERES) as NomDeMatiere[] });
      const renduCode = new RenduDesEtangs(e, undefined, { effets: false });
      const motsImg = new Uint32Array(W * H);
      const motsCode = new Uint32Array(W * H);
      for (let idx = 0; idx < 3; idx++) {
        ouvrirLEtang(e, idx);
        compter(renduToutes, e, motsImg, `étang ${idx}, toutes les matières en images`);
        compter(renduImages, e, motsImg, `étang ${idx} en images`);
        renduCode.dessiner(motsCode);
        let diff = 0;
        for (let i = 0; i < motsImg.length; i++) if (motsImg[i] !== motsCode[i]) diff++;
        expect(diff).toBeGreaterThan(200);
      }
    },
    LONG,
  );
});

describe('les étangs : dans le fil', () => {
  it('sont branchés dans SCENES, entre l’étape 3 et l’étape 4 de la route, sur la deuxième disquette', () => {
    expect(SCENES.etangs).toBe('etangs');
    expect(existe('etangs')).toBe(true);
    expect(suivante('route-3', existe)).toBe('etangs');
    expect(suivante('etangs', existe)).toBe('route-4');
    // Les disquettes se recomptent seules : les étangs, la plaine, l'évasion.
    expect([disquette('etangs', existe), disquette('plaine', existe), disquette('evasion', existe)]).toEqual([2, 3, 4]);
    const auxEtangs = { ...partieNeuve(), rang: FIL.indexOf('etangs') };
    expect(halteEnCours(sauter(finirJusqua(auxEtangs, 'etangs', existe), existe))).toBe('route-4');
  });
});
