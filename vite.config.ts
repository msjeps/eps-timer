/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { serviceWorker } from './scripts/vite-sw';

// Cible prudente : WebView figée des tablettes Lenovo P22T (estimée Chrome 83 à 96).
// Voir docs/CONCEPTION.md §7. À ajuster quand la version exacte sera connue (décision D1).
export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  build: {
    target: ['chrome83', 'safari14', 'firefox78', 'edge88'],
    cssTarget: ['chrome83', 'safari14'],
    rollupOptions: {
      // Le service worker doit s'appeler sw.js, à la racine, d'un seul bloc.
      input: { main: 'index.html', sw: 'src/sw/sw.ts' },
      output: { entryFileNames: (c) => (c.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
