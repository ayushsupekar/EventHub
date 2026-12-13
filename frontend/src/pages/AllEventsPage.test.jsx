import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../services/api'
import AllEventsPage from './AllEventsPage'

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ user: null, logout: vi.fn() }),
}))

vi.mock('../hooks/useCity', () => ({
  useCity: () => ({
    city: 'Vadodara',
    cities: ['Vadodara', 'Mumbai'],
    setCity: vi.fn(),
  }),
}))

describe('AllEventsPage hero header and search', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({ data: { results: [], count: 0 } })
  })

  it('renders dark hero title bar, Back/Home navigation, and hero search bar for categories', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/events?category=sports']}>
        <Routes>
          <Route path="/events" element={<AllEventsPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Sports' }),
    ).toBeInTheDocument()
    const pageNav = screen.getByRole('navigation', { name: 'Page navigation' })
    expect(within(pageNav).getByRole('button', { name: /back/i })).toBeInTheDocument()
    expect(within(pageNav).getByRole('link', { name: /home/i })).toHaveAttribute(
      'href',
      '/',
    )

    const heroSearch = screen.getByPlaceholderText('Search sports…')
    expect(heroSearch).toBeInTheDocument()

    await user.type(heroSearch, 'Cricket')
    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/events/search', {
        params: expect.objectContaining({
          category: 'sports',
          name: 'Cricket',
          city: 'Vadodara',
        }),
      })
    })
  })
})
