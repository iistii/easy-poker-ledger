import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LoadError from '../components/LoadError'
import NoteDialog from '../components/NoteDialog'
import type { MutationResult } from '../lib/supabase'
import { usePlayers } from '../data/playersContext'
import type { PlayerNote, PlayerNoteDraft } from '../types/player'
import { formatTimestamp } from '../utils/format'
import './Players.css'

type DialogState =
  | { mode: 'closed' }
  | { mode: 'new' }
  | { mode: 'edit'; note: PlayerNote }

function PlayerDetailsPage() {
  const { playerId } = useParams()
  const navigate = useNavigate()
  const {
    getPlayer,
    deletePlayer,
    getNotes,
    addNote,
    updateNote,
    deleteNote,
    moveNote,
    loading,
    error: loadError,
    refresh,
  } = usePlayers()
  const [dialog, setDialog] = useState<DialogState>({ mode: 'closed' })
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const closeDialog = useCallback(() => setDialog({ mode: 'closed' }), [])

  const player = playerId ? getPlayer(playerId) : undefined

  if (loading) {
    return (
      <section>
        <h1 className="page-title">Player</h1>
        <div className="page-panel">
          <p className="page-placeholder">Loading…</p>
        </div>
      </section>
    )
  }

  // A failed load must not be reported as a missing player.
  if (loadError) {
    return (
      <section>
        <h1 className="page-title">Player</h1>
        <LoadError message={loadError} onRetry={() => void refresh()} />
      </section>
    )
  }

  if (!player) {
    return (
      <section>
        <h1 className="page-title">Player not found</h1>
        <div className="page-panel">
          <p className="page-placeholder">This player does not exist.</p>
        </div>
        <div className="detail-actions">
          <Link className="btn btn-secondary" to="/players">
            Back
          </Link>
        </div>
      </section>
    )
  }

  const currentPlayer = player
  const notes = getNotes(currentPlayer.id)

  /** Runs one mutation, keeping the busy flag and error message in step. */
  async function run(action: () => Promise<MutationResult>) {
    setBusy(true)
    setActionError(null)
    const result = await action()
    setBusy(false)
    if (!result.ok) setActionError(result.error)
    return result
  }

  async function handleDeletePlayer() {
    if (!window.confirm('Delete this player?')) return
    // Removes the profile and, by database cascade, its notes.
    // Sessions are never touched.
    const result = await run(() => deletePlayer(currentPlayer.id))
    if (result.ok) navigate('/players')
  }

  async function handleDeleteNote(noteId: string) {
    if (!window.confirm('Delete this note?')) return
    await run(() => deleteNote(noteId))
  }

  async function handleSaveNote(draft: PlayerNoteDraft) {
    const result = await run(() =>
      dialog.mode === 'edit'
        ? updateNote(dialog.note.id, draft)
        : addNote(currentPlayer.id, draft),
    )
    // Keep the sheet open on failure so the entered text is not lost.
    if (result.ok) closeDialog()
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">
          {currentPlayer.name || 'Unnamed player'}
        </h1>
      </div>

      <div className="detail-actions">
        <Link className="btn btn-secondary" to="/players">
          Back
        </Link>
        <Link
          className="btn btn-primary"
          to={`/players/${currentPlayer.id}/edit`}
        >
          Edit
        </Link>
      </div>

      {currentPlayer.tags.length > 0 && (
        <div className="tag-options player-detail-tags">
          {currentPlayer.tags.map((tag) => (
            <span className="tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="notes-header">
        <h2 className="section-title">Notes</h2>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setDialog({ mode: 'new' })}
          disabled={busy}
        >
          + Add Note
        </button>
      </div>

      {actionError && <p className="form-error page-error">{actionError}</p>}

      {notes.length === 0 ? (
        <div className="page-panel">
          <p className="page-placeholder">No notes for this player yet.</p>
        </div>
      ) : (
        <ul className="card-list">
          {notes.map((note, index) => (
            <li key={note.id}>
              <article className="note-card">
                <p className="note-text">
                  {note.text || <span className="page-placeholder">Empty note</span>}
                </p>
                <p className="note-meta">{formatTimestamp(note.createdAt)}</p>
                {note.attachments.length > 0 && (
                  <p className="note-meta">
                    Attachments: {note.attachments.join(', ')}
                  </p>
                )}
                <div className="note-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() => setDialog({ mode: 'edit', note })}
                    disabled={busy}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    disabled={busy || index === 0}
                    onClick={() => run(() => moveNote(note.id, 'up'))}
                  >
                    Move Up
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    disabled={busy || index === notes.length - 1}
                    onClick={() => run(() => moveNote(note.id, 'down'))}
                  >
                    Move Down
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small btn-danger-text"
                    onClick={() => handleDeleteNote(note.id)}
                    disabled={busy}
                  >
                    Delete
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      <div className="detail-danger-zone">
        <button
          type="button"
          className="btn btn-danger"
          onClick={handleDeletePlayer}
          disabled={busy}
        >
          Delete player
        </button>
      </div>

      {dialog.mode !== 'closed' && (
        <NoteDialog
          title={dialog.mode === 'edit' ? 'Edit note' : 'New note'}
          note={dialog.mode === 'edit' ? dialog.note : undefined}
          onSave={handleSaveNote}
          onCancel={closeDialog}
        />
      )}
    </section>
  )
}

export default PlayerDetailsPage
