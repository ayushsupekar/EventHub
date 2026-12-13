import { useEffect, useState } from 'react'
import { CalendarDays, MapPin, Ticket } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import Footer from '../components/layout/Footer'
import BackButton from '../components/common/BackButton'
import ConfirmDialog from '../components/layout/ConfirmDialog'

export default function BookingsPage() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [cancelTarget, setCancelTarget] = useState(null)

  const loadBookings = async () => {
    try {
      const response = await api.get('/bookings/me')
      setBookings(response.data.results || response.data)
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message || 'Unable to load bookings',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => loadBookings(), 0)
    return () => window.clearTimeout(timer)
  }, [])

  const cancelBooking = async () => {
    if (!cancelTarget) return
    try {
      await api.post(`/bookings/${cancelTarget.id}/cancel`)
      toast.success('Booking cancelled')
      await loadBookings()
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Cancellation failed')
    } finally {
      setCancelTarget(null)
    }
  }

  return (
    <>
      <NavbarTwoLevel />
      <main
        style={{
          maxWidth: '860px',
          margin: '0 auto',
          padding: '40px 5vw 64px',
        }}
      >
        <div style={{ marginBottom: '28px' }}>
          <BackButton fallbackTo="/" className="page-back-bar-spacer" />
          <p className="eyebrow">Your account</p>
          <h1 style={{ margin: '4px 0 0', fontSize: '28px', fontWeight: 800 }}>
            My Bookings
          </h1>
        </div>
        {loading ? (
          <div style={{ display: 'grid', gap: '16px' }}>
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="skeleton"
                style={{ height: '140px', borderRadius: '12px' }}
              />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="empty-state">
            <Ticket size={40} color="var(--color-text-secondary)" />
            <h3>No bookings yet</h3>
            <p>Your confirmed bookings will appear here.</p>
            <a className="primary-button" href="/events">
              Browse Events
            </a>
          </div>
        ) : (
          <div className="booking-list">
            {bookings.map((booking) => (
              <article className="booking-card" key={booking.id}>
                <div
                  style={{ display: 'flex', gap: '16px', flex: 1, minWidth: 0 }}
                >
                  {booking.event_poster_url && (
                    <div
                      className="booking-poster"
                      style={{
                        backgroundImage: `url(${booking.event_poster_url})`,
                      }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="eyebrow" style={{ margin: '0 0 4px' }}>
                      Booking #{booking.id}
                    </p>
                    <h2
                      style={{
                        margin: '0 0 10px',
                        fontSize: '17px',
                        fontWeight: 700,
                      }}
                    >
                      {booking.event_name}
                    </h2>
                    {booking.event_venue && (
                      <p
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: 'var(--color-text-secondary)',
                          fontSize: '13px',
                          margin: '0 0 4px',
                        }}
                      >
                        <MapPin size={13} />
                        {booking.event_venue}
                        {booking.event_city ? `, ${booking.event_city}` : ''}
                      </p>
                    )}
                    {booking.event_date_time && (
                      <p
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: 'var(--color-text-secondary)',
                          fontSize: '13px',
                          margin: '0 0 4px',
                        }}
                      >
                        <CalendarDays size={13} />
                        {new Date(booking.event_date_time).toLocaleDateString(
                          'en-IN',
                          { day: 'numeric', month: 'short', year: 'numeric' },
                        )}
                      </p>
                    )}
                    <p
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: 'var(--color-text-secondary)',
                        fontSize: '13px',
                        margin: '0 0 4px',
                      }}
                    >
                      <Ticket size={13} />
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      {booking.seat_numbers?.length > 0 && (
                        <> ({booking.seat_numbers.join(', ')})</>
                      )}{' '}
                      ·{' '}
                      <strong style={{ color: 'var(--color-text-primary)' }}>
                        ₹{booking.total_price}
                      </strong>
                    </p>
                  </div>
                </div>
                <div>
                  <span
                    className={`status status-${booking.status.toLowerCase()}`}
                  >
                    {booking.status}
                  </span>
                  {booking.payment_status && (
                    <span
                      className={`status status-${booking.payment_status.toLowerCase()}`}
                    >
                      {booking.payment_status}
                    </span>
                  )}
                  {booking.status === 'CONFIRMED' &&
                    (!booking.event_date_time ||
                      new Date(booking.event_date_time) > new Date()) && (
                      <button
                        className="danger-button"
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                      >
                        Cancel
                      </button>
                    )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer />
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel booking"
        message="Cancel this booking and restore the ticket inventory?"
        confirmLabel="Cancel Booking"
        danger
        onCancel={() => setCancelTarget(null)}
        onConfirm={cancelBooking}
      />
    </>
  )
}
