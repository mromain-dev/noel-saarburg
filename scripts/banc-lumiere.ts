// Le banc de la lumière : une page où l'on promène la lanterne soi-même, et où l'on allume le relief, les reflets, les ombres…
// La même scène que les brouillons (scripts/brouillons-lumiere.ts), éclairée en direct dans le navigateur, du même calcul.
// Usage : node --no-warnings scripts/banc-lumiere.ts   écrit essais/banc-lumiere.html, à ouvrir dans un navigateur.
// La page affiche le temps de calcul : ouverte sur un téléphone Android, elle dit si la lumière y tient dans une image de 20 ms.
// Le modèle de la page : scripts/banc-lumiere.html (la scène y remplace /*SCENE*/{}).
// Syntaxe TypeScript effaçable uniquement : Node exécute ce fichier.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { SCENE } from './brouillons-lumiere.ts';

const N = SCENE.l * SCENE.h;
const b64 = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
/** Une flèche par composante, de -127 à 127. */
const fleche = (a: Float32Array) => b64(Int8Array.from(a, (v) => Math.round(v * 127)));
/** L'objet (deux bits), ce qui brille seul, ce qui renvoie un reflet. */
const drapeaux = new Uint8Array(N);
for (let i = 0; i < N; i++) drapeaux[i] = SCENE.objet[i] | (SCENE.emission[i] << 2) | (SCENE.brillant[i] >= 1 ? 8 : 0);

const donnees = {
  l: SCENE.l,
  h: SCENE.h,
  couleur: b64(Uint8Array.from(SCENE.couleur, (v) => Math.round(v))),
  /** La hauteur, au soixante-quatrième de pixel. */
  hauteur: b64(Int16Array.from(SCENE.hauteur, (v) => Math.round(v * 64))),
  nx: fleche(SCENE.nx),
  ny: fleche(SCENE.ny),
  nz: fleche(SCENE.nz),
  drapeaux: b64(drapeaux),
  halo: b64(Uint8Array.from(SCENE.halo, (v) => Math.round(Math.min(1, v) * 255))),
  lanterneDuVeilleur: SCENE.lanterneDuVeilleur,
  dessin: SCENE.dessinDeLaLanterne,
  teintes: SCENE.teintesDeLaLanterne,
  reglages: SCENE.reglages,
};

const modele = readFileSync('scripts/banc-lumiere.html', 'utf8');
if (!modele.includes('/*SCENE*/{}')) throw new Error('Le modèle de la page a perdu sa place pour la scène (/*SCENE*/{}).');
mkdirSync('essais', { recursive: true });
const page = modele.replace('/*SCENE*/{}', () => JSON.stringify(donnees));
writeFileSync('essais/banc-lumiere.html', page);
console.log(`essais/banc-lumiere.html : ${Math.round(page.length / 1024)} Ko, à ouvrir dans un navigateur.`);
