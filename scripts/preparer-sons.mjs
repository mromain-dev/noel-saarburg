// Prépare les échantillons de la musique à partir d'enregistrements libres (domaine public, CC0).
// Usage : npm run sons            (tous)
//         npm run sons -- piano   (seulement ceux dont le nom commence ainsi : les autres fichiers ne bougent pas)
//
// 1. Télécharge chaque enregistrement d'origine dans assets/sources/sons/ (non suivi par git : trop lourd ;
//    les adresses sont figées sur une version précise, le résultat est donc toujours le même).
// 2. Le décode avec ffmpeg (à installer à part, sert seulement ici).
// 3. L'accorde, le coupe, le met en boucle, le passe en 8 bits, comme un échantillon Amiga.
// 4. Écrit assets/sons/<nom>.wav (8 bits, mono, s'ouvre dans un tracker) et assets/sons/sons.json.
//
// Chaque échantillon est accordé pour une note de la partition (`note` doit sonner `hauteur`) :
// sa fréquence d'enregistrement est celle de cette note sur l'Amiga, corrigée par la justesse de l'enregistrement.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const PAULA = 3546894.6;
const PERIODES = { 'C-2': 428, 'F-2': 320, 'C-3': 214 };
const frequenceAmiga = (note) => PAULA / PERIODES[note];
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** « A4 » → 440 Hz (le la du diapason). */
function hz(nom) {
  const m = /^([A-G]#?)(-?\d)$/.exec(nom);
  if (!m) throw new Error(`Note inconnue : ${nom}`);
  return 440 * 2 ** ((NOTES.indexOf(m[1]) + 12 * (Number(m[2]) + 1) - 69) / 12);
}

const VSCO = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/';
const VCSL = 'https://raw.githubusercontent.com/sgossner/VCSL/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/';

/**
 * Les enregistrements. `note` : la note jouée (hauteur réelle, do 4 = do du milieu du piano).
 * Attention : les noms de fichiers de VSCO comptent les octaves à partir de 0 pour le do grave du violoncelle
 * (« C3 » y désigne le do 4), sauf ceux de la harpe.
 */
const SOURCES = {
  flute: { url: `${VSCO}Woodwinds/Flute/susNV/LDFlute_susNV_A3_v1_1.wav`, note: 'A4', origine: 'VSCO 2 CE, flûte, son tenu sans vibrato' },
  harpe: { url: `${VSCO}Strings/Harp/KSHarp_D4_mf.wav`, note: 'D4', origine: 'VSCO 2 CE, harpe de concert' },
  cloche: {
    url: `${VCSL}Idiophones/Struck%20Idiophones/Tubular%20Bells%201/chimes_C4_p_rr1.wav`,
    // Cloche tubulaire : partiels inharmoniques. On entend do 5, la moitié du partiel le plus fort (1 050 Hz).
    hauteur: 525,
    origine: 'VCSL, cloches tubulaires',
  },
  choeur: {
    url: 'https://cdn.freesound.org/previews/763/763910_11744683-hq.mp3',
    note: 'F3',
    origine: 'Freesound n° 763910, ShangusBurger (Shane Vincent), GameSoundCon 2024 : un groupe chante « ah » sur un fa',
    page: 'https://freesound.org/people/ShangusBurger/sounds/763910/',
  },
};
/** Le piano droit de VSCO 2 CE (« Upright Nr. 1 »), joué mezzo forte : une note par registre. */
// (Le do 1 n'a que sa seconde prise en mezzo forte.)
for (const [n, prise] of [['C1', 2], ['C2', 1], ['C4', 1], ['C5', 1]])
  SOURCES[`piano-${n}`] = { url: `${VSCO}Keys/Upright%20Nr1/UR1_${n}_mf_RR${prise}.wav`, note: n, origine: 'VSCO 2 CE, piano droit (Upright Nr. 1), mezzo forte' };
// La mesure ne descend pas sous 50 Hz : le do 1 (32,7 Hz) est pris tel quel, juste.
SOURCES['piano-C1'].hauteur = hz('C1');
const CORDES = {
  violoncelles: ['C2', 'E2', 'G2', 'B2', 'D3', 'F3', 'A3'],
  altos: ['C3', 'D3', 'E3', 'G3', 'B3', 'D4', 'F4', 'A4'],
  violons: ['G3', 'A3', 'B3', 'D4', 'F#4', 'A4', 'C5', 'E5', 'G5'],
};
/** Nom de fichier VSCO : une octave de moins que la hauteur réelle. */
const nomVsco = (note) => note.replace(/\d$/, (o) => String(Number(o) - 1));
for (const n of CORDES.violoncelles) SOURCES[`violoncelles-${n}`] = { url: `${VSCO}Strings/Cello%20Section/susvib/susvib_${nomVsco(n)}_v1_1.wav`, note: n, origine: 'VSCO 2 CE, violoncelles' };
for (const n of CORDES.altos) SOURCES[`altos-${n}`] = { url: `${VSCO}Strings/Viola%20Section/susvib/ViolaEns_susvib_${nomVsco(n)}_v1_1.wav`, note: n, origine: 'VSCO 2 CE, altos' };
for (const n of CORDES.violons)
  SOURCES[`violons-${n}`] = { url: `${VSCO}Strings/Violin%20Section/susVib/VlnEns_susVib_${encodeURIComponent(nomVsco(n))}_v1.wav`, note: n, origine: 'VSCO 2 CE, violons' };

/**
 * Les accords de cordes : les notes réelles (comme `CHORDS` de instruments.ts), la fondamentale
 * jouée en plus par les violoncelles quand elle est dans leur registre (`racine`), et la basse profonde
 * une octave encore en dessous (`basse`), comme les nappes graves des musiques de David Whittaker.
 */
const ACCORDS = {
  F: { notes: ['C3', 'F3', 'A3', 'C4', 'A4'], racine: 'F2', basse: 'F1' },
  Dm: { notes: ['D3', 'F3', 'A3', 'D4', 'A4'], racine: 'D2', basse: 'D2' },
  C: { notes: ['C3', 'E3', 'G3', 'C4', 'G4'], racine: 'C2', basse: 'C2' },
  Bb: { notes: ['A#2', 'D3', 'F3', 'A#3', 'F4'], basse: 'A#1' },
  Gm: { notes: ['G2', 'A#2', 'D3', 'G3', 'D4'], basse: 'G1' },
};

/**
 * La basse profonde : un son de Shadow of the Beast (David Whittaker), utilisé avec l'autorisation
 * obtenue par le porteur du projet (assets/sotb/README.md). Elle sonne la 0 (27,5 Hz) jouée à 8 287 Hz.
 */
const BASSE = { fichier: 'assets/sotb/basse-profonde.raw', hauteur: hz('A0'), frequence: 8287, boucle: [4994, 9682], gain: 1.6 };

const ICI = new URL('..', import.meta.url);
const CACHE = new URL('assets/sources/sons/', ICI);
const SORTIE = new URL('assets/sons/', ICI);
const SR = 44100;

/* ------------------------------------------------------------------ */

function telecharger(nom, src) {
  const ext = src.url.endsWith('.mp3') ? 'mp3' : 'wav';
  const fichier = new URL(`${nom}.${ext}`, CACHE);
  if (!existsSync(fichier)) {
    console.log(`téléchargement : ${nom}`);
    execFileSync('curl', ['-sfL', '--retry', '3', '-o', fichier.pathname, src.url]);
  }
  return fichier.pathname;
}

/** Décode en mono, flottant, 44,1 kHz. */
function decoder(chemin) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', chemin, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
}

