/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered from src/main.tsx so an open app reloads onto a new version.
      injectRegister: false,
      includeAssets: ['apple-touch-icon.png', 'icons/*.png'],
      workbox: {
        // Only the app itself is in the update, so new versions switch over in seconds.
        // Recordings are saved separately by src/audio/offline.ts into the cache below.
        globPatterns: ['**/*.{js,css,html,json,png,svg}'],
        globIgnores: ['audio/**'],
        // Take over straight away, even from old copies that can't ask for it.
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: 'index.html',
        // AI requests always go to the network, never the cache.
        runtimeCaching: [
          { urlPattern: /^https:\/\/openrouter\.ai\//, handler: 'NetworkOnly' },
          {
            // Same name as AUDIO_CACHE in src/audio/offline.ts. Range requests: Safari asks for audio in parts.
            urlPattern: ({ url }) => url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3'),
            handler: 'CacheFirst',
            options: { cacheName: 'phrase-audio', rangeRequests: true, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
      manifest: {
        name: 'Travel Phrases',
        short_name: 'Phrases',
        description: 'Vietnamese and Mandarin travel phrases: practise, speak, and look things up offline.',
        display: 'standalone',
        start_url: './',
        scope: './',
        theme_color: '#d85a30',
        background_color: '#fff8f0',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['src/test-setup.ts'],
  },
});
