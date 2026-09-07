import type { CapacitorConfig } from '@capacitor/cli'

/**
 * The native app packages the locally built Vite output from `dist`.
 *
 * There is deliberately no `server.url`: the iOS build must not load the
 * Vercel-hosted site remotely. The web/PWA deployment stays completely
 * independent of this configuration.
 */
const config: CapacitorConfig = {
  appId: 'com.easypokerledger.app',
  appName: 'Easy Poker Ledger',
  webDir: 'dist',
}

export default config
