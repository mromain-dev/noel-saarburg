import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { shadersSerres } from './scripts/titre-3d.mjs';

// Phaser est sous licence MIT : sa notice doit accompagner toute copie du jeu compilé.
const licencePhaser = readFileSync(new URL('./node_modules/phaser/LICENSE.md', import.meta.url), 'utf8');
const bandeau = [
  '/*!',
  ' * This Old Dream : un jeu du studio Infinite Mega Stars.',
  ' * Code du jeu : licence PolyForm Noncommercial 1.0.0.',
  ' * https://polyformproject.org/licenses/noncommercial/1.0.0',
  ' * Required Notice: Copyright (c) 2026 Infinite Mega Stars (https://github.com/mromain-dev/noel-saarburg)',
  ' * Images, musique et textes du jeu : licence CC BY-NC-SA 4.0.',
  ' * https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr',
  ' * Sources : https://github.com/mromain-dev/noel-saarburg',
  ' *',
  ' * Ce fichier contient Phaser (https://phaser.io), sous la licence suivante :',
  ' *',
  ...licencePhaser.trim().split('\n').map((l) => (l ? ` * ${l}` : ' *')),
  ' */',
].join('\n');

/** Ajoute la notice après la minification, qui retirerait sinon les commentaires. */
function bandeauDeLicence(): Plugin {
  return {
    name: 'noel-bandeau-licence',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      for (const morceau of Object.values(bundle)) {
        if (morceau.type === 'chunk' && morceau.isEntry) morceau.code = `${bandeau}\n${morceau.code}`;
      }
    },
  };
}

export default defineConfig({
  plugins: [bandeauDeLicence(), shadersSerres(true)],
  // La séquence titre du studio, dans le jeu : en gros pixels (src/titre3d/mode.ts).
  define: { __PIXEL__: 'true' },
  // Les modules de musique (.mod) sont des fichiers binaires, intégrés au jeu.
  assetsInclude: ['**/*.mod'],
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 4000,
    // Deux pages : le jeu, et la séquence titre du studio, jouable à part (docs/titre.md).
    rollupOptions: {
      input: {
        jeu: fileURLToPath(new URL('./index.html', import.meta.url)),
        titre: fileURLToPath(new URL('./titre.html', import.meta.url)),
      },
    },
  },
});
