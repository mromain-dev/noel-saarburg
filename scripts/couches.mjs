// Convertit les décors d'un écran à défilement (plans de parallaxe et morceaux de rue) en images Amiga :
// chaque image est réduite à sa taille de jeu, son fond magenta devient transparent,
// et toutes partagent une seule palette, calculée sur l'ensemble.
//
// Usage :
//   npm run couches -- assets/marche/couches.json
//
// Le fichier de réglages donne la palette à écrire, le nombre de couleurs, les couleurs imposées et,
// pour chaque couche :
//   - nom, source ;
//   - effacer : des rectangles [x, y, largeur, hauteur] de la source, repeints en fond (un trait parasite) ;
//   - zone : [x, y, largeur, hauteur], la partie de la source à prendre (une pose d'une planche de sprites) ;
//   - rotation : en degrés, dans le sens des aiguilles d'une montre, autour du milieu de la zone ;
//     faite en grand, avant de réduire, pour garder des pixels nets (les poses penchées d'un objet) ;
//   - rogner : true, pour couper le fond magenta autour du sujet avant de réduire ;
//   - largeur et hauteur dans le jeu ; avec une seule des deux, l'autre suit les proportions ;
//   - echelle : à la place de la largeur et de la hauteur, la réduction (les poses d'une planche, toutes à la même échelle) ;
//   - miroir : true, pour la retourner de gauche à droite (une maison qui sert deux fois) ;
//   - brume : de 0 à 1, pour la noyer dans le bleu de la nuit (les plans lointains) ; les lumières résistent ;
//   - plusProche : true, pour prendre le point du milieu de chaque bloc au lieu de la moyenne : un pixel art déjà dessiné
//     sur une grille garde ses traits fins (l'anneau jaune des yeux du chat en peluche) ;
//   - vote : true (ou "vote": true en tête du fichier, pour toutes ses couches ; une couche le refuse par "vote": false), pour prendre la teinte qui gagne dans chaque bloc au lieu de la moyenne : des bords nets et des couleurs
//     franches pour une image de départ en gros pixels (entre la moyenne, plus douce, et plusProche, plus dur) ;
//   - fondLarge : true (ou "fondLarge": true en tête du fichier), pour couper aussi le magenta mêlé au bord des dessins fins
//     (le halo rose d'une grille, d'une branche nue, sur une planche de Gemini) ;
//   - fondSombre : true, quand Canva a peint le fond d'un magenta plus sombre (#8c138f) que le magenta pur demandé ;
//     ce violet sombre est alors coupé lui aussi (la planche des icônes de la ville) ;
//   - eclat : de 0 à 1, la part de l'éclat (1 par défaut : des couleurs vives ; voir ECLAT dans outils-images.mjs) ;
//   - points : { nom: [x, y] } en pixels de la source (le goulot d'une bouteille) ; le script les suit
//     à travers la rotation, la découpe et la réduction, et les écrit dans le fichier `points`.
//   - relief : la carte de relief de la source (une image en gris, clair = qui avance, sur le même fond magenta ;
//     voir docs/prompts-gemini.md, partie O). Calée sur la source par le contour du magenta, découpée et réduite comme elle,
//     écrite en gris dans `relief/<nom>.png` à côté de l'image, retournée avec elle si elle a un miroir.
//     La lumière y lit la vraie hauteur de chaque point.
// - planches : des sources qui portent plusieurs images en rangées sur le magenta, et leur relief en planche jumelle
//   (voir deplierLesPlanches plus bas, et docs/prompts-gemini.md, partie P).
// Avec `reprendre` (une palette déjà faite, celle de l'écran où vont les images), il ne calcule pas de palette.
// Il écrit aussi, si `tailles` est donné, la taille de chaque image (le jeu s'en sert pour poser la rue).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PNG } from 'pngjs';
import { decouperLaPlanche, extraire, nommerLaPlanche } from './planches.mjs';
import { coupeMediane, dedoublonner, depuisHex, estChaud, estMagenta, lireImage, plusProche, raviverPixels, recadrer, reduire, reduireParVote, versHex } from './outils-images.mjs';

