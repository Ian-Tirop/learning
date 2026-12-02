// Consolidates login/logout/session/analytics/scheduling/2FA and reader-
// account moderation into one function file — Vercel's Hobby plan caps a deployment at 12 Serverless
// Functions, and having each tiny admin endpoint as its own file was part
// of what pushed the project over that limit. A dynamic [action].js keeps
// stable URL paths (/api/admin/login, /api/admin/logout, etc.) so the
// frontend only ever calls a path, never a file.
import crypto from 'node:crypto'
import QRCode from 'qrcode'
import {
  createSessionToken,
  buildSessionCookie,
  buildClearCookie,
  isAdminRequest,
  requireAdmin,
  safeEqual,
  hashPassword,
  verifyPassword,
  createPendingTwoFactorToken,
  verifyPendingTwoFactorToken,
} from '../_lib/auth.js'
import {
  getSiteAnalytics,
  publishDuePosts,
  getAllSubscriberEmails,
  getAdminSetting,
  setAdminSetting,
  deleteAdminSetting,
  getAccountById,
  getPostsForAccount,
  getCommentsForAccount,
  deleteAccount,
  createAccountWarning,
  getAccountWarnings,
  getFollowCounts,
  updateAccountAvatar,
} from '../_lib/db.js'
import {
  getSiteUrl,
  sendPasswordResetEmail,
  sendNewsletterForPost,
  sendAdminSecurityAlert,
  sendPasswordReset,
  sendAccountContactEmail,
  sendAccountWarningEmail,
} from '../_lib/email.js'
import { generateTotpSecret, otpauthUrl, verifyTotpCode } from '../_lib/totp.js'
import { uploadImageFromDataUrl } from '../_lib/upload.js'
import { withErrorHandling, trimmedString } from '../_lib/http.js'

const MIN_PASSWORD_LENGTH = 10
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000 // 30 minutes
const RESET_RESEND_COOLDOWN_MS = 60 * 1000

// The admin password starts life as the ADMIN_PASSWORD env var. Once it's
// changed or reset from the site, a scrypt hash in admin_settings takes
// over, so recovering access never requires a redeploy. Deleting that
// setting (or running `npm run admin:reset-password`) is the way back.
async function checkAdminPassword(password) {
  const storedHash = await getAdminSetting('admin_password_hash')
  if (storedHash) return verifyPassword(password, storedHash)
  const envPassword = process.env.ADMIN_PASSWORD
  return Boolean(envPassword) && safeEqual(password, envPassword)
}

async function isAdminPasswordConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD || (await getAdminSetting('admin_password_hash')))
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

// Editorial picks shown on the Blog and Community pages: the "Start here"
// shelf, the community pick, and the "Write this" prompts. Stored as one
// JSON blob in admin_settings; everything is length-limited and only the
// expected shape survives, since it's served publicly.
const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const SLUG_PATTERN = /^[a-z0-9-]{1,200}$/

function sanitizeCuration(input = {}) {
  const startHere = (Array.isArray(input.startHere) ? input.startHere : [])
    .map((item) => ({ slug: clean(item?.slug, 200), note: clean(item?.note, 160) }))
    .filter((item) => SLUG_PATTERN.test(item.slug))
    .slice(0, 4)
  const pick = input.communityPick
  const communityPick =
    pick && SLUG_PATTERN.test(clean(pick.slug, 200))
      ? { slug: clean(pick.slug, 200), note: clean(pick.note, 400) }
      : null
  const prompts = (Array.isArray(input.prompts) ? input.prompts : [])
    .map((item) => ({ title: clean(item?.title, 120), tag: clean(item?.tag, 40).toLowerCase() }))
    .filter((item) => item.title)
    .slice(0, 8)
  return { startHere, communityPick, prompts }
}

async function isTwoFactorEnabled() {
  return (await getAdminSetting('totp_enabled')) === 'true'
}

// Checks a submitted code against either the live TOTP secret or one of
// the single-use backup codes — consumes the backup code if that's what
// matched, so it can't be reused.
async function verifyCodeOrBackup(code) {
  const secret = await getAdminSetting('totp_secret')
  if (secret && verifyTotpCode(secret, code)) return true

  const raw = await getAdminSetting('totp_backup_codes')
  const hashedCodes = raw ? JSON.parse(raw) : []
  const matchIndex = hashedCodes.findIndex((hash) => verifyPassword(code, hash))
  if (matchIndex === -1) return false

  hashedCodes.splice(matchIndex, 1)
  await setAdminSetting('totp_backup_codes', JSON.stringify(hashedCodes))
  return true
}

function generateBackupCodes(count = 8) {
  return Array.from({ length: count }, () => crypto.randomBytes(4).toString('hex').toUpperCase())
}

