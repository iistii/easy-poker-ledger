import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LoadError from '../components/LoadError'
import PlayerForm from '../components/PlayerForm'
import { usePlayers } from '../data/playersContext'
import type { PlayerDraft } from '../types/player'
import './Players.css'

function EditPlayerPage() {
  const { playerId } = useParams()
  const navigate = useNavigate()
  const {
    getPlayer,
    updatePlayer,
    deletePlayer,
    loading,
    error: loadError,
    refresh,
  } = usePlayers()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const player = playerId ? getPlayer(playerId) : undefined

  if (loading) {
    return (
      <section>
        <h1 className="page-title">Edit player</h1>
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
        <h1 className="page-title">Edit player</h1>
        <LoadError message={loadError} onRetry={() => void refresh()} />
      </section>
    )
  }

  if (!player) {
    return <PlayerNotFound />
  }

  const currentPlayer = player

  async function handleSubmit(draft: PlayerDraft) {
    setSubmitting(true)
    setError(null)
    const result = await updatePlayer(currentPlayer.id, draft)
    setSubmitting(false)

    if (result.ok) navigate(`/players/${currentPlayer.id}`)
    else setError(result.error)
  }

  async function handleDelete() {
    if (!window.confirm('Delete this player?')) return
    setSubmitting(true)
    setError(null)
    // Removes the profile and, by database cascade, its notes.
    // Sessions are never touched.
    const result = await deletePlayer(currentPlayer.id)
    setSubmitting(false)

    if (result.ok) navigate('/players')
    else setError(result.error)
  }

  return (
    <section>
      <h1 className="page-title">Edit player</h1>
      {error && <p className="form-error page-error">{error}</p>}
      <PlayerForm
        player={currentPlayer}
        submitLabel="Save"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/players/${currentPlayer.id}`)}
        onDelete={handleDelete}
        submitting={submitting}
      />
    </section>
  )
}

function PlayerNotFound() {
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

export default EditPlayerPage
