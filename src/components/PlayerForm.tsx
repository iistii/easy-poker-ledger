import { useState, type FormEvent } from 'react'
import {
  PLAYER_TAGS,
  type Player,
  type PlayerDraft,
  type PlayerTag,
} from '../types/player'
import './PlayerForm.css'

interface PlayerFormProps {
  player?: Player
  submitLabel: string
  onSubmit: (draft: PlayerDraft) => void
  onCancel: () => void
  /** Only passed in edit mode. */
  onDelete?: () => void
  /** Disables the actions while the save is in flight. */
  submitting?: boolean
}

function PlayerForm({
  player,
  submitLabel,
  onSubmit,
  onCancel,
  onDelete,
  submitting = false,
}: PlayerFormProps) {
  const [name, setName] = useState(player?.name ?? '')
  const [tags, setTags] = useState<PlayerTag[]>(player?.tags ?? [])

  function toggleTag(tag: PlayerTag) {
    setTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    )
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return
    // Nothing is mandatory, so an empty player is a valid player.
    onSubmit({ name: name.trim(), tags })
  }

  return (
    <form className="player-form" onSubmit={handleSubmit} noValidate>
      <fieldset className="form-section">
        <legend className="form-section-title">Identifier</legend>
        <div className="field">
          <label htmlFor="name">Name or identifier</label>
          <input
            id="name"
            type="text"
            placeholder="Max, German guy, Sasha red cap…"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section-title">Tags</legend>
        <div className="tag-options">
          {PLAYER_TAGS.map((tag) => {
            const selected = tags.includes(tag)
            return (
              <button
                key={tag}
                type="button"
                className={selected ? 'tag tag-selected' : 'tag'}
                aria-pressed={selected}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
      </div>

      {onDelete && (
        <div className="detail-danger-zone">
          <button
            type="button"
            className="btn btn-danger"
            onClick={onDelete}
            disabled={submitting}
          >
            Delete player
          </button>
        </div>
      )}
    </form>
  )
}

export default PlayerForm
