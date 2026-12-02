// Social share previews, one function for both halves so the project stays
// inside Vercel Hobby's twelve-function limit (same reason accounts/,
// admin/ and inbox/ dispatch on [action]):
//   GET /api/share/og?slug=<slug>   — the 1200×630 card image
//   GET /api/share/page?slug=<slug> — index.html with that post's meta tags
//                                     (/blog/:slug and /community/:slug are
//                                     rewritten here, see vercel.json)
import { withErrorHandling } from '../_lib/http.js'
import { handleOgImage } from '../_lib/shareOg.js'
import { handleSharePage } from '../_lib/sharePage.js'

const handlers = { og: handleOgImage, page: handleSharePage }

async function handler(req, res) {
  const run = handlers[req.query?.action]
  if (!run) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  await run(req, res)
}

export default withErrorHandling(handler)
