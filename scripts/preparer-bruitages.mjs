// Prépare les bruitages enregistrés : télécharge chaque enregistrement libre (CC0) dans assets/sources/sons/
// (hors du dépôt), puis écrit assets/bruitages/<nom>.wav en 8 bits, mono, 22 050 Hz, comme les sons de l'Amiga.
// Demande ffmpeg.
//
// Usage : npm run bruitages             (tous)
//         npm run bruitages -- disquette (un seul : les autres fichiers ne bougent pas)

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const SR = 22050;

const BRUITAGES = {
  cloche: {
    url: 'https://cdn.freesound.org/previews/857/857912_15636277-hq.mp3',
    page: 'https://freesound.org/people/bassimat/sounds/857912/',
    titre: 'Church Bell — D3',
    auteur: 'bassimat',
    licence: 'CC0 1.0 (domaine public)',
    description: "Une cloche d'église frappée une fois, ré 3, qui s'éteint d'elle-même.",
    // On garde les premières secondes, puis le son s'éteint en douceur.
    duree: 7,
    fondu: 2.5,
  },
  disquette: {
    url: 'https://cdn.freesound.org/previews/628/628247_890072-hq.mp3',
    page: 'https://freesound.org/people/asiekierka/sounds/628247/',
    titre: 'floppy_access5.ogg',
    auteur: 'asiekierka',
    licence: 'CC0 1.0 (domaine public)',
    description:
      "Le lecteur de disquette d'un Amiga 600 qui lit une disquette : trois passages de la tête, et le moteur. " +
      'Remonté en une boucle de chargement : la tête passe de piste en piste, deux pauses, un saut rapide.',
    // La boucle : chaque passage de la tête est l'un des trois de l'enregistrement, posé à son instant (secondes),
    // avec son volume, et parfois coupé court (un saut de deux pistes, très vite). Le moteur tourne dessous, sans arrêt.
    boucle: {
      duree: 5.8,
      passages: [
        [0.0, 0, 1],
        [0.37, 1, 0.9],
        [0.74, 2, 1],
        [1.11, 0, 0.85],
        [1.48, 1, 1],
        [1.85, 2, 0.9],
        // Une pause : la machine décompresse ce qu'elle vient de lire.
        [2.62, 0, 1],
        [2.99, 1, 0.95],
        [3.36, 2, 1],
        // Un saut de deux pistes : deux passages presque collés.
        [3.72, 0, 0.9, 0.08],
        [3.8, 1, 0.7],
        [4.17, 2, 1],
        [4.54, 0, 0.9],
        [4.91, 1, 1],
      ],
    },
  },
};

const SOURCES = 'assets/sources/sons';
const SORTIE = 'assets/bruitages';
mkdirSync(SOURCES, { recursive: true });
mkdirSync(SORTIE, { recursive: true });

/** Décode en mono, flottant, 22 050 Hz. */
function decoder(chemin) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', chemin, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
}

/** Le niveau (moyenne quadratique) par fenêtres de 5 ms. */
function enveloppe(x) {
  const w = Math.floor(SR * 0.005);
  const env = [];
  for (let i = 0; i + w <= x.length; i += w) {
    let e = 0;
    for (let k = 0; k < w; k++) e += x[i + k] * x[i + k];
    env.push(Math.sqrt(e / w));
  }
  return { env, w };
}

