import { CalendarDays, MapPin } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const CATEGORY_FALLBACKS = {
  movie: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=480&q=80',
  concert: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=480&q=80',
  comedy: 'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=480&q=80',
  sports: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=480&q=80',
  conference: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=480&q=80',
  workshop: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=480&q=80',
  theatre: 'https://images.unsplash.com/photo-1503095396549-807759245b35?w=480&q=80',
  festival: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=480&q=80',
  other: 'https://images.unsplash.com/photo-1556761175-4b46a572b786?w=480&q=80',
}

function formatPrice(price) {
  const n = Number(price)
  if (n === 0) return 'Free'
  return `₹${n % 1 === 0 ? n : n.toFixed(0)}`
}

function formatDate(dt) {
  return new Date(dt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function EventCard({ event }) {
  const navigate = useNavigate()
  const soldOut = event.seats_available < 1
  const limited = event.seats_available > 0 && event.seats_available <= 20
  const imgSrc =
    event.poster_url ||
    CATEGORY_FALLBACKS[event.category] ||
    CATEGORY_FALLBACKS.other

  return (
    <article
      className="commercial-event-card"
      onClick={() => navigate(`/events/${event.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/events/${event.id}`)}
    >
      <div className="commercial-event-art">
        <img
          src={imgSrc}
          alt={event.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.src =
              CATEGORY_FALLBACKS[event.category] || CATEGORY_FALLBACKS.other
          }}
        />
        {soldOut && <span className="availability sold-out">Sold Out</span>}
        {!soldOut && limited && (
          <span className="availability limited">Few Left</span>
        )}
      </div>
      <div className="commercial-event-body">
        <p className="eyebrow">{event.category}</p>
        <h3>{event.name}</h3>
        <p>
          <CalendarDays size={13} />
          {formatDate(event.date_time)}
        </p>
        <p>
          <MapPin size={13} /> {event.city || event.venue}
        </p>
        <div className="commercial-event-footer">
          <strong>{formatPrice(event.ticket_price)}</strong>
          {Number(event.ticket_price) > 0 && (
            <span>onwards</span>
          )}
        </div>
      </div>
    </article>
  )
}
