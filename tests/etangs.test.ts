import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { generateur } from '../src/core/hasard';
import { DOUBLE_TOUCHE, lireLaGlisse, memoireDeGlisse } from '../src/etangs/commandes';
import { CURSEURS } from '../src/etangs/banc';
import { carteDesEtangs } from '../src/etangs/carte';
import { type EtatDesEtangs, avancer, etatDeDepart, formeDuPetitEtang, vitesse } from '../src/etangs/etat';
import { DELAI_AIDE, ETOILES_FIN_LUNE, ETOILES_TOTAL, directionVersEtang } from '../src/etangs/etoiles';
import { type CommandeDeGlisse, GLISSE, IMMOBILE, type ReglagesDeLaGlisse, profondeur, reglagesDuJeu } from '../src/etangs/glisse';
import { type ImageEnCouleurs, NOMS_BORDS, NOMS_IMAGES_ETANGS, imagesDesEtangs } from '../src/etangs/images';
import { RenduDesEtangs } from '../src/etangs/rendu';
import type { PadState } from '../src/input/gamepad';
import { maxCouleursParLigne } from './couleurs';

const pousse = (x: number, y: number, pirouette = false): CommandeDeGlisse => ({ x, y, pirouette });

/** L'enfant au milieu de l'étang, lancé à cette vitesse. */
function lance(vx: number, vy: number, reglages?: ReglagesDeLaGlisse): EtatDesEtangs {
  const e = etatDeDepart(7, reglages);
  e.enfant.x = e.forme.cx;
  e.enfant.y = e.forme.cy;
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

describe('les étangs : la glisse', () => {
  it('sans commande, l’enfant garde au moins 90 % de sa vitesse après une seconde', () => {
    for (const [vx, vy] of [
      [100, 0],
      [0, -80],
      [60, 60],
      [150, 0],
    ]) {
      const e = lance(vx, vy);
      // Au départ, à l'opposé de là où il va : il a toute la glace devant lui.
      e.enfant.x -= Math.sign(vx) * e.forme.a * 0.55;
      e.enfant.y -= Math.sign(vy) * e.forme.b * 0.55;
      const v0 = vitesse(e);
      for (let i = 0; i < 50; i++) avancer(e, IMMOBILE);
      expect(e.enfant.dansLaNeige).toBe(false);
      expect(vitesse(e)).toBeGreaterThanOrEqual(0.9 * v0);
    }
    // Même avec la glisse la plus courte du banc.
    const r = reglagesDuJeu();
    r.garde = CURSEURS.find((c) => c.cle === 'garde')!.min;
    const e = lance(100, 0, r);
    e.enfant.x -= 60;
    for (let i = 0; i < 50; i++) avancer(e, IMMOBILE);
    expect(vitesse(e)).toBeGreaterThanOrEqual(89.99);
  });

  it('la direction donne une poussée, pas une vitesse : on prend de l’élan peu à peu', () => {
    const e = etatDeDepart();
    avancer(e, pousse(0, -1));
    const apresUnPas = vitesse(e);
    expect(apresUnPas).toBeGreaterThan(0);
    expect(apresUnPas).toBeLessThan(10);
    for (let i = 0; i < 25; i++) avancer(e, pousse(0, -1));
    expect(vitesse(e)).toBeGreaterThan(apresUnPas * 5);
    // On lâche : il file tout droit.
    const vx = e.enfant.vx;
    const vy = e.enfant.vy;
    avancer(e, IMMOBILE);
    expect(Math.atan2(e.enfant.vy, e.enfant.vx)).toBeCloseTo(Math.atan2(vy, vx), 6);
  });

  it('pousser ne fait jamais dépasser la vitesse la plus grande', () => {
    const e = lance(0, 0);
    e.enfant.x = e.forme.cx - e.forme.a * 0.7;
    let plus = 0;
    for (let i = 0; i < 300; i++) {
      // Tout droit, puis en rond : les virages ne font pas gagner de vitesse.
      avancer(e, i < 60 ? pousse(1, 0) : pousse(Math.cos(i / 10), Math.sin(i / 10)));
      plus = Math.max(plus, vitesse(e));
    }
    expect(plus).toBeLessThanOrEqual(GLISSE.vitesseMax + 1e-6);
  });

  it('plus on va vite, plus le virage est large', () => {
    const tourne = (v: number) => {
      const e = lance(v, 0);
      e.enfant.x = e.forme.cx - 40;
      for (let i = 0; i < 10; i++) avancer(e, pousse(0, 1));
      return Math.atan2(e.enfant.vy, e.enfant.vx);
    };
    const lent = tourne(50);
    const vite = tourne(130);
    expect(lent).toBeGreaterThan(0);
    expect(vite).toBeGreaterThan(0);
    expect(vite).toBeLessThan(lent * 0.6);
  });

  it('virer ne fait pas perdre l’élan, et pousser à l’envers retient un peu seulement (pas de frein)', () => {
    const e = lance(100, 0);
    e.enfant.x = e.forme.cx - 60;
    for (let i = 0; i < 15; i++) avancer(e, pousse(0, 1));
    expect(vitesse(e)).toBeGreaterThan(95);
    const f = lance(100, 0);
    f.enfant.x = f.forme.cx - 60;
    for (let i = 0; i < 25; i++) avancer(f, pousse(-1, 0));
    expect(vitesse(f)).toBeGreaterThan(70);
  });

  it('la pirouette garde l’élan et change de sens d’un coup', () => {
    const e = lance(90, 0);
    const evs = [...avancer(e, pousse(0, 0, true))];
    expect(evs).toContain('pirouette');
    expect(e.enfant.vx).toBeLessThan(-85);
    expect(Math.abs(e.enfant.vy)).toBeLessThan(1e-6);
    expect(e.enfant.pirouette).toBeGreaterThan(0);
    // Vers où l'on pousse, si l'on pousse.
    const f = lance(90, 0);
    avancer(f, pousse(0, -1, true));
    expect(f.enfant.vy).toBeLessThan(-85);
    // Une seule à la fois : la suivante attend la fin de celle-ci.
    const g = lance(90, 0);
    avancer(g, pousse(0, 0, true));
    expect([...avancer(g, pousse(0, 0, true))]).not.toContain('pirouette');
    // À l'arrêt, elle fait tourner sur place, sans partir.
    const h = etatDeDepart();
    avancer(h, pousse(0, 0, true));
    expect(vitesse(h)).toBe(0);
  });

  it('une congère arrête l’enfant en douceur, avec un « pouf »', () => {
    const e = lance(0, 0);
    let poufs = 0;
    for (let i = 0; i < 40; i++) avancer(e, pousse(1, 0));
    const lancee = vitesse(e);
    expect(lancee).toBeGreaterThan(60);
    let plusGrandeChute = 0;
    let avant = lancee;
    for (let i = 0; i < 400; i++) {
      if (avancer(e, IMMOBILE).includes('pouf')) {
        poufs++;
        // La neige vole.
        expect(e.flocons.vie.some((v) => v > 0)).toBe(true);
      }
      // Jamais d'arrêt sec : la vitesse ne tombe pas de plus d'un quart en un pas.
      const v = vitesse(e);
      plusGrandeChute = Math.max(plusGrandeChute, (avant - v) / Math.max(avant, 1));
      avant = v;
    }
    expect(poufs).toBe(1);
    expect(vitesse(e)).toBeLessThan(1);
    expect(plusGrandeChute).toBeLessThan(0.25);
    expect(profondeur(e.forme, e.enfant.x, e.enfant.y)).toBeLessThan(e.reglages.neige);
  });

  it('on repart de la congère en poussant vers la glace', () => {
    const e = lance(0, 0);
    for (let i = 0; i < 40; i++) avancer(e, pousse(1, 0));
    for (let i = 0; i < 400; i++) avancer(e, IMMOBILE);
    expect(e.enfant.dansLaNeige).toBe(true);
    for (let i = 0; i < 100; i++) avancer(e, pousse(-1, 0));
    expect(e.enfant.dansLaNeige).toBe(false);
    expect(e.enfant.vx).toBeLessThan(-20);
  });

  it('l’enfant ne sort jamais de la glace, même secoué longtemps, même avec les réglages les plus forts du banc', () => {
    const forts = reglagesDuJeu();
    for (const c of CURSEURS) forts[c.cle] = c.cle === 'amorti' ? c.min : c.max;
    for (const [graine, reglages] of [
      [1, undefined],
      [2, undefined],
      [3, forts],
    ] as const) {
      const e = etatDeDepart(graine, reglages ? { ...reglages } : undefined);
      let pire = Infinity;
      for (const c of auHasard(graine, 6000)) {
        avancer(e, c);
        pire = Math.min(pire, profondeur(e.forme, e.enfant.x, e.enfant.y));
        expect(e.enfant.x).toBeGreaterThan(0);
        expect(e.enfant.x).toBeLessThan(W);
        expect(e.enfant.y).toBeGreaterThan(0);
        expect(e.enfant.y).toBeLessThan(H);
      }
      expect(pire).toBeGreaterThanOrEqual(-0.05);
    }
  });

  it('la même graine et les mêmes commandes donnent le même trajet', () => {
    const commandes = auHasard(99, 1500);
    const jouer = (graine: number) => {
      const e = etatDeDepart(graine);
      const trajet: number[] = [];
      for (const c of commandes) {
        avancer(e, c);
        trajet.push(e.enfant.x, e.enfant.y);
      }
      return { trajet, traits: e.traits, flocons: [...e.flocons.x] };
    };
    const a = jouer(1986);
    const b = jouer(1986);
    expect(b.trajet).toEqual(a.trajet);
    expect(b.traits).toEqual(a.traits);
    expect(b.flocons).toEqual(a.flocons);
    // Une autre graine : un autre étang.
    expect(formeDuPetitEtang(4)).not.toEqual(formeDuPetitEtang(1986));
  });

  it('les patins laissent un trait sur la glace, et pas à l’arrêt', () => {
    const e = etatDeDepart();
    for (let i = 0; i < 50; i++) avancer(e, IMMOBILE);
    expect(e.traits.some((t) => t > 0)).toBe(false);
    for (let i = 0; i < 50; i++) avancer(e, pousse(0, -1));
    const rayes = e.traits.reduce((s, t) => s + (t > 0 ? 1 : 0), 0);
    expect(rayes).toBeGreaterThan(20);
    // Deux traits côte à côte : deux patins.
    const y = Math.round(e.enfant.y + 10);
    let surLaLigne = 0;
    for (let x = 0; x < W; x++) if (e.traits[y * W + x]) surLaLigne++;
    expect(surLaLigne).toBeGreaterThanOrEqual(2);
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
  const enfant = { x: 160, y: 160 };
  const lire = (m = memoireDeGlisse(), touches: string[] = [], pad: PadState | null = null, doigts: { x: number; y: number }[] = []) =>
    lireLaGlisse(m, touches, pad, doigts, enfant, { x: 0, y: 0, pirouette: false });

  it('le clavier pousse par les flèches (et Z Q S D), en diagonale aussi, jamais plus fort que 1', () => {
    expect(lire(undefined, ['ArrowUp'])).toMatchObject({ x: 0, y: -1 });
    expect(lire(undefined, ['ArrowLeft'])).toMatchObject({ x: -1, y: 0 });
    expect(lire(undefined, ['KeyD'])).toMatchObject({ x: 1, y: 0 });
    const d = lire(undefined, ['ArrowRight', 'ArrowDown']);
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1, 6);
    expect(d.x).toBeGreaterThan(0);
    expect(d.y).toBeGreaterThan(0);
  });

  it('Espace fait une pirouette par appui, pas tant qu’on le tient', () => {
    const m = memoireDeGlisse();
    expect(lire(m, ['Space']).pirouette).toBe(true);
    expect(lire(m, ['Space']).pirouette).toBe(false);
    expect(lire(m, []).pirouette).toBe(false);
    expect(lire(m, ['Space']).pirouette).toBe(true);
  });

  it('la manette : le stick en continu, la croix, le bouton du bas pour la pirouette', () => {
    expect(lire(undefined, [], manette({ x: 0.3, y: 0 }))).toMatchObject({ x: 0.3, y: 0 });
    expect(lire(undefined, [], manette({ south: true })).pirouette).toBe(true);
  });

  it('le doigt pousse l’enfant vers lui ; deux touches rapides font la pirouette', () => {
    const m = memoireDeGlisse();
    const c = lire(m, [], null, [{ x: 160, y: 60 }]);
    expect(c.x).toBeCloseTo(0, 6);
    expect(c.y).toBeCloseTo(-1, 6);
    expect(c.pirouette).toBe(false);
    lire(m, [], null, []);
    expect(lire(m, [], null, [{ x: 160, y: 60 }]).pirouette).toBe(true);
    // Deux touches lentes : pas de pirouette.
    const lent = memoireDeGlisse();
    lire(lent, [], null, [{ x: 200, y: 160 }]);
    for (let i = 0; i < DOUBLE_TOUCHE + 2; i++) lire(lent, [], null, []);
    expect(lire(lent, [], null, [{ x: 200, y: 160 }]).pirouette).toBe(false);
    // Tout près de l'enfant, le doigt ne pousse pas.
    expect(lire(undefined, [], null, [{ x: 161, y: 160 }])).toMatchObject({ x: 0, y: 0 });
  });
});

describe('les étangs : l’image d’essai', () => {
  it('se dessine, sous 256 couleurs par ligne, avec l’enfant et ses traits', () => {
    const e = etatDeDepart();
    const rendu = new RenduDesEtangs(e);
    const mots = new Uint32Array(W * H);
    rendu.dessiner(mots);
    const avant = mots.slice();
    for (let i = 0; i < 60; i++) avancer(e, pousse(0.6, -1));
    rendu.dessiner(mots, 0.5);
    const rgba = new Uint8Array(mots.buffer);
    expect(maxCouleursParLigne(rgba, W, H)).toBeLessThanOrEqual(256);
    // Le trait est resté là où l'enfant est passé.
    let change = 0;
    for (let i = 0; i < mots.length; i++) if (mots[i] !== avant[i]) change++;
    expect(change).toBeGreaterThan(50);
    // Toute l'image est opaque.
    for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) throw new Error(`pixel transparent en ${(i - 3) / 4}`);
  });

  it('relit tous les traits quand il y en a trop d’un coup', () => {
    const e = etatDeDepart();
    const rendu = new RenduDesEtangs(e);
    for (const c of auHasard(5, 6000)) avancer(e, c);
    expect(e.toutRelire).toBe(true);
    const mots = new Uint32Array(W * H);
    rendu.dessiner(mots);
    expect(e.toutRelire).toBe(false);
    // Un autre rendu fait de zéro sur le même état donne la même glace.
    const neuf = new Uint32Array(W * H);
    new RenduDesEtangs(e).dessiner(neuf);
    expect(neuf).toEqual(mots);
  });
});

/** Un pilote qui ramasse toutes les étoiles d'un étang puis traverse le chenal vers l'étang cible. */
function commanderVers(e: EtatDesEtangs, tx: number, ty: number): CommandeDeGlisse {
  const p = e.enfant;
  let ax = tx;
  let ay = ty;
  // Sur le grand étang, si la ligne droite frôle l'île centrale, passer par le haut ou le bas.
  const ile = e.forme.ile;
  if (ile) {
    const abx = tx - p.x;
    const aby = ty - p.y;
    const len2 = abx * abx + aby * aby || 1;
    const t = Math.max(0, Math.min(1, ((ile.cx - p.x) * abx + (ile.cy - p.y) * aby) / len2));
    const px = p.x + abx * t;
    const py = p.y + aby * t;
    const dx = (px - ile.cx) / (ile.a + 18);
    const dy = (py - ile.cy) / (ile.b + 18);
    if (dx * dx + dy * dy < 1) {
      const haut = (p.y + ty) / 2 <= ile.cy;
      ax = ile.cx;
      ay = ile.cy + (haut ? -56 : 56);
    }
  }
  const dx = ax - p.x;
  const dy = ay - p.y;
  const d = Math.hypot(dx, dy) || 1;
  // Si on file franchement à l'opposé, faire une pirouette vers la cible.
  const dot = (p.vx * dx + p.vy * dy) / ((Math.hypot(p.vx, p.vy) || 1) * d);
  if (Math.hypot(p.vx, p.vy) > 45 && dot < -0.55) {
    return { x: dx / d, y: dy / d, pirouette: true };
  }
  // Amortir un peu la vitesse pour ne pas tourner autour de l'étoile.
  const sx = dx / d - p.vx * 0.006;
  const sy = dy / d - p.vy * 0.006;
  const sl = Math.hypot(sx, sy) || 1;
  return { x: sx / sl, y: sy / sl, pirouette: false };
}

describe('les étangs : la carte, les treize étoiles et la fin', () => {
  it('trois étangs, treize étoiles toutes sur la glace libre, une île au milieu du grand', () => {
    for (const graine of [1986, 42, 7]) {
      const etangs = carteDesEtangs(graine);
      expect(etangs.map((e) => e.nom)).toEqual(['petit', 'grand', 'lune']);
      expect(etangs[0].forme.ile).toBeUndefined();
      expect(etangs[1].forme.ile).toBeDefined();
      expect(etangs[2].forme.ile).toBeUndefined();

      const etat = etatDeDepart(graine);
      expect(etat.etoiles).toHaveLength(ETOILES_TOTAL);
      expect(etat.etoiles.filter((s) => s.etang === 0)).toHaveLength(3);
      expect(etat.etoiles.filter((s) => s.etang === 1)).toHaveLength(5);
      expect(etat.etoiles.filter((s) => s.etang === 2)).toHaveLength(5);

      for (const s of etat.etoiles) {
        expect(profondeur(etangs[s.etang].forme, s.x, s.y)).toBeGreaterThanOrEqual(GLISSE.neige + 6);
      }
      // Le départ est bien sur la glace libre du petit étang.
      expect(profondeur(etat.forme, etat.enfant.x, etat.enfant.y)).toBeGreaterThanOrEqual(GLISSE.neige + 6);
    }
  });

  it('on traverse les chenaux dans les deux sens (0 → 1 → 2 → 1 → 0) et les traits restent par étang', () => {
    const e = etatDeDepart(1986);
    const aller = (vers: number) => {
      let change = false;
      for (let pas = 0; pas < 1200; pas++) {
        const dir = directionVersEtang(e.etangIndex, vers);
        const ch = e.etangs[e.etangIndex].chenaux.find((c) => c.cote === dir)!;
        const tx = ch.cote === 'est' ? W - 2 : 2;
        const evs = avancer(e, commanderVers(e, tx, ch.position));
        expect(e.enfant.x).toBeGreaterThan(0);
        expect(e.enfant.x).toBeLessThan(W);
        expect(e.enfant.y).toBeGreaterThan(0);
        expect(e.enfant.y).toBeLessThan(H);
        if (evs.includes('changement-etang') && e.etangIndex === vers) {
          change = true;
          break;
        }
      }
      expect(change).toBe(true);
    };

    aller(1);
    const traitsGrand = e.traitsParEtang[1];
    for (let i = 0; i < 40; i++) avancer(e, pousse(1, 0));
    expect(traitsGrand.some((t) => t > 0)).toBe(true);
    aller(2);
    expect(e.etangsVisites).toEqual([true, true, true]);
    aller(1);
    expect(e.traits).toBe(traitsGrand);
    expect(e.traits.some((t) => t > 0)).toBe(true);
    aller(0);
    expect(e.etangIndex).toBe(0);
  });

  it('un joueur de test ramasse les treize étoiles et finit l’épreuve sur plusieurs graines', () => {
    for (const graine of [1986, 42, 7]) {
      const e = etatDeDepart(graine);
      let vuFini = false;
      for (let pas = 0; pas < 9000 && !vuFini; pas++) {
        const locale = e.etoiles.find((s) => !s.ramassee && s.etang === e.etangIndex);
        let cmd: CommandeDeGlisse;
        if (locale) {
          cmd = commanderVers(e, locale.x, locale.y);
        } else {
          const ailleurs = e.etoiles.find((s) => !s.ramassee)!;
          const dir = directionVersEtang(e.etangIndex, ailleurs.etang);
          const ch = e.etangs[e.etangIndex].chenaux.find((c) => c.cote === dir)!;
          cmd = commanderVers(e, ch.cote === 'est' ? W - 2 : 2, ch.position);
        }
        const evs = avancer(e, cmd);
        if (evs.includes('fini')) vuFini = true;
      }
      expect(e.etoilesRamassees).toBe(ETOILES_TOTAL);
      expect(e.fini).toBe(true);
      expect(vuFini).toBe(true);
    }
  });

  it('la fin réduite se déclenche aussi avec onze étoiles dont toutes celles de la lune', () => {
    const e = etatDeDepart(1986);
    // Ramasser les 3 du petit + 3 du grand (6 au total), puis se placer sur les 5 de la lune.
    let prises = 0;
    for (const s of e.etoiles) {
      if (s.etang < 2 && prises < ETOILES_FIN_LUNE - 5) {
        s.ramassee = true;
        e.etoilesRamassees++;
        prises++;
      }
    }
    expect(e.etoilesRamassees).toBe(6);
    e.etangIndex = 2;
    e.forme = e.etangs[2].forme;
    e.traits = e.traitsParEtang[2];
    const deLune = e.etoiles.filter((s) => s.etang === 2);
    for (let i = 0; i < deLune.length; i++) {
      e.enfant.x = deLune[i].x;
      e.enfant.y = deLune[i].y;
      e.enfant.vx = 0;
      e.enfant.vy = 0;
      const evs = avancer(e, IMMOBILE);
      if (i < deLune.length - 1) expect(e.fini).toBe(false);
      else {
        expect(e.etoilesRamassees).toBe(ETOILES_FIN_LUNE);
        expect(e.fini).toBe(true);
        expect(evs).toContain('fini');
      }
    }
  });

  it('on ne peut être bloqué nulle part : poussé vers la glace libre, l’enfant se libère toujours', () => {
    const e = etatDeDepart(1986);
    const n = { x: 0, y: 0 };
    for (const etang of e.etangs) {
      e.etangIndex = etang.index;
      e.forme = etang.forme;
      e.traits = e.traitsParEtang[etang.index];
      let testes = 0;
      for (let y = 16; y < H - 16; y += 20) {
        for (let x = 16; x < W - 16; x += 20) {
          const p0 = profondeur(etang.forme, x, y, n);
          if (p0 < 0.5) continue;
          testes++;
          e.etangIndex = etang.index;
          e.forme = etang.forme;
          e.traits = e.traitsParEtang[etang.index];
          e.enfant.x = x;
          e.enfant.y = y;
          e.enfant.vx = 0;
          e.enfant.vy = 0;
          e.enfant.dansLaNeige = p0 < e.reglages.neige;
          e.enfant.pirouette = 0;
          // Direction qui rentre vers la glace libre : -n.
          const ix = -n.x;
          const iy = -n.y;
          const l = Math.hypot(ix, iy) || 1;
          let libere = !e.enfant.dansLaNeige;
          let maxDist = 0;
          let maxVit = 0;
          for (let pas = 0; pas < 80; pas++) {
            avancer(e, { x: ix / l, y: iy / l, pirouette: false });
            expect(e.enfant.x).toBeGreaterThan(0);
            expect(e.enfant.x).toBeLessThan(W);
            expect(e.enfant.y).toBeGreaterThan(0);
            expect(e.enfant.y).toBeLessThan(H);
            if (!e.enfant.dansLaNeige) libere = true;
            const d = e.etangIndex !== etang.index ? 999 : Math.hypot(e.enfant.x - x, e.enfant.y - y);
            if (d > maxDist) maxDist = d;
            const v = vitesse(e);
            if (v > maxVit) maxVit = v;
          }
          expect(libere, `${etang.nom} (${x}, ${y}, p0=${p0.toFixed(1)})`).toBe(true);
          expect(maxDist, `${etang.nom} (${x}, ${y})`).toBeGreaterThan(12);
          expect(maxVit, `${etang.nom} (${x}, ${y})`).toBeGreaterThan(10);
        }
      }
      expect(testes).toBeGreaterThan(30);
    }
  });

  it('après deux minutes sans étoile, l’aide discrète s’allume, puis s’éteint à la prise suivante', () => {
    const e = etatDeDepart(1986);
    for (let i = 0; i < DELAI_AIDE - 1; i++) avancer(e, IMMOBILE);
    expect(e.etoileAidee).toBe(-1);
    avancer(e, IMMOBILE);
    expect(e.etoileAidee).toBeGreaterThanOrEqual(0);
    expect(e.etoiles[e.etoileAidee].etang).toBe(0);
    // Ramasser l'étoile aidée éteint l'aide.
    const cible = e.etoiles[e.etoileAidee];
    e.enfant.x = cible.x;
    e.enfant.y = cible.y;
    avancer(e, IMMOBILE);
    expect(e.etoileAidee).toBe(-1);
    expect(e.pasSansEtoile).toBe(0);
  });

  it('les trois étangs se dessinent sous 256 couleurs par ligne et tous opaques, aide comprise', () => {
    const e = etatDeDepart(1986);
    const rendu = new RenduDesEtangs(e);
    const mots = new Uint32Array(W * H);
    const rgba = new Uint8Array(mots.buffer);
    for (let idx = 0; idx < 3; idx++) {
      e.etangIndex = idx;
      e.forme = e.etangs[idx].forme;
      e.traits = e.traitsParEtang[idx];
      e.etoileAidee = e.etoiles.find((s) => s.etang !== idx)!.id;
      rendu.dessiner(mots);
      expect(maxCouleursParLigne(rgba, W, H)).toBeLessThanOrEqual(256);
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) throw new Error(`pixel transparent sur étang ${idx}`);
    }
  });

  it('charge les vraies images (enfant, bords, Peter) et dessine les trois étangs sous 256 couleurs par ligne', () => {
    const sources: Partial<Record<string, ImageEnCouleurs>> = {};
    for (const nom of NOMS_IMAGES_ETANGS) {
      const png = PNG.sync.read(readFileSync(`assets/etangs/${nom}.png`));
      sources[nom] = { l: png.width, h: png.height, px: new Uint32Array(png.data.buffer.slice(png.data.byteOffset, png.data.byteOffset + png.data.byteLength)) };
    }
    const imgs = imagesDesEtangs(sources);
    expect(imgs.enfant).toBeDefined();
    expect(imgs.enfant!.directions).toHaveLength(8);
    expect(imgs.enfant!.pirouette).toHaveLength(4);
    expect(imgs.peter).toBeDefined();
    expect(Object.keys(imgs.bords ?? {})).toHaveLength(NOMS_BORDS.length);

    const e = etatDeDepart(1986);
    const renduImages = new RenduDesEtangs(e, imgs);
    const renduCode = new RenduDesEtangs(e);
    const motsImg = new Uint32Array(W * H);
    const motsCode = new Uint32Array(W * H);
    const rgbaImg = new Uint8Array(motsImg.buffer);

    for (let idx = 0; idx < 3; idx++) {
      e.etangIndex = idx;
      e.forme = e.etangs[idx].forme;
      e.traits = e.traitsParEtang[idx];
      renduImages.dessiner(motsImg);
      renduCode.dessiner(motsCode);
      expect(maxCouleursParLigne(rgbaImg, W, H)).toBeLessThanOrEqual(256);
      for (let i = 3; i < rgbaImg.length; i += 4) if (rgbaImg[i] !== 255) throw new Error(`pixel transparent sur étang ${idx}`);
      let diff = 0;
      for (let i = 0; i < motsImg.length; i++) if (motsImg[i] !== motsCode[i]) diff++;
      expect(diff).toBeGreaterThan(200);
    }
  });
});
