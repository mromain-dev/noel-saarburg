/**
 * La chambre dessinée par code, en attendant ses images (docs/hub.md ; reprise de scripts/maquette-chambre.ts).
 * Sans Phaser. Une toile garde, pour chaque pixel, sa couleur et la chose à laquelle il appartient : c'est la carte
 * des choses, qui dit quoi griser tant que sa halte n'est pas faite (src/hub/couleurs.ts).
 */
import { type Element, numeroDe } from './couleurs';
import { type Chose, RECTS, type Rect } from './etat';

export type Rgb = readonly [number, number, number];
type Teinte = Rgb | ((x: number, y: number) => Rgb);
type Point = readonly [number, number];

export const LARGEUR = 320;
/** L'image de la chambre occupe le haut de l'écran ; dessous, la bande du journal. */
export const HAUTEUR = 224;
/** Les vitres : le parc se voit dedans. */
export const VITRES: Rect = { x: 112, y: 20, largeur: 96, hauteur: 80 };

export const hex = (h: string): Rgb => {
  const n = Number.parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const mel = (a: Rgb, b: Rgb, u: number): Rgb => [Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u), Math.round(a[2] + (b[2] - a[2]) * u)];

/** Un nombre de 0 à 1, toujours le même pour le même rang : le hasard des dessins, sans graine à porter. */
export const hasard = (n: number) => ((Math.imul(n + 1, 2654435761) >>> 0) % 10000) / 10000;

export class Toile {
  readonly rgb: Uint8Array;
  /** À quelle chose appartient chaque pixel (son numéro dans ELEMENTS). */
  readonly proprio: Uint8Array;
  private courant = 0;
  constructor(
    readonly l = LARGEUR,
    readonly h = HAUTEUR,
  ) {
    this.rgb = new Uint8Array(l * h * 3);
    this.proprio = new Uint8Array(l * h);
  }
  /** Ce qu'on dessine ensuite appartient à cette chose. */
  de(element: Element): void {
    this.courant = numeroDe(element);
  }
  poser(x: number, y: number, c: Rgb, cadre?: Rect): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.l || y >= this.h) return;
    if (cadre && (x < cadre.x || y < cadre.y || x >= cadre.x + cadre.largeur || y >= cadre.y + cadre.hauteur)) return;
    const i = y * this.l + x;
    this.rgb[i * 3] = c[0];
    this.rgb[i * 3 + 1] = c[1];
    this.rgb[i * 3 + 2] = c[2];
    this.proprio[i] = this.courant;
  }
  rect(x: number, y: number, l: number, h: number, c: Rgb, cadre?: Rect): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + l; i++) this.poser(i, j, c, cadre);
  }
  contour(r: Rect, c: Rgb): void {
    this.rect(r.x, r.y, r.largeur, 1, c);
    this.rect(r.x, r.y + r.hauteur - 1, r.largeur, 1, c);
    this.rect(r.x, r.y, 1, r.hauteur, c);
    this.rect(r.x + r.largeur - 1, r.y, 1, r.hauteur, c);
  }
  /** Un polygone plein (les points dans l'ordre). */
  poly(points: readonly Point[], c: Teinte, cadre?: Rect): void {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const xs: number[] = [];
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      });
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.poser(x, y, typeof c === 'function' ? c(x, y) : c, cadre);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: Teinte, cadre?: Rect): void {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) this.poser(cx + x, cy + y, typeof c === 'function' ? c(cx + x, cy + y) : c, cadre);
  }
  ligne(x0: number, y0: number, x1: number, y1: number, c: Rgb, cadre?: Rect, epais = 1): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) for (let e = 0; e < epais; e++) this.poser(x0 + ((x1 - x0) * k) / n + e, y0 + ((y1 - y0) * k) / n, c, cadre);
  }
}

// ---------- La fenêtre : le parc, à l'une des quatre heures ----------