/** Un générateur à graine (le même que celui du jeu) : la boucle est toujours la même. */
function generateur(graine) {
  let s = graine >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/**
 * Remonte l'enregistrement en boucle de chargement : on trouve les passages de la tête (les bouffées fortes),
 * on les pose aux instants voulus, et on tisse le moteur dessous avec des grains pris dans les silences.
 * Tout se raccorde par modulo : la fin de la boucle rejoint son début sans couture.
 */
function assembler(x, { duree, passages }) {
  const { env, w } = enveloppe(x);
  const fort = Math.max(...env);
  // Les passages : là où le niveau dépasse 30 % du plus fort, après au moins 50 ms plus calmes.
  const debuts = [];
  let calme = 10;
  env.forEach((e, i) => {
    if (e > 0.3 * fort && calme >= 10) debuts.push(Math.max(0, i * w - Math.floor(0.01 * SR)));
    calme = e > 0.3 * fort ? 0 : calme + 1;
  });
  if (debuts.length < 3) throw new Error(`disquette : ${debuts.length} passages trouvés, il en faut 3`);
  console.log(`disquette : passages de la tête à ${debuts.map((d) => (d / SR).toFixed(2)).join(', ')} s`);

  const n = Math.round(duree * SR);
  const y = new Float32Array(n);
  // Le moteur : des grains de 80 ms (fenêtre de Hann) pris dans les silences, posés tous les 40 ms : un son continu, sans motif.
  const grain = Math.floor(0.08 * SR);
  const silences = [];
  for (let i = 0; (i + 1) * w + grain < x.length; i++) {
    // Tout le grain doit tomber dans le calme, loin de la traîne d'un passage.
    const calmes = env.slice(i, i + Math.ceil(grain / w) + 1).every((e) => e < 0.1 * fort);
    const loin = debuts.every((d) => i * w + grain < d - 0.01 * SR || i * w > d + 0.2 * SR);
    if (calmes && loin) silences.push(i * w);
  }
  if (!silences.length) throw new Error('disquette : aucun silence pour le moteur');
  const hasard = generateur(1986);
  for (let p = 0; p < n; p += grain / 2) {
    const s = silences[Math.floor(hasard() * silences.length)];
    for (let k = 0; k < grain; k++) y[(p + k) % n] += x[s + k] * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / grain));
  }
  // Les passages de la tête, chacun avec sa traîne, éteints en 60 ms.
  for (const [t, numero, volume, longueur = 0.26] of passages) {
    const d = debuts[numero];
    const l = Math.floor(longueur * SR);
    const fondu = Math.min(Math.floor(0.06 * SR), Math.floor(l / 2));
    const debut = Math.round(t * SR);
    for (let k = 0; k < l && d + k < x.length; k++) {
      const g = Math.min(1, k / (0.003 * SR), (l - k) / fondu);
      y[(debut + k) % n] += x[d + k] * volume * g;
    }
  }
  return y;
}

/** En 8 bits non signés, la crête à −1 dB. */
function ecrireWav(chemin, f) {
  let pic = 1e-9;
  for (const v of f) pic = Math.max(pic, Math.abs(v));
  const k = 0.89 / pic;
  const b = Buffer.alloc(44 + f.length);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + f.length, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write('data', 36);
  b.writeUInt32LE(f.length, 40);
  for (let i = 0; i < f.length; i++) b[44 + i] = Math.max(0, Math.min(255, Math.round(f[i] * k * 127) + 128));
  writeFileSync(chemin, b);
}

const demandes = process.argv.slice(2);
const catalogueExistant = existsSync(`${SORTIE}/bruitages.json`) ? JSON.parse(readFileSync(`${SORTIE}/bruitages.json`, 'utf8')) : {};
const catalogue = {};
for (const [nom, b] of Object.entries(BRUITAGES)) {
  const { url, boucle, ...infos } = b;
  if (demandes.length && !demandes.includes(nom)) {
    if (catalogueExistant[nom]) catalogue[nom] = catalogueExistant[nom];
    continue;
  }
  const source = `${SOURCES}/bruitage-${nom}.mp3`;
  if (!existsSync(source)) {
    console.log(`Téléchargement : ${b.page}`);
    execFileSync('curl', ['-sSfL', '-o', source, url]);
  }
  const sortie = `${SORTIE}/${nom}.wav`;
  if (boucle) {
    ecrireWav(sortie, assembler(decoder(source), boucle));
    catalogue[nom] = { ...infos, boucle: true, duree: boucle.duree, source: url, fichier: `${nom}.wav` };
  } else {
    // Mono, niveau poussé jusqu'au maximum sans saturer, coupé et éteint en fondu, puis 8 bits non signés à 22 050 Hz.
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-i', source,
      '-ac', '1', '-t', String(b.duree),
      '-af', `afade=t=out:st=${b.duree - b.fondu}:d=${b.fondu},loudnorm=I=-12:TP=-1:LRA=11,volume=3dB`,
      '-ar', String(SR), '-acodec', 'pcm_u8', sortie,
    ]);
    catalogue[nom] = { ...infos, source: url, fichier: `${nom}.wav` };
  }
  console.log(`${sortie} : écrit.`);
}
writeFileSync(`${SORTIE}/bruitages.json`, `${JSON.stringify(catalogue, null, 2)}\n`);