/** Hauteur mesurée (méthode YIN), sur la partie la plus forte du son. */
function mesurer(x) {
  const w = 2048;
  let fort = 0;
  let max = 0;
  for (let i = 0; i + w < x.length; i += 512) {
    let e = 0;
    for (let k = 0; k < w; k++) e += x[i + k] * x[i + k];
    if (e > max) [max, fort] = [e, i];
  }
  const seg = x.subarray(fort, fort + 2 * w + SR / 50);
  const maxT = Math.floor(SR / 50);
  const d = new Float64Array(maxT);
  for (let t = 1; t < maxT; t++) for (let k = 0; k < 2 * w; k++) d[t] += (seg[k] - seg[k + t]) ** 2;
  const cm = new Float64Array(maxT);
  let somme = 0;
  for (let t = 1; t < maxT; t++) {
    somme += d[t];
    cm[t] = (d[t] * t) / somme;
  }
  let t = 20;
  while (t < maxT - 1 && !(cm[t] < 0.15 && cm[t] <= cm[t + 1])) t++;
  if (t >= maxT - 1) for (let u = 20, m = Infinity; u < maxT; u++) if (cm[u] < m) [m, t] = [cm[u], u];
  const [a, b, c] = [cm[t - 1], cm[t], cm[t + 1]];
  const decalage = a - 2 * b + c ? (0.5 * (a - c)) / (a - 2 * b + c) : 0;
  return SR / (t + decalage);
}

