import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../services/api'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import BackButton from '../components/common/BackButton'
import Footer from '../components/layout/Footer'

export default function PaymentHistoryPage() {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      try {
        const response = await api.get('/payments/me')
        setPayments(response.data.results || [])
      } catch (error) {
        toast.error(
          error.response?.data?.error?.message || 'Unable to load payments',
        )
      } finally {
        setLoading(false)
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <>
      <NavbarTwoLevel />
      <main className="page-content">
        <BackButton fallbackTo="/" className="page-back-bar-spacer" />
        <h1>Payment History</h1>
        {loading ? (
          <p>Loading...</p>
        ) : payments.length === 0 ? (
          <div className="empty-state">No payment transactions yet.</div>
        ) : (
          <div className="booking-list">
            {payments.map((payment) => (
              <article className="booking-card" key={payment.id}>
                <div>
                  <p className="eyebrow">
                    Transaction {payment.transaction_id}
                  </p>
                  <h2>{payment.event_name}</h2>
                  <p>
                    ₹{payment.amount} · {payment.payment_method}
                  </p>
                  <p>{new Date(payment.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <span
                    className={`status status-${payment.payment_status.toLowerCase()}`}
                  >
                    {payment.payment_status}
                  </span>
                  {payment.refunded_at && (
                    <span>
                      Refunded {new Date(payment.refunded_at).toLocaleString()}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}