// Looks up the reader account an admin action targets, sending the 404
// itself if there isn't one — so callers can just `if (!account) return`.
async function findTargetAccount(accountId, res) {
  const account = accountId ? await getAccountById(accountId) : null
  if (!account) res.status(404).json({ error: 'No account with that id.' })
  return account
}

async function handler(req, res) {
  const action = req.query?.action

  if (action === 'session' && req.method === 'GET') {
    res.status(200).json({ isAdmin: isAdminRequest(req) })
    return
  }

  if (action === 'login' && req.method === 'POST') {
    if (!(await isAdminPasswordConfigured())) {
      res.status(500).json({ error: 'Admin login is not configured on the server yet.' })
      return
    }

    const { password } = req.body || {}
    if (typeof password !== 'string' || password.length === 0) {
      res.status(400).json({ error: 'Password is required.' })
      return
    }

    if (!(await checkAdminPassword(password))) {
      res.status(401).json({ error: 'Incorrect password.' })
      return
    }

    if (await isTwoFactorEnabled()) {
      res.status(200).json({ needsTwoFactor: true, pendingToken: createPendingTwoFactorToken() })
      return
    }

    res.setHeader('Set-Cookie', buildSessionCookie(createSessionToken(), req))
    res.status(200).json({ ok: true })
    return
  }

  // Second step of login when 2FA is enabled — takes the pendingToken
  // from the login response plus a 6-digit code (or a backup code).
  if (action === 'verify-two-factor' && req.method === 'POST') {
    const { pendingToken, code } = req.body || {}
    if (!verifyPendingTwoFactorToken(pendingToken)) {
      res.status(401).json({ error: 'That login attempt expired — log in again.' })
      return
    }
    if (typeof code !== 'string' || !(await verifyCodeOrBackup(code.trim().toUpperCase()))) {
      res.status(401).json({ error: 'Incorrect code.' })
      return
    }

    res.setHeader('Set-Cookie', buildSessionCookie(createSessionToken(), req))
    res.status(200).json({ ok: true })
    return
  }

  if (action === 'logout' && req.method === 'POST') {
    res.setHeader('Set-Cookie', buildClearCookie(req))
    res.status(200).json({ ok: true })
    return
  }

  if (action === 'two-factor-status' && req.method === 'GET') {
    if (!requireAdmin(req, res)) return
    res.status(200).json({ enabled: await isTwoFactorEnabled() })
    return
  }

  // Generates a new secret and QR code but does NOT enable 2FA yet — it
  // only takes effect once confirmed with a real code from the app, so a
  // setup that's abandoned partway through never locks anyone out.
  if (action === 'two-factor-setup' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const secret = generateTotpSecret()
    await setAdminSetting('totp_secret_pending', secret)
    const url = otpauthUrl(secret, 'admin')
    const qrDataUrl = await QRCode.toDataURL(url)
    res.status(200).json({ secret, qrDataUrl })
    return
  }

  if (action === 'two-factor-confirm' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const { code } = req.body || {}
    const pendingSecret = await getAdminSetting('totp_secret_pending')
    if (!pendingSecret) {
      res.status(400).json({ error: 'Start setup again — nothing pending to confirm.' })
      return
    }
    if (typeof code !== 'string' || !verifyTotpCode(pendingSecret, code.trim())) {
      res.status(401).json({ error: 'Incorrect code — check the time on your phone and try again.' })
      return
    }

    const backupCodes = generateBackupCodes()
    await setAdminSetting('totp_secret', pendingSecret)
    await setAdminSetting('totp_enabled', 'true')
    await setAdminSetting('totp_backup_codes', JSON.stringify(backupCodes.map((c) => hashPassword(c))))
    await deleteAdminSetting('totp_secret_pending')

    const recoveryEmail = await getAdminSetting('admin_email')
    await sendAdminSecurityAlert(
      recoveryEmail,
      'Two-factor authentication turned on',
      'Two-factor authentication was just enabled on your admin login. If this wasn’t you, someone has access to your admin session — log in and check immediately.',
    )

    res.status(200).json({ ok: true, backupCodes })
    return
  }

  if (action === 'two-factor-disable' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const { code } = req.body || {}
    if (typeof code !== 'string' || !(await verifyCodeOrBackup(code.trim().toUpperCase()))) {
      res.status(401).json({ error: 'Incorrect code.' })
      return
    }
    await deleteAdminSetting('totp_secret')
    await deleteAdminSetting('totp_enabled')
    await deleteAdminSetting('totp_backup_codes')
    await deleteAdminSetting('totp_secret_pending')

    const recoveryEmail = await getAdminSetting('admin_email')
    await sendAdminSecurityAlert(
      recoveryEmail,
      'Two-factor authentication turned off',
      'Two-factor authentication was just disabled on your admin login. If this wasn’t you, someone has access to your admin session — log in, re-enable it, and change your admin password.',
    )

    res.status(200).json({ ok: true })
    return
  }

  // Logged-in password change. Needs the current password even with a
  // valid session, so a borrowed/hijacked session alone can't lock the
  // real admin out.
  if (action === 'change-password' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const { currentPassword, newPassword } = req.body || {}
    if (typeof currentPassword !== 'string' || !(await checkAdminPassword(currentPassword))) {
      res.status(401).json({ error: 'Your current password is incorrect.' })
      return
    }
    if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
      res.status(400).json({ error: `Your new password must be at least ${MIN_PASSWORD_LENGTH} characters.` })
      return
    }
    await setAdminSetting('admin_password_hash', hashPassword(newPassword))
    await sendAdminSecurityAlert(
      await getAdminSetting('admin_email'),
      'Admin password changed',
      'The admin password for your blog was just changed. If this wasn’t you, reset it from the admin login page immediately.',
    )
    res.status(200).json({ ok: true })
    return
  }

  // "Forgot password" from the login page. Always answers the same way so
  // the response never reveals whether a recovery email is set or whether
  // email sending works; the link goes only to the saved recovery email,
  // never to an address supplied in the request.
  if (action === 'forgot-password' && req.method === 'POST') {
    const adminEmail = await getAdminSetting('admin_email')
    const lastSent = Number(await getAdminSetting('admin_reset_sent_at')) || 0
    if (adminEmail && Date.now() - lastSent > RESET_RESEND_COOLDOWN_MS) {
      const token = crypto.randomBytes(32).toString('hex')
      await setAdminSetting('admin_reset_token_hash', hashResetToken(token))
      await setAdminSetting('admin_reset_expires', String(Date.now() + RESET_TOKEN_TTL_MS))
      await setAdminSetting('admin_reset_sent_at', String(Date.now()))
      await sendPasswordResetEmail(adminEmail, `${getSiteUrl()}/admin/reset-password?token=${token}`)
    }
    res.status(200).json({ ok: true })
    return
  }

  // Completes a reset from the emailed link. Single use: the token is
  // cleared on success. Doesn't sign the admin in — they log in normally
  // afterwards, so two-factor (if enabled) still applies.
  if (action === 'reset-password' && req.method === 'POST') {
    const { token, newPassword } = req.body || {}
    const storedHash = await getAdminSetting('admin_reset_token_hash')
    const expires = Number(await getAdminSetting('admin_reset_expires')) || 0
    const valid =
      typeof token === 'string' &&
      token.length > 0 &&
      storedHash &&
      Date.now() < expires &&
      safeEqual(hashResetToken(token), storedHash)
    if (!valid) {
      res.status(400).json({ error: 'That reset link is invalid or has expired. Request a new one.' })
      return
    }
    if (typeof newPassword !== 'string' || newPassword.length < MIN_PASSWORD_LENGTH) {
      res.status(400).json({ error: `Your new password must be at least ${MIN_PASSWORD_LENGTH} characters.` })
      return
    }
    await setAdminSetting('admin_password_hash', hashPassword(newPassword))
    await deleteAdminSetting('admin_reset_token_hash')
    await deleteAdminSetting('admin_reset_expires')
    await sendAdminSecurityAlert(
      await getAdminSetting('admin_email'),
      'Admin password reset',
      'Your admin password was just reset using the emailed recovery link. If this wasn’t you, reset it again and check who can read your recovery inbox.',
    )
    res.status(200).json({ ok: true })
    return
  }

  if (action === 'curation' && req.method === 'GET') {
    const raw = await getAdminSetting('curation')
    let curation = null
    try {
      curation = raw ? sanitizeCuration(JSON.parse(raw)) : null
    } catch {
      curation = null
    }
    res.status(200).json({ curation })
    return
  }

  if (action === 'curation' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const curation = sanitizeCuration(req.body)
    await setAdminSetting('curation', JSON.stringify(curation))
    res.status(200).json({ curation })
    return
  }

  if (action === 'recovery-email' && req.method === 'GET') {
    if (!requireAdmin(req, res)) return
    res.status(200).json({ email: await getAdminSetting('admin_email') })
    return
  }

  if (action === 'recovery-email' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const trimmed = trimmedString(req.body?.email).toLowerCase()
    if (!trimmed || !trimmed.includes('@')) {
      res.status(400).json({ error: 'A valid email is required.' })
      return
    }
    await setAdminSetting('admin_email', trimmed)
    res.status(200).json({ ok: true })
    return
  }

  if (action === 'avatar' && req.method === 'GET') {
    if (!requireAdmin(req, res)) return
    res.status(200).json({ avatarUrl: await getAdminSetting('admin_avatar_url') })
    return
  }

  if (action === 'avatar' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const url = await uploadImageFromDataUrl(req.body?.image, 'avatars/admin')
    await setAdminSetting('admin_avatar_url', url)
    res.status(200).json({ avatarUrl: url })
    return
  }

  if (action === 'analytics' && req.method === 'GET') {
    if (!requireAdmin(req, res)) return
    const analytics = await getSiteAnalytics()
    res.status(200).json(analytics)
    return
  }

  // Invoked once daily by Vercel Cron (see vercel.json — Hobby plan caps
  // cron jobs at once/day, so a scheduled post can go live up to ~24h
  // after its target time). No admin session cookie arrives with a cron
  // request, so this checks a shared secret instead. Publishes any post
  // whose scheduled time has passed, and sends the same subscriber
  // notification a manual publish/approve would.
  if (action === 'cron-publish-scheduled' && req.method === 'GET') {
    const secret = process.env.CRON_SECRET
    if (secret && req.headers.authorization !== `Bearer ${secret}`) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }

    const published = await publishDuePosts()
    if (published.length > 0) {
      const emails = await getAllSubscriberEmails()
      for (const post of published) {
        if (!post.newsletterSent) await sendNewsletterForPost(post, emails)
      }
    }
    res.status(200).json({ published: published.length })
    return
  }

  // Everything below is the admin-facing reader-account management view —
  // "View" on a reader in the Analytics tab's accounts drill-down opens
  // this. All require admin auth and take the target reader's accountId,
  // as distinct from api/accounts/[action].js's self-service actions,
  // which only ever act on the caller's own session.

  if (action === 'reader-detail' && req.method === 'GET') {
    if (!requireAdmin(req, res)) return
    const accountId = req.query?.accountId
    if (!accountId) {
      res.status(400).json({ error: 'An accountId is required.' })
      return
    }
    const account = await getAccountById(accountId)
    if (!account) {
      res.status(404).json({ error: 'No account with that id.' })
      return
    }
    const [posts, comments, warnings, followCounts] = await Promise.all([
      getPostsForAccount(accountId),
      getCommentsForAccount(accountId),
      getAccountWarnings(accountId),
      getFollowCounts(accountId),
    ])
    res.status(200).json({ account: { ...account, ...followCounts }, posts, comments, warnings })
    return
  }

  if (action === 'reader-remove-avatar' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const { accountId } = req.body || {}
    if (!accountId) {
      res.status(400).json({ error: 'An accountId is required.' })
      return
    }
    const account = await updateAccountAvatar(accountId, null)
    if (!account) {
      res.status(404).json({ error: 'No account with that id.' })
      return
    }
    res.status(200).json({ account })
    return
  }

  if (action === 'reader-force-reset' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const account = await findTargetAccount(req.body?.accountId, res)
    if (!account) return
    const { sent } = await sendPasswordReset(account.email)
    res.status(200).json({ ok: true, emailSent: sent })
    return
  }

  if (action === 'reader-contact' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const { accountId, subject, message } = req.body || {}
    const account = await findTargetAccount(accountId, res)
    if (!account) return
    const trimmedSubject = trimmedString(subject)
    const trimmedMessage = trimmedString(message)
    if (!trimmedSubject || !trimmedMessage) {
      res.status(400).json({ error: 'A subject and message are both required.' })
      return
    }
    const { sent } = await sendAccountContactEmail(account.email, trimmedSubject, trimmedMessage)
    res.status(200).json({ ok: true, emailSent: sent })
    return
  }

  if (action === 'reader-warn' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const { accountId, note } = req.body || {}
    const account = await findTargetAccount(accountId, res)
    if (!account) return
    const trimmedNote = trimmedString(note)
    if (!trimmedNote) {
      res.status(400).json({ error: 'A note is required for a warning.' })
      return
    }
    const warning = await createAccountWarning(accountId, trimmedNote)
    const { sent } = await sendAccountWarningEmail(account.email, trimmedNote)
    res.status(201).json({ warning, emailSent: sent })
    return
  }

  if (action === 'reader-delete' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return
    const { accountId } = req.body || {}
    if (!accountId) {
      res.status(400).json({ error: 'An accountId is required.' })
      return
    }
    await deleteAccount(accountId)
    res.status(200).json({ ok: true })
    return
  }

  res.status(404).json({ error: 'Not found.' })
}

export default withErrorHandling(handler)
