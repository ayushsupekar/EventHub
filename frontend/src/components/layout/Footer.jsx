import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="eventhub-footer">
      <div>
        <Link className="brand footer-brand" to="/">
          <span>Event</span>Hub
        </Link>
        <p className="footer-tagline">
          Discover and book unforgettable live experiences.
        </p>
        <p style={{ color: '#475569', fontSize: '13px', marginTop: '16px' }}>
          Demo project — no real bookings or payments.
        </p>
      </div>
      <div>
        <strong>Explore</strong>
        <Link to="/movies">Movies</Link>
        <Link to="/events?category=concert">Concerts</Link>
        <Link to="/events?category=comedy">Comedy</Link>
        <Link to="/events?category=sports">Sports</Link>
        <Link to="/events?category=theatre">Theatre</Link>
        <Link to="/events?category=festival">Festivals</Link>
      </div>
      <div>
        <strong>Account</strong>
        <Link to="/bookings">My Bookings</Link>
        <Link to="/profile">My Profile</Link>
        <Link to="/payments">Payment History</Link>
        <Link to="/login">Sign In</Link>
        <Link to="/register">Register</Link>
      </div>
      <div>
        <strong>About</strong>
        <Link to="/events">All Events</Link>
        <Link to="/admin">Admin Dashboard</Link>
      </div>
      <p className="footer-copyright">
        © 2026 EventHub · Built with Django REST Framework &amp; React ·
        Demo project only
      </p>
    </footer>
  )
}
