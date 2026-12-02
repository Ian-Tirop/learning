import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/apiClient'
import { PasswordField } from '../../components/PasswordField'
import { FormError } from '../../components/FormError'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useMetaRobots } from '../../hooks/useMetaRobots'
import '../write/Write.css'
import './Login.css'
import '../account/Account.css'

const MIN_PASSWORD_LENGTH = 10

// Step 1: ask for a reset link. The server only ever emails the recovery
// address saved under Security, and answers identically either way, so
// this page can't be used to probe whether one is set.
export function AdminForgotPassword() {
  useDocumentTitle('Reset admin password — Ian Tirop')
  useMetaRobots()
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await api.post('/api/admin/forgot-password', {})
      setSent(true)
    } catch (err) {
      setError(err.message || 'Something went wrong — try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="container login-page">
      <div className="section-heading">
        <p className="eyebrow">Admin</p>
        <h1>Forgot your password?</h1>
        <p className="login-intro">
          We&apos;ll email a reset link to the recovery address saved in your admin security
          settings. The link works once and expires after 30 minutes.
        </p>
      </div>

      {sent ? (
        <div className="login-form recovery-sent">
          <p className="form-success">
            If a recovery email is set up, a reset link is on its way. Check your inbox (and spam).
          </p>
          <p className="recovery-hint">
            No email? If you never saved a recovery address, or email sending isn&apos;t configured,
            reset it from the project folder instead:
          </p>
          <pre className="recovery-command">
            <code>npm run admin:reset-password</code>
          </pre>
        </div>
      ) : (
        <form className="login-form" onSubmit={handleSubmit}>
          <FormError>{error}</FormError>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Sending…' : 'Email me a reset link'}
          </button>
        </form>
      )}

      <p className="login-switch">
        <Link to="/admin/login">Back to admin login</Link>
      </p>
    </section>
  )
}

// Step 2: the page the emailed link opens.
export function AdminResetPassword() {
  useDocumentTitle('Choose a new admin password — Ian Tirop')
  useMetaRobots()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!done) return undefined
    const timer = setTimeout(() => navigate('/admin/login'), 2000)
    return () => clearTimeout(timer)
  }, [done, navigate])

  if (!token) return <Navigate to="/admin/forgot-password" replace />

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await api.post('/api/admin/reset-password', { token, newPassword })
      setDone(true)
    } catch (err) {
      setError(err.message || 'That reset link is invalid or has expired.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="container login-page">
      <div className="section-heading">
        <p className="eyebrow">Admin</p>
        <h1>Choose a new password</h1>
      </div>

      {done ? (
        <p className="form-success" style={{ textAlign: 'center', marginTop: 24 }}>
          Password changed — taking you to login…
        </p>
      ) : (
        <form className="login-form" onSubmit={handleSubmit}>
          <PasswordField
            label="New password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            autoComplete="new-password"
            autoFocus
          />
          <PasswordField
            label="Confirm new password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
          />
          <FormError>{error}</FormError>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}

      <p className="login-switch">
        <Link to="/admin/login">Back to admin login</Link>
      </p>
    </section>
  )
}
