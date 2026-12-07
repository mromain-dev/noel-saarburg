// Le guide des angles pour les virages de Peter : une maquette de voiture en blocs gris, tournée par le code,
// en cinq poses sur une rangée, sur le fond magenta. On la joint à Gemini avec la voiture à dessiner : il « habille »
// chaque bloc. Les angles, la taille, la hauteur de vue et la ligne des roues sont alors les mêmes pour toutes les époques.
// La maquette n'est aucune voiture : un coffre, un habitacle, quatre roues.
//
//   node scripts/guide-virages.mjs [sortie.png] [angles en degrés, séparés par des virgules]
//
// Par défaut : assets/route/guides/guide-virages.png, angles 0,8,16,24,32.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { PNG } from 'pngjs';

const sortie = process.argv[2] ?? 'assets/route/guides/guide-virages.png';
const angles = (process.argv[3] ?? '0,8,16,24,32').split(',').map(Number);

// Dessin en petit, puis agrandi en gros pixels : Gemini y voit déjà du pixel art. 21:9.
const LP = 420;
const HP = 180;
const GROS = 6;
const CASE = LP / angles.length;

// La maquette, en mètres : x vers la droite, y vers le haut, z vers l'avant de la voiture (loin de nous).
const L = 2.2; // demi-longueur
const LA = 0.95; // demi-largeur
/** Une boîte qui s'affine vers le haut et vers l'avant : [x, y, z] des huit coins. */
function bloc({ y0, y1, zA, zB, xBas, xHaut, zHautA = zA, zHautB = zB, xAvant = xBas, yAvant = y1 }) {
  return [
    [-xBas, y0, zA], [xBas, y0, zA], [xBas, y1, zHautA], [-xBas, y1, zHautA], // arrière : bas gauche, bas droit, haut droit, haut gauche
    [-xAvant, y0, zB], [xAvant, y0, zB], [xHaut, yAvant, zHautB], [-xHaut, yAvant, zHautB],
  ];
}
const faces = (c, couleurs) => [
  { p: [c[0], c[1], c[2], c[3]], c: couleurs.arriere }, // l'arrière
  { p: [c[5], c[4], c[7], c[6]], c: couleurs.avant },
  { p: [c[1], c[5], c[6], c[2]], c: couleurs.flanc }, // flanc droit
  { p: [c[4], c[0], c[3], c[7]], c: couleurs.flanc }, // flanc gauche
  { p: [c[3], c[2], c[6], c[7]], c: couleurs.dessus },
  { p: [c[4], c[5], c[1], c[0]], c: couleurs.dessous },
];

const GRIS = { arriere: [150, 156, 168], avant: [150, 156, 168], flanc: [200, 205, 214], dessus: [228, 232, 238], dessous: [60, 60, 66] };
const VITRE = { arriere: [52, 60, 76], avant: [52, 60, 76], flanc: [70, 80, 98], dessus: [226, 232, 240], dessous: [40, 40, 40] };

const caisse = faces(bloc({ y0: 0.36, y1: 0.76, zA: -L, zB: L, xBas: LA, xHaut: 0.8, xAvant: 0.8, yAvant: 0.55, zHautA: -L + 0.1 }), GRIS);
const habitacle = faces(
  bloc({ y0: 0.76, y1: 1.2, zA: -1.0, zB: 1.0, xBas: 0.78, xHaut: 0.58, zHautA: -0.55, zHautB: 0.35 }),
  VITRE,
);
// Les feux arrière : une bande rouge à peine décollée de l'arrière, sur toute la largeur.
const feux = [
  { p: [[-0.88, 0.6, -L - 0.01], [0.88, 0.6, -L - 0.01], [0.88, 0.7, -L + 0.1 - 0.01], [-0.88, 0.7, -L + 0.1 - 0.01]], c: [220, 30, 30] },
];