const chemin = process.argv[2];
if (!chemin) {
  console.error('Usage : node scripts/couches.mjs <réglages.json> [--seulement nom1,nom2]');
  process.exit(1);
}
const reglages = JSON.parse(readFileSync(chemin, 'utf8'));
const dossier = dirname(chemin);
const BRUME = depuisHex(reglages.brume ?? '#141a4a');

/** Le magenta sombre que Canva peint parfois à la place du magenta pur : rouge et bleu égaux, presque pas de vert. */
const estMagentaSombre = (r, g, b) => estMagenta(r, g, b) || (r > 110 && b > 110 && g < 50 && Math.abs(r - b) < 30);
/**
 * Le magenta mêlé au bord d'un dessin (le halo d'un JPEG de Gemini autour d'une grille fine, d'une branche nue) :
 * rouge et bleu bien au-dessus du vert, et proches l'un de l'autre. Les murs violets sombres n'y tombent pas (trop de bleu).
 */
const estMagentaMele = (r, g, b) => estMagenta(r, g, b) || (r > 90 && r - g > 60 && b - g > 60 && Math.abs(r - b) < 70);
/** Le test du fond pour une couche. */
const fondDe = (couche) => (couche?.fondSombre ? estMagentaSombre : (couche?.fondLarge ?? reglages.fondLarge) ? estMagentaMele : estMagenta);

/** Réduit au plus proche : chaque pixel prend le point du milieu de son bloc (NaN : le fond). */
function auPlusProche(img, tw, th, estFond) {
  const out = new Float64Array(tw * th * 3);
  for (let ty = 0; ty < th; ty++) {
    for (let tx = 0; tx < tw; tx++) {
      const x = img.x0 + Math.floor(((tx + 0.5) * img.w) / tw);
      const y = img.y0 + Math.floor(((ty + 0.5) * img.h) / th);
      const i = (y * img.width + x) * 4;
      const o = (ty * tw + tx) * 3;
      if (estFond(img.data[i], img.data[i + 1], img.data[i + 2])) out[o] = out[o + 1] = out[o + 2] = Number.NaN;
      else [out[o], out[o + 1], out[o + 2]] = [img.data[i], img.data[i + 1], img.data[i + 2]];
    }
  }
  return out;
}

/**
 * La carte de relief d'une couche, découpée et réduite comme elle : le cadre du sujet de la source (`cadre`, après rognage)
 * et celui de la carte se répondent ; la partie prise (`vue`) s'y reporte à l'échelle. Rend un gris par pixel (NaN : le fond).
 */
function reliefDe(c, cadre, vue, largeur, hauteur) {
  if (c.rotation || (c.zone && !c.zoneDuRelief)) throw new Error(`${c.nom} : le relief ne suit pas encore une rotation, ni une zone hors d'une planche.`);
  const carte = lire(c.relief);
  // Trois pixels de bord laissés de côté : une capture d'écran y laisse parfois une ligne (verte, noire) qui fausserait le cadre.
  // Dans une planche jumelle, la carte de l'image se cale par son propre contour, dans sa zone.
  const B = 3;
  const z = c.zoneDuRelief;
  const base = z ? { x0: z[0], y0: z[1], w: z[2], h: z[3] } : { x0: B, y0: B, w: carte.width - 2 * B, h: carte.height - 2 * B };
  const cr = c.rogner || z ? cadreDuSujet(carte, base.x0, base.y0, base.w, base.h, fondDe(c)) : { x0: 0, y0: 0, w: carte.width, h: carte.height };
  const ecart = Math.abs(cr.w / cr.h / (cadre.w / cadre.h) - 1);
  if (ecart > 0.02) console.warn(`${c.nom} : le relief n'a pas les proportions de l'image (${Math.round(ecart * 100)} % d'écart) : vérifier le calage.`);
  const kx = cr.w / cadre.w;
  const ky = cr.h / cadre.h;
  const vueDuRelief = {
    ...carte,
    x0: Math.round(cr.x0 + (vue.x0 - cadre.x0) * kx),
    y0: Math.round(cr.y0 + (vue.y0 - cadre.y0) * ky),
    w: Math.round(vue.w * kx),
    h: Math.round(vue.h * ky),
  };
  // La moyenne, pas le vote : une hauteur se moyenne sans mentir.
  const rgb = reduire(vueDuRelief, largeur, hauteur, fondDe(c));
  const gris = new Float64Array(largeur * hauteur);
  for (let i = 0; i < gris.length; i++) gris[i] = 0.3 * rgb[i * 3] + 0.59 * rgb[i * 3 + 1] + 0.11 * rgb[i * 3 + 2];
  // Retournée comme l'image : une hauteur ne change pas dans le miroir (la lumière tire ses pentes de la carte retournée).
  if (c.miroir) for (let y = 0; y < hauteur; y++) gris.subarray(y * largeur, (y + 1) * largeur).reverse();
  return gris;
}

