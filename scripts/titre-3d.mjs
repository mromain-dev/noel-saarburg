// Rassemble la séquence titre en trois dimensions en une seule page, sans rien d'autre à charger : dist/titre-3d.html.
// Et sa version en gros pixels, à la résolution des jeux du studio : dist/titre-pixel.html.
// Usage : node scripts/titre-3d.mjs   (fait par npm run build). S'arrête si une page dépasse cent kilo-octets.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

/** Le poids permis à chaque page, en octets : cent kilo-octets, tout compris (le code, les shaders, la musique et ses sons). */
export const POIDS_MAX = 100_000;
const racine = fileURLToPath(new URL('..', import.meta.url));

/** Les deux pages : elles partagent leur code, chacune n'emporte que le sien. */
export const PAGES = ['titre-3d', 'titre-pixel'];

/** Garde les morceaux de shader de la page demandée (`//[pixel … //]`, `//[lisse … //]`) ; le même tri que src/titre3d/mode.ts. */
export const trierLeShader = (code, pixel) => code.replace(/\/\/\[(\w+)\n([^]*?)\/\/\]\n/g, (_, mode, corps) => ((mode === 'pixel') === pixel ? corps : ''));

/** Les shaders sans leurs commentaires ni leurs espaces inutiles. */
export const serrerLeShader = (code) =>
  code
    .replace(/\/\/.*$/gm, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?([{}()\[\],;:=+*/<>!&|%^?]) ?/g, '$1')
    .trim();

const TYPES = ['vec3f', 'vec2f', 'vec4f'];

/**
 * Des noms courts pour ce que les shaders déclarent (fonctions, variables, champs), les mêmes dans tous les fichiers.
 * Les points d'entrée gardent leur nom, comme tout ce qui appartient au langage : on ne touche qu'aux noms déclarés ici.
 */
export function nomsCourts(codes) {
  const tout = codes.join('\n');
  const compte = new Map();
  for (const [mot] of tout.matchAll(/[A-Za-z_]\w*/g)) compte.set(mot, (compte.get(mot) ?? 0) + 1);
  const declares = new Set([...tout.matchAll(/(?:\b(?:fn|let|const|struct)\s+|\bvar(?:<[^>]*>)?\s+)(\w+)|(\w+)\s*:(?!:)/g)].map((m) => m[1] ?? m[2]));
  const gardes = new Set([
    ...[...tout.matchAll(/@(?:vertex|fragment|compute)[^{]*?\bfn\s+(\w+)/g)].map((m) => m[1]),
    ...[...tout.matchAll(/@\w+(?:\(([^)]*)\))?/g)].flatMap((m) => (m[0] + ' ').match(/[A-Za-z_]\w*/g)),
    'default',
  ]);
  const lettres = 'abcdefghijklmnopqrstuvwxyz';
  const courts = [...lettres].flatMap((a) => [...lettres.toUpperCase()].map((b) => a + b)).filter((c) => !compte.has(c));
  const noms = [...declares].filter((n) => n.length > 2 && !gardes.has(n) && /^[A-Za-z_]/.test(n));
  noms.sort((a, b) => compte.get(b) * (b.length - 2) - compte.get(a) * (a.length - 2));
  // Les trois types les plus écrits aussi, par un alias déclaré en tête du fichier commun.
  return new Map([...TYPES, ...noms].slice(0, courts.length).map((n, i) => [n, courts[i]]));
}

/** Un shader prêt à ranger dans une page. */
const preparer = (code, pixel) => serrerLeShader(trierLeShader(code, pixel));

/** Pour Vite : les shaders d'une page (ou du jeu, en gros pixels), triés et serrés à la fabrication. */
export function shadersSerres(pixel) {
  const dossier = `${racine}/src/titre3d`;
  const noms = nomsCourts(readdirSync(dossier).filter((f) => f.endsWith('.wgsl')).map((f) => preparer(readFileSync(`${dossier}/${f}`, 'utf8'), pixel)));
  return {
    name: 'shaders-serres',
    apply: 'build',
    enforce: 'pre',
    load(id) {
      if (!id.endsWith('.wgsl?raw')) return null;
      // Les shaders des autres effets du jeu (src/gpu/) gardent leurs noms : ils perdent seulement leurs commentaires.
      if (!id.includes('/titre3d/')) return `export default ${JSON.stringify(serrerLeShader(readFileSync(id.slice(0, -4), 'utf8')))}`;
      const alias = id.includes('/commun.wgsl') ? TYPES.map((t) => `alias ${noms.get(t)}=${t};`).join('') : '';
      const code = alias + preparer(readFileSync(id.slice(0, -4), 'utf8'), pixel).replace(/[A-Za-z_]\w*/g, (mot) => noms.get(mot) ?? mot);
      return `export default ${JSON.stringify(code)}`;
    },
  };
}

export async function page(nom = 'titre-3d') {
  const pixel = nom === 'titre-pixel';
  const mots = [...readFileSync(`${racine}/src/titre3d/ecriteaux.ts`, 'utf8').matchAll(/export const [A-Z]+ = '(.*)'/g)].map((m) => m[1]).join('');
  const sortie = await build({
    root: racine,
    configFile: false,
    logLevel: 'warn',
    define: { __PIXEL__: String(pixel), 'import.meta.env.DEV': 'false' },
    plugins: [
      shadersSerres(pixel),
      {
        // Les lettres du jeu : seulement celles que la page écrit.
        name: 'lettres-utiles',
        enforce: 'pre',
        load(id) {
          if (!id.endsWith('gfx/glyphs.ts')) return null;
          return readFileSync(id, 'utf8').replace(/^  '?(.)'?: '[.# ]+',\n/gm, (ligne, lettre) => (mots.includes(lettre) ? ligne : ''));
        },
      },
    ],
    build: { write: false, target: 'es2022', modulePreload: false, rollupOptions: { treeshake: { moduleSideEffects: false }, input: `${racine}/src/titre3d/page.ts`, output: { format: 'iife' } } },
  });
  const code = (Array.isArray(sortie) ? sortie[0] : sortie).output.find((m) => m.type === 'chunk').code.trim();
  const notice = '<!-- Infinite Mega Stars. Copyright 2026 Mathieu Romain. Code : Apache 2.0. Images, musique et textes : tous droits réservés. https://github.com/mromain-dev/noel-saarburg -->';
  const html = readFileSync(`${racine}/${nom}.html`, 'utf8')
    .replace(/<script type="module".*<\/script>/, () => `<script>${code.replaceAll('</script', '<\\/script')}</script>`)
    .replace(/\n\s+/g, '\n')
    .replace('<!doctype html>', `<!doctype html>\n${notice}`);
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(`${racine}/dist`, { recursive: true });
  for (const nom of PAGES) {
    const html = await page(nom);
    const poids = Buffer.byteLength(html);
    if (poids > POIDS_MAX) throw new Error(`${nom}.html pèse ${poids} octets, plus que les ${POIDS_MAX} permis`);
    writeFileSync(`${racine}/dist/${nom}.html`, html);
    console.log(`dist/${nom}.html : ${poids} octets, tout compris (${POIDS_MAX} permis)`);
  }
}
