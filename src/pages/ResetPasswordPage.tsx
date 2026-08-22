import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../data/authContext'
import { supabase } from '../lib/supabase'

/**
 * Landing page for the Supabase recovery link.
 *
 * Supabase establishes the recovery session itself: implicit links arrive with
 * tokens in the URL hash and are picked up by the client's `detectSessionInUrl`,
 * which fires an auth state change that the existing AuthProvider already
 * observes. PKCE-style links arrive with `?code=` and are exchanged below. No
 * token is ever read, stored or logged by this page.
 */
function ResetPasswordPage() {
  const navigate = useNavigate()
  const { currentUser, initializing, updatePassword } = useAuth()

  const [linkError, setLinkError] = useState<string | null>(null)
  const [exchanging, setExchanging] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const query = new URLSearchParams(window.location.search)

    // An expired or already-used link comes back carrying an error instead of
    // a session.
    const errorCode = hash.get('error_code') ?? query.get('error_code')
    const errorName = hash.get('error') ?? query.get('error')
    if (errorCode || errorName) {
      setLinkError(describeLinkError(errorCode))
      return
    }

    const code = query.get('code')
    if (!code) return

    let active = true
    setExchanging(true)
    void supabase.auth
      .exchangeCodeForSession(code)
      .then(({ error: exchangeError }) => {
        if (!active) return
        if (exchangeError) setLinkError(describeLinkError(null))
      })
      .catch(() => {
        if (active) {
          setLinkError(
            'Could not reach the server. Check your connection and try again.',
          )
        }
      })
      .finally(() => {
        if (active) setExchanging(false)
      })

    return () => {
      active = false
    }
  }, [])

  const checking = initializing || exchanging

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return

    if (password === '') {
      setError('Enter a new password.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setError(null)
    setSubmitting(true)
    const result = await updatePassword(password)
    setSubmitting(false)

    if (result.ok) {
      // Clear both fields the moment they are no longer needed.
      setPassword('')
      setConfirm('')
      setDone(true)
    } else {
      setError(result.error)
    }
  }

  if (checking) {
    return (
      <section>
        <h1 className="page-title">Reset password</h1>
        <div className="page-panel">
          <p className="page-placeholder">Loading…</p>
        </div>
      </section>
    )
  }

  if (linkError || !currentUser) {
    return (
      <section>
        <h1 className="page-title">Reset password</h1>
        <div className="page-panel">
          <p className="page-placeholder">
            {linkError ??
              'This password reset link is invalid or has expired. Request a new one from the log in screen.'}
          </p>
        </div>
        <div className="detail-actions reset-actions">
          <Link className="btn btn-secondary" to="/">
            Back to Home
          </Link>
        </div>
      </section>
    )
  }

  if (done) {
    return (
      <section>
        <h1 className="page-title">Reset password</h1>
        <div className="page-panel">
          <p className="form-success">
            Your password has been updated. You are signed in.
          </p>
        </div>
        <div className="detail-actions reset-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/')}
          >
            Continue to app
          </button>
        </div>
      </section>
    )
  }

  return (
    <section>
      <h1 className="page-title">Reset password</h1>

      <form className="player-form" onSubmit={handleSubmit} noValidate>
        <fieldset className="form-section">
          <legend className="form-section-title">
            Choose a new password
          </legend>
          <div className="field">
            <label htmlFor="new-password">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              autoFocus
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="confirm-password">Confirm new password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
          </div>
        </fieldset>

        {error && <p className="form-error">{error}</p>}

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Saving…' : 'Save password'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/')}
            disabled={submitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  )
}

function describeLinkError(code: string | null): string {
  if (code === 'otp_expired') {
    return 'This password reset link has expired. Request a new one from the log in screen.'
  }
  return 'This password reset link is invalid or has already been used. Request a new one from the log in screen.'
}

export default ResetPasswordPage
