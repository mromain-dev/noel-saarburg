// Les brouillons de la lumière : la façade de la ville, la nuit, et une lanterne qui passe devant.
// La question (Mathieu, les 3 et 4 décembre 2026) : un éclairage calculé qui simule le relief de la scène.
// Chaque pixel reçoit une petite flèche, sa normale : la direction vers laquelle sa surface regarde.
// Elle se tire d'une carte des hauteurs : ici, la clarté de l'image (le clair avance), et un dôme pour le veilleur,
// tiré de sa silhouette. Plus la flèche pointe vers la lampe, plus le pixel s'éclaire.
// Neuf façons côte à côte. Les effets calculés n'ont plus de limite de couleurs depuis le 4 décembre 2026 (docs/effets.md) :
// le lisse est permis, les paliers et la trame deviennent un style.
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import type { Couche, Effet } from '../src/gfx/effets.ts';
import { bruit } from '../src/gfx/effets.ts';
import { bayer } from '../src/gfx/palette.ts';

type Rgb = readonly [number, number, number];
type Poser = (x: number, y: number, c: Rgb) => void;

/** La case : la grande maison entière, le mur de la ruelle et le veilleur. */
const L = 192;
const HAUT = 176;
export const CASE_DE_LA_LUMIERE = { l: L, h: HAUT, personnage: false };
const N = L * HAUT;
/** Le haut de la bande de sol. */
const SOL = 166;

/** Les réglages communs, à retoucher à l'œil. */
const NUIT: Rgb = [0.3, 0.33, 0.5];
const LANTERNE: Rgb = [1.45, 1.05, 0.6];
const FORCE = 1.9;
const RAYON = 95;
/** La hauteur de la lanterne au-dessus du mur, en pixels : plus bas, plus le relief se marque. */
const Z_LANTERNE = 18;
/** La hauteur du relief du mur, en pixels, pour une clarté de 0 à 1. */
const RELIEF = 6;
/** Le veilleur se tient devant le mur, à cette distance ; son dôme ajoute jusqu'à `DOME` pixels. */
const PROFONDEUR = 8;
const DOME = 6;
/** Une boucle de la lanterne, en pas de 1/50 de seconde : la durée du brouillon (5 s), pour que l'image animée boucle sans saut. */
const BOUCLE = 250;

const lirePng = (nom: string) => PNG.sync.read(readFileSync(`assets/ville/${nom}.png`));
const clarte = (r: number, g: number, b: number) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;

// La scène, posée une fois : la couleur du pixel art, la hauteur, l'objet, ce qui brille seul, ce qui renvoie un reflet.
const couleur = new Float32Array(N * 3);
const hauteur = new Float32Array(N);
/** 0 le ciel (jamais éclairé), 1 le mur, 2 le sol, 3 le veilleur. */
const objet = new Uint8Array(N);
const emission = new Uint8Array(N);
const brillant = new Float32Array(N);

function poserImage(nom: string, ox: number, oy: number, id: number): PNG {
  const png = lirePng(nom);
  for (let y = 0; y < png.height; y++)
    for (let x = 0; x < png.width; x++) {
      const sx = x + ox;
      const sy = y + oy;
      const s = (y * png.width + x) * 4;
      if (sx < 0 || sy < 0 || sx >= L || sy >= HAUT || png.data[s + 3] < 128) continue;
      const i = sy * L + sx;
      couleur.set([png.data[s], png.data[s + 1], png.data[s + 2]], i * 3);
      objet[i] = id;
    }
  return png;
}

// Le ciel : un dégradé ligne par ligne, comme le copper.
for (let y = 0; y < HAUT; y++) {
  const u = Math.min(1, y / SOL);
  for (let x = 0; x < L; x++) couleur.set([10 + 18 * u, 13 + 15 * u, 38 + 39 * u], (y * L + x) * 3);
}
poserImage('grande-maison', 4, SOL - 166, 1);
poserImage('mur-ruelle', 100, SOL - 106, 1);
// Le sol : les pavés enneigés de la ville, en bande.
{
  const sol = lirePng('sol');
  for (let y = SOL; y < HAUT; y++)
    for (let x = 0; x < L; x++) {
      const s = (((y - SOL) % sol.height) * sol.width + (x % sol.width)) * 4;
      couleur.set([sol.data[s], sol.data[s + 1], sol.data[s + 2]], (y * L + x) * 3);
      objet[y * L + x] = 2;
    }
}
const VEILLEUR = { x: 124, y: 174 - 108 };
const veilleur = poserImage('en-pied-veilleur', VEILLEUR.x, VEILLEUR.y, 3);

