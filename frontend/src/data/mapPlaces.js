export const mapCenter = [-16.5, -68.15]

// Las etiquetas visibles son claves de traducción (src/locales).
export const mapFilters = [
  { key: 'todos', label: 'map.filter.todos' },
  { key: 'tribunal', label: 'map.filter.tribunal' },
  { key: 'abogado', label: 'map.filter.abogado' },
  { key: 'notaría', label: 'map.filter.notaria' },
  { key: 'defensoría', label: 'map.filter.defensoria' },
]

// Clave de traducción del tipo de lugar (singular).
export const placeTypeKeys = {
  tribunal: 'map.type.tribunal',
  abogado: 'map.type.abogado',
  notaría: 'map.type.notaria',
  defensoría: 'map.type.defensoria',
}

function getPlaceType(tags) {
  const name = tags.name || ''

  if (
    tags.amenity === 'courthouse'
    || tags.building === 'courthouse'
  ) return 'tribunal'
  if (tags.office === 'lawyer') return 'abogado'
  if (tags.amenity === 'notary' || tags.office === 'notary') return 'notaría'
  if (tags.office === 'legal_aid' || /defensor/i.test(name)) return 'defensoría'
  return null
}

function getDistanceKm(lat1, lon1, lat2, lon2) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180
  const earthRadiusKm = 6371
  const latitudeDelta = toRadians(lat2 - lat1)
  const longitudeDelta = toRadians(lon2 - lon1)
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(toRadians(lat1))
    * Math.cos(toRadians(lat2))
    * Math.sin(longitudeDelta / 2) ** 2

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
}

// Lista de respaldo para cuando Overpass falla o tarda demasiado.
// Cada lugar existe en OpenStreetMap con ese nombre y esas coordenadas
// (consultado el 8 de diciembre de 2026; el id permite revisarlo en
// https://www.openstreetmap.org/<osmType>/<id>). Los SLIM se muestran como defensorías.
const fallbackPlaces = [
  { osmType: 'node', id: 4932327826, type: 'tribunal', name: 'Tribunal Departamental de Justicia La Paz', lat: -16.4959, lon: -68.1354 },
  { osmType: 'node', id: 5965089985, type: 'tribunal', name: 'Juzgados Públicos (calle Bolívar)', lat: -16.49409, lon: -68.13188 },
  { osmType: 'way', id: 629619302, type: 'tribunal', name: 'Palacio de Justicia (El Alto)', lat: -16.51712, lon: -68.16616 },
  { osmType: 'node', id: 2267683174, type: 'tribunal', name: 'Corte de Justicia (El Alto)', lat: -16.50364, lon: -68.16329 },
  { osmType: 'way', id: 819665540, type: 'tribunal', name: 'Casa de la Justicia (El Alto)', lat: -16.5327, lon: -68.16358 },
  { osmType: 'node', id: 4376094198, type: 'notaría', name: 'Notaría N° 54 de La Paz (av. Arce)', lat: -16.51411, lon: -68.12045 },
  { osmType: 'node', id: 4010455822, type: 'notaría', name: 'Notaría N° 02 de El Alto (av. Juan Pablo II)', lat: -16.5029, lon: -68.16514 },
  { osmType: 'node', id: 12747946776, type: 'defensoría', name: 'SLIM, Servicio Legal Integral Municipal (calle Melchor Jiménez)', lat: -16.49496, lon: -68.13988 },
  { osmType: 'node', id: 12747946777, type: 'defensoría', name: 'SLIM, Servicio Legal Integral Municipal (av. Entre Ríos)', lat: -16.49763, lon: -68.14914 },
  { osmType: 'node', id: 12747929431, type: 'defensoría', name: 'SLIM, Servicio Legal Integral Municipal (av. Josefa Mujía)', lat: -16.49971, lon: -68.10793 },
  { osmType: 'node', id: 5415347021, type: 'defensoría', name: 'Defensoría del Pueblo (calle Colombia)', lat: -16.50264, lon: -68.1361 },
]

export function getFallbackPlaces(latitude, longitude) {
  return fallbackPlaces
    .map((place) => ({
      ...place,
      distance: getDistanceKm(latitude, longitude, place.lat, place.lon),
    }))
    .sort((first, second) => first.distance - second.distance)
}

export async function findNearbyLegalPlaces(latitude, longitude, signal) {
  const radiusMeters = 8000
  const query = `
    [out:json][timeout:20];
    (
      nwr(around:${radiusMeters},${latitude},${longitude})[amenity=courthouse];
      nwr(around:${radiusMeters},${latitude},${longitude})[building=courthouse];
      nwr(around:${radiusMeters},${latitude},${longitude})[office=lawyer];
      nwr(around:${radiusMeters},${latitude},${longitude})[amenity=notary];
      nwr(around:${radiusMeters},${latitude},${longitude})[office=notary];
      nwr(around:${radiusMeters},${latitude},${longitude})[office=legal_aid];
      nwr(around:${radiusMeters},${latitude},${longitude})[name~"defensor",i];
    );
    out center tags;
  `

  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
    signal,
  })

  if (!response.ok) {
    throw new Error(`OpenStreetMap respondió con error (${response.status}).`)
  }

  const data = await response.json()
  const seen = new Set()

  return data.elements
    .map((element) => {
      const tags = element.tags || {}
      const type = getPlaceType(tags)
      const lat = element.lat ?? element.center?.lat
      const lon = element.lon ?? element.center?.lon

      if (!type || !Number.isFinite(lat) || !Number.isFinite(lon)) return null

      const identity = `${element.type}-${element.id}`
      if (seen.has(identity)) return null
      seen.add(identity)

      return {
        id: element.id,
        osmType: element.type,
        // sin nombre en OpenStreetMap: la interfaz muestra el tipo de lugar traducido
        name: tags.name || null,
        type,
        lat,
        lon,
        distance: getDistanceKm(latitude, longitude, lat, lon),
      }
    })
    .filter(Boolean)
    .sort((first, second) => first.distance - second.distance)
}
