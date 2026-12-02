// Dev-only Vite plugin that serves the Vercel functions in api/ from the
// Vite dev server, so `npm run dev` works end-to-end without `vercel dev`.
// It loads .env into process.env, maps /api/* URLs to files the same way
// Vercel does (exact file, then index.js, then a [param].js sibling), and
// shims the small part of Vercel's req/res helpers the handlers use:
// req.query, req.body, res.status(), res.json(), res.send().
import fs from 'node:fs'
import path from 'node:path'
import { loadEnv } from 'vite'

function resolveRoute(apiDir, segments) {
  const exact = path.join(apiDir, ...segments) + '.js'
  if (fs.existsSync(exact)) return { file: exact, params: {} }

  const index = path.join(apiDir, ...segments, 'index.js')
  if (fs.existsSync(index)) return { file: index, params: {} }

  if (segments.length === 0) return null
  const parentDir = path.join(apiDir, ...segments.slice(0, -1))
  if (!fs.existsSync(parentDir)) return null
  const dynamic = fs.readdirSync(parentDir).find((name) => /^\[[^\]]+\]\.js$/.test(name))
  if (!dynamic) return null
  return {
    file: path.join(parentDir, dynamic),
    params: { [dynamic.slice(1, -4)]: decodeURIComponent(segments.at(-1)) },
  }
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw) return undefined
  const type = req.headers['content-type'] || ''
  if (type.includes('application/json')) {
    try {
      return JSON.parse(raw)
    } catch {
      return raw
    }
  }
  if (type.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(raw))
  }
  return raw
}

function addResponseHelpers(res) {
  res.status = (code) => {
    res.statusCode = code
    return res
  }
  res.json = (data) => {
    if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(data))
    return res
  }
  res.send = (data) => {
    if (data !== null && typeof data === 'object' && !Buffer.isBuffer(data)) return res.json(data)
    res.end(data)
    return res
  }
}

export default function apiDevServer() {
  return {
    name: 'api-dev-server',
    apply: 'serve',
    configureServer(server) {
      const root = server.config.root
      const env = loadEnv(server.config.mode, root, '')
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) process.env[key] = value
      }
      const apiDir = path.join(root, 'api')

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost')
        if (!url.pathname.startsWith('/api/')) return next()

        const segments = url.pathname.slice('/api/'.length).split('/').filter(Boolean)
        // _lib holds shared helpers, not routes — Vercel doesn't expose it either.
        const route = segments[0]?.startsWith('_') ? null : resolveRoute(apiDir, segments)
        if (!route) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Not found' }))
          return
        }

        try {
          req.query = { ...Object.fromEntries(url.searchParams), ...route.params }
          req.body = await readBody(req)
          addResponseHelpers(res)
          const mod = await server.ssrLoadModule(route.file)
          await mod.default(req, res)
        } catch (error) {
          console.error(`[api-dev] ${req.method} ${req.url} failed:`, error)
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Something went wrong on the server.' }))
          }
        }
      })
    },
  }
}
