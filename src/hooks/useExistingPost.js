import { useEffect, useState } from 'react'
import { getPostBySlug } from '../data/postStore'

// Loads the post an editor was opened on. With no `slug` (a brand-new post)
// it does nothing and reports not-loading. `token` is a reader's private
// edit token for their own not-yet-published submission.
export function useExistingPost(slug, token) {
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(Boolean(slug))
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!slug) return undefined
    let cancelled = false
    getPostBySlug(slug, { token })
      .then((fetched) => {
        if (!cancelled) setPost(fetched)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [slug, token])

  return { post, loading, failed }
}
