import { useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { findNearbyLegalPlaces, getFallbackPlaces, mapCenter, mapFilters, placeTypeKeys } from '../data/mapPlaces.js'
import { useI18n } from '../i18n.jsx'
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

// Si Overpass no responde en este tiempo se muestran los lugares guardados.
const OVERPASS_TIMEOUT_MS = 10000

function getDistanceLabel(distance, locale) {
  if (distance < 1) return `${Math.round(distance * 1000)} m`
  return `${distance.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`
}

export default function MapView() {
  const { t, locale } = useI18n()
  // Nombre del lugar; si OpenStreetMap no tiene nombre, el tipo traducido.
  const placeName = (place) => place.name || t(placeTypeKeys[place.type])
  const [filter, setFilter] = useState('todos')
  const [selected, setSelected] = useState(null)
  const [center, setCenter] = useState(mapCenter)
  const [userLocation, setUserLocation] = useState(null)
  const [places, setPlaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [usingFallback, setUsingFallback] = useState(false)
  const [locationMessage, setLocationMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    const timer = window.setTimeout(() => controller.abort(), OVERPASS_TIMEOUT_MS)

    async function loadPlaces() {
      setLoading(true)
      setUsingFallback(false)
      setPlaces([])

      try {
        const nearbyPlaces = await findNearbyLegalPlaces(
          center[0],
          center[1],
          controller.signal,
        )
        if (!cancelled) setPlaces(nearbyPlaces)
      } catch {
        // Error de red, respuesta con error o más de 10 s: lista guardada.
        if (!cancelled) {
          setPlaces(getFallbackPlaces(center[0], center[1]))
          setUsingFallback(true)
        }
      } finally {
        window.clearTimeout(timer)
        if (!cancelled) setLoading(false)
      }
    }

    loadPlaces()
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [center])

  const visiblePlaces = useMemo(
    () => places.filter((place) => filter === 'todos' || place.type === filter),
    [filter, places],
  )

  function useMyLocation() {
    setLocationMessage('')

    if (!navigator.geolocation) {
      setLocationMessage(t('map.error.noGeo'))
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
        setLocationMessage(t('map.error.location', { message: locationError.message }))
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
        <div className="map-filters" aria-label={t('map.filtersAria')}>
          {mapFilters.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`map-filter${filter === item.key ? ' map-filter-active' : ''}`}
              onClick={() => setFilter(item.key)}
              aria-pressed={filter === item.key}
            >
              {t(item.label)}
            </button>
          ))}
        </div>
        <button className="map-location-button" type="button" onClick={useMyLocation}>
          {t('map.myLocation')}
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
            <Marker position={userLocation} icon={userIcon} title={t('map.youAreHere')} />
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
                <strong>{placeName(place)}</strong>
                <br />
                {t(placeTypeKeys[place.type])} · {getDistanceLabel(place.distance, locale)}
              </Popup>
            </Marker>
          ))}
        </MapContainer>
        {loading && <div className="map-status">{t('map.loading')}</div>}
        {!loading && visiblePlaces.length === 0 && (
          <div className="map-status">{t('map.noneOfType')}</div>
        )}
      </div>

      {usingFallback && (
        <p className="map-message map-notice" role="status">
          {t('map.fallbackNotice')}{' '}
          <button
            className="map-retry"
            type="button"
            onClick={() => setCenter((current) => [...current])}
          >
            {t('map.retry')}
          </button>
        </p>
      )}

      <div className="map-result" aria-live="polite">
        {selected ? (
          <>
            <div className="map-result-icon">{placeIcons[selected.type]}</div>
            <div className="map-result-info">
              <p className="map-result-name">{placeName(selected)}</p>
              <p className="map-result-distance">
                {t(placeTypeKeys[selected.type])} · {getDistanceLabel(selected.distance, locale)}
              </p>
            </div>
            {directionsUrl ? (
              <a className="map-directions" href={directionsUrl} target="_blank" rel="noreferrer">
                {t('map.directions')}
              </a>
            ) : (
              <span className="map-directions-hint">{t('map.directionsHint')}</span>
            )}
            <button
              className="map-result-close"
              type="button"
              onClick={() => setSelected(null)}
              aria-label={t('map.closeSelected')}
            >
              ✗
            </button>
          </>
        ) : (
          <p className="map-result-hint">
            {loading ? t('map.loadingHint') : t('map.count', { count: visiblePlaces.length })}
          </p>
        )}
      </div>

      {usingFallback && visiblePlaces.length > 0 && (
        <ul className="map-fallback-list" aria-label={t('map.savedList')}>
          {visiblePlaces.map((place) => (
            <li key={`${place.osmType}-${place.id}`}>
              <button type="button" onClick={() => setSelected(place)}>
                <span className="map-fallback-icon" aria-hidden="true">{placeIcons[place.type]}</span>
                <span className="map-fallback-text">
                  <span className="map-fallback-name">{placeName(place)}</span>
                  <span className="map-fallback-meta">
                    {t(placeTypeKeys[place.type])} · {getDistanceLabel(place.distance, locale)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
