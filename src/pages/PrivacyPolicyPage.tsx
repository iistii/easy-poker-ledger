import { Link } from 'react-router-dom'
import './Settings.css'

function PrivacyPolicyPage() {
  return (
    <section>
      <h1 className="page-title">Privacy Policy</h1>

      <div className="detail-actions">
        <Link className="btn btn-secondary" to="/settings">
          Back
        </Link>
      </div>

      <div className="page-panel">
        <p className="legal-body">Content will be added later.</p>
      </div>
    </section>
  )
}

export default PrivacyPolicyPage
