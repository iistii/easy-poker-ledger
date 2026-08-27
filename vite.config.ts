import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// package.json is the single source of truth for the app version. Read here and
// inlined as __APP_VERSION__ so nothing has to be kept in sync by hand.
const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf-8'),
) as { version: string }

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  plugins: [
    react(),
    VitePWA({
      // Generated service worker, registered automatically, updating itself
      // without an in-app prompt.
      strategies: 'generateSW',
      registerType: 'autoUpdate',
      // Registration is done explicitly in main.tsx via `virtual:pwa-register`,
      // so the plugin must not also inject its own bare registerSW.js. The
      // injected one only registered the worker and never reloaded the page,
      // which is why an installed PWA could keep running the old frontend.
      injectRegister: null,
      filename: 'sw.js',

      // Public-directory files to precache. Listed explicitly so the 1254px
      // source artwork (easy-poker-ledger-icon.png.png, ~1 MB) stays out of
      // the precache — it is never requested by the app.
      includeAssets: [
        'favicon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
      ],

      manifest: {
        name: 'Easy Poker Ledger',
        short_name: 'Poker Ledger',
        description: 'Easy to use poker session tracker and player notes',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#0b3b2c',
        background_color: '#0b3b2c',
        // orientation is deliberately omitted so the device decides.
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },

      workbox: {
        // Precache the app shell only: the built JS/CSS/HTML plus the icons
        // from includeAssets above.
        globPatterns: ['**/*.{js,css,html}'],

        // Deep links work offline from the precached shell. This mirrors the
        // Vercel rewrite; it does not replace it.
        navigateFallback: '/index.html',

        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,

        // NOTE: there is intentionally no `runtimeCaching` entry. Without one,
        // Workbox never stores a network response, so no Supabase Auth or REST
        // response — and no token or private row — can ever land in the cache.
        // Supabase stays the network source of truth.
      },
    }),
  ],
})
