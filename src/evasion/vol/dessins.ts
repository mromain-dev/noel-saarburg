/**
 * Les dessins du vol, faits par code en attendant les images (docs/evasion.md, étape 2). Sans Phaser.
 *
 * Deux sortes de dessins, tous faits une fois au départ :
 * - les plans du décor, des toiles de numéros de teinte (0 : transparent), en bandes qui se répètent.
 *   Chaque famille a ses teintes de nuit et ses teintes d'aube : l'écran les mêle d'après l'heure ;
 * - ce qui vole (la navette, les jouets, les ombres, leurs chapeaux), des images en couleurs, qui gardent leur éclat.
 *
 * Tout est tourné comme dans le vol : la navette vers la droite, ce qui vient vers la gauche.
 */

import { melange, pasDuHasard } from '../../core/hasard';
import { type Famille, type Toile, entreDose, mot, toile } from '../../plaine/dessins';

// ---------- Les outils ----------

function poser(t: Toile, x: number, y: number, k: number): void {
  x = Math.round(x);
  y = Math.round(y);
  if (y < 0 || y >= t.h) return;
  // Les bandes se répètent : ce qui dépasse à droite revient à gauche.
  x = ((x % t.l) + t.l) % t.l;
  t.px[y * t.l + x] = k;
}

function rectangle(t: Toile, x: number, y: number, l: number, h: number, k: number): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) poser(t, x + i, y + j, k);
}

/** Un hasard fixe, tiré d'une graine : les dessins sont toujours les mêmes. */
function hasardFixe(graine: number): () => number {
  let h = melange(graine, 0xe7a5);
  return () => (h = pasDuHasard(h)) / 4294967296;
}

// ---------- Les plans du décor ----------

/** La vitesse de chaque plan : 0, il ne bouge pas ; 1, il file comme la navette avance. */
export const PARALLAXE = { collines: 0.08, ville: 0.3, nuages: 0.5, proche: 0.75, avant: 1.1 } as const;

/** La ligne du haut de chaque bande, à l'écran. */
export const HAUTS = { collines: 150, ville: 172, foret: 170, nuagesBas: 132, toits: 200, riviere: 226, sapins: 182, merLoin: 184, merProche: 214 } as const;

export const FAMILLES = {
  /** 1 : la colline ; 2 : sa neige ; 3 : les ruines ; 4 : une fenêtre. */
  collines: { nuit: ['#141a4e', '#2c3a84', '#0c1038', '#ffc860'], aube: ['#7460a4', '#e0b0d0', '#4a3c7c', '#ffd890'] },
  /** 1 : un mur ; 2 : la neige des toits ; 3 : une fenêtre allumée ; 4 : un mur plus clair ; 5 : le toit ; 6 : le clocher. */
  ville: { nuit: ['#1c1848', '#8a9ae8', '#ffb040', '#2c2466', '#4a56a8', '#120e32'], aube: ['#7a5a94', '#ffe4ec', '#ffd880', '#96709e', '#d0a0c4', '#5a447a'] },
  /** 1 : le toit ; 2 : la neige ; 3 : la cheminée ; 4 : une lucarne allumée ; 5 : l'ombre de la neige. */
  toits: { nuit: ['#0e0c2a', '#aab8f8', '#2a1c3e', '#ffc050', '#5c6ac0'], aube: ['#4a3668', '#fff0f4', '#6a4a70', '#ffe090', '#d8b0d0'] },
  /** 1 : l'eau ; 2 : l'eau du bas ; 3 : un reflet chaud ; 4 : le quai ; 5 : sa neige ; 6 : une ride claire. */
  riviere: { nuit: ['#101a5e', '#0a1246', '#ffa838', '#221c4a', '#9aa8f0', '#3a50b0'], aube: ['#8a70b8', '#6a58a4', '#ffd070', '#6a5080', '#ffe8f0', '#e0b0d8'] },
  /** 1 : un sapin ; 2 : sa neige ; 3 : le sol. */
  foret: { nuit: ['#101a40', '#5a6cc0', '#1a2456'], aube: ['#4a4a88', '#f0c8dc', '#8a70a8'] },
  /** 1 : un sapin ; 2 : la neige ; 3 : l'ombre de la neige ; 4 : le tronc. */
  sapins: { nuit: ['#081028', '#a8b8f8', '#4a5cb0', '#1a1024'], aube: ['#1c3050', '#fff4f8', '#d8a8cc', '#4a3040'] },
  /** 1 : le clair du nuage ; 2 : son milieu ; 3 : son ombre. */
  nuages: { nuit: ['#5a66b8', '#38408c', '#222862'], aube: ['#fff6e8', '#ffd0d8', '#c898c8'] },
} as const satisfies Record<string, Famille>;

