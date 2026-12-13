import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import BackButton from '../components/common/BackButton'
import BrandLogo from '../components/common/BrandLogo'
import { useAuth } from '../hooks/useAuth'

const usernamePattern = /^[a-z0-9_]{3,30}$/

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [payload, setPayload] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    password: '',
    confirm_password: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  const update = (field) => (event) => {
    let value = event.target.value
    if (field === 'username')
      value = value.toLowerCase().replace(/[^a-z0-9_]/g, '')
    setPayload({ ...payload, [field]: value })
  }

  const usernameValid = usernamePattern.test(payload.username)
  const passwordsMatch =
    payload.password.length > 0 && payload.password === payload.confirm_password
  const formValid =
    payload.first_name.trim() &&
    payload.last_name.trim() &&
    payload.email.trim() &&
    usernameValid &&
    passwordsMatch

  const submit = async (event) => {
    event.preventDefault()
    if (!formValid) return
    setLoading(true)
    try {
      await register(payload)
      toast.success('Account created')
      navigate('/login')
    } catch (error) {
      const err = error.response?.data?.error
      const details = err?.details
      if (details && typeof details === 'object') {
        const normalized = {}
        for (const [key, val] of Object.entries(details)) {
          normalized[key] = Array.isArray(val) ? val[0] : val
        }
        setFieldErrors(normalized)
        const first = Object.values(normalized).find(Boolean)
        toast.error(first || err?.message || 'Registration failed')
      } else {
        toast.error(err?.message || 'Registration failed')
      }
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
        <form className="auth-form enhanced-auth-form" onSubmit={submit}>
          <p className="eyebrow">Join EventHub</p>
          <h1>Create your account</h1>
          <p className="auth-support">
            Your next great experience starts here.
          </p>
          <div className="auth-name-grid">
            <label>
              First name*
              <input
                value={payload.first_name}
                onChange={update('first_name')}
                required
              />
            </label>
            <label>
              Last name*
              <input
                value={payload.last_name}
                onChange={update('last_name')}
                required
              />
            </label>
          </div>
          <label>
            Username*
            <input
              value={payload.username}
              onChange={(e) => { update('username')(e); setFieldErrors((f) => ({ ...f, username: '' })) }}
              required
              maxLength={30}
              aria-invalid={(payload.username.length > 0 && !usernameValid) || !!fieldErrors.username}
            />
            {fieldErrors.username ? (
              <small className="field-error">{fieldErrors.username}</small>
            ) : (
              <small className={payload.username && usernameValid ? 'field-valid' : 'field-hint'}>
                Use 3-30 characters containing lowercase letters, numbers and underscores only.
              </small>
            )}
          </label>
          <label>
            Email address*
            <input
              type="email"
              value={payload.email}
              onChange={(e) => { update('email')(e); setFieldErrors((f) => ({ ...f, email: '' })) }}
              required
              aria-invalid={!!fieldErrors.email}
            />
            {fieldErrors.email && (
              <small className="field-error">{fieldErrors.email}</small>
            )}
          </label>
          <label>
            Password*
            <span className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                value={payload.password}
                onChange={update('password')}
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
            <small className="field-hint">
              Use a strong password with uppercase, lowercase, number and
              symbol.
            </small>
          </label>
          <label>
            Confirm password*
            <input
              type={showPassword ? 'text' : 'password'}
              value={payload.confirm_password}
              onChange={update('confirm_password')}
              required
            />
            <small
              className={
                payload.confirm_password && !passwordsMatch
                  ? 'field-error'
                  : 'field-hint'
              }
            >
              {payload.confirm_password && !passwordsMatch
                ? 'Passwords do not match.'
                : 'Re-enter the same password.'}
            </small>
          </label>
          <button
            className="primary-button full-width"
            type="submit"
            disabled={!formValid || loading}
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
          <p>
            Already have an account? <Link to="/login">Sign In</Link>
          </p>
        </form>
      </section>
    </main>
  )
}
