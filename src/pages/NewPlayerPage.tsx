import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PlayerForm from '../components/PlayerForm'
import { usePlayers } from '../data/playersContext'
import type { PlayerDraft } from '../types/player'

function NewPlayerPage() {
  const navigate = useNavigate()
  const { addPlayer } = usePlayers()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(draft: PlayerDraft) {
    setSubmitting(true)
    setError(null)
    const result = await addPlayer(draft)
    setSubmitting(false)

    if (result.ok) navigate('/players')
    else setError(result.error)
  }

  return (
    <section>
      <h1 className="page-title">New player</h1>
      {error && <p className="form-error page-error">{error}</p>}
      <PlayerForm
        submitLabel="Save"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/players')}
        submitting={submitting}
      />
    </section>
  )
}

export default NewPlayerPage
