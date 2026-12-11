import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main className="simple-state">
      <h1>404</h1>
      <p>This page could not be found.</p>
      <Link className="primary-button" to="/">
        Back to events
      </Link>
    </main>
  )
}
