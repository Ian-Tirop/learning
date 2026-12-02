// Newsletter subscribers + Contact-page reader feedback — both were
// localStorage-only, per-browser, before this pass. Consolidated into one
// dynamic-action file (rather than two separate ones) to stay within
// Vercel's Hobby-plan 12-Serverless-Function cap; this project is now at
// that cap, so any future new endpoint needs to fold into an existing
// [action].js rather than add a new file.
import crypto from 'node:crypto'
import { createSubscriber, deleteSubscriber, createFeedback, getAdminSetting, getRequestedTopics } from '../_lib/db.js'
import { verifyUnsubscribeToken, sendContactMessageNotification } from '../_lib/email.js'
import { withErrorHandling, trimmedString } from '../_lib/http.js'

function isValidEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

async function handleSubscribe(req, res) {
  const email = trimmedString(req.body?.email).toLowerCase()
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'That email looks off — double-check it.' })
    return
  }
  await createSubscriber(email)
  res.status(200).json({ ok: true })
}

// Reached from the unsubscribe link in the email itself — public, but
// token-gated so nobody can unsubscribe someone else's address.
async function handleUnsubscribe(req, res) {
  const email = trimmedString(req.query?.email).toLowerCase()
  const token = typeof req.query?.token === 'string' ? req.query.token : ''

  res.setHeader('content-type', 'text/html; charset=utf-8')

  if (!email || !verifyUnsubscribeToken(email, token)) {
    res.status(403).send('<p>That unsubscribe link is invalid or expired.</p>')
    return
  }

  await deleteSubscriber(email)
  res.status(200).send('<p>You&rsquo;ve been unsubscribed. <a href="/">Return to the blog</a>.</p>')
}

async function handleFeedback(req, res) {
  const body = req.body || {}
  const message = trimmedString(body.message)
  if (!message) {
    res.status(400).json({ error: 'Add a note before sending — even a line or two helps.' })
    return
  }

  await createFeedback({
    id: crypto.randomUUID(),
    name: trimmedString(body.name) || null,
    email: trimmedString(body.email) || null,
    interests: Array.isArray(body.interests) ? body.interests.map(String) : [],
    wantsToWrite: typeof body.wantsToWrite === 'string' ? body.wantsToWrite : null,
    writeNote: trimmedString(body.writeNote) || null,
    message,
    postSlug: typeof body.postSlug === 'string' ? body.postSlug : null,
    postTitle: typeof body.postTitle === 'string' ? body.postTitle : null,
  })

  res.status(201).json({ ok: true })
}

// Topics offered on the Contact page form. Anything else is coerced to
// "General" so the stored label always matches one the UI can show.
const CONTACT_TOPICS = ['General', 'Collaboration', 'Correction on a post', 'Speaking or podcast', 'Writing for the blog']
const MAX_CONTACT_MESSAGE = 5000

// Contact-page messages reuse the feedback table (and so the existing
// admin "Reader feedback" view) rather than adding a table — they're
// tagged by their first interest entry, "Contact · <topic>".
async function handleContact(req, res) {
  const body = req.body || {}
  // Honeypot: a field real visitors never see. Bots that fill every input
  // get a normal-looking success and nothing is stored.
  if (trimmedString(body.website)) {
    res.status(201).json({ ok: true })
    return
  }

  const name = trimmedString(body.name).slice(0, 100)
  const email = trimmedString(body.email).toLowerCase()
  const message = trimmedString(body.message)
  const topic = CONTACT_TOPICS.includes(body.topic) ? body.topic : 'General'

  if (!name) {
    res.status(400).json({ error: 'Add your name so I know who I’m replying to.' })
    return
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'That email looks off — double-check it so I can reply.' })
    return
  }
  if (message.length < 10) {
    res.status(400).json({ error: 'Add a little more detail to your message.' })
    return
  }
  if (message.length > MAX_CONTACT_MESSAGE) {
    res.status(400).json({ error: `Keep it under ${MAX_CONTACT_MESSAGE} characters.` })
    return
  }

  await createFeedback({
    id: crypto.randomUUID(),
    name,
    email,
    interests: [`Contact · ${topic}`],
    wantsToWrite: null,
    writeNote: null,
    message,
    postSlug: null,
    postTitle: null,
  })
  // Best effort — the message is already saved even if email isn't set up.
  await sendContactMessageNotification(await getAdminSetting('admin_email'), { name, email, topic, message }).catch(
    (error) => console.error('Contact notification failed:', error),
  )

  res.status(201).json({ ok: true })
}

async function handler(req, res) {
  const action = req.query?.action

  if (action === 'subscribe' && req.method === 'POST') return handleSubscribe(req, res)
  if (action === 'unsubscribe' && req.method === 'GET') return handleUnsubscribe(req, res)
  if (action === 'feedback' && req.method === 'POST') return handleFeedback(req, res)
  if (action === 'contact' && req.method === 'POST') return handleContact(req, res)
  if (action === 'requested-topics' && req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600')
    res.status(200).json({ topics: await getRequestedTopics() })
    return
  }

  res.status(404).json({ error: 'Not found.' })
}

export default withErrorHandling(handler)
