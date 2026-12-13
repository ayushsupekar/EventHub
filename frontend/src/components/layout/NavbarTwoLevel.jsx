import { useState } from 'react'
import { MapPin, Menu, Search, UserRound, X } from 'lucide-react'
import {
  NavLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useCity } from '../../hooks/useCity'
import BrandLogo from '../common/BrandLogo'
import CitySelectionModal from '../location/CitySelectionModal'

const NAV_ITEMS = [
  { label: 'Home', path: '/', exact: true },
  { label: 'All Events', path: '/events', category: null },
  { label: 'Movies', path: '/movies', category: null, exact: false },
  { label: 'Concerts', path: '/events?category=concert', category: 'concert' },
  { label: 'Comedy', path: '/comedy', category: 'comedy' },
  { label: 'Sports', path: '/events?category=sports', category: 'sports' },
  { label: 'Theatre', path: '/events?category=theatre', category: 'theatre' },
  {
    label: 'Festivals',
    path: '/events?category=festival',
    category: 'festival',
  },
  {
    label: 'Workshops',
    path: '/events?category=workshop',
    category: 'workshop',
  },
  {
    label: 'Conferences',
    path: '/events?category=conference',
    category: 'conference',
  },
]

export default function NavbarTwoLevel() {
  const { user, logout } = useAuth()
  const { city } = useCity()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [cityOpen, setCityOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [search, setSearch] = useState('')

  const currentCategory = searchParams.get('category') || null
  const isEventsPath = location.pathname === '/events'

  const isActive = (item) => {
    if (item.exact) return location.pathname === '/'
    if (item.path === '/movies') return location.pathname.startsWith('/movies')
    if (item.path === '/comedy')
      return (
        location.pathname.startsWith('/comedy') ||
        location.pathname.startsWith('/artists')
      )
    if (item.category) return isEventsPath && currentCategory === item.category
    if (item.category === null && item.path === '/events')
      return isEventsPath && !currentCategory
    return false
  }

  const submitSearch = (e) => {
    e.preventDefault()
    navigate(`/events?search=${encodeURIComponent(search)}`)
  }

  return (
    <>
      <header className="two-level-nav">
        <div className="primary-nav">
          <NavLink className="brand" to="/" aria-label="EventHub">
            <BrandLogo variant="light" />
          </NavLink>
          <form className="global-search" onSubmit={submitSearch}>
            <Search size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for events, artists or venues"
            />
            <button type="submit">Search</button>
          </form>
          <button
            className="city-trigger"
            type="button"
            onClick={() => setCityOpen(true)}
          >
            <MapPin size={18} />
            <span>{city || 'All Cities'}</span>
          </button>
          {user ? (
            <div className="profile-menu-wrap">
              <button
                className="avatar-button"
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-label="Open profile menu"
              >
                <UserRound size={19} />
                <span>{user.first_name?.[0] || user.username?.[0] || 'U'}</span>
              </button>
              {profileOpen && (
                <div className="profile-dropdown">
                  <NavLink to="/profile" onClick={() => setProfileOpen(false)}>
                    My Profile
                  </NavLink>
                  <NavLink to="/bookings" onClick={() => setProfileOpen(false)}>
                    My Bookings
                  </NavLink>
                  <NavLink to="/payments" onClick={() => setProfileOpen(false)}>
                    Payment History
                  </NavLink>
                  {user.is_staff && (
                    <NavLink to="/admin" onClick={() => setProfileOpen(false)}>
                      Admin Dashboard
                    </NavLink>
                  )}
                  <button type="button" onClick={logout}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-actions">
              <NavLink to="/login">Sign In</NavLink>
              <NavLink className="register-link" to="/register">
                Register
              </NavLink>
            </div>
          )}
          <button
            className="mobile-menu-button"
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle mobile menu"
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>
        <nav className={`secondary-nav ${mobileOpen ? 'open' : ''}`}>
          {NAV_ITEMS.map((item) => (
            <a
              key={item.label}
              href={item.path}
              className={isActive(item) ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault()
                setMobileOpen(false)
                navigate(item.path)
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>
      <CitySelectionModal open={cityOpen} onClose={() => setCityOpen(false)} />
    </>
  )
}
