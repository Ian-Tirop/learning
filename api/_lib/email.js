// Sends the "new post" notification to every subscriber when a post is
// published for the first time. Uses Resend's HTTP API directly (a plain
// fetch — no SDK dependency, consistent with the rest of this project).
//
// Gracefully does nothing if RESEND_API_KEY or RESEND_FROM_EMAIL isn't
// set, exactly like the chat widget hides itself without ANTHROPIC_API_KEY
// — a missing key degrades to "no email sent" rather than a crash.
import { sign, safeEqual } from './auth.js'
import { getAllSubscriberEmails, markNewsletterSent, setPasswordResetToken } from './db.js'

// Lets an unsubscribe link identify + authorize itself without an account
// system — anyone with this token for this exact email can unsubscribe it,
// nobody else's.
function makeUnsubscribeToken(email) {
  return sign(email.toLowerCase())
}

export function verifyUnsubscribeToken(email, token) {
  if (!token || typeof token !== 'string') return false
  return safeEqual(token, makeUnsubscribeToken(email))
}

// Post titles, comment text and reader names are user-supplied — escape
// them before they go into an email's HTML so nobody can smuggle links or
// markup into mail sent under the blog's name.
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function isConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL)
}

// Same placeholder as scripts/generate-feeds.js's fallback — a neutral
// default rather than baking in today's specific deployment URL, which
// would go stale (and misleadingly still look intentional) the moment a
// custom domain is attached and SITE_URL is ever unset by accident.
export function getSiteUrl() {
  return (process.env.SITE_URL || 'https://example.com').replace(/\/$/, '')
}

function chunk(array, size) {
  const chunks = []
  for (let i = 0; i < array.length; i += size) chunks.push(array.slice(i, i + size))
  return chunks
}

