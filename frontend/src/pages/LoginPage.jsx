import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import BackButton from '../components/common/BackButton'
import BrandLogo from '../components/common/BrandLogo'
import { useAuth } from '../hooks/useAuth'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [credentials, setCredentials] = useState({ username: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      await login(credentials)
      toast.success('Welcome back')
      navigate('/')
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-art">
        <BackButton fallbackTo="/" variant="dark" className="page-back-bar-spacer" />
        <Link className="brand" to="/" aria-label="EventHub">
          <BrandLogo variant="dark" />
        </Link>
        <h1>Experiences worth remembering.</h1>
        <p>Discover. Book. Experience.</p>
      </section>
      <section className="auth-form-panel">
        <form className="auth-form" onSubmit={submit}>
          <p className="eyebrow">Welcome back</p>
          <h1>Welcome back</h1>
          <p className="auth-support">
            Sign in to discover your next experience.
          </p>
          <label>
            Username
            <input
              value={credentials.username}
              onChange={(event) =>
                setCredentials({
                  ...credentials,
                  username: event.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9_]/g, ''),
                })
              }
              required
            />
          </label>
          <label>
            Password
            <span className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                value={credentials.password}
                onChange={(event) =>
                  setCredentials({
                    ...credentials,
                    password: event.target.value,
                  })
                }
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          <button
            className="primary-button full-width"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
          <p>
            New to EventHub? <Link to="/register">Create account</Link>
          </p>
        </form>
      </section>
    </main>
  )
}