/** Les quatre heures de la fenêtre : le ciel copper (du haut vers le bas), la neige au sol, ce qui est allumé. */
export const HEURES = [
  { ciel: ['#0a0c3a', '#1c2a8a', '#3a4ab8'], sol: '#8a9ae0', ombre: '#5a6ac0', mur: '#b0b8e8', toit: '#1a1c4a', arbre: '#10143a', allume: true, neige: true, astre: null },
  { ciel: ['#04061e', '#101a66', '#2a3aa0'], sol: '#a0b0f0', ombre: '#6070c8', mur: '#c0c8f0', toit: '#141640', arbre: '#0a0c2a', allume: true, neige: false, astre: 'lune' },
  { ciel: ['#3a2a8a', '#c85aa8', '#ffb070'], sol: '#e8c8f0', ombre: '#b090d8', mur: '#f0d8e8', toit: '#3a2a5a', arbre: '#2a1a4a', allume: false, neige: false, astre: null },
  { ciel: ['#3a8af0', '#8ac8ff', '#e8f4ff'], sol: '#eeeeff', ombre: '#a8c0f0', mur: '#ffffff', toit: '#4a4a6a', arbre: '#4a3a3a', allume: false, neige: false, astre: 'soleil' },
] as const;

/** La ligne de l'horizon du parc, et le pied de la balançoire : les sièges, qui bougent, sont posés par l'image. */
export const HORIZON = VITRES.y + Math.round(VITRES.hauteur * 0.62);
export const BALANCOIRE = { x: VITRES.x + 36, y: HORIZON + 18 } as const;