/**
 * Hauteur de l'enregistrement : mesurée, et vérifiée contre la note annoncée (à moins d'un quart de ton).
 * La mesure se trompe parfois d'une octave (un harmonique fort) : la note annoncée fixe l'octave.
 */
function hauteurDe(nom, src, x) {
  if (src.hauteur) return src.hauteur;
  const mesure = mesurer(x);
  const f = mesure / 2 ** Math.round(Math.log2(mesure / hz(src.note)));
  const ecart = 1200 * Math.log2(f / hz(src.note));
  if (Math.abs(ecart) > 50) throw new Error(`${nom} : ${f.toFixed(1)} Hz mesuré, loin de ${src.note}`);
  return f;
}

/** Rééchantillonne : `pas` échantillons d'origine par échantillon produit (sinus cardinal fenêtré). */
function reechantillonner(x, pas, longueur) {
  const coupure = Math.min(1, 1 / pas);
  const demi = Math.ceil(16 / coupure);
  const y = new Float32Array(longueur);
  for (let i = 0; i < longueur; i++) {
    const centre = i * pas;
    const i0 = Math.floor(centre);
    let s = 0;
    for (let k = i0 - demi + 1; k <= i0 + demi; k++) {
      if (k < 0 || k >= x.length) continue;
      const u = centre - k;
      const fen = 0.5 + 0.5 * Math.cos((Math.PI * u) / demi);
      const v = u === 0 ? 1 : Math.sin(Math.PI * u * coupure) / (Math.PI * u * coupure);
      s += x[k] * coupure * v * fen;
    }
    y[i] = s;
  }
  return y;
}

/** Retire le silence du début (jusqu'à 2 % du maximum), en gardant 5 ms. */
function debut(x) {
  let pic = 0;
  for (const v of x) pic = Math.max(pic, Math.abs(v));
  let i = 0;
  while (i < x.length && Math.abs(x[i]) < 0.02 * pic) i++;
  return x.subarray(Math.max(0, i - Math.floor(0.005 * SR)));
}

/** Fond la fin de la boucle dans ce qui précède son début : la boucle tourne sans clic. */
function fondreBoucle(f, debutBoucle, fondu) {
  const fin = f.length;
  for (let i = 0; i < fondu; i++) {
    const a = i / fondu;
    const g = Math.sqrt(a);
    const h = Math.sqrt(1 - a);
    f[fin - fondu + i] = f[fin - fondu + i] * h + f[debutBoucle - fondu + i] * g;
  }
}

function eteindre(f, duree) {
  for (let i = 0; i < duree; i++) f[f.length - 1 - i] *= i / duree;
}

const pair = (n) => n - (n % 2);

/**
 * En 8 bits signés, à pleine échelle : le son garde le grain de l'Amiga.
 * `densite` (niveau moyen voulu, sur 127) : le son est tassé par une saturation douce jusqu'à ce niveau,
 * comme les échantillons « poussés au maximum » des musiques de l'époque (40 à 50 chez David Whittaker).
 */
