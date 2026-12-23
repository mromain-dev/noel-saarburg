/**
 * L'atelier des formes : de petits modèles en polygones, assemblés par le code, pour ce qui traverse la séquence titre
 * (src/titre3d/decor.ts). Rien n'est enregistré : un traîneau tient en quelques lignes. Sans WebGPU, testé.
 *
 * Le repère d'un modèle : +x devant, +y en haut, +z à sa droite.
 */

export type V3 = [number, number, number];

/** Les nombres d'un point : sa place, sa normale, sa matière (le même rangement que les lettres du logo). */
export const PAR_POINT = 7;

export interface Forme {
  points: Float32Array;
  indices: Uint32Array;
}

export const plus = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const moins = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const croix = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const normer = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export class Atelier {
  private p: number[] = [];
  private i: number[] = [];

  private sommet(p: V3, n: V3, matiere: number): number {
    this.p.push(...p, ...n, matiere);
    return this.p.length / PAR_POINT - 1;
  }

  /** Une face plate, d'un contour sans creux. */
  face(matiere: number, ...contour: V3[]): this {
    const n = normer(croix(moins(contour[1], contour[0]), moins(contour[2], contour[0])));
    const s = contour.map((p) => this.sommet(p, n, matiere));
    for (let k = 2; k < s.length; k++) this.i.push(s[0], s[k - 1], s[k]);
    return this;
  }

  /** Une plaque : un contour sans creux, son double décalé de `e`, et la tranche (de sa propre matière, au besoin). */
  plaque(matiere: number, contour: V3[], e: V3, tranche = matiere): this {
    const autre = contour.map((p) => plus(p, e));
    this.face(matiere, ...contour).face(matiere, ...autre);
    contour.forEach((p, k) => {
      const q = (k + 1) % contour.length;
      this.face(tranche, p, contour[q], autre[q], autre[k]);
    });
    return this;
  }

  /** Une boîte : son centre, ses demi-côtés, et un angle autour de la verticale. */
  boite(matiere: number, c: V3, d: V3, lacet = 0): this {
    const [co, si] = [Math.cos(lacet), Math.sin(lacet)];
    const coin = (x: number, y: number, z: number): V3 => [c[0] + x * d[0] * co + z * d[2] * si, c[1] + y * d[1], c[2] - x * d[0] * si + z * d[2] * co];
    for (const s of [-1, 1]) {
      this.face(matiere, coin(s, -1, -1), coin(s, 1, -1), coin(s, 1, 1), coin(s, -1, 1));
      this.face(matiere, coin(-1, s, -1), coin(1, s, -1), coin(1, s, 1), coin(-1, s, 1));
      this.face(matiere, coin(-1, -1, s), coin(1, -1, s), coin(1, 1, s), coin(-1, 1, s));
    }
    return this;
  }

  /**
   * Un tube arrondi le long d'une ligne, d'un rayon qui peut changer (un cou, une patte, un fuselage).
   * `aplati` : sa hauteur sur sa largeur. `facettes` : des faces plates au lieu d'un arrondi.
   */
  tube(matiere: number, ligne: V3[], rayon: number | number[], cotes = 6, aplati = 1, facettes = false): this {
    const n = ligne.length;
    const tout = moins(ligne[n - 1], ligne[0]);
    // Le côté du tube : l'axe z, ou x si le tube file le long de z.
    const repere: V3 = Math.abs(tout[2]) > Math.hypot(tout[0], tout[1]) ? [1, 0, 0] : [0, 0, 1];
    const anneaux = ligne.map((c, k) => {
      const t = normer(moins(ligne[Math.min(n - 1, k + 1)], ligne[Math.max(0, k - 1)]));
      const haut = normer(croix(repere, t));
      const cote = croix(t, haut);
      const r = typeof rayon === 'number' ? rayon : rayon[k];
      return Array.from({ length: cotes }, (_, j) => {
        const a = ((j + 0.5) / cotes) * Math.PI * 2;
        const d = plus(plus([0, 0, 0], cote, Math.cos(a)), haut, Math.sin(a) * aplati);
        return { p: plus(c, d, r), n: normer(d) };
      });
    });
    for (let k = 0; k + 1 < n; k++) {
      for (let j = 0; j < cotes; j++) {
        const q = (j + 1) % cotes;
        const coins = [anneaux[k][j], anneaux[k][q], anneaux[k + 1][q], anneaux[k + 1][j]];
        if (facettes) this.face(matiere, ...coins.map((s) => s.p));
        else {
          const [a, b, c, d] = coins.map((s) => this.sommet(s.p, s.n, matiere));
          this.i.push(a, b, c, a, c, d);
        }
      }
    }
    for (const k of [0, n - 1]) if ((typeof rayon === 'number' ? rayon : rayon[k]) > 0) this.face(matiere, ...anneaux[k].map((s) => s.p));
    return this;
  }

  /** Une boule, ou un œuf : son centre et ses trois rayons. */
  boule(matiere: number, c: V3, rayon: number | V3, cotes = 8): this {
    const r: V3 = typeof rayon === 'number' ? [rayon, rayon, rayon] : rayon;
    const etages = Math.max(3, cotes >> 1);
    const debut = this.p.length / PAR_POINT;
    for (let e = 0; e <= etages; e++) {
      const b = (e / etages - 0.5) * Math.PI;
      for (let j = 0; j < cotes; j++) {
        const a = (j / cotes) * Math.PI * 2;
        const d: V3 = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
        this.sommet([c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]], normer([d[0] / r[0], d[1] / r[1], d[2] / r[2]]), matiere);
      }
    }
    for (let e = 0; e < etages; e++) {
      for (let j = 0; j < cotes; j++) {
        const [a, b] = [debut + e * cotes + j, debut + e * cotes + ((j + 1) % cotes)];
        this.i.push(a, b, b + cotes, a, b + cotes, a + cotes);
      }
    }
    return this;
  }

  /** Fait la même chose à gauche et à droite : `s` vaut −1, puis 1. */
  deux(faire: (s: number) => void): this {
    faire(-1);
    faire(1);
    return this;
  }

  finir(): Forme {
    return { points: new Float32Array(this.p), indices: new Uint32Array(this.i) };
  }
}
