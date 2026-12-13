import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MapPin, RotateCcw, Search, SearchX } from 'lucide-react'
import api from '../services/api'
import { useCity } from '../hooks/useCity'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import BackButton from '../components/common/BackButton'
import EventCard from '../components/events/EventCard'
import Footer from '../components/layout/Footer'

const CATEGORY_LABELS = {
  concert: 'Music & Concerts',
  comedy: 'Comedy Shows',
  sports: 'Sports',
  conference: 'Conferences',
  workshop: 'Workshops',
  theatre: 'Theatre & Drama',
  festival: 'Festivals',
  movie: 'Movies',
  other: 'Other',
}

export default function AllEventsPage() {
  const { city, setCity } = useCity()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [count, setCount] = useState(0)

  // Always derive filter state from URL — this fixes the sync bug
  const filters = {
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    venue: searchParams.get('venue') || '',
    start_date: searchParams.get('start_date') || '',
    end_date: searchParams.get('end_date') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    sort: searchParams.get('sort') || 'upcoming',
    page: searchParams.get('page') || '1',
  }

  const update = (field) => (e) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (e.target.value) next.set(field, e.target.value)
      else next.delete(field)
      next.delete('page')
      return next
    })
  }

  const clear = () => setSearchParams({})

  const loadEvents = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const params = {
        name: filters.search || undefined,
        category: filters.category || undefined,
        venue: filters.venue || undefined,
        start_date: filters.start_date || undefined,
        end_date: filters.end_date || undefined,
        min_price: filters.min_price || undefined,
        max_price: filters.max_price || undefined,
        sort: filters.sort,
        page: filters.page,
        city: city || undefined,
        page_size: 12,
      }
      const response = await api.get('/events/search', { params })
      setEvents(response.data.results || response.data)
      setCount(response.data.count ?? (response.data.results || response.data).length)
    } catch {
      setEvents([])
      setCount(0)
      setError(true)
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, city])

  useEffect(() => {
    const timer = window.setTimeout(() => loadEvents(), 0)
    return () => window.clearTimeout(timer)
  }, [loadEvents])

  const activeCategory = filters.category
  const categoryLabel = activeCategory ? CATEGORY_LABELS[activeCategory] : null

  const emptyState = () => {
    if (error) {
      return (
        <div className="empty-state">
          <SearchX size={40} />
          <h3>Could not load events</h3>
          <p>There was a problem connecting to the server. Please try again.</p>
          <button className="primary-button" type="button" onClick={loadEvents}>Retry</button>
        </div>
      )
    }
    return (
      <div className="empty-state">
        <SearchX size={40} />
        <h3>No events found</h3>
        <p>
          {city && categoryLabel
            ? `No ${categoryLabel} events in ${city}.`
            : city
            ? `No upcoming events in ${city}.`
            : categoryLabel
            ? `No upcoming ${categoryLabel} events.`
            : 'No events match your current filters.'}
        </p>
        <div className="state-actions">
          {(activeCategory || filters.search) && (
            <button className="secondary-button" type="button" onClick={clear}>Clear Filters</button>
          )}
          {city && (
            <button
              className="secondary-button"
              type="button"
              onClick={() => setCity('')}
            >
              <MapPin size={15} /> All Cities
            </button>
          )}
          <button className="primary-button" type="button" onClick={() => navigate('/events')}>
            Explore All Events
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <NavbarTwoLevel />
      <main className="events-catalog-page">
        <section className="movies-hero">
          <div className="movies-hero-inner">
            <BackButton
              fallbackTo="/"
              variant="dark"
              className="page-back-bar-spacer"
            />
            <p className="eyebrow">{city || 'All Cities'}</p>
            <h1>{categoryLabel || 'Discover Events'}</h1>
            <div className="movies-search-bar">
              <Search size={18} />
              <input
                value={filters.search}
                onChange={update('search')}
                placeholder={`Search ${(categoryLabel || 'events').toLowerCase()}…`}
              />
            </div>
          </div>
        </section>
        <div className="all-events-page">
          <section className="event-layout">
          <aside className="event-filters">
            <div className="filter-heading">
              <h2>Filters</h2>
              <button type="button" onClick={clear}>
                <RotateCcw size={15} /> Clear
              </button>
            </div>
            <label>
              Search
              <input value={filters.search} onChange={update('search')} placeholder="Event name" />
            </label>
            <label>
              Category
              <select value={filters.category} onChange={update('category')}>
                <option value="">All categories</option>
                <option value="movie">Movies</option>
                <option value="concert">Concerts</option>
                <option value="comedy">Comedy</option>
                <option value="sports">Sports</option>
                <option value="conference">Conferences</option>
                <option value="workshop">Workshops</option>
                <option value="theatre">Theatre</option>
                <option value="festival">Festivals</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label>
              Venue
              <input value={filters.venue} onChange={update('venue')} placeholder="Venue" />
            </label>
            <label>
              From date
              <input type="date" value={filters.start_date} onChange={update('start_date')} />
            </label>
            <label>
              To date
              <input type="date" value={filters.end_date} onChange={update('end_date')} />
            </label>
            <label>
              Min price
              <input type="number" min="0" value={filters.min_price} onChange={update('min_price')} />
            </label>
            <label>
              Max price
              <input type="number" min="0" value={filters.max_price} onChange={update('max_price')} />
            </label>
          </aside>
          <section className="event-results">
            <div className="listing-toolbar">
              <span>{count} events</span>
              <label>
                Sort
                <select value={filters.sort} onChange={update('sort')}>
                  <option value="upcoming">Upcoming first</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="recent">Recently Added</option>
                </select>
              </label>
            </div>
            {loading ? (
              <div className="event-grid commercial">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <div className="commercial-event-card skeleton" key={item} style={{ minHeight: 320 }} />
                ))}
              </div>
            ) : events.length === 0 ? (
              emptyState()
            ) : (
              <div className="event-grid commercial">
                {events.map((event) => (
                  <EventCard event={event} key={event.id} />
                ))}
              </div>
            )}
          </section>
        </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