function huitBits(f, densite = 0) {
  let pic = 1e-9;
  for (const v of f) pic = Math.max(pic, Math.abs(v));
  const x = Float32Array.from(f, (v) => v / pic);
  const niveau = (g) => {
    let e = 0;
    const t = Math.tanh(g);
    for (const v of x) e += (Math.tanh(g * v) / t) ** 2;
    return 126 * Math.sqrt(e / x.length);
  };
  let g = 1e-3;
  if (densite && niveau(g) < densite) {
    let [bas, haut] = [1e-3, 8];
    for (let k = 0; k < 40; k++) [bas, haut] = niveau((bas + haut) / 2) < densite ? [(bas + haut) / 2, haut] : [bas, (bas + haut) / 2];
    g = (bas + haut) / 2;
  }
  const t = Math.tanh(g);
  const out = new Int8Array(pair(f.length));
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-128, Math.min(127, Math.round((Math.tanh(g * x[i]) / t) * 126)));
  return out;
}

function ecrireWav(chemin, data, frequence) {
  const b = Buffer.alloc(44 + data.length);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + data.length, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(frequence, 24);
  b.writeUInt32LE(frequence, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write('data', 36);
  b.writeUInt32LE(data.length, 40);
  for (let i = 0; i < data.length; i++) b[44 + i] = (data[i] + 128) & 0xff;
  writeFileSync(chemin, b);
}

/* ------------------------------------------------------------------ */

mkdirSync(CACHE, { recursive: true });
mkdirSync(SORTIE, { recursive: true });
/** Les noms demandés (le début du nom suffit) ; rien : tous. Les autres gardent leur fichier et leur fiche. */
const demandes = process.argv.slice(2);
const demande = (nom) => !demandes.length || demandes.some((d) => nom.startsWith(d));
const existant = new URL('sons.json', SORTIE);
const sons = demandes.length && existsSync(existant) ? JSON.parse(readFileSync(existant, 'utf8')).sons : {};
const lus = {};
function lire(nom) {
  if (!lus[nom]) {
    const src = SOURCES[nom];
    const x = debut(decoder(telecharger(nom, src)));
    lus[nom] = { x, f0: hauteurDe(nom, src, x) };
  }
  return lus[nom];
}

/**
 * Un instrument à une seule note : rejoué sur `note`, il sonne `hauteur`.
 * `duree` en secondes ; `boucle` : [début, fondu] en secondes, ou rien pour un son qui s'éteint.
 */
function instrument(nom, options) {
  if (demande(nom)) fabriquer(nom, options);
}

function fabriquer(nom, { source, note, hauteur, duree, boucle, saut = 0, densite = 0, octave = null, graves = null }) {
  const { x, f0 } = lire(source);
  const frequence = (frequenceAmiga(note) * f0) / hauteur;
  const pas = SR / frequence;
  let f = reechantillonner(x.subarray(Math.floor(saut * SR)), pas, Math.floor(duree * frequence));
  // `octave` : [source, volume] ; la même note une octave plus bas, jouée en même temps (les octaves de la main gauche).
  if (octave) {
    const bas = lire(octave[0]);
    const g = reechantillonner(bas.x, ((hauteur / 2 / bas.f0) * SR) / frequenceAmiga(note), f.length);
    let ef = 0;
    let eg = 0;
    for (let i = 0; i < f.length; i++) [ef, eg] = [ef + f[i] * f[i], eg + g[i] * g[i]];
    const gain = octave[1] * Math.sqrt(ef / (eg + 1e-12));
    for (let i = 0; i < f.length; i++) f[i] += g[i] * gain;
  }
  // `graves` : [gain, fréquence] ; on renforce ce qui est sous cette fréquence (le signal passé dans un passe-bas,
  // ajouté `gain` fois), comme un réglage de console : les fondamentales du piano droit, faibles, ressortent.
  if (graves) {
    const a = 1 - Math.exp((-2 * Math.PI * graves[1]) / frequence);
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < f.length; i++) {
      y1 += a * (f[i] - y1);
      y2 += a * (y1 - y2);
      f[i] += graves[0] * y2;
    }
  }
  let debutBoucle = 0;
  let longueurBoucle = 0;
  if (boucle) {
    // Une boucle d'un nombre entier de périodes, de longueur paire, la plus juste possible.
    const periode = frequence / f0;
    const voulu = (duree - boucle[0]) * frequence;
    let meilleure = [Infinity, 0];
    for (let n = Math.floor((0.8 * voulu) / periode); n <= voulu / periode; n++) {
      const l = n * periode;
      const err = Math.abs(l - 2 * Math.round(l / 2));
      if (err < meilleure[0]) meilleure = [err, 2 * Math.round(l / 2)];
    }
    longueurBoucle = meilleure[1];
    debutBoucle = pair(f.length - longueurBoucle);
    f = f.subarray(0, debutBoucle + longueurBoucle);
    fondreBoucle(f, debutBoucle, Math.floor(boucle[1] * frequence));
  } else eteindre(f, Math.floor(0.15 * frequence));
  const data = huitBits(f, densite);
  ecrireWav(new URL(`${nom}.wav`, SORTIE), data, Math.round(frequence));
  const sources = octave ? [source, octave[0]] : [source];
  sons[nom] = { boucle: longueurBoucle ? [debutBoucle, longueurBoucle] : null, note, hauteur: Math.round(hauteur * 100) / 100, sources };
  console.log(`${nom} : ${data.length} octets, ${Math.round(frequence)} Hz, source à ${f0.toFixed(2)} Hz`);
}

