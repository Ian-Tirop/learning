// GET /api/share/og?slug=<slug> — the 1200×630 PNG that social sites show when a
// post link is shared (referenced from the og:image / twitter:image tags
// the share page (sharePage.js) injects). Only a published post gets its own card;
// anything else — unknown slug, draft, pending, scheduled, rejected —
// gets the generic site card, so a guessed slug can't leak a draft title.
import { getPublishedPostPreview } from './db.js'
import { getSiteUrl } from './email.js'
import { trimmedString } from './http.js'
import { renderOgImage } from './ogCard.js'

export async function handleOgImage(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    res.status(405).json({ error: 'Method not allowed.' })
    return
  }

  const slug = trimmedString(req.query?.slug)
  const post = slug ? await getPublishedPostPreview(slug) : null
  const png = await renderOgImage(post, getSiteUrl())

  res.setHeader('Content-Type', 'image/png')
  res.setHeader('Content-Length', png.length)
  // Crawlers fetch this once per share and then cache it on their side
  // anyway, so let Vercel's CDN hold it for a day and serve stale for a
  // week while it re-renders. A redeploy clears the CDN, which covers
  // design changes; an edited title shows up within a day.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800')
  res.status(200).send(req.method === 'HEAD' ? '' : png)
}