/** Le parc, sans la neige qui tombe ni les sièges de la balançoire. */
function parc(im: Toile, heure: number): void {
  const f = VITRES;
  const h = HEURES[heure];
  const ciel = h.ciel.map(hex);
  const horizon = HORIZON;
  // Le ciel copper : une teinte par ligne.
  for (let y = f.y; y < f.y + f.hauteur; y++) {
    const u = Math.min(1, (y - f.y) / (horizon - f.y));
    im.rect(f.x, y, f.largeur, 1, u < 0.5 ? mel(ciel[0], ciel[1], u * 2) : mel(ciel[1], ciel[2], (u - 0.5) * 2));
  }
  if (heure < 2) for (let k = 0; k < 18; k++) im.poser(f.x + hasard(k) * f.largeur, f.y + hasard(k + 50) * (horizon - f.y - 14), hex('#eeeeff'), f);
  if (h.astre === 'lune') im.ellipse(f.x + 74, f.y + 14, 5, 5, hex('#f4f0d0'), f);
  if (h.astre === 'soleil') {
    const [sx, sy] = [f.x + 44, horizon - 12];
    for (let k = 0; k < 8; k++) im.ligne(sx, sy, sx + Math.cos((k * Math.PI) / 4) * 13, sy + Math.sin((k * Math.PI) / 4) * 13, hex('#fff4b0'), f);
    im.ellipse(sx, sy, 4, 4, hex('#ffffff'), f);
  }
  // Les autres résidences : longues, blanches, toit d'ardoise, soubassement de grès rouge. Une maison rose.
  const residence = (x: number, l: number, mur: Rgb) => {
    im.poly([[x - 2, horizon - 16], [x + 6, horizon - 25], [x + l - 6, horizon - 25], [x + l + 2, horizon - 16]], hex(h.toit), f);
    if (heure !== 3) im.rect(x + 5, horizon - 26, l - 10, 2, hex(h.sol), f);
    im.rect(x, horizon - 16, l, 16, mur, f);
    im.rect(x, horizon - 2, l, 2, hex('#8a3a2a'), f);
    for (let k = 0; k * 9 + 4 < l - 4; k++) im.rect(x + 4 + k * 9, horizon - 12, 4, 5, h.allume && hasard(x + k) < 0.6 ? hex('#ffcc44') : hex(h.toit), f);
  };
  residence(f.x - 6, 42, hex(h.mur));
  residence(f.x + 44, 22, mel(hex(h.mur), hex('#f070a0'), 0.55));
  residence(f.x + 72, 40, hex(h.mur));
  // Le sol sous la neige, et les ombres longues du matin.
  im.rect(f.x, horizon, f.largeur, f.y + f.hauteur - horizon, hex(h.sol), f);
  for (let y = horizon; y < f.y + f.hauteur; y++) for (let x = f.x; x < f.x + f.largeur; x++) if ((x + y * 3) % 11 === 0) im.poser(x, y, hex(h.ombre), f);
  // Les arbres nus.
  const arbre = (x: number, haut: number) => {
    im.ligne(x, horizon + 6, x, horizon + 6 - haut, hex(h.arbre), f, 2);
    for (let k = 0; k < 7; k++) {
      const y = horizon + 6 - haut * (0.35 + k * 0.09);
      const d = (k % 2 ? 1 : -1) * (5 + hasard(x + k) * 9);
      im.ligne(x, y, x + d, y - 6 - hasard(x * 3 + k) * 6, hex(h.arbre), f);
    }
  };
  arbre(f.x + 10, 44);
  arbre(f.x + 86, 40);
  arbre(f.x + 30, 30);
  if (heure === 3) for (const x of [10, 30, 86]) im.ligne(f.x + x, horizon + 6, f.x + x + 26, f.y + f.hauteur, hex(h.ombre), f, 2);
  // Le lampadaire.
  im.ligne(f.x + 70, horizon + 8, f.x + 70, horizon - 14, hex(h.arbre), f);
  im.rect(f.x + 69, horizon - 17, 3, 3, h.allume ? hex('#ffe066') : hex(h.toit), f);
  if (h.allume) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, 1], [1, 1]] as const) im.poser(f.x + 70 + dx, horizon - 16 + dy, hex('#ffcc44'), f);
  // La balançoire : deux pieds en A, la poutre. Les sièges sont posés par l'image : ils bougent.
  const bois = heure === 3 ? hex('#a08040') : mel(hex('#a08040'), hex(h.arbre), 0.5);
  const { x: bx, y: by } = BALANCOIRE;
  im.ligne(bx, by, bx + 5, by - 26, bois, f, 2);
  im.ligne(bx + 10, by, bx + 5, by - 26, bois, f, 2);
  im.ligne(bx + 30, by + 2, bx + 33, by - 25, bois, f, 2);
  im.ligne(bx + 38, by + 2, bx + 33, by - 25, bois, f, 2);
  im.ligne(bx + 5, by - 26, bx + 34, by - 25, bois, f, 2);
  if (heure !== 3) im.ligne(bx + 5, by - 27, bx + 34, by - 26, hex('#eeeeff'), f);
  // La clôture de piquets, au premier plan.
  for (let x = f.x; x < f.x + f.largeur; x += 4) im.rect(x, f.y + f.hauteur - 9, 2, 9, mel(hex('#9a9a5a'), hex(h.arbre), heure === 3 ? 0 : 0.5), f);
  im.rect(f.x, f.y + f.hauteur - 6, f.largeur, 1, mel(hex('#7a7a4a'), hex(h.arbre), heure === 3 ? 0 : 0.5), f);
}

// ---------- Les objets ----------

/** Où sont les deux lampes de chevet : le haut de l'abat-jour. Leur halo est posé par l'image, quand elles brûlent. */
export const LAMPES: readonly Point[] = [[28, 118], [206, 118]];
/** Les ampoules de la guirlande : leur place, et leur rang (pour le cycle des quatre teintes). */
export const GUIRLANDE: readonly Point[] = Array.from({ length: 22 }, (_, k) => {
  const u = k / 21;
  return [Math.floor(VITRES.x - 5 + u * (VITRES.largeur + 10)), Math.floor(VITRES.y - 8 + Math.sin(u * Math.PI * 4) * 2) + 1] as const;
});
export const TEINTES_DE_LA_GUIRLANDE = ['#ff3344', '#ffcc22', '#33ddcc', '#ff66cc'].map(hex);
/** Le poste : son coin en haut à gauche ; son cadran s'allume par l'image. */
export const POSTE = { x: 146, y: 96 } as const;
/** La toupie : le milieu de son bas. */
export const TOUPIE = { x: 128, y: 213 } as const;
/** Le chat : le milieu de son bas ; ses yeux clignent par l'image. */
export const CHAT = { x: 236, y: 160 } as const;

