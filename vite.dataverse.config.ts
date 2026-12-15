import { defineConfig } from 'vite';

// The Power Platform build: one page and one script, no service worker, loadable as two web resources.
export default defineConfig({
  root: 'dataverse',
  base: './',
  publicDir: false,
  build: {
    outDir: '../dist-dataverse',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    rollupOptions: { output: { entryFileNames: 'app.js' } },
  },
});
