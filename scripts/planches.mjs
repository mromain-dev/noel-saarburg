// Les planches : plusieurs images sur une seule source, posées en rangées sur un fond magenta.
// Une planche coûte une seule demande à Gemini au lieu d'une par image ; sa carte de relief aussi (une « planche jumelle »).
//
// - `decouperLaPlanche(img)` trouve les images d'une planche : les rangées, puis dans chaque rangée les images,
//   séparées par du magenta. Rend une liste de rangées, chacune une liste de cadres [x, y, largeur, hauteur], de gauche à droite.
// - En ligne de commande, `node scripts/planches.mjs <réglages.json> <nom>` assemble une planche à partir d'images
//   déjà reçues (chacune découpée), pour en demander la carte de relief en une seule fois (assets/route/planches.json).
//
// Les réglages d'une planche à assembler :
//   { "sortie": "fichier.png", "largeur": 2400, "rangees": [ { "source": "...", "noms": ["a", "b"] }, ... ] }
// Chaque rangée de la sortie reprend les images d'une rangée de sa source, dans l'ordre, à la même échelle que la source.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { PNG } from 'pngjs';
import { estMagenta, lireImage } from './outils-images.mjs';

/** Les pixels laissés de côté au bord de la source : une capture d'écran y laisse parfois une ligne. */
const BORD = 3;

/**
 * Les images d'une planche, rangée par rangée, de gauche à droite : pour chacune, son cadre [x, y, largeur, hauteur]
 * et `dedans(x, y)`, qui dit si un pixel de la source est à elle.
 * Chaque image est une tache d'un seul tenant, sur une grille de `cellule` pixels (assez fine pour séparer deux objets
 * qui se frôlent). Une petite tache tout près d'une grande s'y rattache (la neige posée sur un toit, détachée de quelques pixels).
 * Les taches perdues (bruit du JPEG) sont oubliées. Deux taches sont dans la même rangée si elles se recouvrent en hauteur.
 */
