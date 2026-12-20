import { defineConfig } from 'vite';

// Relative base so a production build (`npm run build` → dist/) runs when served
// from any sub-path, e.g. GitHub Pages.
export default defineConfig({
  base: './',
  server: { port: 8123, host: '127.0.0.1', open: false },
  build: { target: 'es2020', outDir: 'dist' },
});
