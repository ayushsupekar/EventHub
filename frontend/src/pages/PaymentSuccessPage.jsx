import { CheckCircle2 } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'

export default function PaymentSuccessPage() {
  const state = useLocation().state
  const payment = state?.payment

  return (
    <>
      <Navbar />
      <main className="simple-state payment-state">
        <CheckCircle2 size={64} />
        <p className="eyebrow">Simulated payment</p>
        <h1>Payment Successful</h1>
        {payment && (
          <>
            <p>Booking #{payment.booking.id} is confirmed.</p>
            <p>Mock transaction: {payment.transaction_id}</p>
            <p>
              Amount: ₹{payment.amount} · {payment.payment_method}
            </p>
            <p>Event: {state.event.name}</p>
            <div className="state-actions">
              <Link className="primary-button" to="/bookings">
                View My Bookings
              </Link>
              <Link className="secondary-button" to="/">
                Continue Exploring
              </Link>
            </div>
          </>
        )}
      </main>
    </>
  )
}
