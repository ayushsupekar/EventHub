import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeContent: 'center', textAlign: 'center', gap: '16px', padding: '40px 24px', background: 'var(--color-background)' }}>
      <p style={{ fontSize: '120px', fontWeight: 800, color: 'var(--color-primary)', lineHeight: 1, margin: 0 }}>404</p>
      <h1 style={{ margin: '0 0 8px', fontSize: '28px' }}>Page not found</h1>
      <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>The page you are looking for does not exist or has been moved.</p>
      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '8px' }}>
        <Link className="primary-button" to="/">Back to Home</Link>
        <Link className="secondary-button" to="/events">Browse Events</Link>
      </div>
    </main>
  )
}
