import { useState } from 'react'
import { X } from 'lucide-react'

function AddSeatsModalContent({ event, onClose, onSubmit }) {
  const [seatsInput, setSeatsInput] = useState('50')
  const [submitting, setSubmitting] = useState(false)

  const trimmed = seatsInput.trim()
  const seats = trimmed ? Number(trimmed) : NaN
  const isValid = Number.isInteger(seats) && seats >= 1

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isValid || submitting) return
    setSubmitting(true)
    try {
      await onSubmit(seats)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={() => !submitting && onClose()}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          className="icon-button modal-close"
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close"
        >
          <X size={20} />
        </button>
        <p className="eyebrow">Inventory</p>
        <h2 id="add-seats-title">Add seats to {event.name}</h2>
        <p>
          Current available seats: <strong>{event.seats_available}</strong>
          {isValid && (
            <>
              {' '}
              → New total:{' '}
              <strong>{Number(event.seats_available) + seats}</strong>
            </>
          )}
        </p>
        <form onSubmit={handleSubmit}>
          <label className="modal-field">
            Number of seats
            <input
              type="number"
              min="1"
              step="1"
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              disabled={submitting}
              required
            />
          </label>
          <button
            className="primary-button full-width"
            type="submit"
            disabled={!isValid || submitting}
          >
            {submitting ? 'Adding Seats...' : 'Add Seats'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default function AddSeatsModal({ event, onClose, onSubmit }) {
  if (!event) return null
  return (
    <AddSeatsModalContent
      key={event.id}
      event={event}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  )
}
