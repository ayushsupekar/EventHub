export function normalizeShowTitle(name = '') {
  return name.replace(/\s*\([^)]*\)\s*$/, '').trim()
}

export function stripDemoTag(description = '') {
  return description
    .replace(/^\[Demo(?:\s+Schedule|\s+Event)?\]\s*/i, '')
    .trim()
}

export function isDemoEvent(event) {
  return (
    Boolean(event?.event_code?.startsWith('EVT-SEED-')) ||
    /^\[Demo/i.test(event?.description || '')
  )
}

export function groupUpcomingShows(events = []) {
  const groups = new Map()
  const seenSlots = new Set()

  const sorted = [...events].sort(
    (a, b) => new Date(a.date_time) - new Date(b.date_time),
  )

  for (const event of sorted) {
    const title = normalizeShowTitle(event.name) || event.name
    const key = title.toLowerCase()
    const slotKey = `${key}|${(event.city || '').toLowerCase()}|${(event.venue || '').toLowerCase()}|${event.date_time}`
    if (seenSlots.has(slotKey)) continue
    seenSlots.add(slotKey)

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        title,
        poster_url: event.poster_url || '',
        description: stripDemoTag(event.description || ''),
        isDemo: isDemoEvent(event),
        performances: [],
      })
    }

    const group = groups.get(key)
    if (!group.poster_url && event.poster_url) {
      group.poster_url = event.poster_url
    }
    if (!group.description && event.description) {
      group.description = stripDemoTag(event.description)
    }
    if (isDemoEvent(event)) {
      group.isDemo = true
    }
    group.performances.push(event)
  }

  return Array.from(groups.values()).map((group) => {
    const cities = Array.from(
      new Set(group.performances.map((p) => p.city).filter(Boolean)),
    )
    const prices = group.performances
      .map((p) => Number(p.ticket_price))
      .filter((n) => Number.isFinite(n))
    const minPrice = prices.length ? Math.min(...prices) : 0
    const availableCount = group.performances.filter(
      (p) => p.seats_available > 0 && new Date(p.date_time) > new Date(),
    ).length

    return {
      ...group,
      cities,
      minPrice,
      availableCount,
      allUnavailable: availableCount === 0,
    }
  })
}
