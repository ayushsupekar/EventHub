import { useMemo, useState } from 'react'
import { LocateFixed, MapPin, Search, X } from 'lucide-react'
import { useCity } from '../../hooks/useCity'

const suggestedCities = [
  'Mumbai',
  'Pune',
  'Vadodara',
  'Ahmedabad',
  'Surat',
  'Delhi',
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Nagpur',
  'Jaipur',
]

export default function CitySelectionModal({ open, onClose }) {
  const { city, setCity, cities } = useCity()
  const [query, setQuery] = useState('')

  const availableSet = useMemo(
    () => new Set(cities.map((item) => item.toLowerCase())),
    [cities],
  )
  const filteredSuggested = suggestedCities.filter((item) =>
    item.toLowerCase().includes(query.toLowerCase()),
  )

  const selectCity = (selected) => {
    setCity(selected)
    onClose()
  }

  const detectLocation = () => {
    if (!navigator.geolocation) {
      alert('Location detection is not supported by this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
          )
          const data = await response.json()
          const detected =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            data.address?.state_district
          const match = [...new Set([...cities, ...suggestedCities])].find(
            (item) => item.toLowerCase() === detected?.toLowerCase(),
          )
          if (match) selectCity(match)
          else
            alert(
              'Your detected city is not in the supported city list. Please choose manually.',
            )
        } catch {
          alert(
            'Location could not be resolved. Please choose a city manually.',
          )
        }
      },
      () =>
        alert(
          'Location permission was denied or unavailable. Please choose a city manually.',
        ),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="city-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="city-title"
      >
        <div className="city-modal-header">
          <div>
            <p className="eyebrow">Choose location</p>
            <h2 id="city-title">Select your city</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>
        <label className="city-search">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search for a city"
          />
        </label>
        <button
          className="detect-location"
          type="button"
          onClick={detectLocation}
        >
          <LocateFixed size={18} /> Detect My Location
        </button>
        <button
          className="all-cities-button"
          type="button"
          onClick={() => selectCity('')}
        >
          <MapPin size={18} /> All Cities {city === '' && '✓'}
        </button>
        <p className="city-section-label">Available cities</p>
        <div className="city-grid">
          {cities
            .filter((item) => item.toLowerCase().includes(query.toLowerCase()))
            .map((item) => (
              <button
                type="button"
                className={
                  city.toLowerCase() === item.toLowerCase() ? 'active' : ''
                }
                key={item}
                onClick={() => selectCity(item)}
              >
                {item}
              </button>
            ))}
        </div>
        <p className="city-section-label">Popular cities</p>
        <div className="city-grid">
          {filteredSuggested.map((item) => (
            <button
              type="button"
              className={`${availableSet.has(item.toLowerCase()) ? 'available' : ''} ${city.toLowerCase() === item.toLowerCase() ? 'active' : ''}`}
              key={item}
              onClick={() => selectCity(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
