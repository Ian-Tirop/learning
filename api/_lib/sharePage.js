// GET /api/share/page?slug=<slug> — what /blog/:slug and /community/:slug
// are rewritten to (see vercel.json). Social crawlers (X, LinkedIn,
// WhatsApp, Slack...) don't run JavaScript, so the per-post title/image the
// React app sets client-side never reaches them. This returns the exact
// same index.html the SPA would have got, with the <head>'s title,
// description, canonical, Open Graph and Twitter tags swapped for the
// post's — the <body> and script tags are untouched, so for a human the
// React app boots exactly as before.
//
// Only a published post's details are ever injected. Unknown, draft,
// pending, scheduled or rejected slugs get index.html back unchanged and
// the SPA shows its own not-found/preview handling as it always has.
import { readFile } from 'node:fs/promises'
import { getPublishedPostPreview } from './db.js'
import { getSiteUrl } from './email.js'
import { trimmedString } from './http.js'
import { getPostPath } from '../../src/lib/postUrl.js'

const SITE_NAME = 'Ian Tirop — Blog'

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// index.html is a static file, and on Vercel static files win over
// rewrites — so fetching /index.html from this same deployment returns the
// built SPA shell (with this deploy's hashed asset URLs), never this
// function again. The request's own host is tried first: a deployment's
// unique VERCEL_URL sits behind Deployment Protection by default, while
// the domain the crawler actually hit is, by definition, reachable. Cached
// per warm instance for a few minutes since it only changes on deploy.
const SHELL_TTL_MS = 5 * 60 * 1000
let cachedShell = null

function shellOrigins(req) {
  const origins = []
  const host = req.headers['x-forwarded-host'] || req.headers.host
  if (host) {
    const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
    const proto = req.headers['x-forwarded-proto'] || (isLocal ? 'http' : 'https')
    origins.push(`${proto.split(',')[0].trim()}://${host}`)
  }
  if (process.env.VERCEL_URL) origins.push(`https://${process.env.VERCEL_URL}`)
  return origins
}

async function fetchShell(req) {
  const headers = { accept: 'text/html' }
  // Lets the fetch through Deployment Protection on preview deployments,
  // if the project has "Protection Bypass for Automation" enabled.
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET) {
    headers['x-vercel-protection-bypass'] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  }
  for (const origin of shellOrigins(req)) {
    try {
      const response = await fetch(`${origin}/index.html`, { headers, signal: AbortSignal.timeout(4000) })
      const html = response.ok ? await response.text() : ''
      // Guard against caching something that isn't the SPA shell (a
      // protection/login page, an error page).
      if (html.includes('id="root"')) return html
    } catch (error) {
      console.warn(`[share-page] couldn't fetch ${origin}/index.html:`, error.message)
    }
  }
  // Last resort: the built file itself, if it was bundled with the
  // function (vercel.json includeFiles) or this is a local `vite build`.
  const html = await readFile(new URL('../../dist/index.html', import.meta.url), 'utf8')
  if (html.includes('id="root"')) return html
  throw new Error('Could not load index.html for the share page.')
}

async function getShell(req) {
  if (cachedShell && Date.now() - cachedShell.at < SHELL_TTL_MS) return cachedShell.html
  const html = await fetchShell(req)
  cachedShell = { html, at: Date.now() }
  return html
}

// schema.org BlogPosting, so search engines can show the post as an
// article (headline, author, date, image) rather than a bare link. `<` is
// escaped so a title containing "</script>" can't break out of the tag.
function structuredData({ post, url, image, description, author, published, modified, siteUrl }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    image,
    url,
    mainEntityOfPage: url,
    datePublished: published || undefined,
    dateModified: modified || published || undefined,
    author: { '@type': 'Person', name: author },
    publisher: { '@type': 'Person', name: 'Ian Tirop', url: siteUrl },
    keywords: (post.tags || []).join(', ') || undefined,
    timeRequired: post.readingTime ? `PT${post.readingTime}M` : undefined,
  }
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  return `<script type="application/ld+json">${json}</script>`
}

function buildHeadTags(post, siteUrl) {
  const url = `${siteUrl}${getPostPath(post)}`
  const image = `${siteUrl}/api/share/og?slug=${encodeURIComponent(post.slug)}`
  const title = `${post.title} — Ian Tirop`
  const description = post.excerpt || 'A post on Ian Tirop’s blog.'
  const author = post.submittedByName || 'Ian Tirop'
  const published = post.date ? new Date(post.date).toISOString() : null
  const modified = post.updatedAt ? new Date(post.updatedAt).toISOString() : null

  const meta = (attr, key, content) =>
    content ? `<meta ${attr}="${key}" content="${escapeHtml(content)}" />` : null

  return [
    `<title>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'author', author),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    meta('property', 'og:type', 'article'),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:title', post.title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', `${post.title} — by ${author}`),
    meta('property', 'article:published_time', published),
    meta('property', 'article:modified_time', modified),
    meta('property', 'article:author', author),
    ...(post.tags || []).map((tag) => meta('property', 'article:tag', tag)),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', post.title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', `${post.title} — by ${author}`),
    structuredData({ post, url, image, description, author, published, modified, siteUrl }),
  ]
    .filter(Boolean)
    .join('\n    ')
}

// Drops every tag buildHeadTags replaces — title, description/author,
// canonical, and all og:/article:/twitter: metas (multi-line attributes
// included, since [^>] matches newlines) — then inserts the post's set
// just before </head>.
function injectHead(html, tags) {
  const stripped = html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\b[^>]*\b(?:name|property)="(?:description|author|og:[^"]*|article:[^"]*|twitter:[^"]*)"[^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*\brel="canonical"[^>]*>\s*/gi, '')
  return stripped.replace(/<\/head>/i, `  ${tags}\n  </head>`)
}

export async function handleSharePage(req, res) {
  const slug = trimmedString(req.query?.slug)
  // A database hiccup shouldn't take a post page down for human readers —
  // they'd just get the plain shell (and the SPA fetches the post itself).
  const lookup = slug
    ? getPublishedPostPreview(slug).catch((error) => {
        console.error('[share-page] post lookup failed:', error)
        return null
      })
    : null
  const [html, post] = await Promise.all([getShell(req), lookup])

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  // Short CDN cache: crawlers and repeat visitors get it from the edge, an
  // edited title/excerpt shows up within minutes, and a redeploy (new
  // asset hashes in the shell) purges it anyway. The browser itself always
  // revalidates, same as a plain index.html.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400')
  res.status(200).send(post ? injectHead(html, buildHeadTags(post, getSiteUrl())) : html)
}

