import { useEffect, useState } from 'react'
import { getStreak, readHistory, subscribeToHistory } from '../lib/readingHistory'

/**
 * The reader's finished posts and current streak, kept in sync across
 * components and tabs. `readCount` only counts slugs in `posts`, so a
 * deleted or unpublished post never inflates "X of Y".
 */
export function useReadingHistory(posts = []) {
  const [history, setHistory] = useState(readHistory)

  useEffect(() => subscribeToHistory(() => setHistory(readHistory())), [])

  const readCount = posts.filter((post) => history.read[post.slug]).length
  return {
    isRead: (slug) => Boolean(history.read[slug]),
    readCount,
    total: posts.length,
    streak: getStreak(history.days),
  }
}
