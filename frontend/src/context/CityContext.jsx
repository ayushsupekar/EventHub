import { useEffect, useState } from 'react'
import { CityContext } from './cityContext'
import api from '../services/api'

export function CityProvider({ children }) {
  const [city, setCityState] = useState(
    () => localStorage.getItem('eventhub_city') || '',
  )
  const [cities, setCities] = useState([])

  const setCity = (nextCity) => {
    const normalized = nextCity?.trim() || ''
    setCityState(normalized)
    if (normalized) {
      localStorage.setItem('eventhub_city', normalized)
      api
        .patch('/auth/me', { preferred_city: normalized })
        .catch(() => undefined)
    } else {
      localStorage.removeItem('eventhub_city')
      api.patch('/auth/me', { preferred_city: '' }).catch(() => undefined)
    }
  }

  useEffect(() => {
    api
      .get('/auth/me')
      .then((response) => {
        const preferred = response.data.preferred_city
        if (preferred && !localStorage.getItem('eventhub_city'))
          setCity(preferred)
      })
      .catch(() => undefined)
    fetch(
      (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api') +
        '/events/cities',
    )
      .then((response) => (response.ok ? response.json() : { cities: [] }))
      .then((data) => setCities(data.cities || []))
      .catch(() => setCities([]))
  }, [])

  return (
    <CityContext.Provider value={{ city, setCity, cities, setCities }}>
      {children}
    </CityContext.Provider>
  )
}
