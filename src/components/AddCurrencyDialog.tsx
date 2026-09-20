import { useEffect, useState, type FormEvent } from 'react'
import type { CurrencyCodeResult } from '../utils/currency'

interface AddCurrencyDialogProps {
  onAdd: (rawCode: string) => Promise<CurrencyCodeResult>
  onAdded: (code: string) => void
  onCancel: () => void
}

/** Adding a currency needs only its 3-letter code. */
function AddCurrencyDialog({ onAdd, onAdded, onCancel }: AddCurrencyDialogProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !saving) onCancel()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onCancel, saving])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)

    const result = await onAdd(code)
    setSaving(false)

    if (!result.ok) {
      setError(result.error)
      return
    }
    onAdded(result.code)
  }

  return (
    <div
      className="dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel()
      }}
    >
      <div
        className="dialog-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Add currency"
      >
        <h2 className="dialog-title">Add currency</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="new-currency-code">Currency code</label>
            <input
              id="new-currency-code"
              type="text"
              autoFocus
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              placeholder="e.g. ARS"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
            <p className="form-hint">Exactly 3 letters, e.g. ARS, COP, PHP.</p>
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Adding…' : 'Add'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddCurrencyDialog
