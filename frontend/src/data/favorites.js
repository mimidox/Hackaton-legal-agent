// Abogados guardados (♥ y ⭐ en explorar). Se guardan solo en este dispositivo.
const storageKey = 'ama-llulla-favorites'

export function readFavorites() {
  try {
    const stored = window.localStorage.getItem(storageKey)
    const parsed = stored ? JSON.parse(stored) : []
    return Array.isArray(parsed) ? parsed.filter(Number.isInteger) : []
  } catch {
    return []
  }
}

export function writeFavorites(ids) {
  try {
    if (ids.length === 0) window.localStorage.removeItem(storageKey)
    else window.localStorage.setItem(storageKey, JSON.stringify(ids))
  } catch {
    // almacenamiento no disponible: los favoritos solo duran esta sesión
  }
}