function lampe(im: Toile, x: number, y: number): void {
  im.de('chevets');
  im.rect(x - 7, y + 14, 14, 18, hex('#7a4420'));
  im.de('lampes');
  im.rect(x - 1, y + 6, 2, 8, hex('#ffcc22'));
  im.poly([[x - 4, y - 4], [x + 4, y - 4], [x + 7, y + 6], [x - 7, y + 6]], hex('#fff0a0'));
}

/** Le poste : plastique blanc, poignée, façade bleue, cadran, deux curseurs orange, micro bleu au bout d'un fil en spirale. */
function poste(im: Toile, x: number, y: number): void {
  im.de('poste');
  im.rect(x, y, 28, 38, hex('#eeeeff'));
  im.rect(x + 4, y + 3, 20, 6, hex('#b05a8a'));
  im.rect(x + 3, y + 12, 22, 23, hex('#1e73be'));
  im.rect(x + 5, y + 14, 18, 5, hex('#0a0820'));
  im.rect(x + 6, y + 11, 4, 3, hex('#ff8822'));
  im.rect(x + 17, y + 11, 4, 3, hex('#ff8822'));
  for (let k = 0; k < 6; k++) im.rect(x + 5, y + 21 + k * 2, 18, 1, hex('#66b0ee'));
  for (let k = 0; k < 9; k++) im.poser(x + 28 + k, y + 30 + (k % 2) * 2 + Math.floor(k / 3), hex('#0a0820'));
  im.poly([[x + 37, y + 28], [x + 41, y + 28], [x + 40, y + 38], [x + 38, y + 38]], hex('#1e73be'));
  im.rect(x + 36, y + 25, 6, 4, hex('#888899'));
}

/** Le dinosaure : vert, long cou, une capsule d'argent sur le dos, sa bulle de verre. Couché, il dort : sa trace. */
function dinosaure(im: Toile, x: number, y: number, couche: boolean): void {
  im.de('dinosaure');
  const vert = hex('#2a9a5a');
  const vertSombre = hex('#17603a');
  if (couche) {
    // Couché en rond : la queue ramenée, le cou posé sur le tapis, l'œil fermé.
    im.ligne(x + 4, y + 40, x + 16, y + 36, vertSombre, undefined, 3);
    im.ellipse(x + 26, y + 35, 17, 8, vert);
    im.rect(x + 14, y + 40, 9, 3, vertSombre);
    im.rect(x + 30, y + 40, 9, 3, vertSombre);
    im.ligne(x + 38, y + 34, x + 50, y + 39, vert, undefined, 5);
    im.ellipse(x + 54, y + 40, 5, 3, vert);
    im.rect(x + 54, y + 39, 3, 1, vertSombre);
    im.ellipse(x + 24, y + 27, 15, 8, hex('#c8c8d8'));
    im.ellipse(x + 24, y + 25, 13, 5, hex('#eeeeff'));
    return;
  }
  im.ligne(x + 2, y + 34, x + 16, y + 24, vertSombre, undefined, 3);
  im.ellipse(x + 26, y + 26, 16, 9, vert);
  for (const px of [14, 20, 32, 38]) im.rect(x + px, y + 30, 5, 13, px % 4 ? vertSombre : vert);
  im.ligne(x + 38, y + 22, x + 48, y + 4, vert, undefined, 5);
  im.ellipse(x + 52, y + 4, 5, 3, vert);
  im.poser(x + 53, y + 3, hex('#ffe066'));
  im.ellipse(x + 24, y + 17, 15, 8, hex('#c8c8d8'));
  im.ellipse(x + 24, y + 15, 13, 5, hex('#eeeeff'));
  im.rect(x + 14, y + 17, 1, 6, hex('#888899'));
  im.rect(x + 24, y + 18, 1, 6, hex('#888899'));
  im.rect(x + 34, y + 17, 1, 6, hex('#888899'));
  im.ligne(x + 12, y + 12, x + 8, y + 2, hex('#1e73be'));
  im.ellipse(x + 8, y + 1, 3, 4, hex('#88ccee'));
}

