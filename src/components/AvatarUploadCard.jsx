import { useRef, useState } from 'react'
import { useToast } from '../hooks/useToast'

// The "Profile picture" settings card shared by a reader's /profile and the
// admin dashboard. `onUpload(file)` does the actual upload (and any state
// update); this handles the uploading flag, toasts, and resetting the input.
export function AvatarUploadCard({ avatarUrl, fallbackInitials, onUpload }) {
  const showToast = useToast()
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      await onUpload(file)
      showToast('Profile picture updated.', { type: 'success' })
    } catch (err) {
      showToast(err.message || 'Could not upload that image.', { type: 'error' })
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="settings-card">
      <h3 className="settings-card-title">Profile picture</h3>
      <p className="body-hint">PNG, JPEG, WebP, or GIF, up to 5MB.</p>
      <div className="avatar-upload-row">
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="profile-avatar profile-avatar-sm profile-avatar-photo" />
        ) : (
          <div className="profile-avatar profile-avatar-sm" aria-hidden="true">
            {fallbackInitials}
          </div>
        )}
        <label className="btn btn-ghost">
          {uploading ? 'Uploading…' : 'Upload photo'}
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            disabled={uploading}
            hidden
          />
        </label>
      </div>
    </div>
  )
}
