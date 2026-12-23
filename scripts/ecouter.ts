// Rend un module de music/ comme le jeu le joue, pour l'écouter et le mesurer (docs/composer.md).
// Usage :
//   npm run ecoute -- music/infinite-mega-stars.mod [secondes] [tranche]
//   npm run ecoute -- music/sapin-de-saarburg.mod --intro : l'intro comme le jeu la joue, avec la cloche de la fonderie,
//   les douze coups de minuit et la musique qui baisse sous eux (src/ouverture/musique.ts) ; écrit ecoute/<nom>-intro.mp3.
//   Avec music/sapin-de-saarburg-court.mod : l'intro courte et ses trois coups, puis le premier tour de l'écran titre.
//   npm run ecoute -- music/ville-la-nuit.mod --bascule : la ville comme le jeu la joue (src/ville/musique.ts) : la nuit ;
//   un corbeau plonge, le danger prend le relais en fondu ; le dernier danger passé, la nuit revient ; écrit ecoute/<nom>-bascule.mp3.
//   npm run ecoute -- music/evasion-vol.mod --vol : le vol entier (230 s), et dans le ciel quatre loopings, le bruitage
//   (assets/bruitages/looping.wav) à son volume du jeu (src/evasion/musique.ts) ; écrit ecoute/<nom>-loopings.mp3.
//   npm run ecoute -- music/infinite-mega-stars.mod 45 --grelots : le logo du studio avec les grelots du traîneau, à leur place et
//   à leur volume du jeu (src/titre3d/traineau.ts, src/audio/grelots.ts), en 44 100 Hz ; écrit ecoute/<nom>-grelots.mp3.
// Écrit ecoute/<nom>.wav (stéréo, 22 050 Hz) et, si ffmpeg est là, ecoute/<nom>.mp3 : le fichier à faire écouter à Gemini.
// Affiche, par tranche de temps (par défaut un motif de 64 lignes à 105 BPM), le niveau, la crête
// et la part de l'énergie par bande de fréquences, à comparer aux musiques de Shadow of the Beast :
//   sous 150 Hz 10 à 27 %, 150 à 500 Hz 32 à 47 %, 500 Hz à 2 kHz 22 à 48 %, au-dessus de 2 kHz 5 à 12 %.
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { packSong, readMod } from '../src/audio/mod/format.ts';
import { defineReplayer } from '../src/audio/mod/replayer.ts';
import { CLOCHES, COUPS_COURTS, MESURE, MESURES_COURTES, MORCEAU_COURT, mesureCourte, tempsDeLaMesure } from '../src/ouverture/musique.ts';
import { FONDUS, MORCEAUX, RETOUR, ordreA, tempsDeLOrdre } from '../src/ville/musique.ts';
import { DUREE as DUREE_DU_VOL, LOOPING } from '../src/evasion/musique.ts';

const intro = process.argv.includes('--intro');
const bascule = process.argv.includes('--bascule');
const vol = process.argv.includes('--vol');
const grelots = process.argv.includes('--grelots');
/** Les loopings du ciel (190 à 230 s), en secondes : sous la boîte à musique, sous la flûte, à la fin de l'air, dans le presque rien. */
const LOOPINGS = [196, 208, 216.5, 224];
/**
 * La bascule de la ville, comme dans le jeu : la nuit depuis le début ; à 36 s, au milieu de la flûte, un corbeau plonge ;
 * à 51 s, le dernier danger est passé : la nuit revient `RETOUR` pas fixes (5 s) plus tard.
 */
const BASCULE = { danger: 36, calme: 51, apres: 20 };
const RETOUR_DE_LA_NUIT = BASCULE.calme + RETOUR * 0.02;
const [chemin, secondesTexte, trancheTexte] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!chemin) {
  console.error('Usage : npm run ecoute -- music/x.mod [secondes] [tranche en secondes]');
  process.exit(1);
}
const sr = grelots ? 44100 : 22050;
const courte = basename(chemin) === MORCEAU_COURT;
const secondes = Number(secondesTexte ?? (intro ? (courte ? (MESURES_COURTES + 16) * MESURE : 4 + 48 * MESURE) : bascule ? RETOUR_DE_LA_NUIT + BASCULE.apres : vol ? DUREE_DU_VOL : 150));
const tranche = Math.round(Number(trancheTexte ?? (intro ? 4 * MESURE : bascule ? 4 : (64 * 15) / 105)) * sr);
const n = Math.floor(sr * secondes);

const Replayer = defineReplayer();
/** Rend un module depuis la place `ordre` de son ordre des motifs, sur `duree` échantillons. */
const rendre = (fichier: string, duree: number, ordre = 0) => {
  const lecteur = new Replayer(sr);
  lecteur.command({ type: 'load', song: packSong(readMod(new Uint8Array(readFileSync(fichier)))) });
  lecteur.command({ type: 'play', order: ordre });
  const gauche = new Float32Array(duree);
  const droite = new Float32Array(duree);
  for (let i = 0; i < duree; i += 4096) {
    const k = Math.min(4096, duree - i);
    const g = new Float32Array(k);
    const d = new Float32Array(k);
    lecteur.render(g, d, k);
    gauche.set(g, i);
    droite.set(d, i);
  }
  return { gauche, droite };
};
const { gauche, droite } = rendre(chemin, n);

/**
 * Ajoute un bruitage enregistré (WAV 8 bits, assets/bruitages/), à la vitesse de lecture du jeu, à `debut` secondes ;
 * son volume compté par rapport aux 0,9 de la musique.
 */
function sonner(bruitage: string, debut: number, vitesse: number, volume: number): void {
  const o = readFileSync(new URL(`../assets/bruitages/${bruitage}.wav`, import.meta.url));
  let data = o.subarray(0, 0);
  let frequence = 22050;
  for (let i = 12; i + 8 <= o.length; ) {
    const id = o.toString('ascii', i, i + 4);
    const taille = o.readUInt32LE(i + 4);
    if (id === 'fmt ') frequence = o.readUInt32LE(i + 12);
    if (id === 'data') data = o.subarray(i + 8, i + 8 + taille);
    i += 8 + taille + (taille % 2);
  }
  const son = Float32Array.from(data, (v) => (v - 128) / 128);
  const pas = (vitesse * frequence) / sr;
  for (let k = 0; ; k++) {
    const p = k * pas;
    const j = Math.floor(p);
    const i = Math.floor(debut * sr) + k;
    if (j + 1 >= son.length || i >= n) break;
    const v = (son[j] * (1 - (p - j)) + son[j + 1] * (p - j)) * (volume / 0.9);
    gauche[i] += v;
    droite[i] += v;
  }
}

if (bascule) {
  // Comme le jeu (src/scenes/VilleScene.ts) : chaque morceau part au début du motif où en est l'autre, en fondu enchaîné
  // (rampes linéaires du gain, comme musique.enchainer).
  const dossier = chemin.slice(0, chemin.lastIndexOf('/') + 1);
  const rampe = (t: number, debut: number, duree: number) => Math.max(0, Math.min(1, (t - debut) / duree));
  const ordreDuDanger = ordreA(BASCULE.danger);
  const ordreDuRetour = ordreA(tempsDeLOrdre(ordreDuDanger) + RETOUR_DE_LA_NUIT - BASCULE.danger);
  const debutDanger = Math.round(BASCULE.danger * sr);
  const debutRetour = Math.round(RETOUR_DE_LA_NUIT * sr);
  const danger = rendre(dossier + MORCEAUX.danger, n - debutDanger, ordreDuDanger);
  const retour = rendre(chemin, n - debutRetour, ordreDuRetour);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const nuit = 1 - rampe(t, BASCULE.danger, FONDUS.danger);
    const d = i >= debutDanger ? rampe(t, BASCULE.danger, FONDUS.danger) * (1 - rampe(t, RETOUR_DE_LA_NUIT, FONDUS.retour)) : 0;
    const r = i >= debutRetour ? rampe(t, RETOUR_DE_LA_NUIT, FONDUS.retour) : 0;
    gauche[i] = gauche[i] * nuit + (d ? danger.gauche[i - debutDanger] * d : 0) + (r ? retour.gauche[i - debutRetour] * r : 0);
    droite[i] = droite[i] * nuit + (d ? danger.droite[i - debutDanger] * d : 0) + (r ? retour.droite[i - debutRetour] * r : 0);
  }
  console.log(`La nuit ; à ${BASCULE.danger} s, le danger (motif ${ordreDuDanger + 1}, fondu de ${FONDUS.danger} s) ; à ${RETOUR_DE_LA_NUIT} s, la nuit revient (motif ${ordreDuRetour + 1}, fondu de ${FONDUS.retour} s).`);
}

if (intro) {
  // Comme dans le jeu : la musique sort à 0,9 et monte en 2 s ; elle baisse sous les cloches (rampes de 0,4 s).
  const gain = new Float32Array(n);
  for (let i = 0; i < n; i++) gain[i] = Math.min(1, i / sr / (courte ? 0.6 : 2));
  const baisser = (debut: number, niveau: number, duree: number) => {
    for (let i = Math.floor(debut * sr); i < n; i++) {
      const t = i / sr - debut;
      if (t > duree + 0.8) break;
      const g = t < 0.4 ? 1 - (1 - niveau) * (t / 0.4) : t < 0.4 + duree ? niveau : niveau + (1 - niveau) * ((t - 0.4 - duree) / 0.4);
      gain[i] *= g;
    }
  };
  const { fonderie, minuit } = CLOCHES;
  // Où sonne chaque cloche : dans l'intro courte, celles des mesures gardées.
  const place = (m: number) => (courte ? mesureCourte(m) : m);
  const coups = Array.from({ length: minuit.coups }, (_, k) => ({ k, mesure: place(minuit.mesure + k) }));
  const laFonderie = place(fonderie.mesure);
  if (laFonderie) baisser(tempsDeLaMesure(laFonderie), fonderie.attenuation, fonderie.duree);
  baisser(tempsDeLaMesure(coups[0].mesure!), minuit.attenuation, courte ? COUPS_COURTS * MESURE + 1.5 : minuit.duree);
  for (let i = 0; i < n; i++) {
    gauche[i] *= gain[i];
    droite[i] *= gain[i];
  }
  if (laFonderie) sonner('cloche', tempsDeLaMesure(laFonderie), fonderie.vitesse, fonderie.volume);
  for (const { k, mesure } of coups) if (mesure) sonner('cloche', tempsDeLaMesure(mesure), minuit.vitesse, k === minuit.coups - 1 ? minuit.dernier : minuit.volume);
  console.log('Avec les cloches et la musique qui baisse sous elles, comme dans le jeu.');
}

if (vol) {
  for (const t of LOOPINGS) if (t < secondes) sonner(LOOPING.nom, t, 1, LOOPING.volume);
  console.log(`Avec ${LOOPINGS.filter((t) => t < secondes).length} loopings dans le ciel (${LOOPINGS.join(' s, ')} s), au volume du jeu (${LOOPING.volume}).`);
}

if (grelots) {
  // Ces fichiers sont écrits pour Vite : c'est lui qui les ouvre.
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
  const { LE_TRAINEAU } = (await vite.ssrLoadModule('/src/titre3d/traineau.ts')) as typeof import('../src/titre3d/traineau.ts');
  const son = (await vite.ssrLoadModule('/src/audio/grelots.ts')) as typeof import('../src/audio/grelots.ts');
  await vite.close();
  const secousses = Array.from({ length: son.SECOUSSES }, (_, k) => son.secousse(k));
  const bruits = LE_TRAINEAU.bruits!(0, secondes);
  const seuls = new Float32Array(n);
  for (const b of bruits) {
    const s = secousses[b.rang % son.SECOUSSES];
    const pas = ((1 + 0.02 * ((b.rang % 3) - 1)) * son.FREQUENCE_DES_GRELOTS) / sr;
    // Le filtre du navigateur : un passe-bas du second ordre.
    const w = (2 * Math.PI * son.coupureDesGrelots(b.clarte)) / sr;
    const alpha = Math.sin(w) / (2 * 10 ** (1 / 20));
    const c = Math.cos(w);
    let [x1, x2, y1, y2] = [0, 0, 0, 0];
    const angle = ((b.cote + 1) * Math.PI) / 4;
    for (let k = 0, i = Math.round(b.t * sr); i < n; k++, i++) {
      const j = Math.floor(k * pas);
      if (j + 1 >= s.length) break;
      const x = s[j] + (s[j + 1] - s[j]) * (k * pas - j);
      const y = (((1 - c) / 2) * (x + 2 * x1 + x2) + 2 * c * y1 - (1 - alpha) * y2) / (1 + alpha);
      [x2, x1, y2, y1] = [x1, x, y1, y];
      const v = y * b.force * (son.VOLUME_DES_GRELOTS / 0.9);
      gauche[i] += v * Math.cos(angle);
      droite[i] += v * Math.sin(angle);
      seuls[i] += v;
    }
  }
  // Leur place dans le mélange : à chaque seconde du premier passage, leur niveau face aux aigus de la musique (au-dessus de 3 kHz).
  console.log('Les grelots, et les aigus du mélange (au-dessus de 3 kHz) :');
  const aigus = (x: Float32Array, de: number, a: number) => {
    const f = 1 - Math.exp((-2 * Math.PI * 3000) / sr);
    let [bas, e] = [0, 0];
    for (let i = de; i < a; i++) {
      bas += f * (x[i] - bas);
      e += (x[i] - bas) ** 2;
    }
    return (10 * Math.log10(e / (a - de) + 1e-12)).toFixed(1).padStart(6);
  };
  const milieu = Float32Array.from(gauche, (g, i) => (g + droite[i]) / 2);
  const musiqueSeule = Float32Array.from(milieu, (m, i) => m - seuls[i] * 0.7);
  for (let t = Math.floor(bruits[0].t); t < bruits[0].t + 9; t++) console.log(`  ${String(t).padStart(3)} s  grelots ${aigus(seuls, t * sr, (t + 1) * sr)} dB, musique ${aigus(musiqueSeule, t * sr, (t + 1) * sr)} dB`);
}

