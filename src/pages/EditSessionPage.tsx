import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import LoadError from '../components/LoadError'
import SessionForm from '../components/SessionForm'
import { useSessions } from '../data/sessionsContext'
import type { SessionDraft } from '../types/session'
import './Sessions.css'

function EditSessionPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const {
    getSession,
    updateSession,
    loading,
    error: loadError,
    refresh,
  } = useSessions()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const session = sessionId ? getSession(sessionId) : undefined

  if (loading) {
    return (
      <section>
        <h1 className="page-title">Edit session</h1>
        <div className="page-panel">
          <p className="page-placeholder">Loading…</p>
        </div>
      </section>
    )
  }

  // A failed load must not be reported as a missing session.
  if (loadError) {
    return (
      <section>
        <h1 className="page-title">Edit session</h1>
        <LoadError message={loadError} onRetry={() => void refresh()} />
      </section>
    )
  }

  if (!session) {
    return (
      <section>
        <h1 className="page-title">Session not found</h1>
        <div className="page-panel">
          <p className="page-placeholder">This session does not exist.</p>
        </div>
        <div className="detail-actions">
          <Link className="btn btn-secondary" to="/sessions">
            Back
          </Link>
        </div>
      </section>
    )
  }

  const currentSession = session

  async function handleSubmit(draft: SessionDraft) {
    setSubmitting(true)
    setError(null)
    const result = await updateSession(currentSession.id, draft)
    setSubmitting(false)

    if (result.ok) navigate('/sessions')
    else setError(result.error)
  }

  return (
    <section>
      <h1 className="page-title">Edit session</h1>
      {error && <p className="form-error page-error">{error}</p>}
      <SessionForm
        session={currentSession}
        submitLabel="Save"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/sessions/${currentSession.id}`)}
        submitting={submitting}
      />
    </section>
  )
}

export default EditSessionPage
