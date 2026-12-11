import { Link } from 'react-router-dom'

export default function UnauthorizedPage() {
  return (
    <main className="simple-state">
      <h1>Unauthorized</h1>
      <p>You do not have permission to view this page.</p>
      <Link className="primary-button" to="/">
        Back to events
      </Link>
    </main>
  )
}
