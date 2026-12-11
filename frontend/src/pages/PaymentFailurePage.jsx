import { CircleX } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'

export default function PaymentFailurePage() {
  const state = useLocation().state

  return (
    <>
      <Navbar />
      <main className="simple-state payment-state">
        <CircleX size={64} />
        <p className="eyebrow">Simulated payment</p>
        <h1>Payment Failed</h1>
        <p>{state?.message || 'The mock payment was declined.'}</p>
        <p>No real money was deducted and no booking was confirmed.</p>
        <div className="state-actions">
          <Link className="primary-button" to="/">
            Back to Events
          </Link>
        </div>
      </main>
    </>
  )
}
