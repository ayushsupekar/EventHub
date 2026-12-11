import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../services/api'
import Navbar from '../components/layout/Navbar'

export default function BookingsPage() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)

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

  const cancelBooking = async (booking) => {
    if (!window.confirm('Cancel this booking and restore seats?')) return
    try {
      await api.post(`/bookings/${booking.id}/cancel`)
      toast.success('Booking cancelled')
      await loadBookings()
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Cancellation failed')
    }
  }

  return (
    <>
      <Navbar />
      <main className="page-content">
        <h1>My Bookings</h1>
        {loading ? (
          <p>Loading...</p>
        ) : bookings.length === 0 ? (
          <div className="empty-state">No bookings yet.</div>
        ) : (
          <div className="booking-list">
            {bookings.map((booking) => (
              <article className="booking-card" key={booking.id}>
                <div>
                  <p className="eyebrow">Booking #{booking.id}</p>
                  <h2>{booking.event_name}</h2>
                  <p>
                    {booking.tickets} ticket(s) · ₹{booking.total_price}
                  </p>
                  <p>Booked {new Date(booking.booked_at).toLocaleString()}</p>
                </div>
                <div>
                  <span
                    className={`status status-${booking.status.toLowerCase()}`}
                  >
                    {booking.status}
                  </span>
                  {booking.status === 'CONFIRMED' && (
                    <button
                      className="danger-button"
                      type="button"
                      onClick={() => cancelBooking(booking)}
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  )
}
