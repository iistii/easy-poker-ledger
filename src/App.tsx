import { Analytics } from '@vercel/analytics/react'
import { Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ScrollToTop from './components/ScrollToTop'
import HomePage from './pages/HomePage'
import SessionsPage from './pages/SessionsPage'
import NewSessionPage from './pages/NewSessionPage'
import SessionDetailsPage from './pages/SessionDetailsPage'
import EditSessionPage from './pages/EditSessionPage'
import PlayersPage from './pages/PlayersPage'
import NewPlayerPage from './pages/NewPlayerPage'
import PlayerDetailsPage from './pages/PlayerDetailsPage'
import EditPlayerPage from './pages/EditPlayerPage'
import StatisticsPage from './pages/StatisticsPage'
import MonthStatisticsPage from './pages/MonthStatisticsPage'
import SettingsPage from './pages/SettingsPage'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage'
import TermsPage from './pages/TermsPage'
import ResetPasswordPage from './pages/ResetPasswordPage'

function App() {
  return (
    <>
      <ScrollToTop />
      {/* Vercel Web Analytics page views. Renders nothing. */}
      <Analytics />
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/sessions/new" element={<NewSessionPage />} />
          <Route path="/sessions/:sessionId" element={<SessionDetailsPage />} />
          <Route
            path="/sessions/:sessionId/edit"
            element={<EditSessionPage />}
          />
          <Route path="/players" element={<PlayersPage />} />
          <Route path="/players/new" element={<NewPlayerPage />} />
          <Route path="/players/:playerId" element={<PlayerDetailsPage />} />
          <Route path="/players/:playerId/edit" element={<EditPlayerPage />} />
          <Route path="/statistics" element={<StatisticsPage />} />
          <Route
            path="/statistics/month/:year/:month"
            element={<MonthStatisticsPage />}
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/settings/terms" element={<TermsPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>
      </Routes>
    </>
  )
}

export default App
