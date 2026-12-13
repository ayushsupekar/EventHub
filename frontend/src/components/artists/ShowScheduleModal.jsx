import { useState } from 'react'
import { CalendarDays, MapPin, Ticket, X } from 'lucide-react'

const FALLBACK_POSTER =
  'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=800&q=80'

function getInitialSelection(performances) {
  const firstAvailable =
    performances.find(
      (p) => p.seats_available > 0 && new Date(p.date_time) > new Date(),
    ) || performances[0]
  return {
    city: firstAvailable?.city || '',
    venue: firstAvailable?.venue || '',
    performanceId: firstAvailable?.id || null,
  }
}

function ShowScheduleModalContent({ show, onClose, onSelectPerformance }) {
  const initial = getInitialSelection(show.performances)
  const [selectedCity, setSelectedCity] = useState(initial.city)
  const [selectedVenue, setSelectedVenue] = useState(initial.venue)
  const [selectedId, setSelectedId] = useState(initial.performanceId)

  const cities = Array.from(
    new Set(show.performances.map((p) => p.city || 'TBA')),
  )

  const cityPerformances = show.performances.filter(
    (p) => (p.city || 'TBA') === selectedCity,
  )
  const venues = Array.from(new Set(cityPerformances.map((p) => p.venue)))

  const venuePerformances = cityPerformances.filter(
    (p) => p.venue === selectedVenue,
  )
  const activePerformance =
    venuePerformances.find((p) => p.id === selectedId) || venuePerformances[0]

  const handleCityChange = (city) => {
    setSelectedCity(city)
    const matching = show.performances.filter((p) => (p.city || 'TBA') === city)
    const first =
      matching.find(
        (p) => p.seats_available > 0 && new Date(p.date_time) > new Date(),
      ) || matching[0]
    setSelectedVenue(first?.venue || '')
    setSelectedId(first?.id || null)
  }

  const handleVenueChange = (venue) => {
    setSelectedVenue(venue)
    const matching = cityPerformances.filter((p) => p.venue === venue)
    const first =
      matching.find(
        (p) => p.seats_available > 0 && new Date(p.date_time) > new Date(),
      ) || matching[0]
    setSelectedId(first?.id || null)
  }

  const canBook =
    activePerformance &&
    activePerformance.seats_available > 0 &&
    new Date(activePerformance.date_time) > new Date()

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="modal show-schedule-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="show-schedule-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          className="icon-button modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div className="schedule-modal-hero">
          <img
            src={show.poster_url || FALLBACK_POSTER}
            alt={show.title}
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_POSTER
            }}
          />
          <div className="schedule-modal-hero-info">
            {show.isDemo && (
              <span className="demo-badge">Demo Schedule & Pricing</span>
            )}
            <h2 id="show-schedule-title">{show.title}</h2>
            {show.description && (
              <p className="schedule-modal-desc">{show.description}</p>
            )}
          </div>
        </div>

        <div className="schedule-step">
          <p className="schedule-step-label">
            <MapPin size={14} /> 1. Select City
          </p>
          <div
            className="schedule-pill-row"
            role="group"
            aria-label="Select city"
          >
            {cities.map((city) => (
              <button
                key={city}
                type="button"
                className={`schedule-pill ${selectedCity === city ? 'active' : ''}`}
                aria-pressed={selectedCity === city}
                onClick={() => handleCityChange(city)}
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        <div className="schedule-step">
          <p className="schedule-step-label">
            <MapPin size={14} /> 2. Select Venue
          </p>
          <div
            className="schedule-pill-row"
            role="group"
            aria-label="Select venue"
          >
            {venues.map((venue) => (
              <button
                key={venue}
                type="button"
                className={`schedule-pill ${selectedVenue === venue ? 'active' : ''}`}
                aria-pressed={selectedVenue === venue}
                onClick={() => handleVenueChange(venue)}
              >
                {venue}
              </button>
            ))}
          </div>
        </div>

        <div className="schedule-step">
          <p className="schedule-step-label">
            <CalendarDays size={14} /> 3. Select Date & Time
          </p>
          <div
            className="schedule-slot-list"
            role="group"
            aria-label="Select date and time"
          >
            {venuePerformances.map((slot) => {
              const slotUnavailable =
                slot.seats_available < 1 ||
                new Date(slot.date_time) <= new Date()
              const isSelected = activePerformance?.id === slot.id
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={slotUnavailable}
                  aria-pressed={isSelected}
                  className={`schedule-slot-btn ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedId(slot.id)}
                >
                  <span>
                    {new Date(slot.date_time).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                  <span className="schedule-slot-meta">
                    <Ticket size={13} />{' '}
                    {slotUnavailable
                      ? 'Unavailable'
                      : `${slot.seats_available} seats · ₹${slot.ticket_price}`}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="schedule-modal-footer">
          <div>
            <span className="schedule-price-caption">Demo ticket price</span>
            <strong>₹{activePerformance?.ticket_price ?? show.minPrice}</strong>
          </div>
          <button
            type="button"
            className="primary-button"
            disabled={!canBook}
            onClick={() =>
              activePerformance && onSelectPerformance(activePerformance)
            }
          >
            {canBook ? 'Select Seats & Book' : 'Unavailable'}
          </button>
        </div>
      </section>
    </div>
  )
}

export default function ShowScheduleModal({
  show,
  onClose,
  onSelectPerformance,
}) {
  if (!show) return null
  return (
    <ShowScheduleModalContent
      key={show.key}
      show={show}
      onClose={onClose}
      onSelectPerformance={onSelectPerformance}
    />
  )
}
