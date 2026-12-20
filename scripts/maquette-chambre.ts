// La maquette de la chambre (le « hub »), dessinée par code : pour juger la mise en page avant de commander les images.
// Voir docs/hub.md. Usage :
//   node --no-warnings scripts/maquette-chambre.ts
// Écrit, agrandis trois fois :
//   docs/hub-maquette.png   la chambre à l'arrivée (la nuit de Noël), avec la bande du journal
//   docs/hub-zones.png      la même, avec les huit choses à toucher et leur numéro
//   docs/hub-heures.png     la fenêtre aux quatre heures de l'aventure
//   essais/hub/ebauche-animee.png  la même ébauche qui bouge (PNG animé de 10 Mo, hors du dépôt, à ouvrir dans un navigateur) : le chat cligne des yeux
//                           et penche la tête, la neige tombe, les sièges se balancent, la guirlande clignote, les jouets vivent.
//   docs/hub-ebauche.png    l'ébauche de l'écran : l'image de la chambre faite avec Canva, convertie à la taille du jeu,
//                           les trois objets de la planche de Canva (assets/sources/hub-jouets-canva.png) s'ils existent,
//                           le parc de Canva (assets/sources/hub-parc-canva.png) s'il existe, sinon dessiné par code ;
//                           le chat encore dessiné par code. Seulement si la conversion existe :
//                           npm run images -- assets/sources/hub-chambre-canva.png essais/hub/chambre --hauteur 224 --total 200 --fixes "#eeeeff,#ff00ff"
//   docs/hub-couleurs.png   la chambre qui reprend ses couleurs (docs/hub.md, « Les couleurs qui reviennent ») : l'ébauche en noir et blanc
//                           à l'arrivée, puis après chaque épreuve, à sa bonne heure ; la toupie et la boule à neige dessinées par code.
//   essais/hub/couleurs-formes.png  les choses de la chambre, chacune de sa teinte, pour relever les formes de MEUBLES.
//   assets/chambre/regard-0.png à regard-3.png  la chambre en couleur aux quatre heures, pour le regard du passage,
//                           et assets/chambre/choses.png, la carte des choses (src/passage/regard.ts).
// Les rectangles de ZONES sont ceux de docs/hub.md : les changer ici, relancer, puis reporter dans le document.
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { PNG } from 'pngjs';
import { glyphPixels } from '../src/gfx/glyphs.ts';
import { COULEURS_DU_REGARD, PAS_DE_LA_CARTE } from '../src/passage/regard.ts';
import { coupeMediane, dedoublonner, plusProche } from './outils-images.mjs';
import { bayer } from '../src/gfx/palette.ts';
import { CHOSES, type Chose, FIL, heure, type Halte, RETOURS } from '../src/jeu/progression.ts';

type Rgb = readonly [number, number, number];
interface Rect {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

const W = 320;
const H = 256;
const ZOOM = 3;

/** L'image de la chambre occupe le haut de l'écran ; dessous, la bande du journal (comme la pièce de la ville). */
const IMAGE: Rect = { x: 0, y: 0, largeur: 320, hauteur: 224 };
const FENETRE: Rect = { x: 112, y: 20, largeur: 96, hauteur: 80 };

/** Les huit choses à toucher, de gauche à droite : l'ordre du curseur, et des touches 1 à 8. */
const ZONES: readonly { nom: string; rect: Rect }[] = [
  { nom: 'lit de gauche', rect: { x: 4, y: 108, largeur: 106, hauteur: 92 } },
  { nom: 'dinosaure', rect: { x: 96, y: 158, largeur: 58, hauteur: 46 } },
  { nom: 'poste', rect: { x: 142, y: 96, largeur: 40, hauteur: 40 } },
  { nom: 'fenêtre', rect: FENETRE },
  { nom: 'navette', rect: { x: 162, y: 172, largeur: 68, hauteur: 34 } },
  { nom: 'lit de droite', rect: { x: 206, y: 108, largeur: 56, hauteur: 84 } },
  { nom: 'chat', rect: { x: 222, y: 124, largeur: 28, hauteur: 38 } },
  { nom: 'armoire', rect: { x: 262, y: 6, largeur: 58, hauteur: 202 } },
];

const hex = (h: string): Rgb => {
  const n = Number.parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mel = (a: Rgb, b: Rgb, u: number): Rgb => [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * u)) as unknown as Rgb;

class Image {
  readonly d: Uint8Array;
  readonly l: number;
  readonly h: number;
  /** Pour la chambre qui reprend ses couleurs : à quelle chose appartient chaque pixel (voir ELEMENTS). */
  readonly proprio: Uint8Array;
  /** La chose qu'on dessine en ce moment : chaque pixel posé lui appartient. */
  courant = 0;
  constructor(l: number, h: number) {
    this.l = l;
    this.h = h;
    this.d = new Uint8Array(l * h * 3);
    this.proprio = new Uint8Array(l * h);
  }
  poser(x: number, y: number, c: Rgb, cadre?: Rect): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.l || y >= this.h) return;
    if (cadre && (x < cadre.x || y < cadre.y || x >= cadre.x + cadre.largeur || y >= cadre.y + cadre.hauteur)) return;
    this.d.set(c, (y * this.l + x) * 3);
    this.proprio[y * this.l + x] = this.courant;
  }
  rect(x: number, y: number, l: number, h: number, c: Rgb, cadre?: Rect): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + l; i++) this.poser(i, j, c, cadre);
  }
  contour(r: Rect, c: Rgb): void {
    for (let i = r.x; i < r.x + r.largeur; i++) {
      this.poser(i, r.y, c);
      this.poser(i, r.y + r.hauteur - 1, c);
    }
    for (let j = r.y; j < r.y + r.hauteur; j++) {
      this.poser(r.x, j, c);
      this.poser(r.x + r.largeur - 1, j, c);
    }
  }
  /** Un polygone plein (les points dans l'ordre). */
  poly(points: readonly (readonly [number, number])[], c: Rgb | ((x: number, y: number) => Rgb), cadre?: Rect): void {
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
  ellipse(cx: number, cy: number, rx: number, ry: number, c: Rgb | ((x: number, y: number) => Rgb), cadre?: Rect): void {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) this.poser(cx + x, cy + y, typeof c === 'function' ? c(cx + x, cy + y) : c, cadre);
  }
  ligne(x0: number, y0: number, x1: number, y1: number, c: Rgb, cadre?: Rect, epais = 1): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) for (let e = 0; e < epais; e++) this.poser(x0 + ((x1 - x0) * k) / n + e, y0 + ((y1 - y0) * k) / n, c, cadre);
  }
  /** Écrit en police du jeu : en majuscules, comme le journal de la ville. */
  texte(t: string, x: number, y: number, c: Rgb, ombre: Rgb | null = [8, 6, 20]): void {
    [...t.replace(/[’‘]/g, "'").toUpperCase()].forEach((ch, i) => {
      for (const [gx, gy] of glyphPixels(ch)) {
        if (ombre) this.poser(x + i * 6 + gx + 1, y + gy + 1, ombre);
        this.poser(x + i * 6 + gx, y + gy, c);
      }
    });
  }
  ecrire(chemin: string, zoom = ZOOM): void {
    const png = new PNG({ width: this.l * zoom, height: this.h * zoom });
    for (let y = 0; y < png.height; y++)
      for (let x = 0; x < png.width; x++) {
        const o = (Math.floor(y / zoom) * this.l + Math.floor(x / zoom)) * 3;
        png.data.set([this.d[o], this.d[o + 1], this.d[o + 2], 255], (y * png.width + x) * 4);
      }
    writeFileSync(chemin, PNG.sync.write(png));
    console.log(`${chemin} : ${png.width} × ${png.height}`);
  }
}