// La lanterne du veilleur : le groupe de pixels chauds en bas à droite de son image (une deuxième lampe, immobile).
const LANTERNE_DU_VEILLEUR = (() => {
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let y = 48; y < veilleur.height; y++)
    for (let x = 36; x < veilleur.width; x++) {
      const s = (y * veilleur.width + x) * 4;
      if (veilleur.data[s + 3] && veilleur.data[s] > 200 && veilleur.data[s + 1] > 120 && veilleur.data[s + 2] < 0.45 * veilleur.data[s + 1]) {
        sx += x;
        sy += y;
        n++;
      }
    }
  return { x: VEILLEUR.x + sx / Math.max(1, n), y: VEILLEUR.y + sy / Math.max(1, n) };
})();

// Ce qui brille seul (fenêtres, lanternes) et ce qui renvoie un reflet (la neige).
for (let i = 0; i < N; i++) {
  const [r, g, b] = [couleur[i * 3], couleur[i * 3 + 1], couleur[i * 3 + 2]];
  // Un jaune ou un orange vif, ou un jaune pâle très clair (le bord des vitres) ; pas l'enduit beige ni la peau.
  // Sur le veilleur, seule sa lanterne brille : les reflets jaunes de son visage, peints à la main, doivent s'éteindre.
  const surLeVeilleur = objet[i] === 3;
  const presDeSaLanterne = Math.hypot((i % L) - LANTERNE_DU_VEILLEUR.x, Math.floor(i / L) - LANTERNE_DU_VEILLEUR.y) < 10;
  if (objet[i] && (!surLeVeilleur || presDeSaLanterne) && ((r > 200 && g > 120 && b < 0.45 * g) || (r > 235 && g > 200 && b < 160))) emission[i] = 1;
  brillant[i] = r > 160 && g > 170 && b > 190 && Math.abs(r - g) < 40 ? 1 : 0.12;
}

// La distance au bord de la silhouette du veilleur (chanfrein en deux passes), pour son dôme.
const bord = new Float32Array(N).fill(1e9);
for (let i = 0; i < N; i++) if (objet[i] !== 3) bord[i] = 0;
for (let y = 1; y < HAUT; y++)
  for (let x = 1; x < L - 1; x++) {
    const i = y * L + x;
    bord[i] = Math.min(bord[i], bord[i - 1] + 1, bord[i - L] + 1, bord[i - L - 1] + 1.4, bord[i - L + 1] + 1.4);
  }
for (let y = HAUT - 2; y >= 0; y--)
  for (let x = L - 2; x > 0; x--) {
    const i = y * L + x;
    bord[i] = Math.min(bord[i], bord[i + 1] + 1, bord[i + L] + 1, bord[i + L + 1] + 1.4, bord[i + L - 1] + 1.4);
  }

// La hauteur de chaque pixel. Le mur : sa clarté, adoucie. Le sol : il monte vers nous, sa flèche regarde le ciel.
// Le veilleur : devant le mur, bombé depuis sa silhouette. Le ciel : très loin derrière.
{
  const brute = new Float32Array(N);
  for (let i = 0; i < N; i++) brute[i] = clarte(couleur[i * 3], couleur[i * 3 + 1], couleur[i * 3 + 2]);
  for (let y = 0; y < HAUT; y++)
    for (let x = 0; x < L; x++) {
      const i = y * L + x;
      if (objet[i] === 0) {
        hauteur[i] = -100;
        continue;
      }
      // Un flou de 3 × 3, sans sortir de l'objet : le relief suit les formes, pas chaque pixel.
      let somme = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= L || yy >= HAUT || objet[yy * L + xx] !== objet[i]) continue;
          somme += brute[yy * L + xx];
          n++;
        }
      const c = somme / n;
      if (objet[i] === 1) hauteur[i] = c * RELIEF;
      else if (objet[i] === 2) hauteur[i] = (y - SOL + 1) * 2.2 + c * 1.5;
      else {
        const u = Math.min(1, bord[i] / DOME);
        hauteur[i] = PROFONDEUR + DOME * Math.sqrt(1 - (1 - u) ** 2) + c * 1.5;
      }
    }
}

