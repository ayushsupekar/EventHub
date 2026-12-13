import { ArrowLeft, CreditCard, Lock, RotateCcw, XCircle } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import BrandLogo from '../components/common/BrandLogo'

export default function PaymentFailurePage() {
  const state = useLocation().state
  const navigate = useNavigate()
  const event = state?.event
  const tickets = state?.tickets || 1
  const selectedSeats = state?.selectedSeats || []
  const preferredMethod = state?.payment_method

  const retryCheckout = (preserveMethod) => {
    if (!event) {
      navigate('/events')
      return
    }
    navigate('/checkout', {
      state: {
        event,
        tickets,
        selectedSeats,
        preferredMethod: preserveMethod ? preferredMethod : undefined,
      },
    })
  }

  return (
    <div className="checkout-page">
      <header className="checkout-header">
        <div className="checkout-header-inner">
          <button
            type="button"
            className="checkout-back-btn"
            onClick={() =>
              event ? navigate(`/events/${event.id}`) : navigate('/events')
            }
          >
            <ArrowLeft size={16} />
            <span className="checkout-back-label">Back to Event</span>
          </button>

          <span className="checkout-brand">
            <BrandLogo variant="light" />
          </span>

          <span className="checkout-demo-badge">
            <Lock size={13} />
            Demo Checkout
          </span>
        </div>
      </header>

      <main className="payment-result-page">
        <div className="payment-result-container">
          <div className="payment-result-hero">
            <div className="payment-failure-badge" aria-hidden="true">
              <XCircle size={42} />
            </div>
            <p className="eyebrow" style={{ margin: 0 }}>
              Demo Payment
            </p>
            <h1
              style={{
                margin: 0,
                fontSize: '32px',
                fontWeight: 800,
                color: '#141414',
              }}
            >
              Payment Unsuccessful
            </h1>
            <p
              style={{
                color: '#64748b',
                margin: '0 auto',
                maxWidth: '460px',
                fontSize: '15px',
              }}
            >
              {state?.message ||
                'Your simulated payment could not be completed.'}
            </p>
          </div>

          <section
            className="payment-result-card"
            style={{ padding: '20px 24px', display: 'grid', gap: '12px' }}
          >
            {event && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  paddingBottom: '12px',
                  borderBottom: '1px solid #e2e8f0',
                }}
              >
                <div>
                  <p
                    style={{
                      margin: 0,
                      fontWeight: 700,
                      color: '#141414',
                      fontSize: '15px',
                    }}
                  >
                    {event.name}
                  </p>
                  <p
                    style={{
                      margin: '2px 0 0',
                      color: '#64748b',
                      fontSize: '13px',
                    }}
                  >
                    {tickets} ticket{tickets > 1 ? 's' : ''} · {event.venue}
                  </p>
                </div>
                <strong style={{ color: '#dc2626', fontSize: '13px' }}>
                  Not Charged
                </strong>
              </div>
            )}

            <p style={{ margin: 0, color: '#64748b', fontSize: '13px' }}>
              No booking was created, no seats were deducted, and no real money
              was charged.
            </p>
          </section>

          <div className="payment-result-actions">
            <button
              type="button"
              className="payment-primary-link"
              onClick={() => retryCheckout(true)}
            >
              <RotateCcw size={16} />
              Try Again
            </button>
            <button
              type="button"
              className="payment-secondary-link"
              onClick={() => retryCheckout(false)}
            >
              <CreditCard size={16} />
              Change Payment Method
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
