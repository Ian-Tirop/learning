// Consolidates every reader-account action (signup/login/session, profile,
// follows, uploads, password reset — see the dispatch table at the bottom)
// into one function file — Vercel's Hobby plan caps a deployment at 12
// Serverless Functions, and separate tiny endpoints here was what pushed
// the project over that limit. A dynamic [action].js keeps each action at
// its own URL path (/api/accounts/signup, /login, /logout, ...) so the
// frontend only ever calls a path, never a file.
import crypto from 'node:crypto'
import {
  createAccount,
  accountExistsWithEmail,
  getAccountByEmailForLogin,
  getAccountById,
  getAccountByIdForAuth,
  updateAccountProfile,
  updateAccountPassword,
  getAccountByResetToken,
  getPostsForAccount,
  getLikedPostsForAccount,
  getSavedPostsForAccount,
  toggleFollow,
  getFollowedAccounts,
  updateAccountAvatar,
  getAuthorInfo,
  getPublishedPostsForAccount,
} from '../_lib/db.js'
import {
  hashPassword,
  verifyPassword,
  createReaderSessionToken,
  buildReaderSessionCookie,
  buildClearReaderCookie,
  getReaderAccountId,
  requireReader,
  isAdminRequest,
} from '../_lib/auth.js'
import { sendPasswordReset } from '../_lib/email.js'
import { uploadImageFromDataUrl } from '../_lib/upload.js'
import { withErrorHandling, trimmedString } from '../_lib/http.js'
import { isHttpUrl } from '../../src/lib/isHttpUrl.js'
import { beginGoogleLogin, clearStateCookie, completeGoogleLogin, isGoogleConfigured } from '../_lib/google.js'

const SOCIAL_LABELS = { github: 'GitHub', x: 'X', linkedin: 'LinkedIn' }

async function handleSignup(req, res) {
  const body = req.body || {}
  const email = trimmedString(body.email).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''
  const displayName = trimmedString(body.displayName)

  if (!displayName) {
    res.status(400).json({ error: 'Your name is required.' })
    return
  }
  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'A valid email is required.' })
    return
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Your password must be at least 8 characters.' })
    return
  }

  if (await accountExistsWithEmail(email)) {
    res.status(409).json({ error: 'An account with that email already exists — try logging in instead.' })
    return
  }

  const account = await createAccount({
    id: crypto.randomUUID(),
    email,
    passwordHash: hashPassword(password),
    displayName,
  })

  res.setHeader('Set-Cookie', buildReaderSessionCookie(createReaderSessionToken(account.id), req))
  res.status(201).json({ account })
}

async function handleLogin(req, res) {
  const body = req.body || {}
  const email = trimmedString(body.email).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''

  const row = await getAccountByEmailForLogin(email)
  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Incorrect email or password.' })
    return
  }

  res.setHeader('Set-Cookie', buildReaderSessionCookie(createReaderSessionToken(row.id), req))
  res.status(200).json({
    account: { id: row.id, email: row.email, displayName: row.display_name, createdAt: row.created_at },
  })
}

function handleLogout(req, res) {
  res.setHeader('Set-Cookie', buildClearReaderCookie(req))
  res.status(200).json({ ok: true })
}

async function handleSession(req, res) {
  const accountId = getReaderAccountId(req)
  if (!accountId) {
    res.status(200).json({ account: null })
    return
  }
  const account = await getAccountById(accountId)
  res.status(200).json({ account })
}

async function handleMyPosts(req, res) {
  const accountId = requireReader(req, res, 'Sign in to see your submissions.')
  if (!accountId) return
  const posts = await getPostsForAccount(accountId)
  res.status(200).json({ posts })
}

async function handleLikedPosts(req, res) {
  const accountId = requireReader(req, res, 'Sign in to see your liked articles.')
  if (!accountId) return
  const posts = await getLikedPostsForAccount(accountId)
  res.status(200).json({ posts })
}

async function handleSavedPosts(req, res) {
  const accountId = requireReader(req, res, 'Sign in to see your saved articles.')
  if (!accountId) return
  const posts = await getSavedPostsForAccount(accountId)
  res.status(200).json({ posts })
}

async function handleFollowToggle(req, res) {
  const accountId = requireReader(req, res, 'Sign in to follow a writer.')
  if (!accountId) return

  const writerId = typeof req.body?.writerId === 'string' ? req.body.writerId : ''
  if (!writerId) {
    res.status(400).json({ error: 'A writerId is required.' })
    return
  }
  if (writerId === accountId) {
    res.status(400).json({ error: "You can't follow yourself." })
    return
  }

  const result = await toggleFollow(accountId, writerId)
  res.status(200).json(result)
}