// Les flèches (normales), objet par objet : un voisin d'un autre objet compte comme le pixel lui-même.
const nx = new Float32Array(N);
const ny = new Float32Array(N);
const nz = new Float32Array(N).fill(1);
/** La pente du relief, pour le bump des démos. */
const px = new Float32Array(N);
const py = new Float32Array(N);
for (let y = 0; y < HAUT; y++)
  for (let x = 0; x < L; x++) {
    const i = y * L + x;
    if (!objet[i]) continue;
    const h = (xx: number, yy: number) => (xx < 0 || yy < 0 || xx >= L || yy >= HAUT || objet[yy * L + xx] !== objet[i] ? hauteur[i] : hauteur[yy * L + xx]);
    const gx = (h(x + 1, y) - h(x - 1, y)) / 2;
    const gy = (h(x, y + 1) - h(x, y - 1)) / 2;
    const l = Math.hypot(gx, gy, 1);
    nx[i] = -gx / l;
    ny[i] = -gy / l;
    nz[i] = 1 / l;
    px[i] = gx;
    py[i] = gy;
  }

// Le halo des fenêtres, pour la variante « halo » : ce qui brille, flouté trois fois.
const halo = new Float32Array(N);
{
  for (let i = 0; i < N; i++) halo[i] = emission[i];
  const tmp = new Float32Array(N);
  for (let passe = 0; passe < 3; passe++) {
    for (let y = 0; y < HAUT; y++)
      for (let x = 0; x < L; x++) {
        let s = 0;
        for (let d = -3; d <= 3; d++) s += halo[y * L + Math.min(L - 1, Math.max(0, x + d))];
        tmp[y * L + x] = s / 7;
      }
    for (let y = 0; y < HAUT; y++)
      for (let x = 0; x < L; x++) {
        let s = 0;
        for (let d = -3; d <= 3; d++) s += tmp[Math.min(HAUT - 1, Math.max(0, y + d)) * L + x];
        halo[y * L + x] = s / 7;
      }
  }
}

// Le bump des démos : une tache de lumière calculée une fois (un mur plat, la lampe à sa hauteur), lue décalée par la pente.
const T = 512;
const TACHE = new Float32Array(T * T);
for (let v = 0; v < T; v++)
  for (let u = 0; u < T; u++) {
    const d2 = (u - T / 2) ** 2 + (v - T / 2) ** 2 + Z_LANTERNE ** 2;
    TACHE[v * T + u] = d2 >= RAYON * RAYON ? 0 : (Z_LANTERNE / Math.sqrt(d2)) * (1 - d2 / (RAYON * RAYON)) ** 2 * FORCE;
  }
const DECALAGE_DU_BUMP = 9;

/** Une façon d'éclairer. */
export interface FaconDEclairer {
  /** Les flèches du relief ; sans elles, le mur est plat (repère). */
  relief: boolean;
  rendu: 'lisse' | 'paliers' | 'trame' | 'bump';
  reflets?: boolean;
  ombres?: boolean;
  /** La lanterne du veilleur, qui vacille, et la lune, froide, venue d'en haut à gauche. */
  lune?: boolean;
  halo?: boolean;
}

export const VARIANTES_DE_LUMIERE: { nom: string; facon: FaconDEclairer }[] = [
  { nom: '1 LISSE', facon: { relief: true, rendu: 'lisse' } },
  { nom: '2 PALIERS', facon: { relief: true, rendu: 'paliers' } },
  { nom: '3 TRAME', facon: { relief: true, rendu: 'trame' } },
  { nom: '4 BUMP DEMOS', facon: { relief: true, rendu: 'bump' } },
  { nom: '5 REFLETS', facon: { relief: true, rendu: 'lisse', reflets: true } },
  { nom: '6 OMBRES', facon: { relief: true, rendu: 'lisse', ombres: true } },
  { nom: '7 SANS RELIEF', facon: { relief: false, rendu: 'lisse' } },
  { nom: '8 LUNE ET VEILLEUR', facon: { relief: true, rendu: 'lisse', lune: true, ombres: true } },
  { nom: '9 HALO', facon: { relief: true, rendu: 'lisse', halo: true } },
];

/** Où est la lanterne au pas `k` : un huit lent, devant la façade et devant le veilleur. */
export function lanterneAuPas(k: number): { x: number; y: number; z: number } {
  const p = (k % BOUCLE) / BOUCLE;
  return { x: 96 + 80 * Math.sin(2 * Math.PI * p - 0.2), y: 110 + 42 * Math.sin(4 * Math.PI * p + 0.39), z: Z_LANTERNE };
}

