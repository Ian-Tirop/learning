// Per-browser reading history: which posts a reader has finished and which
// days they read on, for the "you've read X of Y" meter and the reading
// streak. localStorage-only on purpose — it's a nudge, not an account
// feature, so it works without signing in and never leaves the device.
const STORAGE_KEY = 'reading-history'
const CHANGE_EVENT = 'reading-history-change'

function localDay(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function readHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (parsed && typeof parsed.read === 'object' && Array.isArray(parsed.days)) return parsed
  } catch {
    // Corrupt or missing — start fresh below.
  }
  return { read: {}, days: [] }
}

export function markPostRead(slug) {
  const history = readHistory()
  const today = localDay()
  const alreadyCounted = history.read[slug] && history.days.includes(today)
  if (alreadyCounted) return

  history.read[slug] = history.read[slug] || new Date().toISOString()
  if (!history.days.includes(today)) history.days = [...history.days, today].slice(-60)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

// Consecutive days with at least one finished post, counting back from
// today — or from yesterday, so the streak doesn't read as "broken" first
// thing in the morning before today's read.
export function getStreak(days) {
  const daySet = new Set(days)
  const cursor = new Date()
  if (!daySet.has(localDay(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (daySet.has(localDay(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function subscribeToHistory(callback) {
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) callback()
  }
  window.addEventListener(CHANGE_EVENT, callback)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback)
    window.removeEventListener('storage', onStorage)
  }
}
