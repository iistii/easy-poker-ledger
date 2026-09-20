import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'
import SessionsProvider from './data/SessionsProvider'
import PlayersProvider from './data/PlayersProvider'
import PreferencesProvider from './data/PreferencesProvider'
import AuthProvider from './data/AuthProvider'

/**
 * Service worker registration and update handling.
 *
 * `registerType: 'autoUpdate'` makes the new worker skip waiting and take
 * control by itself; the reload below is what actually puts the running app
 * onto the new frontend. Without it an installed PWA could keep serving the
 * previous version indefinitely.
 */
let reloading = false

registerSW({
  immediate: true,

  // Fired only when an *updated* worker activates, never on first install.
  onNeedReload() {
    // One reload per page lifetime: after it, the new worker is already in
    // control, so no further update activation can occur and no loop is
    // possible.
    if (reloading) return
    reloading = true
    window.location.reload()
  },

  onRegisteredSW(_swUrl, registration) {
    if (!registration) return

    // An installed iOS PWA is usually resumed rather than navigated, so the
    // browser may never check for a new deployment on its own. Ask explicitly
    // whenever the app becomes active again or the network returns.
    const checkForUpdate = () => {
      if (document.visibilityState !== 'visible') return
      void registration.update().catch(() => {
        // Offline or unreachable: the next activation will try again.
      })
    }

    document.addEventListener('visibilitychange', checkForUpdate)
    window.addEventListener('online', checkForUpdate)
    checkForUpdate()
  },
})

// Independent stores. None of them knows the others exist.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SessionsProvider>
          <PlayersProvider>
            <PreferencesProvider>
              <App />
            </PreferencesProvider>
          </PlayersProvider>
        </SessionsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