/** La part d'une lampe que l'ombre du relief retient, de 0 à 1 : on remonte vers la lampe sur la carte des hauteurs. */
function ombre(x: number, y: number, i: number, lx: number, ly: number, lz: number): number {
  const dx = lx - x;
  const dy = ly - y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return 0;
  const ux = dx / dist;
  const uy = dy / dist;
  const h0 = hauteur[i];
  let retenu = 0;
  for (let s = 1.5; s < Math.min(dist, 70); s += 1.5) {
    const sx = Math.round(x + ux * s);
    const sy = Math.round(y + uy * s);
    if (sx < 0 || sy < 0 || sx >= L || sy >= HAUT) break;
    const rayon = h0 + ((lz - h0) * s) / dist;
    const hs = hauteur[sy * L + sx];
    if (hs > rayon) retenu = Math.max(retenu, Math.min(1, (hs - rayon) / 1.5));
    if (retenu >= 1) break;
  }
  return retenu;
}

/** La lumière qu'un pixel reçoit d'une lampe (Lambert : la flèche face à la lampe), et son reflet. */
function recue(x: number, y: number, i: number, lx: number, ly: number, lz: number, rayon: number, f: FaconDEclairer): { s: number; reflet: number } {
  const dx = lx - x;
  const dy = ly - y;
  const dz = lz - hauteur[i];
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 >= rayon * rayon) return { s: 0, reflet: 0 };
  const inv = 1 / Math.sqrt(d2);
  const [ax, ay, az] = f.relief ? [nx[i], ny[i], nz[i]] : [0, 0, 1];
  const face = (ax * dx + ay * dy + az * dz) * inv;
  if (face <= 0) return { s: 0, reflet: 0 };
  const att = (1 - d2 / (rayon * rayon)) ** 2;
  let s = face * att * FORCE;
  let reflet = 0;
  if (f.reflets) {
    // Blinn-Phong : la flèche à mi-chemin entre la lampe et nous (qui regardons droit dans l'écran).
    const hx = dx * inv;
    const hy = dy * inv;
    const hz = dz * inv + 1;
    const hl = Math.hypot(hx, hy, hz);
    reflet = Math.max(0, (ax * hx + ay * hy + az * hz) / hl) ** 24 * att * brillant[i] * 1.8;
  }
  if (f.ombres) {
    const r = 1 - ombre(x, y, i, lx, ly, lz);
    s *= r;
    reflet *= r;
  }
  return { s, reflet };
}

const SMAX = 1.3;
const borner = (v: number) => Math.min(1, Math.max(0, v));

/** Six paliers plats, la trame sur le seul liseré (la façon de la nuit de la route). */
function paliers(s: number, x: number, y: number): number {
  const P = 6;
  const v = borner(s / SMAX) * P;
  const bas = Math.floor(v);
  const reste = v - bas;
  const haut = reste > 0.62 ? 1 : reste < 0.38 ? 0 : reste > 0.38 + bayer(x, y) * 0.24 ? 1 : 0;
  return (Math.min(P, bas + haut) / P) * SMAX;
}

/** Huit niveaux, tramés partout : le grain de l'Amiga. */
const trame = (s: number, x: number, y: number) => (Math.min(8, Math.floor(borner(s / SMAX) * 8 + bayer(x, y))) / 8) * SMAX;

/** Les pixels de la lanterne qui passe, 7 × 11 : l'anse, le chapeau, le verre chaud et la flamme, le pied. */
const DESSIN_DE_LA_LANTERNE = [
  '..aaa..',
  '.a...a.',
  '..ccc..',
  '.ccccc.',
  '.cvvvc.',
  '.cvfvc.',
  '.cvFvc.',
  '.cvFvc.',
  '.cvvvc.',
  '.ccccc.',
  '..ccc..',
];
const TEINTES_DE_LA_LANTERNE: Record<string, Rgb> = { a: [30, 24, 22], c: [58, 42, 30], v: [255, 200, 110], f: [255, 236, 150], F: [255, 252, 224] };
function dessinerLanterne(poser: Poser, lx: number, ly: number): void {
  DESSIN_DE_LA_LANTERNE.forEach((ligne, dy) =>
    [...ligne].forEach((ch, dx) => {
      if (ch !== '.') poser(Math.round(lx) + dx - 3, Math.round(ly) + dy - 6, TEINTES_DE_LA_LANTERNE[ch]);
    }),
  );
}

