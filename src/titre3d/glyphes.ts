import lettres from '../../assets/titre/lettres.json';

/**
 * Les lettres du logo en vraie géométrie : dix contours dessinés à la main d'après le logo peint
 * (assets/sources/studio-logo-canva.png), arrondis, biseautés et extrudés par le code.
 * Sans WebGPU ici : tout se calcule en nombres, et se teste (tests/titre3d.test.ts).
 *
 * Une unité vaut la hauteur d'une capitale. Le logo est centré sur l'origine, y vers le haut, z vers le joueur.
 */

/** Demi-épaisseur des lettres, et largeur de leur biseau. */
export const DEMI_EPAISSEUR = 0.17;
export const BISEAU = 0.062;

type Sommet = readonly [x: number, y: number, rayon?: number];
type Boucle = readonly Sommet[];

/** Les contours, sur une grille de dix de haut. Le dehors tourne à gauche, les trous à droite. */
const CONTOURS: Record<string, { largeur: number; boucles: readonly Boucle[] }> = {
  I: { largeur: 3.4, boucles: [[[0, 0], [3.4, 0], [3.4, 10], [0, 10]]] },
  N: { largeur: 8.4, boucles: [[[0, 0], [2.7, 0], [2.7, 5.5], [5.7, 0], [8.4, 0], [8.4, 10], [5.7, 10], [5.7, 4.5], [2.7, 10], [0, 10]]] },
  F: { largeur: 7.2, boucles: [[[0, 0], [2.9, 0], [2.9, 3.6], [6.3, 3.6], [6.3, 6], [2.9, 6], [2.9, 7.5], [7.2, 7.5], [7.2, 10], [0, 10]]] },
  T: { largeur: 9.2, boucles: [[[3.15, 0], [6.05, 0], [6.05, 7.5], [9.2, 7.5], [9.2, 10], [0, 10], [0, 7.5], [3.15, 7.5]]] },
  E: { largeur: 7.8, boucles: [[[0, 0], [7.8, 0], [7.8, 2.4], [2.9, 2.4], [2.9, 3.9], [7, 3.9], [7, 6.1], [2.9, 6.1], [2.9, 7.6], [7.8, 7.6], [7.8, 10], [0, 10]]] },
  M: { largeur: 11, boucles: [[[0, 0], [2.7, 0], [2.7, 5.4], [4.6, 2], [6.4, 2], [8.3, 5.4], [8.3, 0], [11, 0], [11, 10], [8.2, 10], [5.5, 5.4], [2.8, 10], [0, 10]]] },
  G: {
    largeur: 9.2,
    boucles: [[[9.2, 10, 1.7], [0, 10, 2.6], [0, 0, 2.6], [9.2, 0, 1.7], [9.2, 5.6], [4.8, 5.6], [4.8, 3.6], [6.4, 3.6], [6.4, 2.4], [2.9, 2.4, 0.9], [2.9, 7.6, 0.9], [9.2, 7.6]]],
  },
  A: { largeur: 10.6, boucles: [[[0, 0], [3, 0], [3.55, 1.8], [7.05, 1.8], [7.6, 0], [10.6, 0], [7.4, 10, 0.6], [3.2, 10, 0.6]], [[4.3, 4.2], [5.3, 7.4], [6.3, 4.2]]] },
  S: {
    largeur: 8.6,
    boucles: [[[8.6, 10, 1.7], [0, 10, 2.4], [0, 3.9, 2.2], [5.7, 3.9, 0.6], [5.7, 2.4, 0.6], [0, 2.4], [0, 0, 1.7], [8.6, 0, 2.4], [8.6, 6.1, 2.2], [2.9, 6.1, 0.6], [2.9, 7.6, 0.6], [8.6, 7.6]]],
  },
  R: {
    largeur: 8.8,
    boucles: [[[0, 0], [2.9, 0], [2.9, 3.3], [3.8, 3.3], [5.6, 0], [8.8, 0], [6.8, 3.7, 0.4], [8.5, 4.6, 1.2], [8.5, 10, 2.6], [0, 10]], [[2.9, 5.6, 0.2], [2.9, 7.6, 0.2], [5.6, 7.6, 0.7], [5.6, 5.6, 0.7]]],
  },
};

