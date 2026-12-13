import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import EventCard from '../components/events/EventCard'
import Footer from '../components/layout/Footer'
import { useCity } from '../hooks/useCity'

export default function ExplorePage() {
  const { city } = useCity()
  const navigate = useNavigate()
  const [events, setEvents] = useState([])
  const [slide, setSlide] = useState(0)
  const [loading, setLoading] = useState(true)

  const loadEvents = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.get('/events/search', {
        params: { sort: 'upcoming', page_size: 100 },
      })
      setEvents(response.data.results || response.data)
    } catch {
      setEvents([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => loadEvents(), 0)
    return () => window.clearTimeout(timer)
  }, [loadEvents])

  const cskMiEvent = events.find((e) => e.event_code === 'EVT-SEED-068')
  const comedyEvent = events.find((e) => e.event_code === 'EVT-SEED-038')
  const cskMiSlide = {
    id: cskMiEvent?.id ?? 'csk-mi',
    name: 'CSK vs MI',
    category: 'sports',
    venue: 'MA Chidambaram Stadium',
    city: 'Chennai',
    description: 'Chennai Super Kings vs Mumbai Indians',
    banner_url: '/images/banners/csk-vs-mi.jpg',
    _eyebrow: 'FEATURED SPORTS EVENT',
    _subtitle: 'Chennai Super Kings vs Mumbai Indians',
    _description:
      'Experience the ultimate cricket rivalry as Chennai Super Kings take on Mumbai Indians. Two legendary teams, passionate fans and unforgettable cricket action!',
    _backgroundPosition: '65% 32%',
    _eventId: cskMiEvent?.id,
    _fallbackRoute: '/events?category=sports',
  }
  const comedySlide = {
    id: comedyEvent?.id ?? 'abhishek-upmanyu-thoda-pakao',
    name: 'Abhishek Upmanyu – Thoda Pakao',
    category: 'comedy',
    venue: 'Canvas Laugh Club',
    city: 'Mumbai',
    description:
      "Abhishek Upmanyu performs his hit show 'Thoda Pakao'. Deadpan delivery, sharp writing and stories from small-town India.",
    banner_url: '/images/banners/abhishek-upmanyu-thoda-pakao.jpg',
    _eyebrow: 'Featured Comedy Show',
    _description:
      "Abhishek Upmanyu performs his hit show 'Thoda Pakao'. Deadpan delivery, sharp writing and stories from small-town India.",
    _backgroundPosition: 'center 12%',
    _eventId: comedyEvent?.id,
    _fallbackRoute: '/artists/abhishek-upmanyu',
  }
  const apiSlides = events
    .filter(
      (e) => e.event_code !== 'EVT-SEED-068' && e.event_code !== 'EVT-SEED-038',
    )
    .slice(0, 3)
  const featured = [cskMiSlide, comedySlide, ...apiSlides]
  const activeFeatured = featured[slide] || featured[0]
  const mixedOrder = [
    'movie',
    'concert',
    'comedy',
    'sports',
    'festival',
    'theatre',
    'conference',
    'workshop',
    'other',
  ]

  const pickMixed = (pool, count, categoryOffset = 0) => {
    if (!pool.length) return []
    const rotated = [
      ...mixedOrder.slice(categoryOffset),
      ...mixedOrder.slice(0, categoryOffset),
    ]
    const buckets = new Map(rotated.map((cat) => [cat, []]))
    for (const ev of pool) {
      const cat = buckets.has(ev.category) ? ev.category : 'other'
      buckets.get(cat).push(ev)
    }
    const picked = []
    while (picked.length < count) {
      let addedInRound = false
      for (const cat of rotated) {
        const bucket = buckets.get(cat)
        if (bucket && bucket.length) {
          picked.push(bucket.shift())
          addedInRound = true
          if (picked.length >= count) break
        }
      }
      if (!addedInRound) break
    }
    return picked
  }

  const recommended = pickMixed(events, 10, 0)
  const recommendedIds = new Set(recommended.map((e) => e.id))
  const remainingEvents = events.filter((e) => !recommendedIds.has(e.id))
  const upcoming = remainingEvents.length
    ? pickMixed(remainingEvents, 10, 3)
    : events.slice(0, 10)
  const now = new Date()
  const weekendEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
  const weekend = events
    .filter((e) => {
      const d = new Date(e.date_time)
      return d >= now && d <= weekendEnd
    })
    .slice(0, 8)
  const nearYou = city
    ? events
        .filter((e) => e.city?.toLowerCase() === city.toLowerCase())
        .slice(0, 8)
    : events.slice(0, 8)
  const byCategory = (cat) =>
    events.filter((e) => e.category === cat).slice(0, 8)
  const categoryCards = [
    [
      'Movies',
      'movie',
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&q=80',
    ],
    [
      'Music & Concerts',
      'concert',
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600&q=80',
    ],
    [
      'Comedy Shows',
      'comedy',
      'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=600&q=80',
    ],
    [
      'Sports',
      'sports',
      'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=600&q=80',
    ],
    [
      'Theatre & Drama',
      'theatre',
      'https://images.unsplash.com/photo-1503095396549-807759245b35?w=600&q=80',
    ],
    [
      'Festivals',
      'festival',
      'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=600&q=80',
    ],
    [
      'Conferences',
      'conference',
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&q=80',
    ],
    [
      'Workshops',
      'workshop',
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&q=80',
    ],
    [
      'Art & Culture',
      'other',
      'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?w=600&q=80',
    ],
    [
      'Food & Drinks',
      'other',
      'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
    ],
  ]

  const catScrollRef = useRef(null)
  const scrollCats = (dir) => {
    if (catScrollRef.current)
      catScrollRef.current.scrollBy({ left: dir * 200, behavior: 'smooth' })
  }

  const moveSlide = (direction) => {
    if (!featured.length) return
    setSlide(
      (current) => (current + direction + featured.length) % featured.length,
    )
  }

  return (
    <>
      <NavbarTwoLevel />
      <main>
        <section className="commercial-home">
          {loading ? (
            <div className="featured-skeleton skeleton" />
          ) : activeFeatured ? (
            <div
              className={`featured-banner category-${activeFeatured.category}`}
              style={
                activeFeatured.banner_url
                  ? {
                      backgroundImage: `linear-gradient(90deg, rgba(20,20,20,.95) 0%, rgba(20,20,20,.70) 42%, rgba(20,20,20,.15) 75%, rgba(20,20,20,.05) 100%), url(${activeFeatured.banner_url})`,
                      backgroundSize: 'cover',
                      backgroundPosition:
                        activeFeatured._backgroundPosition || 'center 15%',
                      backgroundRepeat: 'no-repeat',
                    }
                  : undefined
              }
            >
              <div className="featured-copy">
                <p className="eyebrow">
                  {activeFeatured._eyebrow ||
                    (activeFeatured.category === 'comedy'
                      ? 'Featured Comedy Show'
                      : 'Featured Event')}
                </p>
                <h1>{activeFeatured.name}</h1>
                {activeFeatured._subtitle && (
                  <p
                    style={{
                      fontWeight: 600,
                      fontSize: '1.05em',
                      color: '#f1f5f9',
                    }}
                  >
                    {activeFeatured._subtitle}
                  </p>
                )}
                <p>
                  {activeFeatured._description ||
                    activeFeatured.description ||
                    `Live at ${activeFeatured.venue}`}
                </p>
                <p>
                  {activeFeatured.venue}
                  {activeFeatured.city ? `, ${activeFeatured.city}` : ''}
                </p>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => {
                    if (activeFeatured._eventId) {
                      navigate(`/events/${activeFeatured._eventId}`)
                    } else if (typeof activeFeatured.id === 'number') {
                      navigate(`/events/${activeFeatured.id}`)
                    } else if (activeFeatured._fallbackRoute) {
                      navigate(activeFeatured._fallbackRoute)
                    } else {
                      navigate(`/events?category=${activeFeatured.category}`)
                    }
                  }}
                >
                  Explore Event
                </button>
              </div>
              {featured.length > 1 && (
                <>
                  <button
                    className="carousel-control previous"
                    type="button"
                    onClick={() => moveSlide(-1)}
                    aria-label="Previous event"
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    className="carousel-control next"
                    type="button"
                    onClick={() => moveSlide(1)}
                    aria-label="Next event"
                  >
                    <ChevronRight />
                  </button>
                  <div className="carousel-indicators">
                    {featured.map((item, index) => (
                      <button
                        className={index === slide ? 'active' : ''}
                        type="button"
                        key={item.id}
                        onClick={() => setSlide(index)}
                        aria-label={`Show ${item.name}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="featured-empty">
              <h1>Your city. Your events.</h1>
              <p>
                {city
                  ? `No upcoming events in ${city}.`
                  : 'No upcoming events found.'}
              </p>
              <button
                className="primary-button"
                type="button"
                onClick={() => navigate('/events')}
              >
                Explore All Events
              </button>
            </div>
          )}
        </section>

        <section className="home-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Curated for you</p>
              <h2>Recommended Events</h2>
            </div>
            <button type="button" onClick={() => navigate('/events')}>
              View all
            </button>
          </div>
          <div className="horizontal-event-grid">
            {loading
              ? [1, 2, 3, 4].map((item) => (
                  <div className="commercial-event-card skeleton" key={item} />
                ))
              : recommended.map((event) => (
                  <EventCard event={event} key={event.id} />
                ))}
          </div>
        </section>

        <section className="home-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Explore</p>
              <h2>Explore by Category</h2>
            </div>
            <div className="cat-scroll-controls">
              <button
                type="button"
                onClick={() => scrollCats(-1)}
                aria-label="Scroll left"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scrollCats(1)}
                aria-label="Scroll right"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
          <div className="category-scroll-row" ref={catScrollRef}>
            {categoryCards.map(([label, value, img]) => (
              <button
                type="button"
                className={`category-card category-${value}`}
                key={label}
                onClick={() =>
                  navigate(
                    value === 'movie'
                      ? '/movies'
                      : value === 'comedy'
                        ? '/comedy'
                        : `/events?category=${value}`,
                  )
                }
                style={{
                  backgroundImage: `linear-gradient(180deg, rgba(20,20,20,.18) 0%, rgba(20,20,20,.72) 100%), url(${img})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="home-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Coming soon</p>
              <h2>Upcoming Events</h2>
            </div>
          </div>
          <div className="horizontal-event-grid">
            {loading
              ? [1, 2, 3, 4].map((item) => (
                  <div className="commercial-event-card skeleton" key={item} />
                ))
              : upcoming.map((event) => (
                  <EventCard event={event} key={event.id} />
                ))}
          </div>
        </section>

        <section className="home-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Next seven days</p>
              <h2>Events This Weekend</h2>
            </div>
          </div>
          {weekend.length ? (
            <div className="horizontal-event-grid">
              {weekend.map((event) => (
                <EventCard event={event} key={event.id} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              No upcoming events in this date range.
            </div>
          )}
        </section>

        {[
          ['movie', 'Movies', 'Now showing'],
          ['concert', 'Music & Concerts', 'Live music'],
          ['comedy', 'Comedy Shows', 'Laugh out loud'],
          ['sports', 'Sports', 'Game on'],
          ['festival', 'Festivals', 'Celebrate'],
          ['theatre', 'Theatre & Drama', 'On stage'],
          ['conference', 'Conferences', 'Learn & connect'],
          ['workshop', 'Workshops', 'Hands-on'],
          ['other', 'More Events', 'Explore more'],
        ].map(([cat, title, eyebrow]) => {
          const catEvents = byCategory(cat)
          if (!catEvents.length) return null
          return (
            <section className="home-section" key={cat}>
              <div className="section-heading">
                <div>
                  <p className="eyebrow">{eyebrow}</p>
                  <h2>{title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      cat === 'movie'
                        ? '/movies'
                        : cat === 'comedy'
                          ? '/comedy'
                          : `/events?category=${cat}`,
                    )
                  }
                >
                  View all
                </button>
              </div>
              <div className="horizontal-event-grid">
                {catEvents.map((event) => (
                  <EventCard event={event} key={event.id} />
                ))}
              </div>
            </section>
          )
        })}

        <section className="home-section city-near-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{city || 'All Cities'}</p>
              <h2>Events Near You</h2>
            </div>
          </div>
          {nearYou.length ? (
            <div className="horizontal-event-grid">
              {nearYou.map((event) => (
                <EventCard event={event} key={event.id} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              {city
                ? `No upcoming events in ${city}.`
                : 'No upcoming events found.'}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  )
}
