import { type Forme, type V3, croix, normer } from './formes';

/**
 * Le décor d'un jeu : ce qu'il ajoute à la séquence titre du studio, commune à tous. Le traîneau du père Noël ici ;
 * un vaisseau et une bataille au loin dans The End of All Stars. Le logo, la musique et le minutage, eux, ne changent pas.
 *
 * Un décor se calcule d'après le seul temps de la musique, sans mémoire : on peut sauter à n'importe quel instant.
 * Deux images le dessinent, d'après les mêmes nombres : la puce graphique (decorPuce.ts) et, en secours,
 * les polygones de la séquence peinte (src/titre/polygones.ts).
 */

/** Une couleur (rouge, vert, bleu, de 0 à 1, lumière réelle), puis son éclat : moins de 1, un vernis ; 1 et plus, elle brille d'elle-même. */
export type Matiere = readonly [number, number, number, number];

/** Une matière d'après sa couleur à l'écran (« #rrggbb »). */
export const matiere = (hex: string, eclat = 0): Matiere => {
  const [r, v, b] = [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2.2);
  return [r, v, b, eclat];
};

/** Trois lignes de quatre nombres : la rotation et l'échelle, puis le lieu. */
export type Matrice = readonly number[];

export interface DecorDuJeu {
  /** La neige tombe et se pose sur le logo. */
  readonly neige: boolean;
  /** De combien la caméra recule une fois le logo complet, pour laisser voir le décor (1 : pas du tout). */
  readonly recul: number;
  readonly matieres: readonly Matiere[];
  /** Les formes ; `places` : combien de fois chacune peut être à l'image ; `cerne` : un trait sombre l'entoure. */
  readonly formes: readonly { readonly forme: Forme; readonly places: number; readonly cerne?: boolean }[];
  /** Le nombre de points et de traits de lumière au plus. */
  readonly points: number;
  readonly traits: number;
  /** Pose tout sur le plateau, au temps `t` de la musique (moins de 0 : avant l'appui). */
  placer(plateau: Plateau, t: number): void;
  /** Les bruits du décor entre deux instants (le second exclu), au temps de la musique. L'écran leur donne leur son. */
  readonly bruits?: (debut: number, fin: number) => readonly BruitDuDecor[];
}

/** Un bruit du décor. */
export interface BruitDuDecor {
  /** Quand il sonne, en secondes de musique, et son rang : deux de suite ne sonnent pas pareil. */
  readonly t: number;
  readonly rang: number;
  /** Sa force (0 à 1), et sa clarté : 1 tout près, vers 0 au loin, où l'air mange les aigus. */
  readonly force: number;
  readonly clarte: number;
  /** De quel côté il vient : -1 à gauche, 1 à droite. */
  readonly cote: number;
}

/** Les nombres d'une forme posée (sa matrice, puis son voile de lointain), et d'une lumière. */
export const PAR_FORME = 16;
export const PAR_LUMIERE = 12;

/** Ce qui est à l'image à un instant : des formes, des points et des traits de lumière, dans des listes de taille fixe. */
export class Plateau {
  readonly etats: Float32Array;
  /** Le premier rang de chaque forme dans `etats`, et combien sont posées. */
  readonly debuts: number[] = [];
  readonly comptes: number[];
  readonly points: Float32Array;
  readonly traits: Float32Array;
  nPoints = 0;
  nTraits = 0;
  /** Une lampe du décor qui éclaire le logo de près : sa place en x et y, sa force, dorée ou bleue. */
  lampe = { x: 0, y: 0, force: 0, doree: false };

  constructor(readonly decor: DecorDuJeu) {
    let n = 0;
    for (const f of decor.formes) {
      this.debuts.push(n);
      n += f.places;
    }
    this.etats = new Float32Array(Math.max(1, n) * PAR_FORME);
    this.comptes = decor.formes.map(() => 0);
    this.points = new Float32Array(Math.max(1, decor.points) * PAR_LUMIERE);
    this.traits = new Float32Array(Math.max(1, decor.traits) * PAR_LUMIERE);
  }

  /** Vide le plateau, et y pose le décor du temps `t`. */
  placer(t: number): void {
    this.comptes.fill(0);
    this.nPoints = this.nTraits = 0;
    this.lampe.force = 0;
    this.decor.placer(this, t);
  }

  /** Une forme à sa place. `voile` : 0, tout près ; 1, perdue dans le lointain. Une forme de trop ne se pose pas. */
  forme(k: number, m: Matrice, voile = 0): void {
    if (this.comptes[k] >= this.decor.formes[k].places) return;
    const o = (this.debuts[k] + this.comptes[k]++) * PAR_FORME;
    this.etats.set(m, o);
    this.etats[o + 12] = voile;
  }

  /**
   * Un point de lumière. `taille` : son diamètre, dans l'unité du logo ; moins de 0 : en pixels, quelle que soit la distance.
   * `genre` : 0, un carré ; 1, un rond ; −1, une croix.
   */
  point(x: number, y: number, z: number, taille: number, r: number, v: number, b: number, genre = 0): void {
    if (this.nPoints >= this.decor.points) return;
    const o = this.nPoints++ * PAR_LUMIERE;
    const p = this.points;
    p[o] = x;
    p[o + 1] = y;
    p[o + 2] = z;
    p[o + 3] = taille;
    p[o + 7] = genre;
    p[o + 8] = r;
    p[o + 9] = v;
    p[o + 10] = b;
  }

  /** Un trait de lumière d'un pixel, plein en `a`, éteint en `b`. */
  trait(a: V3, b: V3, r: number, v: number, bleu: number): void {
    if (this.nTraits >= this.decor.traits) return;
    this.traits.set([...a, 0, ...b, 0, r, v, bleu, 0], this.nTraits++ * PAR_LUMIERE);
  }
}