const TOUR = Math.PI * 2;

/** Les collines du fond, et les ruines du château sur la plus haute. */
export function collines(): Toile {
  const t = toile(512, 106);
  const haut = (x: number) => Math.round(36 + 15 * Math.sin((x / 512) * TOUR * 2 + 1) + 8 * Math.sin((x / 512) * TOUR * 5 + 2) + 3 * Math.sin((x / 512) * TOUR * 11));
  // Les ruines d'abord : la colline passe devant leur pied.
  const pied = haut(306);
  rectangle(t, 300, pied - 20, 11, 24, 3);
  for (let i = 0; i < 11; i += 4) rectangle(t, 300 + i, pied - 23, 2, 3, 3);
  rectangle(t, 282, pied - 9, 18, 14, 3);
  for (let i = 0; i < 18; i += 5) rectangle(t, 282 + i, pied - 11, 3, 2, 3);
  poser(t, 305, pied - 14, 4);
  poser(t, 305, pied - 13, 4);
  for (let x = 0; x < 512; x++) {
    const y = haut(x);
    for (let j = y; j < t.h; j++) poser(t, x, j, j < y + 3 ? 2 : 1);
  }
  return t;
}

/** Les maisons de la ville, serrées, leurs toits sous la neige, des fenêtres allumées, le clocher. */
export function ville(): Toile {
  const t = toile(512, 84);
  const h = hasardFixe(11);
  let x = 0;
  while (x < 512) {
    let l = 18 + Math.floor(h() * 20);
    if (512 - x - l < 18) l = 512 - x;
    const mur = 26 + Math.floor(h() * 26);
    const hautDuMur = t.h - mur;
    const teinte = h() < 0.5 ? 1 : 4;
    rectangle(t, x, hautDuMur, l, mur, teinte);
    // Le toit, à deux pentes, et sa neige.
    for (let i = 0; i < l; i++) {
      const y = hautDuMur - Math.round(Math.min(i, l - 1 - i) * 0.85);
      for (let j = y; j < hautDuMur; j++) poser(t, x + i, j, j < y + 2 ? 2 : 5);
    }
    // Les fenêtres.
    for (let fy = hautDuMur + 4; fy < t.h - 6; fy += 9)
      for (let fx = x + 4; fx < x + l - 4; fx += 7) if (h() < 0.42) rectangle(t, fx, fy, 2, 3, 3);
    x += l;
  }
  // Le clocher.
  rectangle(t, 236, 26, 10, 58, 6);
  for (let j = 0; j < 22; j++) {
    const d = Math.round((j / 22) * 5);
    rectangle(t, 241 - d, 4 + j, d * 2, 1, j % 6 < 2 ? 2 : 6);
  }
  rectangle(t, 240, 32, 2, 3, 3);
  return t;
}

/** Les grands toits tout proches, au début : la neige épaisse, les cheminées, une lucarne allumée. */
export function toits(): Toile {
  const t = toile(512, 56);
  const h = hasardFixe(23);
  let x = 0;
  while (x < 512) {
    let l = 64 + Math.floor(h() * 48);
    if (512 - x - l < 64) l = 512 - x;
    const faite = 6 + Math.floor(h() * 10);
    const pente = 0.45 + h() * 0.2;
    for (let i = 0; i < l; i++) {
      const y = faite + Math.round(Math.abs(i - l / 2) * pente);
      for (let j = y; j < t.h; j++) poser(t, x + i, j, j < y + 4 ? 2 : j < y + 5 ? 5 : 1);
    }
    // La cheminée, son chapeau de neige.
    const cx = x + Math.floor(l * (0.25 + h() * 0.15));
    const cy = faite + Math.round(Math.abs(cx - x - l / 2) * pente);
    rectangle(t, cx, cy - 9, 7, 12, 3);
    rectangle(t, cx - 1, cy - 11, 9, 2, 2);
    // La lucarne.
    if (h() < 0.7) {
      const lx = x + Math.floor(l * 0.62);
      const ly = faite + Math.round(Math.abs(lx - x - l / 2) * pente) + 9;
      rectangle(t, lx, ly, 6, 6, 4);
      rectangle(t, lx - 1, ly - 2, 8, 2, 2);
    }
    x += l;
  }
  return t;
}

