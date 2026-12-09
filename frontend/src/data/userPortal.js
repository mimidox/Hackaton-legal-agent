function storageKey(userId) {
  return `ama-llulla-user-portal-${encodeURIComponent(userId)}`
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function readUserPortal(userId) {
  const initial = {
    cases: [],
    documents: [],
    messages: [],
    reviews: [],
    supportTickets: [],
    customNotifications: [],
    subscription: { plan: 'free', active: false },
    preferences: { mfaEnabled: false, textScale: '1', readAloud: true },
  }

  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey(userId)))
    if (!isRecord(stored)) return initial
    const preferences = isRecord(stored.preferences) ? stored.preferences : {}
    const subscription = isRecord(stored.subscription) ? stored.subscription : {}
    return {
      ...initial,
      ...stored,
      cases: Array.isArray(stored.cases) ? stored.cases.filter((item) => isRecord(item) && typeof item.id === 'string' && typeof item.title === 'string') : [],
      documents: Array.isArray(stored.documents) ? stored.documents.filter((item) => isRecord(item) && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.content === 'string') : [],
      messages: Array.isArray(stored.messages) ? stored.messages.filter((item) => isRecord(item) && typeof item.id === 'string' && typeof item.body === 'string') : [],
      reviews: Array.isArray(stored.reviews) ? stored.reviews.filter((item) => isRecord(item) && typeof item.id === 'string' && Number.isInteger(item.rating)) : [],
      supportTickets: Array.isArray(stored.supportTickets) ? stored.supportTickets.filter((item) => isRecord(item) && typeof item.id === 'string' && typeof item.subject === 'string') : [],
      customNotifications: Array.isArray(stored.customNotifications) ? stored.customNotifications.filter((item) => isRecord(item) && typeof item.id === 'string' && typeof item.title === 'string') : [],
      subscription: { ...initial.subscription, ...subscription, active: subscription.active === true },
      preferences: {
        ...initial.preferences,
        ...preferences,
        mfaEnabled: preferences.mfaEnabled === true,
        readAloud: preferences.readAloud !== false,
        textScale: ['1', '1.15', '1.3'].includes(preferences.textScale) ? preferences.textScale : '1',
      },
    }
  } catch {
    return initial
  }
}

export function writeUserPortal(userId, data) {
  window.localStorage.setItem(storageKey(userId), JSON.stringify(data))
}

export function deleteUserPortal(userId) {
  window.localStorage.removeItem(storageKey(userId))
}
