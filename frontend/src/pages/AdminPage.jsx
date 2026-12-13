import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../services/api'
import NavbarTwoLevel from '../components/layout/NavbarTwoLevel'
import AddSeatsModal from '../components/layout/AddSeatsModal'
import BackButton from '../components/common/BackButton'
import ConfirmDialog from '../components/layout/ConfirmDialog'

const emptyEvent = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  date_time: '',
  ticket_price: '',
  seats_available: 0,
  city: '',
  state: '',
  description: '',
  poster_url: '',
  banner_url: '',
}

export default function AdminPage() {
  const [events, setEvents] = useState([])
  const [form, setForm] = useState(emptyEvent)
  const [editingId, setEditingId] = useState(null)
  const [addSeatsEvent, setAddSeatsEvent] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [stats, setStats] = useState(null)

  const loadEvents = async () => {
    try {
      const response = await api.get('/admin/events')
      setEvents(response.data.results || response.data)
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message || 'Unable to load events',
      )
    }
  }

  const loadStats = async () => {
    try {
      const response = await api.get('/admin/dashboard')
      setStats(response.data)
    } catch {
      setStats(null)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadEvents()
      loadStats()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  const submit = async (event) => {
    event.preventDefault()
    try {
      if (editingId) await api.put(`/events/${editingId}`, form)
      else await api.post('/events', form)
      toast.success(editingId ? 'Event updated' : 'Event created')
      setForm(emptyEvent)
      setEditingId(null)
      await Promise.all([loadEvents(), loadStats()])
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Event save failed')
    }
  }

  const editEvent = (event) => {
    setEditingId(event.id)
    setForm({ ...event, date_time: event.date_time.slice(0, 16) })
  }

  const deleteEvent = async () => {
    if (!deleteTarget) return
    try {
      await api.delete(`/events/${deleteTarget.id}`)
      toast.success('Event deleted')
      setDeleteTarget(null)
      await Promise.all([loadEvents(), loadStats()])
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Delete failed')
    }
  }

  const addSeats = async (seats) => {
    if (!addSeatsEvent) return
    try {
      await api.post(`/events/${addSeatsEvent.id}/add-seats`, { seats })
      toast.success('Seats added')
      setAddSeatsEvent(null)
      await Promise.all([loadEvents(), loadStats()])
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Unable to add seats')
    }
  }

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value })

  return (
    <>
      <NavbarTwoLevel />
      <main className="admin-layout">
        <aside className="admin-sidebar">
          <strong>EventHub Admin</strong>
          <p>Events</p>
        </aside>
        <section className="admin-content">
          <BackButton fallbackTo="/" className="page-back-bar-spacer" />
          <h1>Event Management</h1>
          {stats && (
            <div className="admin-stat-grid">
              <article>
                <strong>{stats.total_events}</strong>
                <span>Total events</span>
              </article>
              <article>
                <strong>{stats.upcoming_events}</strong>
                <span>Upcoming events</span>
              </article>
              <article>
                <strong>{stats.total_bookings}</strong>
                <span>Total bookings</span>
              </article>
              <article>
                <strong>{stats.confirmed_bookings}</strong>
                <span>Confirmed</span>
              </article>
              <article>
                <strong>{stats.cancelled_bookings}</strong>
                <span>Cancelled</span>
              </article>
              <article>
                <strong>{stats.available_seats}</strong>
                <span>Available seats</span>
              </article>
              <article>
                <strong>₹{stats.simulated_revenue}</strong>
                <span>Simulated revenue</span>
              </article>
            </div>
          )}
          <form className="event-form" onSubmit={submit}>
            <input
              placeholder="Event code"
              value={form.event_code}
              onChange={update('event_code')}
              required
            />
            <input
              placeholder="Event name"
              value={form.name}
              onChange={update('name')}
              required
            />
            <input
              placeholder="Venue"
              value={form.venue}
              onChange={update('venue')}
              required
            />
            <input
              placeholder="City"
              value={form.city}
              onChange={update('city')}
            />
            <input
              placeholder="State"
              value={form.state}
              onChange={update('state')}
            />
            <textarea
              placeholder="Event description"
              value={form.description}
              onChange={update('description')}
            />
            <input
              placeholder="Poster URL"
              value={form.poster_url}
              onChange={update('poster_url')}
            />
            <input
              placeholder="Banner URL"
              value={form.banner_url}
              onChange={update('banner_url')}
            />
            <select value={form.category} onChange={update('category')}>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
              <option value="comedy">Comedy</option>
              <option value="workshop">Workshop</option>
              <option value="festival">Festival</option>
              <option value="other">Other</option>
            </select>
            <input
              type="datetime-local"
              value={form.date_time}
              onChange={update('date_time')}
              required
            />
            <input
              type="number"
              step="0.01"
              placeholder="Ticket price"
              value={form.ticket_price}
              onChange={update('ticket_price')}
              required
            />
            <input
              type="number"
              min="0"
              placeholder="Seats"
              value={form.seats_available}
              onChange={update('seats_available')}
              required
            />
            <button className="primary-button" type="submit">
              {editingId ? 'Update Event' : 'Add Event'}
            </button>
          </form>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>City</th>
                  <th>Venue</th>
                  <th>Date</th>
                  <th>Price</th>
                  <th>Seats</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td>{event.event_code}</td>
                    <td>{event.name}</td>
                    <td>{event.category}</td>
                    <td>{event.city || '-'}</td>
                    <td>{event.venue}</td>
                    <td>{new Date(event.date_time).toLocaleString()}</td>
                    <td>₹{event.ticket_price}</td>
                    <td>{event.seats_available}</td>
                    <td>
                      <button type="button" onClick={() => editEvent(event)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddSeatsEvent(event)}
                      >
                        Add Seats
                      </button>
                      <button
                        className="text-danger"
                        type="button"
                        onClick={() => setDeleteTarget(event)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <AddSeatsModal
        event={addSeatsEvent}
        onClose={() => setAddSeatsEvent(null)}
        onSubmit={addSeats}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event"
        message={deleteTarget ? `Delete ${deleteTarget.name}?` : ''}
        confirmLabel="Delete Event"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deleteEvent}
      />
    </>
  )
}
