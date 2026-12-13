import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import BackButton from './BackButton'

describe('BackButton', () => {
  afterEach(() => {
    window.history.replaceState(null, '')
  })

  it('navigates to fallback route when opened directly without in-app history', async () => {
    const user = userEvent.setup()
    window.history.replaceState({ idx: 0 }, '')

    render(
      <MemoryRouter initialEntries={['/movies/kantara']}>
        <Routes>
          <Route path="/" element={<div>Home Page</div>} />
          <Route path="/movies" element={<div>Movies Catalog</div>} />
          <Route
            path="/movies/kantara"
            element={<BackButton fallbackTo="/movies" variant="dark" />}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute(
      'href',
      '/',
    )
    await user.click(screen.getByRole('button', { name: /back/i }))
    expect(screen.getByText('Movies Catalog')).toBeInTheDocument()
  })

  it('uses router history step back when in-app history exists', async () => {
    const user = userEvent.setup()
    window.history.replaceState({ idx: 2 }, '')

    render(
      <MemoryRouter initialEntries={['/events', '/events/99']} initialIndex={1}>
        <Routes>
          <Route path="/events" element={<div>Events Page</div>} />
          <Route
            path="/events/99"
            element={<BackButton fallbackTo="/" />}
          />
        </Routes>
      </MemoryRouter>,
    )

    const homeLink = screen.getByRole('link', { name: /home/i })
    expect(homeLink).toHaveAttribute('href', '/')
    await user.click(screen.getByRole('button', { name: /back/i }))
    expect(screen.getByText('Events Page')).toBeInTheDocument()
  })
})
