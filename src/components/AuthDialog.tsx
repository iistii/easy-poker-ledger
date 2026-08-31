import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../data/authContext'

export type AuthMode = 'register' | 'login'

interface AuthDialogProps {
  mode: AuthMode
  onClose: () => void
}

/** Deliberately says nothing about whether the address is registered. */
const RESET_SENT =
  'If an account exists for this email, a password reset link has been sent.'

/**
 * Collects credentials and hands them straight to Supabase. The password lives
 * in form state only and is never stored anywhere by the app.
 */
function AuthDialog({ mode, onClose }: AuthDialogProps) {
  const { register, login, requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // Only reachable from the login view; keeps whatever email was typed.
  const [forgot, setForgot] = useState(false)
  // Sign Up only. Never pre-checked.
  const [acceptedLegal, setAcceptedLegal] = useState(false)

  const registering = mode === 'register'
  const title = forgot
    ? 'Reset password'
    : registering
      ? 'Create account'
      : 'Log in'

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

    if (forgot) {
      setError(null)
      setSubmitting(true)
      const result = await requestPasswordReset(email)
      setSubmitting(false)
      // The neutral message is shown either way, so a failed lookup cannot be
      // used to discover which addresses are registered.
      if (result.ok) setNotice(RESET_SENT)
      else setError(result.error)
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
    // Signup is blocked until the acknowledgement is ticked. Log In is not.
    if (registering && !acceptedLegal) {
      setError(
        'Please accept the Terms of Use and Privacy Policy to create an account.',
      )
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

  function openForgot() {
    setForgot(true)
    setError(null)
    setNotice(null)
    setPassword('')
    setConfirm('')
  }

  function backToLogin() {
    setForgot(false)
    setError(null)
    setNotice(null)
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

        {notice ? (
          <>
            <p className="form-success">{notice}</p>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </>
        ) : (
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

            {!forgot && (
              <div className="field">
                <label htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={
                    registering ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
            )}

            {!forgot && registering && (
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

            {!forgot && registering && (
              <div className="legal-consent">
                <input
                  id="auth-legal"
                  type="checkbox"
                  checked={acceptedLegal}
                  onChange={(event) => setAcceptedLegal(event.target.checked)}
                />
                <label htmlFor="auth-legal">
                  I agree to the{' '}
                  <Link
                    to="/settings/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Terms of Use
                  </Link>{' '}
                  and acknowledge the{' '}
                  <Link
                    to="/settings/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Privacy Policy
                  </Link>
                  .
                </label>
              </div>
            )}

            {forgot && (
              <p className="form-hint">
                We will email you a link to choose a new password.
              </p>
            )}

            {!forgot && !registering && (
              <button
                type="button"
                className="btn btn-ghost btn-small auth-forgot"
                onClick={openForgot}
              >
                Forgot password?
              </button>
            )}

            {error && <p className="form-error">{error}</p>}

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting
                  ? 'Please wait…'
                  : forgot
                    ? 'Send reset link'
                    : title}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={forgot ? backToLogin : onClose}
                disabled={submitting}
              >
                {forgot ? 'Back' : 'Cancel'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

export default AuthDialog
