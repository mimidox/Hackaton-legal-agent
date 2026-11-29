export const mapCenter = [-16.5, -68.15]

export const mapFilters = [
  { key: 'todos', label: 'todos' },
  { key: 'tribunal', label: 'tribunales' },
  { key: 'abogado', label: 'abogados' },
  { key: 'notaría', label: 'notarías' },
  { key: 'defensoría', label: 'defensoría' },
]

const placeLabels = {
  tribunal: 'Tribunal',
  abogado: 'Abogado/a',
  notaría: 'Notaría',
  defensoría: 'Defensoría',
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
        name: tags.name || placeLabels[type],
        type,
        label: placeLabels[type],
        lat,
        lon,
        distance: getDistanceKm(latitude, longitude, lat, lon),
      }
    })
    .filter(Boolean)
    .sort((first, second) => first.distance - second.distance)
}
