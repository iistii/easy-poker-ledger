import { useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AddCurrencyDialog from '../components/AddCurrencyDialog'
import DeleteAccountDialog from '../components/DeleteAccountDialog'
import ImportBackupDialog from '../components/ImportBackupDialog'
import { useAuth } from '../data/authContext'
import {
  clearLastBackupAt,
  downloadBackup,
  fetchBackupData,
  formatLastBackup,
  parseBackup,
  readLastBackupAt,
  restoreBackup,
  writeLastBackupAt,
  type BackupFile,
} from '../data/backup'
import { usePlayers } from '../data/playersContext'
import { usePreferences } from '../data/preferencesContext'
import { useSessions } from '../data/sessionsContext'
import './Settings.css'

type Busy = 'export' | 'reading' | 'restoring' | 'deleting' | null

interface Message {
  kind: 'error' | 'success'
  text: string
}

function SettingsPage() {
  const navigate = useNavigate()
  const { currentUser, initializing, logout, deleteAccount } = useAuth()
  const { refresh: refreshSessions } = useSessions()
  const { refresh: refreshPlayers } = usePlayers()
  const {
    preferences,
    addCustomCurrency,
    removeCustomCurrency,
    refresh: refreshPreferences,
  } = usePreferences()

  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<Busy>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() =>
    readLastBackupAt(),
  )
  const [addingCurrency, setAddingCurrency] = useState(false)
  const [removingCurrency, setRemovingCurrency] = useState<string | null>(null)
  const [currencyError, setCurrencyError] = useState<string | null>(null)

  async function handleRemoveCurrency(code: string) {
    if (removingCurrency) return
    setRemovingCurrency(code)
    setCurrencyError(null)

    const result = await removeCustomCurrency(code)

    setRemovingCurrency(null)
    if (!result.ok) setCurrencyError(result.error)
  }

  async function handleLogout() {
    // Authentication state only — sessions, players and notes are untouched.
    await logout()
    navigate('/')
  }

  async function handleDeleteAccount() {
    if (busy) return
    setBusy('deleting')
    setMessage(null)

    const result = await deleteAccount()

    if (!result.ok) {
      // Account and session are left intact so the user can retry.
      setBusy(null)
      setConfirmDelete(false)
      setMessage({ kind: 'error', text: result.error })
      return
    }

    // Drop this device's local trace of the deleted account. Sessions, players
    // and notes clear themselves once currentUser becomes null.
    clearLastBackupAt()
    setLastBackupAt(null)
    setBusy(null)
    setConfirmDelete(false)
    navigate('/')
  }

  async function handleExport() {
    if (!currentUser || busy) return
    setBusy('export')
    setMessage(null)

    const result = await fetchBackupData(currentUser.id)
    if (!result.ok) {
      setBusy(null)
      setMessage({ kind: 'error', text: result.error })
      return
    }

    try {
      downloadBackup(result.backup)
    } catch {
      // Never record a backup that was not actually produced.
      setBusy(null)
      setMessage({ kind: 'error', text: 'Could not create the backup file.' })
      return
    }

    const at = new Date().toISOString()
    writeLastBackupAt(at)
    setLastBackupAt(at)
    setBusy(null)

    const { sessions, players, playerNotes } = result.backup.data
    setMessage({
      kind: 'success',
      text: `Backup downloaded: ${sessions.length} sessions, ${players.length} players, ${playerNotes.length} notes.`,
    })
  }

  async function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Reset so choosing the same file again still fires a change event.
    event.target.value = ''
    if (!file || busy) return

    setBusy('reading')
    setMessage(null)

    let text: string
    try {
      text = await file.text()
    } catch {
      setBusy(null)
      setMessage({ kind: 'error', text: 'Could not read that file.' })
      return
    }

    const parsed = parseBackup(text)
    setBusy(null)

    if (!parsed.ok) {
      setMessage({ kind: 'error', text: parsed.error })
      return
    }
    // Validated, but nothing is written until the user confirms.
    setPending(parsed.backup)
  }

  async function handleConfirmRestore() {
    if (!pending || !currentUser) return
    setBusy('restoring')
    setMessage(null)

    const result = await restoreBackup(pending, currentUser.id)
    if (!result.ok) {
      setBusy(null)
      setPending(null)
      setMessage({ kind: 'error', text: result.error })
      return
    }

    const { sessions, players, playerNotes } = pending.data
    // Re-read all datasets so every screen reflects the restored data.
    await Promise.all([refreshSessions(), refreshPlayers(), refreshPreferences()])

    setBusy(null)
    setPending(null)
    setMessage({
      kind: 'success',
      text: `Backup restored: ${sessions.length} sessions, ${players.length} players, ${playerNotes.length} notes.`,
    })
  }

  const signedIn = currentUser !== null
  const backupsDisabled = !signedIn || busy !== null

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
                disabled={busy === 'deleting'}
              >
                Log out
              </button>
              <div className="detail-danger-zone">
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setConfirmDelete(true)}
                  disabled={busy !== null}
                >
                  Delete account
                </button>
              </div>
            </>
          ) : (
            <p className="page-placeholder">Not signed in</p>
          )}
        </div>
      </div>

      <div className="settings-section">
        <h2 className="stats-label">Data</h2>
        <div className="page-panel">
          <div className="settings-row">
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={handleExport}
              disabled={backupsDisabled}
            >
              {busy === 'export' ? 'Preparing…' : 'Export backup'}
            </button>
            <span className="settings-hint">
              {signedIn ? 'Download a JSON file' : 'Sign in to use backups'}
            </span>
          </div>

          <div className="settings-row">
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={() => fileInput.current?.click()}
              disabled={backupsDisabled}
            >
              {busy === 'reading' ? 'Reading…' : 'Import backup'}
            </button>
            <span className="settings-hint">Replaces all current data</span>
          </div>

          <div className="settings-row">
            <span className="settings-row-label">Last backup</span>
            <span className="settings-hint">
              {formatLastBackup(lastBackupAt)}
            </span>
          </div>

          <input
            ref={fileInput}
            className="visually-hidden"
            type="file"
            accept="application/json,.json"
            onChange={handleFileChosen}
          />

          {message && (
            <p
              className={`settings-message ${
                message.kind === 'error' ? 'form-error' : 'form-success'
              }`}
            >
              {message.text}
            </p>
          )}
        </div>
      </div>

      <div className="settings-section">
        <h2 className="stats-label">Currencies</h2>
        <div className="page-panel">
          {preferences.customCurrencies.length > 0 ? (
            <ul className="chip-list">
              {preferences.customCurrencies.map((code) => (
                <li className="chip" key={code}>
                  {code}
                  <button
                    type="button"
                    className="chip-remove"
                    aria-label={`Remove ${code}`}
                    onClick={() => handleRemoveCurrency(code)}
                    disabled={removingCurrency !== null || !signedIn}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="page-placeholder">No custom currencies yet.</p>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setAddingCurrency(true)}
            disabled={!signedIn}
          >
            + Add currency
          </button>
          {currencyError && <p className="form-error">{currencyError}</p>}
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
          {/* Injected from package.json at build time. */}
          <p className="settings-row-label">Version {__APP_VERSION__}</p>
        </div>
      </div>

      {confirmDelete && (
        <DeleteAccountDialog
          deleting={busy === 'deleting'}
          onConfirm={handleDeleteAccount}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      {pending && (
        <ImportBackupDialog
          backup={pending}
          restoring={busy === 'restoring'}
          onConfirm={handleConfirmRestore}
          onCancel={() => setPending(null)}
        />
      )}

      {addingCurrency && (
        <AddCurrencyDialog
          onAdd={addCustomCurrency}
          onAdded={() => setAddingCurrency(false)}
          onCancel={() => setAddingCurrency(false)}
        />
      )}
    </section>
  )
}

export default SettingsPage
