import { useEffect } from 'react'

interface DeleteAccountDialogProps {
  deleting: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Second step of account deletion: a single tap can never delete an account.
 */
function DeleteAccountDialog({
  deleting,
  onConfirm,
  onCancel,
}: DeleteAccountDialogProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !deleting) onCancel()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onCancel, deleting])

  return (
    <div
      className="dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !deleting) onCancel()
      }}
    >
      <div
        className="dialog-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Delete account"
      >
        <h2 className="dialog-title">Delete account?</h2>

        <p className="form-error import-warning">
          This will permanently delete your Easy Poker Ledger account, sessions,
          players and player notes. This action cannot be undone.
        </p>

        <p className="form-hint">
          If you want to keep a copy of your poker records, export a backup
          before deleting your account.
        </p>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Delete account'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteAccountDialog
