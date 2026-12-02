import { useEffect, useState } from 'react'

// Topics (tags) a reader follows, kept per browser — no account needed.
// Powers the "For you" filter on the Blog/Community lists. Synced across
// components and tabs the same way as the reading history.
const STORAGE_KEY = 'followed-topics'
const CHANGE_EVENT = 'followed-topics-change'

function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(parsed) ? parsed.filter((tag) => typeof tag === 'string') : []
  } catch {
    return []
  }
}

export function useFollowedTopics() {
  const [topics, setTopics] = useState(read)

  useEffect(() => {
    const refresh = () => setTopics(read())
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) refresh()
    }
    window.addEventListener(CHANGE_EVENT, refresh)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(CHANGE_EVENT, refresh)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const toggle = (tag) => {
    const current = read()
    const next = current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }

  return { topics, isFollowing: (tag) => topics.includes(tag), toggle }
}