/** La rivière : le quai et sa neige, l'eau, les fenêtres qui s'y reflètent. */
export function riviere(): Toile {
  const t = toile(512, 30);
  const h = hasardFixe(31);
  rectangle(t, 0, 0, 512, 2, 5);
  rectangle(t, 0, 2, 512, 4, 4);
  for (let x = 0; x < 512; x += 16) rectangle(t, x, 2, 1, 4, 5);
  for (let y = 6; y < t.h; y++) for (let x = 0; x < 512; x++) poser(t, x, y, y > 18 || (y > 14 && (x + y) % 2 === 0) ? 2 : 1);
  // Les rides.
  for (let n = 0; n < 70; n++) {
    const y = 8 + Math.floor(h() * 21);
    rectangle(t, Math.floor(h() * 512), y, 3 + Math.floor(h() * 7), 1, 6);
  }
  // Les reflets des fenêtres : des traits chauds, l'un sous l'autre.
  for (let n = 0; n < 14; n++) {
    const x0 = Math.floor(h() * 512);
    for (let y = 7; y < 28; y += 2) if (h() < 0.75) rectangle(t, x0 + Math.floor(h() * 3) - 1, y, 2 + Math.floor(h() * 3), 1, 3);
  }
  return t;
}

function sapin(t: Toile, cx: number, pied: number, hauteur: number, demi: number, etages: number): void {
  for (let r = 0; r < hauteur; r++) {
    // Chaque étage s'élargit, puis le suivant repart plus étroit.
    const e = (r / hauteur) * etages;
    const dans = e - Math.floor(e);
    const l = Math.max(1, Math.round(demi * ((Math.floor(e) + 0.35 + dans * 0.9) / etages)));
    const y = pied - hauteur + r;
    for (let i = -l; i <= l; i++) {
      // La neige tient sur le haut de chaque étage, du côté de la lumière.
      const neige = dans < 0.3 && i < l * 0.3;
      poser(t, cx + i, y, neige ? 2 : 1);
    }
  }
}

/** La forêt au loin : des sapins serrés. */
export function foret(): Toile {
  const t = toile(512, 86);
  const h = hasardFixe(41);
  rectangle(t, 0, 44, 512, 42, 3);
  for (let x = 0; x < 512; x += 6 + Math.floor(h() * 6)) {
    const hauteur = 20 + Math.floor(h() * 24);
    sapin(t, x, 50 + Math.floor(h() * 8), hauteur, hauteur / 3.4, 3);
  }
  return t;
}

/** Les grands sapins tout proches, et la neige à leur pied. */
export function sapinsProches(): Toile {
  const t = toile(512, 74);
  const h = hasardFixe(53);
  for (let x = 0; x < 512; x++) {
    const y = Math.round(58 + 4 * Math.sin((x / 512) * TOUR * 3) + 2 * Math.sin((x / 512) * TOUR * 8 + 1));
    for (let j = y; j < t.h; j++) poser(t, x, j, j < y + 3 ? 2 : 3);
  }
  for (let x = 14; x < 500; x += 30 + Math.floor(h() * 22)) {
    const hauteur = 40 + Math.floor(h() * 26);
    rectangle(t, x - 1, 60, 3, 6, 4);
    sapin(t, x, 62, hauteur, hauteur / 3.2, 4);
  }
  return t;
}