/** La navette : blanche, ailes en delta, verrière sombre, canon orange sur le dos, nez gris. */
function navette(im: Toile, x: number, y: number): void {
  im.de('navette');
  im.poly([[x + 2, y + 16], [x + 30, y + 14], [x + 22, y + 27], [x, y + 28]], hex('#d8d8e8'));
  im.poly([[x + 6, y + 8], [x + 40, y + 6], [x + 62, y + 18], [x + 40, y + 22], [x + 6, y + 22]], hex('#ffffff'));
  im.poly([[x + 52, y + 13], [x + 64, y + 19], [x + 52, y + 20]], hex('#888899'));
  im.poly([[x + 30, y + 8], [x + 42, y + 8], [x + 52, y + 14], [x + 30, y + 14]], hex('#141640'));
  im.rect(x + 2, y + 8, 6, 14, hex('#22335a'));
  im.rect(x + 14, y + 3, 14, 4, hex('#ff5522'));
  im.rect(x + 26, y + 4, 18, 2, hex('#ff5522'));
  im.ellipse(x + 16, y + 17, 3, 3, hex('#ff5522'));
  im.rect(x + 30, y + 18, 18, 2, hex('#1e73be'));
}

/** Le chat en peluche, tout neuf : gris anthracite, plastron clair, grands yeux jaunes, la queue dressée. */
function chat(im: Toile, x: number, y: number): void {
  im.de('chat');
  const gris = hex('#4a4a5a');
  const clair = hex('#b0b0c0');
  im.rect(x + 8, y - 26, 4, 18, gris);
  im.ellipse(x, y - 9, 9, 8, gris);
  im.ellipse(x - 3, y - 22, 8, 7, gris);
  im.poly([[x - 11, y - 26], [x - 9, y - 34], [x - 5, y - 28]], gris);
  im.poly([[x + 5, y - 26], [x + 3, y - 34], [x - 1, y - 28]], gris);
  im.ellipse(x - 3, y - 12, 4, 6, clair);
  im.rect(x - 4, y - 21, 3, 4, clair);
  im.rect(x - 8, y - 24, 3, 3, hex('#ffe066'));
  im.rect(x - 1, y - 24, 3, 3, hex('#ffe066'));
  im.poser(x - 7, y - 23, hex('#0a0a10'));
  im.poser(x, y - 23, hex('#0a0a10'));
  im.rect(x - 8, y - 3, 5, 3, clair);
  im.rect(x + 2, y - 3, 5, 3, clair);
}

/** La toupie : un pommeau, un corps à bandes, une pointe. */
function toupie(im: Toile, x: number, bas: number): void {
  im.de('toupie');
  im.rect(x - 1, bas - 14, 2, 4, hex('#c8c8d8'));
  im.rect(x - 2, bas - 15, 4, 2, hex('#ff3344'));
  im.poly([[x - 3, bas - 4], [x + 3, bas - 4], [x, bas]], hex('#888899'));
  im.ellipse(x, bas - 7, 6, 4, (_, py) => (py < bas - 8 ? hex('#ff3344') : py < bas - 6 ? hex('#ffcc22') : hex('#1e73be')));
  im.poser(x - 3, bas - 9, hex('#ffffff'));
}

/** Les traces que les haltes finies laissent sur les jouets (docs/hub.md, « Les portes »). */
export interface Traces {
  /** La plaine faite : le dinosaure est couché, il dort. */
  dinosaureCouche: boolean;
  /** L'évasion faite : la navette est sur le rebord de la fenêtre, le nez vers le parc. */
  navetteAuRebord: boolean;
}

