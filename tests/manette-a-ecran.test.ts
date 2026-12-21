import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { afterEach, describe, expect, it } from 'vitest';
import { H, W } from '../src/config';
import { BANDE_MIN, RESERVE_BAS, choisirLeCadre, zoomDuJeu } from '../src/core/cadre';
import { pollPads } from '../src/input/gamepad';
import {
  A_FOND_HUIT,
  DISPOSITIONS,
  type Disposition,
  type Rect,
  type Places,
  type Reglage,
  TAILLE_MAX,
  TAILLE_MIN,
  appliquerLeReglage,
  lireLaCroix,
  reglageDe,
  reglageValable,
  relireLesReglages,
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
    // La tablette couchée : l'image garde sa taille et laisse la place dessous ; rien ne couvre le jeu.
    expect(choisirLeCadre(1024, 768, 2, true).place).toBe('dessous');
    expect(choisirLeCadre(360, 780, 3, true).place).toBe('dessous');
    for (const [nom, vw, vh, dpr] of ECRANS) {
      const c = choisirLeCadre(vw, vh, dpr, true);
      const j = imageDuJeu(vw, vh, dpr);
      if (vw > vh) expect(c.zoom, nom).toBe(choisirLeCadre(vw, vh, dpr, false).zoom);
      if (c.place === 'bandes') expect(j.x, nom).toBeGreaterThanOrEqual(BANDE_MIN - 0.01);
      else if (c.place === 'dessous') expect(vh - (j.y + j.h), nom).toBeGreaterThanOrEqual(RESERVE_BAS - 1);
    }
  });

  it('sur un écran couché, l’image ne rapetisse pas : bandes, dessous ou par-dessus', () => {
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
        // La ville, par-dessus le jeu : pas de manette, son cadre de bois en sert.
        if (d.parDessus === false && choisirLeCadre(vw, vh, dpr, true).place === 'par-dessus') {
          expect(p, `${nom}, ${epreuve}`).toBeNull();
          continue;
        }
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
        // Le flocon du réglage : dans la fenêtre, sur aucune commande ni sur la zone du pouce.
        const f = p.poignee;
        expect(f.x >= 0 && f.y >= 0 && f.x + f.l <= vw + 0.01 && f.y + f.h <= vh + 0.01, `${ici} (flocon)`).toBe(true);
        for (const r of [...toutes, z]) expect(seCroisent(f, r), `${ici} (flocon)`).toBe(false);
        // Le bouton pause : dans la fenêtre, sur aucune commande, ni sur la zone du pouce, ni sur le flocon.
        const pa = p.pause;
        expect(pa.x >= 0 && pa.y >= 0 && pa.x + pa.l <= vw + 0.01 && pa.y + pa.h <= vh + 0.01, `${ici} (pause)`).toBe(true);
        for (const r of [...toutes, z, f]) expect(seCroisent(pa, r), `${ici} (pause)`).toBe(false);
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

  it('le Xiaomi 12 Pro couché : les commandes dans les bandes, l’image à 100 %', () => {
    const c = choisirLeCadre(915, 411, 3.5, true);
    expect(c.place).toBe('bandes');
    expect(c.zoom).toBe(choisirLeCadre(915, 411, 3.5, false).zoom);
    const jeu = imageDuJeu(915, 411, 3.5);
    for (const d of Object.values(DISPOSITIONS) as Disposition[]) {
      const p = placerLesCommandes(915, 411, 3.5, jeu, d);
      expect(p?.place).toBe('bandes');
      for (const r of [p!.croix, ...p!.boutons]) expect(seCroisent(r, jeu)).toBe(false);
    }
  });

  it('un téléphone 16/9 couché : par-dessus, hors de la zone à ne pas couvrir, l’image à sa taille la plus grande', () => {
    const c = choisirLeCadre(640, 360, 3, true);
    expect(c.place).toBe('par-dessus');
    expect(c.zoom).toBe(choisirLeCadre(640, 360, 3, false).zoom);
    const jeu = imageDuJeu(640, 360, 3);
    for (const d of [DISPOSITIONS.route, DISPOSITIONS.plaine, DISPOSITIONS.etangs] as Disposition[]) {
      const p = placerLesCommandes(640, 360, 3, jeu, d);
      expect(p?.place).toBe('par-dessus');
      const libre = zoneLibreAEcran(jeu, d)!;
      for (const r of [p!.croix, ...p!.boutons]) expect(seCroisent(r, libre)).toBe(false);
      // La croix en bas à gauche, les boutons en bas à droite.
      expect(p!.croix.x + p!.croix.l).toBeLessThan(320);
      for (const b of p!.boutons) expect(b.x).toBeGreaterThan(320);
    }
  });

  it('la tablette couchée : la manette dessous, l’image à sa taille, rien sur le jeu', () => {
    const jeu = imageDuJeu(1024, 768, 2);
    expect(jeu.l).toBe(W * choisirLeCadre(1024, 768, 2, false).zoom);
    for (const d of Object.values(DISPOSITIONS) as Disposition[]) {
      const p = placerLesCommandes(1024, 768, 2, jeu, d);
      expect(p?.place).toBe('dessous');
      for (const r of [p!.croix, ...p!.boutons]) expect(r.y).toBeGreaterThanOrEqual(jeu.y + jeu.h);
    }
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
    lireLaCroix('huit', 0.1, 0, s);
    expect(s).toEqual({ x: 0, y: 0 });
  });

  it('à huit, le pouce posé sur n’importe quelle flèche de l’image va à fond (la flèche du haut aussi)', () => {
    // Les flèches bleues de la croix dessinée (assets/manette/croix.png), où le pouce les voit.
    const img = PNG.sync.read(readFileSync('assets/manette/croix.png'));
    const c = (img.width - 1) / 2;
    const rayon = img.width / 2;
    let fleches = 0;
    for (let y = 0; y < img.height; y++) {
      for (let x = 0; x < img.width; x++) {
        const i = (y * img.width + x) * 4;
        const [r, g, b, a] = [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
        if (!a || b <= r + 40 || b <= g + 20) continue;
        fleches++;
        lireLaCroix('huit', (x - c) / rayon, (y - c) / rayon, s);
        expect(Math.hypot(s.x, s.y)).toBeCloseTo(1, 5);
      }
    }
    expect(fleches).toBeGreaterThan(100);
    expect(A_FOND_HUIT).toBeLessThan(0.31);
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

describe('le réglage du joueur', () => {
  const toutes = (p: Places) => [p.croix, ...p.boutons];
  const dedans = (r: Rect, vw: number, vh: number) => r.x >= -0.01 && r.y >= -0.01 && r.x + r.l <= vw + 0.01 && r.y + r.h <= vh + 0.01;

  it('sans rien changer, les commandes restent où elles sont', () => {
    const jeu = imageDuJeu(915, 411, 3.5);
    const p = placerLesCommandes(915, 411, 3.5, jeu, DISPOSITIONS.route)!;
    const q = appliquerLeReglage(p, reglageDe(p, 915, 411), 915, 411, 3.5);
    toutes(q).forEach((r, i) => {
      expect(r.x).toBeCloseTo(toutes(p)[i].x, 3);
      expect(r.y).toBeCloseTo(toutes(p)[i].y, 3);
      expect(r.l).toBeCloseTo(toutes(p)[i].l, 3);
    });
  });

  it('déplacées et agrandies, elles vont où le doigt les a mises, à la taille voulue, entre 0,75 et 1,5 fois', () => {
    const jeu = imageDuJeu(640, 360, 3);
    const p = placerLesCommandes(640, 360, 3, jeu, DISPOSITIONS.plaine)!;
    const r = reglageDe(p, 640, 360, 1.25);
    r.centres[0] = { x: 0.2, y: 0.5 };
    const q = appliquerLeReglage(p, r, 640, 360, 3);
    expect(q.croix.x + q.croix.l / 2).toBeCloseTo(128, 0);
    // Plus grande, à des pixels réels entiers près.
    expect(q.croix.l).toBeGreaterThan(p.croix.l * 1.1);
    expect(q.croix.l).toBeLessThan(p.croix.l * 1.4);
    const geante = appliquerLeReglage(p, { ...r, taille: 9 }, 640, 360, 3);
    expect(geante.croix.l).toBeLessThanOrEqual(p.croix.l * TAILLE_MAX + 0.01);
    const minuscule = appliquerLeReglage(p, { ...r, taille: 0.1 }, 640, 360, 3);
    expect(minuscule.croix.l).toBeGreaterThanOrEqual(p.croix.l * TAILLE_MIN - 1);
  });

  it('posées l’une sur l’autre, elles s’écartent, sans sortir de la fenêtre', () => {
    const jeu = imageDuJeu(640, 360, 3);
    const p = placerLesCommandes(640, 360, 3, jeu, DISPOSITIONS.route)!;
    const r: Reglage = { taille: 1.5, centres: toutes(p).map(() => ({ x: 0.98, y: 0.98 })) };
    const q = appliquerLeReglage(p, r, 640, 360, 3);
    const t = toutes(q);
    for (const [i, a] of t.entries()) {
      expect(dedans(a, 640, 360)).toBe(true);
      for (const b of t.slice(i + 1)) expect(seCroisent(a, b)).toBe(false);
      if (i > 0) expect(seCroisent(q.zoneCroix, a)).toBe(false);
    }
  });

  it('un réglage gardé sur un grand écran, relu sur un petit : tout dans la fenêtre, rien ne se chevauche', () => {
    for (const d of Object.values(DISPOSITIONS) as Disposition[]) {
      const grand = placerLesCommandes(1280, 800, 1, imageDuJeu(1280, 800, 1), d)!;
      const r = reglageDe(grand, 1280, 800, TAILLE_MAX);
      r.centres = r.centres.map((_, i) => ({ x: i === 0 ? 0.03 : 0.97, y: 0.97 - i * 0.02 }));
      const garde = relireLesReglages(JSON.stringify({ route: { bandes: r } })).route?.bandes;
      expect(garde).toBeTruthy();
      for (const [vw, vh, dpr] of [
        [640, 360, 3],
        [915, 411, 3.5],
        [360, 780, 3],
      ] as const) {
        const petit = placerLesCommandes(vw, vh, dpr, imageDuJeu(vw, vh, dpr), d);
        if (!petit) continue;
        const q = appliquerLeReglage(petit, garde!, vw, vh, dpr);
        const t = toutes(q);
        for (const [i, a] of t.entries()) {
          expect(dedans(a, vw, vh), `${vw}×${vh}`).toBe(true);
          for (const b of t.slice(i + 1)) expect(seCroisent(a, b), `${vw}×${vh}`).toBe(false);
        }
        expect(dedans(q.zoneCroix, vw, vh)).toBe(true);
        expect(dedans(q.poignee, vw, vh)).toBe(true);
      }
    }
  });

  it('une mémoire abîmée est ignorée, sans rien casser', () => {
    expect(relireLesReglages(null)).toEqual({});
    expect(relireLesReglages('pas du json')).toEqual({});
    expect(relireLesReglages('[1,2]')).toEqual({});
    expect(relireLesReglages('{"route":{"bandes":{"taille":"grand","centres":[]}}}')).toEqual({});
    expect(relireLesReglages('{"route":{"bandes":{"taille":1,"centres":[{"x":0.5,"y":null}]}}}')).toEqual({});
    const lu = relireLesReglages('{"route":{"bandes":{"taille":7,"centres":[{"x":2,"y":-1}]},"dessous":3},"plaine":null}');
    expect(lu).toEqual({ route: { bandes: { taille: TAILLE_MAX, centres: [{ x: 1, y: 0 }] } } });
    // Le mauvais nombre de commandes : la pose de départ.
    const jeu = imageDuJeu(915, 411, 3.5);
    const p = placerLesCommandes(915, 411, 3.5, jeu, DISPOSITIONS.route)!;
    expect(appliquerLeReglage(p, lu.route!.bandes!, 915, 411, 3.5)).toBe(p);
    expect(reglageValable({ taille: 1, centres: [{ x: 0.1, y: 0.1 }] }, 2)).toBeNull();
  });
});
