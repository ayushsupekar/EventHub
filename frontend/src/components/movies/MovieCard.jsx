import { useNavigate } from 'react-router-dom'

const FALLBACK = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=480&q=80'

export default function MovieCard({ movie }) {
  const navigate = useNavigate()
  return (
    <article className="movie-card" onClick={() => navigate(`/movies/${movie.id}`)} title={movie.title}>
      <div className="movie-poster-wrap">
        <img
          src={movie.poster}
          alt={movie.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => { e.currentTarget.src = FALLBACK }}
        />
        {movie.status === 'upcoming' && (
          <span className="movie-badge upcoming-badge">Coming Soon</span>
        )}
        {movie.status === 'released' && movie.eventCode && (
          <span className="movie-badge screening-badge">Book Tickets</span>
        )}
      </div>
      <div className="movie-card-info">
        <h3 className="movie-card-title">{movie.title}</h3>
        <p className="movie-card-genre">{movie.genre}</p>
        <p className="movie-card-langs">{movie.languages.slice(0, 3).join(' / ')}</p>
      </div>
    </article>
  )
}
