import { useEffect, useState } from 'react'
import { useToast } from '../../hooks/useToast'
import {
  getTwoFactorStatus,
  startTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
  getRecoveryEmail,
  setRecoveryEmail,
  changeAdminPassword,
} from '../../data/adminStore'
import { FormError } from '../../components/FormError'
import { PasswordField } from '../../components/PasswordField'
import './Login.css'
import './Security.css'

function SetupFlow({ onEnabled }) {
  const showToast = useToast()
  const [step, setStep] = useState('start') // start | scan | codes
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [secret, setSecret] = useState('')
  const [code, setCode] = useState('')
  const [backupCodes, setBackupCodes] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleStart = async () => {
    setSaving(true)
    setError('')
    try {
      const data = await startTwoFactorSetup()
      setQrDataUrl(data.qrDataUrl)
      setSecret(data.secret)
      setStep('scan')
    } catch (err) {
      setError(err.message || 'Could not start setup.')
    } finally {
      setSaving(false)
    }
  }

  const handleConfirm = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const data = await confirmTwoFactorSetup(code.trim())
      setBackupCodes(data.backupCodes)
      setStep('codes')
    } catch (err) {
      setError(err.message || 'Incorrect code.')
    } finally {
      setSaving(false)
    }
  }

  if (step === 'start') {
    return (
      <div className="security-card">
        <p className="write-intro">
          Two-factor authentication is currently <strong>off</strong>. Turning it on requires an
          authenticator app (Google Authenticator, 1Password, Authy...).
        </p>
        <FormError>{error}</FormError>
        <button type="button" className="btn btn-primary" disabled={saving} onClick={handleStart}>
          {saving ? 'Starting…' : 'Set up two-factor authentication'}
        </button>
      </div>
    )
  }

  if (step === 'scan') {
    return (
      <div className="security-card">
        <p className="write-intro">Scan this with your authenticator app, then enter the 6-digit code it shows.</p>
        {qrDataUrl && <img src={qrDataUrl} alt="Two-factor setup QR code" className="security-qr" />}
        <p className="body-hint">
          Can&apos;t scan it? Enter this key manually: <code>{secret}</code>
        </p>
        <form className="login-form" onSubmit={handleConfirm}>
          <label className="field">
            <span>6-digit code</span>
            <input
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoFocus
            />
          </label>
          <FormError>{error}</FormError>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Confirming…' : 'Confirm and turn on'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="security-card">
      <p className="form-success">Two-factor authentication is on.</p>
      <p className="write-intro">
        Save these backup codes somewhere safe — each works once, and they&apos;re the only way back
        in if you lose your authenticator app. They won&apos;t be shown again.
      </p>
      <ul className="security-backup-codes">
        {backupCodes.map((backupCode) => (
          <li key={backupCode}>{backupCode}</li>
        ))}
      </ul>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => {
          showToast('Two-factor authentication is on', { type: 'success' })
          onEnabled()
        }}
      >
        I&apos;ve saved these codes
      </button>
    </div>
  )
}

function DisableFlow({ onDisabled }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await disableTwoFactor(code.trim())
      onDisabled()
    } catch (err) {
      setError(err.message || 'Incorrect code.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="security-card">
      <p className="write-intro">
        Two-factor authentication is currently <strong>on</strong>.
      </p>
      <form className="login-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Enter a code to turn it off</span>
          <input
            type="text"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="6-digit code or a backup code"
            autoFocus
          />
        </label>
        <FormError>{error}</FormError>
        <button type="submit" className="btn btn-ghost" disabled={saving}>
          {saving ? 'Turning off…' : 'Turn off two-factor authentication'}
        </button>
      </form>
    </div>
  )
}

function RecoveryEmailForm({ currentEmail, onSaved }) {
  const showToast = useToast()
  const [email, setEmail] = useState(currentEmail || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await setRecoveryEmail(email.trim())
      showToast('Recovery email saved', { type: 'success' })
      onSaved(email.trim())
    } catch (err) {
      setError(err.message || 'Could not save that.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="security-card">
      <p className="write-intro">
        Your recovery email receives password-reset links from the admin login page, plus a
        heads-up whenever your password or two-factor settings change.
      </p>
      <form className="login-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Recovery email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </label>
        <FormError>{error}</FormError>
        <button type="submit" className="btn btn-ghost" disabled={saving}>
          {saving ? 'Saving…' : 'Save recovery email'}
        </button>
      </form>
    </div>
  )
}

const MIN_PASSWORD_LENGTH = 10

function ChangePasswordForm() {
  const showToast = useToast()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.')
      return
    }
    setSaving(true)
    try {
      await changeAdminPassword(currentPassword, newPassword)
      showToast('Admin password changed', { type: 'success' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(err.message || 'Could not change your password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="security-card">
      <p className="write-intro">
        Change your admin password. It takes effect immediately and replaces the
        ADMIN_PASSWORD set on the server.
      </p>
      <form className="login-form" onSubmit={handleSubmit}>
        <PasswordField
          label="Current password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          autoComplete="current-password"
        />
        <PasswordField
          label="New password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          autoComplete="new-password"
        />
        <PasswordField
          label="Confirm new password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
        />
        <FormError>{error}</FormError>
        <button type="submit" className="btn btn-ghost" disabled={saving}>
          {saving ? 'Saving…' : 'Change password'}
        </button>
      </form>
    </div>
  )
}

// Shared by the standalone /admin/security page and the admin dashboard's
// Security tab — one source of truth for the whole 2FA + recovery-email UI.
export function SecurityPanel({ onStatusChange }) {
  const [enabled, setEnabled] = useState(null)
  const [recoveryEmail, setRecoveryEmailState] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = () => {
    setLoading(true)
    Promise.all([
      getTwoFactorStatus().then((data) => data.enabled),
      getRecoveryEmail().then((data) => data.email),
    ])
      .then(([twoFactorEnabled, email]) => {
        setEnabled(twoFactorEnabled)
        setRecoveryEmailState(email)
        onStatusChange?.({ enabled: twoFactorEnabled, recoveryEmail: email })
      })
      .catch(() => setEnabled(false))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) return <p className="loading-note">Loading…</p>

  return (
    <>
      <p className="write-intro">
        Password, recovery email and two-factor authentication for your admin login.{' '}
        {recoveryEmail
          ? `Reset links and security alerts go to ${recoveryEmail}.`
          : 'No recovery email yet — add one so you can reset a forgotten password from the login page.'}{' '}
        Fully locked out? Run <code>npm run admin:reset-password</code> from the project folder.
      </p>
      <div className="security-panel-cards">
        <ChangePasswordForm />
        <RecoveryEmailForm currentEmail={recoveryEmail} onSaved={setRecoveryEmailState} />
        {enabled === false && <SetupFlow onEnabled={refresh} />}
        {enabled === true && <DisableFlow onDisabled={refresh} />}
      </div>
    </>
  )
}