export function decouperLaPlanche(img, { fond = estMagenta, cellule = 4, minimum = 0.0004, rattacher = 0.15 } = {}) {
  const { width: w, height: h, data } = img;
  const gw = Math.ceil(w / cellule);
  const gh = Math.ceil(h / cellule);
  // Une case compte si plus d'un quart de ses pixels ne sont pas du fond.
  const plein = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++)
    for (let gx = 0; gx < gw; gx++) {
      let n = 0;
      let t = 0;
      for (let y = gy * cellule; y < Math.min(h - BORD, (gy + 1) * cellule); y++)
        for (let x = gx * cellule; x < Math.min(w - BORD, (gx + 1) * cellule); x++) {
          if (y < BORD || x < BORD) continue;
          const i = (y * w + x) * 4;
          t++;
          if (!fond(data[i], data[i + 1], data[i + 2])) n++;
        }
      plein[gy * gw + gx] = t > 0 && n * 4 > t ? 1 : 0;
    }
  // Les taches, par union de cases voisines (huit voisines).
  const parent = new Int32Array(gw * gh).map((_, i) => i);
  const racine = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const unir = (a, b) => {
    const ra = racine(a);
    const rb = racine(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let gy = 0; gy < gh; gy++)
    for (let gx = 0; gx < gw; gx++) {
      const i = gy * gw + gx;
      if (!plein[i]) continue;
      if (gx > 0 && plein[i - 1]) unir(i, i - 1);
      if (gy > 0) {
        if (plein[i - gw]) unir(i, i - gw);
        if (gx > 0 && plein[i - gw - 1]) unir(i, i - gw - 1);
        if (gx < gw - 1 && plein[i - gw + 1]) unir(i, i - gw + 1);
      }
    }
  const taches = new Map();
  for (let i = 0; i < gw * gh; i++) {
    if (!plein[i]) continue;
    const r = racine(i);
    const gx = i % gw;
    const gy = (i / gw) | 0;
    const t = taches.get(r) ?? { x0: gx, y0: gy, x1: gx, y1: gy, aire: 0, racines: new Set([r]) };
    t.x0 = Math.min(t.x0, gx);
    t.y0 = Math.min(t.y0, gy);
    t.x1 = Math.max(t.x1, gx);
    t.y1 = Math.max(t.y1, gy);
    t.aire++;
    taches.set(r, t);
  }
  let liste = [...taches.values()].filter((t) => t.aire >= gw * gh * minimum);
  // Une petite tache tout près d'une grande s'y rattache.
  const ecart = Math.max(3, Math.round(Math.min(gw, gh) * 0.01));
  const distance = (a, b) => Math.max(0, a.x0 - b.x1, b.x0 - a.x1) + Math.max(0, a.y0 - b.y1, b.y0 - a.y1);
  liste.sort((a, b) => b.aire - a.aire);
  const gardees = [];
  for (const t of liste) {
    const grande = gardees.find((g) => t.aire < g.aire * rattacher && distance(t, g) <= ecart);
    if (grande) {
      grande.x0 = Math.min(grande.x0, t.x0);
      grande.y0 = Math.min(grande.y0, t.y0);
      grande.x1 = Math.max(grande.x1, t.x1);
      grande.y1 = Math.max(grande.y1, t.y1);
      for (const r of t.racines) grande.racines.add(r);
    } else gardees.push({ ...t, racines: new Set(t.racines) });
  }
  // Les rangées : de haut en bas ; une tache rejoint la rangée qu'elle recouvre en hauteur.
  gardees.sort((a, b) => a.y0 + a.y1 - (b.y0 + b.y1));
  const rangees = [];
  for (const t of gardees) {
    const r = rangees.find((r) => Math.min(r.y1, t.y1) - Math.max(r.y0, t.y0) > 0.5 * Math.min(r.y1 - r.y0, t.y1 - t.y0));
    if (r) {
      r.taches.push(t);
      r.y0 = Math.min(r.y0, t.y0);
      r.y1 = Math.max(r.y1, t.y1);
    } else rangees.push({ y0: t.y0, y1: t.y1, taches: [t] });
  }
  rangees.sort((a, b) => a.y0 - b.y0);
  // En pixels de la source, resserrés au pixel près.
  return rangees.map((r) =>
    r.taches
      .sort((a, b) => a.x0 - b.x0)
      .map((t) => {
        const x0 = t.x0 * cellule;
        const y0 = t.y0 * cellule;
        const x1 = Math.min(w, (t.x1 + 1) * cellule) - 1;
        const y1 = Math.min(h, (t.y1 + 1) * cellule) - 1;
        const cadre = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
        /** Le pixel (x, y) de la source est-il à cette image (et pas à une voisine dont le cadre déborde sur le sien) ? */
        const dedans = (x, y) => {
          const gx = Math.floor(x / cellule);
          const gy = Math.floor(y / cellule);
          if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return false;
          const i = gy * gw + gx;
          if (plein[i]) return t.racines.has(racine(i));
          // Une case presque vide au bord de l'image : à elle si une case voisine est à elle.
          for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const j = i + dy * gw + dx;
            if (gx + dx >= 0 && gx + dx < gw && gy + dy >= 0 && gy + dy < gh && plein[j] && t.racines.has(racine(j))) return true;
          }
          return false;
        };
        return { cadre, dedans };
      }),
  );
}

/** Une copie de la source où seuls les pixels de cette image restent ; le reste devient magenta (le fond). */
export function isoler(img, tache) {
  const data = new Uint8Array(img.data);
  const [x0, y0, cw, ch] = tache.cadre;
  for (let y = y0; y < y0 + ch; y++)
    for (let x = x0; x < x0 + cw; x++) {
      if (tache.dedans(x, y)) continue;
      const i = (y * img.width + x) * 4;
      data[i] = 255;
      data[i + 1] = 0;
      data[i + 2] = 255;
    }
  return { ...img, data };
}

/** L'image seule, copiée dans une petite source à la taille de son cadre ; ce qui n'est pas à elle devient magenta. */
export function extraire(img, tache) {
  const [x0, y0, w, h] = tache.cadre;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = (y * w + x) * 4;
      data[d + 3] = 255;
      if (!tache.dedans(x0 + x, y0 + y)) {
        data[d] = 255;
        data[d + 2] = 255;
        continue;
      }
      const s = ((y0 + y) * img.width + x0 + x) * 4;
      data[d] = img.data[s];
      data[d + 1] = img.data[s + 1];
      data[d + 2] = img.data[s + 2];
    }
  return { width: w, height: h, data };
}

