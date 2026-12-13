import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import api from '../services/api'
import BackButton from '../components/common/BackButton'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'

export default function ProfilePage() {
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    preferred_city: '',
  })

  const loadProfile = async () => {
    try {
      const response = await api.get('/auth/me')
      setProfile(response.data)
      setForm({
        first_name: response.data.first_name || '',
        last_name: response.data.last_name || '',
        email: response.data.email || '',
        preferred_city: response.data.preferred_city || '',
      })
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message || 'Unable to load profile',
      )
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => loadProfile(), 0)
    return () => window.clearTimeout(timer)
  }, [])

  const save = async (event) => {
    event.preventDefault()
    try {
      const response = await api.patch('/auth/me', form)
      setProfile(response.data)
      setEditing(false)
      toast.success('Profile updated')
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message || 'Profile update failed',
      )
    }
  }

  if (!profile)
    return (
      <>
        <NavbarTwoLevel />
        <main className="simple-state">Loading profile...</main>
      </>
    )
  const initials =
    `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`.toUpperCase() ||
    profile.username?.[0]?.toUpperCase()

  return (
    <>
      <NavbarTwoLevel />
      <main className="profile-page">
        <BackButton fallbackTo="/" className="page-back-bar-spacer" />
        <section className="profile-header">
          <div className="profile-avatar">{initials}</div>
          <div>
            <p className="eyebrow">My account</p>
            <h1>
              {profile.first_name || profile.last_name
                ? `${profile.first_name} ${profile.last_name}`.trim()
                : profile.username}
            </h1>
            <p>
              @{profile.username} ·{' '}
              {profile.preferred_city || 'No preferred city'}
            </p>
          </div>
          <button
            className="primary-button"
            type="button"
            onClick={() => setEditing(!editing)}
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </section>
        <section className="profile-stat-grid">
          <Link to="/bookings">
            <strong>{profile.booking_statistics.total}</strong>
            <span>Total bookings</span>
          </Link>
          <Link to="/bookings">
            <strong>{profile.booking_statistics.confirmed}</strong>
            <span>Confirmed</span>
          </Link>
          <Link to="/bookings">
            <strong>{profile.booking_statistics.cancelled}</strong>
            <span>Cancelled</span>
          </Link>
        </section>
        <section className="profile-content">
          <aside className="profile-menu">
            <strong>Account</strong>
            <a href="#personal">Personal Information</a>
            <Link to="/bookings">My Bookings</Link>
            <Link to="/payments">Payment History</Link>
            <strong>Preferred City</strong>
            <span>{profile.preferred_city || 'All Cities'}</span>
          </aside>
          <div className="profile-information" id="personal">
            <h2>Personal information</h2>
            {editing ? (
              <form onSubmit={save}>
                <div className="profile-form-grid">
                  <label>
                    First name
                    <input
                      value={form.first_name}
                      onChange={(event) =>
                        setForm({ ...form, first_name: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Last name
                    <input
                      value={form.last_name}
                      onChange={(event) =>
                        setForm({ ...form, last_name: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Email address
                    <input
                      type="email"
                      value={form.email}
                      onChange={(event) =>
                        setForm({ ...form, email: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Preferred city
                    <input
                      value={form.preferred_city}
                      onChange={(event) =>
                        setForm({ ...form, preferred_city: event.target.value })
                      }
                    />
                  </label>
                </div>
                <button className="primary-button" type="submit">
                  Save Changes
                </button>
              </form>
            ) : (
              <dl>
                <div>
                  <dt>First name</dt>
                  <dd>{profile.first_name || 'Not set'}</dd>
                </div>
                <div>
                  <dt>Last name</dt>
                  <dd>{profile.last_name || 'Not set'}</dd>
                </div>
                <div>
                  <dt>Username</dt>
                  <dd>{profile.username}</dd>
                </div>
                <div>
                  <dt>Email address</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div>
                  <dt>Preferred city</dt>
                  <dd>{profile.preferred_city || 'All Cities'}</dd>
                </div>
              </dl>
            )}
          </div>
        </section>
      </main>
    </>
  )
}
