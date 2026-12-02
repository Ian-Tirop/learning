// Checks the Resend setup end to end: env vars present, API key accepted,
// "from" address allowed. Sends one real email.
//
//   npm run email:test                    # sends to the admin recovery email
//   npm run email:test -- you@example.com # or to any address
const key = process.env.RESEND_API_KEY
const from = process.env.RESEND_FROM_EMAIL

if (!key || !from) {
  console.error('RESEND_API_KEY and RESEND_FROM_EMAIL must both be set in .env (see .env.example).')
  process.exit(1)
}

async function recoveryEmail() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
  if (!url) return null
  const { neon } = await import('@neondatabase/serverless')
  const rows = await neon(url)`SELECT value FROM admin_settings WHERE key = 'admin_email'`
  return rows[0]?.value ?? null
}

const to = process.argv[2] || (await recoveryEmail())
if (!to) {
  console.error('No recipient: pass one (npm run email:test -- you@example.com) or save a recovery email under /admin/security.')
  process.exit(1)
}

const response = await fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
  body: JSON.stringify({
    from,
    to,
    subject: 'Test email from your blog',
    html: '<p>Email is configured correctly — password resets, contact-form messages and the newsletter will send.</p>',
  }),
})
const body = await response.text()

if (response.ok) {
  console.log(`Sent to ${to}. Check the inbox (and spam).`)
} else {
  console.error(`Resend rejected the send (${response.status}): ${body}`)
  if (response.status === 403) {
    console.error('Usually means RESEND_FROM_EMAIL is not on a verified domain — verify it at resend.com/domains,')
    console.error('or use onboarding@resend.dev (delivers only to your own Resend account email).')
  }
  process.exit(1)
}
