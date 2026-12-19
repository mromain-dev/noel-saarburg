import { afterEach, describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { BANDE_MIN, RESERVE_BAS, choisirLeCadre, zoomDuJeu } from '../src/core/cadre';
import { pollPads } from '../src/input/gamepad';
import {
  DISPOSITIONS,
  type Disposition,
  type Rect,
  lireLaCroix,
  manetteVirtuelle,
  montrerLaManette,
  placerLesCommandes,
  poserLeStick,
  surUneVraieManette,
  tenirLeBouton,
  toutLacher,
  uneVraieManetteSert,
  zoneLibreAEcran,
} from '../src/input/manetteAEcran';

/** Des écrans qu'on rencontre : téléphones couchés et debout, tablettes, ordinateurs. */
const ECRANS: readonly [string, number, number, number][] = [
  ['Xiaomi 12 Pro couché', 915, 411, 3.5],
  ['téléphone couché', 800, 360, 3],
  ['téléphone couché, étroit', 640, 360, 3],
  ['grand téléphone couché', 915, 412, 2.625],
  ['téléphone debout', 360, 780, 3],
  ['petit téléphone debout', 320, 568, 2],
  ['tablette couchée', 1024, 768, 2],
  ['tablette debout', 768, 1024, 2],
  ['ordinateur', 1280, 800, 1],
  ['grand écran', 1920, 1080, 1],
];

/** L'image du jeu centrée dans sa place, comme Phaser la pose. */
function imageDuJeu(vw: number, vh: number, dpr: number): Rect {
  const c = choisirLeCadre(vw, vh, dpr, true);
  const l = W * c.zoom;
  const h = H * c.zoom;
  return { x: (vw - l) / 2, y: (c.hauteur - h) / 2, l, h };
}

const seCroisent = (a: Rect, b: Rect) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;

describe('le cadre', () => {
  it('sans manette à l’écran, l’image prend toute la place, agrandie par un nombre entier de pixels réels', () => {
    for (const [, vw, vh, dpr] of ECRANS) {
      const c = choisirLeCadre(vw, vh, dpr, false);
      expect(c).toEqual({ zoom: zoomDuJeu(vw, vh, dpr), place: null, hauteur: vh });
      if (c.zoom * dpr >= 2) expect(Number.isInteger(Math.round(c.zoom * dpr * 1e6) / 1e6)).toBe(true);
    }
  });

  it('choisit tout seul bandes, par-dessus ou dessous sans jamais rapetisser l’image couché', () => {
    expect(choisirLeCadre(915, 411, 3.5, true).place).toBe('bandes');
    expect(choisirLeCadre(800, 360, 3, true).place).toBe('par-dessus');
    expect(choisirLeCadre(640, 360, 3, true).place).toBe('par-dessus');
    expect(choisirLeCadre(1024, 768, 2, true).place).toBe('par-dessus');
    expect(choisirLeCadre(360, 780, 3, true).place).toBe('dessous');
    for (const [nom, vw, vh, dpr] of ECRANS) {
      const c = choisirLeCadre(vw, vh, dpr, true);
      const j = imageDuJeu(vw, vh, dpr);
      if (vw > vh) expect(c.zoom, nom).toBe(choisirLeCadre(vw, vh, dpr, false).zoom);
      if (c.place === 'bandes') expect(j.x, nom).toBeGreaterThanOrEqual(BANDE_MIN - 0.01);
      else if (c.place === 'dessous') expect(vh - (j.y + j.h), nom).toBeGreaterThanOrEqual(RESERVE_BAS - 1);
    }
  });

  it('sur un téléphone couché, l’image ne rapetisse pas : bandes ou par-dessus', () => {
    for (const [vw, vh, dpr] of [
      [915, 411, 3.5],
      [800, 360, 3],
      [640, 360, 3],
      [1024, 768, 2],
    ] as const) {
      expect(choisirLeCadre(vw, vh, dpr, true).zoom).toBe(choisirLeCadre(vw, vh, dpr, false).zoom);
    }
  });
});

describe('la place des commandes', () => {
  it('dans chaque épreuve et sur chaque écran : dans la fenêtre, hors de la zone libre, sans se chevaucher', () => {
    for (const [nom, vw, vh, dpr] of ECRANS) {
      const jeu = imageDuJeu(vw, vh, dpr);
      for (const [epreuve, d] of Object.entries(DISPOSITIONS) as [string, Disposition][]) {
        const p = placerLesCommandes(vw, vh, dpr, jeu, d);
        expect(p, `${nom}, ${epreuve}`).not.toBeNull();
        if (!p) continue;
        const toutes = [p.croix, ...p.boutons];
        const libre = p.place === 'par-dessus' ? zoneLibreAEcran(jeu, d) : null;
        expect(p.boutons).toHaveLength(d.boutons.length);
        for (const [i, r] of toutes.entries()) {
          const ici = `${nom}, ${epreuve}, commande ${i}`;
          expect(r.x, ici).toBeGreaterThanOrEqual(0);
          expect(r.y, ici).toBeGreaterThanOrEqual(0);
          expect(r.x + r.l, ici).toBeLessThanOrEqual(vw + 0.01);
          expect(r.y + r.h, ici).toBeLessThanOrEqual(vh + 0.01);
          if (p.place !== 'par-dessus') expect(seCroisent(r, jeu), ici).toBe(false);
          if (libre) expect(seCroisent(r, libre), `${ici} (zone libre)`).toBe(false);
          for (const autre of toutes.slice(i + 1)) expect(seCroisent(r, autre), ici).toBe(false);
        }
        // La zone du pouce : autour de la croix, hors des boutons, dans la fenêtre.
        const z = p.zoneCroix;
        const ici = `${nom}, ${epreuve}, zone de la croix`;
        expect(z.x <= p.croix.x + 0.01 && z.y <= p.croix.y + 0.01 && z.x + z.l >= p.croix.x + p.croix.l - 0.01 && z.y + z.h >= p.croix.y + p.croix.h - 0.01, ici).toBe(true);
        expect(z.x >= 0 && z.y >= 0 && z.x + z.l <= vw + 0.01 && z.y + z.h <= vh + 0.01, ici).toBe(true);
        if (p.place !== 'par-dessus') expect(seCroisent(z, jeu), ici).toBe(false);
        for (const b of p.boutons) expect(seCroisent(z, b), ici).toBe(false);
        // La croix, au moins aussi agrandie que les boutons.
        expect(p.echelleCroix, ici).toBeGreaterThanOrEqual(p.echelle);
        // Assez gros pour un pouce : la croix fait 70 pixels CSS au moins, un bouton 36.
        expect(Math.min(p.croix.l, p.croix.h) >= 45 && p.croix.l >= 70, `${nom}, ${epreuve}`).toBe(true);
        expect(24 * p.echelle, `${nom}, ${epreuve}`).toBeGreaterThanOrEqual(36);
        // Des pixels nets : l'échelle tombe sur des pixels réels entiers.
        expect(Math.abs(p.echelle * dpr - Math.round(p.echelle * dpr)), nom).toBeLessThan(1e-6);
      }
    }
  });

  it('couché, la croix est à gauche de l’image et les boutons à droite, le principal en bas', () => {
    const jeu = imageDuJeu(915, 411, 3.5);
    const p = placerLesCommandes(915, 411, 3.5, jeu, DISPOSITIONS.route);
    expect(p).not.toBeNull();
    if (!p) return;
    expect(p.place).toBe('bandes');
    expect(p.croix.x + p.croix.l).toBeLessThanOrEqual(jeu.x);
    for (const b of p.boutons) expect(b.x).toBeGreaterThanOrEqual(jeu.x + jeu.l);
    expect(p.boutons[0].y).toBeGreaterThan(p.boutons[1].y);
  });

  it('pas de place du tout : rien', () => {
    expect(placerLesCommandes(W, H, 1, { x: 0, y: 0, l: W, h: H }, DISPOSITIONS.plaine)).not.toBeNull();
    expect(placerLesCommandes(100, 100, 1, { x: 0, y: 0, l: 100, h: 100 }, DISPOSITIONS.plaine)).toBeNull();
  });

  it('debout, la manette passe dessous, là où le cadre lui a gardé la place', () => {
    const jeu = imageDuJeu(360, 780, 3);
    expect(choisirLeCadre(360, 780, 3, true).place).toBe('dessous');
    for (const d of Object.values(DISPOSITIONS) as Disposition[]) {
      const p = placerLesCommandes(360, 780, 3, jeu, d);
      expect(p).not.toBeNull();
      if (!p) continue;
      expect(p.place).toBe('dessous');
      for (const r of [p.croix, ...p.boutons]) {
        expect(r.y).toBeGreaterThanOrEqual(jeu.y + jeu.h);
        expect(r.y + r.h).toBeLessThanOrEqual(780 + 0.01);
      }
    }
  });

  it('trop peu de place : rien, plutôt qu’une manette qui déborde de la fenêtre', () => {
    const p = placerLesCommandes(400, 140, 1, { x: 100, y: 0, l: 200, h: 70 }, DISPOSITIONS.plaine);
    if (p) for (const r of [p.croix, ...p.boutons]) expect(r.y + r.h).toBeLessThanOrEqual(140);
    expect(placerLesCommandes(400, 140, 1, { x: 100, y: 0, l: 200, h: 70 }, DISPOSITIONS.ville)).toBeNull();
  });
});

describe('la croix', () => {
  const s = { x: 0, y: 0 };
  it('à quatre directions, une seule à la fois ; au centre, rien', () => {
    lireLaCroix('quatre', 0.6, -0.4, s);
    expect(s).toEqual({ x: 1, y: 0 });
    lireLaCroix('quatre', 0.2, -0.7, s);
    expect(s).toEqual({ x: 0, y: -1 });
    lireLaCroix('quatre', 0.1, 0.1, s);
    expect(s).toEqual({ x: 0, y: 0 });
  });

  it('à huit, en continu comme un stick, sans dépasser 1', () => {
    lireLaCroix('huit', 0.5, 0.5, s);
    expect(s.x).toBeCloseTo(s.y);
    expect(s.x).toBeGreaterThan(0.5);
    lireLaCroix('huit', 3, 0, s);
    expect(s).toEqual({ x: 1, y: 0 });
    lireLaCroix('huit', 0.2, 0, s);
    expect(s).toEqual({ x: 0, y: 0 });
  });

  it('horizontale : le milieu de la flèche suffit à marcher ; plus loin, le volant tourne à fond', () => {
    lireLaCroix('horizontale', 0.5, 0.9, s);
    expect(s.x).toBeGreaterThan(0.5);
    expect(s.y).toBe(0);
    lireLaCroix('horizontale', -0.8, 0, s);
    expect(s.x).toBe(-1);
    lireLaCroix('horizontale', 0.25, 0, s);
    expect(s.x).toBeGreaterThan(0);
    expect(s.x).toBeLessThan(0.5);
  });
});

describe('la manette à l’écran, lue comme une vraie', () => {
  afterEach(() => {
    toutLacher();
    montrerLaManette(false);
    surUneVraieManette(null);
  });

  it('cachée, elle ne compte pas', () => {
    tenirLeBouton('south', true);
    expect(manetteVirtuelle()).toBeNull();
    expect(pollPads().south).toBe(false);
  });

  it('montrée, ses boutons et sa croix arrivent dans pollPads(), toujours dans le même objet', () => {
    montrerLaManette(true);
    const a = pollPads();
    expect(a.south).toBe(false);
    tenirLeBouton('south', true);
    poserLeStick('horizontale', -0.9);
    const b = pollPads();
    expect(b).toBe(a);
    expect(b.south).toBe(true);
    expect(b.x).toBe(-1);
    expect(b.left).toBe(true);
    tenirLeBouton('down', true);
    expect(pollPads().down).toBe(true);
    poserLeStick('horizontale', null);
    tenirLeBouton('south', false);
    expect(pollPads().x).toBe(0);
    expect(pollPads().south).toBe(false);
  });

  it('en se cachant, elle lâche tout', () => {
    montrerLaManette(true);
    tenirLeBouton('west', true);
    montrerLaManette(false);
    montrerLaManette(true);
    expect(pollPads().west).toBe(false);
  });

  it('une vraie manette qui sert prévient la page, qui la cache', () => {
    let prevenue = 0;
    surUneVraieManette(() => prevenue++);
    uneVraieManetteSert();
    expect(prevenue).toBe(1);
  });
});
