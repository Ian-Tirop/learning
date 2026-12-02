import { useState } from 'react'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useMetaDescription } from '../hooks/useMetaDescription'
import { useCanonicalUrl } from '../hooks/useCanonicalUrl'
import { useTransientValue } from '../hooks/useTransientValue'
import { ReaderFeedback } from '../components/ReaderFeedback'
import { Reveal } from '../components/Reveal'
import { social } from '../data/social'
import { sendContactMessage } from '../data/inboxStore'
import { FormError } from '../components/FormError'
import portrait from '../assets/ian-tirop.jpg'
import './write/Write.css'
import './Contact.css'

const TOPICS = ['General', 'Collaboration', 'Correction on a post', 'Speaking or podcast', 'Writing for the blog']
const MAX_MESSAGE = 5000
const emptyMessage = { name: '', email: '', topic: TOPICS[0], message: '', website: '' }

function ContactForm() {
  const [form, setForm] = useState(emptyMessage)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState(null)

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSending(true)
    try {
      await sendContactMessage(form)
      setSentTo(form.name.trim().split(/\s+/)[0])
      setForm(emptyMessage)
    } catch (err) {
      setError(err.message || 'Your message didn’t send — try again, or email me directly below.')
    } finally {
      setSending(false)
    }
  }

  if (sentTo) {
    return (
      <div className="contact-form contact-form-sent" role="status">
        <svg className="icon" role="presentation" aria-hidden="true">
          <use href="/icons.svg#check-icon"></use>
        </svg>
        <h2>Thanks, {sentTo} — message sent.</h2>
        <p>It&apos;s landed in my inbox. I&apos;ll reply to the email you gave.</p>
        <button type="button" className="btn btn-ghost" onClick={() => setSentTo(null)}>
          Send another message
        </button>
      </div>
    )
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate>
      <div className="field-row">
        <label className="field">
          <span>Your name</span>
          <input value={form.name} onChange={update('name')} autoComplete="name" required maxLength={100} />
        </label>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={form.email}
            onChange={update('email')}
            autoComplete="email"
            placeholder="So I can reply"
            required
          />
        </label>
      </div>
      <label className="field">
        <span>What&apos;s it about?</span>
        <select value={form.topic} onChange={update('topic')}>
          {TOPICS.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Message</span>
        <textarea
          rows={6}
          value={form.message}
          onChange={update('message')}
          maxLength={MAX_MESSAGE}
          required
        />
        <small className="contact-count">
          {form.message.length.toLocaleString()} / {MAX_MESSAGE.toLocaleString()}
        </small>
      </label>
      {/* Honeypot — hidden from people, irresistible to form-filling bots. */}
      <label className="contact-honeypot" aria-hidden="true">
        Website
        <input tabIndex={-1} autoComplete="off" value={form.website} onChange={update('website')} />
      </label>
      <FormError>{error}</FormError>
      <button type="submit" className="btn btn-primary" disabled={sending}>
        {sending ? 'Sending…' : 'Send message'}
      </button>
    </form>
  )
}

const contactMethods = [
  {
    id: 'personal-email',
    icon: 'mail-icon',
    label: 'Personal email',
    value: 'iantirop33@gmail.com',
    href: 'mailto:iantirop33@gmail.com',
    copyValue: 'iantirop33@gmail.com',
    actionLabel: 'Send an email',
  },
  {
    id: 'work-email',
    icon: 'mail-icon',
    label: 'Work email',
    value: 'ian.tirop@chainquest.co.ke',
    href: 'mailto:ian.tirop@chainquest.co.ke',
    copyValue: 'ian.tirop@chainquest.co.ke',
    actionLabel: 'Send an email',
  },
  {
    id: 'phone',
    icon: 'phone-icon',
    label: 'Phone',
    value: '+254 757 970917',
    href: 'tel:+254757970917',
    copyValue: '+254757970917',
    actionLabel: 'Call',
  },
]

export function Contact() {
  useDocumentTitle('Contact — Ian Tirop')
  useMetaDescription(
    "Get in touch with Ian Tirop — email, phone, or socials — or leave feedback on what to write about next.",
  )
  useCanonicalUrl()
  const [copiedId, showCopied] = useTransientValue(1800)

  const handleCopy = async (method) => {
    try {
      await navigator.clipboard.writeText(method.copyValue)
      showCopied(method.id)
    } catch {
      // Clipboard access can be denied or unavailable (e.g. insecure context) — fail silently.
    }
  }

  return (
    <section className="container contact-page">
      <div className="contact-hero">
        <div className="contact-hero-text">
          <img className="contact-avatar" src={portrait} alt="" width="718" height="879" />
          <p className="eyebrow">Contact</p>
          <h1>Let&apos;s talk</h1>
          <p className="contact-intro">
            Questions, corrections on a post, or just want to say hi about
            something I wrote — my inbox (or line) is open.
          </p>
          <ul className="contact-reasons">
            <li>Spotted a mistake in a post? Tell me — I&apos;ll fix it.</li>
            <li>Want to collaborate or write for the blog? Pick that topic.</li>
            <li>Prefer email or a call? Everything&apos;s listed below.</li>
          </ul>
        </div>
        <ContactForm />
      </div>

      <h2 className="contact-subheading">Other ways to reach me</h2>
      <div className="contact-methods">
        {contactMethods.map((method, index) => (
          <Reveal as="div" className="contact-card" key={method.id} delay={index * 90}>
            <svg className="icon" role="presentation" aria-hidden="true">
              <use href={`/icons.svg#${method.icon}`}></use>
            </svg>
            <p className="contact-label">{method.label}</p>
            <p className="contact-value">{method.value}</p>
            <div className="contact-actions">
              <a className="btn btn-primary" href={method.href}>
                {method.actionLabel}
              </a>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => handleCopy(method)}
                aria-live="polite"
              >
                {copiedId === method.id ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal as="div" className="contact-social">
        <p>Or find me elsewhere</p>
        <ul>
          {social.map((item) => (
            <li key={item.label}>
              <a href={item.href} target="_blank" rel="noreferrer">
                <svg className="icon invertable" role="presentation" aria-hidden="true">
                  <use href={`/icons.svg#${item.icon}`}></use>
                </svg>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </Reveal>

      <Reveal>
        <ReaderFeedback />
      </Reveal>
    </section>
  )
}
