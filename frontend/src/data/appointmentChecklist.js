function storageKey(userId) {
  return `ama-llulla-appointment-checklist-${encodeURIComponent(userId)}`
}

export function readAppointmentChecklist(userId) {
  try {
    const stored = window.localStorage.getItem(storageKey(userId))
    if (!stored) return { completedIds: [], error: '' }
    const ids = JSON.parse(stored)
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
      return { completedIds: [], error: 'auth.storageError' }
    }
    return { completedIds: ids, error: '' }
  } catch {
    return { completedIds: [], error: 'auth.storageError' }
  }
}

export function writeAppointmentChecklist(userId, completedIds) {
  window.localStorage.setItem(storageKey(userId), JSON.stringify(completedIds))
}
