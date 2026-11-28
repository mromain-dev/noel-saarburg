import { defineConfig } from 'vite';

export default defineConfig({
  // Les modules de musique (.mod) sont des fichiers binaires, intégrés au jeu.
  assetsInclude: ['**/*.mod'],
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 4000,
  },
});
