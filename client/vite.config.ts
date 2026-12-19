import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: {
        enabled: true,
      },
      includeAssets: ['icons/icon-192.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/slide_logo (1).png'],
      manifest: {
        id: '/',
        scope: '/',
        name: 'BhumiGuard — Weather, Drought & Disaster Early Warning',
        short_name: 'BhumiGuard',
        description:
          'Smart Weather, North Karnataka Drought Monitoring & Offline Disaster Early Warning PWA',
        theme_color: '#0f172a',
        background_color: '#020617',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.open-meteo\.com\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'open-meteo-cache',
              expiration: { maxEntries: 30, maxAgeSeconds: 3600 },
            },
          },
          {
            urlPattern: /\/api\/(weather|drought|alerts)\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'bhumiguard-api-cache',
              expiration: { maxEntries: 40, maxAgeSeconds: 3600 },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
