import { useState } from 'react'
import { X } from 'lucide-react'

export default function AddSeatsModal({ event, onClose, onSubmit }) {
  const [seats, setSeats] = useState(50)
  if (!event) return null

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
      >
        <button
          className="icon-button modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={20} />
        </button>
        <p className="eyebrow">Inventory</p>
        <h2 id="add-seats-title">Add seats to {event.name}</h2>
        <label className="modal-field">
          Number of seats
          <input
            type="number"
            min="1"
            step="1"
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
          />
        </label>
        <button
          className="primary-button full-width"
          type="button"
          disabled={!Number.isInteger(seats) || seats < 1}
          onClick={() => onSubmit(seats)}
        >
          Add Seats
        </button>
      </section>
    </div>
  )
}
