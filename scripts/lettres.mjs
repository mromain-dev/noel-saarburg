// Découpe un logo dessiné sur fond magenta en une image par lettre, à sa taille d'écran, avec une palette commune.
// Chaque lettre garde sa place dans le logo (lettres.json) : le jeu les fait arriver une à une.
//
// Usage :
//   node scripts/lettres.mjs <source> <dossier de sortie> --texte "INFINITE MEGA STARS" --largeur 264 --couleurs 48
//
// La source est une image du logo entier, sur fond magenta uni (assets/sources/studio-logo-canva.png).
// Les lettres sont trouvées comme des taches (pixels voisins qui ne sont pas du fond), rangées par ligne
// puis de gauche à droite, et nommées d'après le texte (les espaces séparent les lignes).
// Sortie : lettre-00.png, lettre-01.png… (fond transparent), lettres.json (place et taille de chaque lettre),
// logo.palette.json.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { coupeMediane, dedoublonner, estMagenta, lireImage, plusProche, versHex } from './outils-images.mjs';

function options(argv) {
  const o = { texte: 'INFINITE MEGA STARS', largeur: 264, couleurs: 48 };
  const libres = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const cle = argv[i].slice(2);
      const val = argv[++i];
      o[cle] = cle === 'texte' ? val : Number(val);
    } else libres.push(argv[i]);
  }
  if (libres.length !== 2) {
    console.error('Usage : node scripts/lettres.mjs <source> <dossier> --texte "..." --largeur 264 --couleurs 48');
    process.exit(1);
  }
  return { ...o, source: libres[0], sortie: libres[1] };
}

/** Les taches de pixels qui ne sont pas du fond (voisins en comptant les diagonales), avec leur cadre. */
function taches(img) {
  const { width: w, height: h, data } = img;
  const sujet = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) sujet[i] = estMagenta(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) ? 0 : 1;
  const numero = new Int32Array(w * h);
  const liste = [];
  const pile = [];
  for (let i = 0; i < w * h; i++) {
    if (!sujet[i] || numero[i]) continue;
    const t = { x0: w, y0: h, x1: -1, y1: -1, n: 0, id: liste.length + 1 };
    numero[i] = t.id;
    pile.push(i);
    while (pile.length) {
      const k = pile.pop();
      const x = k % w;
      const y = (k - x) / w;
      t.n++;
      t.x0 = Math.min(t.x0, x);
      t.x1 = Math.max(t.x1, x);
      t.y0 = Math.min(t.y0, y);
      t.y1 = Math.max(t.y1, y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx;
          if (sujet[j] && !numero[j]) {
            numero[j] = t.id;
            pile.push(j);
          }
        }
      }
    }
    liste.push(t);
  }
  return { liste, numero };
}

/** Sépare les taches quand les contours sombres se touchent : on part des cœurs clairs puis on étend sur le reste du sujet. */
function separerParCoeurs(img, sujet) {
  const { width: w, height: h, data } = img;
  const coeur = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!sujet[i]) continue;
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    if (r > 160 && g > 110) coeur[i] = 1;
  }
  const numero = new Int32Array(w * h);
  const graines = [];
  const pile = [];
  for (let i = 0; i < w * h; i++) {
    if (!coeur[i] || numero[i]) continue;
    const id = graines.length + 1;
    let n = 0;
    numero[i] = id;
    pile.push(i);
    const pixels = [i];
    while (pile.length) {
      const k = pile.pop();
      n++;
      const x = k % w;
      const y = (k - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx;
          if (coeur[j] && !numero[j]) {
            numero[j] = id;
            pile.push(j);
            pixels.push(j);
          }
        }
      }
    }
    graines.push({ id, n, pixels });
  }
  // On ne garde que les cœurs de taille suffisante (vrais corps de lettres).
  const seuil = (w * h) / 2000;
  numero.fill(0);
  const file = [];
  let nouveauId = 0;
  for (const g of graines) {
    if (g.n <= seuil) continue;
    nouveauId++;
    for (const p of g.pixels) {
      numero[p] = nouveauId;
      file.push(p);
    }
  }
  // Propagation en largeur dans tout le sujet (contours sombres, houx…) jusqu'aux bords.
  let tete = 0;
  while (tete < file.length) {
    const k = file[tete++];
    const id = numero[k];
    const x = k % w;
    const y = (k - x) / w;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (sujet[j] && !numero[j]) {
          numero[j] = id;
          file.push(j);
        }
      }
    }
  }
  const liste = [];
  for (let id = 1; id <= nouveauId; id++) {
    liste.push({ x0: w, y0: h, x1: -1, y1: -1, n: 0, id });
  }
  for (let i = 0; i < w * h; i++) {
    const id = numero[i];
    if (!id) continue;
    const t = liste[id - 1];
    const x = i % w;
    const y = (i - x) / w;
    t.n++;
    if (x < t.x0) t.x0 = x;
    if (x > t.x1) t.x1 = x;
    if (y < t.y0) t.y0 = y;
    if (y > t.y1) t.y1 = y;
  }
  return { liste, numero };
}

function regrouperEnLignes(grandes) {
  grandes.sort((a, b) => a.y0 + a.y1 - (b.y0 + b.y1));
  const lignes = [];
  for (const t of grandes) {
    const derniere = lignes[lignes.length - 1];
    if (derniere && (t.y0 + t.y1) / 2 < Math.max(...derniere.map((d) => d.y1))) derniere.push(t);
    else lignes.push([t]);
  }
  for (const l of lignes) l.sort((a, b) => a.x0 - b.x0);
  return lignes;
}