/** La matrice d'un objet : son lieu, vers où il regarde, son haut, son échelle. */
export function poserVers(lieu: V3, avant: V3, haut: V3, echelle = 1): Matrice {
  const x = normer(avant);
  const z = normer(croix(x, haut));
  const y = croix(z, x);
  return [0, 1, 2].flatMap((k) => [x[k] * echelle, y[k] * echelle, z[k] * echelle, lieu[k]]);
}

/** Pose `b` dans le repère de `a`. */
export function composer(a: Matrice, b: Matrice): Matrice {
  const m: number[] = [];
  for (let l = 0; l < 12; l += 4) for (let c = 0; c < 4; c++) m.push(a[l] * b[c] + a[l + 1] * b[4 + c] + a[l + 2] * b[8 + c] + (c === 3 ? a[l + 3] : 0));
  return m;
}

/** Une articulation : l'objet tourne de `angle` autour de son axe z (celui des pattes et des bras), au lieu donné. */
export function articuler(lieu: V3, angle: number): Matrice {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [c, -s, 0, lieu[0], s, c, 0, lieu[1], 0, 0, 1, lieu[2]];
}

/** Le lieu d'un point du modèle, une fois l'objet posé. */
export const lieuDe = (m: Matrice, [x, y, z]: V3): V3 => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];

/** Un nombre au hasard, toujours le même pour les mêmes `a` et `b` : de 0 à 1. */
export function hasardDe(a: number, b = 0): number {
  let s = (Math.imul(a | 0, 747796405) + Math.imul(b | 0, 1597334677) + 2891336453) | 0;
  s = Math.imul(s ^ (s >>> 15), 2246822519);
  s = Math.imul(s ^ (s >>> 13), 3266489917);
  return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
}

/**
 * Un chemin dans l'espace : des points de passage, chacun à son heure, reliés par une courbe douce (Hermite).
 * Il se suit au temps, ou à la distance : un attelage garde ses écarts dans les virages, même quand il accélère.
 */
export class Chemin {
  private readonly cumul: Float64Array;
  private readonly pas: number;

  constructor(
    private readonly points: readonly (readonly [t: number, x: number, y: number, z: number])[],
    private readonly n = 600,
  ) {
    this.pas = this.duree / n;
    this.cumul = new Float64Array(n + 1);
    let avant = this.lieu(0);
    for (let i = 1; i <= n; i++) {
      const p = this.lieu(i * this.pas);
      this.cumul[i] = this.cumul[i - 1] + Math.hypot(p[0] - avant[0], p[1] - avant[1], p[2] - avant[2]);
      avant = p;
    }
  }

  get duree(): number {
    return this.points[this.points.length - 1][0];
  }

  get longueur(): number {
    return this.cumul[this.n];
  }

  /** Le lieu au temps `t`, borné au chemin. */
  lieu(t: number): V3 {
    const { points: p } = this;
    const n = p.length;
    let i = 0;
    while (i < n - 2 && t >= p[i + 1][0]) i++;
    const [a, b] = [p[i], p[i + 1]];
    const h = b[0] - a[0];
    const u = Math.max(0, Math.min(1, (t - a[0]) / h));
    const pente = (k: number, c: number) => {
      const [q, s] = [p[Math.max(0, k - 1)], p[Math.min(n - 1, k + 1)]];
      return (s[c] - q[c]) / (s[0] - q[0]);
    };
    const [u2, u3] = [u * u, u * u * u];
    return [1, 2, 3].map((c) => a[c] * (2 * u3 - 3 * u2 + 1) + pente(i, c) * h * (u3 - 2 * u2 + u) + b[c] * (3 * u2 - 2 * u3) + pente(i + 1, c) * h * (u3 - u2)) as V3;
  }

  /** La distance parcourue au temps `t`. */
  distance(t: number): number {
    const x = Math.max(0, Math.min(this.n, t / this.pas));
    const i = Math.min(this.n - 1, Math.floor(x));
    return this.cumul[i] + (this.cumul[i + 1] - this.cumul[i]) * (x - i);
  }

  /** Le lieu à une distance du départ ; avant le début et après la fin, le chemin continue tout droit. */
  aLaDistance(d: number): V3 {
    const { cumul, n } = this;
    if (d < 0 || d > cumul[n]) {
      const [a, b] = d < 0 ? [this.lieu(0), this.lieu(this.pas)] : [this.lieu(this.duree - this.pas), this.lieu(this.duree)];
      const v = normer([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const [base, reste] = d < 0 ? [a, d] : [b, d - cumul[n]];
      return [base[0] + v[0] * reste, base[1] + v[1] * reste, base[2] + v[2] * reste];
    }
    let [g, h] = [0, n];
    while (h - g > 1) {
      const m = (g + h) >> 1;
      if (cumul[m] <= d) g = m;
      else h = m;
    }
    return this.lieu((g + (d - cumul[g]) / (cumul[h] - cumul[g] || 1)) * this.pas);
  }

  /** Vers où va le chemin à cette distance, et combien il tourne (à gauche ou à droite, par unité de longueur). */
  cap(d: number, e = 0.15): { avant: V3; virage: number } {
    const [a, b, c] = [this.aLaDistance(d - e), this.aLaDistance(d), this.aLaDistance(d + e)];
    const [u, v] = [normer([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), normer([c[0] - b[0], c[1] - b[1], c[2] - b[2]])];
    return { avant: normer([c[0] - a[0], c[1] - a[1], c[2] - a[2]]), virage: croix(u, v)[1] / e };
  }
}
