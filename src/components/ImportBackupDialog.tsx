import { useEffect } from 'react'
import type { BackupFile } from '../data/backup'
import { formatTimestamp } from '../utils/format'

interface ImportBackupDialogProps {
  backup: BackupFile
  restoring: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Shown only after the file has been fully parsed and validated, so the counts
 * below describe exactly what will be written.
 */
function ImportBackupDialog({
  backup,
  restoring,
  onConfirm,
  onCancel,
}: ImportBackupDialogProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !restoring) onCancel()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onCancel, restoring])

  const { sessions, players, playerNotes } = backup.data

  return (
    <div
      className="dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !restoring) onCancel()
      }}
    >
      <div
        className="dialog-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Restore backup"
      >
        <h2 className="dialog-title">Restore backup?</h2>

        <p className="page-placeholder">
          Backup from {formatTimestamp(backup.exportedAt)}, containing{' '}
          {count(sessions.length, 'session')}, {count(players.length, 'player')}{' '}
          and {count(playerNotes.length, 'note')}.
        </p>

        <p className="form-error import-warning">
          All sessions, players and player notes currently in this account will
          be replaced. This cannot be undone unless you have another backup.
        </p>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={restoring}
          >
            {restoring ? 'Restoring…' : 'Replace my data'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={restoring}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

function count(value: number, noun: string): string {
  return `${value} ${value === 1 ? noun : `${noun}s`}`
}

export default ImportBackupDialog
