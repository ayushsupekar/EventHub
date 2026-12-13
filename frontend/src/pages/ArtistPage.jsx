import { useEffect, useState } from 'react'
import { CalendarDays, MapPin, Mic, Ticket } from 'lucide-react'
import toast from 'react-hot-toast'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../services/api'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import BookingModal from '../components/layout/BookingModal'
import Footer from '../components/layout/Footer'

const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=1400&q=80'
const FALLBACK_PHOTO =
  'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=600&q=80'

function ShowCard({ event, onBook }) {
  const unavailable = event.seats_available < 1 || new Date(event.date_time) <= new Date()
  const limited = event.seats_available > 0 && event.seats_available <= 20
  return (
    <article className="show-card">
      <div className="show-card-poster">
        <img
          src={event.poster_url || FALLBACK_PHOTO}
          alt={event.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => { e.currentTarget.src = FALLBACK_PHOTO }}
        />
        {unavailable && <span className="availability sold-out">Sold Out</span>}
        {!unavailable && limited && <span className="availability limited">Limited</span>}
      </div>
      <div className="show-card-body">
        <h3>{event.name}</h3>
        <p><CalendarDays size={15} /> {new Date(event.date_time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
        <p><MapPin size={15} /> {event.venue}{event.city ? `, ${event.city}` : ''}</p>
        <div className="show-card-footer">
          <strong>₹{event.ticket_price}</strong>
          <button
            className="primary-button"
            type="button"
            disabled={unavailable}
            onClick={() => onBook(event)}
          >
            {unavailable ? 'Unavailable' : 'Book Now'}
          </button>
        </div>
      </div>
    </article>
  )
}

export default function ArtistPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [artist, setArtist] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [bookingEvent, setBookingEvent] = useState(null)
  const [paymentEnabled, setPaymentEnabled] = useState(false)

  useEffect(() => {
    api.get('/config/payment-mode').then((r) => setPaymentEnabled(r.data.payment_enabled)).catch(() => {})
  }, [])

  useEffect(() => {
    api
      .get(`/artists/${slug}`)
      .then((res) => setArtist(res.data))
      .catch((err) => {
        if (err.response?.status === 404) setNotFound(true)
      })
  }, [slug])

  const confirmBooking = async (tickets) => {
    if (paymentEnabled) {
      setBookingEvent(null)
      navigate('/checkout', { state: { event: bookingEvent, tickets } })
      return
    }
    try {
      await api.post(`/events/${bookingEvent.id}/book`, { tickets })
      setBookingEvent(null)
      navigate('/bookings')
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Booking failed')
      setBookingEvent(null)
    }
  }

  if (notFound)
    return (
      <>
        <NavbarTwoLevel />
        <main className="simple-state">
          <Mic size={48} />
          <h1>Artist not found</h1>
          <button className="primary-button" type="button" onClick={() => navigate('/comedy')}>
            Back to Comedy
          </button>
        </main>
      </>
    )

  if (!artist)
    return (
      <>
        <NavbarTwoLevel />
        <main className="simple-state">
          <div className="skeleton" style={{ width: '100%', minHeight: 400 }} />
        </main>
      </>
    )

  return (
    <>
      <NavbarTwoLevel />
      <main className="artist-page">
        {/* Banner */}
        <section
          className="artist-banner"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(10,10,10,.95) 0%, rgba(10,10,10,.55) 60%, rgba(10,10,10,.15) 100%), url(${artist.banner_image || FALLBACK_BANNER})`,
          }}
        >
          <div className="artist-banner-inner">
            <div className="artist-profile-photo">
              <img
                src={artist.profile_image || FALLBACK_PHOTO}
                alt={artist.name}
                referrerPolicy="no-referrer"
                onError={(e) => { e.currentTarget.src = FALLBACK_PHOTO }}
              />
            </div>
            <div className="artist-banner-meta">
              <p className="eyebrow">{artist.category}</p>
              <h1>{artist.name}</h1>
              <p className="artist-banner-profession">{artist.profession}</p>
              {artist.languages && (
                <p className="artist-banner-languages">
                  <Mic size={15} /> {artist.languages}
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="artist-content">
          {/* Bio */}
          {artist.biography && (
            <div className="artist-bio">
              <p className="eyebrow">About</p>
              <h2>{artist.name}</h2>
              <p className="artist-bio-text">{artist.biography}</p>
            </div>
          )}

          {/* Shows */}
          <div className="artist-shows">
            <p className="eyebrow">Live Shows</p>
            <h2>Upcoming Shows</h2>
            {artist.upcoming_shows.length === 0 ? (
              <div className="empty-state">
                <Ticket size={36} />
                <h3>No upcoming shows</h3>
                <p>Check back soon for new dates.</p>
              </div>
            ) : (
              <div className="show-grid">
                {artist.upcoming_shows.map((event) => (
                  <ShowCard key={event.id} event={event} onBook={setBookingEvent} />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
      <BookingModal
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onConfirm={confirmBooking}
      />
    </>
  )
}
