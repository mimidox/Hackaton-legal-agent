import { useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { findNearbyLegalPlaces, mapCenter, mapFilters } from '../data/mapPlaces.js'
import 'leaflet/dist/leaflet.css'

const placeIcons = {
  tribunal: '🏛️',
  abogado: '⚖️',
  notaría: '📝',
  defensoría: '🛡️',
}

function createPlaceIcon(type, active = false) {
  return L.divIcon({
    className: 'legal-map-pin-wrap',
    html: `<span class="legal-map-pin${active ? ' legal-map-pin-active' : ''}">${placeIcons[type]}</span>`,
    iconSize: [38, 44],
    iconAnchor: [19, 40],
    popupAnchor: [0, -38],
  })
}

const userIcon = L.divIcon({
  className: 'legal-map-user-wrap',
  html: '<span class="legal-map-user-dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})

function MapCenter({ center }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center, 14)
  }, [center, map])

  return null
}

function getDistanceLabel(distance) {
  if (distance < 1) return `${Math.round(distance * 1000)} m`
  return `${distance.toFixed(1)} km`
}

export default function MapView() {
  const [filter, setFilter] = useState('todos')
  const [selected, setSelected] = useState(null)
  const [center, setCenter] = useState(mapCenter)
  const [userLocation, setUserLocation] = useState(null)
  const [places, setPlaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [locationMessage, setLocationMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadPlaces() {
      setLoading(true)
      setError('')
      setPlaces([])

      try {
        const nearbyPlaces = await findNearbyLegalPlaces(
          center[0],
          center[1],
          controller.signal,
        )
        setPlaces(nearbyPlaces)
      } catch (loadError) {
        if (loadError.name !== 'AbortError') {
          setError(`No se pudieron cargar los lugares: ${loadError.message}`)
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadPlaces()
    return () => controller.abort()
  }, [center])

  const visiblePlaces = useMemo(
    () => places.filter((place) => filter === 'todos' || place.type === filter),
    [filter, places],
  )

  function useMyLocation() {
    setLocationMessage('')

    if (!navigator.geolocation) {
      setLocationMessage('Tu navegador no permite obtener la ubicación.')
      return
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const nextCenter = [coords.latitude, coords.longitude]
        setUserLocation(nextCenter)
        setCenter(nextCenter)
        setSelected(null)
      },
      (locationError) => {
        setLocationMessage(`No se pudo obtener tu ubicación: ${locationError.message}`)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const directionsUrl = selected
    && userLocation
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${encodeURIComponent(`${userLocation[0]},${userLocation[1]};${selected.lat},${selected.lon}`)}`
    : null

  return (
    <div className="map-screen">
      <div className="map-toolbar">
        <div className="map-filters" aria-label="Filtrar lugares">
          {mapFilters.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`map-filter${filter === item.key ? ' map-filter-active' : ''}`}
              onClick={() => setFilter(item.key)}
              aria-pressed={filter === item.key}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button className="map-location-button" type="button" onClick={useMyLocation}>
          ◎ Mi ubicación
        </button>
      </div>

      {locationMessage && <p className="map-message" role="status">{locationMessage}</p>}

      <div className="map-canvas">
        <MapContainer
          center={center}
          zoom={14}
          scrollWheelZoom
          className="legal-map"
        >
          <MapCenter center={center} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {userLocation && (
            <Marker position={userLocation} icon={userIcon} title="Tu ubicación" />
          )}
          {visiblePlaces.map((place) => (
            <Marker
              key={`${place.osmType}-${place.id}`}
              position={[place.lat, place.lon]}
              icon={createPlaceIcon(
                place.type,
                selected?.id === place.id && selected?.osmType === place.osmType,
              )}
              eventHandlers={{ click: () => setSelected(place) }}
            >
              <Popup>
                <strong>{place.name}</strong>
                <br />
                {place.label} · {getDistanceLabel(place.distance)}
              </Popup>
            </Marker>
          ))}
        </MapContainer>
        {loading && <div className="map-status">Buscando lugares cercanos…</div>}
        {!loading && !error && visiblePlaces.length === 0 && (
          <div className="map-status">No encontramos lugares de este tipo en la zona.</div>
        )}
      </div>

      {error && (
        <p className="map-message map-message-error" role="alert">
          {error}{' '}
          <button
            className="map-retry"
            type="button"
            onClick={() => setCenter((current) => [...current])}
          >
            Reintentar
          </button>
        </p>
      )}

      <div className="map-result" aria-live="polite">
        {selected ? (
          <>
            <div className="map-result-icon">{placeIcons[selected.type]}</div>
            <div className="map-result-info">
              <p className="map-result-name">{selected.name}</p>
              <p className="map-result-distance">
                {selected.label} · {getDistanceLabel(selected.distance)}
              </p>
            </div>
            {directionsUrl ? (
              <a className="map-directions" href={directionsUrl} target="_blank" rel="noreferrer">
                Cómo llegar
              </a>
            ) : (
              <span className="map-directions-hint">Usa mi ubicación para ruta</span>
            )}
            <button
              className="map-result-close"
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Cerrar lugar seleccionado"
            >
              ✗
            </button>
          </>
        ) : (
          <p className="map-result-hint">
            {loading ? 'Cargando lugares legales…' : `${visiblePlaces.length} lugares legales en el mapa`}
          </p>
        )}
      </div>
    </div>
  )
}
