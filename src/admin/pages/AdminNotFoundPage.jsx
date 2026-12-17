import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

function AdminNotFoundPage() {
  return (
    <section className="adm-card adm-card--glass adm-empty-state" style={{ marginTop: 20 }}>
      <span className="adm-empty-icon">
        <Compass size={26} />
      </span>
      <h1>Admin page not found</h1>
      <p>The requested `/admin` route does not exist. Return to the SHOPPIX Admin Dashboard.</p>
      <Link to="/admin/dashboard" className="adm-btn adm-btn--primary">
        Go to Dashboard
      </Link>
    </section>
  )
}

export default AdminNotFoundPage
