// Les images de la chambre (le « hub »), pour le jeu : le parc, les trois jouets et le chat, découpés des planches
// de Canva, réduits à leur taille de jeu et ramenés sur la palette de la chambre. Usage :
//   npm run images -- assets/sources/hub-chambre-canva.png assets/hub/chambre --hauteur 224 --total 200 --fixes "#eeeeff,#ff00ff"
//   node --no-warnings scripts/chambre-images.ts
// Écrit dans assets/hub/ : parc.png (de jour, le ciel transparent), poste.png, dinosaure.png, navette.png,
// chat-0.png à chat-3.png (yeux ouverts, fermés, tête penchée, queue de l'autre côté).
// Le découpage est repris de scripts/maquette-chambre.ts. Syntaxe TypeScript effaçable uniquement.

import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

type Rgb = readonly [number, number, number];

const PALETTE: Rgb[] = (JSON.parse(readFileSync('assets/hub/chambre.palette.json', 'utf8')).palette as string[])
  .map((h) => Number.parseInt(h.slice(1), 16))
  .map((n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const)
  // Le magenta marque les vitres : aucun lutin ne le porte.
  .filter(([r, g, b]) => !(r === 255 && g === 0 && b === 255));

function plusProche(r: number, g: number, b: number): Rgb {
  let [mieux, ecart] = [PALETTE[0], Infinity];
  for (const c of PALETTE) {
    const d = (c[0] - r) ** 2 * 2 + (c[1] - g) ** 2 * 4 + (c[2] - b) ** 2 * 3;
    if (d < ecart) [mieux, ecart] = [c, d];
  }
  return mieux;
}

interface Morceau {
  png: PNG;
  x: number;
  y: number;
  l: number;
  h: number;
  fond: Rgb;
  objets?: Int32Array;
  numero?: number;
}

const couleurDuFond = (m: Morceau, x: number, y: number) => {
  const o = (y * m.png.width + x) * 4;
  return Math.abs(m.png.data[o] - m.fond[0]) + Math.abs(m.png.data[o + 1] - m.fond[1]) + Math.abs(m.png.data[o + 2] - m.fond[2]) < 110;
};
const estDuFond = (m: Morceau, x: number, y: number) => (m.objets ? m.objets[y * m.png.width + x] !== m.numero : couleurDuFond(m, x, y));

function entier(png: PNG): Morceau {
  const o0 = (4 * png.width + 4) * 4;
  return { png, x: 0, y: 0, l: png.width, h: png.height, fond: [png.data[o0], png.data[o0 + 1], png.data[o0 + 2]] };
}

/** Découpe la planche en objets : les plus grandes taches qui ne sont pas du fond, de gauche à droite. */
function objetsDeLaPlanche(png: PNG, combien: number): Morceau[] {
  const tout = entier(png);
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

/** Réduit un morceau (la moyenne de chaque bloc, le fond ôté), sur la palette, et l'écrit. `e` : pixels de la source pour un pixel du jeu. */
function ecrire(chemin: string, m: Morceau, e: number): void {
  const [l, h] = [Math.round(m.l / e), Math.round(m.h / e)];
  const png = new PNG({ width: l, height: h });
  for (let j = 0; j < h; j++)
    for (let i = 0; i < l; i++) {
      const somme = [0, 0, 0];
      let [pleins, total] = [0, 0];
      const pas = Math.max(1, Math.floor(e / 6));
      for (let y = Math.floor(m.y + j * e); y < Math.min(m.y + m.h, Math.max(Math.floor(m.y + j * e) + 1, Math.floor(m.y + (j + 1) * e))); y += pas)
        for (let x = Math.floor(m.x + i * e); x < Math.min(m.x + m.l, Math.max(Math.floor(m.x + i * e) + 1, Math.floor(m.x + (i + 1) * e))); x += pas) {
          total++;
          if (estDuFond(m, x, y)) continue;
          pleins++;
          const o = (y * m.png.width + x) * 4;
          for (let k = 0; k < 3; k++) somme[k] += m.png.data[o + k];
        }
      const [r, g, b] = somme.map((v) => v / Math.max(1, pleins));
      // Le liseré violet que la réduction garde du fond : ôté.
      const lisere = r > g + 25 && b > g + 25 && pleins < total;
      const o = (j * l + i) * 4;
      if (pleins * 2 > total && !lisere) png.data.set([...plusProche(r, g, b), 255], o);
      else png.data.set([0, 0, 0, 0], o);
    }
  writeFileSync(chemin, PNG.sync.write(png));
  console.log(`${chemin} : ${l} × ${h}`);
}

const lire = (chemin: string) => PNG.sync.read(readFileSync(chemin));

// Les vitres de la chambre : la boîte du magenta. Le parc prend leur hauteur.
const chambre = lire('assets/hub/chambre.png');
let [y0, y1] = [chambre.height, 0];
for (let y = 0; y < chambre.height; y++)
  for (let x = 0; x < chambre.width; x++) {
    const o = (y * chambre.width + x) * 4;
    if (chambre.data[o] > 180 && chambre.data[o + 2] > 180 && chambre.data[o + 1] < 110) [y0, y1] = [Math.min(y0, y), Math.max(y1, y)];
  }
const hauteurDesVitres = y1 - y0 + 1;

const parc = entier(lire('assets/sources/hub-parc-canva.png'));
ecrire('assets/hub/parc.png', parc, parc.h / hauteurDesVitres);

// Le poste, le dinosaure, la navette : leur largeur dans le jeu.
const LARGEURS = [26, 56, 64];
objetsDeLaPlanche(lire('assets/sources/hub-jouets-canva.png'), 3).forEach((m, k) => ecrire(`assets/hub/${['poste', 'dinosaure', 'navette'][k]}.png`, m, m.l / LARGEURS[k]));

// Le chat, tout neuf : quatre poses, à la même échelle.
const chats = objetsDeLaPlanche(lire('assets/sources/hub-chat-canva.png'), 4);
chats.forEach((m, k) => ecrire(`assets/hub/chat-${k}.png`, m, chats[0].h / 34));