function main() {
  const o = options(process.argv.slice(2));
  const img = lireImage(o.source);
  let { liste, numero } = taches(img);
  // Les poussières (quelques pixels) ne sont pas des lettres.
  let grandes = liste.filter((t) => t.n > (img.width * img.height) / 2000);
  let lignes = regrouperEnLignes(grandes);

  const mots = o.texte.split(/\s+/);
  const attenduMulti = mots.map((m) => m.length);
  const totalAttendu = attenduMulti.reduce((a, b) => a + b, 0);
  const correspond = (ls) => {
    const tr = ls.map((l) => l.length);
    return JSON.stringify(attenduMulti) === JSON.stringify(tr) || (ls.length === 1 && tr[0] === totalAttendu);
  };

  if (!correspond(lignes)) {
    const sujet = new Uint8Array(img.width * img.height);
    for (let i = 0; i < img.width * img.height; i++) {
      sujet[i] = estMagenta(img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2]) ? 0 : 1;
    }
    ({ liste, numero } = separerParCoeurs(img, sujet));
    grandes = liste.filter((t) => t.n > (img.width * img.height) / 2000);
    lignes = regrouperEnLignes(grandes);
  }

  const trouve = lignes.map((l) => l.length);
  if (!correspond(lignes)) {
    throw new Error(`Lettres trouvées par ligne : ${trouve.join(', ')} ; attendues : ${attenduMulti.join(', ')} (ou ${totalAttendu} sur une ligne)`);
  }
  const lettresParLigne = lignes.length === 1 && mots.length > 1 ? [mots.join('')] : mots;

  // L'échelle : le logo entier fait `largeur` pixels de large.
  const toutes = lignes.flat();
  const gx = Math.min(...toutes.map((t) => t.x0));
  const gy = Math.min(...toutes.map((t) => t.y0));
  const largeurSource = Math.max(...toutes.map((t) => t.x1)) - gx + 1;
  const k = o.largeur / largeurSource;

  // Chaque lettre, réduite : moyenne des pixels de la lettre dans chaque case ; transparente si la lettre y est minoritaire.
  const reduites = [];
  lignes.forEach((ligne, li) =>
    ligne.forEach((t, ci) => {
      const x = Math.floor((t.x0 - gx) * k);
      const y = Math.floor((t.y0 - gy) * k);
      const largeur = Math.ceil((t.x1 - gx + 1) * k) - x;
      const hauteur = Math.ceil((t.y1 - gy + 1) * k) - y;
      const px = [];
      for (let ty = 0; ty < hauteur; ty++) {
        for (let tx = 0; tx < largeur; tx++) {
          const xa = Math.floor(gx + (x + tx) / k);
          const xb = Math.max(xa + 1, Math.floor(gx + (x + tx + 1) / k));
          const ya = Math.floor(gy + (y + ty) / k);
          const yb = Math.max(ya + 1, Math.floor(gy + (y + ty + 1) / k));
          let r = 0;
          let g = 0;
          let b = 0;
          let n = 0;
          let total = 0;
          for (let sy = ya; sy < yb; sy++) {
            for (let sx = xa; sx < xb; sx++) {
              total++;
              if (numero[sy * img.width + sx] !== t.id) continue;
              const i = (sy * img.width + sx) * 4;
              r += img.data[i];
              g += img.data[i + 1];
              b += img.data[i + 2];
              n++;
            }
          }
          px.push(n * 2 >= total ? [r / n, g / n, b / n] : null);
        }
      }
      reduites.push({ lettre: lettresParLigne[li][ci], ligne: li, x, y, largeur, hauteur, px });
    }),
  );

  const palette = dedoublonner(coupeMediane(reduites.flatMap((l) => l.px.filter(Boolean)), o.couleurs));
  const places = [];
  reduites.forEach((l, i) => {
    const png = new PNG({ width: l.largeur, height: l.hauteur });
    l.px.forEach((p, j) => {
      if (!p) return;
      const c = palette[plusProche(palette, p[0], p[1], p[2])];
      png.data.set([c[0], c[1], c[2], 255], j * 4);
    });
    const fichier = `lettre-${String(i).padStart(2, '0')}.png`;
    writeFileSync(join(o.sortie, fichier), PNG.sync.write(png));
    places.push({ lettre: l.lettre, ligne: l.ligne, x: l.x, y: l.y, largeur: l.largeur, hauteur: l.hauteur, fichier });
  });
  const largeurLogo = Math.max(...places.map((p) => p.x + p.largeur));
  const hauteurLogo = Math.max(...places.map((p) => p.y + p.hauteur));
  writeFileSync(join(o.sortie, 'lettres.json'), `${JSON.stringify({ largeur: largeurLogo, hauteur: hauteurLogo, lettres: places }, null, 2)}\n`);
  writeFileSync(join(o.sortie, 'logo.palette.json'), `${JSON.stringify({ palette: palette.map(versHex) }, null, 2)}\n`);
  console.log(`${places.length} lettres, logo de ${largeurLogo} × ${hauteurLogo}, ${palette.length} couleurs.`);
}

main();
