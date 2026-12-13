import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CalendarDays, Clock, Globe, Ticket } from 'lucide-react'
import api from '../services/api'
import BackButton from '../components/common/BackButton'
import Footer from '../components/layout/Footer'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import { MOVIES } from '../data/movies'

const FALLBACK_POSTER = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=480&q=80'
const FALLBACK_BACKDROP = 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1400&q=80'

export default function MovieDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [screening, setScreening] = useState(null)

  const movie = MOVIES.find((m) => m.id === id)

  useEffect(() => {
    if (!movie?.eventCode) return
    api.get('/events/search', { params: { category: 'movie', page_size: 50 } })
      .then((res) => {
        const events = res.data.results || res.data
        const match = events.find((e) => e.event_code === movie.eventCode)
        setScreening(match || null)
      })
      .catch(() => setScreening(null))
  }, [movie])

  if (!movie) {
    return (
      <>
        <NavbarTwoLevel />
        <main className="simple-state">
          <h1>Movie not found</h1>
          <BackButton fallbackTo="/movies" label="Back to Movies" />
        </main>
      </>
    )
  }

  return (
    <>
      <NavbarTwoLevel />
      <main className="movie-detail-page">
        {/* Backdrop */}
        <div
          className="movie-detail-backdrop"
          style={{ backgroundImage: `linear-gradient(90deg,rgba(20,20,20,.95) 40%,rgba(20,20,20,.4)),url(${movie.backdrop || FALLBACK_BACKDROP})` }}
        >
          <div className="hero-back-wrap">
            <BackButton fallbackTo="/movies" variant="dark" />
          </div>
          <div className="movie-detail-backdrop-inner">
            <div className="movie-detail-poster-wrap">
              <img
                src={movie.poster}
                alt={movie.title}
                referrerPolicy="no-referrer"
                onError={(e) => { e.currentTarget.src = FALLBACK_POSTER }}
              />
            </div>
            <div className="movie-detail-meta">
              <p className="eyebrow">{movie.industry?.toUpperCase()} · {movie.releaseYear}</p>
              <h1>{movie.title}</h1>
              <div className="movie-meta-chips">
                <span><Clock size={14} /> {movie.duration}</span>
                <span><Globe size={14} /> {movie.languages.join(', ')}</span>
                <span><CalendarDays size={14} /> {movie.releaseYear}</span>
              </div>
              <p className="movie-genre-tag">{movie.genre}</p>
              <p className="movie-detail-desc">{movie.description}</p>
              {movie.status === 'released' && screening ? (
                <div className="movie-screening-box">
                  <p className="eyebrow">Demo Screening Available</p>
                  <p>{screening.venue}{screening.city ? `, ${screening.city}` : ''}</p>
                  <p>
                    <CalendarDays size={14} />{' '}
                    {new Date(screening.date_time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                  <p><Ticket size={14} /> ₹{screening.ticket_price} · {screening.seats_available} seats</p>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => navigate(`/events/${screening.id}`)}
                  >
                    Book Tickets
                  </button>
                </div>
              ) : movie.status === 'upcoming' ? (
                <div className="movie-coming-soon-box">
                  <span className="movie-badge upcoming-badge" style={{ position: 'static', fontSize: 14, padding: '8px 18px' }}>
                    Coming Soon — {movie.releaseYear}
                  </span>
                </div>
              ) : (
                <div className="movie-coming-soon-box">
                  <p style={{ color: '#94a3b8' }}>No demo screenings available in your city.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
