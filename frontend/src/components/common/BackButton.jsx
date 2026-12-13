import { ArrowLeft, Home } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

export default function BackButton({
  fallbackTo = '/',
  label = 'Back',
  variant = 'light',
  showHome = true,
  className = '',
}) {
  const navigate = useNavigate()

  const handleBack = () => {
    const historyIdx = window.history.state?.idx
    const canGoBackInRouter =
      typeof historyIdx === 'number'
        ? historyIdx > 0
        : window.history.length > 1
    if (canGoBackInRouter) {
      navigate(-1)
      return
    }
    navigate(fallbackTo)
  }

  return (
    <nav
      className={['page-back-bar', `page-back-bar-${variant}`, className]
        .filter(Boolean)
        .join(' ')}
      aria-label="Page navigation"
    >
      <button type="button" className="page-back-btn" onClick={handleBack}>
        <ArrowLeft size={16} />
        <span>{label}</span>
      </button>
      {showHome && (
        <Link className="page-home-link" to="/">
          <Home size={15} />
          <span>Home</span>
        </Link>
      )}
    </nav>
  )
}