const hasard = (n: number) => ((Math.imul(n + 1, 2654435761) >>> 0) % 10000) / 10000;

// ---------- La fenêtre : le parc, à l'une des quatre heures ----------

/** Les quatre heures de la fenêtre : le ciel copper (du haut vers le bas), la neige au sol, ce qui est allumé. */
const HEURES = [
  { nom: '0 NUIT DE NOËL', ciel: ['#0a0c3a', '#1c2a8a', '#3a4ab8'], sol: '#8a9ae0', ombre: '#5a6ac0', mur: '#b0b8e8', toit: '#1a1c4a', arbre: '#10143a', allume: true, neige: true, astre: null },
  { nom: '1 NUIT CLAIRE', ciel: ['#04061e', '#101a66', '#2a3aa0'], sol: '#a0b0f0', ombre: '#6070c8', mur: '#c0c8f0', toit: '#141640', arbre: '#0a0c2a', allume: true, neige: false, astre: 'lune' },
  { nom: '2 AUBE', ciel: ['#3a2a8a', '#c85aa8', '#ffb070'], sol: '#e8c8f0', ombre: '#b090d8', mur: '#f0d8e8', toit: '#3a2a5a', arbre: '#2a1a4a', allume: false, neige: false, astre: null },
  { nom: '3 MATIN DE NOËL', ciel: ['#3a8af0', '#8ac8ff', '#e8f4ff'], sol: '#eeeeff', ombre: '#a8c0f0', mur: '#ffffff', toit: '#4a4a6a', arbre: '#4a3a3a', allume: false, neige: false, astre: 'soleil' },
] as const;

