import { useState } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import SeatMapSelector from './SeatMapSelector'
import {
  MAX_VISUAL_SEATS,
  buildSeatRows,
  getInitialSelectedSeats,
} from './seatMapUtils'

function sortSeatIds(ids) {
  return [...ids].sort((a, b) => {
    const rowDiff = a.charCodeAt(0) - b.charCodeAt(0)
    if (rowDiff !== 0) return rowDiff
    return Number(a.slice(1)) - Number(b.slice(1))
  })
}

function BookingModalContent({ event, onClose, onConfirm }) {
  const bookedSeats = event.booked_seats || []
  const [selectedSeats, setSelectedSeats] = useState(() =>
    getInitialSelectedSeats(event.seats_available, bookedSeats),
  )
  const [extraSeats, setExtraSeats] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  const tickets = selectedSeats.length + extraSeats

  const handleToggleSeat = (seatId) => {
    setExtraSeats(0)
    setSelectedSeats((current) => {
      if (current.includes(seatId)) {
        return current.filter((id) => id !== seatId)
      }
      if (current.length >= event.seats_available) {
        return current
      }
      return sortSeatIds([...current, seatId])
    })
  }

  const handleClearSeats = () => {
    setSelectedSeats([])
    setExtraSeats(0)
  }

  const increment = () => {
    if (tickets >= event.seats_available) return
    const allSeats = buildSeatRows(bookedSeats, event.seats_available).flatMap(
      (r) => r.seats,
    )
    const nextSeat = allSeats.find(
      (seat) => seat.available && !selectedSeats.includes(seat.id),
    )
    if (nextSeat) {
      setSelectedSeats((current) => sortSeatIds([...current, nextSeat.id]))
      return
    }
    setExtraSeats((count) => count + 1)
  }

  const decrement = () => {
    if (tickets <= 1) return
    if (extraSeats > 0) {
      setExtraSeats((count) => count - 1)
      return
    }
    setSelectedSeats((current) => current.slice(0, -1))
  }

  const confirm = async () => {
    if (
      !Number.isInteger(tickets) ||
      tickets < 1 ||
      tickets > event.seats_available ||
      new Date(event.date_time) <= new Date()
    ) {
      return
    }
    setSubmitting(true)
    try {
      await onConfirm(tickets, selectedSeats)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="modal modal-seat-picker"
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          className="icon-button modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={20} />
        </button>
        <p className="eyebrow">{event.category}</p>
        <h2>{event.name}</h2>
        <p className="modal-subtitle">
          {event.venue} · {new Date(event.date_time).toLocaleString()} ·{' '}
          <strong>{event.seats_available}</strong> seats left
        </p>

        <SeatMapSelector
          category={event.category}
          ticketPrice={event.ticket_price}
          seatsAvailable={event.seats_available}
          bookedSeats={bookedSeats}
          selectedSeats={selectedSeats}
          onToggleSeat={handleToggleSeat}
          onClearSeats={handleClearSeats}
        />

        <div className="bms-footer-controls">
          <div className="quantity-control quantity-control-compact">
            <button
              type="button"
              aria-label="Decrease tickets"
              onClick={decrement}
              disabled={tickets <= 1}
            >
              <Minus size={18} />
            </button>
            <strong>
              {tickets} ticket{tickets === 1 ? '' : 's'}
            </strong>
            <button
              type="button"
              aria-label="Increase tickets"
              onClick={increment}
              disabled={tickets >= event.seats_available}
            >
              <Plus size={18} />
            </button>
          </div>
          <div className="modal-total bms-modal-total">
            <span>Total</span>
            <strong>
              ₹{(Number(event.ticket_price) * tickets).toFixed(2)}
            </strong>
          </div>
          <button
            className="primary-button bms-confirm-btn"
            type="button"
            onClick={confirm}
            disabled={submitting || tickets < 1 || event.seats_available < 1}
          >
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        </div>
        {extraSeats > 0 && (
          <p className="seat-extra-note">
            +{extraSeats} additional general-admission seat
            {extraSeats > 1 ? 's' : ''} beyond the {MAX_VISUAL_SEATS}-seat
            preview map.
          </p>
        )}
      </section>
    </div>
  )
}

export default function BookingModal({ event, onClose, onConfirm }) {
  if (!event) return null
  return (
    <BookingModalContent
      key={event.id}
      event={event}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  )
}