function postToResend(path, payload) {
  return fetch(`https://api.resend.com${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
}

// The single-recipient send used by every transactional email below
// (password reset, submission status, comment replies). Same graceful
// no-op as sendPublishNotification when Resend isn't configured.
async function sendEmail(to, subject, html) {
  if (!isConfigured()) return { sent: false }

  const response = await postToResend('/emails', { from: process.env.RESEND_FROM_EMAIL, to, subject, html })

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    console.error(`Resend send to ${to} failed:`, response.status, body)
    return { sent: false }
  }
  return { sent: true }
}

export async function sendPasswordResetEmail(email, resetUrl) {
  return sendEmail(
    email,
    'Reset your password',
    `
      <p>Someone (hopefully you) requested a password reset for your account on
      ${getSiteUrl()}.</p>
      <p><a href="${resetUrl}">Choose a new password</a></p>
      <p style="font-size:12px;color:#666">This link expires in 30 minutes. If you didn't request this, you can ignore this email.</p>
    `,
  )
}

export async function sendSubmissionStatusEmail(email, post, status, reviewNote) {
  const postUrl = `${getSiteUrl()}/blog/${post.slug}`
  const isApproved = status === 'published'
  return sendEmail(
    email,
    isApproved ? `Your post is live: ${post.title}` : `About your submission: ${post.title}`,
    isApproved
      ? `
        <p>Good news — Ian approved and published your post:</p>
        <h2><a href="${postUrl}">${escapeHtml(post.title)}</a></h2>
        <p><a href="${postUrl}">Read it live →</a></p>
      `
      : `
        <p>Ian reviewed your submission "<strong>${escapeHtml(post.title)}</strong>" and it wasn't approved this time.</p>
        ${reviewNote ? `<p><strong>Note:</strong> ${escapeHtml(reviewNote)}</p>` : ''}
        <p>You're welcome to revise and resubmit any time.</p>
      `,
  )
}

// A short heads-up to the admin's own recovery email (api/admin/[action].js's
// recovery-email setting) when something security-relevant changes on the
// admin account — 2FA turned on/off, etc. Best-effort: never blocks the
// action it's reporting on if it fails or Resend isn't configured.
export async function sendAdminSecurityAlert(adminEmail, subject, message) {
  if (!adminEmail) return { sent: false }
  return sendEmail(adminEmail, subject, `<p>${message}</p><p style="font-size:12px;color:#666">${getSiteUrl()}</p>`)
}

export async function sendCommentReplyNotification(email, { replierName, commentText, postTitle, postUrl }) {
  return sendEmail(
    email,
    `${replierName} replied to your comment`,
    `
      <p><strong>${escapeHtml(replierName)}</strong> replied to your comment on
      <a href="${postUrl}">${escapeHtml(postTitle)}</a>:</p>
      <blockquote style="margin:8px 0;padding-left:12px;border-left:3px solid #ccc;color:#444">${escapeHtml(commentText)}</blockquote>
      <p><a href="${postUrl}">View the conversation →</a></p>
    `,
  )
}

// A free-form message from Ian to a specific reader, sent from the admin
// dashboard's reader-detail view — not a template, just a subject/body the
// admin typed themselves.
export async function sendAccountContactEmail(email, subject, message) {
  return sendEmail(
    email,
    subject,
    `<p>${message.replace(/\n/g, '<br />')}</p><p style="font-size:12px;color:#666">— Ian, via ${getSiteUrl()}</p>`,
  )
}

// A more serious, templated counterpart to sendAccountContactEmail — issued
// alongside a permanent account_warnings row, so the account has a record
// of it even if the email itself never arrives (Resend unconfigured, etc.).
export async function sendAccountWarningEmail(email, note) {
  return sendEmail(
    email,
    'A note about your account',
    `
      <p>Ian left a note on your account on ${getSiteUrl()}:</p>
      <blockquote style="margin:8px 0;padding-left:12px;border-left:3px solid #ccc;color:#444">${note}</blockquote>
      <p style="font-size:12px;color:#666">If anything here is unclear, feel free to reply to reach Ian directly.</p>
    `,
  )
}

export async function sendPublishNotification(post, subscriberEmails) {
  if (!isConfigured() || subscriberEmails.length === 0) return { sent: false }

  const siteUrl = getSiteUrl()
  const postUrl = `${siteUrl}/blog/${post.slug}`

  // Individual emails (via Resend's batch endpoint — one HTTP call per
  // 100 subscribers, not per subscriber) rather than one BCC'd email, so
  // each recipient gets a real, working, personal unsubscribe link.
  const messages = subscriberEmails.map((email) => {
    const token = makeUnsubscribeToken(email)
    const unsubscribeUrl = `${siteUrl}/api/inbox/unsubscribe?email=${encodeURIComponent(email)}&token=${token}`
    return {
      from: process.env.RESEND_FROM_EMAIL,
      to: email,
      subject: `New post: ${post.title}`,
      html: `
        <p>Ian just published a new post:</p>
        <h2><a href="${postUrl}">${escapeHtml(post.title)}</a></h2>
        <p>${escapeHtml(post.excerpt)}</p>
        <p><a href="${postUrl}">Read it →</a></p>
        <hr />
        <p style="font-size:12px;color:#666">
          You're getting this because you subscribed at ${siteUrl}.
          <a href="${unsubscribeUrl}">Unsubscribe</a>.
        </p>
      `,
    }
  })

  let anySent = false
  for (const batch of chunk(messages, 100)) {
    const response = await postToResend('/emails/batch', batch)

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      console.error('Resend publish notification failed:', response.status, body)
      continue
    }
    anySent = true
  }

  return { sent: anySent }
}

// The "post just went live" step shared by every publish path (creating a
// post as published, approving/publishing an existing one, and the
// scheduled-post cron): send the newsletter, then record that it went out
// so a later unpublish/republish cycle never re-notifies. Pass
// `subscriberEmails` when publishing several posts at once to look the
// list up only once.
export async function sendNewsletterForPost(post, subscriberEmails) {
  const emails = subscriberEmails ?? (await getAllSubscriberEmails())
  const { sent } = await sendPublishNotification(post, emails)
  if (sent) await markNewsletterSent(post.slug)
}

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000 // 30 minutes

// Issues a fresh reset token for `email` and emails the link — shared by a
// reader's own "forgot password" and the admin's "force password reset".
// Returns { sent } like the other senders here.
export async function sendPasswordReset(email) {
  const token = crypto.randomUUID()
  const expires = new Date(Date.now() + RESET_TOKEN_TTL_MS)
  await setPasswordResetToken(email, token, expires)
  const resetUrl = `${getSiteUrl()}/account/reset-password?email=${encodeURIComponent(email)}&token=${token}`
  return sendPasswordResetEmail(email, resetUrl)
}

// A Contact-page message, forwarded to the admin's recovery email so it
// doesn't sit unseen in the dashboard. Reply-To is the sender, so hitting
// reply in the mail client answers them directly.
export async function sendContactMessageNotification(adminEmail, { name, email, topic, message }) {
  if (!adminEmail || !isConfigured()) return { sent: false }
  const response = await postToResend('/emails', {
    from: process.env.RESEND_FROM_EMAIL,
    to: adminEmail,
    reply_to: email,
    subject: `New message (${topic}) from ${name}`,
    html: `
      <p><strong>${escapeHtml(name)}</strong> (${escapeHtml(email)}) sent a message from the contact page.</p>
      <p><strong>Topic:</strong> ${escapeHtml(topic)}</p>
      <blockquote style="margin:8px 0;padding-left:12px;border-left:3px solid #ccc;color:#444;white-space:pre-wrap">${escapeHtml(message)}</blockquote>
      <p style="font-size:12px;color:#666">${getSiteUrl()}</p>
    `,
  })
  if (!response.ok) {
    console.error('Resend contact notification failed:', response.status, await response.text().catch(() => ''))
    return { sent: false }
  }
  return { sent: true }
}