/** La chambre entière, à son heure, en couleur : ce qui ne bouge pas. Le gris, la neige et les lueurs viennent de l'image. */
export function chambre(heure: number, traces: Traces): Toile {
  const im = new Toile();
  const papier = hex('#b05a8a');
  const papier2 = hex('#c8709a');
  const murDeCote = hex('#8a4478');
  const parquet = hex('#b8703a');
  const parquet2 = hex('#8a4a22');
  const bois = hex('#7a4420');
  const boisClair = hex('#c08040');
  // Le plafond, le mur du fond (papier peint à petits motifs), les murs de côté, le parquet.
  im.de('papier');
  im.rect(0, 0, LARGEUR, HAUTEUR, hex('#5a2a6a'));
  im.poly([[0, 0], [36, 10], [284, 10], [320, 0]], hex('#3a1c50'));
  im.poly([[36, 10], [284, 10], [284, 150], [36, 150]], (x, y) => ((x % 8 === 2 && y % 8 === 2) || (x % 8 === 6 && y % 8 === 6) ? papier2 : papier));
  im.poly([[0, 0], [36, 10], [36, 150], [0, 192]], (x, y) => ((x + y * 2) % 9 === 0 ? papier : murDeCote));
  im.poly([[320, 0], [284, 10], [284, 150], [320, 192]], (x, y) => ((x - y * 2 + 900) % 9 === 0 ? papier : murDeCote));
  im.rect(36, 146, 248, 4, hex('#e8d8c0'));
  im.de('parquet');
  im.poly([[36, 150], [284, 150], [320, 192], [320, 224], [0, 224], [0, 192]], (x, y) => ((y - 150) % 12 === 0 || (x + Math.floor((y - 150) / 12) * 23) % 46 === 0 ? parquet2 : parquet));
  // Deux affiches sans lettres : une fusée, un dinosaure. Elles annoncent les jouets.
  im.de('afficheFusee');
  im.rect(58, 34, 34, 44, hex('#101a66'));
  im.poly([[75, 40], [81, 56], [81, 68], [69, 68], [69, 56]], hex('#eeeeff'));
  im.poly([[69, 68], [81, 68], [75, 76]], hex('#ff8822'));
  im.de('afficheDino');
  im.rect(226, 34, 40, 34, hex('#2a8a5a'));
  im.ellipse(242, 56, 9, 5, hex('#0a4a2a'));
  im.ligne(249, 54, 256, 42, hex('#0a4a2a'), undefined, 3);
  // La fenêtre : le parc derrière, le cadre, la croisée, le rebord, le fil de la guirlande, les rideaux.
  im.de('vue');
  parc(im, heure);
  const f = VITRES;
  im.de('fenetre');
  im.contour({ x: f.x - 3, y: f.y - 3, largeur: f.largeur + 6, hauteur: f.hauteur + 6 }, hex('#ffffff'));
  im.contour({ x: f.x - 2, y: f.y - 2, largeur: f.largeur + 4, hauteur: f.hauteur + 4 }, hex('#e8e8f8'));
  im.contour({ x: f.x - 1, y: f.y - 1, largeur: f.largeur + 2, hauteur: f.hauteur + 2 }, hex('#b8b8d8'));
  im.rect(f.x + f.largeur / 2 - 1, f.y, 3, f.hauteur, hex('#e8e8f8'));
  im.rect(f.x, f.y + 26, f.largeur, 2, hex('#e8e8f8'));
  im.rect(f.x - 6, f.y + f.hauteur + 3, f.largeur + 12, 4, hex('#ffffff'));
  for (const [gx, gy] of GUIRLANDE) {
    im.poser(gx, gy - 1, hex('#1a7a3a'));
    im.rect(gx, gy, 2, 2, hex('#6a6a7a'));
  }
  im.poly([[f.x - 16, f.y - 6], [f.x - 4, f.y - 6], [f.x - 6, f.y + f.hauteur + 8], [f.x - 20, f.y + f.hauteur + 8]], (x) => (x % 3 ? hex('#22b8b0') : hex('#178a88')));
  im.poly([[f.x + f.largeur + 4, f.y - 6], [f.x + f.largeur + 16, f.y - 6], [f.x + f.largeur + 20, f.y + f.hauteur + 8], [f.x + f.largeur + 6, f.y + f.hauteur + 8]], (x) => (x % 3 ? hex('#22b8b0') : hex('#178a88')));
  // Le coffre à jouets sous la fenêtre, et le poste posé dessus.
  im.de('coffre');
  im.rect(126, 134, 68, 24, bois);
  im.rect(126, 134, 68, 4, boisClair);
  im.rect(158, 142, 4, 5, hex('#ffcc22'));
  poste(im, POSTE.x, POSTE.y);
  // Le lit de gauche (couette bleue à étoiles) et sa lampe de chevet.
  im.de('litGauche');
  im.rect(40, 108, 60, 42, bois);
  im.rect(40, 108, 60, 3, boisClair);
  im.poly([[40, 132], [102, 132], [112, 198], [2, 198]], (x, y) => ((x * 7 + y * 13) % 37 === 0 ? hex('#ffe066') : hex('#2a4ad0')));
  im.poly([[2, 198], [112, 198], [112, 208], [2, 208]], bois);
  im.poly([[44, 124], [98, 124], [100, 138], [42, 138]], hex('#eeeeff'));
  lampe(im, LAMPES[0][0], LAMPES[0][1]);
  // Le lit de droite (couette rouge), à demi caché par l'armoire.
  im.de('litDroit');
  im.rect(214, 108, 60, 42, bois);
  im.rect(214, 108, 60, 3, boisClair);
  im.poly([[212, 132], [274, 132], [300, 192], [204, 192]], (x, y) => ((x * 5 + y * 11) % 31 === 0 ? hex('#ffb0a0') : hex('#d82a3a')));
  im.poly([[204, 192], [300, 192], [300, 202], [204, 202]], bois);
  im.poly([[218, 124], [270, 124], [272, 138], [216, 138]], hex('#eeeeff'));
  lampe(im, LAMPES[1][0], LAMPES[1][1]);
  // L'armoire, contre le mur de droite, au premier plan.
  im.de('armoire');
  im.poly([[264, 8], [320, 0], [320, 214], [264, 204]], hex('#6a3618'));
  im.poly([[268, 16], [291, 13], [291, 198], [268, 196]], bois);
  im.poly([[294, 13], [318, 9], [318, 204], [294, 199]], bois);
  im.rect(288, 104, 2, 8, hex('#ffcc22'));
  im.rect(295, 104, 2, 8, hex('#ffcc22'));
  // Le tapis rond, et les jouets.
  im.de('tapis');
  im.ellipse(162, 188, 74, 24, (x, y) => ((x - 162) ** 2 / 74 ** 2 + (y - 188) ** 2 / 24 ** 2 > 0.72 ? hex('#ffcc22') : hex('#1aa0a0')));
  dinosaure(im, 98, 160, traces.dinosaureCouche);
  if (traces.navetteAuRebord) {
    // Sur le rebord de la fenêtre, le nez vers le parc : plus loin, donc deux fois plus petite.
    const loin = new Toile(66, 30);
    navette(loin, 0, 0);
    const n = numeroDe('navette');
    im.de('navette');
    for (let y = 0; y < 30; y += 2)
      for (let x = 0; x < 66; x += 2) {
        const i = y * 66 + x;
        if (loin.proprio[i] === n) im.poser(176 + x / 2, 89 + y / 2, [loin.rgb[i * 3], loin.rgb[i * 3 + 1], loin.rgb[i * 3 + 2]]);
      }
  } else navette(im, 164, 176);
  toupie(im, TOUPIE.x, TOUPIE.y);
  chat(im, CHAT.x, CHAT.y);
  return im;
}