const sources = new Map();
const lire = (s) => {
  if (!sources.has(s)) sources.set(s, lireImage(s));
  return sources.get(s);
};

/** Le fichier tel quel, ou le même avec l'autre extension (.png pour .jpg, et l'inverse) s'il n'existe que celui-là. */
function trouver(fichier) {
  if (existsSync(fichier)) return fichier;
  const autre = fichier.replace(/\.(png|jpe?g)$/i, (x) => (x.toLowerCase() === '.png' ? '.jpg' : '.png'));
  return existsSync(autre) ? autre : fichier;
}

/**
 * Les planches (docs/prompts-gemini.md, partie P) : plusieurs images sur une seule source, et leur carte de relief
 * sur une planche jumelle, rangée pareil. Chaque image devient une couche : isolée de ses voisines, découpée, rognée.
 * Une rangée donne sa `hauteur` en pixels de jeu : la plus haute de la rangée la prend, les autres suivent à la même
 * échelle ; `hauteurs` en donne une à une image seule. `reglages` s'ajoute à chaque couche de la planche.
 * Une planche pas encore reçue est sautée (ses images attendront) ; un relief pas encore reçu aussi (la lumière fait
 * alors sans, à la façon de chaque écran).
 */
function deplierLesPlanches(planches) {
  const out = [];
  for (const planche of planches ?? []) {
    // Gemini rend du PNG ou du JPEG : l'une ou l'autre extension.
    const p = { ...planche, source: trouver(planche.source), relief: planche.relief && trouver(planche.relief) };
    const noms = p.rangees.map((r) => r.noms);
    if (!existsSync(p.source)) {
      console.log(`${p.source} : pas encore reçue ; ${noms.flat().filter(Boolean).length} images attendront.`);
      continue;
    }
    const fond = p.reglages?.fondSombre ? estMagentaSombre : estMagenta;
    const img = lire(p.source);
    // `rattacher` : une petite tache près d'une grande s'y rattache (la girouette sur son toit, un lampion au bout du fil).
    const rangees = decouperLaPlanche(img, { fond, ...(p.rattacher ? { rattacher: p.rattacher } : {}) });
    console.log(`${p.source} : ${rangees.length} rangées de ${rangees.map((r) => r.length).join(', ')} images.`);
    const taches = nommerLaPlanche(rangees, noms, p.source);
    let reliefs = null;
    if (p.relief && existsSync(p.relief)) {
      const rr = decouperLaPlanche(lire(p.relief), { fond });
      console.log(`${p.relief} : ${rr.length} rangées de ${rr.map((r) => r.length).join(', ')} cartes.`);
      reliefs = nommerLaPlanche(rr, noms, p.relief);
    } else if (p.relief) console.log(`${p.relief} : pas encore reçue ; la lumière fera sans (chaque écran a sa façon).`);
    for (const r of p.rangees) {
      const plusHaute = Math.max(...r.noms.filter(Boolean).map((nom) => taches[nom].cadre[3]));
      for (const nom of r.noms) {
        if (!nom) continue;
        const t = taches[nom];
        const cle = `${p.source}#${nom}`;
        sources.set(cle, extraire(img, t));
        const seule = r.hauteurs?.[nom];
        const couche = { ...(p.reglages ?? {}), nom, source: cle, zone: [0, 0, t.cadre[2], t.cadre[3]], rogner: true, ...(seule ? { hauteur: seule } : { echelle: r.hauteur / plusHaute }) };
        if (reliefs) {
          const cr = `${p.relief}#${nom}`;
          sources.set(cr, extraire(lire(p.relief), reliefs[nom]));
          couche.relief = cr;
          couche.zoneDuRelief = [0, 0, reliefs[nom].cadre[2], reliefs[nom].cadre[3]];
        }
        out.push(couche);
      }
    }
  }
  return out;
}
reglages.couches = [...deplierLesPlanches(reglages.planches), ...(reglages.couches ?? [])];