/** Un brouillon : la scène éclairée d'une façon, image après image. */
export function lumiere(f: FaconDEclairer): Effet {
  let k = 0;
  return {
    pas() {
      k++;
    },
    arreter() {},
    fini: false,
    dessiner(poser: Poser, couche: Couche) {
      if (couche !== 'devant') return;
      const lampe = lanterneAuPas(k);
      const vacille = 0.8 + 0.4 * bruit(k * 0.18, 3);
      const nuit: Rgb = f.lune ? [0.24, 0.27, 0.42] : NUIT;
      // La lune : une lumière de direction, sans distance (vers elle : en haut à gauche, un peu devant).
      const lune = [-0.45, -0.75, 0.5];
      const ll = Math.hypot(lune[0], lune[1], lune[2]);
      for (let y = 0; y < HAUT; y++)
        for (let x = 0; x < L; x++) {
          const i = y * L + x;
          const c = [couleur[i * 3], couleur[i * 3 + 1], couleur[i * 3 + 2]];
          let sortie: number[];
          if (!objet[i] || emission[i]) sortie = c;
          else {
            let r = nuit[0];
            let g = nuit[1];
            let b = nuit[2];
            let s: number;
            let reflet = 0;
            if (f.rendu === 'bump') {
              const u = Math.round(x - lampe.x + T / 2 - px[i] * DECALAGE_DU_BUMP);
              const v = Math.round(y - lampe.y + T / 2 - py[i] * DECALAGE_DU_BUMP);
              s = u >= 0 && v >= 0 && u < T && v < T ? TACHE[v * T + u] : 0;
            } else {
              const l = recue(x, y, i, lampe.x, lampe.y, lampe.z, RAYON, f);
              s = l.s;
              reflet = l.reflet;
              if (f.rendu === 'paliers') s = paliers(s, x, y);
              else if (f.rendu === 'trame') s = trame(s, x, y);
            }
            r += s * LANTERNE[0];
            g += s * LANTERNE[1];
            b += s * LANTERNE[2];
            if (f.lune) {
              const m = Math.max(0, (nx[i] * lune[0] + ny[i] * lune[1] + nz[i] * lune[2]) / ll);
              r += m * 0.12;
              g += m * 0.17;
              b += m * 0.34;
              const v = recue(x, y, i, LANTERNE_DU_VEILLEUR.x, LANTERNE_DU_VEILLEUR.y, PROFONDEUR + DOME + 3, 70, f);
              r += v.s * vacille * 1.3;
              g += v.s * vacille * 0.78;
              b += v.s * vacille * 0.38;
            }
            sortie = [c[0] * r + reflet * 255, c[1] * g + reflet * 235, c[2] * b + reflet * 205];
          }
          if (f.halo) {
            const d2 = (x - lampe.x) ** 2 + (y - lampe.y) ** 2;
            const autour = 0.5 * Math.exp(-d2 / (2 * 16 * 16)) + halo[i] * 0.45;
            sortie = [sortie[0] + autour * 255, sortie[1] + autour * 185, sortie[2] + autour * 100];
          }
          poser(x, y, [Math.min(255, Math.round(sortie[0])), Math.min(255, Math.round(sortie[1])), Math.min(255, Math.round(sortie[2]))]);
        }
      dessinerLanterne(poser, lampe.x, lampe.y);
    },
  };
}

/** La scène et ses réglages, pour le banc de la lumière (scripts/banc-lumiere.ts) : la même scène, éclairée en direct dans le navigateur. */
export const SCENE = {
  l: L,
  h: HAUT,
  couleur,
  hauteur,
  objet,
  emission,
  brillant,
  halo,
  nx,
  ny,
  nz,
  lanterneDuVeilleur: LANTERNE_DU_VEILLEUR,
  dessinDeLaLanterne: DESSIN_DE_LA_LANTERNE,
  teintesDeLaLanterne: TEINTES_DE_LA_LANTERNE,
  reglages: { nuit: NUIT, lanterne: LANTERNE, force: FORCE, rayon: RAYON, zLanterne: Z_LANTERNE, profondeur: PROFONDEUR, dome: DOME, boucle: BOUCLE, smax: SMAX },
};
