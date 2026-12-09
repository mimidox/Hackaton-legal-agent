const storageKey = 'ama-llulla-usage'
const initialUsage = { questions: 0, matches: 0 }

export function readUsage() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey))
    return {
      questions: Number.isFinite(stored?.questions) ? stored.questions : 0,
      matches: Number.isFinite(stored?.matches) ? stored.matches : 0,
    }
  } catch {
    return initialUsage
  }
}

export function recordUsage(metric) {
  const usage = readUsage()
  if (metric !== 'questions' && metric !== 'matches') return usage
  const next = { ...usage, [metric]: usage[metric] + 1 }
  window.localStorage.setItem(storageKey, JSON.stringify(next))
  return next
}
