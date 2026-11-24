/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Cible prudente : WebView figée des tablettes Lenovo P22T (estimée Chrome 83 à 96).
// Voir docs/CONCEPTION.md §7. À ajuster quand la version exacte sera connue (décision D1).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: ['chrome83', 'safari14', 'firefox78', 'edge88'],
    cssTarget: ['chrome83', 'safari14'],
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
