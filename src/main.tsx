import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import SessionsProvider from './data/SessionsProvider'
import PlayersProvider from './data/PlayersProvider'
import AuthProvider from './data/AuthProvider'

// Independent stores. None of them knows the others exist.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SessionsProvider>
          <PlayersProvider>
            <App />
          </PlayersProvider>
        </SessionsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
