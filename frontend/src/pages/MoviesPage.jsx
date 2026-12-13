import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import BackButton from '../components/common/BackButton'
import Footer from '../components/layout/Footer'
import MovieCard from '../components/movies/MovieCard'
import { INDUSTRIES, LANGUAGES, MOVIES } from '../data/movies'

export default function MoviesPage() {
  const [industry, setIndustry] = useState('')
  const [language, setLanguage] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const movies2026 = useMemo(() => MOVIES.filter((m) => m.releaseYear === 2026), [])

  const filtered = useMemo(() => {
    return MOVIES.filter((m) => {
      if (statusFilter === 'upcoming' && m.status !== 'upcoming') return false
      if (statusFilter === 'released' && m.status !== 'released') return false
      if (industry && m.industry !== industry) return false
      if (language && !m.languages.includes(language)) return false
      if (search && !m.title.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [industry, language, search, statusFilter])

  const released = filtered.filter((m) => m.status === 'released')
  const upcoming = filtered.filter((m) => m.status === 'upcoming')

  return (
    <>
      <NavbarTwoLevel />
      <main className="movies-page">
        {/* ── Hero ── */}
        <div className="movies-hero">
          <div className="movies-hero-inner">
            <BackButton
              fallbackTo="/"
              variant="dark"
              className="page-back-bar-spacer"
            />
            <p className="eyebrow">Now Showing &amp; Coming Soon</p>
            <h1>Movies</h1>
            <div className="movies-search-bar">
              <Search size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search movies…"
              />
            </div>
          </div>
        </div>

        <div className="movies-content">
          {/* ── Filter bar ── */}
          <div className="movies-filter-bar">
            <div className="movies-filter-group">
              {INDUSTRIES.map((ind) => (
                <button
                  key={ind.value}
                  type="button"
                  className={`movies-filter-chip ${industry === ind.value ? 'active' : ''}`}
                  onClick={() => setIndustry(ind.value)}
                >
                  {ind.label}
                </button>
              ))}
            </div>
            <div className="movies-filter-group">
              <button
                type="button"
                className={`movies-filter-chip ${statusFilter === 'all' ? 'active' : ''}`}
                onClick={() => setStatusFilter('all')}
              >All</button>
              <button
                type="button"
                className={`movies-filter-chip ${statusFilter === 'released' ? 'active' : ''}`}
                onClick={() => setStatusFilter('released')}
              >Released</button>
              <button
                type="button"
                className={`movies-filter-chip ${statusFilter === 'upcoming' ? 'active' : ''}`}
                onClick={() => setStatusFilter('upcoming')}
              >Upcoming</button>
            </div>
            <div className="movies-filter-group lang-group">
              <button
                type="button"
                className={`movies-lang-chip ${language === '' ? 'active' : ''}`}
                onClick={() => setLanguage('')}
              >All</button>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`movies-lang-chip ${language === lang ? 'active' : ''}`}
                  onClick={() => setLanguage(lang)}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* ── 2026 Releases section (always shown when no search/filter hides them) ── */}
          {movies2026.length > 0 && statusFilter !== 'released' && !language && !industry && !search && (
            <section className="movies-section">
              <div className="movies-section-header">
                <div>
                  <p className="eyebrow">Coming in 2026</p>
                  <h2>2026 Releases</h2>
                </div>
              </div>
              <div className="movie-grid">
                {movies2026.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </div>
            </section>
          )}

          {/* ── Now Showing ── */}
          {released.length > 0 && statusFilter !== 'upcoming' && (
            <section className="movies-section">
              <div className="movies-section-header">
                <div>
                  <p className="eyebrow">In Theatres</p>
                  <h2>Now Showing</h2>
                </div>
                <span className="movies-count">{released.length} movies</span>
              </div>
              <div className="movie-grid">
                {released.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </div>
            </section>
          )}

          {/* ── Upcoming (filtered) ── */}
          {upcoming.length > 0 && statusFilter !== 'released' && (search || industry || language) && (
            <section className="movies-section">
              <div className="movies-section-header">
                <div>
                  <p className="eyebrow">Coming Soon</p>
                  <h2>Upcoming Movies</h2>
                </div>
                <span className="movies-count">{upcoming.length} movies</span>
              </div>
              <div className="movie-grid">
                {upcoming.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </div>
            </section>
          )}

          {/* ── Empty state ── */}
          {filtered.length === 0 && (
            <div className="empty-state" style={{ margin: '48px 0' }}>
              <h3>No movies found</h3>
              <p>Try adjusting your filters or search term.</p>
              <button
                className="primary-button"
                type="button"
                onClick={() => { setIndustry(''); setLanguage(''); setSearch(''); setStatusFilter('all') }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}
