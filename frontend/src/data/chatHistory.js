function storageKey(userId) {
  return `ama-llulla-chat-history-${encodeURIComponent(userId)}`
}

export function readChatHistory(userId) {
  try {
    const stored = window.localStorage.getItem(storageKey(userId))
    if (!stored) return []
    const history = JSON.parse(stored)
    return Array.isArray(history)
      ? history.filter((chat) => typeof chat.id === 'string' && Array.isArray(chat.messages))
      : []
  } catch {
    return []
  }
}

export function writeChatHistory(userId, history) {
  window.localStorage.setItem(storageKey(userId), JSON.stringify(history))
}

export function deleteChatHistory(userId) {
  window.localStorage.removeItem(storageKey(userId))
}