/** Des nuages : des ronds qui se touchent. `pleine` : une mer de nuages, pleine jusqu'en bas ; sinon, des nuages seuls, à fond plat. */
export function nuages(graine: number, l: number, h: number, pleine: boolean): Toile {
  const t = toile(l, h);
  const g = hasardFixe(graine);
  const ronds: number[] = [];
  if (pleine) {
    for (let x = 0; x < l; x += 9 + Math.floor(g() * 12)) ronds.push(x, 16 + Math.floor(g() * 10), 9 + Math.floor(g() * 9));
    // Sous les ronds, le creux de la mer de nuages : des traits d'ombre, doux et longs.
    for (let y = 22; y < h; y++)
      for (let x = 0; x < l; x++) {
        poser(t, x, y, y > 30 && y % 9 === 0 && (x + y * 7) % 61 < 40 ? 3 : 2);
      }
    // Une seconde rangée de ronds, plus bas : la mer a du relief.
    for (let x = 5; x < l; x += 14 + Math.floor(g() * 16)) ronds.push(x, 36 + Math.floor(g() * Math.max(1, h - 44)), 6 + Math.floor(g() * 6));
  } else {
    for (let x = 30; x < l - 60; x += 90 + Math.floor(g() * 90)) {
      const n = 3 + Math.floor(g() * 3);
      const y = 14 + Math.floor(g() * (h - 26));
      for (let i = 0; i < n; i++) ronds.push(x + i * 11, y - Math.floor(g() * 3), 6 + Math.floor(g() * 5) + (i > 0 && i < n - 1 ? 3 : 0), y + 3);
    }
  }
  const pas = pleine ? 3 : 4;
  // Le milieu d'abord, puis le clair, décalé vers la lumière.
  for (const [dr, dx, dy, k] of [
    [0, 0, 0, 2],
    [-2, -1, -2, 1],
  ] as const)
    for (let i = 0; i < ronds.length; i += pas) {
      const r = ronds[i + 2] + dr;
      const fond = pleine ? h : ronds[i + 3];
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++) {
          if (x * x + y * y > r * r) continue;
          const yy = ronds[i + 1] + y + dy;
          if (yy <= fond) poser(t, ronds[i] + x + dx, yy, k);
        }
    }
  return t;
}

// ---------- Ce qui vole : des images en couleurs ----------

/** Une image en couleurs, ligne par ligne ; 0 : transparent. */
export interface Image {
  l: number;
  h: number;
  px: Int32Array;
}

/**
 * Une image écrite en lettres : chaque lettre est une couleur de `teintes`, l'espace et le point sont transparents.
 * `bord` : un trait d'un pixel de cette couleur autour du dessin.
 */
function image(lignes: readonly string[], teintes: Readonly<Record<string, string>>, bord?: string): Image {
  const marge = bord ? 1 : 0;
  const l = Math.max(...lignes.map((s) => s.length)) + marge * 2;
  const h = lignes.length + marge * 2;
  const px = new Int32Array(l * h);
  lignes.forEach((ligne, y) => {
    for (let x = 0; x < ligne.length; x++) {
      const c = teintes[ligne[x]];
      if (c) px[(y + marge) * l + x + marge] = mot(c);
    }
  });
  const img = { l, h, px };
  if (bord) cerner(img, mot(bord));
  return img;
}

function cerner(img: Image, c: number): void {
  const { l, h, px } = img;
  const copie = px.slice();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      if (copie[y * l + x] !== 0) continue;
      if ((x > 0 && copie[y * l + x - 1] !== 0) || (x < l - 1 && copie[y * l + x + 1] !== 0) || (y > 0 && copie[(y - 1) * l + x] !== 0) || (y < h - 1 && copie[(y + 1) * l + x] !== 0))
        px[y * l + x] = c;
    }
}

/** Les teintes de la navette : blanche, une bande orange, la verrière bleue. */
const NAVETTE: Readonly<Record<string, string>> = {
  W: '#ffffff',
  w: '#dfe6ff',
  g: '#a8b4e4',
  s: '#6a78b8',
  O: '#ff8a20',
  o: '#d05a10',
  B: '#3a6ae8',
  b: '#9ad4ff',
  n: '#141a4a',
  m: '#4a4a6a',
};

/**
 * La navette de la chambre, vue de côté, 48 × 24 : le nez à droite, la dérive à l'arrière, l'aile sous le ventre.
 * Derrière la verrière, deux silhouettes : la petite est devant.
 */
