import { useEffect, useState } from 'react'
import { getAllPosts } from '../data/postStore'

// Every published post, fetched once on mount — the shared loader behind
// the pages that list or summarize posts. An unreachable API just leaves
// the list empty rather than erroring the whole page.
export function usePublishedPosts() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    getAllPosts()
      .then((fetched) => {
        if (!cancelled) setPosts(fetched)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { posts, loading }
}
