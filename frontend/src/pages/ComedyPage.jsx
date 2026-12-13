import { useCallback, useEffect, useState } from 'react'
import { Search, Mic } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import BackButton from '../components/common/BackButton'
import Footer from '../components/layout/Footer'
import { useCity } from '../hooks/useCity'

function ArtistCard({ artist }) {
  const navigate = useNavigate()
  return (
    <article className="artist-card" onClick={() => navigate(`/artists/${artist.slug}`)}>
      <div className="artist-card-photo">
        <img
          src={artist.profile_image}
          alt={artist.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.src =
              'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=480&q=80'
          }}
        />
      </div>
      <div className="artist-card-body">
        <h3>{artist.name}</h3>
        <p className="artist-profession">{artist.profession}</p>
        <p className="artist-languages">{artist.languages}</p>
        <div className="artist-card-footer">
          <span className="artist-show-count">
            {artist.show_count > 0
              ? `${artist.show_count} upcoming show${artist.show_count > 1 ? 's' : ''}`
              : 'No upcoming shows'}
          </span>
          <button
            className="primary-button"
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/artists/${artist.slug}`)
            }}
          >
            View Shows
          </button>
        </div>
      </div>
    </article>
  )
}

export default function ComedyPage() {
  const { city } = useCity()
  const [artists, setArtists] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = { category: 'comedy' }
      if (query) params.name = query
      const res = await api.get('/artists', { params })
      let data = res.data
      // If city is selected, filter to artists who have shows in that city
      if (city) {
        data = data.filter((a) => a.show_count > 0)
      }
      setArtists(data)
    } catch {
      setArtists([])
    } finally {
      setLoading(false)
    }
  }, [query, city])

  useEffect(() => {
    const timer = window.setTimeout(() => load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const handleSearch = (e) => {
    e.preventDefault()
    setQuery(search)
  }

  return (
    <>
      <NavbarTwoLevel />
      <main className="comedy-page">
        <section className="comedy-hero">
          <div className="comedy-hero-inner">
            <BackButton
              fallbackTo="/"
              variant="dark"
              className="page-back-bar-spacer"
            />
            <p className="eyebrow">Stand-up Comedy</p>
            <h1>India's Funniest Comedians</h1>
            <p className="comedy-hero-sub">
              Discover live shows from your favourite stand-up comedians
            </p>
            <form className="comedy-search-bar" onSubmit={handleSearch}>
              <Search size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search comedians…"
              />
              <button type="submit">Search</button>
            </form>
          </div>
        </section>

        <section className="comedy-content">
          <div className="comedy-header">
            <div>
              <p className="eyebrow">{city || 'All Cities'}</p>
              <h2>
                {query ? `Results for "${query}"` : 'All Comedians'}
              </h2>
            </div>
            <span className="comedy-count">{artists.length} comedians</span>
          </div>

          {loading ? (
            <div className="artist-grid">
              {[1, 2, 3, 4, 5].map((i) => (
                <div className="artist-card skeleton" key={i} style={{ minHeight: 340 }} />
              ))}
            </div>
          ) : artists.length === 0 ? (
            <div className="empty-state">
              <Mic size={40} />
              <h3>No comedians found</h3>
              <p>Try a different search or city.</p>
              <button
                className="primary-button"
                type="button"
                onClick={() => { setSearch(''); setQuery('') }}
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div className="artist-grid">
              {artists.map((artist) => (
                <ArtistCard artist={artist} key={artist.slug} />
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  )
}
