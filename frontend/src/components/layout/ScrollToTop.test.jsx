import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import ScrollToTop from './ScrollToTop'

describe('ScrollToTop', () => {
  it('scrolls immediately to top on route and query navigation', async () => {
    const user = userEvent.setup()
    const scrollToSpy = vi
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => {})

    render(
      <MemoryRouter initialEntries={['/']}>
        <ScrollToTop />
        <nav>
          <Link to="/events?category=concert">Concerts</Link>
          <Link to="/movies">Movies</Link>
        </nav>
        <Routes>
          <Route path="/" element={<div>Home</div>} />
          <Route path="/events" element={<div>Events</div>} />
          <Route path="/movies" element={<div>Movies</div>} />
        </Routes>
      </MemoryRouter>,
    )

    scrollToSpy.mockClear()

    await user.click(screen.getByRole('link', { name: 'Concerts' }))
    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: 'instant',
    })

    scrollToSpy.mockClear()

    await user.click(screen.getByRole('link', { name: 'Movies' }))
    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: 'instant',
    })

    scrollToSpy.mockRestore()
  })
})