export function navette(): Image {
  return image(
    [
      '                                              ',
      '    WWw                                       ',
      '    WWWw                                      ',
      '    OWWWw                                     ',
      '    OOWWWw                                    ',
      '     OWWWWw             bbBBBB                ',
      '     WWWWWWw         bbBBBnBBBBBB             ',
      '  m  WWWWWWWWWWWWWWWbBBnnBnnBBBBBBWW          ',
      ' mmWWWWWWWWWWWWWWWWWBBBnnBBnBBBBBBBWWWW       ',
      ' mmWWWWWWWWWWWWWWWWWWBBnnBBBBBBBBBWWWWWWW     ',
      ' mmwwWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWw   ',
      ' mmOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOwwwwwg  ',
      ' mmwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwg   ',
      ' mmggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgg     ',
      '  m gggggggggwwwwwwwwwwwwwwwwwwwggggggg       ',
      '       sssgggggggggggggggggggggss             ',
      '        wwwwwwwwwwwwwggsssss                  ',
      '         gwwwwwwwwwwwwg                       ',
      '          gOOOOOOOOOOg                        ',
      '           ggggggggggs                        ',
      '            ssssssss                          ',
      '                                              ',
    ],
    NAVETTE,
    '#141a4a',
  );
}

/** Une aile, en haut à gauche : pleine, ou perdue (son seul contour). */
export function aile(pleine: boolean): Image {
  return image(
    ['  WWWWW     ', ' WWWWWWWW   ', 'OOOOOOOOOOO ', ' wwwwwwwwwww', '  ggggggg   '],
    pleine ? NAVETTE : { W: '#2a2e66', w: '#2a2e66', O: '#2a2e66', g: '#2a2e66' },
    pleine ? '#141a4a' : '#5a60a8',
  );
}

/** Une boule de lumière orange. */
export function tir(): Image {
  return image([' oOOOo  ', 'oOYYYOo ', 'OYWWWYOo', 'oOYYYOo ', ' oOOOo  '], { W: '#fffbe0', Y: '#ffe060', O: '#ffa020', o: '#e05a10' });
}

const JOUET: Readonly<Record<string, string>> = {
  R: '#f04040',
  r: '#a81c40',
  P: '#ff9a7a',
  Y: '#ffd840',
  y: '#c88a10',
  T: '#30d8c8',
  t: '#108a98',
  W: '#eeeeff',
  g: '#9aa0c8',
  s: '#5a608a',
  V: '#c850e0',
  v: '#7a2aa0',
  L: '#f4a0ff',
};
const BORD_DES_JOUETS = '#1a1040';

/** L'hélice à ressort, en deux images : un jouet de fer-blanc rouge, sa clé dans le dos, l'hélice qui tourne. */
export function helice(): Image[] {
  const corps = [
    '       g        ',
    '       g        ',
    '    PRRRRRR     ',
    '  PPRRRRRRRR  Yy',
    ' PRRTTRRRRRRryYy',
    ' RRTWTtRRRRRryYy',
    ' YYYYYYYYYYYy Yy',
    ' RRRttRRRRRrr   ',
    '  rRRRRRRRrr    ',
    '    rrrrrr      ',
    '    s    s      ',
    '   ss   ss      ',
  ];
  return [image(['  WWWWWWWWWWW   ', ...corps], JOUET, BORD_DES_JOUETS), image(['     WgWgW      ', ...corps], JOUET, BORD_DES_JOUETS)];
}

/** Le ballon à pointes : un ballon violet, des pointes dorées, sa ficelle. */
export function ballon(): Image {
  return image(
    [
      '        Y         ',
      '   Y    Y    Y    ',
      '    y LLVVV y     ',
      '     LLLVVVVv     ',
      '    LLWLVVVVVv    ',
      '   LLWLVVVVVVvv   ',
      'YYyLLLVVVVVVVvvyYY',
      '   LVVVVVVVVVvv   ',
      '   VVVVVVVVVvvv   ',
      '    VVVVVVVvvv    ',
      '     vVVVvvvv     ',
      '    y vvvvv y     ',
      '   Y    v    Y    ',
      '        Y         ',
      '        g         ',
      '         g        ',
      '        g         ',
      '         g        ',
    ],
    JOUET,
    BORD_DES_JOUETS,
  );
}