/** La basse profonde, en 8 bits, sa boucle déroulée assez de fois pour couvrir `secondes`. */
function basseDeroulee(secondes) {
  const o = readFileSync(new URL(BASSE.fichier, ICI));
  const x = Float32Array.from(new Int8Array(o.buffer, o.byteOffset, o.length), (v) => v / 128);
  const [debut, longueur] = BASSE.boucle;
  const tours = Math.ceil((secondes * BASSE.frequence) / longueur) + 1;
  const y = new Float32Array(debut + tours * longueur);
  y.set(x.subarray(0, debut));
  for (let t = 0; t < tours; t++) y.set(x.subarray(debut, debut + longueur), debut + t * longueur);
  return y;
}

/**
 * Un accord de cordes, joué par les pupitres (violoncelles en bas, violons en haut) : rejoué sur C-3, il sonne tel quel.
 * La boucle dure un nombre entier de tours de la boucle de la basse profonde : la basse s'y raccorde sans couture.
 */
function accord(nom, def, duree, boucle) {
  if (demande(nom)) fabriquerAccord(nom, def, duree, boucle);
}

function fabriquerAccord(nom, { notes, racine, basse }, duree = 2.2, boucle = [0.9, 0.5]) {
  const frequence = frequenceAmiga('C-3');
  // Pas de lecture de la basse : échantillons de la basse par échantillon produit.
  const pasBasse = (hz(basse) / BASSE.hauteur) * (BASSE.frequence / frequence);
  const tourBasse = BASSE.boucle[1] / pasBasse;
  const voulu = (duree - boucle[0]) * frequence;
  const longueurBoucle = pair(Math.round(Math.max(1, Math.round(voulu / tourBasse)) * tourBasse));
  const debutBoucle = pair(Math.floor(boucle[0] * frequence));
  const n = debutBoucle + longueurBoucle;
  const f = new Float32Array(n);
  const sources = [];
  [...(racine ? [racine] : []), ...notes].forEach((note, k) => {
    const voulue = hz(note);
    const pupitre = voulue < 170 ? 'violoncelles' : voulue < 300 ? 'altos' : 'violons';
    const proche = CORDES[pupitre].reduce((a, b) => (Math.abs(Math.log(hz(b) / voulue)) < Math.abs(Math.log(hz(a) / voulue)) ? b : a));
    const source = `${pupitre}-${proche}`;
    sources.push(source);
    const { x, f0 } = lire(source);
    // Chaque note part un peu après la précédente : les pupitres ne sont jamais tout à fait ensemble.
    const y = reechantillonner(x.subarray(Math.floor(k * 0.012 * SR)), (SR / frequence) * (voulue / f0), n);
    let e = 0;
    for (let i = Math.floor(n / 2); i < n; i++) e += y[i] * y[i];
    const gain = 1 / Math.sqrt(e / (n / 2) + 1e-12);
    for (let i = 0; i < n; i++) f[i] += y[i] * gain;
  });
  fondreBoucle(f, debutBoucle, Math.floor(boucle[1] * frequence));
  // La basse s'ajoute après le fondu : sa boucle tombe juste, elle n'en a pas besoin.
  const b = reechantillonner(basseDeroulee(duree * 2), pasBasse, n);
  let eb = 0;
  for (let i = debutBoucle; i < n; i++) eb += b[i] * b[i];
  let ef = 0;
  for (let i = debutBoucle; i < n; i++) ef += f[i] * f[i];
  const gainBasse = BASSE.gain * Math.sqrt(ef / eb);
  for (let i = 0; i < n; i++) f[i] += b[i] * gainBasse;
  const data = huitBits(f, 46);
  ecrireWav(new URL(`${nom}.wav`, SORTIE), data, Math.round(frequence));
  sons[nom] = { boucle: [debutBoucle, data.length - debutBoucle], note: 'C-3', accord: notes, racine: racine ?? null, basse, sources: [...sources, 'sotb:basse-profonde'] };
  console.log(`${nom} : ${data.length} octets, accord ${notes.join(' ')}, racine ${racine ?? '-'}, basse ${basse} (${sources.join(', ')})`);
}

