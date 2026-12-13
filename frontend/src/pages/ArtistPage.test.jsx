import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../services/api'
import ArtistPage from './ArtistPage'

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ user: null, logout: vi.fn() }),
}))

vi.mock('../hooks/useCity', () => ({
  useCity: () => ({ city: '', setCity: vi.fn(), cities: [] }),
}))

const artistPayload = {
  slug: 'zakir-khan',
  name: 'Zakir Khan',
  profession: 'Stand-up Comedian',
  languages: 'Hindi, English',
  category: 'comedy',
  profile_image: '/images/artists/zakir-profile.jpg',
  banner_image: '/images/artists/zakir-banner.jpg',
  biography: 'Storyteller and stand-up comedian.',
  upcoming_shows: [
    {
      id: 1,
      event_code: 'EVT-SEED-005',
      name: 'Zakir Khan – Haq Se Single',
      venue: 'Siri Fort Auditorium',
      city: 'Delhi',
      description:
        '[Demo Schedule] Zakir Khan brings his signature storytelling special.',
      poster_url: '/images/comedy/evt-seed-005.jpg',
      date_time: '2027-05-10T19:00:00+05:30',
      ticket_price: '599.00',
      seats_available: 120,
      booked_seats: [],
    },
    {
      id: 2,
      event_code: 'EVT-SEED-116',
      name: 'Zakir Khan – Haq Se Single',
      venue: 'Shanmukhananda Hall',
      city: 'Mumbai',
      description:
        '[Demo Schedule] Zakir Khan brings his signature storytelling special.',
      poster_url: '/images/comedy/evt-seed-005.jpg',
      date_time: '2027-05-14T20:00:00+05:30',
      ticket_price: '649.00',
      seats_available: 80,
      booked_seats: [],
    },
  ],
}

describe('ArtistPage grouped shows and schedule selection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockImplementation((url) => {
      if (url === '/config/payment-mode') {
        return Promise.resolve({ data: { payment_enabled: false } })
      }
      if (url === '/artists/zakir-khan') {
        return Promise.resolve({ data: artistPayload })
      }
      return Promise.resolve({ data: {} })
    })
  })

  it('groups multi-city performances under one card with show poster and opens city/venue/date selector', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/artists/zakir-khan']}>
        <Routes>
          <Route path="/artists/:slug" element={<ArtistPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Zakir Khan – Haq Se Single',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('heading', { name: 'Zakir Khan – Haq Se Single' }),
    ).toHaveLength(1)
    expect(screen.getByText('2 Cities')).toBeInTheDocument()
    expect(screen.getByText('Demo schedules & prices')).toBeInTheDocument()

    const showPoster = screen.getByAltText('Zakir Khan – Haq Se Single')
    expect(showPoster).toHaveAttribute('src', '/images/comedy/evt-seed-005.jpg')
    expect(showPoster.getAttribute('src')).not.toBe(artistPayload.profile_image)

    await user.click(
      screen.getByRole('button', { name: /select city & book/i }),
    )

    expect(
      screen.getByRole('group', { name: /select city/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('group', { name: /select venue/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('group', { name: /select date and time/i }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mumbai' }))
    expect(
      screen.getByRole('button', { name: 'Shanmukhananda Hall' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('₹649.00')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: /select seats & book/i }),
    )

    await waitFor(() => {
      expect(
        screen.getByRole('group', { name: /interactive seat map/i }),
      ).toBeInTheDocument()
    })
  })
})