// --seulement nom1,nom2 : ne refait que ces images, sur la palette déjà écrite ; les autres images, la palette, les tailles
// et les points des autres ne bougent pas. Pour reprendre un décor sans toucher aux personnages qui partagent sa palette.
const iSeulement = process.argv.indexOf('--seulement');
const seulement = iSeulement > 0 ? new Set(process.argv[iSeulement + 1].split(',')) : null;
if (seulement) {
  const inconnus = [...seulement].filter((n) => !reglages.couches.some((c) => c.nom === n));
  if (inconnus.length) {
    console.error(`Images inconnues dans ${chemin} : ${inconnus.join(', ')}`);
    process.exit(1);
  }
  reglages.couches = reglages.couches.filter((c) => seulement.has(c.nom));
  reglages.reprendre ??= reglages.palette;
}
const dejaEcrit = (fichier) => (seulement && fichier ? JSON.parse(readFileSync(fichier, 'utf8')) : {});

/** Le cadre du sujet : les lignes et colonnes où il y a assez de pixels qui ne sont pas du fond. */
function cadreDuSujet(img, x0, y0, w, h, fond = estMagenta) {
  const utile = (x, y) => {
    const i = (y * img.width + x) * 4;
    return !fond(img.data[i], img.data[i + 1], img.data[i + 2]);
  };
  const seuilL = Math.max(2, Math.floor(w * 0.004));
  const seuilC = Math.max(2, Math.floor(h * 0.004));
  let haut = y0 + h;
  let bas = y0 - 1;
  for (let y = y0; y < y0 + h; y++) {
    let n = 0;
    for (let x = x0; x < x0 + w; x++) if (utile(x, y)) n++;
    if (n >= seuilL) {
      haut = Math.min(haut, y);
      bas = y;
    }
  }
  let gauche = x0 + w;
  let droite = x0 - 1;
  for (let x = x0; x < x0 + w; x++) {
    let n = 0;
    for (let y = haut; y <= bas; y++) if (utile(x, y)) n++;
    if (n >= seuilC) {
      gauche = Math.min(gauche, x);
      droite = x;
    }
  }
  return { x0: gauche, y0: haut, w: droite - gauche + 1, h: bas - haut + 1 };
}

const MAGENTA = [255, 0, 255, 255];

/** Une copie de la source, des rectangles repeints en magenta. */
function effacer(img, rectangles) {
  const data = new Uint8Array(img.data);
  for (const [x0, y0, w, h] of rectangles) {
    for (let y = Math.max(0, y0); y < Math.min(img.height, y0 + h); y++) {
      for (let x = Math.max(0, x0); x < Math.min(img.width, x0 + w); x++) data.set(MAGENTA, (y * img.width + x) * 4);
    }
  }
  return { ...img, data };
}

/**
 * La zone tournée de `degres` autour de son milieu, dans une nouvelle image juste assez grande, le reste en magenta.
 * Rend aussi la fonction qui mène un point de la source à sa place dans la nouvelle image.
 */
function tourner(img, cadre, degres) {
  const a = (degres * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const cx = cadre.x0 + cadre.w / 2;
  const cy = cadre.y0 + cadre.h / 2;
  const width = Math.ceil(Math.abs(cadre.w * cos) + Math.abs(cadre.h * sin));
  const height = Math.ceil(Math.abs(cadre.w * sin) + Math.abs(cadre.h * cos));
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Le pixel d'arrivée, ramené dans la source par la rotation inverse (au plus proche : pas de flou).
      const dx = x + 0.5 - width / 2;
      const dy = y + 0.5 - height / 2;
      const sx = Math.floor(cx + dx * cos + dy * sin);
      const sy = Math.floor(cy - dx * sin + dy * cos);
      const o = (y * width + x) * 4;
      if (sx < cadre.x0 || sx >= cadre.x0 + cadre.w || sy < cadre.y0 || sy >= cadre.y0 + cadre.h) data.set(MAGENTA, o);
      else data.set(img.data.subarray((sy * img.width + sx) * 4, (sy * img.width + sx) * 4 + 4), o);
    }
  }
  const suivre = ([x, y]) => [width / 2 + (x - cx) * cos - (y - cy) * sin, height / 2 + (x - cx) * sin + (y - cy) * cos];
  return { image: { width, height, data }, suivre };
}

