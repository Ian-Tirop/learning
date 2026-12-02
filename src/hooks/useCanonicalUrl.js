import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Matches the two post URL shapes from src/lib/postUrl.js.
const POST_PATH = /^\/(?:blog|community)\/([^/]+)\/?$/

export function useCanonicalUrl() {
  const { pathname } = useLocation()

  useEffect(() => {
    let link = document.querySelector('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.setAttribute('rel', 'canonical')
      document.head.appendChild(link)
    }
    const url = `${window.location.origin}${pathname}`
    link.setAttribute('href', url)

    // Crawlers get these from api/_lib/sharePage.js's server-rendered head; this
    // just keeps the live DOM consistent with them after client-side
    // navigation (e.g. for browser extensions / "share page" tools that read
    // the current document), so a post never carries another page's card.
    // Only touches tags that already exist.
    const slug = pathname.match(POST_PATH)?.[1]
    const image = slug ? `${window.location.origin}/api/share/og?slug=${slug}` : `${window.location.origin}/og-cover.png`
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', url)
    document.querySelector('meta[property="og:image"]')?.setAttribute('content', image)
    document.querySelector('meta[name="twitter:image"]')?.setAttribute('content', image)
  }, [pathname])
}
