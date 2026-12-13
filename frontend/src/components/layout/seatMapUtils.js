function rangeDesc(start, end) {
  const result = []
  for (let n = start; n >= end; n -= 1) {
    result.push(n)
  }
  return result
}

const ROW_ORDER = 'ABCDEFGHJKLMNPQ'

const SECTION_BLUEPRINTS = [
  {
    key: 'recliner',
    title: 'RECLINER',
    rows: [
      {
        row: 'Q',
        left: [12, 11, null, null],
        center: [10, 9, null, 8, 7, null, 6, 5, null, null, 4, 3],
        right: [null, null, 2, 1],
      },
    ],
  },
  {
    key: 'prime',
    title: 'PRIME',
    rows: ['P', 'N', 'M', 'L', 'K', 'J'].map((row) => ({
      row,
      left: rangeDesc(20, 17),
      center: rangeDesc(16, 5),
      right: rangeDesc(4, 1),
    })),
  },
  {
    key: 'executive',
    title: 'EXECUTIVE',
    rows: [
      ...['H', 'G', 'F'].map((row) => ({
        row,
        left: rangeDesc(20, 17),
        center: rangeDesc(16, 5),
        right: rangeDesc(4, 1),
      })),
      {
        row: 'E',
        left: [null, 18, 17, 16],
        center: rangeDesc(15, 4),
        right: [3, 2, 1, null],
      },
      {
        row: 'D',
        left: [null, null, 16, 15],
        center: rangeDesc(14, 3),
        right: [2, 1, null, null],
      },
    ],
  },
  {
    key: 'classic',
    title: 'CLASSIC',
    rows: ['C', 'B', 'A'].map((row) => ({
      row,
      left: [null, null, null, null],
      center: rangeDesc(12, 1),
      right: [null, null, null, null],
    })),
  },
]

const ALL_SEATS = []
SECTION_BLUEPRINTS.forEach((section) => {
  section.rows.forEach((r) => {
    const slots = [
      ...r.left.map((n) => ({ n, block: 'left' })),
      ...r.center.map((n) => ({ n, block: 'center' })),
      ...r.right.map((n) => ({ n, block: 'right' })),
    ]
    slots.forEach(({ n, block }) => {
      if (n === null) return
      const id = `${r.row}${n}`
      const isBestsellerZone =
        (block === 'center' &&
          (['P', 'N', 'M', 'L', 'K', 'J', 'H', 'G'].includes(r.row) ||
            (['A', 'B'].includes(r.row) && n >= 4 && n <= 9) ||
            (r.row === 'Q' && n >= 5 && n <= 10))) ||
        (r.row === 'P' && n >= 17)
      ALL_SEATS.push({
        id,
        row: r.row,
        number: n,
        bestseller: isBestsellerZone,
      })
    })
  })
})

export const MAX_VISUAL_SEATS = ALL_SEATS.length

export function buildSeatSections(bookedSeats = [], seatsAvailable = 0) {
  const bookedSet = new Set((bookedSeats || []).map((s) => s.toUpperCase()))
  const soldOut = seatsAvailable <= 0
  const seatMetaById = new Map(ALL_SEATS.map((s) => [s.id, s]))

  const mapSlots = (row, nums) =>
    nums.map((n) => {
      if (n === null) return null
      const id = `${row}${n}`
      const meta = seatMetaById.get(id)
      const available = !soldOut && !bookedSet.has(id)
      return {
        id,
        row,
        number: n,
        available,
        bestseller: available && Boolean(meta?.bestseller),
      }
    })

  return SECTION_BLUEPRINTS.map((section) => ({
    key: section.key,
    title: section.title,
    rows: section.rows.map((r) => ({
      row: r.row,
      left: mapSlots(r.row, r.left),
      center: mapSlots(r.row, r.center),
      right: mapSlots(r.row, r.right),
    })),
  }))
}

export function buildSeatRows(bookedSeats = [], seatsAvailable = 0) {
  const bookedSet = new Set((bookedSeats || []).map((s) => s.toUpperCase()))
  const soldOut = seatsAvailable <= 0
  const sorted = [...ALL_SEATS].sort((a, b) => {
    const rowDiff = ROW_ORDER.indexOf(a.row) - ROW_ORDER.indexOf(b.row)
    if (rowDiff !== 0) return rowDiff
    return a.number - b.number
  })

  return [
    {
      row: 'ALL',
      seats: sorted.map((s) => ({
        ...s,
        available: !soldOut && !bookedSet.has(s.id),
      })),
    },
  ]
}

export function getInitialSelectedSeats(seatsAvailable, bookedSeats = []) {
  if (seatsAvailable < 1) return []
  const all = buildSeatRows(bookedSeats, seatsAvailable)[0]?.seats || []
  const firstAvailable = all.find((seat) => seat.available)
  return firstAvailable ? [firstAvailable.id] : []
}
