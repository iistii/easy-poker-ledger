import './LoadError.css'

interface LoadErrorProps {
  /** Provider message, already safe for display. */
  message: string
  onRetry: () => void
}

/**
 * Distinguishes "failed to load" from "loaded and empty", so a network problem
 * never reads as missing data. Never shows a raw Supabase error.
 */
function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <div className="page-panel">
      <p className="page-placeholder">{message}</p>
      <button
        type="button"
        className="btn btn-secondary load-error-retry"
        onClick={onRetry}
      >
        Retry
      </button>
    </div>
  )
}

export default LoadError