/** Un siège de la balançoire : son crochet sur la poutre, la longueur de ses chaînes, leur écart, son rythme. */
export interface Siege {
  x: number;
  y: number;
  longueur: number;
  ecart: number;
  rythme: number;
  phase: number;
}

/**
 * Le plan de la chambre : son décor, et où sont les choses qui bougent ou qui se touchent. Il y en a deux façons,
 * par code (ici) ou en images (src/hub/images.ts) : l'image de l'écran (src/hub/rendu.ts) ne lit que ce plan.
 */
export interface Plan {
  toile: Toile;
  rects: Readonly<Record<Chose, Rect>>;
  vitres: Rect;
  sieges: readonly Siege[];
  /** Les ampoules de la guirlande : leur place, leur taille en pixels, leur rang dans le cycle. */
  ampoules: readonly (readonly [number, number, number])[];
  tailleDesAmpoules: number;
  lampes: readonly Point[];
  /** Le cadran du poste, s'il se voit, et d'où montent ses ondes. */
  cadran: Rect | null;
  ondes: Point;
  /** Le reflet de la toupie passe ici. */
  toupie: Point;
  /** Les paupières du chat : les pixels à poser quand il cligne des yeux (x, y, couleur). */
  paupieres: readonly (readonly [number, number, Rgb])[];
}