instrument('flute', { source: 'flute', note: 'C-2', hauteur: hz('C4'), duree: 1.3, boucle: [0.55, 0.25] });
instrument('harpe', { source: 'harpe', note: 'C-3', hauteur: hz('C4'), duree: 1.7, densite: 28 });
instrument('cloche', { source: 'cloche', note: 'C-3', hauteur: hz('C5'), duree: 3.0 });
// Le chœur chante une octave plus bas que la note écrite : hommes et femmes ensemble, c'est plus doux.
instrument('choeur', { source: 'choeur', note: 'F-2', hauteur: hz('F3'), duree: 2.6, saut: 1.2, boucle: [1.0, 0.45], densite: 44 });
for (const [nom, def] of Object.entries(ACCORDS)) accord(`cordes-${nom}`, def);
// Le piano de l'écran « Guru Meditation » : le grave pour la main gauche (en octaves : do 2 et do 1 ensemble),
// le médium pour les accords égrenés, l'aigu pour la mélodie. Tous accordés sur C-2 : un son doux, sans souffle aigu.
instrument('piano-grave', { source: 'piano-C2', note: 'C-2', hauteur: hz('C2'), duree: 3.2, densite: 40, octave: ['piano-C1', 0.9], graves: [3, 120] });
instrument('piano', { source: 'piano-C4', note: 'C-2', hauteur: hz('C4'), duree: 3.0, densite: 30, graves: [1.5, 300] });
instrument('piano-aigu', { source: 'piano-C5', note: 'C-2', hauteur: hz('C5'), duree: 2.6, densite: 30 });

const credits = Object.fromEntries(Object.entries(SOURCES).map(([nom, s]) => [nom, { origine: s.origine, adresse: s.page ?? s.url }]));
credits['sotb:basse-profonde'] = { origine: 'Shadow of the Beast, musique de David Whittaker (module beast-title, son 2), avec autorisation', adresse: 'assets/sotb/README.md' };
const licence = 'CC0 1.0 (domaine public) pour les enregistrements ; la basse profonde mêlée aux cordes vient de assets/sotb/ (voir son README)';
writeFileSync(new URL('sons.json', SORTIE), `${JSON.stringify({ licence, sons, sources: credits }, null, 2)}\n`);
console.log('assets/sons/sons.json écrit');