/** Les pièces d'un jouet tombé : un ressort, une roue, une vis, un bout de tôle (rouge pour l'hélice, violet pour le ballon). */
export function pieces(): Image[] {
  return [
    image(['gg ', '  g', 'gg ', '  g', 'gg '], JOUET, BORD_DES_JOUETS),
    image([' YY ', 'YyyY', 'YyyY', ' YY '], JOUET, BORD_DES_JOUETS),
    image(['WW', ' g', ' g', ' g'], JOUET, BORD_DES_JOUETS),
    image(['PRR  ', 'RRRR ', ' rRRr'], JOUET, BORD_DES_JOUETS),
    image(['LVV  ', 'VVVV ', ' vVVv'], JOUET, BORD_DES_JOUETS),
  ];
}

const OMBRE: Readonly<Record<string, string>> = { N: '#120c2e', n: '#241a52', b: '#6a6aa0', v: '#3a2c78' };
const BORD_DES_OMBRES = '#7a68d0';

/** Le grand corbeau qui porte l'ombre, en deux images (les ailes hautes, les ailes basses). Il regarde vers la gauche. */
export function corbeau(): Image[] {
  const corps = [
    '   NNNn     ',
    '  NNNNNn   n',
    'bbNNNNNNNNNNNNNNNNNNNn        ',
    '  nNNNNNNNNNNNNNNNNNNNNNn     ',
    '    nNNNNNNNNNNNNNNNNNNNNNNn  ',
    '       nNNNNNNNNNNNn   nnNNNn ',
  ];
  const haute = ['               nNn', '              nNNNn', '             nNNNNNn', '            nNNNNNNn', '   NNNn     NNNNNNNn', '  NNNNNn   nNNNNNNN'];
  const basse = ['         nNNNNNNNn', '          nNNNNNNn', '           nNNNNn', '            nNn'];
  return [
    image([...haute, ...corps.slice(2), '          b    b', '          b    b', '', ''], OMBRE, BORD_DES_OMBRES),
    image(['', '', '', '', ...corps, ...basse], OMBRE, BORD_DES_OMBRES),
  ];
}

/** Le manteau de l'ombre, sans tête : sous le chapeau, rien. Deux images : elle plane, elle tend les bras pour attraper. */
export function manteau(): Image[] {
  return [
    image(
      [
        '      nNNNNn      ',
        '     NNNNNNNN     ',
        '    NNNNNNNNNN    ',
        '   nNNNnNNNNNNn   ',
        '   NNNNnNNNNNNN   ',
        '   NNNNnNNNNNNN   ',
        '   NNNNnNNNNNNNn  ',
        '  nNNNNnNNNNNNNN  ',
        '  NNNNNnNNNNNNNN  ',
        '  NNNNNnNNNNNNNNn ',
        '  NNNNNNnNNNNNNNN ',
        ' nNNNNNNnNNNNNNNN ',
        ' NNNNNNNnNNNNNNNNn',
        ' NNNNNNNNnNNNNNNNN',
        ' NNN NNNNNN NNNNN ',
        '  N   NNN    NN   ',
        '       N          ',
      ],
      OMBRE,
      BORD_DES_OMBRES,
    ),
    image(
      [
        '      nNNNNn      ',
        '     NNNNNNNN     ',
        '   NNNNNNNNNNN    ',
        ' NNNNNNnNNNNNNn   ',
        'NNN NNNnNNNNNNN   ',
        'N NNNNNnNNNNNNN   ',
        ' NNNNNNnNNNNNNNn  ',
        'NNN NNNnNNNNNNNN  ',
        'N  NNNNnNNNNNNNNN ',
        '   NNNNnNNNNNNNNNn',
        '   NNNNNnNNNNNNNNN',
        '   nNNNNnNNNNNNNNN',
        '    NNNNNnNNNNNNNN',
        '    NNNNNNnNNNNNN ',
        '     NNN NNNN NN  ',
        '      N   NN      ',
        '                  ',
      ],
      OMBRE,
      BORD_DES_OMBRES,
    ),
  ];
}