/** Le plan de la chambre dessinée par code. */
export function planParCode(heure: number, traces: Traces): Plan {
  const paupieres: [number, number, Rgb][] = [];
  for (const dx of [-8, -1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) paupieres.push([CHAT.x + dx + i, CHAT.y - 24 + j, j === 2 ? [20, 20, 28] : [74, 74, 90]]);
  return {
    toile: chambre(heure, traces),
    rects: RECTS,
    vitres: VITRES,
    sieges: [
      { x: BALANCOIRE.x + 12, y: BALANCOIRE.y - 25, longueur: 17, ecart: 4, rythme: 1.4, phase: 0 },
      { x: BALANCOIRE.x + 24, y: BALANCOIRE.y - 25, longueur: 17, ecart: 4, rythme: 1.1, phase: 1.7 },
    ],
    ampoules: GUIRLANDE.map(([x, y], k) => [x, y, k] as const),
    tailleDesAmpoules: 2,
    lampes: LAMPES,
    cadran: { x: POSTE.x + 5, y: POSTE.y + 14, largeur: 18, hauteur: 5 },
    ondes: [POSTE.x + 14, POSTE.y - 1],
    toupie: [TOUPIE.x, TOUPIE.y],
    paupieres,
  };
}

/** Le ciel copper derrière les vitres, ses étoiles, sa lune ou son soleil : commun aux deux façons. */
export function ciel(im: Toile, f: Rect, heure: number): void {
  const h = HEURES[heure];
  const teintes = h.ciel.map(hex);
  const horizon = f.y + Math.round(f.hauteur * 0.62);
  for (let y = f.y; y < f.y + f.hauteur; y++) {
    const u = Math.min(1, (y - f.y) / (horizon - f.y));
    im.rect(f.x, y, f.largeur, 1, u < 0.5 ? mel(teintes[0], teintes[1], u * 2) : mel(teintes[1], teintes[2], (u - 0.5) * 2));
  }
  if (heure < 2) for (let k = 0; k < 18; k++) im.poser(f.x + hasard(k) * f.largeur, f.y + hasard(k + 50) * (horizon - f.y - 14), hex('#eeeeff'), f);
  if (h.astre === 'lune') im.ellipse(f.x + Math.round(f.largeur * 0.77), f.y + 12, 4, 4, hex('#f4f0d0'), f);
  if (h.astre === 'soleil') im.ellipse(f.x + Math.round(f.largeur * 0.3), f.y + 16, 4, 4, hex('#ffffff'), f);
}

export { toupie as dessinerLaToupie };
