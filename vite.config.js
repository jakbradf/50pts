import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Native app shells (Capacitor) don't need a service worker or web manifest.
const isCapacitorBuild = process.env.CAPACITOR === 'true';

export default defineConfig({
  base: '/',
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      external: isCapacitorBuild ? ['virtual:pwa-register'] : [],
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) return 'firebase';
          if (id.includes('node_modules/react-router')) return 'router';
        },
      },
    },
  },
  plugins: [
    react(),
    !isCapacitorBuild && VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: '50PTS',
        short_name: '50PTS',
        description: 'Collect 50 cardio points a week, or pay into the pot',
        theme_color: '#111111',
        background_color: '#111111',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        navigateFallbackDenylist: [/^\/__\//],
        runtimeCaching: [
          { urlPattern: /^https:\/\/firestore\.googleapis\.com\/.*/i, handler: 'NetworkOnly' },
        ],
      },
    }),
  ],
})
