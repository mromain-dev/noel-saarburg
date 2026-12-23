import { bayer } from '../gfx/palette';
import { type DecorDuJeu, PAR_FORME, PAR_LUMIERE, Plateau } from '../titre3d/decor';
import { type Forme, PAR_POINT } from '../titre3d/formes';

/**
 * Le décor d'un jeu dans la séquence peinte, celle qui joue en secours sans puce graphique rapide (docs/titre.md) :
 * les mêmes formes, aux mêmes places, que dans la version calculée en 3D (src/titre3d/decor.ts), mais en polygones pleins,
 * une teinte par face, cinq paliers par matière, comme les jeux en 3D de l'Amiga. Sans Phaser, testé.
 */

/** Les paliers de lumière d'une matière, et ceux du voile qui éteint les lointains. */
const PALIERS = [0.2, 0.42, 0.72, 1.05, 1.5];
const VOILES = 4;
/** La couleur du lointain et celle du cerne, en lumière réelle. */
const LOINTAIN = [0.085, 0.06, 0.24];
const CERNE = [0.004, 0.002, 0.022];
/** La lampe, en haut à gauche, vers nous. */
const LAMPE = [-0.333, 0.713, 0.618];
/** La distance de la caméra au logo, dans l'unité du logo : la même que la version en 3D, à la pose. */
const DISTANCE = 6.6;
/** Plus près que cela, rien ne se dessine. */
const PRES = 0.6;

/** La lumière réelle, en couleur d'écran. */
const ecran = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2));

export class Polygones {
  readonly plateau: Plateau;
  /** Un rouge, un vert, un bleu par matière, par voile et par palier. */
  private readonly teintes: Uint8Array;
  private readonly profondeur: Float32Array;
  private readonly cernes: Uint8Array;
  private readonly sommets: Float32Array;
  /** Ce qui a été touché depuis le dernier vidage : la gauche, le haut, la droite, le bas. */
  private boite = [0, 0, 0, 0];

  /** `cx`, `cy` : le milieu du logo à l'écran ; `echelle` : les pixels d'une unité, à la distance du logo. */
  constructor(
    decor: DecorDuJeu,
    private readonly w: number,
    private readonly h: number,
    private readonly cx: number,
    private readonly cy: number,
    private readonly echelle: number,
  ) {
    this.plateau = new Plateau(decor);
    this.profondeur = new Float32Array(w * h);
    this.cernes = new Uint8Array(w * h);
    this.sommets = new Float32Array(Math.max(1, ...decor.formes.map((f) => f.forme.points.length / PAR_POINT)) * 3);
    const n = PALIERS.length;
    this.teintes = new Uint8Array(decor.matieres.length * VOILES * n * 3);
    decor.matieres.forEach((m, i) => {
      for (let v = 0; v < VOILES; v++) {
        PALIERS.forEach((force, k) => {
          for (let c = 0; c < 3; c++) {
            const lumiere = m[3] >= 1 ? m[c] * m[3] : m[c] * force + (k === n - 1 && m[3] > 0 ? 0.25 * m[3] : 0);
            this.teintes[((i * VOILES + v) * n + k) * 3 + c] = ecran(lumiere + (LOINTAIN[c] - lumiere) * (v / VOILES));
          }
        });
      }
    });
  }

  /** Vide l'image des profondeurs, là où elle a servi. */
  private vider(): void {
    const [x0, y0, x1, y1] = this.boite;
    for (let y = y0; y <= y1; y++) {
      this.profondeur.fill(0, y * this.w + x0, y * this.w + x1 + 1);
      this.cernes.fill(0, y * this.w + x0, y * this.w + x1 + 1);
    }
    this.boite = [this.w, this.h, -1, -1];
  }

  /** Dessine ce qui est derrière le logo, ou devant. Le plateau est déjà posé (`plateau.placer`). */
  dessiner(sortie: Uint8ClampedArray | Uint8Array, devant: boolean, dx = 0, dy = 0): void {
    const { plateau: p } = this;
    this.vider();
    p.decor.formes.forEach(({ forme, cerne }, k) => {
      for (let i = 0; i < p.comptes[k]; i++) {
        const o = (p.debuts[k] + i) * PAR_FORME;
        if (p.etats[o + 11] > 0 === devant) this.forme(forme, o, cerne ? 1 : 0, sortie, dx, dy);
      }
    });
    this.cerner(sortie);
    for (let i = 0; i < p.nTraits; i++) if (p.traits[i * PAR_LUMIERE + 2] > 0 === devant) this.trait(i * PAR_LUMIERE, sortie, dx, dy);
    for (let i = 0; i < p.nPoints; i++) if (p.points[i * PAR_LUMIERE + 2] > 0 === devant) this.point(i * PAR_LUMIERE, sortie, dx, dy);
  }

