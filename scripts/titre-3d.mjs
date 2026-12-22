// Rassemble la séquence titre en trois dimensions en une seule page, sans rien d'autre à charger : dist/titre-3d.html.
// Usage : node scripts/titre-3d.mjs   (fait par npm run build). S'arrête si la page dépasse cent kilo-octets.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

/** Le poids permis, en octets : cent kilo-octets, tout compris (le code, les shaders, la musique et ses sons). */
export const POIDS_MAX = 100_000;
const racine = fileURLToPath(new URL('..', import.meta.url));

/** Les shaders sans leurs commentaires ni leurs espaces inutiles. */
export const serrerLeShader = (code) =>
  code
    .replace(/\/\/.*$/gm, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?([{}()\[\],;:=+*/<>!&|%^?]) ?/g, '$1')
    .trim();

export async function page() {
  const sortie = await build({
    root: racine,
    configFile: false,
    logLevel: 'warn',
    plugins: [
      {
        name: 'shaders-serres',
        enforce: 'pre',
        load(id) {
          if (id.endsWith('.wgsl?raw')) return `export default ${JSON.stringify(serrerLeShader(readFileSync(id.slice(0, -4), 'utf8')))}`;
          return null;
        },
      },
    ],
    build: { write: false, target: 'es2022', modulePreload: false, rollupOptions: { input: `${racine}/src/titre3d/page.ts`, output: { format: 'iife' } } },
  });
  const code = (Array.isArray(sortie) ? sortie[0] : sortie).output.find((m) => m.type === 'chunk').code.trim();
  const notice = '<!-- Infinite Mega Stars. Code : PolyForm Noncommercial 1.0.0. Musique et textes : CC BY-NC-SA 4.0. https://github.com/mromain-dev/noel-saarburg -->';
  const html = readFileSync(`${racine}/titre-3d.html`, 'utf8')
    .replace(/<script type="module".*<\/script>/, () => `<script>${code.replaceAll('</script', '<\\/script')}</script>`)
    .replace(/\n\s+/g, '\n')
    .replace('<!doctype html>', `<!doctype html>\n${notice}`);
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = await page();
  const poids = Buffer.byteLength(html);
  if (poids > POIDS_MAX) throw new Error(`La page pèse ${poids} octets, plus que les ${POIDS_MAX} permis`);
  mkdirSync(`${racine}/dist`, { recursive: true });
  writeFileSync(`${racine}/dist/titre-3d.html`, html);
  console.log(`dist/titre-3d.html : ${poids} octets, tout compris (${POIDS_MAX} permis)`);
}