// 1. Chaque couche découpée, rognée, réduite à sa taille de jeu, sans laisser le magenta baver sur les bords.
const couches = reglages.couches.map((c) => {
  let img = lire(c.source);
  if (c.effacer) img = effacer(img, c.effacer);
  let cadre = c.zone ? { x0: c.zone[0], y0: c.zone[1], w: c.zone[2], h: c.zone[3] } : { x0: 0, y0: 0, w: img.width, h: img.height };
  let suivre = (p) => p;
  if (c.rotation) {
    const t = tourner(img, cadre, c.rotation);
    img = t.image;
    suivre = t.suivre;
    cadre = { x0: 0, y0: 0, w: img.width, h: img.height };
  }
  if (c.rogner) cadre = cadreDuSujet(img, cadre.x0, cadre.y0, cadre.w, cadre.h, fondDe(c));
  const largeur = c.echelle ? Math.max(1, Math.round(cadre.w * c.echelle)) : (c.largeur ?? Math.round((c.hauteur * cadre.w) / cadre.h));
  const hauteur = c.echelle ? Math.max(1, Math.round(cadre.h * c.echelle)) : (c.hauteur ?? Math.round((c.largeur * cadre.h) / cadre.w));
  // Avec la largeur et la hauteur imposées, on recadre au centre du sujet pour garder ses proportions.
  const recadree = c.largeur && c.hauteur ? recadrer({ width: cadre.w, height: cadre.h }, largeur / hauteur) : { x0: 0, y0: 0, w: cadre.w, h: cadre.h };
  const vue = { ...img, x0: cadre.x0 + recadree.x0, y0: cadre.y0 + recadree.y0, w: recadree.w, h: recadree.h };
  const px = c.plusProche ? auPlusProche(vue, largeur, hauteur, fondDe(c)) : ((c.vote ?? reglages.vote) ? reduireParVote : reduire)(vue, largeur, hauteur, fondDe(c));
  // Les points nommés, en pixels de l'image de jeu (au dixième près).
  const points = {};
  for (const [nom, p] of Object.entries(c.points ?? {})) {
    const [x, y] = suivre(p);
    let gx = ((x - vue.x0) * largeur) / vue.w;
    const gy = ((y - vue.y0) * hauteur) / vue.h;
    if (c.miroir) gx = largeur - gx;
    points[nom] = [Math.round(gx * 10) / 10, Math.round(gy * 10) / 10];
  }
  if (c.miroir) {
    for (let y = 0; y < hauteur; y++) {
      for (let x = 0; x < largeur / 2; x++) {
        const a = (y * largeur + x) * 3;
        const b = (y * largeur + largeur - 1 - x) * 3;
        for (let k = 0; k < 3; k++) [px[a + k], px[b + k]] = [px[b + k], px[a + k]];
      }
    }
  }
  if (c.brume) {
    for (let i = 0; i < px.length; i += 3) {
      if (Number.isNaN(px[i])) continue;
      // Une fenêtre allumée perce la brume : elle ne s'y noie qu'à moitié.
      const f = estChaud(px[i], px[i + 1], px[i + 2]) && px[i] > 170 ? c.brume * 0.45 : c.brume;
      for (let k = 0; k < 3; k++) px[i + k] = px[i + k] * (1 - f) + BRUME[k] * f;
    }
  }
  // Les couleurs avivées (voir ECLAT, outils-images.mjs) ; « eclat » : 0 dans les réglages les laisse telles quelles.
  raviverPixels(px, c.eclat ?? reglages.eclat ?? 1);
  return { ...c, largeur, hauteur, px, points, gris: c.relief ? reliefDe(c, cadre, vue, largeur, hauteur) : null };
});

