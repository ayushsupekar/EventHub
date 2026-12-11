import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../services/api'
import Navbar from '../components/layout/Navbar'

const emptyEvent = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  date_time: '',
  ticket_price: '',
  seats_available: 0,
}

export default function AdminPage() {
  const [events, setEvents] = useState([])
  const [form, setForm] = useState(emptyEvent)
  const [editingId, setEditingId] = useState(null)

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

  useEffect(() => {
    const timer = window.setTimeout(() => loadEvents(), 0)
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
      await loadEvents()
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Event save failed')
    }
  }

  const editEvent = (event) => {
    setEditingId(event.id)
    setForm({ ...event, date_time: event.date_time.slice(0, 16) })
  }

  const deleteEvent = async (event) => {
    if (!window.confirm(`Delete ${event.name}?`)) return
    try {
      await api.delete(`/events/${event.id}`)
      toast.success('Event deleted')
      await loadEvents()
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Delete failed')
    }
  }

  const addSeats = async (event) => {
    const value = window.prompt('Number of seats to add', '50')
    const seats = Number(value)
    if (!Number.isInteger(seats) || seats < 1) return
    try {
      await api.post(`/events/${event.id}/add-seats`, { seats })
      toast.success('Seats added')
      await loadEvents()
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Unable to add seats')
    }
  }

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value })

  return (
    <>
      <Navbar />
      <main className="admin-layout">
        <aside className="admin-sidebar">
          <strong>EventHub Admin</strong>
          <p>Events</p>
        </aside>
        <section className="admin-content">
          <h1>Event Management</h1>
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
                    <td>{event.venue}</td>
                    <td>{new Date(event.date_time).toLocaleString()}</td>
                    <td>₹{event.ticket_price}</td>
                    <td>{event.seats_available}</td>
                    <td>
                      <button type="button" onClick={() => editEvent(event)}>
                        Edit
                      </button>
                      <button type="button" onClick={() => addSeats(event)}>
                        Add Seats
                      </button>
                      <button
                        className="text-danger"
                        type="button"
                        onClick={() => deleteEvent(event)}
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
    </>
  )
}
