import { useState } from 'react'
import { Minus, Plus, X } from 'lucide-react'

function BookingModalContent({ event, onClose, onConfirm }) {
  const [tickets, setTickets] = useState(1)
  const [submitting, setSubmitting] = useState(false)

  const increment = () =>
    setTickets((value) => Math.min(value + 1, event.seats_available))
  const decrement = () => setTickets((value) => Math.max(1, value - 1))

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
    await onConfirm(tickets)
    setSubmitting(false)
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="modal"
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
        <p>{event.venue}</p>
        <p>{new Date(event.date_time).toLocaleString()}</p>
        <div className="quantity-control">
          <button type="button" onClick={decrement} disabled={tickets === 1}>
            <Minus size={18} />
          </button>
          <strong>{tickets}</strong>
          <button
            type="button"
            onClick={increment}
            disabled={tickets >= event.seats_available}
          >
            <Plus size={18} />
          </button>
        </div>
        <div className="modal-total">
          <span>Total</span>
          <strong>₹{(Number(event.ticket_price) * tickets).toFixed(2)}</strong>
        </div>
        <button
          className="primary-button full-width"
          type="button"
          onClick={confirm}
          disabled={submitting || event.seats_available < 1}
        >
          {submitting ? 'Booking...' : 'Confirm Booking'}
        </button>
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
