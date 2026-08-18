import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../data/authContext'
import './Settings.css'

/** Displayed constant for now. There is no version-management system. */
const APP_VERSION = '0.1.0'

function SettingsPage() {
  const navigate = useNavigate()
  const { currentUser, initializing, logout } = useAuth()

  async function handleLogout() {
    // Authentication state only — sessions, players and notes are untouched.
    await logout()
    navigate('/')
  }

  return (
    <section>
      <h1 className="page-title">Settings</h1>

      <div className="settings-section">
        <h2 className="stats-label">Account</h2>
        <div className="page-panel">
          {initializing ? (
            <p className="page-placeholder">Loading…</p>
          ) : currentUser ? (
            <>
              <p className="settings-email">{currentUser.email}</p>
              <button
                type="button"
                className="btn btn-secondary settings-logout"
                onClick={handleLogout}
              >
                Log out
              </button>
            </>
          ) : (
            <p className="page-placeholder">Not signed in</p>
          )}
        </div>
      </div>

      <div className="settings-section">
        <h2 className="stats-label">Data</h2>
        <div className="page-panel">
          {/* Placeholders. Backups arrive once persistent storage exists. */}
          <div className="settings-row">
            <button type="button" className="btn btn-secondary btn-small" disabled>
              Export backup
            </button>
            <span className="settings-hint">Not available yet</span>
          </div>
          <div className="settings-row">
            <button type="button" className="btn btn-secondary btn-small" disabled>
              Import backup
            </button>
            <span className="settings-hint">Not available yet</span>
          </div>
          <div className="settings-row">
            <span className="settings-row-label">Last backup</span>
            <span className="settings-hint">Never</span>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="stats-label">Legal</h2>
        <div className="page-panel settings-links">
          <Link className="settings-link" to="/settings/privacy">
            Privacy Policy
            <span aria-hidden="true">›</span>
          </Link>
          <Link className="settings-link" to="/settings/terms">
            Terms of Use
            <span aria-hidden="true">›</span>
          </Link>
        </div>
      </div>

      <div className="settings-section">
        <h2 className="stats-label">About</h2>
        <div className="page-panel">
          <p className="settings-row-label">Version {APP_VERSION}</p>
        </div>
      </div>
    </section>
  )
}

export default SettingsPage
