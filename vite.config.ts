import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base: the build must run from any folder (architecture AD-9).
export default defineConfig({
  base: './',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Neural Bricks',
        short_name: 'Neural Bricks',
        description: 'Neural Bricks: a brick game with its own look and sounds, on the rules of the 1984 game Bricks by Vince Bly. Unofficial.',
        start_url: './',
        scope: './',
        display: 'fullscreen',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
});
