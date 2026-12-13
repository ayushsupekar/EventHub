import { useEffect, useState } from 'react'
import { CalendarDays, MapPin, Mic, Ticket } from 'lucide-react'
import toast from 'react-hot-toast'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../services/api'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import BackButton from '../components/common/BackButton'
import BookingModal from '../components/layout/BookingModal'
import Footer from '../components/layout/Footer'
import ShowScheduleModal from '../components/artists/ShowScheduleModal'
import { groupUpcomingShows } from '../components/artists/artistShowUtils'

const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=1400&q=80'
const FALLBACK_PHOTO =
  'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=600&q=80'

function ShowCard({ show, onOpenShow }) {
  const firstSlot = show.performances[0]
  const cityText =
    show.cities.length > 1
      ? `${show.cities.slice(0, 3).join(' · ')}${show.cities.length > 3 ? ` +${show.cities.length - 3}` : ''}`
      : show.cities[0] || firstSlot?.venue || ''

  return (
    <article
      className="show-card show-card-interactive"
      onClick={() => onOpenShow(show)}
    >
      <div className="show-card-poster">
        <img
          src={show.poster_url || FALLBACK_PHOTO}
          alt={show.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_PHOTO
          }}
        />
        {show.allUnavailable && (
          <span className="availability sold-out">Sold Out</span>
        )}
        {!show.allUnavailable && show.cities.length > 1 && (
          <span className="show-city-badge">{show.cities.length} Cities</span>
        )}
      </div>
      <div className="show-card-body">
        <div className="show-card-title-row">
          <h3>{show.title}</h3>
          {show.isDemo && <span className="demo-badge-inline">Demo</span>}
        </div>
        {show.description && (
          <p className="show-card-desc">{show.description}</p>
        )}
        {firstSlot && (
          <p>
            <CalendarDays size={15} />{' '}
            {new Date(firstSlot.date_time).toLocaleString([], {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
            {show.performances.length > 1
              ? ` · +${show.performances.length - 1} more`
              : ''}
          </p>
        )}
        {cityText && (
          <p>
            <MapPin size={15} /> {cityText}
          </p>
        )}
        <div className="show-card-footer">
          <div>
            <strong>
              {show.performances.length > 1 ? 'From ' : ''}₹
              {show.minPrice.toFixed(2)}
            </strong>
          </div>
          <button
            className="primary-button"
            type="button"
            disabled={show.allUnavailable}
            onClick={(e) => {
              e.stopPropagation()
              onOpenShow(show)
            }}
          >
            {show.allUnavailable
              ? 'Unavailable'
              : show.cities.length > 1
                ? 'Select City & Book'
                : 'Book Now'}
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
  const [selectedShow, setSelectedShow] = useState(null)
  const [bookingEvent, setBookingEvent] = useState(null)
  const [paymentEnabled, setPaymentEnabled] = useState(false)

  useEffect(() => {
    api
      .get('/config/payment-mode')
      .then((r) => setPaymentEnabled(r.data.payment_enabled))
      .catch(() => {})
  }, [])

  useEffect(() => {
    api
      .get(`/artists/${slug}`)
      .then((res) => setArtist(res.data))
      .catch((err) => {
        if (err.response?.status === 404) setNotFound(true)
      })
  }, [slug])

  const confirmBooking = async (tickets, selectedSeats = []) => {
    if (paymentEnabled) {
      setBookingEvent(null)
      navigate('/checkout', {
        state: { event: bookingEvent, tickets, selectedSeats },
      })
      return
    }
    try {
      await api.post(`/events/${bookingEvent.id}/book`, {
        tickets,
        ...(selectedSeats.length === tickets
          ? { seat_numbers: selectedSeats }
          : {}),
      })
      setBookingEvent(null)
      navigate('/bookings')
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Booking failed')
      api
        .get(`/artists/${slug}`)
        .then((res) => setArtist(res.data))
        .catch(() => {})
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
          <button
            className="primary-button"
            type="button"
            onClick={() => navigate('/comedy')}
          >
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
          <div className="hero-back-wrap">
            <BackButton fallbackTo="/comedy" variant="dark" />
          </div>
          <div className="artist-banner-inner">
            <div className="artist-profile-photo">
              <img
                src={artist.profile_image || FALLBACK_PHOTO}
                alt={artist.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_PHOTO
                }}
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
            <div className="artist-shows-heading">
              <h2>Upcoming Shows</h2>
              <span className="demo-notice-pill">
                Demo schedules &amp; prices
              </span>
            </div>
            {(() => {
              const groupedShows = groupUpcomingShows(artist.upcoming_shows)
              if (groupedShows.length === 0) {
                return (
                  <div className="empty-state">
                    <Ticket size={36} />
                    <h3>No upcoming shows</h3>
                    <p>Check back soon for new dates.</p>
                  </div>
                )
              }
              return (
                <div className="show-grid">
                  {groupedShows.map((show) => (
                    <ShowCard
                      key={show.key}
                      show={show}
                      onOpenShow={setSelectedShow}
                    />
                  ))}
                </div>
              )
            })()}
          </div>
        </section>
      </main>
      <Footer />
      <ShowScheduleModal
        show={selectedShow}
        onClose={() => setSelectedShow(null)}
        onSelectPerformance={(performance) => {
          setSelectedShow(null)
          setBookingEvent(performance)
        }}
      />
      <BookingModal
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onConfirm={confirmBooking}
      />
    </>
  )
}