/** Un point du contour : sa place, sa normale vers le dehors. */
interface Point {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

/**
 * Le contour rentré de `d` vers l'intérieur de la lettre, ses coins arrondis. Le nombre de points ne dépend pas de `d` :
 * deux contours se cousent point à point.
 */
function contour(boucle: Boucle, d: number): Point[] {
  const n = boucle.length;
  const sortie: Point[] = [];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = boucle[(i + n - 1) % n];
    const [x, y, rayon = 0.24] = boucle[i];
    const [bx, by] = boucle[(i + 1) % n];
    const l1 = Math.hypot(x - ax, y - ay);
    const l2 = Math.hypot(bx - x, by - y);
    // Les normales des deux côtés, vers le dehors.
    const n1x = (y - ay) / l1;
    const n1y = -(x - ax) / l1;
    const n2x = (by - y) / l2;
    const n2y = -(bx - x) / l2;
    const cos = n1x * n2x + n1y * n2y;
    const saillant = n1x * n2y - n1y * n2x > 0;
    // La pointe de l'onglet, à `d` des deux côtés ; puis le centre de l'arrondi, sur la même diagonale.
    const k = 1 / (1 + cos);
    const mx = (n1x + n2x) * k;
    const my = (n1y + n2y) * k;
    const r = saillant ? Math.max(rayon / 10 - d, 0) : -(rayon / 10 + d);
    const cx = x / 10 - mx * (d + r);
    const cy = y / 10 - my * (d + r);
    const pas = Math.max(2, Math.ceil(Math.acos(Math.max(-1, Math.min(1, cos))) * (rayon > 0.5 ? 6 : 2.5)));
    const a1 = Math.atan2(n1y, n1x);
    let angle = Math.atan2(n2y, n2x) - a1;
    if (angle > Math.PI) angle -= 2 * Math.PI;
    if (angle < -Math.PI) angle += 2 * Math.PI;
    for (let p = 0; p <= pas; p++) {
      const a = a1 + (angle * p) / pas;
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      sortie.push({ x: cx + nx * r, y: cy + ny * r, nx, ny });
    }
  }
  return sortie;
}

const croix = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

/** Découpe un contour (et son trou, relié par un pont) en triangles, une oreille après l'autre. Rend des indices dans `points`. */
export function trianguler(points: readonly Point[], boucles: readonly number[][]): number[] {
  const reste = [...boucles[0]];
  for (const trou of boucles.slice(1)) {
    let mieux: [number, number, number] = [Infinity, 0, 0];
    reste.forEach((a, i) =>
      trou.forEach((b, j) => {
        const e = Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y);
        if (e < mieux[0]) mieux = [e, i, j];
      }),
    );
    const [, i, j] = mieux;
    reste.splice(i + 1, 0, ...trou.slice(j), ...trou.slice(0, j + 1), reste[i]);
  }
  const sortie: number[] = [];
  let garde = 0;
  for (let i = 0; reste.length > 3 && garde < reste.length; ) {
    const n = reste.length;
    const [a, b, c] = [reste[(i + n - 1) % n], reste[i % n], reste[(i + 1) % n]];
    const [A, B, C] = [points[a], points[b], points[c]];
    const aire = croix(A, B, C);
    const libre =
      aire > 1e-9 &&
      reste.every((k) => {
        const P = points[k];
        if ([A, B, C].some((Q) => Q.x === P.x && Q.y === P.y)) return true;
        return !(croix(A, B, P) >= 0 && croix(B, C, P) >= 0 && croix(C, A, P) >= 0);
      });
    if (libre || Math.abs(aire) <= 1e-9) {
      if (libre) sortie.push(a, b, c);
      reste.splice(i % n, 1);
      garde = 0;
      i = Math.max(0, (i % n) - 1);
    } else {
      i = (i + 1) % n;
      garde++;
    }
  }
  if (reste.length === 3) sortie.push(...reste);
  return sortie;
}

/** Une lettre à sa place dans le logo : son centre, sa taille. */
export interface Place {
  lettre: string;
  x: number;
  y: number;
  largeur: number;
}

/** La place de chaque lettre vient du logo peint : le même dessin, à la même mise en page. */
export const PLACES: readonly Place[] = lettres.lettres.map((l) => ({
  lettre: l.lettre,
  x: (l.x + l.largeur / 2 - lettres.largeur / 2) / 46,
  y: (1 - l.ligne) * 1.27,
  largeur: CONTOURS[l.lettre].largeur / 10,
}));

