import { useState } from 'react'
import { mapPlaces, mapFilters } from '../data/mapPlaces.js'

export default function MapView() {
  const [filter, setFilter] = useState('todos')
  const [selected, setSelected] = useState(null)

  const visiblePlaces = mapPlaces.filter(
    (place) => filter === 'todos' || place.type === filter
  )

  return (
    <div className="map-screen">
      <div className="map-filters">
        {mapFilters.map((f) => (
          <button
            key={f.key}
            className={`map-filter${filter === f.key ? ' map-filter-active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="map-canvas">
        <div className="map-grid" />
        <div className="map-you">
          <span className="map-you-dot" />
        </div>

        {visiblePlaces.map((place) => (
          <button
            key={place.id}
            className={`map-pin${selected?.id === place.id ? ' map-pin-active' : ''}`}
            style={{ top: place.top, left: place.left }}
            onClick={() => setSelected(place)}
            aria-label={place.name}
          >
            {place.icon}
          </button>
        ))}
      </div>

      <div className="map-result">
        {selected ? (
          <>
            <div className="map-result-icon">{selected.icon}</div>
            <div className="map-result-info">
              <p className="map-result-name">{selected.name}</p>
              <p className="map-result-distance">{selected.distance} · cómo llegar</p>
            </div>
            <button className="map-result-close" onClick={() => setSelected(null)}>
              ✗
            </button>
          </>
        ) : (
          <p className="map-result-hint">toca un pin para ver cómo llegar</p>
        )}
      </div>
    </div>
  )
}