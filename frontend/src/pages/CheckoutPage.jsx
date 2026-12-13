import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Info,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Ticket,
  Wallet,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import BrandLogo from '../components/common/BrandLogo'
import api from '../services/api'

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

const UPI_APPS = [
  { id: 'Google Pay', color: '#2563eb' },
  { id: 'PhonePe', color: '#7c3aed' },
  { id: 'Paytm', color: '#0284c7' },
  { id: 'BHIM', color: '#16a34a' },
]

const POPULAR_BANKS = ['SBI', 'HDFC Bank', 'ICICI Bank', 'Axis Bank']
const ALL_BANKS = [
  'SBI',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Bank of Baroda',
  'Canara Bank',
]

const WALLETS = ['Paytm', 'Amazon Pay', 'Mobikwik', 'Freecharge']

const CARD_NETWORKS = ['VISA', 'Mastercard', 'RuPay']

function formatMoney(amount) {
  const value = Number(amount)
  if (!Number.isFinite(value)) return '₹0'
  return `₹${value % 1 === 0 ? value.toLocaleString('en-IN') : value.toFixed(2)}`
}

function formatDate(dt) {
  return new Date(dt).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatTime(dt) {
  return new Date(dt).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function createIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function SimulatedCardPreview({ variant, number, expiry, holder, network }) {
  return (
    <div className={`simulated-card-preview ${variant}`}>
      <div className="card-preview-top">
        <span className="card-preview-chip" aria-hidden="true" />
        <span className="card-preview-tag">Demo {variant} card</span>
      </div>
      <p className="card-preview-number">{number}</p>
      <div className="card-preview-bottom">
        <div>
          <span className="card-preview-label">Card Holder</span>
          <span className="card-preview-value">{holder}</span>
        </div>
        <div>
          <span className="card-preview-label">Expires</span>
          <span className="card-preview-value">{expiry}</span>
        </div>
        <div>
          <span className="card-preview-label">Network</span>
          <span className="card-preview-value">{network}</span>
        </div>
      </div>
    </div>
  )
}

function PaymentAccordion({
  id,
  label,
  sub,
  icon: Icon,
  active,
  onSelect,
  children,
}) {
  const isActive = active === id
  return (
    <div className={`payment-accordion ${isActive ? 'active' : ''}`}>
      <button
        type="button"
        className="payment-accordion-trigger"
        aria-expanded={isActive}
        onClick={() => onSelect(id)}
      >
        <span className="payment-accordion-icon">
          <Icon size={20} />
        </span>
        <span className="payment-accordion-text">
          <span className="payment-accordion-title">{label}</span>
          <span className="payment-accordion-sub">{sub}</span>
        </span>
        <span className="payment-accordion-radio" aria-hidden="true">
          {isActive && <span className="payment-accordion-radio-dot" />}
        </span>
      </button>
      <div className="payment-accordion-body">
        <div className="payment-accordion-inner">
          <div className="payment-accordion-content">{children}</div>
        </div>
      </div>
    </div>
  )
}

export default function CheckoutPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const event = location.state?.event
  const tickets = location.state?.tickets || 1
  const selectedSeats = location.state?.selectedSeats || []
  const initialMethod = location.state?.preferredMethod || 'UPI'

  const [method, setMethod] = useState(initialMethod)
  const [upiApp, setUpiApp] = useState('Google Pay')
  const [bank, setBank] = useState('HDFC Bank')
  const [wallet, setWallet] = useState('Paytm')
  const [simulation, setSimulation] = useState('SUCCESS')
  const [demoOpen, setDemoOpen] = useState(false)
  const [processing, setProcessing] = useState(false)
  const submittingRef = useRef(false)

  useEffect(() => {
    if (!event) {
      navigate('/')
    }
  }, [event, navigate])

  if (!event) return null

  const pricePerTicket = Number(event.ticket_price)
  const subtotal = pricePerTicket * tickets
  const total = subtotal

  const handleBack = () => {
    navigate(`/events/${event.id}`)
  }

  const pay = async () => {
    if (submittingRef.current || processing) return
    submittingRef.current = true
    setProcessing(true)

    const idempotencyKey = createIdempotencyKey()
    try {
      const response = await api.post(
        '/payments/checkout',
        {
          event_id: event.id,
          tickets,
          ...(selectedSeats.length === tickets && selectedSeats.length > 0
            ? { seat_numbers: selectedSeats }
            : {}),
          payment_method: method,
          simulation_result: simulation,
        },
        { headers: { 'Idempotency-Key': idempotencyKey } },
      )
      navigate('/payment/success', {
        state: { payment: response.data, event, tickets, selectedSeats },
      })
    } catch (error) {
      const message = error.response
        ? error.response.data?.error?.message || 'Mock payment failed.'
        : 'Unable to reach the payment server. Please try again.'
      toast.error(message)
      navigate('/payment/failure', {
        state: {
          message,
          event,
          tickets,
          selectedSeats,
          payment_method: method,
        },
      })
    } finally {
      submittingRef.current = false
      setProcessing(false)
    }
  }

  const poster =
    event.poster_url ||
    event.banner_url ||
    CATEGORY_FALLBACKS[event.category] ||
    CATEGORY_FALLBACKS.other

  return (
    <div className="checkout-page">
      <header className="checkout-header">
        <div className="checkout-header-inner">
          <button
            type="button"
            className="checkout-back-btn"
            onClick={handleBack}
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

        <nav className="checkout-progress" aria-label="Checkout progress">
          <div className="checkout-step done">
            <span className="checkout-step-dot">
              <CheckCircle2 size={14} />
            </span>
            <span className="checkout-step-label">Tickets</span>
          </div>
          <span className="checkout-step-line done" aria-hidden="true" />
          <div className="checkout-step active" aria-current="step">
            <span className="checkout-step-dot">2</span>
            <span className="checkout-step-label">Payment</span>
          </div>
          <span className="checkout-step-line" aria-hidden="true" />
          <div className="checkout-step">
            <span className="checkout-step-dot">3</span>
            <span className="checkout-step-label">Confirmation</span>
          </div>
        </nav>
      </header>

      <main className="checkout-main">
        <section className="checkout-methods-col" aria-label="Payment methods">
          <div className="checkout-section-header">
            <h1>Choose Payment Method</h1>
          </div>

          <div className="checkout-demo-banner" role="note">
            <ShieldCheck size={16} />
            <span>
              Demo payment mode active — fictional inputs only, no real funds
              are processed.
            </span>
          </div>

          <PaymentAccordion
            id="UPI"
            label="UPI"
            sub="Google Pay · PhonePe · Paytm · BHIM"
            icon={Smartphone}
            active={method}
            onSelect={setMethod}
          >
            <div className="upi-app-row" role="group" aria-label="UPI apps">
              {UPI_APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  className={`upi-app-pill ${upiApp === app.id ? 'selected' : ''}`}
                  onClick={() => setUpiApp(app.id)}
                >
                  <span
                    className="upi-app-dot"
                    style={{ background: app.color }}
                    aria-hidden="true"
                  />
                  {app.id}
                </button>
              ))}
            </div>
            <div>
              <label className="checkout-field-label" htmlFor="demo-upi-id">
                Demo UPI ID ({upiApp})
              </label>
              <input
                id="demo-upi-id"
                readOnly
                value="demo@upi"
                className="checkout-input"
                aria-label="Demo UPI ID"
              />
            </div>
            <p className="checkout-note">
              Fictional UPI handle for simulated checkout — no real UPI app will
              be launched.
            </p>
          </PaymentAccordion>

          <PaymentAccordion
            id="CREDIT_CARD"
            label="Credit Card"
            sub="Visa · Mastercard · RuPay"
            icon={CreditCard}
            active={method}
            onSelect={setMethod}
          >
            <div className="card-network-row">
              <span className="checkout-note">
                Supported demo card networks
              </span>
              <div className="card-network-badges">
                {CARD_NETWORKS.map((net) => (
                  <span key={net} className="network-badge">
                    {net}
                  </span>
                ))}
              </div>
            </div>
            <SimulatedCardPreview
              variant="credit"
              number="4111 •••• •••• 1111"
              expiry="12 / 28"
              holder="DEMO USER"
              network="VISA"
            />
            <div>
              <label className="checkout-field-label" htmlFor="credit-number">
                Card Number
              </label>
              <input
                id="credit-number"
                readOnly
                value="4111 1111 1111 1111"
                className="checkout-input"
              />
            </div>
            <div className="card-fields-grid">
              <div>
                <label className="checkout-field-label" htmlFor="credit-expiry">
                  Expiry Date
                </label>
                <input
                  id="credit-expiry"
                  readOnly
                  value="12 / 28"
                  className="checkout-input"
                />
              </div>
              <div>
                <label className="checkout-field-label" htmlFor="credit-cvv">
                  CVV
                </label>
                <input
                  id="credit-cvv"
                  readOnly
                  value="•••"
                  className="checkout-input"
                />
              </div>
            </div>
            <div>
              <label className="checkout-field-label" htmlFor="credit-holder">
                Name on Card
              </label>
              <input
                id="credit-holder"
                readOnly
                value="DEMO USER"
                className="checkout-input"
              />
            </div>
            <p className="checkout-note">
              Simulated card preview with fictional placeholders — real card
              details are never requested or stored.
            </p>
          </PaymentAccordion>

          <PaymentAccordion
            id="DEBIT_CARD"
            label="Debit Card"
            sub="Visa · Mastercard · RuPay"
            icon={CreditCard}
            active={method}
            onSelect={setMethod}
          >
            <div className="card-network-row">
              <span className="checkout-note">
                Supported demo card networks
              </span>
              <div className="card-network-badges">
                {CARD_NETWORKS.map((net) => (
                  <span key={net} className="network-badge">
                    {net}
                  </span>
                ))}
              </div>
            </div>
            <SimulatedCardPreview
              variant="debit"
              number="5200 •••• •••• 8210"
              expiry="08 / 27"
              holder="DEMO USER"
              network="Mastercard"
            />
            <div>
              <label className="checkout-field-label" htmlFor="debit-number">
                Card Number
              </label>
              <input
                id="debit-number"
                readOnly
                value="5200 8282 8282 8210"
                className="checkout-input"
              />
            </div>
            <div className="card-fields-grid">
              <div>
                <label className="checkout-field-label" htmlFor="debit-expiry">
                  Expiry Date
                </label>
                <input
                  id="debit-expiry"
                  readOnly
                  value="08 / 27"
                  className="checkout-input"
                />
              </div>
              <div>
                <label className="checkout-field-label" htmlFor="debit-cvv">
                  CVV
                </label>
                <input
                  id="debit-cvv"
                  readOnly
                  value="•••"
                  className="checkout-input"
                />
              </div>
            </div>
            <p className="checkout-note">
              Simulated card preview with fictional placeholders — real card
              details are never requested or stored.
            </p>
          </PaymentAccordion>

          <PaymentAccordion
            id="NET_BANKING"
            label="Net Banking"
            sub="SBI · HDFC · ICICI · Axis · All major banks"
            icon={Building2}
            active={method}
            onSelect={setMethod}
          >
            <div className="bank-quick-grid">
              {POPULAR_BANKS.map((popular) => (
                <button
                  key={popular}
                  type="button"
                  className={`bank-quick-btn ${bank === popular ? 'selected' : ''}`}
                  onClick={() => setBank(popular)}
                >
                  {popular}
                </button>
              ))}
            </div>
            <div>
              <label className="checkout-field-label" htmlFor="bank-select">
                Select Your Bank
              </label>
              <select
                id="bank-select"
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="checkout-input"
              >
                {ALL_BANKS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <p className="checkout-note">
              Simulated bank selection only ({bank}) — no bank portal redirect
              or login occurs.
            </p>
          </PaymentAccordion>

          <PaymentAccordion
            id="WALLET"
            label="Wallets"
            sub="Paytm · Amazon Pay · Mobikwik · Freecharge"
            icon={Wallet}
            active={method}
            onSelect={setMethod}
          >
            <div className="wallet-grid">
              {WALLETS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`wallet-option ${wallet === item ? 'selected' : ''}`}
                  onClick={() => setWallet(item)}
                >
                  <span>{item}</span>
                  {wallet === item && <CheckCircle2 size={16} />}
                </button>
              ))}
            </div>
            <p className="checkout-note">
              Demo wallet ({wallet}) — no real wallet balance will be deducted.
            </p>
          </PaymentAccordion>

          <div className="demo-settings-card">
            <button
              type="button"
              className="demo-settings-trigger"
              aria-expanded={demoOpen}
              onClick={() => setDemoOpen((open) => !open)}
            >
              <span className="demo-settings-icon">
                <SlidersHorizontal size={17} />
              </span>
              <span className="payment-accordion-text">
                <span className="payment-accordion-title">
                  Demo Payment Settings
                </span>
                <span className="payment-accordion-sub">
                  Outcome:{' '}
                  {simulation === 'SUCCESS'
                    ? 'Successful Payment'
                    : 'Failed Payment'}
                </span>
              </span>
              {demoOpen ? (
                <ChevronUp size={18} color="#64748b" />
              ) : (
                <ChevronDown size={18} color="#64748b" />
              )}
            </button>

            {demoOpen && (
              <div
                className="demo-settings-body"
                role="radiogroup"
                aria-label="Simulated payment outcome"
              >
                <p className="checkout-note">
                  Choose the simulated backend gateway outcome for this demo
                  checkout:
                </p>
                <button
                  type="button"
                  role="radio"
                  aria-checked={simulation === 'SUCCESS'}
                  className={`simulation-option ${simulation === 'SUCCESS' ? 'selected-success' : ''}`}
                  onClick={() => setSimulation('SUCCESS')}
                >
                  <CheckCircle2
                    size={18}
                    color={simulation === 'SUCCESS' ? '#15803d' : '#64748b'}
                  />
                  <span>
                    <strong
                      style={{
                        display: 'block',
                        fontSize: '14px',
                        color: '#141414',
                      }}
                    >
                      Successful Payment
                    </strong>
                    <span className="checkout-note">
                      Confirms booking and records a simulated transaction.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={simulation === 'FAILED'}
                  className={`simulation-option ${simulation === 'FAILED' ? 'selected-failed' : ''}`}
                  onClick={() => setSimulation('FAILED')}
                >
                  <XCircle
                    size={18}
                    color={simulation === 'FAILED' ? '#dc2626' : '#64748b'}
                  />
                  <span>
                    <strong
                      style={{
                        display: 'block',
                        fontSize: '14px',
                        color: '#141414',
                      }}
                    >
                      Failed Payment
                    </strong>
                    <span className="checkout-note">
                      Simulates payment decline without creating a booking or
                      deducting seats.
                    </span>
                  </span>
                </button>

                <p
                  className="checkout-note"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Info size={14} />
                  Demo payment simulation only — no real transactions are
                  supported.
                </p>
              </div>
            )}
          </div>
        </section>

        <aside className="checkout-summary-col" aria-label="Order summary">
          <div className="checkout-summary-card">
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
                  {formatDate(event.date_time)} · {formatTime(event.date_time)}
                </p>
                <p>
                  <Ticket size={14} color="#e50914" />
                  {tickets} ticket{tickets > 1 ? 's' : ''}
                  {selectedSeats.length > 0 && (
                    <> · Seats: {selectedSeats.join(', ')}</>
                  )}
                </p>
              </div>

              <div className="checkout-price-rows">
                <div className="checkout-price-row">
                  <span>Price per ticket</span>
                  <strong>{formatMoney(pricePerTicket)}</strong>
                </div>
                <div className="checkout-price-row">
                  <span>Ticket quantity</span>
                  <strong>{tickets}</strong>
                </div>
                <div className="checkout-price-row">
                  <span>Subtotal</span>
                  <strong>{formatMoney(subtotal)}</strong>
                </div>
                <div className="checkout-price-row">
                  <span>Booking fee</span>
                  <strong style={{ color: '#15803d' }}>Free</strong>
                </div>
              </div>

              <div className="checkout-total-row">
                <span>Total payable</span>
                <strong className="checkout-total-amount">
                  {formatMoney(total)}
                </strong>
              </div>

              <button
                type="button"
                className="checkout-pay-btn"
                onClick={pay}
                disabled={processing}
              >
                {processing ? (
                  <>
                    <Loader2 size={18} className="checkout-spinner" />
                    Processing your payment...
                  </>
                ) : (
                  <>
                    <Lock size={16} />
                    Pay {formatMoney(total)}
                  </>
                )}
              </button>

              <p className="checkout-security-note">
                <Lock size={12} />
                Demo payment — No real money will be deducted.
              </p>
            </div>
          </div>
        </aside>
      </main>
    </div>
  )
}