  private forme(forme: Forme, o: number, cerne: number, sortie: Uint8ClampedArray | Uint8Array, dx: number, dy: number): void {
    const { etats: e } = this.plateau;
    const { points: q, indices } = forme;
    const { sommets: s, teintes, profondeur, cernes, boite: g, w, h } = this;
    const f = this.echelle * DISTANCE;
    for (let i = 0, j = 0; i < q.length; i += PAR_POINT, j += 3) {
      const x = q[i];
      const y = q[i + 1];
      const z = q[i + 2];
      const loin = DISTANCE - (e[o + 8] * x + e[o + 9] * y + e[o + 10] * z + e[o + 11]);
      s[j] = this.cx + dx + ((e[o] * x + e[o + 1] * y + e[o + 2] * z + e[o + 3]) * f) / loin;
      s[j + 1] = this.cy + dy - ((e[o + 4] * x + e[o + 5] * y + e[o + 6] * z + e[o + 7]) * f) / loin;
      s[j + 2] = loin > PRES ? 1 / loin : 0;
    }
    const voile = Math.min(VOILES - 1, Math.round(e[o + 12] * VOILES));
    const n = PALIERS.length;
    for (let t = 0; t < indices.length; t += 3) {
      const a = indices[t] * 3;
      const b = indices[t + 1] * 3;
      const c = indices[t + 2] * 3;
      const za = s[a + 2];
      const zb = s[b + 2];
      const zc = s[c + 2];
      if (!za || !zb || !zc) continue;
      const ax = s[a];
      const ay = s[a + 1];
      const bx = s[b];
      const by = s[b + 1];
      const cx = s[c];
      const cy = s[c + 1];
      const aire = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(aire) < 1e-3) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
      const x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
      const y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      if (x0 > x1 || y0 > y1) continue;
      // La normale de la face, tournée avec l'objet, puis vers nous : une seule teinte pour toute la face.
      const ia = indices[t] * PAR_POINT;
      const ib = indices[t + 1] * PAR_POINT;
      const ic = indices[t + 2] * PAR_POINT;
      const nx = q[ia + 3] + q[ib + 3] + q[ic + 3];
      const ny = q[ia + 4] + q[ib + 4] + q[ic + 4];
      const nz = q[ia + 5] + q[ib + 5] + q[ic + 5];
      const mx = e[o] * nx + e[o + 1] * ny + e[o + 2] * nz;
      const my = e[o + 4] * nx + e[o + 5] * ny + e[o + 6] * nz;
      const mz = e[o + 8] * nx + e[o + 9] * ny + e[o + 10] * nz;
      const l = (Math.sqrt(mx * mx + my * my + mz * mz) || 1) * (mz < 0 ? -1 : 1);
      const clarte = Math.max(0, (mx * LAMPE[0] + my * LAMPE[1] + mz * LAMPE[2]) / l) * 0.95 + 0.14 + 0.1 * (my / l + 1);
      const palier = Math.max(0, Math.min(n - 1, Math.floor(clarte * n)));
      const teinte = ((q[ia + 6] * VOILES + voile) * n + palier) * 3;
      const r = teintes[teinte];
      const v = teintes[teinte + 1];
      const bleu = teintes[teinte + 2];
      if (x0 < g[0]) g[0] = x0;
      if (y0 < g[1]) g[1] = y0;
      if (x1 > g[2]) g[2] = x1;
      if (y1 > g[3]) g[3] = y1;
      // Les parts des coins `a` et `b` dans un pixel : elles changent d'un pas égal d'un pixel au suivant.
      const pasU = (by - cy) / aire;
      const pasK = (cy - ay) / aire;
      const pasZ = pasU * (za - zc) + pasK * (zb - zc);
      for (let y = y0; y <= y1; y++) {
        const py = y + 0.5;
        const px = x0 + 0.5;
        let u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / aire;
        let k = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / aire;
        let z = u * za + k * zb + (1 - u - k) * zc;
        let dedans = false;
        for (let x = x0, i = y * w + x0; x <= x1; x++, i++, u += pasU, k += pasK, z += pasZ) {
          if (u < 0 || k < 0 || u + k > 1) {
            // Un triangle n'a qu'un morceau par ligne : une fois sorti, la ligne est finie.
            if (dedans) break;
            continue;
          }
          dedans = true;
          if (z <= profondeur[i]) continue;
          profondeur[i] = z;
          cernes[i] = cerne;
          const p = i * 4;
          sortie[p] = r;
          sortie[p + 1] = v;
          sortie[p + 2] = bleu;
          sortie[p + 3] = 255;
        }
      }
    }
  }

  /** Un trait sombre d'un pixel autour de ce qui doit se détacher du fond. */
  private cerner(sortie: Uint8ClampedArray | Uint8Array): void {
    const { w, h, cernes: c, profondeur: p } = this;
    const [x0, y0, x1, y1] = this.boite;
    const [r, v, b] = CERNE.map(ecran);
    for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y1 + 1); y++) {
      for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x1 + 1); x++) {
        const i = y * w + x;
        if (p[i] || !((x > 0 && c[i - 1]) || (x < w - 1 && c[i + 1]) || (y > 0 && c[i - w]) || (y < h - 1 && c[i + w]))) continue;
        sortie[i * 4] = r;
        sortie[i * 4 + 1] = v;
        sortie[i * 4 + 2] = b;
        sortie[i * 4 + 3] = 255;
      }
    }
  }

  /** Une lumière sur un pixel : pleine si elle est vive, en trame si elle faiblit ; quatre paliers par couleur. */
  private allumer(x: number, y: number, z: number, r: number, v: number, b: number, sortie: Uint8ClampedArray | Uint8Array): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    const vif = Math.max(r, v, b);
    if (z < this.profondeur[i] || bayer(x, y) >= vif * 2.5) return;
    const palier = (c: number) => Math.round((ecran(c / Math.max(0.45, vif)) / 255) * 4) * 63.75;
    sortie[i * 4] = palier(r);
    sortie[i * 4 + 1] = palier(v);
    sortie[i * 4 + 2] = palier(b);
    sortie[i * 4 + 3] = 255;
  }

  /** Un lieu de la scène, à l'écran : x, y, et l'inverse de sa distance. */
  private projeter(x: number, y: number, z: number, dx: number, dy: number): [number, number, number] {
    const loin = DISTANCE - z;
    const f = (this.echelle * DISTANCE) / loin;
    return [Math.floor(this.cx + dx + x * f), Math.floor(this.cy + dy - y * f), loin > PRES ? 1 / loin : 0];
  }

  private point(o: number, sortie: Uint8ClampedArray | Uint8Array, dx: number, dy: number): void {
    const p = this.plateau.points;
    const [x, y, z] = this.projeter(p[o], p[o + 1], p[o + 2], dx, dy);
    if (!z) return;
    const genre = p[o + 7];
    const n = p[o + 3] > 0 ? Math.max(1, Math.min(40, Math.round(p[o + 3] * this.echelle * DISTANCE * z))) : -p[o + 3];
    const d = genre < 0 ? Math.floor(n / 2) + 1 : Math.floor(n / 2);
    for (let j = -d; j <= d; j++) {
      for (let i = -d; i <= d; i++) {
        if (genre < 0 ? i && j : genre > 0 ? i * i + j * j > (n * n) / 4 : i >= n - d || j >= n - d) continue;
        this.allumer(x + i, y + j, z, p[o + 8], p[o + 9], p[o + 10], sortie);
      }
    }
  }

  private trait(o: number, sortie: Uint8ClampedArray | Uint8Array, dx: number, dy: number): void {
    const t = this.plateau.traits;
    const [xa, ya, za] = this.projeter(t[o], t[o + 1], t[o + 2], dx, dy);
    const [xb, yb, zb] = this.projeter(t[o + 4], t[o + 5], t[o + 6], dx, dy);
    if (!za || !zb) return;
    const n = Math.min(400, Math.max(1, Math.abs(xb - xa), Math.abs(yb - ya)));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const force = 1 - u;
      this.allumer(Math.round(xa + (xb - xa) * u), Math.round(ya + (yb - ya) * u), za + (zb - za) * u, t[o + 8] * force, t[o + 9] * force, t[o + 10] * force, sortie);
    }
  }
}