// Les bandes : passe-bas du second ordre en cascade, comme le test des graves.
const mono = new Float32Array(n);
for (let i = 0; i < n; i++) mono[i] = (gauche[i] + droite[i]) / 2;
const passeBas = (x: Float32Array, fc: number) => {
  const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
  const y = new Float32Array(x.length);
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    y1 += a * (x[i] - y1);
    y2 += a * (y1 - y2);
    y[i] = y2;
  }
  return y;
};
const b150 = passeBas(mono, 150);
const b500 = passeBas(mono, 500);
const b2k = passeBas(mono, 2000);
const pc = (v: number, e: number) => `${String(Math.round((v / e) * 100)).padStart(3)} %`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let creteMax = 0;
console.log('temps    niveau   crête   <150 Hz  150-500  500-2k   >2 kHz');
for (let debut = 0; debut < n; debut += tranche) {
  const fin = Math.min(n, debut + tranche);
  let a = 0;
  let b = 0;
  let c = 0;
  let e = 0;
  let crete = 0;
  for (let i = debut; i < fin; i++) {
    a += b150[i] ** 2;
    b += (b500[i] - b150[i]) ** 2;
    c += (b2k[i] - b500[i]) ** 2;
    e += mono[i] ** 2;
    crete = Math.max(crete, Math.abs(gauche[i]), Math.abs(droite[i]));
  }
  creteMax = Math.max(creteMax, crete);
  if (e === 0 || 10 * Math.log10(e / (fin - debut)) < -45) {
    console.log(`${mmss(debut / sr).padStart(5)}  silence`);
    continue;
  }
  const h = Math.max(0, e - a - b - c);
  console.log(`${mmss(debut / sr).padStart(5)}  ${(10 * Math.log10(e / (fin - debut))).toFixed(1).padStart(6)} dB  ${crete.toFixed(2)}  ${pc(a, e)}   ${pc(b, e)}   ${pc(c, e)}   ${pc(h, e)}`);
}
if (intro) console.log(`Crête du mélange, cloches comprises : ${creteMax.toFixed(2)} (le jeu sort l'ensemble à 0,45 : ${(creteMax * 0.45).toFixed(2)}).`);
else if (creteMax > 1) console.log(`Attention : crête à ${creteMax.toFixed(2)} (le jeu sort à 0,9 : au-dessus de 1,1, ça sature).`);

// Le fichier à écouter, ramené à 0,95 de crête.
mkdirSync('ecoute', { recursive: true });
const nom = basename(chemin).replace(/\.mod$/, '') + (intro ? '-intro' : bascule ? '-bascule' : vol ? '-loopings' : grelots ? '-grelots' : '');
const wav = Buffer.alloc(44 + n * 4);
wav.write('RIFF', 0);
wav.writeUInt32LE(36 + n * 4, 4);
wav.write('WAVE', 8);
wav.write('fmt ', 12);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(sr, 24);
wav.writeUInt32LE(sr * 4, 28);
wav.writeUInt16LE(4, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(n * 4, 40);
const k = 0.95 / Math.max(creteMax, 1e-9);
for (let i = 0; i < n; i++) {
  wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, gauche[i] * k)) * 32767), 44 + i * 4);
  wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, droite[i] * k)) * 32767), 46 + i * 4);
}
writeFileSync(`ecoute/${nom}.wav`, wav);
try {
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', `ecoute/${nom}.wav`, '-codec:a', 'libmp3lame', '-b:a', '192k', `ecoute/${nom}.mp3`]);
  console.log(`ecoute/${nom}.wav et ecoute/${nom}.mp3`);
} catch {
  console.log(`ecoute/${nom}.wav (pas de ffmpeg : pas de MP3)`);
}