/** Les trois chapeaux : le haut-de-forme, le melon, le chapeau à large bord. */
export function chapeaux(): Image[] {
  return [
    image(['    NNNNNNNN    ', '    NNNNNNNN    ', '    NNNNNNNN    ', '    NNNNNNNN    ', '    vvvvvvvv    ', '    NNNNNNNN    ', ' NNNNNNNNNNNNNN '], OMBRE, BORD_DES_OMBRES),
    image(['                ', '     NNNNNN     ', '    NNNNNNNN    ', '   NNNNNNNNNN   ', '   vvvvvvvvvv   ', '   NNNNNNNNNN   ', ' NNNNNNNNNNNNNN '], OMBRE, BORD_DES_OMBRES),
    image(['                ', '                ', '     NNNNNN     ', '    NNNNNNNN    ', '    vvvvvvvv    ', '   NNNNNNNNNN   ', 'NNNNNNNNNNNNNNNN'], OMBRE, BORD_DES_OMBRES),
  ];
}

/** Le sapin illuminé, suspendu au-dessus de la rue (ses lumières sont posées par l'écran : elles clignotent). */
export function sapinSuspendu(): Image {
  const lignes: string[] = ['       Y       ', '      YYY      ', '       Y       '];
  for (let etage = 0; etage < 4; etage++)
    for (let r = 0; r < 8; r++) {
      const demi = 1 + etage + Math.floor(r * (0.6 + etage * 0.12));
      const neige = r < 2;
      const ligne = ' '.repeat(7 - Math.min(7, demi)) + (neige ? 'W' : 'G').repeat(Math.min(7, demi)) + 'G' + (neige ? 'g' : 'g').repeat(Math.min(7, demi));
      lignes.push(ligne);
    }
  lignes.push('       t       ', '       t       ');
  return image(lignes, { Y: '#ffe060', G: '#20a858', g: '#0e6a44', W: '#eeeeff', t: '#5a3a2a' }, '#0a2a30');
}

/** Les places des lumières du sapin suspendu, dans son image. */
export const LUMIERES_DU_SAPIN: readonly (readonly [number, number])[] = [
  [6, 8],
  [10, 10],
  [4, 15],
  [11, 17],
  [7, 20],
  [3, 24],
  [12, 26],
  [8, 29],
  [5, 33],
  [13, 34],
];
export const TEINTES_DES_LUMIERES: readonly number[] = ['#ff4040', '#ffe060', '#40c8ff', '#ffffff'].map(mot);

/** La bouteille, toute petite, qui flotte dans la rivière. */
export function bouteille(): Image {
  return image(['  ggggb ', 'tGGGGGgb', '  gggg  '], { G: '#40c890', g: '#1a8a6a', b: '#c8a060', t: '#1a8a6a' });
}

/** Le pont de pierre, ses trois arches, sa neige, deux lanternes. */
export function pont(): Image {
  const l = 168;
  const h = 50;
  const px = new Int32Array(l * h);
  const pierre = mot('#3a2e5e');
  const ombre = mot('#221a44');
  const neige = mot('#aab8f8');
  const feu = mot('#ffc050');
  for (let x = 0; x < l; x++) {
    // Le tablier bombe un peu au milieu.
    const haut = Math.round(10 - 4 * Math.sin((x / l) * Math.PI));
    for (let y = haut; y < h; y++) {
      const dansLArche = [28, 84, 140].some((cx) => {
        const dx = (x - cx) / 22;
        const dy = (y - h) / 30;
        return dx * dx + dy * dy < 1;
      });
      if (dansLArche) continue;
      px[y * l + x] = y < haut + 3 ? neige : (x + y * 3) % 11 === 0 ? ombre : pierre;
    }
  }
  for (const x of [56, 112]) {
    const haut = Math.round(10 - 4 * Math.sin((x / l) * Math.PI));
    for (let y = haut - 8; y < haut; y++) px[y * l + x] = ombre;
    for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) px[(haut - 11 + j) * l + x + i] = feu;
  }
  return { l, h, px };
}

/**
 * La grande maison, coupée comme une maison de poupée : la pièce de l'enfant, son lit, son étagère de jouets,
 * et le mur de droite, ouvert à la hauteur de la fenêtre. La navette sort par là.
 */
export const MAISON = { l: 296, mur: 282, fenetreHaut: 92, fenetreBas: 166 } as const;