/** Une roue : un prisme à huit pans, son axe selon x. */
function roue(x, z, sens) {
  const r = 0.34;
  const ext = x + sens * 0.02;
  const int = x - sens * 0.26;
  const tour = (xx) => Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    return [xx, 0.34 + Math.sin(a) * r, z + Math.cos(a) * r];
  });
  const e = tour(ext);
  const n = tour(int);
  const f = [{ p: sens > 0 ? e : [...e].reverse(), c: [70, 72, 78] }, { p: sens > 0 ? [...n].reverse() : n, c: [24, 24, 28] }];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    f.push({ p: sens > 0 ? [e[i], n[i], n[j], e[j]] : [e[j], n[j], n[i], e[i]], c: [24, 24, 28] });
  }
  return f;
}
const roues = [roue(LA, -1.35, 1), roue(-LA, -1.35, -1), roue(LA, 1.35, 1), roue(-LA, 1.35, -1)].flat();
const maquette = [...caisse, ...habitacle, ...feux, ...roues];

// La caméra : derrière, un peu au-dessus, comme dans un jeu de course. Distance et focale choisies pour que la pose
// droite fasse environ 60 % de la largeur de sa case.
const CAM = { y: 3.0, z: -9.5 };
const PENTE = Math.atan2(CAM.y - 0.6, -CAM.z);
const FOCALE = 230;

function projeter([x, y, z], angle) {
  // La voiture tourne sur elle-même autour de son milieu ; son nez part vers la droite de l'image.
  const a = (angle * Math.PI) / 180;
  const xr = x * Math.cos(a) + z * Math.sin(a);
  const zr = -x * Math.sin(a) + z * Math.cos(a);
  // La caméra regarde vers l'avant, penchée vers le bas.
  const dy = y - CAM.y;
  const dz = zr - CAM.z;
  const yc = dy * Math.cos(PENTE) + dz * Math.sin(PENTE);
  const zc = -dy * Math.sin(PENTE) + dz * Math.cos(PENTE);
  return [(xr * FOCALE) / zc, (-yc * FOCALE) / zc, zc];
}

const img = new PNG({ width: LP, height: HP });
for (let i = 0; i < img.data.length; i += 4) img.data.set([255, 0, 255, 255], i);

/** Un polygone convexe plein, ligne par ligne. */
function remplir(pts, c) {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.max(0, Math.ceil(Math.min(...ys))); y <= Math.min(HP - 1, Math.floor(Math.max(...ys))); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
    }
    if (xs.length < 2) continue;
    for (let x = Math.max(0, Math.round(Math.min(...xs))); x <= Math.min(LP - 1, Math.round(Math.max(...xs)) - 1); x++) {
      img.data.set([...c, 255], (y * LP + x) * 4);
    }
  }
}

// Toutes les poses posées sur la même ligne : celle des roues de la pose droite.
const SOL = HP * 0.66;
const sol0 = projeter([0, 0, -1.35], 0)[1];
angles.forEach((angle, n) => {
  const cx = CASE * (n + 0.5);
  const vues = maquette
    .map((f) => ({ ...f, q: f.p.map((p) => projeter(p, angle)) }))
    .filter(({ q }) => {
      // Face vue de dos (sens des aiguilles à l'écran) : cachée.
      let s = 0;
      for (let i = 0; i < q.length; i++) s += q[i][0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * q[i][1];
      return s < 0;
    })
    .map((f) => ({ ...f, prof: Math.max(...f.q.map((p) => p[2])) + f.q.reduce((a, p) => a + p[2], 0) / f.q.length }))
    .sort((a, b) => b.prof - a.prof);
  for (const f of vues) remplir(f.q.map(([x, y]) => [cx + x, SOL - sol0 + y]), f.c);
});

// Agrandi en gros pixels.
const grand = new PNG({ width: LP * GROS, height: HP * GROS });
for (let y = 0; y < grand.height; y++) {
  for (let x = 0; x < grand.width; x++) {
    const s = (Math.floor(y / GROS) * LP + Math.floor(x / GROS)) * 4;
    grand.data.set(img.data.subarray(s, s + 4), (y * grand.width + x) * 4);
  }
}
mkdirSync(dirname(sortie), { recursive: true });
writeFileSync(sortie, PNG.sync.write(grand));
console.log(`${sortie} : ${angles.join('°, ')}°`);