// 2. Une palette pour toutes : couleurs imposées, puis froides et chaudes à part (sinon la nuit prend tout).
//    Ou celle de l'écran, reprise telle quelle.
function calculerPalette() {
  const chauds = [];
  const froids = [];
  for (const c of couches) {
    for (let i = 0; i < c.px.length; i += 3) {
      if (Number.isNaN(c.px[i])) continue;
      const p = [c.px[i], c.px[i + 1], c.px[i + 2]];
      (estChaud(p[0], p[1], p[2]) ? chauds : froids).push(p);
    }
  }
  const fixes = (reglages.fixes ?? []).map(depuisHex);
  const nChaudes = Math.min(reglages.chaudes ?? 9, chauds.length);
  return dedoublonner([...fixes, ...coupeMediane(froids, reglages.total - fixes.length - nChaudes), ...coupeMediane(chauds, nChaudes)]);
}
const palette = reglages.reprendre ? JSON.parse(readFileSync(reglages.reprendre, 'utf8')).palette.map(depuisHex) : calculerPalette();

// 3. Chaque couche dans la palette, le fond transparent.
const tailles = dejaEcrit(reglages.tailles);
for (const c of couches) {
  const png = new PNG({ width: c.largeur, height: c.hauteur });
  for (let i = 0, j = 0; i < c.px.length; i += 3, j += 4) {
    if (Number.isNaN(c.px[i])) {
      png.data[j] = png.data[j + 1] = png.data[j + 2] = png.data[j + 3] = 0;
      continue;
    }
    const k = plusProche(palette, c.px[i], c.px[i + 1], c.px[i + 2]);
    [png.data[j], png.data[j + 1], png.data[j + 2]] = palette[k];
    png.data[j + 3] = 255;
  }
  const sortie = join(dossier, `${c.nom}.png`);
  writeFileSync(sortie, PNG.sync.write(png));
  tailles[c.nom] = [c.largeur, c.hauteur];
  console.log(`${sortie} : ${c.largeur} × ${c.hauteur}`);
  if (c.gris) {
    // Le relief en gris ; transparent là où sa source est magenta. Les petits trous de l'image gardent leur hauteur :
    // le jeu les bouche (voir boucher, src/ville/facades.ts).
    const carte = new PNG({ width: c.largeur, height: c.hauteur });
    for (let i = 0; i < c.gris.length; i++) {
      const vide = Number.isNaN(c.gris[i]);
      const g = vide ? 0 : Math.round(c.gris[i]);
      carte.data[i * 4] = carte.data[i * 4 + 1] = carte.data[i * 4 + 2] = g;
      carte.data[i * 4 + 3] = vide ? 0 : 255;
    }
    mkdirSync(join(dossier, 'relief'), { recursive: true });
    const chemin = join(dossier, 'relief', `${c.nom}.png`);
    writeFileSync(chemin, PNG.sync.write(carte));
    console.log(`${chemin} : son relief`);
  }
}

const hex = palette.map(versHex);
const lesSources = [...new Set(reglages.couches.map((c) => c.source.split('#')[0]))];
if (reglages.reprendre) console.log(`Palette reprise de ${reglages.reprendre} : ${hex.length} couleurs.`);
else {
  writeFileSync(
    reglages.palette,
    `${JSON.stringify({ sources: lesSources, couleurs: hex.length, chaudes: palette.filter((c) => estChaud(...c)).length, palette: hex }, null, 2)}\n`,
  );
  console.log(`${reglages.palette} : ${hex.length} couleurs.`);
}
if (reglages.points) {
  const points = { ...dejaEcrit(reglages.points), ...Object.fromEntries(couches.filter((c) => c.points && Object.keys(c.points).length).map((c) => [c.nom, c.points])) };
  writeFileSync(reglages.points, `${JSON.stringify(points, null, 2)}\n`);
  console.log(`${reglages.points} : les points de ${Object.keys(points).length} images.`);
}
if (reglages.tailles) {
  writeFileSync(reglages.tailles, `${JSON.stringify(tailles, null, 2)}\n`);
  console.log(`${reglages.tailles} : ${Object.keys(tailles).length} images.`);
}
