import { buildSeatSections } from './seatMapUtils'

function renderSeatBlock(seats, selectedSet, onToggleSeat) {
  return (
    <div className="bms-seat-block">
      {seats.map((seat, idx) => {
        if (!seat) {
          return <span className="bms-seat-spacer" key={`gap-${idx}`} />
        }
        const isSelected = selectedSet.has(seat.id)
        let stateClass = 'available'
        let statusLabel = 'Available'
        if (!seat.available) {
          stateClass = 'sold'
          statusLabel = 'Sold'
        } else if (isSelected) {
          stateClass = 'selected'
          statusLabel = 'Selected'
        } else if (seat.bestseller) {
          stateClass = 'bestseller'
          statusLabel = 'Available'
        }

        return (
          <button
            key={seat.id}
            type="button"
            className={`bms-seat-btn ${stateClass}`}
            disabled={!seat.available}
            aria-pressed={isSelected}
            aria-label={`Row ${seat.row} Seat ${seat.number} (${statusLabel})`}
            title={`${seat.id}${seat.bestseller ? ' · Bestseller' : ''}`}
            onClick={() => onToggleSeat(seat.id)}
          >
            {seat.available ? seat.number : ''}
          </button>
        )
      })}
    </div>
  )
}

export default function SeatMapSelector({
  category,
  ticketPrice,
  seatsAvailable,
  bookedSeats,
  selectedSeats,
  onToggleSeat,
  onClearSeats,
}) {
  const sections = buildSeatSections(bookedSeats, seatsAvailable)
  const selectedSet = new Set(selectedSeats)
  const formattedPrice = `Rs. ${Number(ticketPrice || 0).toFixed(2)}`
  const screenCaption =
    category === 'movie'
      ? 'All eyes this way please!'
      : 'Stage this way — All eyes here!'

  return (
    <div className="bms-map-wrapper">
      <div className="bms-map-scroll">
        <div
          className="bms-auditorium"
          role="group"
          aria-label="Interactive seat map"
        >
          {sections.map((section) => (
            <div className="bms-section" key={section.key}>
              <div className="bms-section-header">
                <span>
                  {section.title} {formattedPrice}
                </span>
              </div>
              <div className="bms-section-rows">
                {section.rows.map((r) => (
                  <div className="bms-row" key={r.row}>
                    <span className="bms-row-label" aria-hidden="true">
                      {r.row}
                    </span>
                    <div className="bms-row-blocks">
                      {renderSeatBlock(r.left, selectedSet, onToggleSeat)}
                      <span className="bms-aisle" aria-hidden="true" />
                      {renderSeatBlock(r.center, selectedSet, onToggleSeat)}
                      <span className="bms-aisle" aria-hidden="true" />
                      {renderSeatBlock(r.right, selectedSet, onToggleSeat)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="bms-screen-area" aria-hidden="true">
            <div className="bms-screen-bar" />
            <span>{screenCaption}</span>
          </div>
        </div>
      </div>

      <div className="bms-legend" aria-label="Seat legend">
        <span>
          <i className="bms-swatch bestseller" aria-hidden="true" />
          Bestseller
        </span>
        <span>
          <i className="bms-swatch available" aria-hidden="true" />
          Available
        </span>
        <span>
          <i className="bms-swatch selected" aria-hidden="true" />
          Selected
        </span>
        <span>
          <i className="bms-swatch sold" aria-hidden="true" />
          Sold
        </span>
      </div>

      <div className="seat-selection-bar">
        <div className="seat-selection-pills">
          <span className="seat-selection-label">Selected seats:</span>
          {selectedSeats.length > 0 ? (
            selectedSeats.map((id) => (
              <span className="seat-pill" key={id}>
                {id}
              </span>
            ))
          ) : (
            <span className="seat-selection-empty">
              Tap seats above to pick
            </span>
          )}
        </div>
        {selectedSeats.length > 0 && (
          <button
            type="button"
            className="seat-clear-btn"
            onClick={onClearSeats}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  )
}
