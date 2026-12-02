import { useEffect, useRef } from 'react'
import { markPostRead } from '../lib/readingHistory'

// Invisible marker placed right after a post's body: once it scrolls into
// view, the reader reached the end, so the post counts as read. Opening a
// post and bouncing straight back out doesn't.
export function MarkAsRead({ slug }) {
  const ref = useRef(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        markPostRead(slug)
        observer.disconnect()
      }
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [slug])

  return <div ref={ref} aria-hidden="true" style={{ height: 1 }} />
}