async function handleFollowing(req, res) {
  const accountId = requireReader(req, res, 'Sign in to see who you follow.')
  if (!accountId) return
  const accounts = await getFollowedAccounts(accountId)
  res.status(200).json({ accounts })
}

// Public — no sign-in required to view another reader's profile. Only
// ever exposes public-safe fields (name, avatar, follower count, their
// published posts) — never email, and never their liked/saved lists,
// which stay private to the account owner's own /profile.
async function handlePublicProfile(req, res) {
  const accountId = req.query?.accountId
  if (!accountId) {
    res.status(400).json({ error: 'An accountId is required.' })
    return
  }
  const viewerAccountId = getReaderAccountId(req)
  const account = await getAuthorInfo(accountId, viewerAccountId)
  if (!account) {
    res.status(404).json({ error: 'No reader with that id.' })
    return
  }
  const posts = await getPublishedPostsForAccount(accountId)
  res.status(200).json({ account, posts })
}

async function handleUpdateProfile(req, res) {
  const accountId = requireReader(req, res, 'Sign in to update your profile.')
  if (!accountId) return

  const body = req.body || {}
  const displayName = trimmedString(body.displayName)
  const email = trimmedString(body.email).toLowerCase()
  const nickname = trimmedString(body.nickname)
  const bio = trimmedString(body.bio)
  const website = trimmedString(body.website)
  const country = trimmedString(body.country)
  const socialLinks = {}
  for (const platform of Object.keys(SOCIAL_LABELS)) {
    const value = trimmedString(body.socialLinks?.[platform])
    if (value) socialLinks[platform] = value
  }

  if (!displayName) {
    res.status(400).json({ error: 'Your name is required.' })
    return
  }
  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'A valid email is required.' })
    return
  }
  // Rejects anything but http(s) — an <input type="url"> only checks the
  // URL grammar, not the scheme, so `javascript:...` passes client-side
  // validation. These links get rendered as a real <a href> on a public
  // profile page for any visitor to click, so this is the actual security
  // boundary; the client's identical check is just a UX nicety.
  if (website && !isHttpUrl(website)) {
    res.status(400).json({ error: 'Website must be a valid http:// or https:// link.' })
    return
  }
  for (const [platform, value] of Object.entries(socialLinks)) {
    if (!isHttpUrl(value)) {
      res.status(400).json({ error: `${SOCIAL_LABELS[platform]} must be a valid http:// or https:// link.` })
      return
    }
  }

  const existing = await getAccountByEmailForLogin(email)
  if (existing && existing.id !== accountId) {
    res.status(409).json({ error: 'Another account already uses that email.' })
    return
  }

  const account = await updateAccountProfile(accountId, {
    displayName,
    email,
    nickname,
    bio,
    website,
    socialLinks,
    country,
  })
  res.status(200).json({ account })
}

async function handleUploadAvatar(req, res) {
  const accountId = requireReader(req, res, 'Sign in to upload an avatar.')
  if (!accountId) return
  const url = await uploadImageFromDataUrl(req.body?.image, `avatars/${accountId}`)
  const account = await updateAccountAvatar(accountId, url)
  res.status(200).json({ account })
}

// Shared by both the reader-facing Submit page and the admin editor for
// post cover art and inline body images — an exception to this file's
// usual reader-only scope, made here (rather than as its own function)
// purely because Vercel's Hobby plan caps a project at 12 serverless
// functions and this project is already at that limit.
async function handleUploadImage(req, res) {
  const accountId = getReaderAccountId(req)
  const admin = isAdminRequest(req)
  if (!accountId && !admin) {
    res.status(401).json({ error: 'Sign in to upload an image.' })
    return
  }
  const url = await uploadImageFromDataUrl(req.body?.image, `posts/${accountId || 'admin'}`)
  res.status(200).json({ url })
}

async function handleChangePassword(req, res) {
  const accountId = requireReader(req, res, 'Sign in to change your password.')
  if (!accountId) return

  const body = req.body || {}
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : ''
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : ''

  if (newPassword.length < 8) {
    res.status(400).json({ error: 'Your new password must be at least 8 characters.' })
    return
  }

  const row = await getAccountByIdForAuth(accountId)
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    res.status(401).json({ error: 'Your current password is incorrect.' })
    return
  }

  await updateAccountPassword(accountId, hashPassword(newPassword))
  res.status(200).json({ ok: true })
}

