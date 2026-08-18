import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SessionForm from '../components/SessionForm'
import { useSessions } from '../data/sessionsContext'
import type { SessionDraft } from '../types/session'

function NewSessionPage() {
  const navigate = useNavigate()
  const { addSession } = useSessions()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(draft: SessionDraft) {
    setSubmitting(true)
    setError(null)
    const result = await addSession(draft)
    setSubmitting(false)

    // Only leave the form once the row is actually saved.
    if (result.ok) navigate('/sessions')
    else setError(result.error)
  }

  return (
    <section>
      <h1 className="page-title">New session</h1>
      {error && <p className="form-error page-error">{error}</p>}
      <SessionForm
        submitLabel="Save"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/sessions')}
        submitting={submitting}
      />
    </section>
  )
}

export default NewSessionPage
