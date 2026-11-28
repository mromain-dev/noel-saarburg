import type { Rgb } from '../gfx/copper';
import { bayer, rgb } from '../gfx/palette';

/**
 * Le moteur d'animation vectoriel, à la manière des jeux d'aventure Amiga des années 90 :
 * les décors sont des images (bitmaps, en parallaxe), les parties animées sont des polygones en aplats
 * et des traits, recalculés à chaque image. Un personnage est un pantin : des pièces articulées,
 * chacune tournée d'un angle autour de son attache. Les angles suivent des clés d'animation.
 * Sans Phaser : les tests dessinent les images.
 */

export type Point = readonly [number, number];

/** Pose un pixel de couleur dans l'image d'écran (hors écran : rien). */
export type Poser = (x: number, y: number, c: Rgb) => void;

/** Un poseur pour un tampon RGBA de `largeur` × `hauteur`. */
export function poseur(sortie: Uint8ClampedArray | Uint8Array, largeur: number, hauteur: number): Poser {
  return (x, y, c) => {
    if (x < 0 || x >= largeur || y < 0 || y >= hauteur) return;
    const o = (y * largeur + x) * 4;
    sortie[o] = c[0];
    sortie[o + 1] = c[1];
    sortie[o + 2] = c[2];
    sortie[o + 3] = 255;
  };
}

/** Un repère : une transformation affine (x' = a x + c y + e ; y' = b x + d y + f). */
export interface Repere {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

export const IDENTITE: Repere = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Le repère `r` suivi de `s` : on applique d'abord s, puis r (s est posé dans r). */
export function composer(r: Repere, s: Repere): Repere {
  return {
    a: r.a * s.a + r.c * s.b,
    b: r.b * s.a + r.d * s.b,
    c: r.a * s.c + r.c * s.d,
    d: r.b * s.c + r.d * s.d,
    e: r.a * s.e + r.c * s.f + r.e,
    f: r.b * s.e + r.d * s.f + r.f,
  };
}

export const deplacer = (x: number, y: number): Repere => ({ a: 1, b: 0, c: 0, d: 1, e: x, f: y });
export const echelle = (sx: number, sy = sx): Repere => ({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 });
/** Rotation en degrés, dans le sens des aiguilles d'une montre à l'écran (l'axe y descend). */
export function tourner(degres: number): Repere {
  const r = (degres * Math.PI) / 180;
  const co = Math.cos(r);
  const si = Math.sin(r);
  return { a: co, b: si, c: -si, d: co, e: 0, f: 0 };
}

/** Raccourci : un repère placé en (x, y), tourné, agrandi, retourné (miroir) si `miroir`. */
export function repere(x: number, y: number, degres = 0, taille = 1, miroir = false): Repere {
  return composer(composer(deplacer(x, y), tourner(degres)), echelle(miroir ? -taille : taille, taille));
}

export function appliquer(r: Repere, p: Point): Point {
  return [r.a * p[0] + r.c * p[1] + r.e, r.b * p[0] + r.d * p[1] + r.f];
}

/**
 * Remplit un polygone, ligne par ligne (règle pair-impair), comme le blitter de l'Amiga.
 * Un pixel est rempli si son centre est dans le polygone. `trame` : deux couleurs mêlées en tramage
 * (part de la seconde, de 0 à 1) pour un modelé sans nouvelle couleur.
 */
export function remplir(points: readonly Point[], poser: Poser, couleur: Rgb, trame?: { couleur: Rgb; part: number }): void {
  if (points.length < 3) return;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const p of points) {
    yMin = Math.min(yMin, p[1]);
    yMax = Math.max(yMax, p[1]);
  }
  const xs: number[] = [];
  for (let y = Math.ceil(yMin - 0.5); y <= Math.floor(yMax - 0.5); y++) {
    const yc = y + 0.5;
    xs.length = 0;
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= yc && y2 > yc) || (y2 <= yc && y1 > yc)) xs.push(x1 + ((yc - y1) / (y2 - y1)) * (x2 - x1));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) {
        poser(x, y, trame && bayer(x, y) < trame.part ? trame.couleur : couleur);
      }
    }
  }
}

/** Les points d'une ellipse (un cercle si ry est omis), en n côtés. */
export function ellipse(cx: number, cy: number, rx: number, ry = rx, n = 16, debut = 0, fin = 360): Point[] {
  const pts: Point[] = [];
  const complet = fin - debut >= 360;
  const cotes = complet ? n : n + 1;
  for (let i = 0; i < cotes; i++) {
    const a = ((debut + ((fin - debut) * i) / n) * Math.PI) / 180;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}

/** Une forme en aplat : un polygone et sa couleur, avec au besoin une seconde couleur en tramage. */
export interface Forme {
  couleur: string;
  points: readonly Point[];
  trame?: { couleur: string; part: number };
}

const teintes = new Map<string, Rgb>();
/** La teinte d'une couleur #rrggbb, gardée en mémoire (les formes sont redessinées à chaque image). */
export function teinte(hex: string): Rgb {
  let t = teintes.get(hex);
  if (!t) {
    t = rgb(hex);
    teintes.set(hex, t);
  }
  return t;
}

/** Dessine des formes dans un repère. `teindre` change les couleurs (la nuit, un fondu) sans toucher aux formes. */
export function dessinerFormes(formes: readonly Forme[], r: Repere, poser: Poser, teindre: (hex: string) => Rgb = teinte): void {
  for (const f of formes) {
    remplir(
      f.points.map((p) => appliquer(r, p)),
      poser,
      teindre(f.couleur),
      f.trame ? { couleur: teindre(f.trame.couleur), part: f.trame.part } : undefined,
    );
  }
}

/** Un trait : une ligne brisée, d'un pixel ou deux de large, qui peut se tracer peu à peu (un dessin, une écriture). */
export interface Trait {
  couleur: string;
  points: readonly Point[];
  epaisseur?: 1 | 2;
}

/** La longueur d'une ligne brisée. */
export function longueur(points: readonly Point[]): number {
  let l = 0;
  for (let i = 1; i < points.length; i++) l += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return l;
}

/** La longueur totale de plusieurs traits. */
export function longueurDesTraits(traits: readonly Trait[]): number {
  return traits.reduce((s, t) => s + longueur(t.points), 0);
}

/**
 * Trace des traits dans l'ordre, jusqu'à `part` (0 à 1) de leur longueur totale : la main qui dessine.
 * `crayon` (0 à 1) laisse des trous dans le trait, comme un crayon de couleur sur du papier (1 : trait plein).
 */
export function tracer(traits: readonly Trait[], part: number, r: Repere, poser: Poser, crayon = 1, teindre: (hex: string) => Rgb = teinte): void {
  if (part <= 0) return;
  let reste = part >= 1 ? Infinity : part * longueurDesTraits(traits);
  for (const trait of traits) {
    if (reste <= 0) return;
    const c = teindre(trait.couleur);
    const pts = trait.points.map((p) => appliquer(r, p));
    const echelleDuRepere = Math.hypot(r.a, r.b);
    const pose = (x: number, y: number) => {
      const xi = Math.round(x);
      const yi = Math.round(y);
      if (crayon < 1 && bayer(xi, yi) >= crayon) return;
      poser(xi, yi, c);
      if (trait.epaisseur === 2) poser(xi + 1, yi, c);
    };
    if (pts.length === 1) pose(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length && reste > 0; i++) {
      const [x1, y1] = pts[i - 1];
      const [x2, y2] = pts[i];
      const l = Math.hypot(x2 - x1, y2 - y1);
      const lDansLeDessin = l / (echelleDuRepere || 1);
      const u = Math.min(1, reste / (lDansLeDessin || 1));
      reste -= lDansLeDessin;
      const n = Math.max(1, Math.ceil(l * u * 2));
      for (let k = 0; k <= n; k++) pose(x1 + ((x2 - x1) * u * k) / n, y1 + ((y2 - y1) * u * k) / n);
    }
  }
}

/**
 * Une pièce d'un pantin : ses formes, dessinées autour de son attache (l'origine de la pièce),
 * et ses pièces filles, accrochées en un point de la pièce. Une fille `derriere` passe sous sa mère (le bras du fond).
 */
export interface Piece {
  nom: string;
  /** Où la pièce s'accroche à sa mère, dans le repère de la mère. */
  attache: Point;
  formes: readonly Forme[];
  enfants?: readonly Piece[];
  derriere?: boolean;
}

/** L'angle de chaque pièce, en degrés (0 : la pose de repos dessinée), et le décalage de la pièce racine. */
export type Angles = Readonly<Record<string, number>>;

/** Le repère de chaque pièce du pantin, pour des angles donnés (pour accrocher un objet à une main, par exemple). */
export function reperesDuPantin(racine: Piece, angles: Angles, r: Repere): Map<string, Repere> {
  const reperes = new Map<string, Repere>();
  const visiter = (p: Piece, mere: Repere) => {
    const ici = composer(composer(mere, deplacer(p.attache[0], p.attache[1])), tourner(angles[p.nom] ?? 0));
    reperes.set(p.nom, ici);
    for (const e of p.enfants ?? []) visiter(e, ici);
  };
  visiter(racine, r);
  return reperes;
}

/** Dessine le pantin : chaque pièce, puis ses filles, celles de derrière d'abord. */
export function dessinerPantin(racine: Piece, angles: Angles, r: Repere, poser: Poser, teindre: (hex: string) => Rgb = teinte): void {
  const reperes = reperesDuPantin(racine, angles, r);
  const visiter = (p: Piece) => {
    for (const e of p.enfants ?? []) if (e.derriere) visiter(e);
    dessinerFormes(p.formes, reperes.get(p.nom)!, poser, teindre);
    for (const e of p.enfants ?? []) if (!e.derriere) visiter(e);
  };
  visiter(racine);
}

/** Des clés d'animation : [temps, valeur], dans l'ordre des temps. */
export type Cles = readonly (readonly [number, number])[];

const adoucir = (u: number) => u * u * (3 - 2 * u);

/** La valeur au temps t, entre les deux clés qui l'entourent, avec un départ et une arrivée en douceur. */
export function aCle(cles: Cles, t: number, douceur = true): number {
  if (cles.length === 0) return 0;
  if (t <= cles[0][0]) return cles[0][1];
  for (let i = 1; i < cles.length; i++) {
    const [t1, v1] = cles[i];
    if (t < t1) {
      const [t0, v0] = cles[i - 1];
      const u = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * (douceur ? adoucir(u) : u);
    }
  }
  return cles[cles.length - 1][1];
}

/** Les angles de toutes les pièces au temps t, d'après leurs clés. */
export function anglesAuTemps(cles: Readonly<Record<string, Cles>>, t: number): Record<string, number> {
  const angles: Record<string, number> = {};
  for (const [nom, c] of Object.entries(cles)) angles[nom] = aCle(c, t);
  return angles;
}

/** Un plan du montage : son nom et sa durée, en secondes. */
export interface PlanDuMontage<N extends string = string> {
  nom: N;
  duree: number;
}

/** Le plan qui passe au temps t, et le temps depuis son début. Après le dernier plan : le dernier, figé à sa fin. */
export function planAuTemps<N extends string>(plans: readonly PlanDuMontage<N>[], t: number): { nom: N; index: number; debut: number; t: number } {
  let debut = 0;
  for (let i = 0; i < plans.length; i++) {
    if (t < debut + plans[i].duree || i === plans.length - 1) return { nom: plans[i].nom, index: i, debut, t: Math.min(t - debut, plans[i].duree) };
    debut += plans[i].duree;
  }
  throw new Error('Montage vide.');
}

/** Le début de chaque plan, en secondes. */
export function debutsDesPlans<N extends string>(plans: readonly PlanDuMontage<N>[]): Record<N, number> {
  const debuts = {} as Record<N, number>;
  let t = 0;
  for (const p of plans) {
    debuts[p.nom] = t;
    t += p.duree;
  }
  return debuts;
}
