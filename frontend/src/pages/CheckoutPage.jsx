import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../services/api'
import Navbar from '../components/layout/Navbar'

const methods = ['UPI', 'CREDIT_CARD', 'DEBIT_CARD', 'NET_BANKING', 'WALLET']

export default function CheckoutPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const event = location.state?.event
  const tickets = location.state?.tickets || 1
  const [method, setMethod] = useState('UPI')
  const [simulation, setSimulation] = useState('SUCCESS')
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (!event) navigate('/')
  }, [event, navigate])

  if (!event) return null

  const total = (Number(event.ticket_price) * tickets).toFixed(2)

  const pay = async () => {
    setProcessing(true)
    const idempotencyKey = crypto.randomUUID()
    try {
      const response = await api.post(
        '/payments/checkout',
        {
          event_id: event.id,
          tickets,
          payment_method: method,
          simulation_result: simulation,
        },
        { headers: { 'Idempotency-Key': idempotencyKey } },
      )
      navigate('/payment/success', {
        state: { payment: response.data, event, tickets },
      })
    } catch (error) {
      navigate('/payment/failure', {
        state: {
          message:
            error.response?.data?.error?.message || 'Mock payment failed',
          event,
        },
      })
      toast.error('Payment failed')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <>
      <Navbar />
      <main className="checkout-layout">
        <section className="checkout-methods">
          <p className="eyebrow">Secure demo checkout</p>
          <h1>Payment Method</h1>
          <div className="demo-notice">
            Demo Payment Mode - No real money will be deducted.
          </div>
          <div className="payment-methods">
            {methods.map((item) => (
              <button
                type="button"
                className={method === item ? 'active' : ''}
                key={item}
                onClick={() => setMethod(item)}
              >
                {item.replace('_', ' ')}
              </button>
            ))}
          </div>
          <fieldset className="simulation-controls">
            <legend>Simulation</legend>
            <label>
              <input
                type="radio"
                name="simulation"
                value="SUCCESS"
                checked={simulation === 'SUCCESS'}
                onChange={() => setSimulation('SUCCESS')}
              />{' '}
              Successful Payment
            </label>
            <label>
              <input
                type="radio"
                name="simulation"
                value="FAILED"
                checked={simulation === 'FAILED'}
                onChange={() => setSimulation('FAILED')}
              />{' '}
              Failed Payment
            </label>
          </fieldset>
          <button
            className="primary-button full-width"
            type="button"
            onClick={pay}
            disabled={processing}
          >
            {processing ? 'Processing...' : `Pay ₹${total}`}
          </button>
        </section>
        <aside className="checkout-summary">
          <p className="eyebrow">Order summary</p>
          <h2>{event.name}</h2>
          <p>{event.venue}</p>
          <p>{new Date(event.date_time).toLocaleString()}</p>
          <dl>
            <div>
              <dt>Tickets</dt>
              <dd>{tickets}</dd>
            </div>
            <div>
              <dt>Price per ticket</dt>
              <dd>₹{event.ticket_price}</dd>
            </div>
            <div>
              <dt>Booking fee</dt>
              <dd>₹0.00</dd>
            </div>
            <div className="summary-total">
              <dt>Total payable</dt>
              <dd>₹{total}</dd>
            </div>
          </dl>
        </aside>
      </main>
    </>
  )
}