async function handleForgotPassword(req, res) {
  const body = req.body || {}
  const email = trimmedString(body.email).toLowerCase()

  // Always respond the same way whether or not the email exists — avoids
  // leaking which addresses have an account here.
  if (email && (await getAccountByEmailForLogin(email))) {
    await sendPasswordReset(email)
  }

  res.status(200).json({ ok: true })
}

async function handleResetPassword(req, res) {
  const body = req.body || {}
  const email = trimmedString(body.email).toLowerCase()
  const token = typeof body.token === 'string' ? body.token : ''
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : ''

  if (newPassword.length < 8) {
    res.status(400).json({ error: 'Your new password must be at least 8 characters.' })
    return
  }

  const account = await getAccountByResetToken(email, token)
  if (!account) {
    res.status(400).json({ error: 'That reset link is invalid or has expired.' })
    return
  }

  await updateAccountPassword(account.id, hashPassword(newPassword))
  res.status(200).json({ ok: true })
}

function redirect(res, location) {
  res.statusCode = 302
  res.setHeader('Location', location)
  res.end()
}

// Which sign-in options the login/signup pages should offer.
function handleProviders(req, res) {
  res.status(200).json({ google: isGoogleConfigured() })
}

function handleGoogleStart(req, res) {
  if (!isGoogleConfigured()) {
    redirect(res, '/account/login?error=google_unavailable')
    return
  }
  const { url, cookie } = beginGoogleLogin(req, req.query?.returnTo)
  res.setHeader('Set-Cookie', cookie)
  redirect(res, url)
}

// Google sends the browser back here. A verified Google email signs into
// the existing account with that email (Google has proven the person owns
// the inbox — the same proof a password reset relies on), or creates one.
// New Google-only accounts get an unguessable random password; they can
// set a real one later through "Forgot password" if they want both.
async function handleGoogleCallback(req, res) {
  let profile
  try {
    profile = await completeGoogleLogin(req)
  } catch (error) {
    console.error('Google sign-in failed:', error.message)
    res.setHeader('Set-Cookie', clearStateCookie(req))
    redirect(res, '/account/login?error=google')
    return
  }

  let row = await getAccountByEmailForLogin(profile.email)
  if (!row) {
    row = await createAccount({
      id: crypto.randomUUID(),
      email: profile.email,
      passwordHash: hashPassword(crypto.randomBytes(32).toString('hex')),
      displayName: profile.name,
    })
  }

  res.setHeader('Set-Cookie', [
    clearStateCookie(req),
    buildReaderSessionCookie(createReaderSessionToken(row.id), req),
  ])
  redirect(res, profile.returnTo)
}

async function handler(req, res) {
  const action = req.query?.action

  if (action === 'providers' && req.method === 'GET') return handleProviders(req, res)
  if (action === 'google-start' && req.method === 'GET') return handleGoogleStart(req, res)
  if (action === 'google-callback' && req.method === 'GET') return handleGoogleCallback(req, res)

  if (action === 'signup' && req.method === 'POST') return handleSignup(req, res)
  if (action === 'login' && req.method === 'POST') return handleLogin(req, res)
  if (action === 'logout' && req.method === 'POST') return handleLogout(req, res)
  if (action === 'session' && req.method === 'GET') return handleSession(req, res)
  if (action === 'my-posts' && req.method === 'GET') return handleMyPosts(req, res)
  if (action === 'liked-posts' && req.method === 'GET') return handleLikedPosts(req, res)
  if (action === 'saved-posts' && req.method === 'GET') return handleSavedPosts(req, res)
  if (action === 'follow-toggle' && req.method === 'POST') return handleFollowToggle(req, res)
  if (action === 'following' && req.method === 'GET') return handleFollowing(req, res)
  if (action === 'public-profile' && req.method === 'GET') return handlePublicProfile(req, res)
  if (action === 'update-profile' && req.method === 'POST') return handleUpdateProfile(req, res)
  if (action === 'upload-avatar' && req.method === 'POST') return handleUploadAvatar(req, res)
  if (action === 'upload-image' && req.method === 'POST') return handleUploadImage(req, res)
  if (action === 'change-password' && req.method === 'POST') return handleChangePassword(req, res)
  if (action === 'forgot-password' && req.method === 'POST') return handleForgotPassword(req, res)
  if (action === 'reset-password' && req.method === 'POST') return handleResetPassword(req, res)

  res.status(404).json({ error: 'Not found.' })
}

export default withErrorHandling(handler)
