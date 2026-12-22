import { H, W } from '../../config';
import { generateur } from '../../core/hasard';
import type { Rgb } from '../../gfx/copper';
import { CAMERA_H, FOCALE, HORIZON } from '../../route/camera';
import { FLOCONS_MAX } from '../../route/effets';

/**
 * Ce que la route envoie à la puce graphique, à chaque image : des nombres, des halos, des flocons (docs/route.md, « La puce graphique »).
 * Sans WebGPU ici : des fonctions pures et des tableaux gardés d'une image à l'autre, testés (tests/gpu-route.test.ts).
 * Tout est en mètres vus de la caméra, comme dans src/route/lumiere.ts, sauf ce qui est dit en pixels.
 */

/** Le plus de halos, et de lampes qui éclairent les flocons, dans une image. */
export const HALOS_MAX = 128;
export const LAMPES_MAX = 12;
/** Les nombres d'un halo : x, y, rayon (en pixels), profondeur (en mètres) ; rouge, vert, bleu (sa force dedans), et la part de brume. */
export const PAR_HALO = 8;

/** La place de chaque vecteur de quatre nombres dans `nombres` : le même ordre que `Nombres` (route.wgsl). */
export const RANG = {
  /** La voiture : sa place de côté, le sinus et le cosinus de son cap, sa hauteur. */
  voiture: 0,
  /** Les phares : leur couleur, la force de leur volume dans l'air. */
  phares: 1,
  /** Le défilement de l'air (en parts du bruit), et la force des phares sur les flocons. */
  air: 2,
  /** Le soleil bas : sa place à l'écran, en pixels, et sa force. */
  soleil: 3,
  couleurDuSoleil: 4,
  /** La bouche du tunnel : sa place, sa force. */
  sortie: 5,
  couleurDeLaSortie: 6,
  /** Le tunnel, où il ne neige pas : son début et sa fin devant la caméra ; puis l'éclat blanc et le noir de la fin, peints par-dessus la vue. */
  tunnel: 7,
  /** L'ambiance, et la force de ce qui brille. */
  ambiance: 8,
  /** La vitesse des flocons vus de la caméra, et le temps passé depuis le dernier pas. */
  vol: 9,
  /** La brume des flocons, et la force du voile. */
  brume: 10,
  /** Où l'air commence à voiler, où il voile tout ; la durée du trait d'un flocon ; le nombre de lampes. */
  vue: 11,
  /** La neige fine des phares : où en est sa boîte, en parts d'elle-même. */
  poudre: 12,
  /** La couleur que les phares donnent à l'air. */
  miel: 13,
  /** Les lampes : deux vecteurs chacune (sa place et son rayon ; sa couleur, sa force dedans). */
  lampes: 14,
} as const;
export const NOMBRES = 4 * (RANG.lampes + 2 * LAMPES_MAX);

