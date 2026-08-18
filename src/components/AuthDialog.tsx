import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../data/authContext'

export type AuthMode = 'register' | 'login'

interface AuthDialogProps {
  mode: AuthMode
  onClose: () => void
}

/**
 * Collects credentials and hands them straight to Supabase. The password lives
 * in form state only and is never stored anywhere by the app.
 */
function AuthDialog({ mode, onClose }: AuthDialogProps) {
  const { register, login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const registering = mode === 'register'
  const title = registering ? 'Create account' : 'Log in'

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return

    if (email.trim() === '') {
      setError('Enter an email address.')
      return
    }
    if (password === '') {
      setError('Enter a password.')
      return
    }
    if (registering && password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setError(null)
    setSubmitting(true)
    const result = registering
      ? await register(email, password)
      : await login(email, password)
    setSubmitting(false)

    if (result.ok) {
      // Registering signs the new user in, so both paths land on Home.
      onClose()
    } else {
      setError(result.error)
    }
  }

  return (
    <div
      className="dialog-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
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
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              autoComplete={registering ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          {registering && (
            <div className="field">
              <label htmlFor="auth-confirm">Confirm password</label>
              <input
                id="auth-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Please wait…' : title}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AuthDialog
