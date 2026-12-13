import { NavLink } from 'react-router-dom'
import { CalendarDays, LogOut, Ticket } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import BrandLogo from '../common/BrandLogo'

export default function Navbar() {
  const { user, logout } = useAuth()

  return (
    <nav className="navbar">
      <NavLink className="brand" to="/" aria-label="EventHub">
        <BrandLogo variant="light" />
      </NavLink>
      {user && (
        <div className="nav-links">
          <NavLink to="/">
            <CalendarDays size={17} />
            Explore
          </NavLink>
          <NavLink to="/bookings">
            <Ticket size={17} />
            My Bookings
          </NavLink>
          <NavLink to="/payments">Payment History</NavLink>
          {user.is_staff && <NavLink to="/admin">Admin</NavLink>}
          <button className="nav-user" type="button" onClick={logout}>
            <LogOut size={17} />
            Logout
          </button>
        </div>
      )}
    </nav>
  )
}