const borner = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
/** De 0 à 1 entre a et b, en douceur. */
export function lisser(a: number, b: number, x: number): number {
  const u = borner((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}

/**
 * Ce que l'air renvoie de la lumière, de 0 à 1, d'après le temps qu'il fait : presque rien par nuit claire,
 * un peu sous la neige, beaucoup dans la grosse neige et le brouillard. Il suit les fondus de la météo sans marche.
 */
export function airDuTemps(effets: { voile: number; flocons: number }): number {
  return borner(Math.max(0.07 + 0.25 * borner(effets.flocons), (0.78 * (effets.voile - 0.66)) / 0.26));
}

/** L'air du tunnel : sec, à peine poussiéreux. */
export const AIR_DU_TUNNEL = 0.16;

/**
 * La force du volume des phares : l'air, et la nuit qui les laisse voir. Ils s'allument au même moment que sur la route (`nuit` > 0,25), sans saut.
 * Dans le brouillard, un tiers de moins : l'air y est déjà clair, et la route doit se lire.
 */
export function forceDesFaisceaux(air: number, nuit: number, auTunnel: boolean): number {
  return auTunnel ? AIR_DU_TUNNEL : air * (1 - lisser(0.57, 0.78, air) / 3) * lisser(0.25, 0.75, nuit);
}

/** La couleur que les phares donnent à l'air, plus chaude que sur la route : un miel pâle aujourd'hui, de plus en plus doré quand l'année recule. */
export function mielDesPhares(annee: number): Rgb {
  const u = borner((2026 - annee) / 40);
  return [1, 0.87 - 0.1 * u, 0.62 - 0.26 * u];
}

/** Le soleil bas, à l'écran : sa place en pixels et sa force. Rien quand il est derrière nous, sous les nuages, ou la nuit (la lune a déjà son halo). */
export function soleilALEcran(vers: readonly number[], nuit: number, couvert: number): { x: number; y: number; force: number } {
  const z = Math.max(0.05, vers[2]);
  const force = lisser(0.05, 0.45, vers[2]) * (1 - lisser(0.45, 0.7, nuit)) * borner(1 - 1.1 * couvert);
  return { x: W / 2 + (vers[0] * FOCALE) / z, y: HORIZON - (vers[1] * FOCALE) / z, force };
}

/** La force du jour qui entre par la bouche du tunnel : il vient de loin, grandit, et pâlit avec la nuit. `distance` : de la caméra à la bouche. */
export function forceDeLaSortie(distance: number, nuit: number): number {
  return distance <= 0 ? 0 : (1 - lisser(25, 130, distance)) * (1 - 0.5 * nuit);
}

/** Le gyrophare tourne : son halo monte et retombe pendant qu'il est allumé, au lieu de claquer. Le même rythme que `gyrophareAllume` (seize pas). */
export function tourDuGyrophare(pas: number, fraction = 0): number {
  return Math.max(0, Math.sin((((pas % 16) + fraction) / 8) * Math.PI));
}

/** Combien chaque teinte de la palette brille seule, de 0 à 255. `remap` : ce qui s'allume ; `estBrille` : ce qui brille ; `force` : la part de chacune. */
export function tableDeCeQuiBrille(remap: ArrayLike<number>, estBrille: ArrayLike<number>, force: (teinte: number) => number, sortie: Uint8Array): Uint8Array {
  for (let i = 0; i < 256; i++) sortie[i] = estBrille[remap[i]] ? Math.round(255 * borner(force(remap[i]))) : 0;
  return sortie;
}

/** Le côté du bruit de l'air, en points, et ce qu'il couvre, en mètres. */
export const COTE_DU_BRUIT = 32;
export const PERIODE_DU_BRUIT = 27;

/** Un bruit doux en trois dimensions, qui se raccorde à lui-même de tous les côtés : l'air qui défile à la vitesse de la voiture. */
export function bruitDeLAir(graine = 1986): Uint8Array {
  const n = COTE_DU_BRUIT;
  const h = generateur(graine);
  const octaves = [8, 16].map((cases) => ({ cases, valeurs: Float32Array.from({ length: cases ** 3 }, () => h()) }));
  const lire = ({ cases, valeurs }: (typeof octaves)[number], x: number, y: number, z: number): number => {
    let r = 0;
    const p = [x, y, z].map((v) => (v / n) * cases);
    const i = p.map(Math.floor);
    const u = p.map((v, k) => (v - i[k]) ** 2 * (3 - 2 * (v - i[k])));
    for (let k = 0; k < 8; k++) {
      const c = [k & 1, (k >> 1) & 1, k >> 2];
      const poids = c.reduce((w, un, q) => w * (un ? u[q] : 1 - u[q]), 1);
      const [a, b, d] = c.map((un, q) => (i[q] + un) % cases);
      r += poids * valeurs[(d * cases + b) * cases + a];
    }
    return r;
  };
  const sortie = new Uint8Array(n ** 3);
  for (let z = 0, o = 0; z < n; z++)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o++) sortie[o] = Math.round(255 * borner(0.68 * lire(octaves[0], x, y, z) + 0.32 * lire(octaves[1], x, y, z)));
  return sortie;
}

/** La boîte de neige fine devant la voiture, en mètres (`BOITE`, route.wgsl), et combien de flocons elle a par neige ordinaire, au plus. */
const BOITE = [16, 7, 26] as const;
export const POUDRE_MAX = 300;

/** Le reste d'une division, toujours positif, en parts de 1 : la puce ne voit jamais les kilomètres, où ses nombres perdraient leur finesse. */
const tour = (metres: number, periode = PERIODE_DU_BRUIT): number => {
  const u = metres / periode;
  return u - Math.floor(u);
};

/** Tout ce qui part à la puce pour une image. Rempli en place : rien ne se crée d'une image à l'autre. */
export class EnvoiDeLaRoute {
  readonly nombres = new Float32Array(NOMBRES);
  readonly halos = new Float32Array(HALOS_MAX * PAR_HALO);
  readonly flocons = new Float32Array(FLOCONS_MAX * 4);
  readonly brille = new Uint8Array(256);
  combienDeHalos = 0;
  combienDeFlocons = 0;
  combienDeLampes = 0;
  combienDePoudre = 0;
  /** Ce que le vent et la chute ont fait parcourir à la neige fine, en mètres, et l'heure de la dernière image, en secondes. */
  private derive = 0;
  private tombe = 0;
  private quand = 0;
  /** Le pas où l'effet est arrivé. */
  private naissance = -1e9;

  /** L'effet arrive au pas `pas` de la course. Au départ, la lumière est déjà là ; en route, elle monte (`presence`). */
  naitre(pas: number): void {
    this.naissance = pas < 5 ? -1e9 : pas;
  }

  /** Ce qui est là de la lumière nouvelle, de 0 à 1 : elle monte en une seconde quand l'effet arrive en pleine course. */
  presence(pas: number): number {
    // Une autre course a commencé.
    if (pas < this.naissance) this.naitre(0);
    return lisser(0, 50, pas - this.naissance);
  }

  /** Une nouvelle image. */
  recommencer(): void {
    this.nombres.fill(0);
    this.combienDeHalos = this.combienDeFlocons = this.combienDePoudre = this.combienDeLampes = 0;
  }

  /** Un vecteur de quatre nombres, à sa place (`RANG`). */
  mettre(rang: number, a: number, b: number, c: number, d: number): void {
    const n = this.nombres;
    n[4 * rang] = a;
    n[4 * rang + 1] = b;
    n[4 * rang + 2] = c;
    n[4 * rang + 3] = d;
  }

  /** Un halo à l'écran : (x, y) et `rayon` en pixels, `profondeur` en mètres, `c` de 0 à 255, sa force ; `brume` : l'air l'étale. */
  halo(x: number, y: number, rayon: number, profondeur: number, c: Rgb, force: number, brume = 0): void {
    if (force <= 0.004 || this.combienDeHalos >= HALOS_MAX) return;
    if (x + 3 * rayon < 0 || x - 3 * rayon > W || y + 3 * rayon < 0 || y - 3 * rayon > H) return;
    const o = PAR_HALO * this.combienDeHalos++;
    const t = this.halos;
    const f = force / 255;
    t[o] = x;
    t[o + 1] = y;
    t[o + 2] = rayon;
    t[o + 3] = profondeur;
    t[o + 4] = c[0] * f;
    t[o + 5] = c[1] * f;
    t[o + 6] = c[2] * f;
    t[o + 7] = brume;
  }

  /** Un halo posé dans le monde vu de la caméra, de `rayon` mètres (au moins `minimum` pixels). */
  haloDansLeMonde(X: number, Y: number, Z: number, rayon: number, minimum: number, c: Rgb, force: number, brume = 0): void {
    if (Z < 1) return;
    const e = FOCALE / Z;
    this.halo(W / 2 + X * e, HORIZON + (CAMERA_H - Y) * e, Math.max(minimum, rayon * e), Z, c, force, brume);
  }

  /** Une lampe qui allume les flocons autour d'elle, à `rayon` mètres au plus. Au-delà de `LAMPES_MAX`, les suivantes n'éclairent pas la neige. */
  lampe(X: number, Y: number, Z: number, rayon: number, c: Rgb, force: number): void {
    if (this.combienDeLampes >= LAMPES_MAX || Z < -rayon || Z > 90) return;
    const rang = RANG.lampes + 2 * this.combienDeLampes++;
    this.mettre(rang, X, Y, Z, rayon);
    this.mettre(rang + 1, c[0] * force, c[1] * force, c[2] * force, 0);
  }

  /**
   * La neige fine, que seuls les phares montrent : la même allure que les flocons (`allure`, src/route/effets.ts), en place dans le monde.
   * (x, y, z) : le milieu de la boîte, en mètres dans le monde. `flocons` : combien il neige ; `force` : ce que les phares en montrent.
   */
  poudrer(x: number, y: number, z: number, allure: { x: number; y: number }, secondes: number, flocons: number, force: number): void {
    const dt = borner(secondes - this.quand, 0, 0.1);
    this.quand = secondes;
    this.derive += allure.x * dt;
    this.tombe += allure.y * dt;
    this.mettre(RANG.poudre, tour(x - this.derive, BOITE[0]), tour(y - this.tombe, BOITE[1]), tour(z, BOITE[2]), force);
    this.combienDePoudre = Math.min(POUDRE_MAX, Math.round(110 * flocons));
  }

  /** L'air défile avec la route (`camera`, en mètres) et dérive un peu tout seul (`secondes`). */
  faireDefilerLAir(cameraX: number, cameraZ: number, secondes: number, pharesSurLesFlocons: number): void {
    this.mettre(RANG.air, tour(cameraX + 0.5 * secondes), tour(0.35 * secondes), tour(cameraZ + 0.3 * secondes), pharesSurLesFlocons);
  }
}
