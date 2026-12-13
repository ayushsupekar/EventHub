import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Ticket,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import BrandLogo from '../components/common/BrandLogo'

const CATEGORY_FALLBACKS = {
  movie:
    'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400&q=80',
  concert:
    'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=400&q=80',
  comedy:
    'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=400&q=80',
  sports:
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=400&q=80',
  conference:
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&q=80',
  workshop:
    'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400&q=80',
  theatre:
    'https://images.unsplash.com/photo-1503095396549-807759245b35?w=400&q=80',
  festival:
    'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=400&q=80',
  other: 'https://images.unsplash.com/photo-1556761175-4b46a572b786?w=400&q=80',
}

export default function PaymentSuccessPage() {
  const state = useLocation().state
  const payment = state?.payment
  const event = state?.event
  const tickets = payment?.booking?.tickets ?? state?.tickets ?? 1
  const seats = payment?.booking?.seat_numbers?.length
    ? payment.booking.seat_numbers
    : state?.selectedSeats || []
  const poster =
    event?.poster_url ||
    event?.banner_url ||
    CATEGORY_FALLBACKS[event?.category] ||
    CATEGORY_FALLBACKS.other

  return (
    <div className="checkout-page">
      <header className="checkout-header">
        <div className="checkout-header-inner">
          <Link to="/" className="checkout-back-btn">
            <ArrowLeft size={16} />
            <span className="checkout-back-label">Back to Home</span>
          </Link>
          <span className="checkout-brand">
            <BrandLogo variant="light" />
          </span>
          <span className="checkout-demo-badge">
            <Lock size={13} />
            Demo Checkout
          </span>
        </div>

        <nav className="checkout-progress" aria-label="Checkout progress">
          <div className="checkout-step done">
            <span className="checkout-step-dot">
              <CheckCircle2 size={14} />
            </span>
            <span className="checkout-step-label">Tickets</span>
          </div>
          <span className="checkout-step-line done" aria-hidden="true" />
          <div className="checkout-step done">
            <span className="checkout-step-dot">
              <CheckCircle2 size={14} />
            </span>
            <span className="checkout-step-label">Payment</span>
          </div>
          <span className="checkout-step-line done" aria-hidden="true" />
          <div className="checkout-step active" aria-current="step">
            <span className="checkout-step-dot">
              <CheckCircle2 size={14} />
            </span>
            <span className="checkout-step-label">Confirmation</span>
          </div>
        </nav>
      </header>

      <main className="payment-result-page">
        <div className="payment-result-container">
          <div className="payment-result-hero">
            <div className="payment-success-badge" aria-hidden="true">
              <CheckCircle2 size={42} />
            </div>
            <p
              className="eyebrow"
              style={{ margin: 0, color: '#15803d', letterSpacing: '1px' }}
            >
              Simulated Payment Complete
            </p>
            <h1
              style={{
                margin: 0,
                fontSize: '32px',
                fontWeight: 800,
                color: '#141414',
              }}
            >
              Booking Confirmed
            </h1>
            <p style={{ margin: 0, color: '#64748b', fontSize: '15px' }}>
              Your simulated booking and payment receipt have been recorded.
            </p>
          </div>

          {payment && event ? (
            <section className="payment-result-card">
              <div className="checkout-summary-poster">
                <img
                  src={poster}
                  alt={event.name}
                  onError={(e) => {
                    e.currentTarget.src = CATEGORY_FALLBACKS.other
                  }}
                />
                <div className="checkout-summary-poster-overlay" />
                <div className="checkout-summary-poster-title">
                  <span>{event.category}</span>
                  <h2>{event.name}</h2>
                </div>
              </div>

              <div className="checkout-summary-body">
                <div className="checkout-event-meta">
                  <p>
                    <MapPin size={14} color="#e50914" />
                    {event.venue}
                    {event.city ? `, ${event.city}` : ''}
                  </p>
                  <p>
                    <CalendarDays size={14} color="#e50914" />
                    {new Date(event.date_time).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                  <p>
                    <Ticket size={14} color="#e50914" />
                    {tickets} ticket{tickets > 1 ? 's' : ''}
                    {seats.length > 0 && <> · Seats: {seats.join(', ')}</>}
                  </p>
                </div>

                <div className="checkout-price-rows">
                  <div className="checkout-price-row">
                    <span>Booking ID</span>
                    <strong>#{payment.booking?.id}</strong>
                  </div>
                  <div className="checkout-price-row">
                    <span>Transaction ID</span>
                    <strong style={{ wordBreak: 'break-all' }}>
                      {payment.transaction_id}
                    </strong>
                  </div>
                  <div className="checkout-price-row">
                    <span>Payment Method</span>
                    <strong>
                      {payment.payment_method?.replace(/_/g, ' ')}
                    </strong>
                  </div>
                  <div className="checkout-price-row">
                    <span>Ticket Quantity</span>
                    <strong>{tickets}</strong>
                  </div>
                  <div className="checkout-price-row">
                    <span>Amount Paid</span>
                    <strong style={{ fontSize: '17px', color: '#141414' }}>
                      ₹{payment.amount}
                    </strong>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '16px',
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    fontSize: '13px',
                    color: '#15803d',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontWeight: 500,
                  }}
                >
                  <CreditCard size={15} />
                  <span>
                    This is a simulated booking and payment. No real money was
                    charged.
                  </span>
                </div>
              </div>
            </section>
          ) : (
            <section
              className="payment-result-card"
              style={{ padding: '24px', textAlign: 'center' }}
            >
              <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>
                This is a simulated booking confirmation page. Open your
                bookings to view full ticket details.
              </p>
            </section>
          )}

          <div className="payment-result-actions">
            <Link className="payment-primary-link" to="/bookings">
              View My Bookings
            </Link>
            <Link className="payment-secondary-link" to="/">
              Continue Exploring
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
