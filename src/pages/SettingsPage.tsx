import { useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ImportBackupDialog from '../components/ImportBackupDialog'
import { useAuth } from '../data/authContext'
import {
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
import { useSessions } from '../data/sessionsContext'
import './Settings.css'

/** Displayed constant for now. There is no version-management system. */
const APP_VERSION = '0.1.0'

type Busy = 'export' | 'reading' | 'restoring' | null

interface Message {
  kind: 'error' | 'success'
  text: string
}

function SettingsPage() {
  const navigate = useNavigate()
  const { currentUser, initializing, logout } = useAuth()
  const { refresh: refreshSessions } = useSessions()
  const { refresh: refreshPlayers } = usePlayers()

  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<Busy>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() =>
    readLastBackupAt(),
  )

  async function handleLogout() {
    // Authentication state only — sessions, players and notes are untouched.
    await logout()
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
    // Re-read both datasets so every screen reflects the restored data.
    await Promise.all([refreshSessions(), refreshPlayers()])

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

      {pending && (
        <ImportBackupDialog
          backup={pending}
          restoring={busy === 'restoring'}
          onConfirm={handleConfirmRestore}
          onCancel={() => setPending(null)}
        />
      )}
    </section>
  )
}

export default SettingsPage