export function maison(): Image {
  const l = MAISON.l;
  const h = 256;
  const px = new Int32Array(l * h);
  const c = {
    toit: mot('#120c2a'),
    neige: mot('#aab8f8'),
    papier: mot('#3a2458'),
    raie: mot('#462c66'),
    plinthe: mot('#241640'),
    sol: mot('#5a3a3a'),
    solSombre: mot('#3e2630'),
    mur: mot('#1c1236'),
    bois: mot('#7a4a3a'),
    drap: mot('#d8e0ff'),
    couverture: mot('#c03a5a'),
    lampe: mot('#ffd870'),
    cave: mot('#160e2c'),
  };
  const rect = (x: number, y: number, ll: number, hh: number, k: number) => {
    for (let j = Math.max(0, y); j < Math.min(h, y + hh); j++) for (let i = Math.max(0, x); i < Math.min(l, x + ll); i++) px[j * l + i] = k;
  };
  // Le toit, sa neige, le grenier.
  rect(0, 0, l, 44, c.toit);
  for (let x = 0; x < l; x++) rect(x, 14 + Math.round(x * 0.06), 1, 4, c.neige);
  // La pièce : le papier peint à raies, le plancher.
  rect(0, 44, MAISON.mur, 164, c.papier);
  for (let x = 6; x < MAISON.mur; x += 12) rect(x, 44, 2, 158, c.raie);
  rect(0, 202, MAISON.mur, 6, c.plinthe);
  rect(0, 208, l, 8, c.sol);
  for (let x = 0; x < l; x += 22) rect(x, 208, 1, 8, c.solSombre);
  rect(0, 216, l, 40, c.cave);
  // Le mur de droite, ouvert à la fenêtre.
  rect(MAISON.mur, 18, l - MAISON.mur, MAISON.fenetreHaut - 18, c.mur);
  rect(MAISON.mur, MAISON.fenetreBas, l - MAISON.mur, 256 - MAISON.fenetreBas, c.mur);
  rect(MAISON.mur - 2, MAISON.fenetreHaut - 4, l - MAISON.mur + 2, 4, c.bois);
  rect(MAISON.mur - 2, MAISON.fenetreBas, l - MAISON.mur + 2, 4, c.bois);
  rect(MAISON.mur, MAISON.fenetreBas + 4, l - MAISON.mur, 2, c.neige);
  // Le lit, la lampe de chevet et sa lueur.
  // (la lueur de la lampe se pose à la fin, en rond, sur le papier peint)
  rect(14, 184, 96, 4, c.drap);
  rect(14, 188, 96, 12, c.couverture);
  rect(10, 170, 6, 38, c.bois);
  rect(108, 180, 5, 28, c.bois);
  rect(16, 178, 22, 6, c.drap);
  rect(136, 190, 24, 18, c.bois);
  rect(146, 176, 3, 14, c.bois);
  rect(140, 166, 15, 10, c.lampe);
  // L'étagère et ses jouets : des cubes, une toupie, un petit robot.
  rect(182, 120, 76, 3, c.bois);
  const jouets = ['#f04040', '#ffd840', '#30d8c8', '#c850e0', '#40c8ff'].map(mot);
  rect(188, 112, 8, 8, jouets[0]);
  rect(197, 112, 8, 8, jouets[1]);
  rect(192, 104, 8, 8, jouets[2]);
  rect(214, 110, 10, 3, jouets[3]);
  rect(217, 113, 4, 5, jouets[3]);
  rect(218, 118, 2, 2, jouets[1]);
  rect(234, 106, 8, 8, jouets[4]);
  rect(236, 102, 4, 4, jouets[4]);
  rect(235, 114, 2, 6, jouets[4]);
  rect(239, 114, 2, 6, jouets[4]);
  // La lueur de la lampe : un rond chaud sur le mur, en quatre paliers.
  for (let y = 120; y < 208; y++)
    for (let x = 96; x < 200; x++) {
      const d = Math.sqrt((x - 147) * (x - 147) + (y - 170) * (y - 170));
      const k = px[y * l + x];
      if (d >= 46 || (k !== c.papier && k !== c.raie && k !== c.plinthe)) continue;
      px[y * l + x] = entreDose(k, c.lampe, (4 - Math.floor(d / 11.5)) * 44);
    }
  // Un dessin d'enfant, punaisé au mur.
  rect(60, 96, 30, 24, c.drap);
  rect(66, 108, 8, 8, jouets[1]);
  rect(76, 102, 10, 3, jouets[4]);
  return { l, h, px };
}