/** Les images d'une planche, nommées : `noms` donne les noms rangée par rangée. Rend { nom: tache }, ou une erreur claire. */
export function nommerLaPlanche(rangees, noms, source) {
  if (rangees.length !== noms.length)
    throw new Error(`${source} : ${rangees.length} rangées trouvées, ${noms.length} attendues (${rangees.map((r) => r.length).join(', ')} images par rangée).`);
  const cadres = {};
  rangees.forEach((rangee, i) => {
    if (rangee.length !== noms[i].length) throw new Error(`${source}, rangée ${i + 1} : ${rangee.length} images trouvées, ${noms[i].length} attendues.`);
    rangee.forEach((tache, j) => {
      if (noms[i][j]) cadres[noms[i][j]] = tache;
    });
  });
  return cadres;
}

/** Assemble une planche à partir d'images déjà reçues : chaque rangée de la sortie vient d'une source. */
function assembler(reglages) {
  const MARGE = 40;
  const morceaux = reglages.rangees.map((r) => {
    const img = lireImage(r.source);
    const toutes = decouperLaPlanche(img).flat();
    if (toutes.length !== r.noms.length) throw new Error(`${r.source} : ${toutes.length} images trouvées, ${r.noms.length} attendues.`);
    return { img, cadres: toutes };
  });
  const largeurs = morceaux.map((m) => m.cadres.reduce((s, t) => s + t.cadre[2], 0) + MARGE * (m.cadres.length + 1));
  const L = reglages.largeur ?? Math.max(...largeurs);
  const echelles = largeurs.map((l) => Math.min(1, L / l));
  const hauteurs = morceaux.map((m, i) => Math.round(Math.max(...m.cadres.map((t) => t.cadre[3])) * echelles[i]));
  const H = hauteurs.reduce((s, h) => s + h + MARGE, MARGE);
  const out = new PNG({ width: L, height: H });
  for (let i = 0; i < L * H; i++) {
    out.data[i * 4] = 255;
    out.data[i * 4 + 1] = 0;
    out.data[i * 4 + 2] = 255;
    out.data[i * 4 + 3] = 255;
  }
  let y = MARGE;
  morceaux.forEach((m, k) => {
    const e = echelles[k];
    let x = MARGE;
    for (const tache of m.cadres) {
      const [cx, cy, cw, ch] = tache.cadre;
      const tw = Math.round(cw * e);
      const th = Math.round(ch * e);
      // Posées sur la même ligne de sol, au plus proche (pas de lissage : la source est en gros pixels).
      const oy = y + hauteurs[k] - th;
      for (let ty = 0; ty < th; ty++)
        for (let tx = 0; tx < tw; tx++) {
          const sx = cx + Math.floor((tx + 0.5) / e);
          const sy = cy + Math.floor((ty + 0.5) / e);
          if (!tache.dedans(sx, sy)) continue;
          const s = (sy * m.img.width + sx) * 4;
          const d = ((oy + ty) * L + x + tx) * 4;
          out.data[d] = m.img.data[s];
          out.data[d + 1] = m.img.data[s + 1];
          out.data[d + 2] = m.img.data[s + 2];
        }
      x += tw + MARGE;
    }
    y += hauteurs[k] + MARGE;
  });
  mkdirSync(dirname(reglages.sortie), { recursive: true });
  writeFileSync(reglages.sortie, PNG.sync.write(out));
  console.log(`${reglages.sortie} : ${L} × ${H}, ${morceaux.length} rangées, ${morceaux.reduce((s, m) => s + m.cadres.length, 0)} images.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [chemin, nom] = process.argv.slice(2);
  if (!chemin || !nom) {
    console.error('Usage : node scripts/planches.mjs <réglages.json> <nom de la planche à assembler>');
    process.exit(1);
  }
  const tout = JSON.parse(readFileSync(chemin, 'utf8'));
  if (!tout.assembler?.[nom]) {
    console.error(`Pas de planche « ${nom} » à assembler dans ${chemin}.`);
    process.exit(1);
  }
  assembler(tout.assembler[nom]);
}
