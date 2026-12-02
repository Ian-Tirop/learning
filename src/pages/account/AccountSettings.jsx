import { useState } from 'react'
import { PasswordField } from '../../components/PasswordField'
import { FormError } from '../../components/FormError'
import { AvatarUploadCard } from '../../components/AvatarUploadCard'
import { initials } from '../../lib/initials'
import { isHttpUrl } from '../../lib/isHttpUrl'
import { countries } from '../../data/countries'

function ProfileDetailsForm({ account, updateProfile }) {
  const [displayName, setDisplayName] = useState(account.displayName)
  const [email, setEmail] = useState(account.email)
  const [nickname, setNickname] = useState(account.nickname || '')
  const [bio, setBio] = useState(account.bio || '')
  const [website, setWebsite] = useState(account.website || '')
  const [github, setGithub] = useState(account.socialLinks?.github || '')
  const [x, setX] = useState(account.socialLinks?.x || '')
  const [linkedin, setLinkedin] = useState(account.socialLinks?.linkedin || '')
  const [country, setCountry] = useState(account.country || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Clears the "saved" confirmation as soon as anything changes again —
  // every field's onChange routes through this instead of repeating
  // `setSuccess(false)` inline at each call site.
  const withReset = (setter) => (event) => {
    setter(event.target.value)
    setSuccess(false)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess(false)

    const links = { Website: website, GitHub: github, 'X / Twitter': x, LinkedIn: linkedin }
    for (const [label, value] of Object.entries(links)) {
      if (value && !isHttpUrl(value)) {
        setError(`${label} must be a valid http:// or https:// link.`)
        return
      }
    }

    setSaving(true)
    try {
      await updateProfile({
        displayName,
        email,
        nickname,
        bio,
        website,
        socialLinks: { github, x, linkedin },
        country,
      })
      setSuccess(true)
    } catch (err) {
      setError(err.message || 'Could not update your profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="write-form profile-form settings-card" onSubmit={handleSubmit}>
      <h3 className="settings-card-title">Profile details</h3>
      <p className="body-hint">Your name and email — shown to Ian when you submit a post.</p>
      <div className="field-row">
        <label className="field">
          <span>Name</span>
          <input type="text" value={displayName} onChange={withReset(setDisplayName)} />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" value={email} onChange={withReset(setEmail)} />
        </label>
      </div>
      <label className="field">
        <span>Nickname (optional)</span>
        <input
          type="text"
          value={nickname}
          placeholder="Shown on your own profile only"
          onChange={withReset(setNickname)}
        />
      </label>

      <label className="field">
        <span>Bio</span>
        <textarea
          value={bio}
          onChange={withReset(setBio)}
          placeholder="A couple of sentences about you — shown on your public profile"
          maxLength={280}
          rows={3}
        />
      </label>

      <label className="field">
        <span>Website (optional)</span>
        <input
          type="url"
          value={website}
          onChange={withReset(setWebsite)}
          placeholder="https://your-site.com"
        />
      </label>

      <div className="field-row field-row-3">
        <label className="field">
          <span>GitHub (optional)</span>
          <input
            type="url"
            value={github}
            onChange={withReset(setGithub)}
            placeholder="https://github.com/you"
          />
        </label>
        <label className="field">
          <span>X / Twitter (optional)</span>
          <input type="url" value={x} onChange={withReset(setX)} placeholder="https://x.com/you" />
        </label>
        <label className="field">
          <span>LinkedIn (optional)</span>
          <input
            type="url"
            value={linkedin}
            onChange={withReset(setLinkedin)}
            placeholder="https://linkedin.com/in/you"
          />
        </label>
      </div>

      <label className="field">
        <span>Country/Region (optional)</span>
        <select value={country} onChange={withReset(setCountry)}>
          <option value="">Prefer not to say</option>
          {countries.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>

      <FormError>{error}</FormError>
      {success && <p className="form-success">Profile updated.</p>}
      <div className="write-form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </form>
  )
}

function ChangePasswordForm({ changePassword }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess(false)

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.')
      return
    }

    setSaving(true)
    try {
      await changePassword({ currentPassword, newPassword })
      setSuccess(true)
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
    <form className="write-form profile-form settings-card" onSubmit={handleSubmit}>
      <h3 className="settings-card-title">Password</h3>
      <p className="body-hint">Change your password.</p>
      <PasswordField
        label="Current password"
        value={currentPassword}
        onChange={(event) => setCurrentPassword(event.target.value)}
        autoComplete="current-password"
      />
      <div className="field-row">
        <PasswordField
          label="New password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          placeholder="At least 8 characters"
          autoComplete="new-password"
        />
        <PasswordField
          label="Confirm new password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
        />
      </div>
      <FormError>{error}</FormError>
      {success && <p className="form-success">Password changed.</p>}
      <div className="write-form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Change password'}
        </button>
      </div>
    </form>
  )
}

// The /profile Settings tab: avatar, public profile details, and password.
export function AccountSettings({ account, updateProfile, changePassword, uploadAvatar }) {
  return (
    <div className="profile-settings-forms">
      <AvatarUploadCard
        avatarUrl={account.avatarUrl}
        fallbackInitials={initials(account.displayName)}
        onUpload={uploadAvatar}
      />
      <ProfileDetailsForm account={account} updateProfile={updateProfile} />
      <ChangePasswordForm changePassword={changePassword} />
    </div>
  )
}