function parc(im: Image, f: Rect, heure: number, balance = 0): void {
  const h = HEURES[heure];
  const ciel = h.ciel.map(hex);
  const horizon = f.y + Math.round(f.hauteur * 0.62);
  // Le ciel copper : une teinte par ligne.
  for (let y = f.y; y < f.y + f.hauteur; y++) {
    const u = Math.min(1, (y - f.y) / (horizon - f.y));
    const c = u < 0.5 ? mel(ciel[0], ciel[1], u * 2) : mel(ciel[1], ciel[2], (u - 0.5) * 2);
    im.rect(f.x, y, f.largeur, 1, c);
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
  // La balançoire : deux pieds en A, la poutre, deux sièges au bout de leurs chaînes.
  const bois = heure === 3 ? hex('#a08040') : mel(hex('#a08040'), hex(h.arbre), 0.5);
  const [bx, by] = [f.x + 36, horizon + 18];
  im.ligne(bx, by, bx + 5, by - 26, bois, f, 2);
  im.ligne(bx + 10, by, bx + 5, by - 26, bois, f, 2);
  im.ligne(bx + 30, by + 2, bx + 33, by - 25, bois, f, 2);
  im.ligne(bx + 38, by + 2, bx + 33, by - 25, bois, f, 2);
  im.ligne(bx + 5, by - 26, bx + 34, by - 25, bois, f, 2);
  if (heure !== 3) im.ligne(bx + 5, by - 27, bx + 34, by - 26, hex('#eeeeff'), f);
  for (const [k, sens] of [[12, 1], [24, -0.6]] as const) {
    const d = Math.round(balance * sens);
    im.ligne(bx + k, by - 25, bx + k + d, by - 8, hex(h.arbre), f);
    im.ligne(bx + k + 4, by - 25, bx + k + 4 + d, by - 8, hex(h.arbre), f);
    im.rect(bx + k - 1 + d, by - 8, 7, 2, hex('#2a2a3a'), f);
  }
  // La clôture de piquets, au premier plan.
  for (let x = f.x; x < f.x + f.largeur; x += 4) im.rect(x, f.y + f.hauteur - 9, 2, 9, mel(hex('#9a9a5a'), hex(h.arbre), heure === 3 ? 0 : 0.5), f);
  im.rect(f.x, f.y + f.hauteur - 6, f.largeur, 1, mel(hex('#7a7a4a'), hex(h.arbre), heure === 3 ? 0 : 0.5), f);
  if (h.neige) for (let k = 0; k < 46; k++) im.poser(f.x + hasard(k + 200) * f.largeur, f.y + hasard(k + 300) * f.hauteur, hex('#eeeeff'), f);
}

// ---------- La chambre ----------

function chambre(heure: number): Image {
  const im = new Image(W, H);
  const papier = hex('#b05a8a');
  const papier2 = hex('#c8709a');
  const sombre = hex('#5a2a6a');
  const murDeCote = hex('#8a4478');
  const parquet = hex('#b8703a');
  const parquet2 = hex('#8a4a22');
  const bois = hex('#7a4420');
  const boisClair = hex('#c08040');
  // Le plafond, le mur du fond (papier peint à petits motifs), les murs de côté, le parquet.
  im.rect(0, 0, W, IMAGE.hauteur, sombre);
  im.poly([[0, 0], [36, 10], [284, 10], [320, 0]], hex('#3a1c50'));
  im.poly([[36, 10], [284, 10], [284, 150], [36, 150]], (x, y) => ((x % 8 === 2 && y % 8 === 2) || (x % 8 === 6 && y % 8 === 6) ? papier2 : papier));
  im.poly([[0, 0], [36, 10], [36, 150], [0, 192]], (x, y) => ((x + y * 2) % 9 === 0 ? papier : murDeCote));
  im.poly([[320, 0], [284, 10], [284, 150], [320, 192]], (x, y) => ((x - y * 2 + 900) % 9 === 0 ? papier : murDeCote));
  im.poly([[36, 150], [284, 150], [320, 192], [320, 224], [0, 224], [0, 192]], (x, y) => ((y - 150) % 12 === 0 || (x + Math.floor((y - 150) / 12) * 23) % 46 === 0 ? parquet2 : parquet));
  im.rect(36, 146, 248, 4, hex('#e8d8c0'));
  // Deux affiches : une fusée, un dinosaure. Elles annoncent les jouets.
  im.rect(58, 34, 34, 44, hex('#101a66'));
  im.poly([[75, 40], [81, 56], [81, 68], [69, 68], [69, 56]], hex('#eeeeff'));
  im.poly([[69, 68], [81, 68], [75, 76]], hex('#ff8822'));
  im.rect(226, 34, 40, 34, hex('#2a8a5a'));
  im.ellipse(242, 56, 9, 5, hex('#0a4a2a'));
  im.ligne(249, 54, 256, 42, hex('#0a4a2a'), undefined, 3);
  // La fenêtre : le parc derrière, le cadre, la croisée, le rebord, la guirlande, les rideaux.
  parc(im, FENETRE, heure, 2);
  const f = FENETRE;
  im.contour({ x: f.x - 3, y: f.y - 3, largeur: f.largeur + 6, hauteur: f.hauteur + 6 }, hex('#ffffff'));
  im.contour({ x: f.x - 2, y: f.y - 2, largeur: f.largeur + 4, hauteur: f.hauteur + 4 }, hex('#e8e8f8'));
  im.contour({ x: f.x - 1, y: f.y - 1, largeur: f.largeur + 2, hauteur: f.hauteur + 2 }, hex('#b8b8d8'));
  im.rect(f.x + f.largeur / 2 - 1, f.y, 3, f.hauteur, hex('#e8e8f8'));
  im.rect(f.x, f.y + 26, f.largeur, 2, hex('#e8e8f8'));
  im.rect(f.x - 6, f.y + f.hauteur + 3, f.largeur + 12, 4, hex('#ffffff'));
  for (let k = 0; k < 22; k++) {
    const u = k / 21;
    const [gx, gy] = [f.x - 5 + u * (f.largeur + 10), f.y - 8 + Math.sin(u * Math.PI * 4) * 2];
    im.poser(gx, gy, hex('#1a7a3a'));
    im.rect(gx, gy + 1, 2, 2, hex(['#ff3344', '#ffcc22', '#33ddcc', '#ff66cc'][k % 4]));
  }
  im.poly([[f.x - 16, f.y - 6], [f.x - 4, f.y - 6], [f.x - 6, f.y + f.hauteur + 8], [f.x - 20, f.y + f.hauteur + 8]], (x) => (x % 3 ? hex('#22b8b0') : hex('#178a88')));
  im.poly([[f.x + f.largeur + 4, f.y - 6], [f.x + f.largeur + 16, f.y - 6], [f.x + f.largeur + 20, f.y + f.hauteur + 8], [f.x + f.largeur + 6, f.y + f.hauteur + 8]], (x) => (x % 3 ? hex('#22b8b0') : hex('#178a88')));
  // Le coffre à jouets sous la fenêtre, et le poste posé dessus.
  im.rect(126, 134, 68, 24, bois);
  im.rect(126, 134, 68, 4, boisClair);
  im.rect(158, 142, 4, 5, hex('#ffcc22'));
  poste(im, 146, 96);
  // Le lit de gauche (couette bleue à étoiles) et sa lampe de chevet.
  im.rect(40, 108, 60, 42, bois);
  im.rect(40, 108, 60, 3, boisClair);
  im.poly([[40, 132], [102, 132], [112, 198], [2, 198]], (x, y) => ((x * 7 + y * 13) % 37 === 0 ? hex('#ffe066') : hex('#2a4ad0')));
  im.poly([[2, 198], [112, 198], [112, 208], [2, 208]], bois);
  im.poly([[44, 124], [98, 124], [100, 138], [42, 138]], hex('#eeeeff'));
  lampe(im, 28, 118);
  // Le lit de droite (couette rouge), à demi caché par l'armoire.
  im.rect(214, 108, 60, 42, bois);
  im.rect(214, 108, 60, 3, boisClair);
  im.poly([[212, 132], [274, 132], [300, 192], [204, 192]], (x, y) => ((x * 5 + y * 11) % 31 === 0 ? hex('#ffb0a0') : hex('#d82a3a')));
  im.poly([[204, 192], [300, 192], [300, 202], [204, 202]], bois);
  im.poly([[218, 124], [270, 124], [272, 138], [216, 138]], hex('#eeeeff'));
  lampe(im, 206, 118);
  // L'armoire, contre le mur de droite, au premier plan.
  im.poly([[264, 8], [320, 0], [320, 214], [264, 204]], hex('#6a3618'));
  im.poly([[268, 16], [291, 13], [291, 198], [268, 196]], bois);
  im.poly([[294, 13], [318, 9], [318, 204], [294, 199]], bois);
  im.rect(288, 104, 2, 8, hex('#ffcc22'));
  im.rect(295, 104, 2, 8, hex('#ffcc22'));
  // Le tapis rond, et les deux jouets.
  im.ellipse(162, 188, 74, 24, (x, y) => (((x - 162) ** 2 / 74 ** 2 + (y - 188) ** 2 / 24 ** 2 > 0.72) ? hex('#ffcc22') : hex('#1aa0a0')));
  dinosaure(im, 98, 160);
  navette(im, 164, 176);
  chat(im, 236, 160);
  // La bande du journal.
  im.rect(0, IMAGE.hauteur, W, H - IMAGE.hauteur, hex('#0a0820'));
  im.rect(0, IMAGE.hauteur, W, 1, hex('#ffcc44'));
  return im;
}

function lampe(im: Image, x: number, y: number): void {
  im.rect(x - 7, y + 14, 14, 18, hex('#7a4420'));
  im.rect(x - 1, y + 6, 2, 8, hex('#ffcc22'));
  im.poly([[x - 4, y - 4], [x + 4, y - 4], [x + 7, y + 6], [x - 7, y + 6]], hex('#fff0a0'));
  for (let k = 0; k < 40; k++) im.poser(x - 14 + hasard(k + x) * 28, y - 12 + hasard(k + x + 99) * 26, hex('#ffcc66'));
  im.poly([[x - 4, y - 4], [x + 4, y - 4], [x + 7, y + 6], [x - 7, y + 6]], hex('#fff0a0'));
}

/** Le poste : plastique blanc, poignée, façade bleue, cadran, deux curseurs orange, micro bleu au bout d'un fil en spirale. */
function poste(im: Image, x: number, y: number): void {
  im.rect(x, y, 28, 38, hex('#eeeeff'));
  im.rect(x + 4, y + 3, 20, 6, hex('#b05a8a'));
  im.rect(x + 3, y + 12, 22, 23, hex('#1e73be'));
  im.rect(x + 5, y + 14, 18, 5, hex('#0a0820'));
  im.rect(x + 13, y + 14, 1, 5, hex('#ff3344'));
  im.rect(x + 6, y + 11, 4, 3, hex('#ff8822'));
  im.rect(x + 17, y + 11, 4, 3, hex('#ff8822'));
  for (let k = 0; k < 6; k++) im.rect(x + 5, y + 21 + k * 2, 18, 1, hex('#66b0ee'));
  for (let k = 0; k < 9; k++) im.poser(x + 28 + k, y + 30 + (k % 2) * 2 + Math.floor(k / 3), hex('#0a0820'));
  im.poly([[x + 37, y + 28], [x + 41, y + 28], [x + 40, y + 38], [x + 38, y + 38]], hex('#1e73be'));
  im.rect(x + 36, y + 25, 6, 4, hex('#888899'));
}

/** Le dinosaure : vert, long cou, une capsule d'argent sur le dos, sa bulle de verre. */
function dinosaure(im: Image, x: number, y: number): void {
  const vert = hex('#2a9a5a');
  const vertSombre = hex('#17603a');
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
function navette(im: Image, x: number, y: number): void {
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

/** Le chat en peluche : gris anthracite, plastron clair, grands yeux jaunes, la queue dressée. Ici, tout neuf. */
function chat(im: Image, x: number, y: number): void {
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

// ---------- La chambre qui reprend ses couleurs ----------

/**
 * Les choses de la chambre qui passent du noir et blanc à la couleur (docs/hub.md, « Les couleurs qui reviennent »).
 * La première, la vue par la fenêtre, est toujours en couleur, comme les ondes du poste et la bande du journal.
 */
const ELEMENTS = CHOSES;
type Element = Chose;
const numero = (e: Element) => ELEMENTS.indexOf(e);

type Forme = { poly: readonly (readonly [number, number])[] } | { ellipse: readonly [number, number, number, number] };

/**
 * Les meubles sur l'image de Canva de la chambre (relevés à l'œil ; à refaire sur l'image gardée). La première forme
 * qui contient un pixel le prend : l'armoire passe devant le lit, les lits devant les tables de chevet.
 * Ce qui reste est le parquet (sous la plinthe) ou le papier peint.
 */
const MEUBLES: readonly (readonly [Element, readonly Forme[]])[] = [
  ['armoire', [{ poly: [[290, 26], [300, 21], [320, 17], [320, 212], [290, 192]] }]],
  ['fenetre', [{ poly: [[100, 0], [209, 0], [209, 104], [190, 104], [190, 90], [118, 90], [118, 104], [100, 104]] }]],
  ['lampes', [
    { poly: [[76, 77], [89, 77], [92, 91], [74, 91]] },
    { poly: [[77, 91], [89, 91], [89, 104], [77, 104]] },
    { poly: [[212, 77], [225, 77], [228, 91], [210, 91]] },
    { poly: [[213, 91], [225, 91], [225, 104], [213, 104]] },
  ]],
  ['litGauche', [{ poly: [[0, 108], [11, 100], [11, 82], [18, 82], [18, 86], [64, 86], [64, 82], [71, 82], [72, 100], [77, 110], [77, 146], [73, 163], [60, 166], [60, 187], [51, 187], [51, 175], [0, 175]] }]],
  ['litDroit', [{ poly: [[229, 82], [236, 82], [236, 86], [282, 86], [282, 82], [290, 82], [290, 178], [247, 178], [247, 187], [239, 187], [239, 172], [226, 170], [223, 150], [224, 120], [229, 105]] }]],
  ['chevets', [{ poly: [[71, 100], [97, 100], [97, 135], [71, 135]] }, { poly: [[205, 100], [231, 100], [231, 135], [205, 135]] }]],
  ['coffre', [{ poly: [[115, 97], [193, 97], [193, 135], [115, 135]] }]],
  ['afficheFusee', [{ poly: [[36, 18], [74, 18], [74, 69], [36, 69]] }]],
  ['afficheDino', [{ poly: [[228, 18], [271, 18], [271, 69], [228, 69]] }]],
  ['tapis', [{ ellipse: [152, 185, 70, 32] }]],
];
/** La plinthe : en dessous, le parquet. */
const PLINTHE = 133;

function dansLaForme(f: Forme, x: number, y: number): boolean {
  if ('ellipse' in f) {
    const [cx, cy, rx, ry] = f.ellipse;
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  }
  let dedans = false;
  f.poly.forEach((a, i) => {
    const b = f.poly[(i + 1) % f.poly.length];
    if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) dedans = !dedans;
  });
  return dedans;
}

/** À quelle chose appartient un pixel du décor (hors des vitres). */
function meubleEn(x: number, y: number): Element {
  for (const [e, formes] of MEUBLES) if (formes.some((f) => dansLaForme(f, x + 0.5, y + 0.5))) return e;
  return y >= PLINTHE ? 'parquet' : 'papier';
}

/** Le noir et blanc : la clarté de chaque pixel, en 32 gris (qui se comptent avec les 256 couleurs de la ligne). */
function griser(im: Image, enCouleur: ReadonlySet<number>): void {
  for (let i = 0; i < IMAGE.largeur * IMAGE.hauteur; i++) {
    if (enCouleur.has(im.proprio[i])) continue;
    const [r, g, b] = im.d.subarray(i * 3, i * 3 + 3);
    const gris = Math.round((Math.round(((0.299 * r + 0.587 * g + 0.114 * b) / 255) * 31) * 255) / 31);
    im.d.set([gris, gris, gris], i * 3);
  }
}

/** Les choses en couleur une fois cette halte finie. */
function enCouleurApres(halte: Halte): Set<number> {
  const rang = RETOURS.findIndex(([h]) => h === halte);
  return new Set([numero('vue'), ...RETOURS.slice(0, rang + 1).flatMap(([, es]) => es.map(numero))]);
}

/** La toupie (nouvelle, dessinée par code en attendant son image) : un pommeau, un corps à bandes, une pointe. Posée par le milieu de son bas. */
function toupie(im: Image, x: number, bas: number): void {
  im.rect(x - 1, bas - 14, 2, 4, hex('#c8c8d8'));
  im.rect(x - 2, bas - 15, 4, 2, hex('#ff3344'));
  im.poly([[x - 3, bas - 4], [x + 3, bas - 4], [x, bas]], hex('#888899'));
  im.ellipse(x, bas - 7, 6, 4, (_, py) => (py < bas - 8 ? hex('#ff3344') : py < bas - 6 ? hex('#ffcc22') : hex('#1e73be')));
  im.poser(x - 3, bas - 9, hex('#ffffff'));
}

/** La boule à neige (nouvelle, dessinée par code) : un socle, une bulle de verre, un petit chalet sans neige, sa fenêtre éteinte. */
function bouleANeige(im: Image, x: number, bas: number): void {
  im.poly([[x - 5, bas - 3], [x + 6, bas - 3], [x + 5, bas], [x - 4, bas]], hex('#8a3a2a'));
  im.ellipse(x, bas - 8, 5, 5, hex('#9ad0f0'));
  im.rect(x - 4, bas - 5, 9, 2, hex('#3a7a4a'));
  im.rect(x - 2, bas - 8, 4, 3, hex('#8a4a22'));
  im.poly([[x - 3, bas - 8], [x + 3, bas - 8], [x, bas - 11]], hex('#b03a2a'));
  im.poser(x - 1, bas - 7, hex('#2a2a3a'));
  im.poser(x - 3, bas - 11, hex('#ffffff'));
}

/** Où poser les deux jouets nouveaux : le milieu de leur bas. La boule sur le coffre (la table de chevet est prise par la lampe). */
const PLACE_DE_LA_TOUPIE = [128, 213] as const;
const PLACE_DE_LA_BOULE = [131, 100] as const;

// ---------- Les trois images ----------

const maquette = chambre(0);
maquette.texte('Une chambre. Deux lits. Dehors, il neige sur le parc.', 1, IMAGE.hauteur + 5, hex('#eeeeff'));
maquette.texte('Sur le coffre, un petit poste grésille.', 1, IMAGE.hauteur + 18, hex('#ffcc44'));
maquette.ecrire('docs/hub-maquette.png');

const zones = chambre(0);
ZONES.forEach((z, i) => {
  zones.contour(z.rect, hex('#ffff00'));
  zones.rect(z.rect.x, z.rect.y, 9, 11, hex('#ffff00'));
  zones.texte(String(i + 1), z.rect.x + 2, z.rect.y + 2, hex('#0a0820'), null);
});
zones.texte('1 LIT  2 DINOSAURE  3 POSTE  4 FENÊTRE', 1, IMAGE.hauteur + 5, hex('#ffff00'));
zones.texte('5 NAVETTE  6 LIT  7 CHAT  8 ARMOIRE', 1, IMAGE.hauteur + 18, hex('#ffff00'));
zones.ecrire('docs/hub-zones.png');

const marge = 8;
const heures = new Image(marge + HEURES.length * (FENETRE.largeur + marge), FENETRE.hauteur + 2 * marge + 14);
heures.rect(0, 0, heures.l, heures.h, hex('#0a0820'));
HEURES.forEach((h, k) => {
  const cadre = { x: marge + k * (FENETRE.largeur + marge), y: marge, largeur: FENETRE.largeur, hauteur: FENETRE.hauteur };
  parc(heures, cadre, k, [2, 0, -2, 4][k]);
  heures.contour({ x: cadre.x - 1, y: cadre.y - 1, largeur: cadre.largeur + 2, hauteur: cadre.hauteur + 2 }, hex('#e8e8f8'));
  heures.texte(h.nom.slice(0, 16), cadre.x, cadre.y + cadre.hauteur + 5, hex('#ffcc44'));
});
heures.ecrire('docs/hub-heures.png');

// ---------- L'ébauche : l'image de Canva, le parc et les objets par code ----------

/** Où poser les objets sur l'image de Canva (relevé à l'œil ; à refaire sur l'image gardée). */
const PLACES = { dinosaure: [92, 150], navette: [150, 176], chat: [250, 152] } as const;

const CONVERSION = 'essais/hub/chambre.png';
/** La planche des trois objets faite avec Canva (le poste, le dinosaure, la navette), sur fond uni. */
const PLANCHE = 'assets/sources/hub-jouets-canva.png';
/** Le parc fait avec Canva : de jour, le ciel d'une teinte unie. */
const PARC = 'assets/sources/hub-parc-canva.png';
/** La largeur de chaque objet dans le jeu, et le milieu de son bas sur l'image de la chambre. */
const LARGEURS = [26, 56, 64] as const;
const PIEDS = [[172, 100], [118, 198], [192, 206]] as const;
/** La planche du chat tout neuf faite avec Canva : quatre poses (yeux ouverts, fermés, tête penchée, queue de l'autre côté). */
const CHAT = 'assets/sources/hub-chat-canva.png';
const HAUTEUR_DU_CHAT = 34;
/** Le chat se pose par son coin bas gauche, sur le lit de droite. */
const PLACE_DU_CHAT = [246, 138] as const;
/** Les crochets des deux sièges sur l'image du parc (x, y), leur nombre de balancements par boucle, leur phase. */
const SIEGES = [[770, 890, 2, 0], [1125, 890, 3, 1.7]] as const;

interface Morceau {
  png: { width: number; height: number; data: Uint8Array | Buffer };
  x: number;
  y: number;
  l: number;
  h: number;
  fond: Rgb;
  /** Pour une planche : le numéro de l'objet de chaque pixel, et celui de ce morceau. Un pixel d'un autre objet compte comme du fond. */
  objets?: Int32Array;
  numero?: number;
}

const couleurDuFond = (m: Morceau, x: number, y: number) => {
  const o = (y * m.png.width + x) * 4;
  return Math.abs(m.png.data[o] - m.fond[0]) + Math.abs(m.png.data[o + 1] - m.fond[1]) + Math.abs(m.png.data[o + 2] - m.fond[2]) < 110;
};
const estDuFond = (m: Morceau, x: number, y: number) => (m.objets ? m.objets[y * m.png.width + x] !== m.numero : couleurDuFond(m, x, y));

/** Découpe la planche en objets : les trois plus grandes taches qui ne sont pas du fond, de gauche à droite. */
function jouetsDeLaPlanche(png: PNG, combien = 3): Morceau[] {
  const o0 = (4 * png.width + 4) * 4;
  const tout: Morceau = { png, x: 0, y: 0, l: png.width, h: png.height, fond: [png.data[o0], png.data[o0 + 1], png.data[o0 + 2]] };
  const objets = new Int32Array(png.width * png.height);
  const taches: { numero: number; aire: number; x0: number; y0: number; x1: number; y1: number }[] = [];
  const pile: number[] = [];
  for (let depart = 0; depart < objets.length; depart++) {
    if (objets[depart] || couleurDuFond(tout, depart % png.width, Math.floor(depart / png.width))) continue;
    const t = { numero: taches.length + 1, aire: 0, x0: png.width, y0: png.height, x1: 0, y1: 0 };
    objets[depart] = t.numero;
    pile.push(depart);
    while (pile.length) {
      const n = pile.pop()!;
      const [x, y] = [n % png.width, Math.floor(n / png.width)];
      t.aire++;
      [t.x0, t.y0, t.x1, t.y1] = [Math.min(t.x0, x), Math.min(t.y0, y), Math.max(t.x1, x), Math.max(t.y1, y)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const [i, j] = [x + dx, y + dy];
        if (i < 0 || j < 0 || i >= png.width || j >= png.height || objets[j * png.width + i] || couleurDuFond(tout, i, j)) continue;
        objets[j * png.width + i] = t.numero;
        pile.push(j * png.width + i);
      }
    }
    taches.push(t);
  }
  return taches
    .sort((a, b) => b.aire - a.aire)
    .slice(0, combien)
    .sort((a, b) => a.x0 - b.x0)
    .map((t) => ({ ...tout, x: t.x0, y: t.y0, l: t.x1 - t.x0 + 1, h: t.y1 - t.y0 + 1, objets, numero: t.numero }));
}

/** Où un point de l'image du parc tombe à l'écran. */
type VersLEcran = (sx: number, sy: number) => [number, number];

/** La teinte du parc de Canva (dessiné de jour) à chaque heure : la nuit, la nuit claire, l'aube, le matin tel quel. */
const TEINTES: readonly ((c: readonly number[]) => Rgb)[] = [
  ([r, g, b]) => [r * 0.4 + 10, g * 0.48 + 18, b * 0.62 + 60],
  ([r, g, b]) => [r * 0.46 + 8, g * 0.54 + 16, b * 0.68 + 66],
  ([r, g, b]) => [r * 0.64 + 52, g * 0.5 + 22, b * 0.56 + 62],
  ([r, g, b]) => [r, g, b],
];

/**
 * Le parc de Canva derrière les vitres, à l'une des quatre heures : l'image de jour, réduite à la hauteur des vitres et centrée,
 * teintée d'un seul calcul (dans le jeu, ce sera une table de correspondance dans la palette) ;
 * le ciel uni laisse voir le ciel copper déjà peint.
 */
function parcDeCanva(im: Image, vitres: Rect, png: PNG, heure = 0): VersLEcran {
  const o0 = (4 * png.width + 4) * 4;
  const m: Morceau = { png, x: 0, y: 0, l: png.width, h: png.height, fond: [png.data[o0], png.data[o0 + 1], png.data[o0 + 2]] };
  const e = png.height / vitres.hauteur;
  const gauche = png.width / 2 - (vitres.largeur / 2) * e;
  for (let j = 0; j < vitres.hauteur; j++)
    for (let i = 0; i < vitres.largeur; i++) {
      const somme = [0, 0, 0];
      let [pleins, total] = [0, 0];
      const pas = Math.max(1, Math.floor(e / 4));
      for (let y = Math.floor(j * e); y < Math.min(png.height, Math.max(Math.floor(j * e) + 1, Math.floor((j + 1) * e))); y += pas)
        for (let x = Math.floor(gauche + i * e); x < Math.min(png.width, Math.max(Math.floor(gauche + i * e) + 1, Math.floor(gauche + (i + 1) * e))); x += pas) {
          total++;
          if (x < 0 || couleurDuFond(m, x, y)) continue;
          pleins++;
          const o = (y * png.width + x) * 4;
          for (let k = 0; k < 3; k++) somme[k] += png.data[o + k];
        }
      if (pleins * 2 <= total) continue;
      im.poser(vitres.x + i, vitres.y + j, TEINTES[heure](somme.map((v) => v / pleins)).map(Math.round) as unknown as Rgb, vitres);
    }
  return (sx, sy) => [vitres.x + (sx - gauche) / e, vitres.y + sy / e];
}

/** Un lutin de l'ébauche : une image réduite à sa taille de jeu, le fond ôté (alpha 0). */
interface Lutin {
  l: number;
  h: number;
  d: Uint8Array;
}

/** Réduit un morceau (la moyenne de chaque bloc, le fond ôté) : `e` pixels de la source pour un pixel du jeu. */
function reduire(m: Morceau, e: number): Lutin {
  const [l, h] = [Math.round(m.l / e), Math.round(m.h / e)];
  const d = new Uint8Array(l * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < l; i++) {
      const somme = [0, 0, 0];
      let [pleins, total] = [0, 0];
      for (let y = Math.floor(m.y + j * e); y < Math.min(m.y + m.h, Math.max(Math.floor(m.y + j * e) + 1, Math.floor(m.y + (j + 1) * e))); y++)
        for (let x = Math.floor(m.x + i * e); x < Math.min(m.x + m.l, Math.max(Math.floor(m.x + i * e) + 1, Math.floor(m.x + (i + 1) * e))); x++) {
          total++;
          if (estDuFond(m, x, y)) continue;
          pleins++;
          const o = (y * m.png.width + x) * 4;
          for (let k = 0; k < 3; k++) somme[k] += m.png.data[o + k];
        }
      if (pleins * 2 > total) d.set([...somme.map((v) => Math.round(v / pleins)), 255], (j * l + i) * 4);
    }
  return { l, h, d };
}

/**
 * Pose un lutin par son coin bas gauche. `decalage(j)` déplace une ligne (la tête qui se penche, le poste qui tremble).
 * `sansLisere` laisse de côté le liseré violet que la réduction garde du fond magenta (il se voit dans la chambre grise).
 */
function poserLutin(im: Image, lu: Lutin, gauche: number, bas: number, decalage: (j: number) => readonly [number, number] = () => [0, 0], sansLisere = false): void {
  for (let j = 0; j < lu.h; j++) {
    const [dx, dy] = decalage(j);
    for (let i = 0; i < lu.l; i++) {
      const o = (j * lu.l + i) * 4;
      const lisere = lu.d[o] > lu.d[o + 1] + 25 && lu.d[o + 2] > lu.d[o + 1] + 25;
      if (lu.d[o + 3] && !(sansLisere && lisere)) im.poser(gauche + i + dx, bas - lu.h + j + dy, [lu.d[o], lu.d[o + 1], lu.d[o + 2]]);
    }
  }
}

/** Assemble des images RGBA en un PNG animé (APNG), qui tourne en boucle. Repris de scripts/brouillons.ts. */
function apng(images: Buffer[], width: number, height: number, num: number, den: number): Buffer {
  const morceau = (type: string, data: Buffer) => {
    const corps = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(corps.length + 8);
    out.writeUInt32BE(data.length, 0);
    corps.copy(out, 4);
    out.writeUInt32BE(crc32(corps) >>> 0, corps.length + 4);
    return out;
  };
  const morceaux = (png: Buffer, type: string) => {
    const out: Buffer[] = [];
    for (let q = 8; q < png.length; ) {
      const n = png.readUInt32BE(q);
      if (png.toString('latin1', q + 4, q + 8) === type) out.push(png.subarray(q + 8, q + 8 + n));
      q += n + 12;
    }
    return out;
  };
  const u32 = (...v: number[]) => {
    const b = Buffer.alloc(v.length * 4);
    v.forEach((x, i) => b.writeUInt32BE(x, i * 4));
    return b;
  };
  const parts: Buffer[] = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])];
  let suite = 0;
  images.forEach((data, i) => {
    const png = PNG.sync.write(Object.assign(new PNG({ width, height }), { data }));
    if (i === 0) parts.push(morceau('IHDR', morceaux(png, 'IHDR')[0]), morceau('acTL', u32(images.length, 0)));
    const duree = Buffer.alloc(6);
    duree.writeUInt16BE(num, 0);
    duree.writeUInt16BE(den, 2);
    parts.push(morceau('fcTL', Buffer.concat([u32(suite++, width, height, 0, 0), duree])));
    for (const idat of morceaux(png, 'IDAT')) parts.push(i === 0 ? morceau('IDAT', idat) : morceau('fdAT', Buffer.concat([u32(suite++), idat])));
  });
  parts.push(morceau('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

/** La boucle de l'ébauche animée : six secondes, en pas fixes de 1/50 de seconde. */
const BOUCLE = 300;
/** Le chat : quelle pose à quel pas. 0 les yeux ouverts, 1 fermés (le clignement, sept pas), 2 la tête penchée, 3 la queue de l'autre côté. */
function poseDuChat(t: number): number {
  if ((t >= 40 && t < 47) || (t >= 205 && t < 212)) return 1;
  if (t >= 100 && t < 160) return 2;
  if (t >= 240 && t < 275) return 3;
  return 0;
}

if (existsSync(CONVERSION)) {
  const png = PNG.sync.read(readFileSync(CONVERSION));
  const estMagenta = (x: number, y: number) => {
    const o = (y * png.width + x) * 4;
    return png.data[o] > 180 && png.data[o + 2] > 180 && png.data[o + 1] < 110;
  };
  // Le cadre des vitres : la boîte qui entoure tout le magenta.
  let [x0, y0, x1, y1] = [W, H, 0, 0];
  for (let y = 0; y < png.height; y++)
    for (let x = 0; x < png.width; x++)
      if (estMagenta(x, y)) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  const vitres: Rect = { x: x0, y: y0, largeur: x1 - x0 + 1, hauteur: y1 - y0 + 1 };
  const imageDuParc = existsSync(PARC) ? PNG.sync.read(readFileSync(PARC)) : null;
  /** Où tombe à l'écran un point de l'image du parc : le même calcul à toutes les heures. */
  const versLEcran = imageDuParc ? parcDeCanva(new Image(W, H), vitres, imageDuParc) : null;
  /** Le fond fixe, à l'une des quatre heures : la chambre, et le parc derrière ses vitres. */
  const fondA = (heure: number): Image => {
    const dehors = new Image(W, H);
    parc(dehors, { x: Math.round((x0 + x1) / 2) - 48, y: y0, largeur: 96, hauteur: vitres.hauteur }, heure, 2);
    if (imageDuParc) parcDeCanva(dehors, vitres, imageDuParc, heure);
    const fond = new Image(W, H);
    for (let y = 0; y < png.height; y++)
      for (let x = 0; x < png.width; x++) {
        const o = (y * png.width + x) * 4;
        fond.poser(x, y, estMagenta(x, y) ? [dehors.d[(y * W + x) * 3], dehors.d[(y * W + x) * 3 + 1], dehors.d[(y * W + x) * 3 + 2]] : [png.data[o], png.data[o + 1], png.data[o + 2]]);
      }
    return fond;
  };
  const fonds = [0, 1, 2, 3].map(fondA);
  // Les ampoules de la guirlande : les rouges vifs autour de la fenêtre. Ce qu'est chaque pixel du décor.
  const ampoules: [number, number][] = [];
  const decor = new Uint8Array(W * H);
  for (let y = 0; y < png.height; y++)
    for (let x = 0; x < png.width; x++) {
      const o = (y * png.width + x) * 4;
      const [r, g, b] = [png.data[o], png.data[o + 1], png.data[o + 2]];
      if (r > 170 && g < 80 && b < 80 && y < y1 + 30 && x > x0 - 30 && x < x1 + 30 && !(y > y1 + 3 && x > x0 - 6 && x < x1 + 6)) ampoules.push([x, y]);
      decor[y * W + x] = numero(estMagenta(x, y) ? 'vue' : meubleEn(x, y));
    }
  const planche = existsSync(PLANCHE) ? jouetsDeLaPlanche(PNG.sync.read(readFileSync(PLANCHE))) : [];
  const jouets = planche.length === 3 ? planche.map((m, i) => reduire(m, m.l / LARGEURS[i])) : null;
  const posesDuChat = existsSync(CHAT) ? jouetsDeLaPlanche(PNG.sync.read(readFileSync(CHAT)), 4) : [];
  const chats = posesDuChat.length === 4 ? posesDuChat.map((m) => reduire(m, posesDuChat[0].h / HAUTEUR_DU_CHAT)) : null;

  /** Une image de l'ébauche, au pas t, à l'une des quatre heures ; avec les deux jouets nouveaux, ou sans eux. */
  const image = (t: number, heure = 0, nouveaux = false): Image => {
    const im = new Image(W, H);
    im.d.set(fonds[heure].d);
    im.proprio.set(decor);
    const surLaVitre = (x: number, y: number, c: Rgb) => {
      if (x >= 0 && y >= 0 && x < W && y < png.height && estMagenta(Math.floor(x), Math.floor(y))) im.poser(x, y, c);
    };
    // Les deux sièges de la balançoire, chacun à son rythme (dessinés par code, en attendant leur planche).
    if (versLEcran)
      SIEGES.forEach(([sx, sy, periode, phase]) => {
        const angle = 0.16 * Math.sin((t / BOUCLE) * 2 * Math.PI * periode + phase);
        const [hx, hy] = versLEcran(sx, sy);
        const longueur = versLEcran(0, sy + 290)[1] - hy;
        const [bx, by] = [hx + Math.sin(angle) * longueur, hy + Math.cos(angle) * longueur];
        for (let k = 0; k <= longueur; k++) surLaVitre(hx + ((bx - hx) * k) / longueur, hy + ((by - hy) * k) / longueur, [70, 80, 130]);
        for (let i = -2; i <= 2; i++) surLaVitre(bx + i, by, [30, 30, 60]);
        for (let i = -2; i <= 2; i++) surLaVitre(bx + i, by - 1, hex('#eeeeff'));
      });
    // La neige : trois plans, du plus lent au plus vif ; chaque flocon se balance à son rythme. Elle ne tombe que la nuit de Noël.
    for (let k = 0; k < (heure === 0 ? 70 : 0); k++) {
      const plan = k % 3;
      const tours = 1 + plan;
      const y = vitres.y + ((hasard(k * 13 + 101) + (t / BOUCLE) * tours) % 1) * vitres.hauteur;
      const x = vitres.x + hasard(k * 7 + 13) * vitres.largeur + Math.sin((t / BOUCLE) * 2 * Math.PI * (1 + (k % 2)) + k) * (1 + plan);
      surLaVitre(x, y, plan === 0 ? [150, 160, 220] : hex('#eeeeff'));
      if (plan === 2) surLaVitre(x + 1, y, hex('#eeeeff'));
    }
    // La guirlande : chaque ampoule passe d'une teinte à l'autre, comme un cycle de couleurs.
    im.courant = numero('fenetre');
    for (const [x, y] of ampoules) {
      const groupe = Math.floor(hasard(Math.floor(x / 5) * 31 + Math.floor(y / 5)) * 4);
      const rang = (groupe + Math.floor(t / 25)) % 4;
      if (rang) im.poser(x, y, hex(['#ff3344', '#ffcc22', '#33ddcc', '#ff66cc'][rang]));
    }
    if (jouets) {
      const [radio, dino, vaisseau] = jouets;
      // Le poste, éveillé : il tremble d'un pixel quand il grésille, et lance trois petites ondes dorées.
      const gresille = t % 50 < 12 && t % 4 < 2 ? 1 : 0;
      im.courant = numero('poste');
      poserLutin(im, radio, PIEDS[0][0] - Math.floor(radio.l / 2), PIEDS[0][1], () => [gresille, 0]);
      // Les ondes sont un effet : elles restent dorées, même quand le poste est gris. C'est lui qui appelle.
      im.courant = numero('vue');
      const [ox, oy] = [PIEDS[0][0] - 4, PIEDS[0][1] - radio.h - 2];
      for (let onde = 0; onde < 3; onde++) {
        const age = (t + onde * 17) % 50;
        const rayon = 3 + age / 5;
        if (age > 40) continue;
        for (let a = -1.9; a <= -1.2; a += 0.08) if (age < 26 || bayer(Math.floor(ox + Math.cos(a) * rayon), Math.floor(oy + Math.sin(a) * rayon)) > 0.5) im.poser(ox + Math.cos(a) * rayon, oy + Math.sin(a) * rayon, hex(age < 14 ? '#ffe066' : '#ffcc22'));
      }
      // Le dinosaure : sa tête et son cou se balancent d'un pixel, comme s'il respirait.
      const souffle = Math.sin((t / BOUCLE) * 2 * Math.PI * 2) > 0.3 ? 1 : 0;
      im.courant = numero('dinosaure');
      poserLutin(im, dino, PIEDS[1][0] - Math.floor(dino.l / 2), PIEDS[1][1], (j) => [0, j < dino.h * 0.45 ? -souffle : 0]);
      // La navette : elle flotte d'un pixel au-dessus du tapis, et un feu rouge clignote sur son nez.
      const vol = Math.sin((t / BOUCLE) * 2 * Math.PI * 3) > 0 ? -1 : 0;
      im.courant = numero('navette');
      poserLutin(im, vaisseau, PIEDS[2][0] - Math.floor(vaisseau.l / 2), PIEDS[2][1], () => [0, vol]);
      if (t % 50 < 10) im.rect(PIEDS[2][0] - Math.floor(vaisseau.l / 2) + 3, PIEDS[2][1] - 8 + vol, 2, 2, hex('#ff3344'));
    } else {
      im.courant = numero('dinosaure');
      dinosaure(im, ...PLACES.dinosaure);
      im.courant = numero('navette');
      navette(im, ...PLACES.navette);
    }
    if (nouveaux) {
      im.courant = numero('toupie');
      toupie(im, ...PLACE_DE_LA_TOUPIE);
      im.courant = numero('boule');
      bouleANeige(im, ...PLACE_DE_LA_BOULE);
    }
    im.courant = numero('chat');
    if (chats) poserLutin(im, chats[poseDuChat(t)], PLACE_DU_CHAT[0], PLACE_DU_CHAT[1], undefined, nouveaux);
    else chat(im, ...PLACES.chat);
    im.courant = numero('vue');
    im.rect(0, IMAGE.hauteur, W, H - IMAGE.hauteur, hex('#0a0820'));
    im.rect(0, IMAGE.hauteur, W, 1, hex('#ffcc44'));
    im.texte('Une chambre. Deux lits. Dehors, il neige sur le parc.', 1, IMAGE.hauteur + 5, hex('#eeeeff'));
    im.texte('Sur le coffre, un petit poste grésille.'.slice(0, Math.max(0, t - 20)), 1, IMAGE.hauteur + 18, hex('#ffcc44'));
    return im;
  };
  console.log(`vitres : x ${x0} à ${x1}, y ${y0} à ${y1} ; ${ampoules.length} pixels d'ampoules ; chat : ${chats ? 'planche' : 'par code'}`);
  image(BOUCLE - 1).ecrire('docs/hub-ebauche.png');

  // Les choses de la chambre, chacune de sa teinte, sur l'ébauche : pour relever les formes de MEUBLES.
  const formes = image(BOUCLE - 1, 0, true);
  for (let i = 0; i < W * IMAGE.hauteur; i++) {
    const n = formes.proprio[i];
    const teinte: Rgb = [(n * 97) % 256, (n * 57 + 80) % 256, (n * 151 + 40) % 256];
    formes.d.set([0, 1, 2].map((k) => Math.round(formes.d[i * 3 + k] * 0.35 + teinte[k] * 0.65)), i * 3);
  }
  formes.ecrire('essais/hub/couleurs-formes.png');

  // La chambre qui reprend ses couleurs : à l'arrivée, puis après chaque épreuve (ce que montre CONTINUER), à sa bonne heure.
  const MOMENTS: readonly (readonly [Halte, string])[] = [
    ['ville', "À L'ARRIVÉE"],
    ['relais', 'LA ROUTE 1 ET LE RELAIS FAITS'],
    ['chalet', 'LA ROUTE 2 ET LE CHALET FAITS'],
    ['etangs', 'LA ROUTE 3 ET LES ÉTANGS FAITS'],
    ['plaine', 'LA ROUTE 4 ET LA PLAINE FAITES'],
    ['evasion', "LA ROUTE 5 ET L'ÉVASION FAITES"],
    ['parc', 'LE PARC FAIT : LE JEU FINI'],
  ];
  const [MARGE, LEGENDE, COLONNES] = [8, 14, 2];
  const lignes = Math.ceil((MOMENTS.length + 1) / COLONNES);
  const etapes = new Image(MARGE + COLONNES * (W + MARGE), MARGE + lignes * (IMAGE.hauteur + LEGENDE + MARGE));
  etapes.rect(0, 0, etapes.l, etapes.h, hex('#0a0820'));
  const case_ = (k: number) => [MARGE + (k % COLONNES) * (W + MARGE), MARGE + Math.floor(k / COLONNES) * (IMAGE.hauteur + LEGENDE + MARGE)] as const;
  MOMENTS.forEach(([halte, nom], k) => {
    // Au pas 290, rien ne tremble et les ondes du poste se voient bien.
    const im = image(290, heure({ rang: FIL.indexOf(halte) + 1 }), true);
    griser(im, enCouleurApres(halte));
    const [cx, cy] = case_(k);
    for (let y = 0; y < IMAGE.hauteur; y++) for (let x = 0; x < W; x++) etapes.poser(cx + x, cy + y, [...im.d.subarray((y * W + x) * 3, (y * W + x) * 3 + 3)] as unknown as Rgb);
    etapes.texte(nom, cx, cy + IMAGE.hauteur + 4, hex('#ffcc44'));
  });
  // La dernière case : ce qui reprend ses couleurs à chaque halte.
  const NOMS: Record<Element, string> = {
    vue: 'la vue', chat: 'le chat', parquet: 'le parquet', poste: 'le poste et son micro', coffre: 'le coffre', chevets: 'les tables de chevet',
    boule: 'la boule à neige', litGauche: 'le lit de gauche', armoire: "l'armoire", toupie: 'la toupie', tapis: 'le tapis',
    afficheDino: "l'affiche du dinosaure", dinosaure: 'le dinosaure', lampes: 'les lampes', papier: 'le papier peint',
    afficheFusee: "l'affiche de la fusée", navette: 'la navette', fenetre: 'la fenêtre, la guirlande', litDroit: 'le lit de droite',
  };
  const [lx, ly] = case_(MOMENTS.length);
  etapes.texte('Ce qui reprend ses couleurs', lx, ly + 4, hex('#ffcc44'));
  RETOURS.forEach(([halte, es], k) => {
    const nom = /^route-/.test(halte) ? `Route ${halte.slice(6)}` : { ville: 'Ville', relais: 'Relais', chalet: 'Chalet', etangs: 'Étangs', plaine: 'Plaine', evasion: 'Évasion', parc: 'Parc' }[halte as string] ?? halte;
    etapes.texte(`${nom} : ${es.map((e) => NOMS[e]).join(', ')}`, lx, ly + 22 + k * 14, /^route-/.test(halte) ? hex('#b0b8e8') : hex('#eeeeff'));
  });
  etapes.texte('Dehors, par la vitre : toujours en couleur', lx, ly + 22 + RETOURS.length * 14 + 6, hex('#ffcc44'));
  etapes.ecrire('docs/hub-couleurs.png', 2);
  // L'ébauche animée : dix images par seconde, agrandie deux fois. À ouvrir dans un navigateur.
  const ZOOM_ANIME = 2;
  const images: Buffer[] = [];
  for (let t = 0; t < BOUCLE; t += 5) {
    const im = image(t);
    const rgba = Buffer.alloc(W * ZOOM_ANIME * H * ZOOM_ANIME * 4);
    for (let y = 0; y < H * ZOOM_ANIME; y++)
      for (let x = 0; x < W * ZOOM_ANIME; x++) {
        const o = (Math.floor(y / ZOOM_ANIME) * W + Math.floor(x / ZOOM_ANIME)) * 3;
        rgba.set([im.d[o], im.d[o + 1], im.d[o + 2], 255], (y * W * ZOOM_ANIME + x) * 4);
      }
    images.push(rgba);
  }
  const anime = apng(images, W * ZOOM_ANIME, H * ZOOM_ANIME, 1, 10);
  writeFileSync('essais/hub/ebauche-animee.png', anime);
  console.log(`essais/hub/ebauche-animee.png : ${images.length} images, ${Math.round(anime.length / 1024)} Ko, à ouvrir dans un navigateur`);

  // Le regard sur la chambre, dans le passage (docs/hub.md, « Le regard après chaque épreuve ») : l'ébauche en couleur,
  // à chacune des quatre heures, ramenée à COULEURS_DU_REGARD teintes ; et la carte des choses (le rang de chaque chose
  // dans CHOSES, fois PAS_DE_LA_CARTE). Le passage grise lui-même ce qui n'est pas encore revenu, et fait le fondu.
  mkdirSync('assets/chambre', { recursive: true });
  const carte = new PNG({ width: W, height: IMAGE.hauteur });
  for (let heureDuRegard = 0; heureDuRegard < 4; heureDuRegard++) {
    const im = image(290, heureDuRegard, true);
    const pixels: number[][] = [];
    for (let i = 0; i < W * IMAGE.hauteur; i++) pixels.push([im.d[i * 3], im.d[i * 3 + 1], im.d[i * 3 + 2]]);
    const palette = dedoublonner(coupeMediane(pixels, COULEURS_DU_REGARD)) as number[][];
    const sortie = new PNG({ width: W, height: IMAGE.hauteur });
    const deja = new Map<number, number>();
    pixels.forEach(([r, g, b], i) => {
      const cle = (r << 16) | (g << 8) | b;
      let k = deja.get(cle);
      if (k === undefined) {
        k = plusProche(palette, r, g, b) as number;
        deja.set(cle, k);
      }
      sortie.data.set([...palette[k], 255], i * 4);
      if (heureDuRegard === 0) {
        const v = im.proprio[i] * PAS_DE_LA_CARTE;
        carte.data.set([v, v, v, 255], i * 4);
      }
    });
    writeFileSync(`assets/chambre/regard-${heureDuRegard}.png`, PNG.sync.write(sortie));
    console.log(`assets/chambre/regard-${heureDuRegard}.png : ${W} × ${IMAGE.hauteur}, ${palette.length} couleurs`);
  }
  writeFileSync('assets/chambre/choses.png', PNG.sync.write(carte));
  console.log(`assets/chambre/choses.png : la carte des ${CHOSES.length} choses`);
} else console.log(`pas d'ébauche : ${CONVERSION} manque (voir en tête de ce fichier)`);
