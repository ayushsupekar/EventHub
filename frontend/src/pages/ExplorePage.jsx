import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarDays, MapPin, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import Navbar from '../components/layout/Navbar'
import BookingModal from '../components/layout/BookingModal'

export default function ExplorePage() {
  const [events, setEvents] = useState([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [paymentEnabled, setPaymentEnabled] = useState(false)
  const navigate = useNavigate()

  const loadEvents = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.get('/events/search', {
        params: { name: query, category },
      })
      setEvents(response.data.results || response.data)
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message || 'Unable to load events',
      )
    } finally {
      setLoading(false)
    }
  }, [query, category])

  useEffect(() => {
    api
      .get('/config/payment-mode')
      .then((response) => setPaymentEnabled(response.data.payment_enabled))
      .catch(() => setPaymentEnabled(false))
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => loadEvents(), 0)
    return () => window.clearTimeout(timer)
  }, [loadEvents])

  const categories = useMemo(
    () => [
      'All',
      'Concert',
      'Sports',
      'Conference',
      'Theatre',
      'Comedy',
      'Workshop',
    ],
    [],
  )

  const confirmBooking = async (tickets) => {
    if (paymentEnabled) {
      setSelectedEvent(null)
      navigate('/checkout', { state: { event: selectedEvent, tickets } })
      return
    }
    try {
      await api.post(`/events/${selectedEvent.id}/book`, { tickets })
      toast.success('Booking confirmed')
      setSelectedEvent(null)
      await loadEvents()
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Booking failed')
    }
  }

  return (
    <>
      <Navbar />
      <main>
        <section className="hero-section">
          <p className="eyebrow">Explore live experiences</p>
          <h1>
            Discover events.
            <br />
            <span>Create memories.</span>
          </h1>
          <p>Find the experiences you love, all in one place.</p>
          <div className="search-bar">
            <Search size={20} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search events or venues"
            />
            <button type="button" onClick={loadEvents}>
              Explore
            </button>
          </div>
        </section>
        <section className="content-section">
          <div className="category-row">
            {categories.map((item) => {
              const value = item === 'All' ? '' : item.toLowerCase()
              return (
                <button
                  className={category === value ? 'active' : ''}
                  key={item}
                  type="button"
                  onClick={() => {
                    setCategory(value)
                    setTimeout(loadEvents, 0)
                  }}
                >
                  {item}
                </button>
              )
            })}
          </div>
          <h2>Upcoming events</h2>
          {loading ? (
            <div className="event-grid">
              {[1, 2, 3].map((item) => (
                <div className="event-card skeleton" key={item} />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="empty-state">No upcoming events found.</div>
          ) : (
            <div className="event-grid">
              {events.map((event) => (
                <article className="event-card" key={event.id}>
                  <div className="event-art">
                    <span>{event.category}</span>
                  </div>
                  <div className="event-card-body">
                    <h3>{event.name}</h3>
                    <p>
                      <CalendarDays size={16} />{' '}
                      {new Date(event.date_time).toLocaleString()}
                    </p>
                    <p>
                      <MapPin size={16} /> {event.venue}
                    </p>
                    <div className="event-card-footer">
                      <strong>₹{event.ticket_price}</strong>
                      <span>{event.seats_available} seats</span>
                    </div>
                    <button
                      className="primary-button full-width"
                      type="button"
                      disabled={
                        event.seats_available < 1 ||
                        new Date(event.date_time) <= new Date()
                      }
                      onClick={() => setSelectedEvent(event)}
                    >
                      Book Now
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onConfirm={confirmBooking}
      />
    </>
  )
}
