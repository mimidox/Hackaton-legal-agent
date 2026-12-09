// Abogados guardados (♥ y ⭐ en explorar). Se guardan solo en este dispositivo.
const legacyStorageKey = 'ama-llulla-favorites'

function storageKey(userId) {
  return userId ? `${legacyStorageKey}-${encodeURIComponent(userId)}` : legacyStorageKey
}

export function readFavorites(userId) {
  try {
    const key = storageKey(userId)
    const stored = window.localStorage.getItem(key)
    if (!stored && userId) {
      const legacy = window.localStorage.getItem(legacyStorageKey)
      if (legacy) {
        window.localStorage.setItem(key, legacy)
        window.localStorage.removeItem(legacyStorageKey)
        return readFavorites(userId)
      }
    }
    const parsed = stored ? JSON.parse(stored) : []
    return Array.isArray(parsed) ? parsed.filter(Number.isInteger) : []
  } catch {
    return []
  }
}

export function writeFavorites(ids, userId) {
  if (!userId) return
  try {
    const key = storageKey(userId)
    if (ids.length === 0) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // almacenamiento no disponible: los favoritos solo duran esta sesión
  }
}

export function deleteFavorites(userId) {
  window.localStorage.removeItem(storageKey(userId))
}