/** Le profil du biseau, du flanc vers la face : le retrait, la hauteur, la pente de la normale (0 : le flanc, 1 : la face). */
const PROFIL: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [0.05, 0.3, 0.25],
  [0.16, 0.45, 0.5],
  [0.84, 0.93, 0.5],
  [0.95, 0.985, 0.75],
  [1, 1, 1],
];

/** Sept nombres par point : la place, la normale, le numéro de la lettre. */
export const PAR_POINT = 7;

/** Toutes les lettres en un seul maillage, chacune centrée sur elle-même. */
export function maillage(): { points: Float32Array; indices: Uint32Array } {
  const points: number[] = [];
  const indices: number[] = [];
  PLACES.forEach((place, numero) => {
    const { boucles } = CONTOURS[place.lettre];
    const pose = (p: Point, z: number, pente: number, sens: number) => {
      const a = (pente * Math.PI) / 2;
      return points.push(p.x - place.largeur / 2, p.y - 0.5, z * sens, p.nx * Math.cos(a), p.ny * Math.cos(a), Math.sin(a) * sens, numero) / PAR_POINT - 1;
    };
    for (const sens of [1, -1]) {
      const faces: number[][] = [];
      const plats: Point[] = [];
      const premier = points.length / PAR_POINT;
      for (const boucle of boucles) {
        let avant: number[] = [];
        // Le flanc part du milieu de l'épaisseur : le devant et le derrière se rejoignent là.
        for (const [retrait, hauteur, pente] of [[0, -1, 0] as const, ...PROFIL]) {
          const z = hauteur < 0 ? 0 : DEMI_EPAISSEUR - BISEAU * (1 - hauteur);
          const anneau = contour(boucle, retrait * BISEAU).map((p) => pose(p, z, pente, sens));
          anneau.forEach((a, i) => {
            if (!avant.length) return;
            const j = (i + 1) % anneau.length;
            const [b, c, d] = [anneau[j], avant[i], avant[j]];
            if (sens > 0) indices.push(c, d, a, d, b, a);
            else indices.push(c, a, d, d, a, b);
          });
          avant = anneau;
        }
        // La face, posée sur le dernier anneau.
        const depart = plats.length;
        const bord = contour(boucle, BISEAU);
        plats.push(...bord);
        faces.push(bord.map((_, i) => depart + i));
      }
      const base = points.length / PAR_POINT;
      if (base === premier) continue;
      plats.forEach((p) => pose(p, DEMI_EPAISSEUR, 1, sens));
      const t = trianguler(plats, faces);
      for (let i = 0; i < t.length; i += 3) indices.push(base + t[i], base + t[i + (sens > 0 ? 1 : 2)], base + t[i + (sens > 0 ? 2 : 1)]);
    }
  });
  return { points: new Float32Array(points), indices: new Uint32Array(indices) };
}

/** Le champ de distance du logo : le rectangle couvert et sa définition. */
export const CHAMP = { largeur: 384, hauteur: 272, demiX: 3.4, demiY: 2.408 };

/** Les côtés de chaque lettre, à leur place dans le logo. */
function cotes(): number[][] {
  return PLACES.map((place) =>
    CONTOURS[place.lettre].boucles.flatMap((boucle) => {
      const c = contour(boucle, 0);
      return c.flatMap((p, i) => {
        const q = c[(i + 1) % c.length];
        const dx = place.x - place.largeur / 2;
        const dy = place.y - 0.5;
        return Math.hypot(q.x - p.x, q.y - p.y) < 1e-6 ? [] : [p.x + dx, p.y + dy, q.x + dx, q.y + dy];
      });
    }),
  );
}

/**
 * Le champ de distance : pour chaque point du plan du logo, la distance au bord de la lettre la plus proche
 * (négative dedans) et le numéro de cette lettre. Il sert aux reflets, aux ombres, aux étincelles qui rebondissent
 * et à la neige qui se pose.
 */
