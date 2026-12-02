// "Continue with Google" for reader accounts — a plain OpenID Connect
// authorization-code flow with no SDK. Off entirely unless both
// GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set; the frontend asks
// /api/accounts/providers and hides the button otherwise.
//
// Security notes:
// - `state` (CSRF) and `nonce` (ID-token replay) live in a short-lived,
//   HMAC-signed, HttpOnly cookie and must match on the way back.
// - The ID token comes straight from Google's token endpoint over TLS in
//   exchange for our client secret, so per OIDC Core §3.1.3.7 its signature
//   needn't be re-verified — but iss/aud/exp/nonce/email_verified are.
import crypto from 'node:crypto'
import { sign } from './auth.js'

const STATE_COOKIE = 'google_oauth'
const STATE_TTL_MS = 10 * 60 * 1000
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com'])

export function isGoogleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
}

// The callback URL is derived from the request's own origin rather than
// SITE_URL, so the same code works on localhost, preview deployments and
// production — each origin just has to be listed as an authorized
// redirect URI in the Google Cloud console.
export function callbackUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http'
  const host = req.headers['x-forwarded-host'] || req.headers.host
  return `${proto}://${host}/api/accounts/google-callback`
}

// Only same-site paths, so the post-login redirect can't be turned into an
// open redirect to another origin ("//evil.com", "https://...").
export function safeReturnPath(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')
    ? value
    : '/profile'
}

function encodeState(data) {
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url')
  return `${payload}.${sign(payload)}`
}

function decodeState(raw) {
  if (typeof raw !== 'string') return null
  const [payload, signature] = raw.split('.')
  if (!payload || !signature) return null
  const expected = sign(payload)
  if (signature.length !== expected.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return data.expires > Date.now() ? data : null
  } catch {
    return null
  }
}

function readCookie(req, name) {
  const header = req.headers.cookie || ''
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return null
}

function stateCookie(value, req, maxAgeSeconds) {
  const secure = req.headers['x-forwarded-proto'] === 'https' ? ' Secure;' : ''
  return `${STATE_COOKIE}=${encodeURIComponent(value)}; HttpOnly;${secure} SameSite=Lax; Path=/api/accounts; Max-Age=${maxAgeSeconds}`
}

export function clearStateCookie(req) {
  return stateCookie('', req, 0)
}

// Step 1: returns { url, cookie } — redirect the browser to `url` with
// `cookie` set.
export function beginGoogleLogin(req, returnTo) {
  const state = crypto.randomBytes(16).toString('hex')
  const nonce = crypto.randomBytes(16).toString('hex')
  const cookie = stateCookie(
    encodeState({ state, nonce, returnTo: safeReturnPath(returnTo), expires: Date.now() + STATE_TTL_MS }),
    req,
    STATE_TTL_MS / 1000,
  )
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: callbackUrl(req),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    prompt: 'select_account',
  })
  return { url: `${AUTH_URL}?${params}`, cookie }
}

// Step 2: validates the callback and returns the verified Google profile
// { email, name, picture, returnTo } — or throws with a short reason.
export async function completeGoogleLogin(req) {
  const saved = decodeState(readCookie(req, STATE_COOKIE))
  const { code, state, error } = req.query || {}
  if (error) throw new Error(`google_${error}`)
  if (!saved || typeof state !== 'string' || state !== saved.state) throw new Error('state_mismatch')
  if (typeof code !== 'string' || !code) throw new Error('missing_code')

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: callbackUrl(req),
      grant_type: 'authorization_code',
    }),
  })
  if (!response.ok) {
    console.error('Google token exchange failed:', response.status, await response.text().catch(() => ''))
    throw new Error('token_exchange_failed')
  }
  const { id_token: idToken } = await response.json()
  const claims = JSON.parse(Buffer.from(String(idToken).split('.')[1] || '', 'base64url').toString('utf8'))

  if (!ISSUERS.has(claims.iss)) throw new Error('bad_issuer')
  if (claims.aud !== process.env.GOOGLE_CLIENT_ID) throw new Error('bad_audience')
  if (!claims.exp || claims.exp * 1000 < Date.now()) throw new Error('expired')
  if (claims.nonce !== saved.nonce) throw new Error('nonce_mismatch')
  if (!claims.email || claims.email_verified !== true) throw new Error('email_not_verified')

  return {
    email: String(claims.email).toLowerCase(),
    name: String(claims.name || claims.given_name || claims.email.split('@')[0]).slice(0, 80),
    returnTo: saved.returnTo,
  }
}
