/**
 * Ce qui bouge dans les gros plans des habitants, par cycle de couleurs (src/gfx/cycle.ts), comme sur l'Amiga :
 * le feu brûle, l'eau coule. Sans Phaser, testé.
 *
 *   le fondeur   : les flammes de la forge montent ; la lueur du feu tremble sur le fond du foyer et sur les briques ;
 *   le veilleur  : la flamme de la lanterne monte, sa lueur danse sur la cape ; la cascade tombe ; la rivière coule sous le pont ;
 *   la marchande : les flammes du réchaud et les braises du gril clignotent chacune à son heure ; la vapeur monte.
 *
 * Les pixels animés se reconnaissent à leur famille de teintes (un orange vif, un bleu clair), dans une zone relevée
 * sur l'image. Les rampes sont prises dans la palette du gros plan lui-même : l'écran ne gagne aucune couleur.
 */

import type { Cycle, ImageIndexee } from '../gfx/cycle';
import { numeroterTaches } from '../gfx/cycle';
import { rgb } from '../gfx/palette';
import { bruit } from '../ouverture/givre';
import type { Habitant } from './carte';

/** Un rectangle de l'image du gros plan (320 × 160). */
export interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Les zones animées, relevées sur les gros plans (assets/ville/gros-plan-*.png). */
export const ZONES = {
  fondeur: {
    /** L'intérieur du foyer de la forge, à droite (image encore en 320 × 160). */
    flammes: { x: 289, y: 72, w: 31, h: 49 },
    /** Les briques et le rebord éclairés autour du foyer. */
    lueur: { x: 279, y: 70, w: 41, h: 66 },
  },
  veilleur: {
    /** Le cœur de la flamme, dans la lanterne (456 × 160). */
    flamme: { x: 266, y: 105, w: 25, h: 36 },
    /** La lanterne et sa lueur sur la cape, sous la main. */
    lueur: { x: 240, y: 92, w: 60, h: 68 },
    /** La cascade, derrière son épaule. */
    cascade: { x: 302, y: 68, w: 34, h: 62 },
    /** La rivière, sous l'arche du pont. */
    riviere: { x: 100, y: 108, w: 42, h: 52 },
  },
  marchande: {
    /** Les flammes du réchaud : une rangée, sous le fond de la marmite (456 × 160). */
    rechaud: { x: 68, y: 136, w: 66, h: 9 },
    /** Les braises du gril : sous les saucisses. */
    gril: { x: 310, y: 120, w: 94, h: 20 },
    /** La vapeur de la marmite (au-dessus du bord) et celle du gril. */
    vapeurs: [
      { x: 80, y: 58, w: 46, h: 36 },
      { x: 322, y: 104, w: 50, h: 16 },
    ],
  },
} as const;

/** Places de rampe par seconde. */
export const VITESSES = { flammes: 10, lueur: 12, cascade: 12, riviere: 6, rechaud: 7, vapeur: 5 } as const;

const dans = (z: Zone) => (x: number, y: number) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h;

/** Clarté perçue d'une teinte, de 0 à 255. */
const clarte = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

type Famille = (r: number, g: number, b: number) => boolean;

/** Les familles de teintes. */
export const FAMILLES = {
  /** Une flamme vive : orange, jaune, blanc jaune. */
  flamme: (r, g, b) => r > 200 && r > b + 80 && clarte(r, g, b) > 100,
  /** Une lumière chaude, du rouge sombre au jaune pâle : la lueur du feu sur ce qui l'entoure. */
  chaud: (r, g, b) => r > 60 && r > g + 25 && r > b + 50,
  /** L'écume de la cascade : un bleu clair ou un blanc bleuté. */
  ecume: (r, g, b) => b >= r && b > 150 && clarte(r, g, b) > 120,
  /** L'eau de la rivière : un bleu de nuit, plus ou moins éclairé (sans le noir de l'ombre, ni la neige). */
  eau: (r, g, b) => b > r + 45 && clarte(r, g, b) >= 20 && clarte(r, g, b) < 135,
  /** Une flamme de réchaud ou une braise vive : rouge vif, orange, jaune. */
  vive: (r, g, b) => r > 140 && r > b + 90 && clarte(r, g, b) > 60,
  /** La vapeur : un gris clair, à peine teinté (ni le bleu des toits, ni l'orangé des lumières). */
  vapeur: (r, g, b) => r - b < 35 && b - r < 50 && clarte(r, g, b) > 115,
} satisfies Record<string, Famille>;