export function champDeDistance(): Float32Array {
  const { largeur, hauteur, demiX, demiY } = CHAMP;
  const c = cotes();
  const sortie = new Float32Array(largeur * hauteur * 2);
  for (let j = 0; j < hauteur; j++) {
    const y = ((j + 0.5) / hauteur * 2 - 1) * demiY;
    for (let i = 0; i < largeur; i++) {
      const x = ((i + 0.5) / largeur * 2 - 1) * demiX;
      let mieux = 1e9;
      let qui = 0;
      PLACES.forEach((p, k) => {
        const hors = Math.max(Math.abs(x - p.x) - p.largeur / 2, Math.abs(y - p.y) - 0.5, 0);
        if (hors * hors >= mieux && mieux > 0) return;
        let d2 = 1e9;
        let dedans = false;
        const s = c[k];
        for (let e = 0; e < s.length; e += 4) {
          const ax = s[e];
          const ay = s[e + 1];
          const bx = s[e + 2] - ax;
          const by = s[e + 3] - ay;
          const u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by)));
          const dx = x - ax - u * bx;
          const dy = y - ay - u * by;
          d2 = Math.min(d2, dx * dx + dy * dy);
          if (ay > y !== s[e + 3] > y && x < (bx * (y - ay)) / by + ax) dedans = !dedans;
        }
        const v = dedans ? -d2 : d2;
        if (v < mieux) {
          mieux = v;
          qui = k;
        }
      });
      const o = (j * largeur + i) * 2;
      sortie[o] = Math.sign(mieux) * Math.sqrt(Math.abs(mieux));
      sortie[o + 1] = qui;
    }
  }
  return sortie;
}

/** Tranches de la neige posée, d'avant en arrière. */
const TRANCHES = 8;

/**
 * La neige posée sur les lettres : un ruban le long de chaque bord qui regarde le ciel. Sept nombres par point : le pied
 * (x, y), la place d'avant en arrière (de −1 à 1), l'épaisseur permise (0 aux deux bouts), la normale du bord, la lettre.
 * Son épaisseur grandit dans le shader.
 */
export function neigePosee(): { points: Float32Array; indices: Uint32Array } {
  const points: number[] = [];
  const indices: number[] = [];
  PLACES.forEach((place, numero) => {
    const boucles = CONTOURS[place.lettre].boucles.map((b) => contour(b, 0));
    for (const c of boucles) {
      // Le contour, un point tous les trois centièmes.
      const fin: Point[] = [];
      c.forEach((p, i) => {
        const q = c[(i + 1) % c.length];
        const n = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.y - p.y) / 0.03));
        for (let k = 0; k < n; k++) {
          const u = k / n;
          fin.push({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, nx: p.nx + (q.nx - p.nx) * u, ny: p.ny + (q.ny - p.ny) * u });
        }
      });
      const n = fin.length;
      const plat = fin.map((p) => p.ny > 0.3);
      const depart = plat.findIndex((v, i) => v && !plat[(i + n - 1) % n]);
      if (depart < 0) continue;
      let suite: Point[] = [];
      for (let k = 0; k <= n; k++) {
        const i = (depart + k) % n;
        if (plat[i] && k < n) {
          suite.push(fin[i]);
          continue;
        }
        if (suite.length > 3) {
          const longueur = suite.length;
          suite.forEach((p, a) => {
            // À l'abri d'un trait de la même lettre, il en tombe moins.
            const abri = boucles.some((b) => b.some((s, m) => {
              const t = b[(m + 1) % b.length];
              return s.x > p.x !== t.x > p.x && s.y + ((t.y - s.y) * (p.x - s.x)) / (t.x - s.x) > p.y + 0.02;
            }));
            const bout = Math.min(1, (Math.min(a, longueur - 1 - a) * 0.03) / 0.1);
            const permise = Math.sqrt(1 - (1 - bout) ** 2) * Math.min(1, longueur * 0.06) * (abri ? 0.4 : 1) * p.ny;
            for (let v = 0; v <= TRANCHES; v++) {
              const o = points.push(p.x - place.largeur / 2, p.y - 0.5, (v / TRANCHES) * 2 - 1, permise, p.nx, p.ny, numero) / PAR_POINT - 1;
              if (a && v) indices.push(o, o - 1, o - TRANCHES - 2, o, o - TRANCHES - 2, o - TRANCHES - 1);
            }
          });
        }
        suite = [];
      }
    }
  });
  return { points: new Float32Array(points), indices: new Uint32Array(indices) };
}
