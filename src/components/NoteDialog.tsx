import { useEffect, useState, type FormEvent } from 'react'
import type { PlayerNote, PlayerNoteDraft } from '../types/player'

interface NoteDialogProps {
  title: string
  note?: PlayerNote
  onSave: (draft: PlayerNoteDraft) => void | Promise<void>
  onCancel: () => void
}

/** A sheet-style overlay. No field is mandatory, so an empty note can be saved. */
function NoteDialog({ title, note, onSave, onCancel }: NoteDialogProps) {
  const [text, setText] = useState(note?.text ?? '')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    await onSave({ text: text.trim(), attachments: note?.attachments ?? [] })
    setSaving(false)
  }

  return (
    <div
      className="dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div
        className="dialog-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <h2 className="dialog-title">{title}</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="note-text">Note</label>
            <textarea
              id="note-text"
              rows={5}
              autoFocus
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </div>

          <div className="field">
            <span className="field-label">Attachments</span>
            <div>
              <button type="button" className="btn btn-ghost" disabled>
                + Add photo
              </button>
            </div>
            <p className="form-hint">
              Photos and screenshots will be supported later. Nothing is stored
              yet.
            </p>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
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

export default NoteDialog