/** Les teintes de la palette d'une famille, présentes dans une zone de l'image, de la plus sombre à la plus claire. */
function teintesDe(image: ImageIndexee, zone: Zone, famille: Famille): string[] {
  const { largeur, registres, palette } = image;
  const vues = new Set<number>();
  for (let y = zone.y; y < zone.y + zone.h; y++) for (let x = zone.x; x < zone.x + zone.w; x++) vues.add(registres[y * largeur + x]);
  return [...vues]
    .map((reg) => palette[reg])
    .filter((c) => c !== undefined && famille(...rgb(c)))
    .sort((a, b) => clarte(...rgb(a)) - clarte(...rgb(b)));
}

/** `n` teintes d'une liste, régulièrement espacées, de la première à la dernière. */
function echelle(teintes: readonly string[], n: number): string[] {
  if (teintes.length <= n) return [...teintes];
  return Array.from({ length: n }, (_, i) => teintes[Math.round((i * (teintes.length - 1)) / (n - 1))]);
}

/** Une rampe qui monte puis redescend : a b c d c b. */
const allerRetour = (l: readonly string[]) => (l.length < 3 ? [...l] : [...l, ...l.slice(1, -1).reverse()]);

/** La place de départ d'une teinte dans une rampe montante de n teintes : celle dont la clarté est la plus proche. */
function placeSelonClarte(echelon: readonly string[]): (r: number, g: number, b: number) => number {
  const clartes = echelon.map((c) => clarte(...rgb(c)));
  return (r, g, b) => {
    const c = clarte(r, g, b);
    let meilleure = 0;
    clartes.forEach((v, i) => {
      if (Math.abs(v - c) < Math.abs(clartes[meilleure] - c)) meilleure = i;
    });
    return meilleure;
  };
}

/**
 * Un flot de teintes : les pixels d'une famille, dans une zone, parcourent une rampe qui monte puis redescend.
 * `decalage` fait avancer les bandes : vers le haut (le feu, la vapeur), vers le bas (l'eau).
 */
function flot(image: ImageIndexee, zone: Zone, famille: Famille, n: number, vitesse: number, decalage: (x: number, y: number) => number, dansLaZone = dans(zone)): Cycle | null {
  const echelon = echelle(teintesDe(image, zone, famille), n);
  if (echelon.length < 2) return null;
  const place = placeSelonClarte(echelon);
  return { rampe: allerRetour(echelon), couleurs: (r, g, b) => (famille(r, g, b) ? place(r, g, b) : undefined), vitesse, zone: dansLaZone, decalage };
}

/**
 * Le tremblement d'une lueur : la clarté monte et descend d'un cran, irrégulièrement, partout à la fois.
 * Chaque teinte a sa petite rampe : elle, sa voisine un peu plus claire, sa voisine un peu plus sombre
 * (les plus proches en couleur) : le dessin et les teintes restent.
 */
export const TREMBLEMENT = [0, 1, 1, 0, 0, -1, 0, 1, 1, 1, 0, -1, -1, 0, 1, 0, 0, -1, -1, 0];
/** L'écart de nuance permis entre une teinte et ses voisines (part du vert, part du bleu, rapportées au rouge). */
export const NUANCE_MAX = 0.12;

function lueur(image: ImageIndexee, zone: Zone, famille: Famille, vitesse: number): Cycle[] {
  const teintes = teintesDe(image, zone, famille);
  const valeurs = teintes.map(rgb);
  const clartes = valeurs.map((v) => clarte(...v));
  // La teinte, sans la clarté : la part du vert et du bleu par rapport au rouge (le rouge domine dans un feu).
  const nuance = valeurs.map(([r, g, b]) => [g / Math.max(1, r), b / Math.max(1, r)]);
  const ecart = (a: number, b: number) => (nuance[a][0] - nuance[b][0]) ** 2 + (nuance[a][1] - nuance[b][1]) ** 2;
  /**
   * La teinte de même nuance la plus proche de la teinte i, parmi celles plus claires (sens 1) ou plus sombres (sens -1)
   * de 6 à 60 : à nuance presque égale, la plus proche en clarté. Sans voisine de même nuance, la teinte ne bouge pas.
   */
  const voisine = (i: number, sens: number) => {
    let meilleure = i;
    let note = Infinity;
    teintes.forEach((_, j) => {
      const d = (clartes[j] - clartes[i]) * sens;
      if (d < 6 || d > 60 || ecart(i, j) > NUANCE_MAX ** 2) return;
      const n = ecart(i, j) + d / 2000;
      if (n < note) {
        note = n;
        meilleure = j;
      }
    });
    return meilleure;
  };
  const zoneDeLaLueur = dans(zone);
  return teintes.map((t, i) => {
    const plus = teintes[voisine(i, 1)];
    const moins = teintes[voisine(i, -1)];
    return { rampe: TREMBLEMENT.map((d) => (d > 0 ? plus : d < 0 ? moins : t)), couleurs: { [t]: 0 }, vitesse, zone: zoneDeLaLueur };
  });
}

/** Des points de feu qui clignotent chacun à son heure (les flammes du réchaud, les braises du gril). */
function etincelles(image: ImageIndexee, zone: Zone, famille: Famille, vitesse: number): Cycle | null {
  const { largeur, hauteur, registres, palette } = image;
  const teintes = palette.map(rgb);
  const dansLaZone = dans(zone);
  const estFeu = (x: number, y: number) => dansLaZone(x, y) && famille(...teintes[registres[y * largeur + x]]);
  const taches = numeroterTaches(largeur, hauteur, estFeu);
  const c = flot(image, zone, famille, 5, vitesse, (x, y) => Math.floor(bruit(taches[y * largeur + x], 23) * 16), estFeu);
  return c;
}

/** Les cycles de couleurs du gros plan d'un habitant. Le premier cycle qui reprend un pixel l'emporte. */
export function cyclesDuGrosPlan(habitant: Habitant, image: ImageIndexee): Cycle[] {
  const cycles: (Cycle | null)[] = [];
  if (habitant === 'fondeur') {
    const z = ZONES.fondeur;
    cycles.push(
      // Les flammes montent : les bandes claires remontent, chaque colonne à son rythme.
      flot(image, z.flammes, FAMILLES.flamme, 6, VITESSES.flammes, (x, y) => Math.floor(y / 3) + Math.floor(bruit(Math.floor(x / 2), 31) * 6)),
      ...lueur(image, z.lueur, FAMILLES.chaud, VITESSES.lueur),
    );
  } else if (habitant === 'veilleur') {
    const z = ZONES.veilleur;
    cycles.push(
      flot(image, z.flamme, FAMILLES.flamme, 5, VITESSES.flammes, (x, y) => Math.floor(y / 4) + Math.floor(bruit(Math.floor(x / 3), 37) * 3)),
      ...lueur(image, z.lueur, FAMILLES.chaud, VITESSES.lueur),
      // La cascade : l'écume descend en filets, comme celle de l'intro.
      flot(image, z.cascade, FAMILLES.ecume, 4, VITESSES.cascade, (x, y) => -Math.floor((y + Math.floor(bruit(Math.floor(x / 3), 7) * 8)) / 4)),
      // La rivière coule vers nous, sous l'arche : ses reflets descendent lentement.
      flot(image, z.riviere, FAMILLES.eau, 5, VITESSES.riviere, (x, y) => -Math.floor(y / 2) + Math.floor(bruit(Math.floor(x / 4), 41) * 4)),
    );
  } else {
    const z = ZONES.marchande;
    cycles.push(
      etincelles(image, z.rechaud, FAMILLES.vive, VITESSES.rechaud),
      etincelles(image, z.gril, FAMILLES.vive, VITESSES.rechaud),
      // La vapeur monte, comme les fumées de l'intro.
      ...z.vapeurs.map((v) => flot(image, v, FAMILLES.vapeur, 4, VITESSES.vapeur, (x, y) => Math.floor(y / 3) + Math.floor(bruit(x, 61) * 2))),
    );
  }
  return cycles.filter((c): c is Cycle => c !== null);
}
