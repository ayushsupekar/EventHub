import { useEffect, useState } from 'react'
import { CalendarDays, MapPin, Ticket } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../services/api'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import EventCard from '../components/events/EventCard'
import BackButton from '../components/common/BackButton'
import BookingModal from '../components/layout/BookingModal'
import Footer from '../components/layout/Footer'

const CATEGORY_FALLBACKS = {
  movie:
    'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1400&q=80',
  concert:
    'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1400&q=80',
  comedy:
    'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=1400&q=80',
  sports:
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1400&q=80',
  conference:
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1400&q=80',
  workshop:
    'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1400&q=80',
  theatre:
    'https://images.unsplash.com/photo-1503095396549-807759245b35?w=1400&q=80',
  festival:
    'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=1400&q=80',
  other:
    'https://images.unsplash.com/photo-1556761175-4b46a572b786?w=1400&q=80',
}

export default function EventDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [related, setRelated] = useState([])
  const [modal, setModal] = useState(false)
  const [paymentEnabled, setPaymentEnabled] = useState(false)
  useEffect(() => {
    api
      .get('/config/payment-mode')
      .then((response) =>
        setPaymentEnabled(Boolean(response.data.payment_enabled)),
      )
      .catch(() => {})
    api
      .get(`/events/${id}`)
      .then((response) => setEvent(response.data))
      .catch(() => setEvent(null))
  }, [id])

  useEffect(() => {
    if (!event) return
    api
      .get('/events/search', {
        params: { city: event.city, category: event.category, page_size: 4 },
      })
      .then((response) =>
        setRelated(
          (response.data.results || [])
            .filter((item) => item.id !== event.id)
            .slice(0, 3),
        ),
      )
      .catch(() => setRelated([]))
  }, [event])

  const confirmBooking = async (tickets, selectedSeats = []) => {
    if (paymentEnabled) {
      setModal(false)
      navigate('/checkout', { state: { event, tickets, selectedSeats } })
      return
    }
    try {
      await api.post(`/events/${event.id}/book`, {
        tickets,
        ...(selectedSeats.length === tickets
          ? { seat_numbers: selectedSeats }
          : {}),
      })
      setModal(false)
      toast.success('Booking confirmed')
      navigate('/bookings')
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Booking failed')
      api
        .get(`/events/${id}`)
        .then((response) => setEvent(response.data))
        .catch(() => {})
      setModal(false)
    }
  }

  if (!event)
    return (
      <>
        <NavbarTwoLevel />
        <main className="simple-state">
          <h1>Event unavailable</h1>
          <BackButton fallbackTo="/events" label="Back to Events" />
        </main>
      </>
    )
  const unavailable =
    event.seats_available < 1 || new Date(event.date_time) <= new Date()

  return (
    <>
      <NavbarTwoLevel />
      <main className="event-details-page">
        <div className="event-details-back-wrap">
          <BackButton fallbackTo="/events" />
        </div>
        <section
          className={`event-hero-banner category-${event.category}`}
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(20,20,20,.92), rgba(20,20,20,.25)), url(${
              event.banner_url ||
              CATEGORY_FALLBACKS[event.category] ||
              CATEGORY_FALLBACKS.other
            })`,
          }}
        >
          <div className="event-hero-content">
            <p className="eyebrow">{event.category}</p>
            <h1>{event.name}</h1>
            <p>
              <CalendarDays size={18} />{' '}
              {new Date(event.date_time).toLocaleString()}
            </p>
            <p>
              <MapPin size={18} /> {event.venue}
              {event.city ? `, ${event.city}` : ''}
            </p>
          </div>
        </section>
        <section className="event-details-layout">
          <div className="event-details-main">
            <div className={`event-details-poster category-${event.category}`}>
              <img
                src={
                  event.poster_url ||
                  CATEGORY_FALLBACKS[event.category] ||
                  CATEGORY_FALLBACKS.other
                }
                alt={event.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src =
                    CATEGORY_FALLBACKS[event.category] ||
                    CATEGORY_FALLBACKS.other
                }}
              />
            </div>
            <div>
              <p className="eyebrow">About the event</p>
              <h2>About</h2>
              <p className="event-description">
                {event.description ||
                  'Discover this live experience with EventHub.'}
              </p>
            </div>
          </div>
          <aside className="event-ticket-panel">
            <p className="eyebrow">Tickets</p>
            <h2>₹{event.ticket_price}</h2>
            <p>
              <Ticket size={17} /> {event.seats_available} seats available
            </p>
            <button
              className="primary-button full-width"
              type="button"
              disabled={unavailable}
              onClick={() => setModal(true)}
            >
              {unavailable ? 'Unavailable' : 'Book Now'}
            </button>
          </aside>
        </section>
        {related.length > 0 && (
          <section className="related-events">
            <h2>Related events</h2>
            <div className="event-grid commercial">
              {related.map((item) => (
                <EventCard event={item} key={item.id} />
              ))}
            </div>
          </section>
        )}
        <BookingModal
          event={modal ? event : null}
          onClose={() => setModal(false)}
          onConfirm={confirmBooking}
        />
      </main>
      <Footer />
    </>
  )
}
