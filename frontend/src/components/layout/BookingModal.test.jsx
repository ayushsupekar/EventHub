import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import BookingModal from './BookingModal'

const sampleEvent = {
  id: 10,
  name: 'Indie Music Night',
  category: 'concert',
  venue: 'Phoenix Arena',
  date_time: '2027-06-15T19:00:00+05:30',
  ticket_price: '500.00',
  seats_available: 3,
  booked_seats: [],
}

describe('BookingModal seat selection visualization', () => {
  it('shows zero sold seats when no real bookings exist and pre-selects A1', () => {
    render(
      <BookingModal
        event={sampleEvent}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('group', { name: /interactive seat map/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/RECLINER Rs\. 500\.00/i)).toBeInTheDocument()
    expect(screen.getByText(/PRIME Rs\. 500\.00/i)).toBeInTheDocument()
    expect(screen.getByText(/EXECUTIVE Rs\. 500\.00/i)).toBeInTheDocument()
    expect(screen.getByText(/CLASSIC Rs\. 500\.00/i)).toBeInTheDocument()
    expect(screen.getByText(/Stage this way/i)).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Row A Seat 1 (Selected)' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', { name: 'Row A Seat 4 (Available)' }),
    ).toBeEnabled()
    expect(screen.queryByRole('button', { name: /\(Sold\)/ })).toBeNull()
    expect(screen.getByText('1 ticket')).toBeInTheDocument()
    expect(screen.getByText('₹500.00')).toBeInTheDocument()
  })

  it('marks only actually booked_seats as Sold and skips them for pre-selection', () => {
    const partiallyBookedEvent = {
      ...sampleEvent,
      seats_available: 10,
      booked_seats: ['A1', 'A2'],
    }
    render(
      <BookingModal
        event={partiallyBookedEvent}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'Row A Seat 1 (Sold)' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Row A Seat 2 (Sold)' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Row A Seat 3 (Selected)' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', { name: 'Row A Seat 4 (Available)' }),
    ).toBeEnabled()
  })

  it('toggles seats on click, enforces seats_available limit, and submits selected seats', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(
      <BookingModal
        event={sampleEvent}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />,
    )

    await user.click(
      screen.getByRole('button', { name: 'Row A Seat 2 (Available)' }),
    )
    expect(screen.getByText('2 tickets')).toBeInTheDocument()
    expect(screen.getByText('₹1000.00')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Row A Seat 3 (Available)' }),
    )
    expect(screen.getByText('3 tickets')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /increase tickets/i }),
    ).toBeDisabled()

    await user.click(
      screen.getByRole('button', { name: 'Row A Seat 2 (Selected)' }),
    )
    expect(screen.getByText('2 tickets')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /confirm booking/i }))
    expect(onConfirm).toHaveBeenCalledWith(2, ['A1', 'A3'])
  })

  it('syncs stepper buttons with the seat map and supports clearing selection', async () => {
    const user = userEvent.setup()
    render(
      <BookingModal
        event={sampleEvent}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /increase tickets/i }))
    expect(
      screen.getByRole('button', { name: 'Row A Seat 2 (Selected)' }),
    ).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: /decrease tickets/i }))
    expect(
      screen.getByRole('button', { name: 'Row A Seat 2 (Available)' }),
    ).toHaveAttribute('aria-pressed', 'false')

    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.getByText('0 tickets')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /confirm booking/i }),
    ).toBeDisabled()
  })
})
