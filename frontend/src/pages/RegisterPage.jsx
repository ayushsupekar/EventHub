import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [payload, setPayload] = useState({
    username: '',
    email: '',
    password: '',
    confirm_password: '',
  })
  const [loading, setLoading] = useState(false)

  const update = (field) => (event) =>
    setPayload({ ...payload, [field]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      await register(payload)
      toast.success('Account created')
      navigate('/login')
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-art">
        <p className="brand">
          <span>Event</span>Hub
        </p>
        <h1>Experiences worth remembering.</h1>
        <p>Discover. Book. Experience.</p>
      </section>
      <section className="auth-form-panel">
        <form className="auth-form" onSubmit={submit}>
          <p className="eyebrow">Join EventHub</p>
          <h1>Create account</h1>
          <label>
            Username
            <input
              value={payload.username}
              onChange={update('username')}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={payload.email}
              onChange={update('email')}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={payload.password}
              onChange={update('password')}
              required
            />
          </label>
          <label>
            Confirm password
            <input
              type="password"
              value={payload.confirm_password}
              onChange={update('confirm_password')}
              required
            />
          </label>
          <button
            className="primary-button full-width"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Create Account'}
          </button>
          <p>
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </section>
    </main>
  )
}
